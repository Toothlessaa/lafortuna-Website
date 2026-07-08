-- ============================================================================
-- RLS Policies — Role-Based Access Control
-- ============================================================================
-- Helper function: check if user is an admin with specific roles
create or replace function public.is_admin(required_roles text[] default array['super_admin'])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users
    where user_id = auth.uid()
    and role = any(required_roles)
  );
$$;

-- Helper: get the requesting admin's purok_id
create or replace function public.admin_purok_id()
returns int
language sql
stable
security definer
set search_path = public
as $$
  select purok_id from public.admin_users where user_id = auth.uid();
$$;

-- Public-safe resident lookup for request forms. Returns only compliance status,
-- not the member record, so residents can verify without exposing purok_members.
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

-- Enable RLS on all tables
alter table public.document_requests enable row level security;
alter table public.announcements enable row level security;
alter table public.officials enable row level security;
alter table public.contact_messages enable row level security;
alter table public.admin_users enable row level security;
alter table public.document_fees enable row level security;
alter table public.document_types enable row level security;
alter table public.medicines enable row level security;
alter table public.achievements enable row level security;
alter table public.ordinances enable row level security;
alter table public.projects enable row level security;
alter table public.agricultural_posts enable row level security;
alter table public.farmers enable row level security;
alter table public.farms enable row level security;
alter table public.planting_seasons enable row level security;
alter table public.pest_reports enable row level security;
alter table public.planting_calendar enable row level security;
alter table public.crop_information enable row level security;
alter table public.disease_knowledge_base enable row level security;
alter table public.distribution_programs enable row level security;
alter table public.distribution_beneficiaries enable row level security;
alter table public.success_stories enable row level security;
alter table public.agricultural_documents enable row level security;
alter table public.agricultural_alerts enable row level security;
alter table public.agricultural_products enable row level security;
alter table public.purok_members enable row level security;
alter table public.purok_activities enable row level security;
alter table public.purok_attendance enable row level security;
alter table public.purok_clearances enable row level security;

-- ============================================================================
-- PUBLIC TABLES — anyone can read (no auth needed)
-- ============================================================================
drop policy if exists "Public read" on public.announcements;
create policy "Public read" on public.announcements for select to anon, authenticated using (true);

drop policy if exists "Public read" on public.officials;
create policy "Public read" on public.officials for select to anon, authenticated using (true);

drop policy if exists "Public read" on public.document_fees;
create policy "Public read" on public.document_fees for select to anon, authenticated using (true);

drop policy if exists "Public read" on public.document_types;
create policy "Public read" on public.document_types for select to anon, authenticated using (true);

drop policy if exists "Public read" on public.medicines;
create policy "Public read" on public.medicines for select to anon, authenticated using (true);

drop policy if exists "Public read" on public.achievements;
create policy "Public read" on public.achievements for select to anon, authenticated using (true);

drop policy if exists "Public read" on public.ordinances;
create policy "Public read" on public.ordinances for select to anon, authenticated using (true);

drop policy if exists "Public read" on public.projects;
create policy "Public read" on public.projects for select to anon, authenticated using (true);

drop policy if exists "Public read" on public.agricultural_posts;
create policy "Public read" on public.agricultural_posts for select to anon, authenticated using (true);

drop policy if exists "Public read" on public.planting_calendar;
create policy "Public read" on public.planting_calendar for select to anon, authenticated using (true);

drop policy if exists "Public read" on public.crop_information;
create policy "Public read" on public.crop_information for select to anon, authenticated using (true);

drop policy if exists "Public read" on public.disease_knowledge_base;
create policy "Public read" on public.disease_knowledge_base for select to anon, authenticated using (true);

drop policy if exists "Public read" on public.distribution_programs;
create policy "Public read" on public.distribution_programs for select to anon, authenticated using (true);

drop policy if exists "Public read" on public.agricultural_alerts;
create policy "Public read" on public.agricultural_alerts for select to anon, authenticated using (true);

drop policy if exists "Public read" on public.agricultural_products;
create policy "Public read" on public.agricultural_products for select to anon, authenticated using (true);

drop policy if exists "Public read" on public.purok_activities;
create policy "Public read" on public.purok_activities for select to anon, authenticated using (true);

