create table if not exists public.document_requests (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  address text not null,
  purok text,
  contact_number text not null,
  email text,
  document_type text not null,
  purpose text not null,
  message text,
  valid_id_url text,
  status text default 'Pending',
  created_at timestamp default now(),
  payment_status text default 'not_applicable',
  payment_method text,
  proof_of_payment_url text,
  fee_amount numeric(10,2),
  payment_notes text,
  payment_verified_at timestamp,
  payment_verified_by uuid references auth.users(id)
);

create table if not exists public.document_types (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  is_paid boolean not null default false,
  default_fee numeric(10,2) not null default 0,
  sort_order int not null default 0,
  created_at timestamp not null default now(),
  updated_at timestamp not null default now()
);

alter table public.document_types enable row level security;

insert into public.document_types (name, is_paid, default_fee, sort_order) values
  ('Barangay Clearance', true, 100.00, 1),
  ('Certificate of Residency', true, 50.00, 2),
  ('Certificate of Indigency', false, 0, 3),
  ('Business Clearance', true, 150.00, 4),
  ('Blotter Report', false, 0, 5),
  ('Mt. Kitanglad Entrance Fee', true, 50.00, 6)
on conflict (name) do nothing;

create table if not exists public.agricultural_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  content text not null,
  image_url text,
  author text,
  created_at timestamp not null default now(),
  updated_at timestamp not null default now()
);

alter table public.agricultural_posts enable row level security;

insert into public.agricultural_posts (title, category, content, author) values
  ('Organic Fertilizer Tips', 'Farming Tips', 'Organic fertilizers like compost, manure, and green manure improve soil health without harmful chemicals. Apply compost 2 weeks before planting for best results.', 'MAO Office'),
  ('Rice Planting Calendar', 'Planting Guide', 'For wet season planting, prepare seedlings in June and transplant by July. Dry season planting starts in December. Always check local weather advisories before planting.', 'DA La Fortuna'),
  ('Backyard Chicken Raising', 'Livestock', 'Start with 10-20 native chickens. Provide a secure coop, clean water, and commercial feeds supplemented with kitchen scraps. Vaccinate against Newcastle disease at 2 weeks old.', 'Livestock Officer'),
  ('Fish Pond Management', 'Fisheries', 'Regularly check water quality — pH should be 6.5-8.5. Stock tilapia fingerlings at 2-3 per square meter. Feed twice daily with commercial fish feed.', 'BFAR'),
  ('Government Subsidies for Farmers', 'Programs', 'The DA offers free seedlings, fertilizers, and training. Visit the MAO office at the municipal hall to register. Requirements: valid ID, proof of land ownership or tenancy.', 'MAO Office')
on conflict (id) do nothing;

-- Agriculture Management Tables -----------------------------------------

create table if not exists public.farmers (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null,
  middle_name text,
  contact_number text,
  sitio text not null,
  purok text,
  valid_id_url text,
  is_active boolean not null default true,
  created_at timestamp not null default now(),
  updated_at timestamp not null default now()
);

alter table public.farmers enable row level security;

create table if not exists public.farms (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.farmers(id) on delete cascade,
  name text,
  location text not null,
  area_hectares numeric(10,2) not null,
  farm_type text not null,
  is_active boolean not null default true,
  created_at timestamp not null default now(),
  updated_at timestamp not null default now()
);

alter table public.farms enable row level security;

create table if not exists public.planting_seasons (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  crop text not null,
  planting_date date not null,
  expected_harvest_date date,
  actual_harvest_date date,
  area_planted_hectares numeric(10,2),
  status text not null default 'Growing'
    check (status in ('Planted', 'Growing', 'Harvested', 'Failed')),
  notes text,
  created_at timestamp not null default now(),
  updated_at timestamp not null default now()
);

alter table public.planting_seasons enable row level security;

