-- Two bounded PNGs on the singleton keep account and QR changes atomic.
-- Existing payment_settings policies allow public reads and super-admin writes.
alter table public.payment_settings
  add column gcash_qr text check (length(gcash_qr) <= 699074 and gcash_qr ~ '^data:image/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$'),
  add column landbank_qr text check (length(landbank_qr) <= 699074 and landbank_qr ~ '^data:image/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$');
notify pgrst,'reload schema';
