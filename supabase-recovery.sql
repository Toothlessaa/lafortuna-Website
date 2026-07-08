-- ============================================================================
-- Recovery SQL — Fix admin_users + re-apply RLS policies
-- Run this in the Supabase SQL Editor
-- ============================================================================

-- 1. Drop old purok text column from admin_users if lingering
ALTER TABLE public.admin_users DROP COLUMN IF EXISTS purok;

-- 2. Ensure purok_id column exists on admin_users
ALTER TABLE public.admin_users ADD COLUMN IF NOT EXISTS purok_id int REFERENCES public.puroks(id);

-- 3. Set purok_id for all purok leader accounts
UPDATE public.admin_users SET purok_id = 1 WHERE email = 'purok1@lafortuna.gov' AND (purok_id IS NULL OR purok_id != 1);
UPDATE public.admin_users SET purok_id = 2 WHERE email = 'purok2@lafortuna.gov' AND (purok_id IS NULL OR purok_id != 2);
UPDATE public.admin_users SET purok_id = 3 WHERE email = 'purok3@lafortuna.gov' AND (purok_id IS NULL OR purok_id != 3);
UPDATE public.admin_users SET purok_id = 4 WHERE email = 'purok4@lafortuna.gov' AND (purok_id IS NULL OR purok_id != 4);
UPDATE public.admin_users SET purok_id = 5 WHERE email = 'purok5@lafortuna.gov' AND (purok_id IS NULL OR purok_id != 5);
UPDATE public.admin_users SET purok_id = 6 WHERE email = 'sanjuan1@lafortuna.gov' AND (purok_id IS NULL OR purok_id != 6);
UPDATE public.admin_users SET purok_id = 7 WHERE email = 'sanjuan2@lafortuna.gov' AND (purok_id IS NULL OR purok_id != 7);
UPDATE public.admin_users SET purok_id = 8 WHERE email = 'sanjuan3@lafortuna.gov' AND (purok_id IS NULL OR purok_id != 8);
UPDATE public.admin_users SET purok_id = 9 WHERE email = 'sanjuan4@lafortuna.gov' AND (purok_id IS NULL OR purok_id != 9);
UPDATE public.admin_users SET purok_id = 10 WHERE email = 'sanjuan5@lafortuna.gov' AND (purok_id IS NULL OR purok_id != 10);
UPDATE public.admin_users SET purok_id = 11 WHERE email = 'intavas1@lafortuna.gov' AND (purok_id IS NULL OR purok_id != 11);
UPDATE public.admin_users SET purok_id = 12 WHERE email = 'intavas2@lafortuna.gov' AND (purok_id IS NULL OR purok_id != 12);
UPDATE public.admin_users SET purok_id = 13 WHERE email = 'intavas3@lafortuna.gov' AND (purok_id IS NULL OR purok_id != 13);
UPDATE public.admin_users SET purok_id = 14 WHERE email = 'intavas4@lafortuna.gov' AND (purok_id IS NULL OR purok_id != 14);
UPDATE public.admin_users SET purok_id = 15 WHERE email = 'intavas5@lafortuna.gov' AND (purok_id IS NULL OR purok_id != 15);

-- 4. Add public-safe resident compliance lookup for request forms
CREATE OR REPLACE FUNCTION public.check_purok_compliance(
  p_full_name text,
  p_purok_name text
)
RETURNS TABLE (
  status text,
  penalties numeric,
  missed_count int,
  message text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_member_id uuid;
  v_purok_id int;
BEGIN
  SELECT id INTO v_purok_id
  FROM public.puroks
  WHERE lower(name) = lower(trim(p_purok_name))
  LIMIT 1;

  SELECT pm.id INTO v_member_id
  FROM public.purok_members pm
  WHERE pm.is_active = true
    AND (v_purok_id IS NULL OR pm.purok_id = v_purok_id)
    AND (
      SELECT bool_and(pm.full_name ILIKE '%' || token || '%')
      FROM regexp_split_to_table(trim(p_full_name), '\s+') AS tokens(token)
      WHERE token <> ''
    )
  LIMIT 1;

  IF v_member_id IS NULL THEN
    RETURN QUERY SELECT 'not_found'::text, 0::numeric, 0::int, ''::text;
    RETURN;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.purok_clearances pc
    WHERE pc.member_id = v_member_id
      AND pc.status = 'active'
  ) THEN
    RETURN QUERY SELECT 'clear'::text, 0::numeric, 0::int, ''::text;
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    CASE WHEN count(*) = 0 THEN 'clear' ELSE 'blocked' END::text,
    coalesce(sum(pa.penalty_amount), 0)::numeric,
    count(*)::int,
    coalesce(string_agg('• ' || pa.title || ' - PHP ' || pa.penalty_amount, E'\n'), '')::text
  FROM (
    SELECT act.title, act.penalty_amount
    FROM public.purok_attendance att
    JOIN public.purok_activities act ON act.id = att.activity_id
    WHERE att.member_id = v_member_id
      AND att.attended = false
      AND att.penalty_paid = false
  ) pa;
END;
$$;

GRANT EXECUTE ON FUNCTION public.check_purok_compliance(text, text) TO anon, authenticated;

-- 5. Normalize Philippine mobile number formats for request tracking
ALTER TABLE public.document_requests ADD COLUMN IF NOT EXISTS or_image_url text;

DROP FUNCTION IF EXISTS public.track_document_request(uuid, text);
DROP FUNCTION IF EXISTS public.track_document_request(text, text);
DROP FUNCTION IF EXISTS public.normalize_contact_number(text);

CREATE OR REPLACE FUNCTION public.normalize_contact_number(value text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN regexp_replace(coalesce(value, ''), '[^0-9]', '', 'g') LIKE '63%' AND length(regexp_replace(coalesce(value, ''), '[^0-9]', '', 'g')) = 12
      THEN '0' || substring(regexp_replace(coalesce(value, ''), '[^0-9]', '', 'g') FROM 3)
    WHEN regexp_replace(coalesce(value, ''), '[^0-9]', '', 'g') LIKE '9%' AND length(regexp_replace(coalesce(value, ''), '[^0-9]', '', 'g')) = 10
      THEN '0' || regexp_replace(coalesce(value, ''), '[^0-9]', '', 'g')
    ELSE regexp_replace(coalesce(value, ''), '[^0-9]', '', 'g')
  END;
$$;

CREATE OR REPLACE FUNCTION public.track_document_request(
  p_request_id text,
  p_contact_number text
)
RETURNS TABLE (
  id uuid,
  full_name text,
  document_type text,
  purpose text,
  status text,
  created_at timestamp,
  payment_status text,
  payment_method text,
  fee_amount numeric,
  or_image_url text
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    dr.id,
    dr.full_name,
    dr.document_type,
    dr.purpose,
    dr.status,
    dr.created_at,
    dr.payment_status,
    dr.payment_method,
    dr.fee_amount,
    dr.or_image_url
  FROM public.document_requests dr
  WHERE (
      nullif(trim(p_request_id), '') IS NOT NULL
      AND dr.id::text = trim(p_request_id)
    )
    OR (
      nullif(trim(p_contact_number), '') IS NOT NULL
      AND public.normalize_contact_number(dr.contact_number) = public.normalize_contact_number(p_contact_number)
    )
  ORDER BY dr.created_at DESC
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.track_document_request(text, text) TO anon, authenticated;