create table if not exists public.pest_reports (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  reporter_name text not null,
  contact_number text,
  crop_affected text not null,
  pest_name text not null,
  severity text not null default 'Moderate'
    check (severity in ('Mild', 'Moderate', 'Severe', 'Critical')),
  area_affected_hectares numeric(10,2),
  description text not null,
  photo_url text,
  status text not null default 'Reported'
    check (status in ('Reported', 'Assessed', 'Treated', 'Resolved')),
  resolution_notes text,
  created_at timestamp not null default now(),
  updated_at timestamp not null default now()
);

alter table public.pest_reports enable row level security;

create table if not exists public.planting_calendar (
  id uuid primary key default gen_random_uuid(),
  crop text not null,
  month_start int not null check (month_start between 1 and 12),
  month_end int not null check (month_end between 1 and 12),
  activity text not null,
  notes text,
  sort_order int not null default 0,
  created_at timestamp not null default now()
);

alter table public.planting_calendar enable row level security;

create table if not exists public.crop_information (
  id uuid primary key default gen_random_uuid(),
  crop text not null,
  category text not null,
  best_planting_season text not null,
  recommended_fertilizers text not null,
  common_diseases text not null,
  pest_management text not null,
  expected_harvest text not null,
  image_url text,
  created_at timestamp not null default now(),
  updated_at timestamp not null default now()
);

alter table public.crop_information enable row level security;

create table if not exists public.disease_knowledge_base (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  affected_crops text not null,
  symptoms text not null,
  prevention text not null,
  treatment text not null,
  severity text not null default 'Moderate'
    check (severity in ('Mild', 'Moderate', 'Severe', 'Critical')),
  image_url text,
  created_at timestamp not null default now(),
  updated_at timestamp not null default now()
);

alter table public.disease_knowledge_base enable row level security;

create table if not exists public.distribution_programs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  program_type text not null,
  description text not null,
  start_date date not null,
  end_date date,
  status text not null default 'Upcoming'
    check (status in ('Upcoming', 'Ongoing', 'Completed', 'Cancelled')),
  created_at timestamp not null default now(),
  updated_at timestamp not null default now()
);

alter table public.distribution_programs enable row level security;

create table if not exists public.distribution_beneficiaries (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.distribution_programs(id) on delete cascade,
  farmer_id uuid not null references public.farmers(id) on delete cascade,
  quantity_received text,
  date_received date,
  notes text,
  created_at timestamp not null default now(),
  unique(program_id, farmer_id)
);

alter table public.distribution_beneficiaries enable row level security;

create table if not exists public.success_stories (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid references public.farmers(id) on delete set null,
  farmer_name text not null,
  story text not null,
  achievements text not null,
  photo_url text,
  is_featured boolean not null default false,
  created_at timestamp not null default now(),
  updated_at timestamp not null default now()
);

alter table public.success_stories enable row level security;

create table if not exists public.agricultural_documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  category text not null,
  file_url text not null,
  file_size int,
  download_count int not null default 0,
  created_at timestamp not null default now(),
  updated_at timestamp not null default now()
);

alter table public.agricultural_documents enable row level security;

create table if not exists public.agricultural_alerts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text not null,
  alert_type text not null
    check (alert_type in ('Pest_Outbreak', 'Weather', 'Program', 'General')),
  severity text not null default 'Info'
    check (severity in ('Info', 'Warning', 'Critical')),
  is_read boolean not null default false,
  expires_at timestamp,
  created_at timestamp not null default now()
);

alter table public.agricultural_alerts enable row level security;

-- Seed data for planting calendar
insert into public.planting_calendar (crop, month_start, month_end, activity, sort_order) values
  ('Rice', 5, 6, 'Land Preparation', 1),
  ('Rice', 6, 7, 'Planting / Transplanting', 2),
  ('Rice', 9, 10, 'Harvesting', 3),
  ('Corn', 4, 5, 'Land Preparation', 1),
  ('Corn', 5, 6, 'Planting', 2),
  ('Corn', 8, 9, 'Harvesting', 3),
  ('Vegetables', 9, 10, 'Land Preparation & Planting', 1),
  ('Vegetables', 11, 12, 'Harvesting', 2),
  ('Coconut', 1, 12, 'Year-round maintenance', 1)
