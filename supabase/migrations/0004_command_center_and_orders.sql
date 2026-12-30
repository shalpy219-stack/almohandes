alter table public.profiles
  add column if not exists last_seen_at timestamptz;

grant update (last_seen_at) on table public.profiles to authenticated;

drop policy if exists "Users update own activity" on public.profiles;
create policy "Users update own activity"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

do $$
begin
  if not exists (select 1 from pg_type where typname = 'pending_order_status') then
    create type public.pending_order_status as enum ('pending', 'confirmed', 'rejected');
  end if;
end
$$;

create table if not exists public.pending_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  payer_phone text not null check (char_length(payer_phone) between 8 and 20),
  amount_paid numeric(10, 2) not null check (amount_paid >= 0),
  status public.pending_order_status not null default 'pending',
  admin_note text,
  confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_pending_orders_status_created
  on public.pending_orders(status, created_at desc);
create index if not exists idx_pending_orders_user
  on public.pending_orders(user_id);

alter table public.pending_orders enable row level security;
revoke all on table public.pending_orders from anon, authenticated;
grant select, insert, update, delete on table public.pending_orders to authenticated;
grant all on table public.pending_orders to service_role;

drop policy if exists "Users read own pending orders" on public.pending_orders;
create policy "Users read own pending orders"
  on public.pending_orders for select
  to authenticated
  using ((select auth.uid()) = user_id or (select public.is_admin()));

drop policy if exists "Users create their own pending orders" on public.pending_orders;
create policy "Users create their own pending orders"
  on public.pending_orders for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Admins manage pending orders" on public.pending_orders;
create policy "Admins manage pending orders"
  on public.pending_orders for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
