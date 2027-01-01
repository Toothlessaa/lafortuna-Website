-- Online payment proof submission, manual review and payment role expansion.
alter table public.document_requests
  add column payment_method text check (payment_method is null or payment_method in ('cash','gcash','landbank')),
  add column payment_proof_path text,
  add column payment_proof_status text not null default 'not_required'
    check (payment_proof_status in ('not_required','pending','verified','rejected')),
  add column payment_reviewed_by uuid references auth.users,
  add column payment_reviewed_at timestamptz,
  add column payment_review_reason text;

update public.document_requests
  set payment_method = case when fee_amount > 0 then 'cash' else null end;

alter table public.document_requests
  add constraint paid_request_has_method check (
    (fee_amount = 0 and payment_method is null) or (fee_amount > 0 and payment_method is not null)
  ),
  add constraint payment_proof_shape check (
    (payment_proof_status = 'not_required' and payment_proof_path is null
      and payment_reviewed_by is null and payment_reviewed_at is null and payment_review_reason is null)
    or (payment_proof_status = 'pending' and payment_proof_path is not null
      and payment_reviewed_by is null and payment_reviewed_at is null and payment_review_reason is null)
    or (payment_proof_status = 'verified' and payment_proof_path is not null
      and payment_reviewed_by is not null and payment_reviewed_at is not null and payment_review_reason is null)
    or (payment_proof_status = 'rejected' and payment_proof_path is not null
      and payment_reviewed_by is not null and payment_reviewed_at is not null and payment_review_reason is not null)
  );

alter table public.cash_payments
  add column method text not null default 'cash' check (method in ('cash','gcash','landbank'));
alter table public.cash_payments alter column receipt_no drop not null;
alter table public.cash_payments
  add constraint cash_payment_method_shape check (
    (method = 'cash' and receipt_no is not null) or (method <> 'cash' and receipt_no is null)
  );
create policy secretary_cash on public.cash_payments for select to authenticated
  using ((select lf_private.staff('secretary')));

create table public.payment_settings (
  id int primary key default 1 check (id = 1),
  gcash_name text not null default '',
  gcash_number text not null default '',
  landbank_name text not null default '',
  landbank_account text not null default '',
  notes text not null default '',
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users
);
alter table public.payment_settings enable row level security;
grant select,insert,update,delete on public.payment_settings to authenticated;
create policy manage on public.payment_settings to authenticated using ((select lf_private.staff('super_admin')));
create trigger log_change after insert or update or delete on public.payment_settings for each row execute function lf_private.audit();
grant select on public.payment_settings to anon;
create policy published on public.payment_settings for select to anon,authenticated using (true);
insert into public.payment_settings(id) values(1);

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
  values('payment-proofs','payment-proofs',false,10485760,array['image/jpeg','image/png','image/webp']);

create policy payment_proofs_upload on storage.objects for insert to anon, authenticated with check (
  bucket_id = 'payment-proofs'
  and name ~* '^pending/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpe?g|png|webp)$'
  and coalesce(case when (metadata->>'size') ~ '^[0-9]+$' then (metadata->>'size')::bigint end, 0) between 1 and 10485760
  and lower(coalesce(metadata->>'mimetype','')) in ('image/jpeg','image/png','image/webp')
);
create policy payment_proofs_read on storage.objects for select to authenticated
  using (bucket_id = 'payment-proofs' and (lf_private.staff('secretary') or lf_private.staff('treasurer')));

drop function public.submit_request(uuid,text,text,text,text,text,uuid,boolean);
create function public.submit_request(
  p_type uuid, p_name text, p_address text, p_purok text, p_contact text, p_purpose text,
  p_secret uuid, p_walk_in boolean default false, p_method text default null, p_proof_path text default null
) returns uuid language plpgsql security definer set search_path='' as $$
declare
  ref uuid; quote public.document_types; hits integer;
  method text := null; proof text := null; proof_status text := 'not_required';
  digest bytea := sha256(convert_to(p_secret::text,'UTF8'));
