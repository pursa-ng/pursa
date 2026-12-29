-- Keep pg_net out of the public schema (security advisor).
drop extension if exists pg_net;
create extension if not exists pg_net with schema extensions;
