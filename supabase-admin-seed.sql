-- ============================================================================
-- Admin seed data
-- ============================================================================
-- Creates the first admin accounts for the e-Barangay La Fortuna portal.
--
-- Two ways to use this:
--
--   OPTION A (recommended, no password hashing required):
--   1. Go to Supabase Dashboard > Authentication > Users > Add user.
--   2. Create the user with email + password and "Auto Confirm User" on.
--   3. Copy the generated user UUID.
--   4. Uncomment the matching INSERT at the bottom of this file, paste
--      the UUID, and run.
--
--   OPTION B (full SQL, uses Supabase's bcrypt hash function):
--   1. Edit the email and password values below if you want different ones.
--   2. Run the whole file. Supabase creates the auth user AND the
--      admin_users row in one go.
-- ============================================================================

-- OPTION B: create auth users + admin records in one shot -------------------------

-- Default admin #1 (primary barangay admin)
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, recovery_sent_at, last_sign_in_at,
  raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, confirmation_token, email_change,
  email_change_token_new, recovery_token
)
select
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'admin@lafortuna.gov',
  crypt('ChangeMe123!', gen_salt('bf')),
  now(),
  null,
  null,
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Barangay Administrator"}',
  now(),
  now(),
  '',
  '',
  '',
  ''
where not exists (
  select 1 from auth.users where email = 'admin@lafortuna.gov'
);

-- Default admin #2 (treasurer / backup)
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, recovery_sent_at, last_sign_in_at,
  raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, confirmation_token, email_change,
  email_change_token_new, recovery_token
)
select
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'treasurer@lafortuna.gov',
  crypt('ChangeMe123!', gen_salt('bf')),
  now(),
  null,
  null,
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Barangay Treasurer"}',
  now(),
  now(),
  '',
  '',
  '',
  ''
where not exists (
  select 1 from auth.users where email = 'treasurer@lafortuna.gov'
);

-- Default admin #3 (medicine inventory manager)
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, recovery_sent_at, last_sign_in_at,
  raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, confirmation_token, email_change,
  email_change_token_new, recovery_token
)
select
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'medicines@lafortuna.gov',
  crypt('ChangeMe123!', gen_salt('bf')),
  now(),
  null,
  null,
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Medicine Administrator"}',
  now(),
  now(),
  '',
  '',
  '',
  ''
where not exists (
  select 1 from auth.users where email = 'medicines@lafortuna.gov'
);

-- Default admin #4 (agriculture manager)
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, recovery_sent_at, last_sign_in_at,
  raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, confirmation_token, email_change,
  email_change_token_new, recovery_token
)
select
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'agriculture@lafortuna.gov',
  crypt('ChangeMe123!', gen_salt('bf')),
  now(), null, null,
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Agriculture Administrator"}',
  now(), now(), '', '', '', ''
where not exists (
  select 1 from auth.users where email = 'agriculture@lafortuna.gov'
);

-- Default admin #5 (purok leader - Purok 1)
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, recovery_sent_at, last_sign_in_at,
  raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, confirmation_token, email_change,
  email_change_token_new, recovery_token
)
select
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'purok1@lafortuna.gov',
  crypt('ChangeMe123!', gen_salt('bf')),
  now(), null, null,
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Purok 1 Leader"}',
  now(), now(), '', '', '', ''
where not exists (
  select 1 from auth.users where email = 'purok1@lafortuna.gov'
);

-- Default admin #6 (purok leader - Purok 2)
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, recovery_sent_at, last_sign_in_at,
  raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, confirmation_token, email_change,
  email_change_token_new, recovery_token
)
select
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'purok2@lafortuna.gov',
  crypt('ChangeMe123!', gen_salt('bf')),
  now(), null, null,
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Purok 2 Leader"}',
  now(), now(), '', '', '', ''
where not exists (
  select 1 from auth.users where email = 'purok2@lafortuna.gov'
);

-- Default admin #7 (purok leader - Purok 3)
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, recovery_sent_at, last_sign_in_at,
  raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, confirmation_token, email_change,
  email_change_token_new, recovery_token
)
select
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'purok3@lafortuna.gov',
  crypt('ChangeMe123!', gen_salt('bf')),
  now(), null, null,
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Purok 3 Leader"}',
  now(), now(), '', '', '', ''
