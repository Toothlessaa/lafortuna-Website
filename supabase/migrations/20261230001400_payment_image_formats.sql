update storage.buckets set allowed_mime_types=array['image/png','image/jpeg']
where id='payment-proofs';

-- Storage checks INSERT permission before it has the final file metadata.
-- The bucket enforces MIME and size during upload, including that first check's gaps.
alter policy payment_proofs_upload on storage.objects with check (
  bucket_id='payment-proofs'
  and name ~* '^pending/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpe?g|png)$'
  and (metadata->>'mimetype' is null or lower(metadata->>'mimetype') =
    case when name ~* '\.png$' then 'image/png' else 'image/jpeg' end)
  and (metadata->>'size' is null or case when metadata->>'size' ~ '^[0-9]+$'
    then (metadata->>'size')::bigint between 1 and 10485760 else false end)
);
