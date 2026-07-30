-- ============================================================================
-- find_my_request — Simple request lookup for the public Track page
-- ============================================================================
-- Run this file in Supabase SQL Editor.  Safe to re-run.
--
-- Replaces the overloaded track_document_request functions with a single
-- clean function that works for anonymous residents.
-- ============================================================================

drop function if exists public.track_document_request(uuid, text);
drop function if exists public.track_document_request(text, text);
drop function if exists public.find_my_request(text, text);

create or replace function public.find_my_request(
  p_tracking_id text,
  p_phone text
)
returns table (
  id uuid,
  full_name text,
  document_type text,
  purpose text,
  status text,
  created_at timestamp,
  payment_status text,
  payment_method text,
  fee_amount numeric,
  or_issued boolean,
  or_image_url text
)
language sql
security definer
set search_path = public
as $$
  select
    dr.id,
    dr.full_name,
    dr.document_type,
    dr.purpose,
    dr.status,
    dr.created_at,
    dr.payment_status,
    dr.payment_method,
    dr.fee_amount,
    dr.or_issued,
    dr.or_image_url
  from public.document_requests dr
  where (
      nullif(trim(p_tracking_id), '') is not null
      and dr.id::text = trim(p_tracking_id)
    )
    or (
      nullif(trim(p_phone), '') is not null
      and public.normalize_contact_number(dr.contact_number) = public.normalize_contact_number(p_phone)
    )
  order by dr.created_at desc
  limit 1;
$$;

grant execute on function public.find_my_request(text, text) to anon, authenticated;
