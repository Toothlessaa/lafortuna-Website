create table public.certificate_types (
  id uuid primary key references public.document_types, code text unique not null, name text not null,
  description text, icon text, is_active boolean default true, sort_order int default 0,
  created_at timestamptz default now(), updated_at timestamptz default now()
);
insert into public.certificate_types(id,name,code,sort_order)
 select id,name,case sort_order when 1 then 'BARANGAY_CLEARANCE' when 3 then 'INDIGENCY' else 'BUSINESS_CLEARANCE' end,sort_order
 from public.document_types where sort_order in (1,3,4);
create table public.certificate_templates (
  id uuid primary key default gen_random_uuid(),certificate_type_id uuid references public.certificate_types,
  name text not null,template_code text not null,storage_path text not null,version int default 1,
  fields_config jsonb default '[]',placeholders text[] default '{}',is_active boolean default true,
  created_by uuid,updated_by uuid,created_at timestamptz default now(),updated_at timestamptz default now()
);
create table public.certificate_template_versions (
  id uuid primary key default gen_random_uuid(),template_id uuid not null references public.certificate_templates,
  version int not null,storage_path text not null,placeholders text[] default '{}',uploaded_by uuid,notes text,
  created_at timestamptz default now(),unique(template_id,version)
);
create table public.certificate_signatories (
  id uuid primary key default gen_random_uuid(),full_name text not null,honorific text,position text not null,
  signature_image_url text,term_start date,term_end date,is_active boolean default true,
  allowed_certificate_types uuid[] default '{}',can_sign_as_pb boolean default false,
  can_sign_as_kagawad boolean default false,can_sign_as_od boolean default false,
  created_at timestamptz default now(),updated_at timestamptz default now()
);
call lf_private.protect('certificate_types','super_admin');
call lf_private.protect('certificate_templates','super_admin');
call lf_private.protect('certificate_template_versions','super_admin');
call lf_private.protect('certificate_signatories','super_admin');
create policy read_types on public.certificate_types for select to authenticated using (lf_private.staff('secretary'));
create policy read_templates on public.certificate_templates for select to authenticated using (lf_private.staff('secretary'));
create policy read_signatories on public.certificate_signatories for select to authenticated using (lf_private.staff('secretary'));
create table public.generated_certificates (
  id uuid primary key default gen_random_uuid(), request_id uuid not null unique references public.document_requests,
  certificate_number text not null unique,certificate_type_id uuid not null references public.certificate_types,
  template_id uuid references public.certificate_templates,template_version int not null,requestor_name text not null,
  requestor_data jsonb,purpose text,issue_date date not null,valid_until date,signatory_id uuid not null references public.certificate_signatories,
  signatory_name text not null,signatory_position text not null,prepared_by_user_id uuid not null references auth.users,
  docx_storage_path text,pdf_storage_path text,verification_token text unique,status text not null default 'issued' check(status in ('issued','revoked')),
  document_fee numeric(12,2),or_number text,revoked_at timestamptz,revoked_by uuid,revocation_reason text,
  created_at timestamptz not null default now(),updated_at timestamptz default now()
);
call lf_private.protect('generated_certificates','secretary');
revoke update,delete on public.generated_certificates from authenticated;
grant update(status,revocation_reason,revoked_at,revoked_by,updated_at) on public.generated_certificates to authenticated;
create table lf_private.serials(request_id uuid primary key references public.document_requests,serial text not null unique);
create sequence lf_private.serial_no;

create function lf_private.check_issuance(ref uuid,kind uuid) returns public.document_requests
language plpgsql as $$
declare r public.document_requests;
begin
  if not lf_private.staff('secretary') then raise exception 'Secretary required'; end if;
  select * into strict r from public.document_requests where id=ref for update;
  if r.status<>'Processing' or r.type_id is distinct from kind or not exists(select from public.certificate_types where id=kind and is_active)
     or (r.fee_amount>0 and not exists(select from public.cash_payments where request_id=ref and voided_at is null)) then
    raise exception 'Select a processing request of this type and collect any fee first';
  end if;
  return r;
end $$;

-- Reserve before rendering the PDF. A retry reuses the serial; only the final insert marks it issued.
create function public.reserve_certificate(p_request uuid,p_type uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r public.document_requests; number text;
begin
  r:=lf_private.check_issuance(p_request,p_type);
  insert into lf_private.serials values(p_request,'LAF-'||to_char(now() at time zone 'Asia/Manila','YYYY')||'-V2-'||nextval('lf_private.serial_no'))
    on conflict(request_id) do nothing;
  select serial into number from lf_private.serials where request_id=p_request;
  return jsonb_build_object('number',number,'fee',r.fee_amount,'receipt',(select receipt_no from public.cash_payments where request_id=p_request and voided_at is null));
end $$;
create function lf_private.issue() returns trigger language plpgsql security definer set search_path='' as $$
declare r public.document_requests;
begin
  if tg_op='UPDATE' then
    if old.status<>'issued' or new.status<>'revoked' then raise exception 'Invalid revocation'; end if;
    new.revoked_by:=auth.uid(); new.revoked_at:=now(); return new;
  end if;
  r:=lf_private.check_issuance(new.request_id,new.certificate_type_id);
  if not exists(select from lf_private.serials where request_id=r.id and serial=new.certificate_number)
    or not exists(select from public.certificate_signatories where id=new.signatory_id and is_active
      and (cardinality(allowed_certificate_types)=0 or new.certificate_type_id=any(allowed_certificate_types)))
    then raise exception 'Invalid serial or signatory'; end if;
  new.document_fee:=r.fee_amount;
  select receipt_no into new.or_number from public.cash_payments where request_id=r.id and voided_at is null;
  new.status:='issued'; new.prepared_by_user_id:=auth.uid(); new.created_at:=now();
  return new;
end $$;
create trigger issue before insert or update on public.generated_certificates for each row execute function lf_private.issue();

create function public.void_cash(p_request uuid,p_receipt text,p_reason text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not lf_private.staff('treasurer') then raise exception 'Treasurer required'; end if;
  perform from public.document_requests where id=p_request and status='Processing' for update;
  if not found or exists(select from public.generated_certificates where request_id=p_request) then raise exception 'Already issued or closed'; end if;
  update public.cash_payments set voided_at=now(),voided_by=auth.uid(),void_reason=p_reason
    where request_id=p_request and receipt_no=p_receipt and voided_at is null;
  if not found then raise exception 'No active receipt'; end if;
end $$;

create function public.transition_request(p_request uuid,p_status text) returns void
language plpgsql security definer set search_path='' as $$
declare r public.document_requests; paid boolean; issued boolean;
begin
  if not lf_private.staff('secretary') then raise exception 'Secretary required'; end if;
  select * into strict r from public.document_requests where id=p_request for update;
  paid:=exists(select from public.cash_payments where request_id=r.id and voided_at is null);
  issued:=exists(select from public.generated_certificates where request_id=r.id and status='issued');
  if p_status is null or not (
    (r.status='Pending' and p_status='Processing') or
    (r.status in ('Pending','Processing') and p_status='Rejected' and not paid and not issued) or
    (((r.status='Processing' and p_status='Ready for Pickup') or (r.status='Ready for Pickup' and p_status='Released'))
      and (r.fee_amount=0 or paid) and (issued or not exists(select from public.certificate_types where id=r.type_id)))
  ) then raise exception 'Invalid transition, missing cash receipt or missing issued certificate'; end if;
  update public.document_requests set status=p_status where id=r.id;
end $$;
grant execute on function public.reserve_certificate,public.void_cash,public.transition_request to authenticated;
