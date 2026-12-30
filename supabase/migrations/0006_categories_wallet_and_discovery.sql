-- Categories, search analytics, wallet deposits, subscription requests and slot alerts.

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_ar text not null,
  description text,
  icon_key text not null default 'sparkles',
  sort_order integer not null default 0,
  is_featured boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.products add column if not exists category_id uuid references public.categories(id) on delete set null;
alter table public.products add column if not exists is_available boolean not null default true;
alter table public.products add column if not exists available_slots integer;
alter table public.profiles add column if not exists wallet_balance numeric(12, 2) not null default 0 check (wallet_balance >= 0);

insert into public.categories (slug, name_ar, description, icon_key, sort_order, is_featured)
values
  ('AI', 'ذكاء اصطناعي', 'مساعدات الكتابة والصور والصوت بالذكاء الاصطناعي.', 'sparkles', 10, true),
  ('Design', 'تصميم', 'أدوات التصميم والمونتاج وصناعة المحتوى.', 'palette', 20, true),
  ('Productivity', 'إنتاجية', 'برامج الدراسة والعمل وتنظيم الملفات.', 'briefcase', 30, true),
  ('Assets', 'أصول رقمية', 'قوالب وصور وفيديوهات وملفات إبداعية.', 'layers', 40, true),
  ('Software', 'برامج', 'تراخيص البرامج وأنظمة التشغيل.', 'monitor', 50, false),
  ('Security', 'حماية وVPN', 'خدمات الخصوصية والاتصال الآمن.', 'shield', 60, false),
  ('Career', 'وظائف', 'أدوات تطوير المسار المهني.', 'badge', 70, false),
  ('Engineering', 'هندسة', 'برامج التصميم والنمذجة الهندسية.', 'ruler', 80, false),
  ('Membership', 'العضوية', 'مزايا وخصومات نادي المهندس.', 'crown', 90, false),
  ('Bundles', 'الباقات', 'مجموعات خدمات بسعر أوفر.', 'boxes', 100, true)
on conflict (slug) do update set
  name_ar = excluded.name_ar,
  description = excluded.description,
  icon_key = excluded.icon_key,
  sort_order = excluded.sort_order;

update public.products as product
set category_id = category.id
from public.categories as category
where product.category = category.slug
  and product.category_id is null;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'wallet_deposit_status') then
    create type public.wallet_deposit_status as enum ('pending', 'confirmed', 'rejected');
  end if;
  if not exists (select 1 from pg_type where typname = 'wallet_transaction_type') then
    create type public.wallet_transaction_type as enum ('deposit', 'bonus', 'purchase', 'refund', 'adjustment');
  end if;
end
$$;

create table if not exists public.wallet_deposits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  phone_last4 text not null check (phone_last4 ~ '^[0-9]{4}$'),
  status public.wallet_deposit_status not null default 'pending',
  bonus_amount numeric(12, 2) not null default 0,
  admin_note text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount numeric(12, 2) not null,
  type public.wallet_transaction_type not null,
  description text not null,
  reference_id uuid,
  created_at timestamptz not null default now()
);

