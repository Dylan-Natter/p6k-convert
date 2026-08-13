-- FieldKit initial schema

create type job_status as enum ('scheduled', 'dispatched', 'on_site', 'completed', 'cancelled');
create type job_priority as enum ('urgent', 'normal', 'low');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  avatar_url text,
  role text not null default 'technician' check (role in ('admin', 'dispatcher', 'technician')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text,
  phone text,
  street text,
  city text,
  postcode text,
  notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table equipment (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  asset_tag text not null unique,
  category text not null check (category in ('van', 'power_tool', 'test_gear', 'ladder')),
  serial_number text,
  purchased_on date,
  last_serviced_on date,
  status text not null default 'available' check (status in ('available', 'in_use', 'maintenance', 'retired')),
  assigned_to uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table jobs (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  title text not null,
  description text,
  status job_status not null default 'scheduled',
  priority job_priority not null default 'normal',
  customer_id uuid not null references customers(id) on delete restrict,
  assigned_to uuid references profiles(id) on delete set null,
  scheduled_for timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  site_street text,
  site_city text,
  site_postcode text,
  estimated_hours numeric(5,2),
  actual_hours numeric(5,2),
  callout_fee_cents integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- which kit went out on which job
create table job_equipment (
  job_id uuid not null references jobs(id) on delete cascade,
  equipment_id uuid not null references equipment(id) on delete cascade,
  primary key (job_id, equipment_id)
);

create index jobs_status_scheduled_idx on jobs (scheduled_for) where status in ('scheduled', 'dispatched');