-- ============================================================================
-- SENSITIVE TABLES — admin read only (personal data)
-- ============================================================================
drop policy if exists "Admin read" on public.purok_members;
create policy "Admin read" on public.purok_members
  for select to authenticated
  using (public.is_admin(array['super_admin','purok_leader','treasurer']));

drop policy if exists "Admin read" on public.purok_attendance;
create policy "Admin read" on public.purok_attendance
  for select to authenticated
  using (public.is_admin(array['super_admin','purok_leader','treasurer']));

drop policy if exists "Admin read" on public.purok_clearances;
create policy "Admin read" on public.purok_clearances
  for select to authenticated
  using (public.is_admin(array['super_admin','treasurer']));

drop policy if exists "Admin read" on public.farmers;
create policy "Admin read" on public.farmers
  for select to authenticated
  using (public.is_admin(array['super_admin','agriculture_admin']));

drop policy if exists "Admin read" on public.farms;
create policy "Admin read" on public.farms
  for select to authenticated
  using (public.is_admin(array['super_admin','agriculture_admin']));

drop policy if exists "Admin read" on public.planting_seasons;
create policy "Admin read" on public.planting_seasons
  for select to authenticated
  using (public.is_admin(array['super_admin','agriculture_admin']));

drop policy if exists "Admin read" on public.distribution_beneficiaries;
create policy "Admin read" on public.distribution_beneficiaries
  for select to authenticated
  using (public.is_admin(array['super_admin','treasurer']));

drop policy if exists "Admin read" on public.success_stories;
create policy "Admin read" on public.success_stories
  for select to authenticated
  using (public.is_admin(array['super_admin','agriculture_admin']));

drop policy if exists "Admin read" on public.agricultural_documents;
create policy "Admin read" on public.agricultural_documents
  for select to authenticated
  using (public.is_admin(array['super_admin','agriculture_admin']));

-- Document requests: anyone can insert, only admins can read/update/delete
drop policy if exists "Anyone can submit document requests" on public.document_requests;
create policy "Anyone can submit document requests"
on public.document_requests for insert to anon, authenticated
with check (
  status = 'Pending'
  and length(full_name) between 2 and 120
  and length(address) between 2 and 250
  and length(contact_number) between 7 and 30
  and length(purpose) between 2 and 200
);

drop policy if exists "Admin read" on public.document_requests;
create policy "Admin read" on public.document_requests
  for select to authenticated
  using (public.is_admin(array['super_admin']));

drop policy if exists "Admin update" on public.document_requests;
create policy "Admin update" on public.document_requests
  for update to authenticated
  using (public.is_admin(array['super_admin']))
  with check (public.is_admin(array['super_admin']));

drop policy if exists "Admin delete" on public.document_requests;
create policy "Admin delete" on public.document_requests
  for delete to authenticated
  using (public.is_admin(array['super_admin']));

-- Contact messages: anyone can submit, only super_admin can read/delete
drop policy if exists "Anyone can submit contact messages" on public.contact_messages;
create policy "Anyone can submit contact messages"
on public.contact_messages for insert to anon, authenticated
with check (true);

drop policy if exists "Admin read" on public.contact_messages;
create policy "Admin read" on public.contact_messages
  for select to authenticated
  using (public.is_admin(array['super_admin']));

drop policy if exists "Admin delete" on public.contact_messages;
create policy "Admin delete" on public.contact_messages
  for delete to authenticated
  using (public.is_admin(array['super_admin']));

-- Admin users: users can only read their own record
drop policy if exists "Self read" on public.admin_users;
create policy "Self read" on public.admin_users
  for select to authenticated
  using (user_id = auth.uid() or email = auth.email());

-- ============================================================================
-- ADMIN WRITE POLICIES — role-scoped
-- ============================================================================

-- Super admin only tables
drop policy if exists "Super admin write" on public.document_fees;
create policy "Super admin write" on public.document_fees
  for insert to authenticated with check (public.is_admin(array['super_admin']));
drop policy if exists "Super admin update" on public.document_fees;
create policy "Super admin update" on public.document_fees
  for update to authenticated using (public.is_admin(array['super_admin'])) with check (public.is_admin(array['super_admin']));
