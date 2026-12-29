-- Pursa v1.1: branch-only access for sub-leaders, archiving members, receipt storage,
-- and reminder events pushed to Anthony's automations (n8n/Make).

-- ───────────── Members can be archived (never deleted: their ledger stays) ─────────────
alter table public.team_members add column if not exists archived_at timestamptz;

-- ───────────── Who can see / manage which members ─────────────
-- Leader: everyone in the team. Sub-leader: themselves and everyone under them. Member: themselves.
create or replace function private.visible_member_ids(t uuid)
returns setof uuid language sql stable security definer set search_path = public as $$
  with recursive me as (
    select id, role from public.team_members where team_id = t and user_id = auth.uid() limit 1
  ), tree as (
    select m.id from public.team_members m, me where m.id = me.id
    union
    select c.id from public.team_members c join tree on c.parent_id = tree.id
    where (select role from me) = 'subleader'
  )
  select id from public.team_members where team_id = t and (select role from me) = 'leader'
  union
  select id from tree where (select role from me) in ('subleader','member')
$$;

create or replace function private.can_manage_member(m uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.team_members target
    join public.team_members me on me.team_id = target.team_id and me.user_id = auth.uid()
    where target.id = m
      and me.role in ('leader','subleader')
      and target.id in (select private.visible_member_ids(target.team_id))
  )
$$;

create or replace function private.can_see_book(b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.books bk where bk.id = b
    and bk.member_id in (select private.visible_member_ids(bk.team_id)))
$$;

create or replace function private.can_manage_book(b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.books bk where bk.id = b and private.can_manage_member(bk.member_id))
$$;

create or replace function private.is_team_leader(t uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.team_members where team_id = t and user_id = auth.uid() and role = 'leader')
$$;

revoke execute on function private.visible_member_ids(uuid), private.can_manage_member(uuid), private.can_see_book(uuid),
  private.can_manage_book(uuid), private.is_team_leader(uuid) from public, anon;
grant execute on function private.visible_member_ids(uuid), private.can_manage_member(uuid), private.can_see_book(uuid),
  private.can_manage_book(uuid), private.is_team_leader(uuid) to authenticated;

-- Members: everyone in the team sees the tree (names only); managers add under their own branch.
drop policy if exists "members: managers add" on public.team_members;
drop policy if exists "members: managers edit" on public.team_members;
create policy "members: managers add in their branch" on public.team_members for insert to authenticated
  with check (role <> 'leader' and private.is_team_manager(team_id)
              and (parent_id is null and private.is_team_leader(team_id) or private.can_manage_member(parent_id)));
create policy "members: managers edit their branch" on public.team_members for update to authenticated
  using (private.can_manage_member(id))
  with check (role <> 'leader' or user_id = auth.uid());

drop policy if exists "books: managers read all, members their own" on public.books;
create policy "books: branch" on public.books for select to authenticated using (private.can_see_book(id));

drop policy if exists "entries: managers read all, members their own" on public.entries;
drop policy if exists "entries: managers record" on public.entries;
drop policy if exists "entries: managers decide" on public.entries;
create policy "entries: branch reads" on public.entries for select to authenticated using (private.can_see_book(book_id));
create policy "entries: managers record in their branch" on public.entries for insert to authenticated
  with check (private.can_manage_book(book_id) and created_by = auth.uid()
              and exists (select 1 from public.books b where b.id = book_id and b.team_id = entries.team_id));
create policy "entries: managers decide in their branch" on public.entries for update to authenticated
  using (private.can_manage_book(book_id) and status = 'pending')
  with check (private.can_manage_book(book_id));

drop policy if exists "charges: managers read all, members their own" on public.monthly_charges;
drop policy if exists "charges: managers manage" on public.monthly_charges;
create policy "charges: branch reads" on public.monthly_charges for select to authenticated
  using (member_id in (select private.visible_member_ids(team_id)));
create policy "charges: managers manage their branch" on public.monthly_charges for all to authenticated
  using (private.can_manage_member(member_id)) with check (private.can_manage_member(member_id));

drop policy if exists "monthly items: managers manage" on public.monthly_items;
create policy "monthly items: leader manages" on public.monthly_items for all to authenticated
  using (private.is_team_leader(team_id)) with check (private.is_team_leader(team_id));

-- ───────────── Receipts (private storage: receipts/<team_id>/<file>) ─────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('receipts', 'receipts', false, 10485760, array['image/jpeg','image/png','image/webp','image/heic','application/pdf'])
on conflict (id) do nothing;

create policy "receipts: team members upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'receipts' and private.is_team_member(((storage.foldername(name))[1])::uuid));
create policy "receipts: managers and uploader read" on storage.objects for select to authenticated
  using (bucket_id = 'receipts' and (owner = auth.uid() or private.is_team_manager(((storage.foldername(name))[1])::uuid)));

-- ───────────── Reminder events → automations ─────────────
create extension if not exists pg_net;
create extension if not exists pg_cron;

