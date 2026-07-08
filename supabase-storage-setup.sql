-- Create these buckets in Supabase Dashboard > Storage:
-- 1. valid-ids
-- 2. announcement-images
-- 3. proof-of-payments
-- 4. official-photos
-- announcement-images is public so announcement images can be displayed on the website.
-- valid-ids is private because resident IDs are sensitive documents.
-- proof-of-payments is private because payment screenshots may contain account details.
-- official-photos is public so official photos can be displayed on the website.

insert into storage.buckets (id, name, public)
values ('announcement-images', 'announcement-images', true)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];

insert into storage.buckets (id, name, public)
values ('valid-ids', 'valid-ids', false)
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];

insert into storage.buckets (id, name, public)
values ('proof-of-payments', 'proof-of-payments', false)
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Authenticated admins can upload announcement images" on storage.objects;
create policy "Authenticated admins can upload announcement images"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'announcement-images');

drop policy if exists "Anyone can read announcement images" on storage.objects;
create policy "Anyone can read announcement images"
on storage.objects
for select
to public
using (bucket_id = 'announcement-images');

drop policy if exists "Anyone can read valid ids" on storage.objects;
drop policy if exists "Admins can read valid ids" on storage.objects;
create policy "Admins can read valid ids"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'valid-ids'
  and exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email())
);

drop policy if exists "Anyone can upload valid ids" on storage.objects;
create policy "Anyone can upload valid ids"
on storage.objects
for insert
to anon, authenticated
with check (bucket_id = 'valid-ids');

drop policy if exists "Anyone can read proof of payments" on storage.objects;
drop policy if exists "Admins can read proof of payments" on storage.objects;
create policy "Admins can read proof of payments"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'proof-of-payments'
  and exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email())
);

drop policy if exists "Anyone can upload proof of payments" on storage.objects;
create policy "Anyone can upload proof of payments"
on storage.objects
for insert
to anon, authenticated
with check (bucket_id = 'proof-of-payments');

insert into storage.buckets (id, name, public)
values ('official-photos', 'official-photos', true)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Admins can upload official photos" on storage.objects;
create policy "Admins can upload official photos"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'official-photos');

drop policy if exists "Anyone can read official photos" on storage.objects;
create policy "Anyone can read official photos"
on storage.objects
for select
to public
using (bucket_id = 'official-photos');

insert into storage.buckets (id, name, public)
values ('achievement-photos', 'achievement-photos', true)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Admins can upload achievement photos" on storage.objects;
create policy "Admins can upload achievement photos"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'achievement-photos');

drop policy if exists "Anyone can read achievement photos" on storage.objects;
create policy "Anyone can read achievement photos"
on storage.objects
for select
to public
using (bucket_id = 'achievement-photos');

insert into storage.buckets (id, name, public)
values ('project-images', 'project-images', true)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Admins can upload project images" on storage.objects;
create policy "Admins can upload project images"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'project-images');

drop policy if exists "Anyone can read project images" on storage.objects;
create policy "Anyone can read project images"
on storage.objects
for select
to public
using (bucket_id = 'project-images');

insert into storage.buckets (id, name, public)
values ('agriculture-images', 'agriculture-images', true)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Admins can upload agriculture images" on storage.objects;
create policy "Admins can upload agriculture images"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'agriculture-images');

drop policy if exists "Anyone can read agriculture images" on storage.objects;
create policy "Anyone can read agriculture images"
on storage.objects
for select
to public
using (bucket_id = 'agriculture-images');

-- Pest report photos bucket
insert into storage.buckets (id, name, public)
values ('pest-report-photos', 'pest-report-photos', true)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Anyone can upload pest report photos" on storage.objects;
create policy "Anyone can upload pest report photos"
on storage.objects
for insert
to anon, authenticated
with check (bucket_id = 'pest-report-photos');

drop policy if exists "Anyone can read pest report photos" on storage.objects;
create policy "Anyone can read pest report photos"
on storage.objects
for select
to public
using (bucket_id = 'pest-report-photos');

-- Agriculture documents bucket
insert into storage.buckets (id, name, public)
values ('agriculture-documents', 'agriculture-documents', true)
on conflict (id) do update set
  public = true,
  file_size_limit = 20971520;

drop policy if exists "Admins can upload agriculture documents" on storage.objects;
create policy "Admins can upload agriculture documents"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'agriculture-documents');

drop policy if exists "Anyone can read agriculture documents" on storage.objects;
create policy "Anyone can read agriculture documents"
on storage.objects
for select
to public
using (bucket_id = 'agriculture-documents');

-- Penalty payments bucket (public so admins/treasurer can view proofs)
insert into storage.buckets (id, name, public)
values ('penalty-payments', 'penalty-payments', true)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Anyone can upload penalty payments" on storage.objects;
create policy "Anyone can upload penalty payments"
on storage.objects
for insert
to anon, authenticated
with check (bucket_id = 'penalty-payments');

drop policy if exists "Anyone can read penalty payments" on storage.objects;
create policy "Anyone can read penalty payments"
on storage.objects
for select
to public
using (bucket_id = 'penalty-payments');

-- OR images bucket (public so visitors can download their receipt)
insert into storage.buckets (id, name, public)
values ('or-images', 'or-images', true)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Admins can upload OR images" on storage.objects;
create policy "Admins can upload OR images"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'or-images');

drop policy if exists "Anyone can read OR images" on storage.objects;
create policy "Anyone can read OR images"
on storage.objects
for select
to public
using (bucket_id = 'or-images');
