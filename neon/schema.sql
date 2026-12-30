-- ============================================================================
-- «المهندس» — مخطط Neon (Postgres) النظيف
-- مُولَّد من supabase/migrations/0001..0017 بعد تطبيق كل التعديلات بالترتيب.
-- يُشغَّل مرة واحدة على قاعدة Neon فارغة، ثم يُشغَّل neon/seed.sql بعده.
--
-- ما حُذف/استُبدل مقارنة بـSupabase:
--   * لا مراجع auth.users ولا auth.uid() ولا مخطط auth إطلاقًا.
--   * لا سياسات RLS ولا "enable row level security" ولا منح anon/authenticated/
--     service_role: الحماية مسؤولية طبقة التطبيق (الخادم يتصل بمستخدم Neon واحد).
--   * لا storage buckets/policies (trust-wall, payment-proofs, product-images,
--     hero-offers): تُستبدل بتخزين ملفات خارجي؛ أعمدة *_path/image_url باقية كما هي.
--   * جدول app_users جديد يحل محل auth.users، وprofiles.id يرتبط به.
--     trigger على app_users ينشئ صف profiles تلقائيًا (بديل on_auth_user_created).
--   * is_admin() أصبحت is_admin(p_user_id uuid).
--
-- تغييرات توقيع الدوال (RPC) — يجب تحديث كود التطبيق وفقها:
--   * admin_create_subscription(p_admin_user_id, p_user_id, p_product_id,
--       p_start_date, p_end_date, p_status default 'active')
--       [أُضيف p_admin_user_id أول وسيط؛ كان يُستنتج من auth.uid()]
--   * confirm_pending_order(p_admin_user_id, p_order_id)
--       [أُضيف p_admin_user_id]
--   * confirm_wallet_deposit(p_admin_user_id, p_deposit_id)
--       [أُضيف p_admin_user_id]
--   * purchase_with_wallet(p_user_id, p_product_id, p_idempotency_key)
--       [أُضيف p_user_id أول وسيط؛ النسخة أحادية الوسيط القديمة محذوفة
--        كما في 0013 الذي أبطلها]
--   * consume_rate_limit(p_bucket_key, p_limit, p_window_seconds) — بلا تغيير.
--   * get_public_trust_metrics() — بلا تغيير.
--   تنبيه أمني: p_admin_user_id/p_user_id يجب أن يأتيا من جلسة الخادم الموثقة
--   فقط، لا من مدخلات العميل، لأن الدوال لم تعد تتحقق من هوية المتصل بنفسها.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- الأنواع
-- ----------------------------------------------------------------------------
create type public.subscription_status as enum ('active', 'expired', 'cancelled');
create type public.support_ticket_status as enum ('open', 'in_progress', 'closed');
create type public.pending_order_status as enum ('pending', 'confirmed', 'rejected');
create type public.wallet_deposit_status as enum ('pending', 'confirmed', 'rejected');
create type public.wallet_transaction_type as enum ('deposit', 'bonus', 'purchase', 'refund', 'adjustment');

-- ----------------------------------------------------------------------------
-- المستخدمون (بديل auth.users)
-- email/password_hash قابلان لأن يكونا NULL لدعم تسجيل الدخول برقم الهاتف
-- (0010)؛ uniqueness على email تسمح بعدة NULL في Postgres.
-- ----------------------------------------------------------------------------
create table public.app_users (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  password_hash text,
  full_name text,
  role text not null default 'user' check (role in ('user', 'admin')),
  phone text,
  created_at timestamptz not null default now()
);

create unique index app_users_phone_unique
  on public.app_users(phone) where phone is not null;

create unique index app_users_email_lower_unique
  on public.app_users(lower(trim(email))) where email is not null;

-- ----------------------------------------------------------------------------
-- التصنيفات والمنتجات
-- ----------------------------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_ar text not null,
  description text,
  icon_key text not null default 'sparkles',
  sort_order integer not null default 0,
  is_featured boolean not null default false,
  created_at timestamptz not null default now()
);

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
  created_at timestamptz not null default now(),
  category_id uuid references public.categories(id) on delete set null,
  is_available boolean not null default true,
  available_slots integer,
  is_featured boolean not null default false,
  featured_rank integer not null default 0,
  sales_count integer not null default 0 check (sales_count >= 0),
  activation_label text not null default 'تفعيل سريع'
    check (char_length(activation_label) between 2 and 80),
  image_storage_path text
);