begin
  if p_walk_in and not lf_private.staff('secretary') then raise exception 'Secretary required'; end if;
  if p_secret is null then raise exception 'Missing tracking code'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_secret::text,0));
  select request_id into ref from lf_private.tracking where secret_hash=digest;
  if found then return ref; end if;
  select * into strict quote from public.document_types where id=p_type for share;
  if quote.default_fee > 0 then
    if p_walk_in then
      if p_proof_path is not null or p_method is not null then
        raise exception 'Payment proof is not required for walk-in requests';
      end if;
      method := 'cash';
    else
      if p_method is null or p_method not in ('gcash','landbank') then
        raise exception 'Choose GCash or LANDBANK for online payment';
      end if;
      if p_proof_path is null then raise exception 'Upload a payment screenshot'; end if;
      if p_proof_path !~* '^pending/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpe?g|png|webp)$' then
        raise exception 'Invalid payment screenshot path';
      end if;
      if not exists(select 1 from storage.objects where bucket_id='payment-proofs' and name=p_proof_path) then
        raise exception 'Payment screenshot upload not found';
      end if;
      method := p_method; proof := p_proof_path; proof_status := 'pending';
    end if;
  end if;
  if not p_walk_in then
    delete from lf_private.limits where expires_at<=now();
    insert into lf_private.limits as l values(sha256(convert_to(regexp_replace(p_contact,'[^0-9]','','g'),'UTF8')),1,now()+interval '15 minutes')
      on conflict(key) do update set hits=l.hits+1 returning l.hits into hits;
    if hits>5 then raise exception 'Please retry after 15 minutes'; end if;
  end if;
  insert into public.document_requests(request_source,full_name,address,purok,contact_number,purpose,type_id,document_type,fee_amount,
      payment_method,payment_proof_path,payment_proof_status)
    values(case when p_walk_in then 'walk_in' else 'online' end,trim(p_name),trim(p_address),trim(p_purok),trim(p_contact),trim(p_purpose),
      quote.id,quote.name,quote.default_fee,method,proof,proof_status)
    returning id into ref;
  insert into lf_private.tracking(request_id,secret_hash) values(ref,digest);
  return ref;
end $$;
grant execute on function public.submit_request(uuid,text,text,text,text,text,uuid,boolean,text,text) to anon,authenticated;

create or replace function public.cash_queue() returns table(id uuid,full_name text,document_type text,fee_amount numeric,created_at timestamptz,receipt_no text)
language sql stable security definer set search_path='' as $$
  select r.id,r.full_name,r.document_type,r.fee_amount,r.created_at,c.receipt_no
  from public.document_requests r left join public.cash_payments c on c.request_id=r.id and c.voided_at is null and c.method='cash'
  where (lf_private.staff('treasurer') or lf_private.staff('secretary'))
    and r.status='Processing' and r.fee_amount>0 and r.payment_method='cash'
  order by r.created_at,r.id
$$;

create or replace function public.collect_cash(p_request uuid,p_amount numeric,p_receipt text) returns uuid
language plpgsql security definer set search_path='' as $$
declare r public.document_requests; payment uuid;
begin
  if not (lf_private.staff('treasurer') or lf_private.staff('secretary')) then raise exception 'Treasurer or secretary required'; end if;
  select * into strict r from public.document_requests where id=p_request for update;
  if r.status<>'Processing' or r.fee_amount=0 or r.payment_method is distinct from 'cash' or r.fee_amount is distinct from p_amount then
    raise exception 'Check request status, payment method and exact fee';
  end if;
  insert into public.cash_payments(request_id,amount,receipt_no,collected_by)
    values(p_request,r.fee_amount,upper(trim(p_receipt)),auth.uid()) returning id into payment;
  return payment;
end $$;

