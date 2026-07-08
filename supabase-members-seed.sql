-- ============================================================================
-- Seed purok members with full_name and purok_id
-- Run this AFTER supabase-schema.sql
-- ============================================================================

-- Replace the VALUES below with your real member data.
-- Use purok_id instead of text: 1 = Purok 1 Proper, 6 = San Juan Purok 1, 11 = Intavas Purok 1, etc.

insert into public.purok_members (full_name, purok_id, is_active, created_at, updated_at) values
  -- Purok 1 Proper (id = 1)
  ('KENNY DOPENIO CAGALAWAN', 1, true, now(), now()),
  ('LELIT TAO CAGALAWAN', 1, true, now(), now()),
  ('ALEX DAHINLAY CAGALAWAN', 1, true, now(), now()),
  -- ... add all your Purok 1 Proper members here

  -- Purok 2 Proper (id = 2)
  ('MIRASOL BINONGCAL DALITO', 2, true, now(), now()),
  -- ... add all your Purok 2 Proper members here

  -- Purok 3 Proper (id = 3)
  ('ROSELOU HILUDO TURTOSA', 3, true, now(), now()),
  -- ... add all your Purok 3 Proper members here

  -- Purok 4 Proper (id = 4)
  ('NARCISA DAYAGANON IGLORIA', 4, true, now(), now()),
  -- ... add all your Purok 4 Proper members here

  -- Purok 5 Proper (id = 5)
  ('JERRY SAURA CAMINGAWAN', 5, true, now(), now()),
  -- ... add all your Purok 5 Proper members here

  -- San Juan Purok 1 (id = 6)
  ('CLARITA CAJUAN BACUNA', 6, true, now(), now()),
  -- ... add all your San Juan Purok 1 members here

  -- San Juan Purok 2 (id = 7)
  ('MARICEL ABACAHIN BANTIG', 7, true, now(), now()),
  -- ... add all your San Juan Purok 2 members here

  -- San Juan Purok 3 (id = 8)
  ('ROGER TAMPO GASCON', 8, true, now(), now()),
  -- ... add all your San Juan Purok 3 members here

  -- San Juan Purok 4 (id = 9)
  ('ALBERT BORROMEO ASINERO', 9, true, now(), now()),
  -- ... add all your San Juan Purok 4 members here

  -- San Juan Purok 5 (id = 10)
  -- ... add all your San Juan Purok 5 members here

  -- Intavas Purok 1 (id = 11)
  ('ISIDMARK MAMBA ABACAHIN', 11, true, now(), now()),
  -- ... add all your Intavas Purok 1 members here

  -- Intavas Purok 2 (id = 12)
  ('RACQUILIO INTA GALPO', 12, true, now(), now()),
  -- ... add all your Intavas Purok 2 members here

  -- Intavas Purok 3 (id = 13)
  ('BONG WILFREDO ABANES DANGGOY', 13, true, now(), now()),
  -- ... add all your Intavas Purok 3 members here

  -- Intavas Purok 4 (id = 14)
  ('EDITHA BAGAJO ABOC', 14, true, now(), now()),
  -- ... add all your Intavas Purok 4 members here

  -- Intavas Purok 5 (id = 15)
  ('GANLANSO TAO DAHINLAY', 15, true, now(), now())
  -- ... add all your Intavas Purok 5 members here

on conflict (id) do nothing;