create table if not exists private.app_config (key text primary key, value text not null);
comment on table private.app_config is 'Set automations_webhook_url to the n8n/Make webhook that receives Pursa events.';

-- Richer entry events: include member and team details so automations can message people directly.
create or replace function public.emit_entry_event()
returns trigger language plpgsql security definer set search_path = public as $$
declare m record;
begin
  select tm.id, tm.display_name, tm.phone, t.name as team_name into m
  from public.books b join public.team_members tm on tm.id = b.member_id join public.teams t on t.id = b.team_id
  where b.id = new.book_id;
  insert into public.events (team_id, type, payload)
  values (new.team_id,
          case when tg_op = 'INSERT' and new.status = 'pending' then 'approval.requested'
               when tg_op = 'INSERT' then 'entry.recorded'
               else 'approval.' || new.status end,
          jsonb_build_object('entry_id', new.id, 'book_id', new.book_id, 'direction', new.direction,
                             'amount_kobo', new.amount_kobo, 'status', new.status, 'note', new.note,
                             'member_name', m.display_name, 'member_phone', m.phone, 'team_name', m.team_name));
  return new;
end $$;

-- Every new event is posted to the webhook, if one is set.
create or replace function private.push_event()
returns trigger language plpgsql security definer set search_path = public, private as $$
declare url text;
begin
  select value into url from private.app_config where key = 'automations_webhook_url';
  if url is not null and url <> '' then
    perform net.http_post(url := url,
      body := jsonb_build_object('id', new.id, 'type', new.type, 'team_id', new.team_id, 'payload', new.payload, 'created_at', new.created_at),
      headers := '{"Content-Type":"application/json"}'::jsonb);
    new.delivered_at := now();
  end if;
  return new;
end $$;

drop trigger if exists events_push on public.events;
create trigger events_push before insert on public.events for each row execute function private.push_event();

-- Daily reminders at 8am Lagos time: overdraft day, monthly items due in 3 days or late, approvals waiting over 24h.
create or replace function private.queue_daily_reminders()
returns void language plpgsql security definer set search_path = public as $$
declare v_today date := (now() at time zone 'Africa/Lagos')::date;
        v_period date := date_trunc('month', v_today)::date;
begin
  -- Make sure this month's charges exist for every active item and member.
  insert into public.monthly_charges (team_id, monthly_item_id, member_id, period, amount_kobo)
  select i.team_id, i.id, m.id, v_period, i.amount_kobo
  from public.monthly_items i join public.team_members m on m.team_id = i.team_id
  where i.active and m.role <> 'leader' and m.archived_at is null
  on conflict do nothing;

  -- Overdrawn books on each team's chosen day.
  insert into public.events (team_id, type, payload)
  select t.id, 'overdraft.reminder', jsonb_build_object('book_id', bb.book_id, 'balance_kobo', bb.balance_kobo,
         'member_name', m.display_name, 'member_phone', m.phone, 'team_name', t.name)
  from public.teams t join public.book_balances bb on bb.team_id = t.id
  join public.team_members m on m.id = bb.member_id
  where t.overdraft_reminder_day = extract(dow from v_today) and bb.balance_kobo < 0 and m.archived_at is null;

  -- Monthly items: due in 3 days, or due v_today and still unpaid (late).
  insert into public.events (team_id, type, payload)
  select c.team_id, case when i.due_day = extract(day from v_today) then 'monthly.due_today' else 'monthly.due_soon' end,
         jsonb_build_object('charge_id', c.id, 'item', i.name, 'amount_kobo', c.amount_kobo, 'due_day', i.due_day,
                            'member_name', m.display_name, 'member_phone', m.phone, 'team_name', t.name)
  from public.monthly_charges c join public.monthly_items i on i.id = c.monthly_item_id
  join public.team_members m on m.id = c.member_id join public.teams t on t.id = c.team_id
  where c.period = v_period and c.status <> 'paid' and i.active
    and (i.due_day = extract(day from v_today) or i.due_day = extract(day from v_today + 3));

  -- Approvals waiting more than 24 hours (nudge once).
  insert into public.events (team_id, type, payload)
  select e.team_id, 'approval.nudge', jsonb_build_object('entry_id', e.id, 'amount_kobo', e.amount_kobo,
         'member_name', m.display_name, 'team_name', t.name)
  from public.entries e join public.books b on b.id = e.book_id
  join public.team_members m on m.id = b.member_id join public.teams t on t.id = e.team_id
  where e.status = 'pending' and e.created_at < now() - interval '24 hours'
    and not exists (select 1 from public.events ev where ev.type = 'approval.nudge' and ev.payload->>'entry_id' = e.id::text);
end $$;

revoke execute on function private.queue_daily_reminders() from public, anon, authenticated;
revoke execute on function private.push_event() from public, anon, authenticated;

select cron.schedule('pursa-daily-reminders', '0 7 * * *', 'select private.queue_daily_reminders()');
