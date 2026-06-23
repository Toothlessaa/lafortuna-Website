alter table public.document_requests enable row level security;
alter table public.announcements enable row level security;
alter table public.officials enable row level security;
alter table public.contact_messages enable row level security;
alter table public.admin_users enable row level security;
alter table public.document_fees enable row level security;

drop policy if exists "Anyone can submit document requests" on public.document_requests;
create policy "Anyone can submit document requests"
on public.document_requests
for insert
to anon, authenticated
with check (
  status = 'Pending'
  and length(full_name) between 2 and 120
  and length(address) between 2 and 250
  and length(contact_number) between 7 and 30
  and length(purpose) between 2 and 200
);

drop policy if exists "Admins can read document requests" on public.document_requests;
create policy "Admins can read document requests"
on public.document_requests
for select
to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

drop policy if exists "Admins can update document requests" on public.document_requests;
create policy "Admins can update document requests"
on public.document_requests
for update
to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()))
with check (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

drop policy if exists "Admins can delete document requests" on public.document_requests;
create policy "Admins can delete document requests"
on public.document_requests
for delete
to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

drop policy if exists "Anyone can read announcements" on public.announcements;
create policy "Anyone can read announcements"
on public.announcements
for select
to anon, authenticated
using (true);

drop policy if exists "Admins can insert announcements" on public.announcements;
create policy "Admins can insert announcements"
on public.announcements
for insert
to authenticated
with check (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

drop policy if exists "Admins can update announcements" on public.announcements;
create policy "Admins can update announcements"
on public.announcements
for update
to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()))
with check (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

drop policy if exists "Admins can delete announcements" on public.announcements;
create policy "Admins can delete announcements"
on public.announcements
for delete
to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

drop policy if exists "Anyone can read officials" on public.officials;
create policy "Anyone can read officials"
on public.officials
for select
to anon, authenticated
using (true);

drop policy if exists "Admins can insert officials" on public.officials;
create policy "Admins can insert officials"
on public.officials
for insert
to authenticated
with check (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

drop policy if exists "Admins can update officials" on public.officials;
create policy "Admins can update officials"
on public.officials
for update
to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()))
with check (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

drop policy if exists "Admins can delete officials" on public.officials;
create policy "Admins can delete officials"
on public.officials
for delete
to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

drop policy if exists "Anyone can submit contact messages" on public.contact_messages;
create policy "Anyone can submit contact messages"
on public.contact_messages
for insert
to anon, authenticated
with check (true);

drop policy if exists "Admins can read contact messages" on public.contact_messages;
create policy "Admins can read contact messages"
on public.contact_messages
for select
to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

drop policy if exists "Admins can delete contact messages" on public.contact_messages;
create policy "Admins can delete contact messages"
on public.contact_messages
for delete
to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

drop policy if exists "Admins can read their admin record" on public.admin_users;
create policy "Admins can read their admin record"
on public.admin_users
for select
to authenticated
using (user_id = auth.uid() or email = auth.email());

grant execute on function public.track_document_request(uuid, text) to anon, authenticated;

drop policy if exists "Anyone can read document fees" on public.document_fees;
create policy "Anyone can read document fees"
on public.document_fees
for select
to anon, authenticated
using (true);

drop policy if exists "Admins can insert document fees" on public.document_fees;
create policy "Admins can insert document fees"
on public.document_fees
for insert
to authenticated
with check (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

drop policy if exists "Admins can update document fees" on public.document_fees;
create policy "Admins can update document fees"
on public.document_fees
for update
to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()))
with check (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

drop policy if exists "Admins can delete document fees" on public.document_fees;
create policy "Admins can delete document fees"
on public.document_fees
for delete
to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

drop policy if exists "Anyone can read medicines" on public.medicines;
create policy "Anyone can read medicines"
on public.medicines
for select
to anon, authenticated
using (true);

drop policy if exists "Admins can insert medicines" on public.medicines;
create policy "Admins can insert medicines"
on public.medicines
for insert
to authenticated
with check (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

drop policy if exists "Admins can update medicines" on public.medicines;
create policy "Admins can update medicines"
on public.medicines
for update
to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()))
with check (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

drop policy if exists "Admins can delete medicines" on public.medicines;
create policy "Admins can delete medicines"
on public.medicines
for delete
to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

-- Achievements ----------------------------------------------------
drop policy if exists "Anyone can read achievements" on public.achievements;
create policy "Anyone can read achievements"
on public.achievements
for select
to anon, authenticated
using (true);

drop policy if exists "Admins can insert achievements" on public.achievements;
create policy "Admins can insert achievements"
on public.achievements
for insert
to authenticated
with check (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

drop policy if exists "Admins can update achievements" on public.achievements;
create policy "Admins can update achievements"
on public.achievements
for update
to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()))
with check (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

drop policy if exists "Admins can delete achievements" on public.achievements;
create policy "Admins can delete achievements"
on public.achievements
for delete
to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

-- Ordinances ------------------------------------------------------
drop policy if exists "Anyone can read ordinances" on public.ordinances;
create policy "Anyone can read ordinances"
on public.ordinances
for select
to anon, authenticated
using (true);

drop policy if exists "Admins can insert ordinances" on public.ordinances;
create policy "Admins can insert ordinances"
on public.ordinances
for insert
to authenticated
with check (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

drop policy if exists "Admins can update ordinances" on public.ordinances;
create policy "Admins can update ordinances"
on public.ordinances
for update
to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()))
with check (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

drop policy if exists "Admins can delete ordinances" on public.ordinances;
create policy "Admins can delete ordinances"
on public.ordinances
for delete
to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

-- Projects ----------------------------------------------------------
drop policy if exists "Anyone can read projects" on public.projects;
create policy "Anyone can read projects"
on public.projects
for select
to anon, authenticated
using (true);

drop policy if exists "Admins can insert projects" on public.projects;
create policy "Admins can insert projects"
on public.projects
for insert
to authenticated
with check (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

drop policy if exists "Admins can update projects" on public.projects;
create policy "Admins can update projects"
on public.projects
for update
to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()))
with check (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

drop policy if exists "Admins can delete projects" on public.projects;
create policy "Admins can delete projects"
on public.projects
for delete
to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

-- Agricultural posts ------------------------------------------------
drop policy if exists "Anyone can read agricultural posts" on public.agricultural_posts;
create policy "Anyone can read agricultural posts"
on public.agricultural_posts
for select
to anon, authenticated
using (true);

drop policy if exists "Admins can insert agricultural posts" on public.agricultural_posts;
create policy "Admins can insert agricultural posts"
on public.agricultural_posts
for insert
to authenticated
with check (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

drop policy if exists "Admins can update agricultural posts" on public.agricultural_posts;
create policy "Admins can update agricultural posts"
on public.agricultural_posts
for update
to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()))
with check (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

drop policy if exists "Admins can delete agricultural posts" on public.agricultural_posts;
create policy "Admins can delete agricultural posts"
on public.agricultural_posts
for delete
to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

-- Document types ----------------------------------------------------
drop policy if exists "Anyone can read document types" on public.document_types;
create policy "Anyone can read document types"
on public.document_types
for select
to anon, authenticated
using (true);

drop policy if exists "Admins can insert document types" on public.document_types;
create policy "Admins can insert document types"
on public.document_types
for insert
to authenticated
with check (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

drop policy if exists "Admins can update document types" on public.document_types;
create policy "Admins can update document types"
on public.document_types
for update
to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()))
with check (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

drop policy if exists "Admins can delete document types" on public.document_types;
create policy "Admins can delete document types"
on public.document_types
for delete
to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()));

