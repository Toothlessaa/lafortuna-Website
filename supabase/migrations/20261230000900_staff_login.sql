create or replace function lf_private.staff(required text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.admin_users where user_id=auth.uid() and role=required)
$$;
alter policy own_assignments on public.admin_users using (auth.uid()=user_id or lf_private.staff('super_admin'));
