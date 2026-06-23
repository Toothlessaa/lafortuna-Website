-- ============================================================================
-- Document types seed data
-- ============================================================================
-- Initial list of barangay document types and their default fees.
-- Drives the public document request form's "Paid" toggle and mode of
-- payment section. Safe to re-run (uses on conflict do nothing).
--
-- Note: supabase-schema.sql already inserts a baseline set of rows on first
-- run. Run this file if you need to (a) re-seed an empty table, (b) update
-- the default fee / sort_order of an existing type, or (c) add a new type
-- without going through /admin/document-types.
-- ============================================================================

insert into public.document_types (name, is_paid, default_fee, sort_order) values
  ('Barangay Clearance',         true,  100.00, 1),
  ('Certificate of Residency',   true,   50.00, 2),
  ('Certificate of Indigency',   false,   0.00, 3),
  ('Business Clearance',         true,  150.00, 4),
  ('Blotter Report',             false,   0.00, 5)
on conflict (name) do update set
  is_paid     = excluded.is_paid,
  default_fee = excluded.default_fee,
  sort_order  = excluded.sort_order,
  updated_at  = now();