on conflict (id) do nothing;

-- Seed data for crop information
insert into public.crop_information (crop, category, best_planting_season, recommended_fertilizers, common_diseases, pest_management, expected_harvest) values
  ('Rice', 'Rice', 'June-July (Wet), December-January (Dry)', 'Complete fertilizer (14-14-14), Urea (46-0-0)', 'Rice blast, Bacterial leaf blight, Sheath blight', 'Use resistant varieties, proper water management, fungicide application', '100-120 days after planting'),
  ('Corn', 'Corn', 'May-June, October-November', 'Complete fertilizer (14-14-14), Ammonium phosphate', 'Corn borer, Downy mildew, Leaf rust', 'Use certified seeds, crop rotation, apply insecticide at first sign', '90-110 days after planting'),
  ('Eggplant', 'Vegetables', 'September-October', 'Organic fertilizer, Complete fertilizer', 'Eggplant fruit borer, Bacterial wilt', 'Pruning, insecticide spraying, crop rotation', '70-80 days after transplanting'),
  ('Coconut', 'Fruits', 'Year-round (best at start of rainy season)', 'Organic fertilizer, Complete fertilizer', 'Coconut scale insect, Leaf blight', 'Regular monitoring, remove infected leaves, biological control', '12 months after flowering'),
  ('Native Chicken', 'Livestock', 'Any time (avoid extreme heat)', 'Commercial starter feeds, kitchen scraps', 'Newcastle disease, Avian flu', 'Vaccination at 2 weeks, biosecurity measures', '4-5 months for slaughter')
on conflict (id) do nothing;

-- Seed data for disease knowledge base
insert into public.disease_knowledge_base (name, affected_crops, symptoms, prevention, treatment, severity) values
  ('Rice Blast', 'Rice', 'Diamond-shaped lesions on leaves, white-gray center with brown border', 'Plant resistant varieties, avoid excessive nitrogen', 'Apply fungicide at early signs, maintain proper water level', 'Severe'),
  ('Corn Borer', 'Corn', 'Small holes in leaves, tunneled stalks, damaged ears', 'Plant early, use resistant hybrids', 'Apply carbaryl or Bacillus thuringiensis (Bt)', 'Moderate'),
  ('Newcastle Disease', 'Chicken', 'Respiratory distress, greenish diarrhea, twisted neck', 'Vaccinate at 2 weeks and 6 weeks', 'No cure — focus on prevention through vaccination and biosecurity', 'Critical'),
  ('Bacterial Wilt', 'Eggplant, Tomato, Pepper', 'Sudden wilting of leaves, vascular tissue turns brown', 'Crop rotation, use disease-free seedlings', 'Remove infected plants immediately, apply Trichoderma', 'Severe')
on conflict (id) do nothing;

-- Seed data for sample distribution programs
insert into public.distribution_programs (title, program_type, description, start_date, end_date, status) values
  ('Rice Seed Distribution', 'Seed', 'Free certified rice seeds for registered farmers. 2 bags per farmer.', '2026-05-01', '2026-05-30', 'Upcoming'),
  ('Organic Fertilizer Support', 'Fertilizer', 'Subsidized organic fertilizer for vegetable farmers. 50% discount.', '2026-04-15', '2026-06-15', 'Ongoing'),
  ('Backyard Poultry Seminar', 'Training', 'Free training on native chicken raising. Includes starter kit.', '2026-06-10', '2026-06-11', 'Upcoming')
on conflict (id) do nothing;

-- Agricultural Products / Pesticide & Brand Catalog
create table if not exists public.agricultural_products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  brand text not null,
  category text not null,
  product_type text not null,
  description text not null,
  target_pests text not null,
  target_crops text not null,
  application_method text not null,
  dosage text not null,
  safety_precautions text not null,
  image_url text,
  is_featured boolean not null default false,
  created_at timestamp not null default now(),
  updated_at timestamp not null default now()
);

