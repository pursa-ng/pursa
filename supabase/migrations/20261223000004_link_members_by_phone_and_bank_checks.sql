-- Applied to project pyhayvkmnxtbhtgnarsr on 23 Dec 2026 (link_members_by_phone).
-- Phones stored as international digits (2348031234567); a first sign-in links to the book a leader made for that number.
-- Also adds bank_checks for Books vs bank. See the Supabase migration history for the exact SQL.
create or replace function public.normalize_ng_phone(p text)
returns text language sql immutable set search_path = public as $$
  select case
    when p is null or regexp_replace(p, '\D', '', 'g') = '' then null
    when regexp_replace(p, '\D', '', 'g') like '234%' then regexp_replace(p, '\D', '', 'g')
    when regexp_replace(p, '\D', '', 'g') like '0%' then '234' || substr(regexp_replace(p, '\D', '', 'g'), 2)
    else '234' || regexp_replace(p, '\D', '', 'g')
  end
$$;

create or replace function public.team_members_normalize_phone()
returns trigger language plpgsql set search_path = public as $$
begin new.phone := public.normalize_ng_phone(new.phone); return new; end $$;
create trigger team_members_phone before insert or update of phone on public.team_members
  for each row execute function public.team_members_normalize_phone();
create index if not exists team_members_phone_idx on public.team_members (phone) where user_id is null;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare existing_name text;
begin
  select display_name into existing_name from public.team_members
  where phone = public.normalize_ng_phone(new.phone) and user_id is null order by created_at limit 1;
  insert into public.profiles (id, phone, full_name) values (new.id, new.phone, existing_name) on conflict (id) do nothing;
  update public.team_members set user_id = new.id where phone = public.normalize_ng_phone(new.phone) and user_id is null;
  return new;
end $$;

create or replace function public.handle_user_phone_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.phone is distinct from old.phone and new.phone is not null then
    update public.profiles set phone = new.phone where id = new.id;
    update public.team_members set user_id = new.id where phone = public.normalize_ng_phone(new.phone) and user_id is null;
  end if;
  return new;
end $$;
create trigger on_auth_user_phone_changed after update of phone on auth.users
  for each row execute function public.handle_user_phone_change();

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.handle_user_phone_change() from public, anon, authenticated;
revoke execute on function public.team_members_normalize_phone() from public, anon, authenticated;

create table public.bank_checks (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  bank_balance_kobo bigint not null,
  books_total_kobo bigint not null,
  note text,
  created_by uuid not null default auth.uid() references public.profiles(id),
  created_at timestamptz not null default now()
);
alter table public.bank_checks enable row level security;
create policy "bank checks: managers read" on public.bank_checks for select to authenticated using (private.is_team_manager(team_id));
create policy "bank checks: managers record" on public.bank_checks for insert to authenticated
  with check (private.is_team_manager(team_id) and created_by = auth.uid());
grant select, insert on public.bank_checks to authenticated;
