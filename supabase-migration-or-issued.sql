-- Add or_issued column to document_requests for OR (Official Receipt) tracking
alter table public.document_requests
  add column if not exists or_issued boolean not null default false;
