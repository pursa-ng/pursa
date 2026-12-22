-- Keep the access helpers out of the public API (Supabase security advisor).
create schema if not exists private;
grant usage on schema private to authenticated;

alter function public.my_role(uuid) set schema private;
alter function public.is_team_member(uuid) set schema private;
alter function public.is_team_manager(uuid) set schema private;
alter function public.owns_book(uuid) set schema private;

revoke execute on function private.my_role(uuid), private.is_team_member(uuid), private.is_team_manager(uuid), private.owns_book(uuid) from public, anon;
grant execute on function private.my_role(uuid), private.is_team_member(uuid), private.is_team_manager(uuid), private.owns_book(uuid) to authenticated;

comment on table public.events is 'Outbox for n8n/Make automations. Read only with the service role; no client access by design.';