alter table public.agricultural_products enable row level security;

insert into public.agricultural_products (name, brand, category, product_type, description, target_pests, target_crops, application_method, dosage, safety_precautions, is_featured) values
  ('Decis 2.5 EC', 'Bayer', 'Pesticide', 'Insecticide', 'Broad-spectrum insecticide for controlling major crop pests. Fast-acting with long residual effect.', 'Rice stem borer, Corn borer, Aphids, Leafhoppers', 'Rice, Corn, Vegetables', 'Foliar spray — mix with water and spray evenly on affected crops', '2-3 mL per 16L water', 'Wear protective gear. Do not spray near water sources. Keep out of reach of children.', true),
  ('Karate 2.5 EC', 'Syngenta', 'Pesticide', 'Insecticide', 'Powerful pyrethroid insecticide effective against a wide range of chewing and sucking insects.', 'Cutworms, Rice bug, Pod borer, Thrips', 'Rice, Corn, Legumes, Vegetables', 'Foliar spray — apply early morning or late afternoon', '3-4 mL per 16L water', 'Toxic to fish and bees. Avoid spraying during flowering period.', true),
  ('Mancozeb 80 WP', 'UPL', 'Pesticide', 'Fungicide', 'Protectant fungicide for preventing fungal diseases in crops. Suitable for integrated pest management.', 'Rice blast, Downy mildew, Leaf spot, Anthracnose', 'Rice, Corn, Vegetables, Fruits', 'Foliar spray — ensure thorough coverage of leaves', '50-60g per 16L water', 'Avoid inhalation. Wash thoroughly after handling.', false),
  ('NSB 2026 Hybrid Corn Seed', 'NSB', 'Seed', 'Hybrid Seed', 'High-yield hybrid corn variety resistant to downy mildew and corn borer. Matures in 95-100 days.', 'Downy mildew, Corn borer', 'Corn', 'Direct seeding — plant 2 seeds per hill at 75cm x 25cm spacing', '15-20 kg per hectare', 'Store in cool dry place. Treat with fungicide before planting.', true),
  ('Complete Fertilizer 14-14-14', 'Various', 'Fertilizer', 'NPK Fertilizer', 'Balanced NPK fertilizer for general crop nutrition. Ideal for rice, corn, and vegetables.', 'N/A — nutrient supplement', 'Rice, Corn, Vegetables, Fruits', 'Broadcast evenly over soil before planting or as side-dress', '4-6 bags per hectare', 'Avoid direct contact with seeds. Water after application.', false),
  ('Urea 46-0-0', 'Various', 'Fertilizer', 'Nitrogen Fertilizer', 'High-nitrogen fertilizer for vegetative growth. Essential for rice and corn production.', 'N/A — nutrient supplement', 'Rice, Corn, Sugarcane', 'Top-dress application — apply between rows and incorporate into soil', '2-3 bags per hectare', 'Do not mix with lime. Apply to moist soil.', false),
  ('New B-Anthra 80 WP', 'New B', 'Pesticide', 'Fungicide', 'Effective fungicide for controlling anthracnose and other fungal diseases in fruits and vegetables.', 'Anthracnose, Leaf spot, Fruit rot', 'Mango, Banana, Tomato, Eggplant', 'Foliar spray — apply every 7-14 days during wet season', '40-50g per 16L water', 'Wear mask and gloves. Avoid spraying during rain.', true)
on conflict (id) do nothing;

-- Purok Compliance System -----------------------------------------------
-- Clean slate: drop existing tables and recreate

drop table if exists public.purok_clearances cascade;
drop table if exists public.purok_attendance cascade;
drop table if exists public.purok_activities cascade;
drop table if exists public.purok_members cascade;
drop table if exists public.puroks cascade;

create table public.puroks (
  id int primary key,
  name text not null unique
);

