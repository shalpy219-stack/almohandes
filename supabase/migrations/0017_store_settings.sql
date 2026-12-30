create table if not exists public.store_settings (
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
  default_currency text not null default 'EGP' check (default_currency in ('EGP','SAR','AED','KWD','USD','QAR','OMR','BHD','JOD')),
  default_theme text not null default 'light' check (default_theme in ('light','dark')),
  usd_egp numeric(12,4) not null default 48.5 check (usd_egp > 0),
  sar_egp numeric(12,4) not null default 12.93 check (sar_egp > 0),
  aed_egp numeric(12,4) not null default 13.2 check (aed_egp > 0),
  kwd_egp numeric(12,4) not null default 157.5 check (kwd_egp > 0),
  qar_egp numeric(12,4) not null default 13.32 check (qar_egp > 0),
  omr_egp numeric(12,4) not null default 126 check (omr_egp > 0),
  bhd_egp numeric(12,4) not null default 128.7 check (bhd_egp > 0),
  jod_egp numeric(12,4) not null default 68.4 check (jod_egp > 0),
  updated_at timestamptz not null default now()
);

insert into public.store_settings (id) values ('main') on conflict (id) do nothing;
alter table public.store_settings enable row level security;
drop policy if exists "Public reads store settings" on public.store_settings;
create policy "Public reads store settings" on public.store_settings for select using (true);
drop policy if exists "Admins manage store settings" on public.store_settings;
create policy "Admins manage store settings" on public.store_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.store_settings from anon, authenticated;
grant select on public.store_settings to anon, authenticated;
grant insert, update, delete on public.store_settings to authenticated;
