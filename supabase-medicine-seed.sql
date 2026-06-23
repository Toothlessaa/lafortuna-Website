-- ============================================================================
-- Medicine seed data
-- ============================================================================
-- Populates the medicines table with common barangay health center items.
-- Safe to re-run (uses on conflict do nothing).
-- ============================================================================

insert into public.medicines (name, category, stock, threshold, unit) values
  ('Paracetamol 500mg',     'Pain Relief',     5,  2, 'boxes'),
  ('Mefenamic Acid 500mg',  'Pain Relief',     3,  1, 'boxes'),
  ('Ibuprofen 400mg',       'Pain Relief',     3,  1, 'boxes'),
  ('Multivitamins',         'Vitamins',        8,  3, 'boxes'),
  ('Vitamin B Complex',     'Vitamins',        6,  2, 'boxes'),
  ('Vitamin C 500mg',       'Vitamins',       10,  3, 'boxes'),
  ('Amoxicillin 500mg',     'Antibiotics',     2,  1, 'boxes'),
  ('Co-Amoxiclav 625mg',    'Antibiotics',     2,  1, 'boxes'),
  ('Betadine Solution',     'First Aid',      10,  3, 'bottles'),
  ('Cotton Balls',          'First Aid',      25,  5, 'packs'),
  ('Gauze Pads Sterile',    'First Aid',      20,  5, 'packs'),
  ('Carbocisteine 500mg',   'Cough & Cold',    3,  1, 'boxes'),
  ('Salbutamol Inhaler',    'Cough & Cold',    8,  3, 'units'),
  ('Loperamide 2mg',        'Other',           2,  1, 'boxes')
on conflict (id) do nothing;
