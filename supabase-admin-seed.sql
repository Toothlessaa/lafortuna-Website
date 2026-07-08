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

-- Default admin #5 (purok leader - Purok 1 Proper)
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
  '{"full_name":"Purok 1 Proper Leader"}',
  now(), now(), '', '', '', ''
where not exists (
  select 1 from auth.users where email = 'purok1@lafortuna.gov'
);

-- Default admin #6 (purok leader - Purok 2 Proper)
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
  '{"full_name":"Purok 2 Proper Leader"}',
  now(), now(), '', '', '', ''
where not exists (
  select 1 from auth.users where email = 'purok2@lafortuna.gov'
);

-- Default admin #7 (purok leader - Purok 3 Proper)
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
  '{"full_name":"Purok 3 Proper Leader"}',
  now(), now(), '', '', '', ''
where not exists (
  select 1 from auth.users where email = 'purok3@lafortuna.gov'
);

-- Default admin #9 (purok leader - Purok 4 Proper)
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
  'purok4@lafortuna.gov',
  crypt('ChangeMe123!', gen_salt('bf')),
  now(), null, null,
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Purok 4 Proper Leader"}',
  now(), now(), '', '', '', ''
where not exists (
  select 1 from auth.users where email = 'purok4@lafortuna.gov'
);

-- Default admin #10 (purok leader - Purok 5 Proper)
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
  'purok5@lafortuna.gov',
  crypt('ChangeMe123!', gen_salt('bf')),
  now(), null, null,
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Purok 5 Proper Leader"}',
  now(), now(), '', '', '', ''
where not exists (
  select 1 from auth.users where email = 'purok5@lafortuna.gov'
);

-- Default admin #11 (purok leader - San Juan Purok 1)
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
  'sanjuan1@lafortuna.gov',
  crypt('ChangeMe123!', gen_salt('bf')),
  now(), null, null,
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"San Juan Purok 1 Leader"}',
  now(), now(), '', '', '', ''
where not exists (
  select 1 from auth.users where email = 'sanjuan1@lafortuna.gov'
);

-- Default admin #12 (purok leader - San Juan Purok 2)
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
  'sanjuan2@lafortuna.gov',
  crypt('ChangeMe123!', gen_salt('bf')),
  now(), null, null,
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"San Juan Purok 2 Leader"}',
  now(), now(), '', '', '', ''
where not exists (
  select 1 from auth.users where email = 'sanjuan2@lafortuna.gov'
);

-- Default admin #13 (purok leader - San Juan Purok 3)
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
  'sanjuan3@lafortuna.gov',
  crypt('ChangeMe123!', gen_salt('bf')),
  now(), null, null,
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"San Juan Purok 3 Leader"}',
  now(), now(), '', '', '', ''
where not exists (
  select 1 from auth.users where email = 'sanjuan3@lafortuna.gov'
);

-- Default admin #14 (purok leader - San Juan Purok 4)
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
  'sanjuan4@lafortuna.gov',
  crypt('ChangeMe123!', gen_salt('bf')),
  now(), null, null,
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"San Juan Purok 4 Leader"}',
  now(), now(), '', '', '', ''
where not exists (
  select 1 from auth.users where email = 'sanjuan4@lafortuna.gov'
);

-- Default admin #15 (purok leader - San Juan Purok 5)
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
  'sanjuan5@lafortuna.gov',
  crypt('ChangeMe123!', gen_salt('bf')),
  now(), null, null,
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"San Juan Purok 5 Leader"}',
  now(), now(), '', '', '', ''
where not exists (
  select 1 from auth.users where email = 'sanjuan5@lafortuna.gov'
);

-- Default admin #16 (purok leader - Intavas Purok 1)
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
  'intavas1@lafortuna.gov',
  crypt('ChangeMe123!', gen_salt('bf')),
  now(), null, null,
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Intavas Purok 1 Leader"}',
  now(), now(), '', '', '', ''
where not exists (
  select 1 from auth.users where email = 'intavas1@lafortuna.gov'
);

-- Default admin #17 (purok leader - Intavas Purok 2)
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
  'intavas2@lafortuna.gov',
  crypt('ChangeMe123!', gen_salt('bf')),
  now(), null, null,
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Intavas Purok 2 Leader"}',
  now(), now(), '', '', '', ''
where not exists (
  select 1 from auth.users where email = 'intavas2@lafortuna.gov'
);

-- Default admin #18 (purok leader - Intavas Purok 3)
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
  'intavas3@lafortuna.gov',
  crypt('ChangeMe123!', gen_salt('bf')),
  now(), null, null,
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Intavas Purok 3 Leader"}',
  now(), now(), '', '', '', ''
where not exists (
  select 1 from auth.users where email = 'intavas3@lafortuna.gov'
);

-- Default admin #19 (purok leader - Intavas Purok 4)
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
  'intavas4@lafortuna.gov',
  crypt('ChangeMe123!', gen_salt('bf')),
  now(), null, null,
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Intavas Purok 4 Leader"}',
  now(), now(), '', '', '', ''
