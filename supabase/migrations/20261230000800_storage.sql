insert into storage.buckets(id,name,public,file_size_limit)
 select name,name,name not in ('certificate-templates','certificates-generated','pest-report-photos','valid-ids'),15728640
 from unnest(array['certificate-templates','certificates-generated','announcement-images','official-photos',
   'achievement-photos','project-images','agriculture-images','pest-report-photos','agriculture-documents','valid-ids']) name;
create policy website_files on storage.objects for all to authenticated using (
  (bucket_id in ('announcement-images','official-photos','achievement-photos','project-images') and lf_private.staff('content_manager')) or
  (bucket_id in ('agriculture-images','agriculture-documents','pest-report-photos','valid-ids') and lf_private.staff('agriculture_admin')) or
  (bucket_id='certificate-templates' and lf_private.staff('super_admin'))
);
create policy read_certificates on storage.objects for select to authenticated
 using (bucket_id in ('certificate-templates','certificates-generated') and lf_private.staff('secretary'));
create policy generate on storage.objects for insert to authenticated
 with check (bucket_id='certificates-generated' and lf_private.staff('secretary'));
create table public.push_tokens (
  token text primary key, user_id uuid not null references auth.users on delete cascade,
  platform text not null, created_at timestamptz default now()
);
alter table public.push_tokens enable row level security;
grant select,insert,update,delete on public.push_tokens to authenticated;
create policy own_device on public.push_tokens for all to authenticated
 using (user_id=auth.uid() and lf_private.staff('secretary'));
create function lf_private.remove_devices() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if old.role='secretary' then delete from public.push_tokens where user_id=old.user_id; end if;
  return null;
end $$;
create trigger remove_devices after delete on public.admin_users for each row execute function lf_private.remove_devices();
notify pgrst,'reload schema';
