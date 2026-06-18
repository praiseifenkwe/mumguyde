-- Run this once in the Supabase SQL Editor to fix table-level permissions
-- that were lost when full_reset.sql dropped and recreated the public schema.

grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