create index idx_products_category on public.products(category);

-- ----------------------------------------------------------------------------
-- الملفات الشخصية (مرتبطة بـapp_users بدل auth.users)
-- ----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references public.app_users(id) on delete cascade,
  full_name text,
  is_vip boolean not null default false,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now(),
  email text,
  last_seen_at timestamptz,
  wallet_balance numeric(12, 2) not null default 0 check (wallet_balance >= 0),
  phone text,
  contact_email text
);

create unique index profiles_phone_unique
  on public.profiles(phone) where phone is not null;

-- بديل handle_new_user + trigger on_auth_user_created على auth.users.
create or replace function public.handle_new_app_user()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  insert into public.profiles (id, email, contact_email, phone, full_name, role)
  values (new.id, new.email, new.email, new.phone, new.full_name, new.role)
  on conflict (id) do update set
    email = coalesce(excluded.email, public.profiles.email),
    contact_email = coalesce(excluded.contact_email, public.profiles.contact_email),
    phone = coalesce(excluded.phone, public.profiles.phone),
    full_name = coalesce(public.profiles.full_name, excluded.full_name);
  return new;
end;
$$;

create trigger on_app_user_created
  after insert on public.app_users
  for each row execute function public.handle_new_app_user();

-- بديل is_admin() المعتمدة على auth.uid().
create or replace function public.is_admin(p_user_id uuid)
returns boolean
language sql
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = p_user_id and role = 'admin'
  );
$$;

-- ----------------------------------------------------------------------------
-- الطلبات المعلقة والاشتراكات
-- (pending_orders قبل subscriptions لأن subscriptions.source_order_id يشير إليها)
-- ملحوظة: amount_paid numeric(10,2) check >= 0 كما أنشأها 0004 فعليًا؛
-- نسخة 0009 (numeric(12,2) check > 0) كانت create-if-not-exists فلم تُطبق.
-- ----------------------------------------------------------------------------
create table public.pending_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.app_users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  payer_phone text not null check (char_length(payer_phone) between 8 and 20),
  amount_paid numeric(10, 2) not null check (amount_paid >= 0),
  status public.pending_order_status not null default 'pending',
  admin_note text,
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  payment_proof_path text,
  idempotency_key uuid
);

create index idx_pending_orders_status_created
  on public.pending_orders(status, created_at desc);
create index idx_pending_orders_user
  on public.pending_orders(user_id);
create unique index pending_orders_user_idempotency_unique
  on public.pending_orders(user_id, idempotency_key)
  where idempotency_key is not null;

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.app_users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  start_date timestamptz not null default now(),
  end_date timestamptz not null,
  status public.subscription_status not null default 'active',
  access_details text,
  created_at timestamptz not null default now(),
  source_order_id uuid references public.pending_orders(id) on delete set null,
  constraint subscriptions_valid_dates check (end_date > start_date)
);

create index idx_subscriptions_user_status
  on public.subscriptions(user_id, status);
create index idx_subscriptions_product_id
  on public.subscriptions(product_id);
create index idx_subscriptions_active_end_date
  on public.subscriptions(end_date)
  where status = 'active';
create unique index subscriptions_source_order_unique
  on public.subscriptions(source_order_id)
  where source_order_id is not null;

-- ----------------------------------------------------------------------------
-- الدعم
-- ----------------------------------------------------------------------------
create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.app_users(id) on delete cascade,
  subject text not null check (char_length(subject) between 3 and 140),
  message text not null check (char_length(message) between 5 and 4000),
  status public.support_ticket_status not null default 'open',
  admin_reply text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_support_tickets_user_created
  on public.support_tickets(user_id, created_at desc);
create index idx_support_tickets_status
  on public.support_tickets(status);

