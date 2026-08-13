-- Invoicing, access control, and the updated_at plumbing

create table invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  job_id uuid not null references jobs(id) on delete restrict,
  customer_id uuid not null references customers(id) on delete restrict,
  status text not null default 'draft' check (status in ('draft', 'sent', 'paid', 'void')),
  issued_on date,
  due_on date,
  paid_on date,
  labour_cents integer not null default 0,
  parts_cents integer not null default 0,
  vat_rate numeric(4,3) not null default 0.200,
  total_cents integer not null default 0,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- jobs.reference was assigned client-side and kept colliding; invoices carry the number now
alter table jobs drop column reference;
alter table jobs add column job_number serial;

create or replace function touch_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger jobs_touch before update on jobs
  for each row execute function touch_updated_at();
create trigger invoices_touch before update on invoices
  for each row execute function touch_updated_at();

-- stamp the completion time whenever a job lands in completed
create or replace function stamp_job_completion() returns trigger as $$
begin
  if new.status = 'completed' and old.status is distinct from 'completed' then
    new.completed_at = now();
  end if;
  return new;
end;
$$ language plpgsql;

create trigger jobs_stamp_completion before update on jobs
  for each row execute function stamp_job_completion();

-- keep the invoice total in step with its parts
create or replace function recalc_invoice_total() returns trigger as $$
begin
  new.total_cents = round((new.labour_cents + new.parts_cents) * (1 + new.vat_rate));
  return new;
end;
$$ language plpgsql;

create trigger invoices_recalc before insert or update on invoices
  for each row execute function recalc_invoice_total();

alter table profiles   enable row level security;
alter table customers  enable row level security;
alter table equipment  enable row level security;
alter table jobs       enable row level security;
alter table invoices   enable row level security;

create policy "own profile readable" on profiles
  for select using (auth.uid() = id);
create policy "own profile updatable" on profiles
  for update using (auth.uid() = id);

create policy "staff read customers" on customers
  for select to authenticated using (true);
create policy "dispatchers write customers" on customers
  for all to authenticated
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('admin', 'dispatcher')));

create policy "staff read equipment" on equipment
  for select to authenticated using (true);

create policy "technicians read own jobs" on jobs
  for select to authenticated
  using (
    assigned_to = auth.uid()
    or exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('admin', 'dispatcher'))
  );
create policy "technicians update own jobs" on jobs
  for update to authenticated using (assigned_to = auth.uid());
create policy "dispatchers manage jobs" on jobs
  for all to authenticated
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('admin', 'dispatcher')));

create policy "admins only for invoices" on invoices
  for all to authenticated
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'));
