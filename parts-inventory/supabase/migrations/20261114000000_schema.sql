-- =============================================================================
-- Parts Inventory (simple edition) — the whole database in one file.
-- Paste into the Supabase SQL editor, or run: supabase db reset (loads seed.sql too)
--
-- Rules in plain English:
--   • Two roles: staff (scan stock in/out/move) and admin (also manages parts,
--     bins and people). New sign-ups are inactive staff until an admin approves.
--   • Stock only changes through record_movement(), which refuses to go below 0.
--   • Every movement is kept forever with who did it and when (the history).
-- =============================================================================

create type public.role as enum ('staff', 'admin');
create type public.move_type as enum ('receive', 'pick', 'move');

-- People ----------------------------------------------------------------------
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  full_name  text not null default '',
  role       public.role not null default 'staff',
  active     boolean not null default false
);

-- Shelves (bins), e.g. A-03-02 = aisle A, rack 03, shelf 02 --------------------
create table public.bins (
  id    uuid primary key default gen_random_uuid(),
  code  text not null unique check (code ~ '^[A-Z]{1,2}-[0-9]{2}-[0-9]{2}$'),
  note  text
);

-- Parts: BMW part numbers are 11 digits, stored without spaces -----------------
create table public.parts (
  id             uuid primary key default gen_random_uuid(),
  part_number    text not null unique check (part_number ~ '^[0-9]{11}$'),
  description    text not null check (length(description) between 1 and 200),
  reorder_level  integer not null default 0 check (reorder_level >= 0)
);

-- How many of each part sit on each shelf --------------------------------------
create table public.stock (
  part_id  uuid not null references public.parts (id),
  bin_id   uuid not null references public.bins (id),
  qty      integer not null default 0 check (qty >= 0),
  primary key (part_id, bin_id)
);

-- History: one row per movement, never edited ----------------------------------
create table public.movements (
  id          bigint generated always as identity primary key,
  type        public.move_type not null,
  part_id     uuid not null references public.parts (id),
  from_bin    uuid references public.bins (id),
  to_bin      uuid references public.bins (id),
  qty         integer not null check (qty > 0),
  note        text check (length(note) <= 200),
  user_id     uuid not null references public.profiles (id),
  created_at  timestamptz not null default now()
);

-- Low-stock list: total across all shelves at or below the reorder level ------
create view public.low_stock with (security_invoker = true) as
select p.id, p.part_number, p.description, p.reorder_level,
       coalesce(sum(s.qty), 0)::int as on_hand
from public.parts p
left join public.stock s on s.part_id = p.id
group by p.id
having p.reorder_level > 0 and coalesce(sum(s.qty), 0) <= p.reorder_level;

-- Who is calling? -------------------------------------------------------------
create function public.my_role() returns public.role
language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid() and active
$$;

-- New sign-ups get an inactive staff profile ----------------------------------
create function public.on_signup() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name) values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end $$;

create trigger on_signup after insert on auth.users
  for each row execute function public.on_signup();

-- The ONLY way stock changes ---------------------------------------------------
create function public.record_movement(
  p_type move_type, p_part_number text, p_from text, p_to text, p_qty int, p_note text default null
) returns bigint
language plpgsql security definer set search_path = public as $$
declare
  v_part uuid; v_from uuid; v_to uuid; v_have int; v_id bigint;
begin
  if my_role() is null then raise exception 'Not signed in or not approved yet'; end if;
  if p_qty is null or p_qty < 1 then raise exception 'Quantity must be at least 1'; end if;

  select id into v_part from parts where part_number = p_part_number;
  if v_part is null then raise exception 'Unknown part %', p_part_number; end if;

  if p_type in ('pick', 'move') then
    select id into v_from from bins where code = upper(p_from);
    if v_from is null then raise exception 'Unknown shelf %', coalesce(p_from, '(none)'); end if;
    -- Lock the row so two people can't take the last item at the same moment.
    select qty into v_have from stock where part_id = v_part and bin_id = v_from for update;
    if coalesce(v_have, 0) < p_qty then
      raise exception 'Not enough stock on %: % available', upper(p_from), coalesce(v_have, 0);
    end if;
    update stock set qty = qty - p_qty where part_id = v_part and bin_id = v_from;
  end if;

  if p_type in ('receive', 'move') then
    select id into v_to from bins where code = upper(p_to);
    if v_to is null then raise exception 'Unknown shelf %', coalesce(p_to, '(none)'); end if;
    if v_to = v_from then raise exception 'Pick a different shelf to move to'; end if;
    insert into stock (part_id, bin_id, qty) values (v_part, v_to, p_qty)
      on conflict (part_id, bin_id) do update set qty = stock.qty + excluded.qty;
  end if;

  insert into movements (type, part_id, from_bin, to_bin, qty, note, user_id)
  values (p_type, v_part, v_from, v_to, p_qty, nullif(trim(p_note), ''), auth.uid())
  returning id into v_id;
  return v_id;
end $$;

revoke execute on function public.record_movement from public, anon;
grant execute on function public.record_movement to authenticated;

-- Security: Row Level Security on every table (deny unless a policy allows) ---
alter table public.profiles  enable row level security;
alter table public.bins      enable row level security;
alter table public.parts     enable row level security;
alter table public.stock     enable row level security;
alter table public.movements enable row level security;

-- Any approved staff member can read everything stock-related.
create policy "staff read" on public.bins      for select to authenticated using (my_role() is not null);
create policy "staff read" on public.parts     for select to authenticated using (my_role() is not null);
create policy "staff read" on public.stock     for select to authenticated using (my_role() is not null);
create policy "staff read" on public.movements for select to authenticated using (my_role() is not null);

-- Admins manage parts and shelves.
create policy "admin write" on public.parts for all to authenticated
  using (my_role() = 'admin') with check (my_role() = 'admin');
create policy "admin write" on public.bins for all to authenticated
  using (my_role() = 'admin') with check (my_role() = 'admin');

-- Profiles: you can always see your own (even before approval); approved staff
-- see colleagues' names (for the history). Admins can change anyone's role or
-- approval EXCEPT their own (no lock-outs, no self-promotion).
create policy "read profiles" on public.profiles for select to authenticated
  using (id = auth.uid() or my_role() is not null);
create policy "admin manage others" on public.profiles for update to authenticated
  using (my_role() = 'admin' and id <> auth.uid())
  with check (my_role() = 'admin' and id <> auth.uid());

-- No insert/update/delete policies on stock or movements: nobody can edit them
-- directly. They only change through record_movement().

revoke all on all tables in schema public from anon;
grant select on public.low_stock to authenticated;
