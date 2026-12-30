create table public.document_types (
  id uuid primary key default gen_random_uuid(), name text not null unique check(length(trim(name)) between 1 and 140),
  is_paid boolean not null default false, default_fee numeric(12,2) not null default 0,
  sort_order integer not null default 0, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check(default_fee>=0 and default_fee<'Infinity'::numeric and is_paid=(default_fee>0))
);
call lf_private.protect('document_types','super_admin',true);
insert into public.document_types(name,is_paid,default_fee,sort_order) values
 ('Barangay Clearance',true,100,1),('Certificate of Residency',true,50,2),('Certificate of Indigency',false,0,3),
 ('Business Clearance',true,150,4),('Blotter Report',false,0,5),('Mt. Kitanglad Entrance Fee',true,50,6);
create view public.document_fees with (security_invoker=true) as
 select name document_type,default_fee fee_amount,true is_active,updated_at from public.document_types;
grant select on public.document_fees to anon,authenticated;

create table public.document_requests (
  id uuid primary key default gen_random_uuid(),
  request_source text not null check(request_source in ('online','walk_in')),
  full_name text not null check(length(trim(full_name)) between 2 and 150),
  address text not null check(length(trim(address)) between 2 and 250), purok varchar(100),
  contact_number text not null check(contact_number ~ '^[+0-9 ()-]{7,25}$'),
  purpose text not null check(length(trim(purpose)) between 2 and 500),
  type_id uuid not null references public.document_types, document_type text not null,
  fee_amount numeric(12,2) not null check(fee_amount>=0),
  status text not null default 'Pending' check(status in ('Pending','Processing','Ready for Pickup','Released','Rejected')),
  created_at timestamptz not null default now()
);
create index request_queue on public.document_requests(status,created_at desc,id);
create index request_type on public.document_requests(type_id);
create table public.request_events (
  id bigint generated always as identity primary key, request_id uuid not null references public.document_requests,
  status text not null, actor uuid default auth.uid(), created_at timestamptz not null default now()
);
create index event_history on public.request_events(request_id,id);
alter table public.document_requests enable row level security;
alter table public.request_events enable row level security;
grant select on public.document_requests, public.request_events to authenticated;
create policy secretary on public.document_requests for select to authenticated using ((select lf_private.staff('secretary')));
create policy secretary on public.request_events for select to authenticated using ((select lf_private.staff('secretary')));
create function lf_private.record_event() returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into public.request_events(request_id,status) values(new.id,new.status);
  return null;
end $$;
create trigger transitions after insert or update of status on public.document_requests for each row execute function lf_private.record_event();

create table lf_private.tracking (
  request_id uuid primary key references public.document_requests, secret_hash bytea unique not null,
  expires_at timestamptz not null default now()+interval '90 days'
);
create table lf_private.limits (key bytea primary key, hits integer not null, expires_at timestamptz not null);
create index limit_expiry on lf_private.limits(expires_at);
create function public.submit_request(p_type uuid,p_name text,p_address text,p_purok text,p_contact text,p_purpose text,p_secret uuid,p_walk_in boolean default false)
returns uuid language plpgsql security definer set search_path='' as $$
declare
  ref uuid; quote public.document_types; hits integer;
  digest bytea := sha256(convert_to(p_secret::text,'UTF8'));
begin
  if p_walk_in and not lf_private.staff('secretary') then raise exception 'Secretary required'; end if;
  if p_secret is null then raise exception 'Missing tracking code'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_secret::text,0));
  select request_id into ref from lf_private.tracking where secret_hash=digest;
  if found then return ref; end if;
  select * into strict quote from public.document_types where id=p_type for share;
  if not p_walk_in then
    delete from lf_private.limits where expires_at<=now();
    insert into lf_private.limits as l values(sha256(convert_to(regexp_replace(p_contact,'[^0-9]','','g'),'UTF8')),1,now()+interval '15 minutes')
      on conflict(key) do update set hits=l.hits+1 returning l.hits into hits;
    if hits>5 then raise exception 'Please retry after 15 minutes'; end if;
  end if;
  insert into public.document_requests(request_source,full_name,address,purok,contact_number,purpose,type_id,document_type,fee_amount)
    values(case when p_walk_in then 'walk_in' else 'online' end,trim(p_name),trim(p_address),trim(p_purok),trim(p_contact),trim(p_purpose),quote.id,quote.name,quote.default_fee)
    returning id into ref;
  insert into lf_private.tracking(request_id,secret_hash) values(ref,digest);
  return ref;
end $$;
create function public.track_request(p_reference uuid,p_secret uuid) returns text
language sql stable security definer set search_path='' as $$
  select r.status from public.document_requests r join lf_private.tracking t on t.request_id=r.id
  where r.id=p_reference and t.secret_hash=sha256(convert_to(p_secret::text,'UTF8')) and t.expires_at>now()
$$;
grant execute on function public.submit_request, public.track_request to anon,authenticated;
