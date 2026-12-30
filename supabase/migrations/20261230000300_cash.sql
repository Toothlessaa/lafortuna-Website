create table public.cash_payments (
  id uuid primary key default gen_random_uuid(), request_id uuid not null references public.document_requests,
  amount numeric(12,2) not null check(amount>0), receipt_no text not null unique check(receipt_no ~ '^[A-Z0-9][A-Z0-9/-]{0,39}$'),
  collected_at timestamptz not null default now(), collected_by uuid not null references auth.users,
  voided_at timestamptz, voided_by uuid references auth.users, void_reason text,
  check ((voided_at is null and voided_by is null and void_reason is null) or
    (voided_at is not null and voided_by is not null and void_reason is not null and length(trim(void_reason)) between 3 and 300))
);
alter table public.cash_payments enable row level security;
create unique index active_receipt on public.cash_payments(request_id) where voided_at is null;
create index cash_dates on public.cash_payments(collected_at desc,id) where voided_at is null;
create trigger log_change after insert or update on public.cash_payments for each row execute function lf_private.audit();
grant select on public.cash_payments to authenticated;
create policy treasury on public.cash_payments for select to authenticated using ((select lf_private.staff('treasurer')));

-- Expose only the fields needed at the cashier's desk. No applicant addresses or contact numbers.
create function public.cash_queue() returns table(id uuid,full_name text,document_type text,fee_amount numeric,created_at timestamptz,receipt_no text)
language sql stable security definer set search_path='' as $$
  select r.id,r.full_name,r.document_type,r.fee_amount,r.created_at,c.receipt_no
  from public.document_requests r left join public.cash_payments c on c.request_id=r.id and c.voided_at is null
  where (select lf_private.staff('treasurer')) and r.status='Processing' and r.fee_amount>0
  order by r.created_at,r.id
$$;

create function public.collect_cash(p_request uuid,p_amount numeric,p_receipt text) returns uuid
language plpgsql security definer set search_path='' as $$
declare r public.document_requests; payment uuid;
begin
  if not lf_private.staff('treasurer') then raise exception 'Treasurer required'; end if;
  select * into strict r from public.document_requests where id=p_request for update;
  if r.status<>'Processing' or r.fee_amount=0 or r.fee_amount is distinct from p_amount then
    raise exception 'Check request status and exact fee';
  end if;
  insert into public.cash_payments(request_id,amount,receipt_no,collected_by)
    values(p_request,r.fee_amount,upper(trim(p_receipt)),auth.uid()) returning id into payment;
  return payment;
end $$;

create function public.cash_report(p_from date,p_to date,p_offset int default 0,p_type text default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not lf_private.staff('treasurer') then raise exception 'Treasurer required'; end if;
  if p_from is null or p_to is null or p_from>p_to or p_offset<0 then raise exception 'Invalid report dates or offset'; end if;
  return (
    with selected as (
      select c.id,c.receipt_no,c.amount,c.collected_at,c.request_id,r.document_type
      from public.cash_payments c join public.document_requests r on r.id=c.request_id
      where c.voided_at is null and c.collected_at>=p_from::timestamp at time zone 'Asia/Manila'
        and c.collected_at<(p_to+1)::timestamp at time zone 'Asia/Manila'
        and (p_type is null or r.document_type=p_type)
    ), page as (select * from selected order by collected_at desc,id limit 50 offset p_offset)
    select jsonb_build_object('count',count(*),'total',coalesce(sum(amount),0),
      'rows',coalesce((select jsonb_agg(page order by collected_at desc,id) from page),'[]')) from selected
  );
end $$;
grant execute on function public.cash_queue,public.collect_cash,public.cash_report to authenticated;