create table if not exists public.search_events (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  query text not null check (char_length(query) between 2 and 120),
  results_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.subscription_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  service_name text not null,
  notes text,
  status text not null default 'new' check (status in ('new', 'reviewing', 'available', 'closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.slot_waitlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create index if not exists idx_wallet_deposits_status on public.wallet_deposits(status, created_at desc);
create index if not exists idx_wallet_transactions_user on public.wallet_transactions(user_id, created_at desc);
create index if not exists idx_search_events_query on public.search_events(query, created_at desc);

alter table public.categories enable row level security;
alter table public.wallet_deposits enable row level security;
alter table public.wallet_transactions enable row level security;
alter table public.search_events enable row level security;
alter table public.subscription_requests enable row level security;
alter table public.slot_waitlist enable row level security;

grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;
grant select, insert on public.wallet_deposits to authenticated;
grant select on public.wallet_transactions to authenticated;
grant insert on public.search_events to anon, authenticated;
grant select on public.search_events to authenticated;
grant select, insert on public.subscription_requests to authenticated;
grant select, insert, delete on public.slot_waitlist to authenticated;
grant all on public.wallet_deposits, public.wallet_transactions, public.subscription_requests, public.slot_waitlist to service_role;

create policy "Categories are publicly readable" on public.categories for select using (true);
create policy "Admins manage categories" on public.categories for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Users read own deposits" on public.wallet_deposits for select to authenticated using ((select auth.uid()) = user_id or (select public.is_admin()));
create policy "Users create own deposits" on public.wallet_deposits for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Admins manage deposits" on public.wallet_deposits for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Users read own wallet transactions" on public.wallet_transactions for select to authenticated using ((select auth.uid()) = user_id or (select public.is_admin()));
create policy "Admins manage wallet transactions" on public.wallet_transactions for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Anyone logs searches" on public.search_events for insert to anon, authenticated with check ((select auth.uid()) is null or user_id is null or (select auth.uid()) = user_id);
create policy "Admins read search analytics" on public.search_events for select to authenticated using ((select public.is_admin()));
create policy "Users manage own requests" on public.subscription_requests for select to authenticated using ((select auth.uid()) = user_id or (select public.is_admin()));
create policy "Users create own requests" on public.subscription_requests for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Admins manage requests" on public.subscription_requests for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Users manage own waitlist" on public.slot_waitlist for all to authenticated using ((select auth.uid()) = user_id or (select public.is_admin())) with check ((select auth.uid()) = user_id or (select public.is_admin()));

create or replace function public.purchase_with_wallet(p_product_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  product_row public.products%rowtype;
  current_balance numeric(12, 2);
  subscription_id uuid;
begin
  if current_user_id is null then raise exception 'authentication_required'; end if;
  select * into product_row from public.products where id = p_product_id and is_available = true;
  if not found then raise exception 'product_unavailable'; end if;
  select wallet_balance into current_balance from public.profiles where id = current_user_id for update;
  if current_balance < product_row.price then raise exception 'insufficient_balance'; end if;
  update public.profiles set wallet_balance = wallet_balance - product_row.price where id = current_user_id;
  insert into public.wallet_transactions (user_id, amount, type, description, reference_id)
  values (current_user_id, -product_row.price, 'purchase', 'شراء ' || product_row.name, p_product_id);
  insert into public.subscriptions (user_id, product_id, start_date, end_date, status)
  values (current_user_id, p_product_id, now(), now() + make_interval(days => product_row.duration_days), 'active')
  returning id into subscription_id;
  return subscription_id;
end;
$$;

revoke execute on function public.purchase_with_wallet(uuid) from public, anon;
grant execute on function public.purchase_with_wallet(uuid) to authenticated;

create or replace function public.confirm_wallet_deposit(p_deposit_id uuid)
returns numeric
language plpgsql
security definer
set search_path = ''
as $$
declare
  deposit_row public.wallet_deposits%rowtype;
  calculated_bonus numeric(12, 2);
begin
  if not public.is_admin() then raise exception 'admin_required'; end if;
  select * into deposit_row from public.wallet_deposits where id = p_deposit_id and status = 'pending' for update;
  if not found then raise exception 'deposit_not_pending'; end if;
  calculated_bonus := case when deposit_row.amount >= 1000 then 75 when deposit_row.amount >= 500 then 25 else 0 end;
  update public.wallet_deposits set status = 'confirmed', bonus_amount = calculated_bonus, reviewed_at = now() where id = p_deposit_id;
  update public.profiles set wallet_balance = wallet_balance + deposit_row.amount + calculated_bonus where id = deposit_row.user_id;
  insert into public.wallet_transactions (user_id, amount, type, description, reference_id) values (deposit_row.user_id, deposit_row.amount, 'deposit', 'إيداع رصيد مؤكد', p_deposit_id);
  if calculated_bonus > 0 then insert into public.wallet_transactions (user_id, amount, type, description, reference_id) values (deposit_row.user_id, calculated_bonus, 'bonus', 'مكافأة شحن المحفظة', p_deposit_id); end if;
  return deposit_row.amount + calculated_bonus;
end;
$$;

revoke execute on function public.confirm_wallet_deposit(uuid) from public, anon;
grant execute on function public.confirm_wallet_deposit(uuid) to authenticated;