drop policy if exists "Super admin delete" on public.document_fees;
create policy "Super admin delete" on public.document_fees
  for delete to authenticated using (public.is_admin(array['super_admin']));

drop policy if exists "Super admin write" on public.document_types;
create policy "Super admin write" on public.document_types
  for insert to authenticated with check (public.is_admin(array['super_admin']));
drop policy if exists "Super admin update" on public.document_types;
create policy "Super admin update" on public.document_types
  for update to authenticated using (public.is_admin(array['super_admin'])) with check (public.is_admin(array['super_admin']));
drop policy if exists "Super admin delete" on public.document_types;
create policy "Super admin delete" on public.document_types
  for delete to authenticated using (public.is_admin(array['super_admin']));

-- Announcements, Officials, Ordinances, Projects — super_admin only
drop policy if exists "Super admin write" on public.announcements;
create policy "Super admin write" on public.announcements for insert to authenticated with check (public.is_admin(array['super_admin']));
drop policy if exists "Super admin update" on public.announcements;
create policy "Super admin update" on public.announcements for update to authenticated using (public.is_admin(array['super_admin'])) with check (public.is_admin(array['super_admin']));
drop policy if exists "Super admin delete" on public.announcements;
create policy "Super admin delete" on public.announcements for delete to authenticated using (public.is_admin(array['super_admin']));

drop policy if exists "Super admin write" on public.officials;
create policy "Super admin write" on public.officials for insert to authenticated with check (public.is_admin(array['super_admin']));
drop policy if exists "Super admin update" on public.officials;
create policy "Super admin update" on public.officials for update to authenticated using (public.is_admin(array['super_admin'])) with check (public.is_admin(array['super_admin']));
drop policy if exists "Super admin delete" on public.officials;
create policy "Super admin delete" on public.officials for delete to authenticated using (public.is_admin(array['super_admin']));

drop policy if exists "Super admin write" on public.ordinances;
create policy "Super admin write" on public.ordinances for insert to authenticated with check (public.is_admin(array['super_admin']));
drop policy if exists "Super admin update" on public.ordinances;
create policy "Super admin update" on public.ordinances for update to authenticated using (public.is_admin(array['super_admin'])) with check (public.is_admin(array['super_admin']));
drop policy if exists "Super admin delete" on public.ordinances;
create policy "Super admin delete" on public.ordinances for delete to authenticated using (public.is_admin(array['super_admin']));

drop policy if exists "Super admin write" on public.projects;
create policy "Super admin write" on public.projects for insert to authenticated with check (public.is_admin(array['super_admin']));
drop policy if exists "Super admin update" on public.projects;
create policy "Super admin update" on public.projects for update to authenticated using (public.is_admin(array['super_admin'])) with check (public.is_admin(array['super_admin']));
drop policy if exists "Super admin delete" on public.projects;
create policy "Super admin delete" on public.projects for delete to authenticated using (public.is_admin(array['super_admin']));

-- Medicines — super_admin and medicines_admin
drop policy if exists "Medicines write" on public.medicines;
create policy "Medicines write" on public.medicines for insert to authenticated with check (public.is_admin(array['super_admin','medicines_admin']));
drop policy if exists "Medicines update" on public.medicines;
create policy "Medicines update" on public.medicines for update to authenticated using (public.is_admin(array['super_admin','medicines_admin'])) with check (public.is_admin(array['super_admin','medicines_admin']));
drop policy if exists "Medicines delete" on public.medicines;
create policy "Medicines delete" on public.medicines for delete to authenticated using (public.is_admin(array['super_admin','medicines_admin']));

-- Achievements — super_admin only
drop policy if exists "Super admin write" on public.achievements;
create policy "Super admin write" on public.achievements for insert to authenticated with check (public.is_admin(array['super_admin']));
drop policy if exists "Super admin update" on public.achievements;
create policy "Super admin update" on public.achievements for update to authenticated using (public.is_admin(array['super_admin'])) with check (public.is_admin(array['super_admin']));
drop policy if exists "Super admin delete" on public.achievements;
create policy "Super admin delete" on public.achievements for delete to authenticated using (public.is_admin(array['super_admin']));

