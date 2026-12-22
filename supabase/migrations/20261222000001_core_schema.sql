-- Pursa core schema v1
-- Pursa never holds money. It records what a leader holds for each member.
-- Amounts are whole kobo (bigint). Ledger entries are append-only.

-- ───────────── Profiles (one per signed-in person) ─────────────
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, phone) values (new.id, new.phone)
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────── Teams ─────────────
create table public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  owner_id uuid not null references public.profiles(id),
  overdraft_reminder_day smallint not null default 6 check (overdraft_reminder_day between 0 and 6), -- 0 = Sunday
  foreign_withdrawals text not null default 'approve' check (foreign_withdrawals in ('allow','approve','block')),
  created_at timestamptz not null default now()
);

-- ───────────── Team members (the tree) ─────────────
-- user_id is empty until the member signs in to Pursa themselves.
create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  user_id uuid references public.profiles(id),
  display_name text not null,
  phone text,
  role text not null default 'member' check (role in ('leader','subleader','member')),
  parent_id uuid references public.team_members(id),
  branch_name text,
  created_at timestamptz not null default now(),
  unique (team_id, user_id)
);
create index on public.team_members (team_id);
create index on public.team_members (parent_id);

-- ───────────── Books (one per member) ─────────────
create table public.books (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  member_id uuid not null unique references public.team_members(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index on public.books (team_id);

-- ───────────── Entries (append-only ledger) ─────────────
create table public.entries (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  direction text not null check (direction in ('in','out')),
  amount_kobo bigint not null check (amount_kobo > 0),
  note text,
  receipt_path text,
  status text not null default 'approved' check (status in ('pending','approved','rejected')),
  created_by uuid not null default auth.uid() references public.profiles(id),
  decided_by uuid references public.profiles(id),
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.entries (book_id, created_at desc);
create index on public.entries (team_id, status);

-- Only a pending entry may change, and only its decision fields. Nothing is ever deleted.
create or replace function public.entries_guard()
returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Ledger entries cannot be deleted. Record a correcting entry instead.';
  end if;
  if old.status <> 'pending'
     or new.status = 'pending'
     or new.amount_kobo <> old.amount_kobo
     or new.direction <> old.direction
     or new.book_id <> old.book_id
     or new.created_by <> old.created_by
     or new.created_at <> old.created_at then
    raise exception 'Ledger entries cannot be edited. Record a correcting entry instead.';
  end if;
  new.decided_by := auth.uid();
  new.decided_at := now();
  return new;
end $$;

create trigger entries_append_only
  before update or delete on public.entries
  for each row execute function public.entries_guard();

-- ───────────── Monthly items (Upkeep, PV …) ─────────────
create table public.monthly_items (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  name text not null,
  amount_kobo bigint not null check (amount_kobo >= 0),
  due_day smallint not null check (due_day between 1 and 28),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.monthly_charges (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  monthly_item_id uuid not null references public.monthly_items(id) on delete cascade,
  member_id uuid not null references public.team_members(id) on delete cascade,
  period date not null, -- first day of the month
  amount_kobo bigint not null check (amount_kobo >= 0),
  status text not null default 'due' check (status in ('due','confirm','paid','late')),
  entry_id uuid references public.entries(id),
  created_at timestamptz not null default now(),
  unique (monthly_item_id, member_id, period)
);

-- ───────────── Events for n8n / Make (Anthony's reminders & emails) ─────────────
create table public.events (
  id bigint generated always as identity primary key,
  team_id uuid references public.teams(id) on delete cascade,
  type text not null,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now(),
  delivered_at timestamptz
);
create index on public.events (delivered_at) where delivered_at is null;

-- ───────────── Balances ─────────────
create view public.book_balances with (security_invoker = true) as
select b.id as book_id, b.team_id, b.member_id,
  coalesce(sum(case when e.status = 'approved' and e.direction = 'in' then e.amount_kobo
                    when e.status = 'approved' and e.direction = 'out' then -e.amount_kobo end), 0)::bigint as balance_kobo,
  coalesce(sum(case when e.status = 'pending' then e.amount_kobo end), 0)::bigint as pending_kobo,
  max(e.created_at) as last_entry_at
from public.books b
left join public.entries e on e.book_id = b.id
group by b.id;

-- ───────────── Access helpers ─────────────
create or replace function public.my_role(t uuid)
returns text language sql stable security definer set search_path = public as $$
  select role from public.team_members where team_id = t and user_id = auth.uid() limit 1
$$;

create or replace function public.is_team_member(t uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.team_members where team_id = t and user_id = auth.uid())
$$;

create or replace function public.is_team_manager(t uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.team_members
                 where team_id = t and user_id = auth.uid() and role in ('leader','subleader'))
$$;

create or replace function public.owns_book(b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.books bk join public.team_members m on m.id = bk.member_id
                 where bk.id = b and m.user_id = auth.uid())
$$;

-- Creating a team makes you its leader, with your own book.
create or replace function public.handle_new_team()
returns trigger language plpgsql security definer set search_path = public as $$
declare mid uuid;
begin
  insert into public.team_members (team_id, user_id, display_name, phone, role)
  select new.id, p.id, coalesce(p.full_name, 'Leader'), p.phone, 'leader'
  from public.profiles p where p.id = new.owner_id
  returning id into mid;
  insert into public.books (team_id, member_id) values (new.id, mid);
  return new;
end $$;

create trigger on_team_created
  after insert on public.teams
  for each row execute function public.handle_new_team();

-- Every new member gets a book.
create or replace function public.handle_new_member()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role <> 'leader' then
    insert into public.books (team_id, member_id) values (new.team_id, new.id) on conflict do nothing;
  end if;
  return new;
end $$;

create trigger on_member_created
  after insert on public.team_members
  for each row execute function public.handle_new_member();

-- Emit events for automations.
create or replace function public.emit_entry_event()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.events (team_id, type, payload)
  values (new.team_id,
          case when tg_op = 'INSERT' and new.status = 'pending' then 'approval.requested'
               when tg_op = 'INSERT' then 'entry.recorded'
               else 'approval.' || new.status end,
          jsonb_build_object('entry_id', new.id, 'book_id', new.book_id, 'direction', new.direction,
                             'amount_kobo', new.amount_kobo, 'status', new.status));
  return new;
end $$;

create trigger entries_emit
  after insert or update on public.entries
  for each row execute function public.emit_entry_event();

-- ───────────── Row-level security ─────────────
alter table public.profiles enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.books enable row level security;
alter table public.entries enable row level security;
alter table public.monthly_items enable row level security;
alter table public.monthly_charges enable row level security;
alter table public.events enable row level security; -- no policies: only the service role (automations) reads it

create policy "profiles: read own and teammates" on public.profiles for select to authenticated
  using (id = auth.uid() or exists (
    select 1 from public.team_members a join public.team_members b on a.team_id = b.team_id
    where a.user_id = auth.uid() and b.user_id = profiles.id));
create policy "profiles: update own" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy "teams: members read" on public.teams for select to authenticated
  using (owner_id = auth.uid() or public.is_team_member(id));
create policy "teams: create your own" on public.teams for insert to authenticated
  with check (owner_id = auth.uid());
create policy "teams: owner updates" on public.teams for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "members: team reads" on public.team_members for select to authenticated
  using (public.is_team_member(team_id));
create policy "members: managers add" on public.team_members for insert to authenticated
  with check (public.is_team_manager(team_id) and role <> 'leader');
create policy "members: managers edit" on public.team_members for update to authenticated
  using (public.is_team_manager(team_id)) with check (public.is_team_manager(team_id));

create policy "books: managers read all, members their own" on public.books for select to authenticated
  using (public.is_team_manager(team_id) or public.owns_book(id));

create policy "entries: managers read all, members their own" on public.entries for select to authenticated
  using (public.is_team_manager(team_id) or public.owns_book(book_id));
create policy "entries: managers record" on public.entries for insert to authenticated
  with check (public.is_team_manager(team_id) and created_by = auth.uid()
              and exists (select 1 from public.books b where b.id = book_id and b.team_id = entries.team_id));
create policy "entries: members request payouts" on public.entries for insert to authenticated
  with check (public.owns_book(book_id) and direction = 'out' and status = 'pending' and created_by = auth.uid()
              and exists (select 1 from public.books b where b.id = book_id and b.team_id = entries.team_id));
create policy "entries: managers decide" on public.entries for update to authenticated
  using (public.is_team_manager(team_id) and status = 'pending')
  with check (public.is_team_manager(team_id));

create policy "monthly items: team reads" on public.monthly_items for select to authenticated
  using (public.is_team_member(team_id));
create policy "monthly items: managers manage" on public.monthly_items for all to authenticated
  using (public.is_team_manager(team_id)) with check (public.is_team_manager(team_id));

create policy "charges: managers read all, members their own" on public.monthly_charges for select to authenticated
  using (public.is_team_manager(team_id) or exists (
    select 1 from public.team_members m where m.id = member_id and m.user_id = auth.uid()));
create policy "charges: managers manage" on public.monthly_charges for all to authenticated
  using (public.is_team_manager(team_id)) with check (public.is_team_manager(team_id));

-- Helper functions are called by policies, not directly by the app.
revoke execute on function public.handle_new_user, public.handle_new_team, public.handle_new_member,
  public.emit_entry_event from public, anon, authenticated;
