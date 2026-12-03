-- Sample shelves and parts. Safe to run again: existing rows are updated, not duplicated.
-- Part numbers use BMW's 11-digit format with the right main-group prefix (11 engine,
-- 34 brakes, 63 lights…), but they are EXAMPLES: replace them with your real numbers.
insert into public.bins (code, note) values
  ('A-01-01', 'Engine parts'), ('A-01-02', 'Engine parts'),
  ('B-02-01', 'Brakes & Suspension'), ('C-05-03', 'Interior'), ('D-01-01', 'Electronics')
on conflict (code) do update set note = excluded.note;

insert into public.parts (part_number, description, reorder_level, section) values
  -- Shelf A: Engine parts
  ('11427953129', 'Oil filter element', 20, 'A'),
  ('12120037244', 'Spark plug', 24, 'A'),
  ('13718577170', 'Air filter element', 10, 'A'),
  ('11657636100', 'Turbocharger', 1, 'A'),
  ('11627577200', 'Exhaust manifold', 1, 'A'),
  -- Shelf B: Brakes & Suspension
  ('34116860242', 'Brake system: front brake pad set', 8, 'B'),
  ('33536852100', 'Coil spring', 4, 'B'),
  ('31316874500', 'Shock absorber', 4, 'B'),
  -- Shelf C: Interior
  ('64119237555', 'Cabin air filter', 10, 'C'),
  ('63316962000', 'Interior light', 5, 'C'),
  ('72117251400', 'Seat belt', 2, 'C'),
  -- Shelf D: Electronics
  ('12148631300', 'ECU (engine control unit)', 1, 'D'),
  ('62109287400', 'Odometer / instrument cluster', 1, 'D')
on conflict (part_number) do update
  set description = excluded.description, section = excluded.section;
