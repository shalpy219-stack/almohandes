alter table public.profiles
  add column if not exists email text;

alter table public.profiles
  add column if not exists role text not null default 'user';

update public.profiles as profile
set email = auth_user.email
from auth.users as auth_user
where profile.id = auth_user.id
  and profile.email is distinct from auth_user.email;

update public.profiles
set role = 'admin'
where lower(email) = lower('shalpy219@gmail.com');

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'support_ticket_status') then
    create type public.support_ticket_status as enum ('open', 'in_progress', 'closed');
  end if;
end
$$;

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null check (char_length(subject) between 3 and 140),
  message text not null check (char_length(message) between 5 and 4000),
  status public.support_ticket_status not null default 'open',
  admin_reply text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_support_tickets_user_created
  on public.support_tickets(user_id, created_at desc);
create index if not exists idx_support_tickets_status
  on public.support_tickets(status);

alter table public.support_tickets enable row level security;
revoke all on table public.support_tickets from anon, authenticated;
grant select, insert, update, delete on table public.support_tickets to authenticated;
grant all on table public.support_tickets to service_role;

drop policy if exists "Users read own tickets" on public.support_tickets;
create policy "Users read own tickets"
  on public.support_tickets for select
  to authenticated
  using ((select auth.uid()) = user_id or (select public.is_admin()));

drop policy if exists "Users create own tickets" on public.support_tickets;
create policy "Users create own tickets"
  on public.support_tickets for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Admins update tickets" on public.support_tickets;
create policy "Admins update tickets"
  on public.support_tickets for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admins delete tickets" on public.support_tickets;
create policy "Admins delete tickets"
  on public.support_tickets for delete
  to authenticated
  using ((select public.is_admin()));
