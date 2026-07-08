create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null default 'super_admin',
  purok_id int references public.puroks(id),
  created_at timestamp default now()
);

alter table public.admin_users add column if not exists role text not null default 'super_admin';
alter table public.admin_users add column if not exists purok_id int references public.puroks(id);

do $$
begin
  alter table public.admin_users drop constraint if exists admin_users_role_check;
  alter table public.admin_users
  add constraint admin_users_role_check
  check (role in ('super_admin', 'medicines_admin', 'agriculture_admin', 'purok_leader', 'treasurer'));
end $$;

alter table public.admin_users enable row level security;

drop policy if exists "Admins can read their admin record" on public.admin_users;
create policy "Admins can read their admin record"
on public.admin_users
for select
to authenticated
using (user_id = auth.uid() or email = auth.email());

-- Seed the first admin accounts by running supabase-admin-seed.sql
-- (or insert manually after creating the auth user in the Supabase Dashboard):
-- insert into public.admin_users (user_id, email)
-- values ('PASTE_AUTH_USER_ID_HERE', 'admin@lafortuna.gov');