insert into public.puroks (id, name) values
  (1, 'Purok 1 Proper'),
  (2, 'Purok 2 Proper'),
  (3, 'Purok 3 Proper'),
  (4, 'Purok 4 Proper'),
  (5, 'Purok 5 Proper'),
  (6, 'San Juan Purok 1'),
  (7, 'San Juan Purok 2'),
  (8, 'San Juan Purok 3'),
  (9, 'San Juan Purok 4'),
  (10, 'San Juan Purok 5'),
  (11, 'Intavas Purok 1'),
  (12, 'Intavas Purok 2'),
  (13, 'Intavas Purok 3'),
  (14, 'Intavas Purok 4'),
  (15, 'Intavas Purok 5');

alter table public.puroks enable row level security;
create policy "Public read puroks" on public.puroks for select to anon, authenticated using (true);

create table public.purok_members (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  first_name text,
  last_name text,
  middle_name text,
  purok_id int not null references public.puroks(id),
  contact_number text,
  is_active boolean not null default true,
  created_at timestamp not null default now(),
  updated_at timestamp not null default now()
);

alter table public.purok_members enable row level security;

create table public.purok_activities (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  activity_type text not null check (activity_type in ('meeting', 'pahina')),
  purok_id int not null references public.puroks(id),
  activity_date date not null,
  penalty_amount numeric(10,2) not null default 50,
  time_start time not null default '08:00',
  time_end time not null default '11:00',
  created_at timestamp not null default now()
);

alter table public.purok_activities enable row level security;

create table public.purok_attendance (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.purok_members(id) on delete cascade,
  activity_id uuid not null references public.purok_activities(id) on delete cascade,
  attended boolean not null default false,
  penalty_paid boolean not null default false,
  proof_of_payment_url text,
  payment_verified_at timestamp,
  paid_at timestamp,
  created_at timestamp not null default now(),
  unique(member_id, activity_id)
);

alter table public.purok_attendance enable row level security;

create table public.purok_clearances (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.purok_members(id) on delete cascade,
  clearance_number text not null unique,
  issued_date date not null default now(),
  valid_until date not null,
  status text not null default 'active' check (status in ('active', 'expired', 'revoked')),
  issued_by uuid references public.admin_users(id),
  created_at timestamp not null default now()
);

alter table public.purok_clearances enable row level security;

create or replace function public.check_purok_compliance(
  p_full_name text,
  p_purok_name text
)
returns table (
  status text,
  penalties numeric,
  missed_count int,
  message text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_member_id uuid;
  v_purok_id int;
begin
  select id into v_purok_id
  from public.puroks
  where lower(name) = lower(trim(p_purok_name))
  limit 1;

  select pm.id into v_member_id
  from public.purok_members pm
  where pm.is_active = true
    and (v_purok_id is null or pm.purok_id = v_purok_id)
    and (
      select bool_and(pm.full_name ilike '%' || token || '%')
      from regexp_split_to_table(trim(p_full_name), '\s+') as tokens(token)
      where token <> ''
    )
  limit 1;

  if v_member_id is null then
    return query select 'not_found'::text, 0::numeric, 0::int, ''::text;
    return;
  end if;

  if exists (
    select 1
    from public.purok_clearances pc
    where pc.member_id = v_member_id
      and pc.status = 'active'
  ) then
    return query select 'clear'::text, 0::numeric, 0::int, ''::text;
    return;
  end if;

  return query
  select
    case when count(*) = 0 then 'clear' else 'blocked' end::text,
    coalesce(sum(pa.penalty_amount), 0)::numeric,
    count(*)::int,
    coalesce(string_agg('• ' || pa.title || ' - PHP ' || pa.penalty_amount, E'\n'), '')::text
  from (
    select act.title, act.penalty_amount
    from public.purok_attendance att
    join public.purok_activities act on act.id = att.activity_id
    where att.member_id = v_member_id
      and att.attended = false
      and att.penalty_paid = false
  ) pa;
end;
$$;

grant execute on function public.check_purok_compliance(text, text) to anon, authenticated;

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  description text not null,
  year text not null,
  status text not null default 'Ongoing'
    check (status in ('Completed', 'Ongoing', 'Upcoming')),
  image_url text,
  created_at timestamp not null default now(),
  updated_at timestamp not null default now()
);