where not exists (
  select 1 from auth.users where email = 'purok3@lafortuna.gov'
);

-- Default admin #8 (purok treasurer — handles payments & clearances)
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, recovery_sent_at, last_sign_in_at,
  raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, confirmation_token, email_change,
  email_change_token_new, recovery_token
)
select
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'purok-treasurer@lafortuna.gov',
  crypt('ChangeMe123!', gen_salt('bf')),
  now(), null, null,
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Barangay Treasurer"}',
  now(), now(), '', '', '', ''
where not exists (
  select 1 from auth.users where email = 'purok-treasurer@lafortuna.gov'
);
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, recovery_sent_at, last_sign_in_at,
  raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, confirmation_token, email_change,
  email_change_token_new, recovery_token
)
select
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'agriculture@lafortuna.gov',
  crypt('ChangeMe123!', gen_salt('bf')),
  now(),
  null,
  null,
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Agriculture Administrator"}',
  now(),
  now(),
  '',
  '',
  '',
  ''
where not exists (
  select 1 from auth.users where email = 'agriculture@lafortuna.gov'
);

-- Sync admin_users with the auth users we just created
insert into public.admin_users (user_id, email, role, purok)
select id, email,
  case
    when email = 'medicines@lafortuna.gov' then 'medicines_admin'
    when email = 'agriculture@lafortuna.gov' then 'agriculture_admin'
    when email = 'purok1@lafortuna.gov' then 'purok_leader'
    when email = 'purok2@lafortuna.gov' then 'purok_leader'
    when email = 'purok3@lafortuna.gov' then 'purok_leader'
    when email = 'purok-treasurer@lafortuna.gov' then 'treasurer'
    else 'super_admin'
  end,
  case
    when email = 'purok1@lafortuna.gov' then 'Purok 1'
    when email = 'purok2@lafortuna.gov' then 'Purok 2'
    when email = 'purok3@lafortuna.gov' then 'Purok 3'
    else null
  end
from auth.users
where email in (
  'admin@lafortuna.gov', 'treasurer@lafortuna.gov',
  'medicines@lafortuna.gov', 'agriculture@lafortuna.gov',
  'purok1@lafortuna.gov', 'purok2@lafortuna.gov', 'purok3@lafortuna.gov',
  'purok-treasurer@lafortuna.gov'
)
  and not exists (
    select 1 from public.admin_users au
    where au.user_id = auth.users.id
  );

-- ----------------------------------------------------------------------------
-- OPTION A: manual insert after creating the user in the Supabase Dashboard.
-- Uncomment, paste the UUID from Authentication > Users, then run:
--
-- insert into public.admin_users (user_id, email)
-- values ('PASTE_AUTH_USER_ID_HERE', 'admin@lafortuna.gov');
-- ----------------------------------------------------------------------------

-- Default credentials (CHANGE THESE IMMEDIATELY AFTER FIRST LOGIN):
--   admin@lafortuna.gov             / ChangeMe123!   (super_admin - full access)
--   treasurer@lafortuna.gov         / ChangeMe123!   (super_admin - full access)
--   medicines@lafortuna.gov         / ChangeMe123!   (medicines_admin - inventory only)
--   agriculture@lafortuna.gov       / ChangeMe123!   (agriculture_admin - agriculture portal)
--   purok1@lafortuna.gov            / ChangeMe123!   (purok_leader - Purok 1 attendance)
--   purok2@lafortuna.gov            / ChangeMe123!   (purok_leader - Purok 2 attendance)
--   purok3@lafortuna.gov            / ChangeMe123!   (purok_leader - Purok 3 attendance)
--   purok-treasurer@lafortuna.gov   / ChangeMe123!   (treasurer - payments & clearances)
--
-- To rotate a password after seeding:
--   update auth.users
--   set encrypted_password = crypt('NewPasswordHere!', gen_salt('bf'))
--   where email = 'admin@lafortuna.gov';