-- ----------------------------------------------------------------------------
-- المحفظة
-- ----------------------------------------------------------------------------
create table public.wallet_deposits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.app_users(id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  phone_last4 text not null check (phone_last4 ~ '^[0-9]{4}$'),
  status public.wallet_deposit_status not null default 'pending',
  bonus_amount numeric(12, 2) not null default 0,
  admin_note text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  payment_proof_path text,
  idempotency_key uuid
);

create index idx_wallet_deposits_status
  on public.wallet_deposits(status, created_at desc);
create unique index wallet_deposits_user_idempotency_unique
  on public.wallet_deposits(user_id, idempotency_key)
  where idempotency_key is not null;

create table public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.app_users(id) on delete cascade,
  amount numeric(12, 2) not null,
  type public.wallet_transaction_type not null,
  description text not null,
  reference_id uuid,
  created_at timestamptz not null default now()
);

create index idx_wallet_transactions_user
  on public.wallet_transactions(user_id, created_at desc);

create table public.wallet_purchase_requests (
  user_id uuid not null references public.app_users(id) on delete cascade,
  idempotency_key uuid not null,
  product_id uuid not null references public.products(id) on delete restrict,
  subscription_id uuid references public.subscriptions(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, idempotency_key)
);

-- ----------------------------------------------------------------------------
-- الاكتشاف: بحث، طلبات خدمة، قائمة انتظار
-- ----------------------------------------------------------------------------
create table public.search_events (
  id bigint generated always as identity primary key,
  user_id uuid references public.app_users(id) on delete set null,
  query text not null check (char_length(query) between 2 and 120),
  results_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index idx_search_events_query
  on public.search_events(query, created_at desc);

create table public.subscription_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.app_users(id) on delete cascade,
  service_name text not null,
  notes text,
  status text not null default 'new'
    check (status in ('new', 'reviewing', 'available', 'closed')),
  created_at timestamptz not null default now()
);

create table public.slot_waitlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.app_users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

-- ----------------------------------------------------------------------------
-- الصفحة الرئيسية والإعدادات والثقة
-- ----------------------------------------------------------------------------
create table public.site_settings (
  id text primary key default 'main' check (id = 'main'),
  customer_base integer not null default 700 check (customer_base >= 0),
  rating_base_count integer not null default 250 check (rating_base_count >= 0),
  rating_base_average numeric(2, 1) not null default 4.8
    check (rating_base_average between 0 and 5),
  featured_mode text not null default 'manual'
    check (featured_mode in ('auto', 'manual')),
  trust_wall_layout text not null default 'grid'
    check (trust_wall_layout in ('grid', 'slider')),
  trust_wall_limit integer not null default 9
    check (trust_wall_limit between 1 and 30),
  updated_at timestamptz not null default now(),
  subscription_base integer not null default 1000 check (subscription_base >= 0),
  service_directory jsonb
);