alter table public.projects enable row level security;

insert into public.projects (title, category, description, year, status) values
  ('Barangay Road Improvement', 'Infrastructure', 'Improved access roads to support safer travel for residents, students, and local transport.', '2025', 'Completed'),
  ('Street Lighting Installation', 'Safety', 'Installed additional street lights in key areas to improve nighttime visibility and public safety.', '2025', 'Completed'),
  ('Drainage Canal Clearing', 'Environment', 'Cleared drainage canals to reduce flooding risk and keep waterways clean during heavy rain.', '2024', 'Completed'),
  ('Barangay Hall Service Area Upgrade', 'Public Service', 'Improved the service area for residents requesting barangay documents and assistance.', '2024', 'Completed')
on conflict (id) do nothing;

-- Add payment columns if the table was created before they existed.
alter table public.document_requests
  add column if not exists payment_status text default 'not_applicable',
  add column if not exists payment_method text,
  add column if not exists proof_of_payment_url text,
  add column if not exists fee_amount numeric(10,2),
  add column if not exists payment_notes text,
  add column if not exists payment_verified_at timestamp,
  add column if not exists payment_verified_by uuid references auth.users(id),
  add column if not exists or_image_url text,
  add column if not exists or_issued boolean not null default false;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'document_requests_status_check') then
    alter table public.document_requests
    add constraint document_requests_status_check
    check (status in ('Pending', 'Processing', 'Ready for Pickup', 'Released', 'Rejected'));
  end if;

  if exists (select 1 from pg_constraint where conname = 'document_requests_document_type_check') then
    alter table public.document_requests drop constraint document_requests_document_type_check;
  end if;

  if not exists (select 1 from pg_constraint where conname = 'document_requests_payment_status_check') then
    alter table public.document_requests
    add constraint document_requests_payment_status_check
    check (payment_status in ('not_applicable', 'pending_verification', 'paid', 'rejected'));
  end if;

  if exists (select 1 from pg_constraint where conname = 'document_requests_payment_method_check') then
    alter table public.document_requests drop constraint document_requests_payment_method_check;
  end if;

  if not exists (select 1 from pg_constraint where conname = 'document_requests_payment_method_check') then
    alter table public.document_requests
    add constraint document_requests_payment_method_check
    check (payment_method is null or payment_method in ('gcash', 'gcash_qr', 'palawan', 'landbank'));
  end if;
end $$;

create table if not exists public.document_fees (
  document_type text primary key,
  fee_amount numeric(10,2) not null default 0,
  is_active boolean not null default true,
  updated_at timestamp not null default now()
);

insert into public.document_fees (document_type, fee_amount) values
  ('Barangay Clearance', 100.00),
  ('Certificate of Residency', 50.00),
  ('Business Clearance', 150.00)
on conflict (document_type) do nothing;

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  image_url text,
  created_at timestamp default now(),
  updated_at timestamp
);

create table if not exists public.officials (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  position text not null,
  photo_url text,
  contact_number text,
  sort_order int,
  created_at timestamp default now()
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text,
  contact_number text,
  message text not null,
  created_at timestamp default now()
);

create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null default 'super_admin',
  purok_id int references public.puroks(id),
  created_at timestamp default now()
);

alter table public.admin_users add column if not exists role text not null default 'super_admin';
alter table public.admin_users add column if not exists purok_id int references public.puroks(id);
-- Drop old purok text column if present
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'admin_users' and column_name = 'purok' and data_type = 'text') then
    alter table public.admin_users drop column purok;
  end if;
end $$;

alter table public.admin_users enable row level security;

drop policy if exists "Admins can read their admin record" on public.admin_users;
create policy "Admins can read their admin record"
on public.admin_users
for select
to authenticated
using (user_id = auth.uid() or email = auth.email());

