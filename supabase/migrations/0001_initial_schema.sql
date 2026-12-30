create extension if not exists pgcrypto;

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  price numeric(10, 2) not null check (price >= 0),
  old_price numeric(10, 2) check (old_price is null or old_price >= price),
  duration_days integer not null check (duration_days > 0),
  duration_label text not null,
  warranty text not null,
  type text not null,
  category text not null,
  is_vip_membership boolean not null default false,
  image_url text,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  is_vip boolean not null default false,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

create type public.subscription_status as enum (
  'active',
  'expired',
  'cancelled'
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  start_date timestamptz not null default now(),
  end_date timestamptz not null,
  status public.subscription_status not null default 'active',
  access_details text,
  created_at timestamptz not null default now(),
  constraint subscriptions_valid_dates check (end_date > start_date)
);

create index idx_products_category on public.products(category);
create index idx_subscriptions_user_status on public.subscriptions(user_id, status);
create index idx_subscriptions_product_id on public.subscriptions(product_id);
create index idx_subscriptions_active_end_date
  on public.subscriptions(end_date)
  where status = 'active';

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

insert into public.profiles (id, full_name)
select id, raw_user_meta_data ->> 'full_name'
from auth.users
on conflict (id) do nothing;

alter table public.products enable row level security;
alter table public.profiles enable row level security;
alter table public.subscriptions enable row level security;

revoke all on table public.products from anon, authenticated;
revoke all on table public.profiles from anon, authenticated;
revoke all on table public.subscriptions from anon, authenticated;

grant select on table public.products to anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (full_name) on table public.profiles to authenticated;
grant select on table public.subscriptions to authenticated;
grant all on table public.products to service_role;
grant all on table public.profiles to service_role;
grant all on table public.subscriptions to service_role;

create policy "Products are publicly readable"
  on public.products for select
  to anon, authenticated
  using (true);

create policy "Users can read their own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Users can update their own profile name"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "Users can read their own subscriptions"
  on public.subscriptions for select
  to authenticated
  using ((select auth.uid()) = user_id);