where not exists (
  select 1 from auth.users where email = 'intavas4@lafortuna.gov'
);

-- Default admin #20 (purok leader - Intavas Purok 5)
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
  'intavas5@lafortuna.gov',
  crypt('ChangeMe123!', gen_salt('bf')),
  now(), null, null,
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Intavas Purok 5 Leader"}',
  now(), now(), '', '', '', ''
where not exists (
  select 1 from auth.users where email = 'intavas5@lafortuna.gov'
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

-- Drop old purok text column if present
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'admin_users' and column_name = 'purok' and data_type = 'text') then
    alter table public.admin_users drop column purok;
  end if;
end $$;

-- Sync admin_users with the auth users we just created
insert into public.admin_users (user_id, email, role, purok_id)
select id, email,
  case
    when email = 'medicines@lafortuna.gov' then 'medicines_admin'
    when email = 'agriculture@lafortuna.gov' then 'agriculture_admin'
    when email like 'purok%@lafortuna.gov' then 'purok_leader'
    when email like 'sanjuan%@lafortuna.gov' then 'purok_leader'
    when email like 'intavas%@lafortuna.gov' then 'purok_leader'
    when email = 'purok-treasurer@lafortuna.gov' then 'treasurer'
    else 'super_admin'
  end,
  case
    when email = 'purok1@lafortuna.gov' then 1
    when email = 'purok2@lafortuna.gov' then 2
    when email = 'purok3@lafortuna.gov' then 3
    when email = 'purok4@lafortuna.gov' then 4
    when email = 'purok5@lafortuna.gov' then 5
    when email = 'sanjuan1@lafortuna.gov' then 6
    when email = 'sanjuan2@lafortuna.gov' then 7
    when email = 'sanjuan3@lafortuna.gov' then 8
    when email = 'sanjuan4@lafortuna.gov' then 9
    when email = 'sanjuan5@lafortuna.gov' then 10
    when email = 'intavas1@lafortuna.gov' then 11
    when email = 'intavas2@lafortuna.gov' then 12
    when email = 'intavas3@lafortuna.gov' then 13
    when email = 'intavas4@lafortuna.gov' then 14
    when email = 'intavas5@lafortuna.gov' then 15
    else null
  end
from auth.users
where email in (
  'admin@lafortuna.gov', 'treasurer@lafortuna.gov',
  'medicines@lafortuna.gov', 'agriculture@lafortuna.gov',
  'purok1@lafortuna.gov', 'purok2@lafortuna.gov', 'purok3@lafortuna.gov',
  'purok4@lafortuna.gov', 'purok5@lafortuna.gov',
  'sanjuan1@lafortuna.gov', 'sanjuan2@lafortuna.gov', 'sanjuan3@lafortuna.gov',
  'sanjuan4@lafortuna.gov', 'sanjuan5@lafortuna.gov',
  'intavas1@lafortuna.gov', 'intavas2@lafortuna.gov', 'intavas3@lafortuna.gov',
  'intavas4@lafortuna.gov', 'intavas5@lafortuna.gov',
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
--   purok1@lafortuna.gov            / ChangeMe123!   (purok_leader - Purok 1 Proper)
--   purok2@lafortuna.gov            / ChangeMe123!   (purok_leader - Purok 2 Proper)
--   purok3@lafortuna.gov            / ChangeMe123!   (purok_leader - Purok 3 Proper)
--   purok4@lafortuna.gov            / ChangeMe123!   (purok_leader - Purok 4 Proper)
--   purok5@lafortuna.gov            / ChangeMe123!   (purok_leader - Purok 5 Proper)
--   sanjuan1@lafortuna.gov          / ChangeMe123!   (purok_leader - San Juan Purok 1)
--   sanjuan2@lafortuna.gov          / ChangeMe123!   (purok_leader - San Juan Purok 2)
--   sanjuan3@lafortuna.gov          / ChangeMe123!   (purok_leader - San Juan Purok 3)
--   sanjuan4@lafortuna.gov          / ChangeMe123!   (purok_leader - San Juan Purok 4)
--   sanjuan5@lafortuna.gov          / ChangeMe123!   (purok_leader - San Juan Purok 5)
--   intavas1@lafortuna.gov          / ChangeMe123!   (purok_leader - Intavas Purok 1)
--   intavas2@lafortuna.gov          / ChangeMe123!   (purok_leader - Intavas Purok 2)
--   intavas3@lafortuna.gov          / ChangeMe123!   (purok_leader - Intavas Purok 3)
--   intavas4@lafortuna.gov          / ChangeMe123!   (purok_leader - Intavas Purok 4)
--   intavas5@lafortuna.gov          / ChangeMe123!   (purok_leader - Intavas Purok 5)
--   purok-treasurer@lafortuna.gov   / ChangeMe123!   (treasurer - payments & clearances)
--
-- To rotate a password after seeding:
--   update auth.users
--   set encrypted_password = crypt('NewPasswordHere!', gen_salt('bf'))
--   where email = 'admin@lafortuna.gov';
