-- ============================================================================
-- Create or-images storage bucket for Official Receipt uploads
-- ============================================================================
-- Run this in Supabase SQL Editor (Storage > SQL Editor or Dashboard > SQL Editor)
-- ============================================================================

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
