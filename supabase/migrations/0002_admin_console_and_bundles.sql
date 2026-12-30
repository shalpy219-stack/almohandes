alter table public.profiles
  add column if not exists email text;

update public.profiles as profile
set email = auth_user.email
from auth.users as auth_user
where profile.id = auth_user.id
  and profile.email is distinct from auth_user.email;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do update set
    email = excluded.email,
    full_name = coalesce(public.profiles.full_name, excluded.full_name);
  return new;
end;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

grant insert, update, delete on table public.products to authenticated;
grant insert, update, delete on table public.subscriptions to authenticated;
grant update (full_name, is_vip, role) on table public.profiles to authenticated;

drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products"
  on public.products for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admins read all profiles" on public.profiles;
create policy "Admins read all profiles"
  on public.profiles for select
  to authenticated
  using ((select public.is_admin()));

drop policy if exists "Admins update profiles" on public.profiles;
create policy "Admins update profiles"
  on public.profiles for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admins manage subscriptions" on public.subscriptions;
create policy "Admins manage subscriptions"
  on public.subscriptions for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

insert into public.products
  (slug, name, description, price, old_price, duration_days, duration_label, warranty, type, category, is_vip_membership)
values
  ('bundle-ai-starter', 'باقة الذكاء الاصطناعي', 'ChatGPT Plus + Gemini Pro + Grammarly Pro', 669, 747, 30, 'شهر', 'حسب كل خدمة', '3 خدمات', 'Bundles', false),
  ('bundle-creator', 'باقة المصمم', 'Canva Pro + Adobe Creative Cloud + Envato Elements', 789, 897, 30, 'شهر', 'حسب كل خدمة', '3 خدمات', 'Bundles', false),
  ('bundle-productivity', 'باقة العمل والدراسة', 'Microsoft 365 + Notion Education + iLovePDF Premium', 269, 297, 365, 'سنة', 'حسب كل خدمة', '3 خدمات', 'Bundles', false)
on conflict (slug) do nothing;
