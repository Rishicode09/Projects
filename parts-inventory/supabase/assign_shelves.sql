-- Fill in the designated shelf for every listed component.
-- Paste the whole file into the Supabase SQL Editor and click Run. Safe to run again.
-- Parts are matched by NAME (not number), so it works whatever part numbers you have used.

-- 1. The four shelf sections (in case they are missing)
insert into public.sections (code, name) values
  ('A', 'Engine parts'), ('B', 'Brakes & Suspension'), ('C', 'Interior'), ('D', 'Electronics')
on conflict (code) do update set name = excluded.name;

-- 2. Add any listed component you don't have yet (EXAMPLE part numbers: replace with real ones)
insert into public.parts (part_number, description, reorder_level)
select v.pn, v.name, v.reorder from (values
  ('11427953129', 'Oil filter element', 20, 'oil filter'),
  ('12120037244', 'Spark plug', 24, 'spark plug'),
  ('13718577170', 'Air filter element', 10, 'air filter element'),
  ('11657636100', 'Turbocharger', 1, 'turbo'),
  ('11627577200', 'Exhaust manifold', 1, 'exhaust manifold'),
  ('34116860242', 'Brake system: front brake pad set', 8, 'brake'),
  ('33536852100', 'Coil spring', 4, 'coil spring|^coils?$'),
  ('31316874500', 'Shock absorber', 4, 'shock absorber'),
  ('64119237555', 'Cabin air filter', 10, 'cabin'),
  ('63316962000', 'Interior light', 5, 'interior light'),
  ('72117251400', 'Seat belt', 2, 'seat ?belt'),
  ('12148631300', 'ECU (engine control unit)', 1, '\mecu\M|engine control unit'),
  ('62109287400', 'Odometer / instrument cluster', 1, 'odometer')
) as v(pn, name, reorder, pattern)
where not exists (select 1 from public.parts p where p.description ~* v.pattern)
on conflict (part_number) do nothing;

-- 3. Give each component its designated shelf (~* = case-insensitive match, | = "or")
update public.parts set section = 'A'
  where description ~* 'oil filter|spark plug|air filter element|turbo|exhaust manifold';
update public.parts set section = 'B'
  where description ~* 'brake|coil spring|^coils?$|shock absorber|suspension';
update public.parts set section = 'C'
  where description ~* 'cabin|interior light|seat ?belt';
update public.parts set section = 'D'
  where description ~* '\mecu\M|engine control unit|odometer|instrument cluster';

-- 4. Show the result: every part with its designated shelf
select p.part_number, p.description, coalesce(p.section || ' – ' || s.name, '(not assigned)') as designated_shelf
from public.parts p left join public.sections s on s.code = p.section
order by p.section nulls last, p.description;
