-- ============================================================================
-- Public compliance lookup & penalty payment for residents
-- Run this in Supabase SQL Editor.
-- Safe to re-run. Uses CREATE OR REPLACE.
-- ============================================================================

-- Look up my compliance: member info + attendance + clearance
-- Returns JSON so residents can check their record without direct table access.
CREATE OR REPLACE FUNCTION public.get_my_compliance(
  p_full_name text,
  p_purok_name text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_member_id uuid;
  v_purok_id int;
  v_result jsonb;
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
    RETURN '{"found":false}'::jsonb;
  END IF;

  SELECT jsonb_build_object(
    'found', true,
    'member', jsonb_build_object(
      'id', pm.id,
      'full_name', pm.full_name,
      'purok_name', p.name
    ),
    'attendance', COALESCE(
      (SELECT jsonb_agg(
        jsonb_build_object(
          'id', a.id,
          'activity_id', a.activity_id,
          'attended', a.attended,
          'penalty_paid', a.penalty_paid,
          'proof_of_payment_url', a.proof_of_payment_url,
          'paid_at', a.paid_at,
          'payment_verified_at', a.payment_verified_at,
          'activity_title', act.title,
          'activity_type', act.activity_type,
          'activity_date', act.activity_date,
          'penalty_amount', act.penalty_amount
        )
        ORDER BY act.activity_date DESC
      )
      FROM public.purok_attendance a
      JOIN public.purok_activities act ON act.id = a.activity_id
      WHERE a.member_id = v_member_id
      ), '[]'::jsonb
    ),
    'clearance', (
      SELECT jsonb_build_object(
        'status', pc.status,
        'clearance_number', pc.clearance_number,
        'issued_date', pc.issued_date,
        'valid_until', pc.valid_until
      )
      FROM public.purok_clearances pc
      WHERE pc.member_id = v_member_id
      ORDER BY pc.created_at DESC
      LIMIT 1
    )
  ) INTO v_result
  FROM public.purok_members pm
  JOIN public.puroks p ON p.id = pm.purok_id
  WHERE pm.id = v_member_id;

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_my_compliance(text, text) TO anon, authenticated;

-- Submit penalty payment proof
-- Residents upload a receipt and mark their missed activities as paid.
CREATE OR REPLACE FUNCTION public.pay_penalty(
  p_attendance_ids uuid[],
  p_proof_url text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.purok_attendance
  SET
    proof_of_payment_url = p_proof_url,
    paid_at = now()
  WHERE id = ANY(p_attendance_ids)
    AND attended = false
    AND penalty_paid = false;

  RETURN true;
END;
$$;

GRANT EXECUTE ON FUNCTION public.pay_penalty(uuid[], text) TO anon, authenticated;
