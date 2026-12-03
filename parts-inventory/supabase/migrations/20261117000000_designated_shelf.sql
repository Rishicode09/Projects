-- Designated shelf: each part has a home section of the warehouse.
-- A section is an aisle letter; shelf codes start with it (A-01-01 is in section A).
-- Run once in the Supabase SQL Editor after the first schema file.

create table public.sections (
  code  text primary key check (code ~ '^[A-Z]{1,2}$'),
  name  text not null check (length(name) between 1 and 60)
);

alter table public.parts add column section text references public.sections (code);

alter table public.sections enable row level security;
create policy "staff read" on public.sections for select to authenticated using (my_role() is not null);
create policy "admin write" on public.sections for all to authenticated
  using (my_role() = 'admin') with check (my_role() = 'admin');

insert into public.sections (code, name) values
  ('A', 'Engine parts'),
  ('B', 'Brakes & Suspension'),
  ('C', 'Interior'),
  ('D', 'Electronics');
