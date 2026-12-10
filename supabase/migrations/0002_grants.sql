-- BalikGamit: table privileges for the Data API roles.
-- Newer Supabase projects do not grant these automatically on new tables.
-- Grants only open the tables; Row Level Security (0001_init.sql) still
-- decides which rows each role can see or change.

grant usage on schema public to anon, authenticated;

-- Signed-out visitors: the public board and the category list only.
grant select on public.categories to anon;
grant select on public.public_board to anon, authenticated;

-- Signed-in users: table access, filtered row by row by RLS.
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to anon, authenticated;

-- status_history is written only by the trigger; users may read (staff, via RLS).
revoke insert, update, delete on public.status_history from authenticated;
