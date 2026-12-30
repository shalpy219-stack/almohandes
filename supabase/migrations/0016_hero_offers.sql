-- Hero offer banners, separate from customer trust media.
create table if not exists public.hero_offers (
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
create index if not exists hero_offers_active_order_idx on public.hero_offers (is_active, sort_order, created_at);
alter table public.hero_offers enable row level security;
drop policy if exists "Public reads active hero offers" on public.hero_offers;
create policy "Public reads active hero offers" on public.hero_offers for select using (is_active);
drop policy if exists "Admins manage hero offers" on public.hero_offers;
create policy "Admins manage hero offers" on public.hero_offers for all to authenticated using (public.is_admin()) with check (public.is_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('hero-offers', 'hero-offers', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg','image/png','image/webp'];
drop policy if exists "Public reads hero offer files" on storage.objects;
create policy "Public reads hero offer files" on storage.objects for select using (bucket_id = 'hero-offers');
drop policy if exists "Admins upload hero offer files" on storage.objects;
create policy "Admins upload hero offer files" on storage.objects for insert to authenticated with check (bucket_id = 'hero-offers' and public.is_admin());
drop policy if exists "Admins delete hero offer files" on storage.objects;
create policy "Admins delete hero offer files" on storage.objects for delete to authenticated using (bucket_id = 'hero-offers' and public.is_admin());