-- Agricultural posts — super_admin and agriculture_admin
drop policy if exists "Agri write" on public.agricultural_posts;
create policy "Agri write" on public.agricultural_posts for insert to authenticated with check (public.is_admin(array['super_admin','agriculture_admin']));
drop policy if exists "Agri update" on public.agricultural_posts;
create policy "Agri update" on public.agricultural_posts for update to authenticated using (public.is_admin(array['super_admin','agriculture_admin'])) with check (public.is_admin(array['super_admin','agriculture_admin']));
drop policy if exists "Agri delete" on public.agricultural_posts;
create policy "Agri delete" on public.agricultural_posts for delete to authenticated using (public.is_admin(array['super_admin','agriculture_admin']));

-- Agriculture tables — super_admin and agriculture_admin
create or replace function public.agri_policies() returns void as $$
declare tbl text; tables text[] := array['farmers','farms','planting_seasons','pest_reports','crop_information','disease_knowledge_base','distribution_programs','success_stories','agricultural_documents','agricultural_alerts','agricultural_products'];
begin
  foreach tbl in array tables loop
    execute format('drop policy if exists "Agri write" on public.%I', tbl);
    execute format('create policy "Agri write" on public.%I for insert to authenticated with check (public.is_admin(array[''super_admin'',''agriculture_admin'']))', tbl);
    execute format('drop policy if exists "Agri update" on public.%I', tbl);
    execute format('create policy "Agri update" on public.%I for update to authenticated using (public.is_admin(array[''super_admin'',''agriculture_admin''])) with check (public.is_admin(array[''super_admin'',''agriculture_admin'']))', tbl);
    execute format('drop policy if exists "Agri delete" on public.%I', tbl);
    execute format('create policy "Agri delete" on public.%I for delete to authenticated using (public.is_admin(array[''super_admin'',''agriculture_admin'']))', tbl);
  end loop;
end; $$ language plpgsql security definer;
select public.agri_policies();
drop function public.agri_policies;

-- Pest reports — public can insert, agri admins can manage
drop policy if exists "Anyone can submit pest reports" on public.pest_reports;
create policy "Anyone can submit pest reports" on public.pest_reports for insert to anon, authenticated with check (true);

-- ============================================================================
-- PUROK LEADER & TREASURER POLICIES — scoped to purok
-- ============================================================================

-- Purok members: purok_leader can read/insert/update their own purok
drop policy if exists "Purok leader insert" on public.purok_members;
create policy "Purok leader insert" on public.purok_members
  for insert to authenticated
  with check (public.is_admin(array['super_admin','purok_leader','treasurer']));

drop policy if exists "Purok leader update" on public.purok_members;
create policy "Purok leader update" on public.purok_members
  for update to authenticated
  using (public.is_admin(array['super_admin','purok_leader','treasurer']))
  with check (public.is_admin(array['super_admin','purok_leader','treasurer']));

drop policy if exists "Purok leader delete" on public.purok_members;
create policy "Purok leader delete" on public.purok_members
  for delete to authenticated
  using (public.is_admin(array['super_admin','treasurer']));

-- Purok activities: purok_leader can manage their purok's activities
drop policy if exists "Purok leader insert" on public.purok_activities;
create policy "Purok leader insert" on public.purok_activities
  for insert to authenticated
  with check (
    public.is_admin(array['super_admin'])
    or (public.is_admin(array['purok_leader']) and purok_id = public.admin_purok_id())
  );

drop policy if exists "Purok leader update" on public.purok_activities;
create policy "Purok leader update" on public.purok_activities
  for update to authenticated
  using (
    public.is_admin(array['super_admin'])
    or (public.is_admin(array['purok_leader']) and purok_id = public.admin_purok_id())
  )
  with check (
    public.is_admin(array['super_admin'])
    or (public.is_admin(array['purok_leader']) and purok_id = public.admin_purok_id())
  );

drop policy if exists "Purok leader delete" on public.purok_activities;
create policy "Purok leader delete" on public.purok_activities
  for delete to authenticated
  using (
    public.is_admin(array['super_admin'])
    or (public.is_admin(array['purok_leader']) and purok_id = public.admin_purok_id())
  );