drop function if exists public.track_document_request(uuid, text);
drop function if exists public.track_document_request(text, text);
drop function if exists public.normalize_contact_number(text);

create or replace function public.normalize_contact_number(value text)
returns text
language sql
immutable
as $$
  select case
    when regexp_replace(coalesce(value, ''), '[^0-9]', '', 'g') like '63%' and length(regexp_replace(coalesce(value, ''), '[^0-9]', '', 'g')) = 12
      then '0' || substring(regexp_replace(coalesce(value, ''), '[^0-9]', '', 'g') from 3)
    when regexp_replace(coalesce(value, ''), '[^0-9]', '', 'g') like '9%' and length(regexp_replace(coalesce(value, ''), '[^0-9]', '', 'g')) = 10
      then '0' || regexp_replace(coalesce(value, ''), '[^0-9]', '', 'g')
    else regexp_replace(coalesce(value, ''), '[^0-9]', '', 'g')
  end;
$$;

create or replace function public.track_document_request(
  p_request_id text,
  p_contact_number text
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
      nullif(trim(p_request_id), '') is not null
      and dr.id::text = trim(p_request_id)
    )
    or (
      nullif(trim(p_contact_number), '') is not null
      and public.normalize_contact_number(dr.contact_number) = public.normalize_contact_number(p_contact_number)
    )
  order by dr.created_at desc
  limit 1;
$$;

create table if not exists public.medicines (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null
    check (category in ('Pain Relief', 'Vitamins', 'Antibiotics', 'First Aid', 'Cough & Cold', 'Other')),
  stock integer not null default 0,
  threshold integer not null default 10,
  unit text not null default 'units',
  notes text,
  created_at timestamp not null default now(),
  updated_at timestamp not null default now()
);

alter table public.medicines enable row level security;

create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  category text not null
    check (category in ('Student', 'Athlete', 'Volunteer', 'Outstanding Citizen')),
  achievement text not null,
  year text,
  photo_url text,
  sort_order int,
  created_at timestamp not null default now()
);

alter table public.achievements enable row level security;

create table if not exists public.ordinances (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  category text default 'General',
  created_at timestamp not null default now(),
  updated_at timestamp not null default now()
);

alter table public.ordinances enable row level security;

do $$
begin
  alter table public.admin_users drop constraint if exists admin_users_role_check;
  alter table public.admin_users
  add constraint admin_users_role_check
  check (role in ('super_admin', 'medicines_admin', 'agriculture_admin', 'purok_leader', 'treasurer'));
end $$;

create table if not exists public.barangay_stats (
  id uuid primary key default gen_random_uuid(),
  population integer not null default 0,
  updated_at timestamp default now(),
  updated_by uuid references auth.users(id)
);

-- Seed initial row
insert into public.barangay_stats (population) values (4919)
on conflict (id) do nothing;

create table if not exists public.households (
  id bigserial primary key,
  household_code text unique not null,
  sitio text not null,
  purok text not null,
  household_no integer not null,
  barangay text,
  municipality text,
  province text,
  created_at timestamptz default now(),
  unique (sitio, purok, household_no)
);

create table if not exists public.residents (
  id bigserial primary key,
  household_id bigint not null references public.households(id) on delete cascade,
  last_name text,
  first_name text,
  middle_name text,
  extension_name text,
  place_of_birth text,
  date_of_birth date,
  age integer,
  sex text,
  civil_status text,
  citizenship text,
  occupation text,
  category text,
  created_at timestamptz default now()
);

create index if not exists idx_residents_household_id on public.residents(household_id);
create index if not exists idx_residents_age on public.residents(age);
create index if not exists idx_residents_sex on public.residents(sex);

-- Seed medicines by running supabase-medicine-seed.sql

-- After creating an admin user in Authentication > Users, seed access like this:
-- insert into admin_users (user_id, email)
-- values ('PASTE_AUTH_USER_ID_HERE', 'admin@lafortuna.gov');