-- Agriculture tables --------------------------------------------------
do $$ declare tbl text; tables text[] := array['farmers','farms','planting_seasons','pest_reports','planting_calendar','crop_information','disease_knowledge_base','distribution_programs','distribution_beneficiaries','success_stories','agricultural_documents','agricultural_alerts','agricultural_products','purok_members','purok_activities','purok_attendance','purok_clearances']; begin foreach tbl in array tables loop
  execute format('drop policy if exists "Anyone can read %s" on public.%I', tbl, tbl);
  execute format('create policy "Anyone can read %s" on public.%I for select to anon, authenticated using (true)', tbl, tbl);
  execute format('drop policy if exists "Admins can insert %s" on public.%I', tbl, tbl);
  execute format('create policy "Admins can insert %s" on public.%I for insert to authenticated with check (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()))', tbl, tbl);
  execute format('drop policy if exists "Admins can update %s" on public.%I', tbl, tbl);
  execute format('create policy "Admins can update %s" on public.%I for update to authenticated using (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email())) with check (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()))', tbl, tbl);
  execute format('drop policy if exists "Admins can delete %s" on public.%I', tbl, tbl);
  execute format('create policy "Admins can delete %s" on public.%I for delete to authenticated using (exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email()))', tbl, tbl);
end loop; end $$;

-- Enable Supabase Realtime for admin auto-refresh on all admin-managed tables.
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
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end $$;