create table public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.app_users(id) on delete set null,
  product_id uuid references public.products(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.trust_media (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  storage_path text,
  category text not null default 'testimonial'
    check (category in ('testimonial', 'payment')),
  alt_text text not null default 'تجربة عميل مع منصة المهندس',
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.site_benefits (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  icon_key text not null default 'shield',
  sort_order integer not null default 0,
  is_visible boolean not null default true
);

create table public.hero_offers (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  storage_path text,
  title text not null default '',
  subtitle text not null default '',
  target_url text not null default '',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index hero_offers_active_order_idx
  on public.hero_offers(is_active, sort_order, created_at);

create table public.store_settings (
  id text primary key default 'main' check (id = 'main'),
  working_hours_primary text not null default 'من 10 صباحاً حتى 2 فجراً',
  working_hours_note text not null default 'بتوقيت القاهرة — يومياً',
  show_working_hours boolean not null default true,
  whatsapp_url text not null default 'https://wa.me/201029503746',
  whatsapp_enabled boolean not null default true,
  telegram_url text not null default 'https://t.me/almohandes_store',
  telegram_enabled boolean not null default true,
  floating_chat_enabled boolean not null default true,
  auto_currency_enabled boolean not null default true,
  default_currency text not null default 'EGP'
    check (default_currency in ('EGP','SAR','AED','KWD','USD','QAR','OMR','BHD','JOD')),
  default_theme text not null default 'light'
    check (default_theme in ('light','dark')),
  usd_egp numeric(12, 4) not null default 48.5 check (usd_egp > 0),
  sar_egp numeric(12, 4) not null default 12.93 check (sar_egp > 0),
  aed_egp numeric(12, 4) not null default 13.2 check (aed_egp > 0),
  kwd_egp numeric(12, 4) not null default 157.5 check (kwd_egp > 0),
  qar_egp numeric(12, 4) not null default 13.32 check (qar_egp > 0),
  omr_egp numeric(12, 4) not null default 126 check (omr_egp > 0),
  bhd_egp numeric(12, 4) not null default 128.7 check (bhd_egp > 0),
  jod_egp numeric(12, 4) not null default 68.4 check (jod_egp > 0),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- الأمان والموثوقية: سجل تدقيق، أخطاء، تحديد معدل
-- ----------------------------------------------------------------------------
create table public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid references public.app_users(id) on delete set null,
  action text not null check (char_length(action) between 2 and 100),
  entity_type text not null check (char_length(entity_type) between 2 and 80),
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index idx_admin_audit_created
  on public.admin_audit_logs(created_at desc);

create table public.system_error_events (
  id uuid primary key default gen_random_uuid(),
  context text not null check (char_length(context) between 2 and 120),
  error_code text,
  message text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index idx_system_errors_created
  on public.system_error_events(created_at desc);

create table public.request_rate_limits (
  bucket_key text not null,
  window_started_at timestamptz not null,
  request_count integer not null default 1 check (request_count > 0),
  primary key (bucket_key, window_started_at)
);

-- ----------------------------------------------------------------------------
-- المحاسبة
-- ----------------------------------------------------------------------------
create table public.accounting_suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  service_type text not null default 'عام'
    check (char_length(service_type) between 2 and 120),
  phone text check (phone is null or char_length(phone) between 8 and 20),
  email text check (email is null or char_length(email) <= 254),
  amount_due numeric(12, 2) not null default 0 check (amount_due >= 0),
  payment_status text not null default 'pending'
    check (payment_status in ('paid', 'pending', 'partial')),
  notes text check (notes is null or char_length(notes) <= 1000),
  created_by uuid references public.app_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.accounting_revenues (
  id uuid primary key default gen_random_uuid(),
  description text not null check (char_length(description) between 2 and 240),
  amount numeric(12, 2) not null check (amount > 0),
  customer_name text check (customer_name is null or char_length(customer_name) <= 120),
  service_name text check (service_name is null or char_length(service_name) <= 120),
  occurred_at date not null default current_date,
  notes text check (notes is null or char_length(notes) <= 1000),
  created_by uuid references public.app_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.accounting_expenses (
  id uuid primary key default gen_random_uuid(),
  description text not null check (char_length(description) between 2 and 240),
  amount numeric(12, 2) not null check (amount > 0),
  category text not null default 'تشغيل'
    check (char_length(category) between 2 and 120),
  supplier_id uuid references public.accounting_suppliers(id) on delete set null,
  occurred_at date not null default current_date,
  notes text check (notes is null or char_length(notes) <= 1000),
  created_by uuid references public.app_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_accounting_revenues_date
  on public.accounting_revenues(occurred_at desc);
create index idx_accounting_expenses_date
  on public.accounting_expenses(occurred_at desc);
create index idx_accounting_expenses_supplier
  on public.accounting_expenses(supplier_id);
create index idx_accounting_suppliers_status
  on public.accounting_suppliers(payment_status);

create or replace function public.touch_accounting_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger accounting_suppliers_touch_updated_at
  before update on public.accounting_suppliers
  for each row execute function public.touch_accounting_updated_at();
create trigger accounting_revenues_touch_updated_at
  before update on public.accounting_revenues
  for each row execute function public.touch_accounting_updated_at();
create trigger accounting_expenses_touch_updated_at
  before update on public.accounting_expenses
  for each row execute function public.touch_accounting_updated_at();

-- ============================================================================
-- الدوال الست (RPC) منقاة من auth.uid()
-- ============================================================================

-- كان: purchase_with_wallet(p_product_id, p_idempotency_key) + auth.uid()
-- أصبح: purchase_with_wallet(p_user_id, p_product_id, p_idempotency_key)
create or replace function public.purchase_with_wallet(
  p_user_id uuid,
  p_product_id uuid,
  p_idempotency_key uuid
)
returns uuid
language plpgsql
set search_path = public
as $$
declare
  product_row public.products%rowtype;
  current_balance numeric(12, 2);
  existing_subscription_id uuid;
  new_subscription_id uuid;
begin
  if p_user_id is null then raise exception 'authentication_required'; end if;
  if p_idempotency_key is null then raise exception 'idempotency_required'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text || ':' || p_idempotency_key::text, 0));
  select subscription_id into existing_subscription_id
    from public.wallet_purchase_requests
    where user_id = p_user_id and idempotency_key = p_idempotency_key;
  if existing_subscription_id is not null then return existing_subscription_id; end if;

  select * into product_row from public.products
    where id = p_product_id and is_available = true;
  if not found then raise exception 'product_unavailable'; end if;
  select wallet_balance into current_balance from public.profiles
    where id = p_user_id for update;
  if current_balance is null then raise exception 'profile_missing'; end if;
  if current_balance < product_row.price then raise exception 'insufficient_balance'; end if;

  update public.profiles set wallet_balance = wallet_balance - product_row.price
    where id = p_user_id;
  insert into public.wallet_transactions (user_id, amount, type, description, reference_id)
    values (p_user_id, -product_row.price, 'purchase', 'شراء ' || product_row.name, p_product_id);
  insert into public.subscriptions (user_id, product_id, start_date, end_date, status)
    values (p_user_id, p_product_id, now(),
            now() + make_interval(days => product_row.duration_days), 'active')
    returning id into new_subscription_id;
  insert into public.wallet_purchase_requests (user_id, idempotency_key, product_id, subscription_id)
    values (p_user_id, p_idempotency_key, p_product_id, new_subscription_id);
  return new_subscription_id;
end;
$$;

-- كان: confirm_wallet_deposit(p_deposit_id) + is_admin() عبر auth.uid()
-- أصبح: confirm_wallet_deposit(p_admin_user_id, p_deposit_id)
create or replace function public.confirm_wallet_deposit(
  p_admin_user_id uuid,
  p_deposit_id uuid
)
returns numeric
language plpgsql
set search_path = public
as $$
declare
  deposit_row public.wallet_deposits%rowtype;
  calculated_bonus numeric(12, 2);
begin
  if not public.is_admin(p_admin_user_id) then raise exception 'admin_required'; end if;
  select * into deposit_row from public.wallet_deposits
    where id = p_deposit_id and status = 'pending' for update;
  if not found then raise exception 'deposit_not_pending'; end if;
  calculated_bonus := case
    when deposit_row.amount >= 1000 then 75
    when deposit_row.amount >= 500 then 25
    else 0 end;
  update public.wallet_deposits
    set status = 'confirmed', bonus_amount = calculated_bonus, reviewed_at = now()
    where id = p_deposit_id;
  update public.profiles
    set wallet_balance = wallet_balance + deposit_row.amount + calculated_bonus
    where id = deposit_row.user_id;
  insert into public.wallet_transactions (user_id, amount, type, description, reference_id)
    values (deposit_row.user_id, deposit_row.amount, 'deposit', 'إيداع رصيد مؤكد', p_deposit_id);
  if calculated_bonus > 0 then
    insert into public.wallet_transactions (user_id, amount, type, description, reference_id)
      values (deposit_row.user_id, calculated_bonus, 'bonus', 'مكافأة شحن المحفظة', p_deposit_id);
  end if;
  return deposit_row.amount + calculated_bonus;
end;
$$;

-- كان: confirm_pending_order(p_order_id) + is_admin() عبر auth.uid()
-- أصبح: confirm_pending_order(p_admin_user_id, p_order_id)
create or replace function public.confirm_pending_order(
  p_admin_user_id uuid,
  p_order_id uuid
)
returns uuid
language plpgsql
set search_path = public
as $$
declare
  order_row public.pending_orders%rowtype;
  product_row public.products%rowtype;
  existing_subscription_id uuid;
  new_subscription_id uuid;
begin
  if not public.is_admin(p_admin_user_id) then raise exception 'admin_required'; end if;
  select * into order_row from public.pending_orders
    where id = p_order_id for update;
  if not found then raise exception 'order_not_found'; end if;
  select id into existing_subscription_id from public.subscriptions
    where source_order_id = p_order_id;
  if existing_subscription_id is not null then return existing_subscription_id; end if;
  if order_row.status <> 'pending' then raise exception 'order_not_pending'; end if;
  select * into product_row from public.products where id = order_row.product_id;
  if not found then raise exception 'product_unavailable'; end if;

  insert into public.subscriptions (user_id, product_id, start_date, end_date, status, source_order_id)
    values (order_row.user_id, order_row.product_id, now(),
            now() + make_interval(days => product_row.duration_days), 'active', p_order_id)
    returning id into new_subscription_id;
  update public.pending_orders
    set status = 'confirmed', confirmed_at = now()
    where id = p_order_id;
  if product_row.is_vip_membership then
    update public.profiles set is_vip = true where id = order_row.user_id;
  end if;
  return new_subscription_id;
end;
$$;

-- كان: admin_create_subscription(p_user_id, p_product_id, p_start_date,
--        p_end_date, p_status) + is_admin() عبر auth.uid()
-- أصبح: admin_create_subscription(p_admin_user_id, p_user_id, p_product_id,
--        p_start_date, p_end_date, p_status)
create or replace function public.admin_create_subscription(
  p_admin_user_id uuid,
  p_user_id uuid,
  p_product_id uuid,
  p_start_date timestamptz,
  p_end_date timestamptz,
  p_status public.subscription_status default 'active'
)
returns uuid
language plpgsql
set search_path = public
as $$
declare
  product_is_vip boolean;
  new_subscription_id uuid;
begin
  if not public.is_admin(p_admin_user_id) then raise exception 'admin_required'; end if;
  if p_end_date <= p_start_date then raise exception 'invalid_date_range'; end if;
  select is_vip_membership into product_is_vip from public.products
    where id = p_product_id;
  if not found then raise exception 'product_not_found'; end if;
  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'user_not_found';
  end if;

  insert into public.subscriptions (user_id, product_id, start_date, end_date, status)
    values (p_user_id, p_product_id, p_start_date, p_end_date, p_status)
    returning id into new_subscription_id;
  if product_is_vip then
    update public.profiles set is_vip = true where id = p_user_id;
  end if;
  return new_subscription_id;
end;
$$;

-- بلا تغيير في التوقيع أو المنطق (لم تكن تعتمد على auth).
create or replace function public.consume_rate_limit(
  p_bucket_key text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
set search_path = public
as $$
declare
  bucket_start timestamptz;
  current_count integer;
begin
  if p_bucket_key is null or char_length(p_bucket_key) <> 64
     or p_limit < 1 or p_limit > 1000
     or p_window_seconds < 10 or p_window_seconds > 86400 then
    return false;
  end if;
  bucket_start := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  delete from public.request_rate_limits
    where bucket_key = p_bucket_key
      and window_started_at < now() - interval '2 days';
  insert into public.request_rate_limits (bucket_key, window_started_at, request_count)
  values (p_bucket_key, bucket_start, 1)
  on conflict (bucket_key, window_started_at)
  do update set request_count = public.request_rate_limits.request_count + 1
  returning request_count into current_count;
  return current_count <= p_limit;
end;
$$;

-- بلا تغيير (نسخة 0008 النهائية).
create or replace function public.get_public_trust_metrics()
returns table(customers bigint, monthly_activations bigint, rating numeric, review_count bigint)
language sql
stable
set search_path = public
as $$
  select
    s.customer_base + (select count(*) from public.profiles where role <> 'admin'),
    s.subscription_base + (select count(*) from public.subscriptions),
    case when count(r.id) = 0 then s.rating_base_average
      else round(((s.rating_base_average * s.rating_base_count) + sum(r.rating))
                 / (s.rating_base_count + count(r.id)), 1) end,
    s.rating_base_count + count(r.id)
  from public.site_settings s
  left join public.product_reviews r on r.is_published = true
  where s.id = 'main'
  group by s.customer_base, s.subscription_base, s.rating_base_count, s.rating_base_average;
$$;
