-- Wahid Auto Rent v3
-- Additive only: no table or column is dropped, no existing value is lost.
-- The old app keeps working after this runs.

-- 1. Rentals: return details, fees, payments, contract number, cancel status
alter table public.rentals drop constraint if exists rentals_status_check;
alter table public.rentals add constraint rentals_status_check
  check (status in ('Active', 'Returned', 'Cancelled'));

alter table public.rentals
  add column if not exists contract_no    integer,
  add column if not exists mileage_in     integer,
  add column if not exists fuel_out       smallint check (fuel_out between 0 and 8),
  add column if not exists fuel_in        smallint check (fuel_in between 0 and 8),
  add column if not exists extra_km_fee   numeric not null default 0,
  add column if not exists late_fee       numeric not null default 0,
  add column if not exists fuel_fee       numeric not null default 0,
  add column if not exists other_fee      numeric not null default 0,
  add column if not exists other_fee_note text,
  add column if not exists discount       numeric not null default 0,
  add column if not exists paid_amount    numeric,
  add column if not exists damages_out    jsonb,
  add column if not exists damages_in     jsonb not null default '[]'::jsonb,
  add column if not exists notes          text,
  add column if not exists cancelled_at   timestamptz,
  add column if not exists updated_at     timestamptz default now();

-- Contract numbers: existing contracts numbered in creation order, new ones continue.
create sequence if not exists public.rental_contract_no_seq;
with ordered as (
  select id, row_number() over (order by created_at, id) as n from public.rentals
)
update public.rentals r set contract_no = ordered.n
from ordered where ordered.id = r.id and r.contract_no is null;
select setval('public.rental_contract_no_seq',
              coalesce((select max(contract_no) from public.rentals), 0) + 1, false);
alter table public.rentals alter column contract_no set default nextval('public.rental_contract_no_seq');
create unique index if not exists rentals_contract_no_key on public.rentals (contract_no);

-- Rentals are paid up front: existing contracts count as fully paid.
update public.rentals set paid_amount = total_cost where paid_amount is null;

-- 2. Cars: papers and service reminders
alter table public.cars
  add column if not exists plate            text,
  add column if not exists insurance_until  date,
  add column if not exists inspection_until date,
  add column if not exists next_oil_km      integer,
  add column if not exists notes            text;

-- 3. Customers: notes and blacklist
alter table public.customers
  add column if not exists notes       text,
  add column if not exists blacklisted boolean not null default false;

-- 4. History of every contract (created, returned, return undone, paid, ...)
create table if not exists public.rental_events (
  id         uuid primary key default gen_random_uuid(),
  rental_id  uuid not null references public.rentals (id) on delete cascade,
  kind       text not null,
  detail     jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists rental_events_rental_id_idx on public.rental_events (rental_id, created_at);

-- 5. Car expenses (oil, repairs, insurance...) for profit per car
create table if not exists public.car_expenses (
  id         uuid primary key default gen_random_uuid(),
  car_id     uuid not null references public.cars (id) on delete cascade,
  spent_on   date not null default current_date,
  category   text not null default 'other',
  amount     numeric not null check (amount >= 0),
  km         integer,
  note       text,
  created_at timestamptz not null default now()
);
create index if not exists car_expenses_car_id_idx on public.car_expenses (car_id, spent_on);

-- 6. Settings shared by every phone
create table if not exists public.app_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);
insert into public.app_settings (key, value) values
  ('rental', '{"daily_rate": 8000, "km_per_day": 300, "extra_km_price": 15, "fuel_bar_price": 250, "late_grace_hours": 2}'::jsonb)
on conflict (key) do nothing;

-- Same access model as the existing tables (no login, by choice).
alter table public.rental_events enable row level security;
alter table public.car_expenses  enable row level security;
alter table public.app_settings  enable row level security;
drop policy if exists "Allow all access on rental_events" on public.rental_events;
drop policy if exists "Allow all access on car_expenses"  on public.car_expenses;
drop policy if exists "Allow all access on app_settings"  on public.app_settings;
create policy "Allow all access on rental_events" on public.rental_events for all using (true) with check (true);
create policy "Allow all access on car_expenses"  on public.car_expenses  for all using (true) with check (true);
create policy "Allow all access on app_settings"  on public.app_settings  for all using (true) with check (true);

-- 7. Customer ID photos: no more public links. The app opens them with short signed links.
update storage.buckets set public = false where id = 'customer-ids';