create or replace function public.cash_report(p_from date,p_to date,p_offset int default 0,p_type text default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not (lf_private.staff('treasurer') or lf_private.staff('secretary')) then raise exception 'Treasurer or secretary required'; end if;
  if p_from is null or p_to is null or p_from>p_to or p_offset<0 then raise exception 'Invalid report dates or offset'; end if;
  return (
    with selected as (
      select c.id,c.receipt_no,c.method,c.amount,c.collected_at,c.request_id,r.document_type
      from public.cash_payments c join public.document_requests r on r.id=c.request_id
      where c.voided_at is null and c.collected_at>=p_from::timestamp at time zone 'Asia/Manila'
        and c.collected_at<(p_to+1)::timestamp at time zone 'Asia/Manila'
        and (p_type is null or r.document_type=p_type)
    ), page as (select * from selected order by collected_at desc,id limit 50 offset p_offset)
    select jsonb_build_object('count',count(*),'total',coalesce(sum(amount),0),
      'rows',coalesce((select jsonb_agg(page order by collected_at desc,id) from page),'[]')) from selected
  );
end $$;

create or replace function public.void_cash(p_request uuid,p_receipt text,p_reason text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not (lf_private.staff('treasurer') or lf_private.staff('secretary')) then raise exception 'Treasurer or secretary required'; end if;
  perform from public.document_requests where id=p_request and status='Processing' for update;
  if not found or exists(select from public.generated_certificates where request_id=p_request) then raise exception 'Already issued or closed'; end if;
  update public.cash_payments set voided_at=now(),voided_by=auth.uid(),void_reason=p_reason
    where request_id=p_request and receipt_no=p_receipt and method='cash' and voided_at is null;
  if not found then raise exception 'No active receipt'; end if;
end $$;

create function public.review_online_payment(p_request uuid,p_accept boolean,p_reason text default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r public.document_requests;
begin
  if not (lf_private.staff('treasurer') or lf_private.staff('secretary')) then raise exception 'Treasurer or secretary required'; end if;
  select * into strict r from public.document_requests where id=p_request for update;
  if r.request_source<>'online' or r.fee_amount<=0 or r.payment_method not in ('gcash','landbank')
     or r.payment_proof_status<>'pending' then
    raise exception 'No pending online payment to review';
  end if;
  if r.status<>'Pending' then raise exception 'Payment can only be reviewed while the request is Pending'; end if;
  if p_accept is true then
    update public.document_requests set payment_proof_status='verified',payment_reviewed_by=auth.uid(),
      payment_reviewed_at=now(),payment_review_reason=null where id=r.id;
    insert into public.cash_payments(request_id,amount,receipt_no,method,collected_by)
      values(r.id,r.fee_amount,null,r.payment_method,auth.uid());
    return jsonb_build_object('request_id',r.id,'payment_proof_status','verified','request_status',r.status);
  elsif p_accept is false then
    if p_reason is null or length(trim(p_reason)) not between 3 and 300 then
      raise exception 'Enter a reason between 3 and 300 characters';
    end if;
    update public.document_requests set payment_proof_status='rejected',payment_reviewed_by=auth.uid(),
      payment_reviewed_at=now(),payment_review_reason=trim(p_reason),status='Rejected' where id=r.id;
    return jsonb_build_object('request_id',r.id,'payment_proof_status','rejected','request_status','Rejected');
  end if;
  raise exception 'Review decision required';
end $$;
grant execute on function public.review_online_payment(uuid,boolean,text) to authenticated;

create or replace function public.transition_request(p_request uuid,p_status text) returns void
language plpgsql security definer set search_path='' as $$
declare r public.document_requests; paid boolean; issued boolean;
begin
  if not lf_private.staff('secretary') then raise exception 'Secretary required'; end if;
  select * into strict r from public.document_requests where id=p_request for update;
  paid:=exists(select from public.cash_payments where request_id=r.id and voided_at is null);
  issued:=exists(select from public.generated_certificates where request_id=r.id and status='issued');
  if p_status is null or not (
    (r.status='Pending' and p_status='Processing'
      and (r.payment_method is null or r.payment_method='cash' or r.payment_proof_status='verified')) or
    (r.status in ('Pending','Processing') and p_status='Rejected' and not paid and not issued) or
    (((r.status='Processing' and p_status='Ready for Pickup') or (r.status='Ready for Pickup' and p_status='Released'))
      and (r.fee_amount=0 or paid) and (issued or not exists(select from public.certificate_types where id=r.type_id)))
  ) then raise exception 'Invalid transition, missing cash receipt or missing issued certificate'; end if;
  update public.document_requests set status=p_status where id=r.id;
end $$;

notify pgrst,'reload schema';