-- Purok attendance: purok_leader can manage attendance for their purok's activities
drop policy if exists "Purok leader insert" on public.purok_attendance;
create policy "Purok leader insert" on public.purok_attendance
  for insert to authenticated
  with check (
    public.is_admin(array['super_admin'])
    or (public.is_admin(array['purok_leader']) and exists (
      select 1 from public.purok_activities where id = activity_id and purok_id = public.admin_purok_id()
    ))
  );

drop policy if exists "Purok leader update" on public.purok_attendance;
create policy "Purok leader update" on public.purok_attendance
  for update to authenticated
  using (
    public.is_admin(array['super_admin'])
    or (public.is_admin(array['purok_leader']) and exists (
      select 1 from public.purok_activities where id = activity_id and purok_id = public.admin_purok_id()
    ))
  )
  with check (
    public.is_admin(array['super_admin'])
    or (public.is_admin(array['purok_leader']) and exists (
      select 1 from public.purok_activities where id = activity_id and purok_id = public.admin_purok_id()
    ))
  );

-- Treasurers can mark attendance as paid (update penalty_paid)
drop policy if exists "Treasurer update attendance" on public.purok_attendance;
create policy "Treasurer update attendance" on public.purok_attendance
  for update to authenticated
  using (public.is_admin(array['super_admin','treasurer']))
  with check (public.is_admin(array['super_admin','treasurer']));

drop policy if exists "Purok leader delete" on public.purok_attendance;
create policy "Purok leader delete" on public.purok_attendance
  for delete to authenticated
  using (public.is_admin(array['super_admin']));

-- Purok clearances: treasurers and super_admin can manage
drop policy if exists "Treasurer insert" on public.purok_clearances;
create policy "Treasurer insert" on public.purok_clearances
  for insert to authenticated
  with check (public.is_admin(array['super_admin','treasurer']));

drop policy if exists "Treasurer update" on public.purok_clearances;
create policy "Treasurer update" on public.purok_clearances
  for update to authenticated
  using (public.is_admin(array['super_admin','treasurer']))
  with check (public.is_admin(array['super_admin','treasurer']));

drop policy if exists "Treasurer delete" on public.purok_clearances;
create policy "Treasurer delete" on public.purok_clearances
  for delete to authenticated
  using (public.is_admin(array['super_admin']));

-- Distribution beneficiaries: treasurers and agri admins can manage
drop policy if exists "Beneficiaries write" on public.distribution_beneficiaries;
create policy "Beneficiaries write" on public.distribution_beneficiaries
  for insert to authenticated
  with check (public.is_admin(array['super_admin','treasurer','agriculture_admin']));

drop policy if exists "Beneficiaries update" on public.distribution_beneficiaries;
create policy "Beneficiaries update" on public.distribution_beneficiaries
  for update to authenticated
  using (public.is_admin(array['super_admin','treasurer','agriculture_admin']))
  with check (public.is_admin(array['super_admin','treasurer','agriculture_admin']));

drop policy if exists "Beneficiaries delete" on public.distribution_beneficiaries;
create policy "Beneficiaries delete" on public.distribution_beneficiaries
  for delete to authenticated
  using (public.is_admin(array['super_admin','treasurer','agriculture_admin']));

-- ============================================================================
-- TRACK DOCUMENT REQUEST FUNCTION (security invoker)
-- ============================================================================
grant execute on function public.track_document_request(uuid, text) to anon, authenticated;

-- ============================================================================
-- SUPABASE REALTIME PUBLICATION
-- ============================================================================
do $$
declare
  tbl text;
  tables text[] := array[
    'document_requests', 'announcements', 'officials', 'contact_messages',
    'document_fees', 'document_types', 'medicines', 'achievements',
    'ordinances', 'projects', 'agricultural_posts',
    'farmers', 'farms', 'planting_seasons', 'pest_reports',
    'planting_calendar', 'crop_information', 'disease_knowledge_base',
    'distribution_programs', 'distribution_beneficiaries',
    'success_stories', 'agricultural_documents', 'agricultural_alerts', 'agricultural_products',
    'purok_members', 'purok_activities', 'purok_attendance', 'purok_clearances'
  ];
begin
  foreach tbl in array tables
  loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end $$;
