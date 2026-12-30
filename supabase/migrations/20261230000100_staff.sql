create schema lf_private;
revoke all on schema lf_private from public, anon, authenticated;
revoke create on schema public from public, anon, authenticated;
alter default privileges revoke execute on functions from public;
alter default privileges in schema public revoke all on functions from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;

create table public.admin_users (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  role text not null check(role in ('super_admin','secretary','treasurer','content_manager','agriculture_admin','medicines_admin')),
  created_at timestamptz not null default now(),
  unique(user_id,role)
);
create table public.audit_events (
  id bigint generated always as identity primary key,
  actor uuid default auth.uid(), action text not null, resource text not null,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;
alter table public.audit_events enable row level security;

create function lf_private.staff(required text) returns boolean
language sql stable security definer set search_path='' as $$
  select coalesce(auth.jwt()->>'aal'='aal2',false) and exists(
    select 1 from public.admin_users where user_id=auth.uid() and role=required
  )
$$;
grant execute on function lf_private.staff to authenticated, anon;

create policy own_assignments on public.admin_users for select to authenticated
  using ((auth.uid()=user_id and auth.jwt()->>'aal'='aal2') or lf_private.staff('super_admin'));
create policy grant_assignment on public.admin_users for insert to authenticated
  with check (user_id<>auth.uid() and lf_private.staff('super_admin'));
create policy revoke_assignment on public.admin_users for delete to authenticated
  using (user_id<>auth.uid() and lf_private.staff('super_admin'));
grant select,delete on public.admin_users to authenticated;
grant insert(user_id,role) on public.admin_users to authenticated;
create policy inspect on public.audit_events for select to authenticated using (lf_private.staff('super_admin'));
grant select on public.audit_events to authenticated;

create function lf_private.audit() returns trigger language plpgsql security definer set search_path='' as $$
declare item jsonb := case when tg_op='DELETE' then to_jsonb(old) else to_jsonb(new) end;
begin
  insert into public.audit_events(action,resource) values(tg_table_name||'.'||tg_op,
    case when tg_table_name='admin_users' then (item->>'user_id')||':'||(item->>'role') else item->>'id' end);
  return null;
end $$;
create trigger log_change after insert or delete on public.admin_users for each row execute function lf_private.audit();

-- Only used while constructing tables. Unpublished modules have no guest policies.
create procedure lf_private.protect(tbl text, writer text, published boolean default false)
language plpgsql as $$
begin
  execute format('alter table public.%I enable row level security',tbl);
  execute format('grant select,insert,update,delete on public.%I to authenticated',tbl);
  execute format('create policy manage on public.%I to authenticated using ((select lf_private.staff(%L)))',tbl,writer);
  execute format('create trigger log_change after insert or update or delete on public.%I for each row execute function lf_private.audit()',tbl);
  if published then
    execute format('grant select on public.%I to anon',tbl);
    execute format('create policy published on public.%I for select to anon,authenticated using (true)',tbl);
  end if;
end $$;
