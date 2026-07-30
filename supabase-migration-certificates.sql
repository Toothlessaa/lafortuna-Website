-- ============================================================================
-- Certificate Generation & Template Management Module
-- Run in Supabase SQL Editor
-- ============================================================================

-- 1. Certificate Types -------------------------------------------------------
create table if not exists public.certificate_types (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  icon text default 'file-text',
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.certificate_types enable row level security;

insert into public.certificate_types (code, name, description, sort_order) values
  ('BARANGAY_CLEARANCE', 'Barangay Clearance', 'Official clearance certificate for residents', 1),
  ('INDIGENCY', 'Certificate of Indigency', 'Certification of indigency status', 2),
  ('BUSINESS_CLEARANCE', 'Business Clearance', 'Clearance for business operations', 3)
on conflict (code) do nothing;

-- 2. Certificate Templates ---------------------------------------------------
create table if not exists public.certificate_templates (
  id uuid primary key default gen_random_uuid(),
  certificate_type_id uuid references public.certificate_types(id) on delete restrict,
  name text not null,
  template_code text not null,
  storage_path text not null,
  version int not null default 1,
  fields_config jsonb not null default '[]'::jsonb,
  placeholders text[] not null default '{}',
  is_active boolean not null default true,
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.certificate_templates enable row level security;

-- 3. Template Versions -------------------------------------------------------
create table if not exists public.certificate_template_versions (
  id uuid primary key default gen_random_uuid(),
  template_id uuid references public.certificate_templates(id) on delete cascade,
  version int not null,
  storage_path text not null,
  placeholders text[] not null default '{}',
  uploaded_by uuid references auth.users(id),
  notes text,
  created_at timestamptz not null default now()
);

alter table public.certificate_template_versions enable row level security;

-- 4. Certificate Signatories -------------------------------------------------
create table if not exists public.certificate_signatories (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  honorific text,
  position text not null,
  signature_image_url text,
  term_start date,
  term_end date,
  is_active boolean not null default true,
  allowed_certificate_types uuid[] not null default '{}',
  can_sign_as_pb boolean not null default false,
  can_sign_as_kagawad boolean not null default false,
  can_sign_as_od boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.certificate_signatories enable row level security;

-- 5. Generated Certificates --------------------------------------------------
create table if not exists public.generated_certificates (
  id uuid primary key default gen_random_uuid(),
  certificate_number text not null unique,
  certificate_type_id uuid references public.certificate_types(id) on delete restrict,
  template_id uuid references public.certificate_templates(id) on delete restrict,
  template_version int not null,
  requestor_name text not null,
  requestor_data jsonb,
  purpose text,
  issue_date date not null,
  valid_until date,
  signatory_id uuid references public.certificate_signatories(id) on delete restrict,
  signatory_name text not null,
  signatory_position text not null,
  prepared_by_user_id uuid references auth.users(id),
  docx_storage_path text,
  pdf_storage_path text,
  verification_token text unique,
  status text not null default 'issued'
    check (status in ('draft', 'issued', 'revoked', 'cancelled', 'replaced', 'expired')),
  document_fee numeric(10,2),
  or_number text,
  revoked_at timestamptz,
  revoked_by uuid references auth.users(id),
  revocation_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.generated_certificates enable row level security;

-- 6. Certificate Audit Logs --------------------------------------------------
create table if not exists public.certificate_audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  old_values jsonb,
  new_values jsonb,
  ip_address text,
  created_at timestamptz not null default now()
);

alter table public.certificate_audit_logs enable row level security;

-- ============================================================================
-- Certificate Numbering Sequence (annual reset)
-- ============================================================================
create table if not exists public.certificate_sequences (
  id uuid primary key default gen_random_uuid(),
  certificate_type_code text not null,
  year int not null,
  last_sequence int not null default 0,
  unique(certificate_type_code, year)
);

alter table public.certificate_sequences enable row level security;

create or replace function public.next_certificate_number(
  p_type_code text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_year int;
  v_seq int;
  v_number text;
  v_prefix text;
begin
  v_year := extract(year from now())::int;

  if p_type_code = 'BUSINESS_CLEARANCE' then
    v_prefix := 'LAF-BUS-';
  elsif p_type_code = 'INDIGENCY' then
    v_prefix := 'LAF-IND-';
  elsif p_type_code = 'BARANGAY_CLEARANCE' then
    v_prefix := 'LAF-BRG-';
  else
    v_prefix := 'LAF-CRT-';
  end if;

  insert into public.certificate_sequences (certificate_type_code, year, last_sequence)
  values (p_type_code, v_year, 1)
  on conflict (certificate_type_code, year) do update
  set last_sequence = certificate_sequences.last_sequence + 1
  returning last_sequence into v_seq;

  v_number := v_prefix || v_year::text || '-' || lpad(v_seq::text, 6, '0');
  return v_number;
end;
$$;

grant execute on function public.next_certificate_number(text) to authenticated;

-- ============================================================================
-- RLS Policies
-- ============================================================================

-- Helper: check if current user is super_admin
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users
    where user_id = auth.uid()
    and role = 'super_admin'
  );
$$;

-- certificate_types: read for all authenticated, write for super_admin only
drop policy if exists "Admins can read certificate types" on public.certificate_types;
create policy "Admins can read certificate types"
  on public.certificate_types for select
  to authenticated
  using (exists (select 1 from public.admin_users where user_id = auth.uid()));

drop policy if exists "Super admin can manage certificate types" on public.certificate_types;
create policy "Super admin can manage certificate types"
  on public.certificate_types for all
  to authenticated
  using (public.is_super_admin());

-- certificate_templates: read for all admins, write for super_admin only
drop policy if exists "Admins can read certificate templates" on public.certificate_templates;
create policy "Admins can read certificate templates"
  on public.certificate_templates for select
  to authenticated
  using (exists (select 1 from public.admin_users where user_id = auth.uid()));

drop policy if exists "Super admin can manage certificate templates" on public.certificate_templates;
create policy "Super admin can manage certificate templates"
  on public.certificate_templates for all
  to authenticated
  using (public.is_super_admin());

-- certificate_template_versions: read for all admins, write for super_admin
drop policy if exists "Admins can read template versions" on public.certificate_template_versions;
create policy "Admins can read template versions"
  on public.certificate_template_versions for select
  to authenticated
  using (exists (select 1 from public.admin_users where user_id = auth.uid()));

drop policy if exists "Super admin can manage template versions" on public.certificate_template_versions;
create policy "Super admin can manage template versions"
  on public.certificate_template_versions for all
  to authenticated
  using (public.is_super_admin());

-- certificate_signatories: read for all admins, write for super_admin
drop policy if exists "Admins can read signatories" on public.certificate_signatories;
create policy "Admins can read signatories"
  on public.certificate_signatories for select
  to authenticated
  using (exists (select 1 from public.admin_users where user_id = auth.uid()));

drop policy if exists "Super admin can manage signatories" on public.certificate_signatories;
create policy "Super admin can manage signatories"
  on public.certificate_signatories for all
  to authenticated
  using (public.is_super_admin());

-- generated_certificates: read for all admins, insert/update for all admins, delete only for super_admin
drop policy if exists "Admins can read certificates" on public.generated_certificates;
create policy "Admins can read certificates"
  on public.generated_certificates for select
  to authenticated
  using (exists (select 1 from public.admin_users where user_id = auth.uid()));

drop policy if exists "Admins can insert certificates" on public.generated_certificates;
create policy "Admins can insert certificates"
  on public.generated_certificates for insert
  to authenticated
  with check (exists (select 1 from public.admin_users where user_id = auth.uid()));

drop policy if exists "Admins can update certificates" on public.generated_certificates;
create policy "Admins can update certificates"
  on public.generated_certificates for update
  to authenticated
  using (exists (select 1 from public.admin_users where user_id = auth.uid()));

-- certificate_audit_logs: read for all admins, insert for all admins
drop policy if exists "Admins can read audit logs" on public.certificate_audit_logs;
create policy "Admins can read audit logs"
  on public.certificate_audit_logs for select
  to authenticated
  using (exists (select 1 from public.admin_users where user_id = auth.uid()));

drop policy if exists "Admins can insert audit logs" on public.certificate_audit_logs;
create policy "Admins can insert audit logs"
  on public.certificate_audit_logs for insert
  to authenticated
  with check (exists (select 1 from public.admin_users where user_id = auth.uid()));

-- certificate_sequences: internal only, managed via function
drop policy if exists "Admins can read sequences" on public.certificate_sequences;
create policy "Admins can read sequences"
  on public.certificate_sequences for select
  to authenticated
  using (exists (select 1 from public.admin_users where user_id = auth.uid()));

-- ============================================================================
-- Storage Buckets for Certificate Module
-- ============================================================================

-- Certificate Templates bucket
insert into storage.buckets (id, name, public)
values ('certificate-templates', 'certificate-templates', false)
on conflict (id) do update set
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = null;

drop policy if exists "Admins can upload certificate templates" on storage.objects;
create policy "Admins can upload certificate templates"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'certificate-templates'
    and exists (select 1 from public.admin_users where user_id = auth.uid())
  );

drop policy if exists "Admins can read certificate templates" on storage.objects;
create policy "Admins can read certificate templates"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'certificate-templates'
    and exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email())
  );

-- Generated Certificates bucket
insert into storage.buckets (id, name, public)
values ('certificates-generated', 'certificates-generated', false)
on conflict (id) do update set
  public = false,
  file_size_limit = 20971520,
  allowed_mime_types = array[
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/pdf'
  ];

drop policy if exists "Admins can upload generated certificates" on storage.objects;
create policy "Admins can upload generated certificates"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'certificates-generated'
    and exists (select 1 from public.admin_users where user_id = auth.uid())
  );

drop policy if exists "Admins can read generated certificates" on storage.objects;
create policy "Admins can read generated certificates"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'certificates-generated'
    and exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email())
  );

-- Certificate Signatures bucket
insert into storage.buckets (id, name, public)
values ('certificate-signatures', 'certificate-signatures', false)
on conflict (id) do update set
  public = false,
  file_size_limit = 2097152,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Admins can upload signatures" on storage.objects;
create policy "Admins can upload signatures"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'certificate-signatures'
    and exists (select 1 from public.admin_users where user_id = auth.uid())
  );

drop policy if exists "Admins can read signatures" on storage.objects;
create policy "Admins can read signatures"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'certificate-signatures'
    and exists (select 1 from public.admin_users where user_id = auth.uid() or email = auth.email())
  );
