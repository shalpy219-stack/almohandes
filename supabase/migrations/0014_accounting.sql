-- Secure accounting records for the admin finance center.
-- Existing confirmed cash orders and wallet purchases remain the source of truth
-- for automatic sales revenue; these tables hold only manual/off-platform data.

create table if not exists public.accounting_suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  service_type text not null default 'عام' check (char_length(service_type) between 2 and 120),
  phone text check (phone is null or char_length(phone) between 8 and 20),
  email text check (email is null or char_length(email) <= 254),
  amount_due numeric(12, 2) not null default 0 check (amount_due >= 0),
  payment_status text not null default 'pending' check (payment_status in ('paid', 'pending', 'partial')),
  notes text check (notes is null or char_length(notes) <= 1000),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.accounting_revenues (
  id uuid primary key default gen_random_uuid(),
  description text not null check (char_length(description) between 2 and 240),
  amount numeric(12, 2) not null check (amount > 0),
  customer_name text check (customer_name is null or char_length(customer_name) <= 120),
  service_name text check (service_name is null or char_length(service_name) <= 120),
  occurred_at date not null default current_date,
  notes text check (notes is null or char_length(notes) <= 1000),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.accounting_expenses (
  id uuid primary key default gen_random_uuid(),
  description text not null check (char_length(description) between 2 and 240),
  amount numeric(12, 2) not null check (amount > 0),
  category text not null default 'تشغيل' check (char_length(category) between 2 and 120),
  supplier_id uuid references public.accounting_suppliers(id) on delete set null,
  occurred_at date not null default current_date,
  notes text check (notes is null or char_length(notes) <= 1000),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_accounting_revenues_date on public.accounting_revenues(occurred_at desc);
create index if not exists idx_accounting_expenses_date on public.accounting_expenses(occurred_at desc);
create index if not exists idx_accounting_expenses_supplier on public.accounting_expenses(supplier_id);
create index if not exists idx_accounting_suppliers_status on public.accounting_suppliers(payment_status);

alter table public.accounting_suppliers enable row level security;
alter table public.accounting_revenues enable row level security;
alter table public.accounting_expenses enable row level security;

revoke all on public.accounting_suppliers, public.accounting_revenues, public.accounting_expenses from public, anon;
grant select, insert, update, delete on public.accounting_suppliers, public.accounting_revenues, public.accounting_expenses to authenticated;
grant all on public.accounting_suppliers, public.accounting_revenues, public.accounting_expenses to service_role;

drop policy if exists "Admins manage accounting suppliers" on public.accounting_suppliers;
create policy "Admins manage accounting suppliers" on public.accounting_suppliers
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "Admins manage accounting revenues" on public.accounting_revenues;
create policy "Admins manage accounting revenues" on public.accounting_revenues
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "Admins manage accounting expenses" on public.accounting_expenses;
create policy "Admins manage accounting expenses" on public.accounting_expenses
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create or replace function public.touch_accounting_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists accounting_suppliers_touch_updated_at on public.accounting_suppliers;
create trigger accounting_suppliers_touch_updated_at before update on public.accounting_suppliers
  for each row execute function public.touch_accounting_updated_at();

drop trigger if exists accounting_revenues_touch_updated_at on public.accounting_revenues;
create trigger accounting_revenues_touch_updated_at before update on public.accounting_revenues
  for each row execute function public.touch_accounting_updated_at();

drop trigger if exists accounting_expenses_touch_updated_at on public.accounting_expenses;
create trigger accounting_expenses_touch_updated_at before update on public.accounting_expenses
  for each row execute function public.touch_accounting_updated_at();

revoke execute on function public.touch_accounting_updated_at() from public, anon, authenticated;
grant execute on function public.touch_accounting_updated_at() to service_role;
