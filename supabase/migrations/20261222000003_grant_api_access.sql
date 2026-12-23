-- Row-level security decides which rows; these grants allow signed-in users to reach the tables at all.
grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update on public.teams to authenticated;
grant select, insert, update on public.team_members to authenticated;
grant select on public.books to authenticated;
grant select, insert, update on public.entries to authenticated;
grant select, insert, update, delete on public.monthly_items to authenticated;
grant select, insert, update, delete on public.monthly_charges to authenticated;
grant select on public.book_balances to authenticated;
-- Signed-out visitors get nothing.
revoke all on all tables in schema public from anon;
