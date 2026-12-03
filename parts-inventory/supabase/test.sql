-- Database rule tests. Run against a LOCAL database after loading schema + seed:
--   psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/test.sql
-- Runs in a transaction and rolls everything back.
begin;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@test.local'),
  ('00000000-0000-0000-0000-00000000000b', 'staff@test.local'),
  ('00000000-0000-0000-0000-00000000000c', 'new@test.local');
update public.profiles set role = 'admin', active = true where id = '00000000-0000-0000-0000-00000000000a';
update public.profiles set active = true where id = '00000000-0000-0000-0000-00000000000b';

create function pg_temp.should_fail(sql text, label text) returns void language plpgsql as $$
begin
  execute sql;
  raise exception 'FAIL: % (no error raised)', label;
exception when others then
  if sqlerrm like 'FAIL:%' then raise; end if;
  raise notice 'PASS: % — %', label, sqlerrm;
end $$;

create function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin
  if not ok then raise exception 'FAIL: %', label; end if;
  raise notice 'PASS: %', label;
end $$;

set local role authenticated;

-- Staff ---------------------------------------------------------------------
set local request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select public.record_movement('receive', '11427953129', null, 'A-01-01', 30);
select public.record_movement('move',    '11427953129', 'A-01-01', 'a-01-02', 10);
select public.record_movement('pick',    '11427953129', 'A-01-02', null, 4, 'Job 4471');
select pg_temp.check((select sum(qty) from public.stock) = 26, 'receive 30, move 10, pick 4 leaves 26');
select pg_temp.check(exists (select 1 from public.movements where note = 'Job 4471'), 'history keeps the note');

select pg_temp.should_fail($$ select public.record_movement('pick', '11427953129', 'A-01-02', null, 99) $$, 'cannot pick more than the shelf holds');
select pg_temp.should_fail($$ select public.record_movement('receive', '99999999999', null, 'A-01-01', 1) $$, 'unknown part rejected');
select pg_temp.should_fail($$ select public.record_movement('receive', '11427953129', null, 'Z-99-99', 1) $$, 'unknown shelf rejected');
select pg_temp.should_fail($$ select public.record_movement('move', '11427953129', 'A-01-01', 'A-01-01', 1) $$, 'cannot move to the same shelf');
select pg_temp.should_fail($$ select public.record_movement('receive', '11427953129', null, 'A-01-01', 0) $$, 'zero quantity rejected');
select pg_temp.should_fail($$ insert into public.parts (part_number, description) values ('12345678901', 'x') $$, 'staff cannot add parts');

select pg_temp.check((select section from public.parts where part_number = '11427953129') = 'A', 'oil filter''s designated shelf is A');
select pg_temp.should_fail($$ insert into public.sections (code, name) values ('E', 'Tyres') $$, 'staff cannot add shelf sections');

update public.stock set qty = 9999;            -- silently matches 0 rows under RLS
select pg_temp.check(not exists (select 1 from public.stock where qty = 9999), 'staff cannot edit stock directly');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.check((select role from public.profiles where id = auth.uid()) = 'staff', 'staff cannot promote themselves');
delete from public.movements;
select pg_temp.check((select count(*) from public.movements) = 3, 'history cannot be deleted');

-- Not yet approved ------------------------------------------------------------
set local request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';
select pg_temp.should_fail($$ select public.record_movement('receive', '11427953129', null, 'A-01-01', 1) $$, 'unapproved user blocked');
select pg_temp.check(not exists (select 1 from public.parts), 'unapproved user sees no parts');

-- Admin -----------------------------------------------------------------------
set local request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
select pg_temp.should_fail($$ update public.parts set section = 'Z' where part_number = '11427953129' $$, 'a part can only point at a section that exists');
update public.parts set reorder_level = 30 where part_number = '11427953129';
select pg_temp.check(exists (select 1 from public.low_stock where part_number = '11427953129'), 'low stock: 26 on hand vs reorder level 30');
update public.profiles set active = true where id = '00000000-0000-0000-0000-00000000000c';
select pg_temp.check((select active from public.profiles where id = '00000000-0000-0000-0000-00000000000c'), 'admin can approve a new user');
update public.profiles set role = 'staff' where id = auth.uid();
select pg_temp.check((select role from public.profiles where id = auth.uid()) = 'admin', 'admin cannot demote themselves');

reset role;
rollback;
\echo 'ALL DATABASE TESTS PASSED'
