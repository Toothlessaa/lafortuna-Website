-- Fixed SQL statements, literal substring matches, invoker RLS and bounded results.
create or replace function public.search_residents(
  p_search text default '', p_page int default 0, p_page_size int default 50,
  p_sitio text default '', p_age_group text default '', p_sex text default '',
  p_civil_status text default '', p_category text default ''
) returns jsonb language sql stable security invoker set search_path = '' as $$
  with matches as (
    select r.id,r.last_name,r.first_name,r.age,r.sex,r.civil_status,r.occupation,r.category,h.purok,h.sitio
    from public.residents r join public.households h on h.id=r.household_id
    where length(p_search)<=150 and (p_sitio='' or h.sitio=p_sitio)
      and (p_search='' or strpos(lower(concat_ws(chr(31),r.last_name,r.first_name,r.category,
        r.civil_status,r.occupation,r.sex,r.age,h.purok,h.sitio)),lower(p_search))>0)
      and (p_age_group='' or (p_age_group='children' and r.age between 0 and 17)
        or (p_age_group='adult' and r.age between 18 and 59)
        or (p_age_group='senior' and r.age>=60) or (p_age_group='unknown' and r.age is null))
      and (p_sex='' or upper(r.sex)=upper(p_sex) or (p_sex='M' and upper(r.sex)='MALE')
        or (p_sex='F' and upper(r.sex)='FEMALE'))
      and (p_civil_status='' or upper(r.civil_status)=upper(p_civil_status))
      and (p_category='' or upper(r.category)=upper(p_category))
  ), page as (
    select * from matches order by last_name,first_name,id
    limit greatest(1,least(p_page_size,100)) offset greatest(p_page,0)::bigint*greatest(1,least(p_page_size,100))
  )
  select jsonb_build_object('total',(select count(*) from matches),
    'data',coalesce(jsonb_agg(page order by last_name,first_name,id),'[]')) from page
$$;

create or replace function public.search_households_with_residents(
  p_search text default '', p_page int default 0, p_page_size int default 20, p_sitio text default ''
) returns jsonb language sql stable security invoker set search_path = '' as $$
  with matches as (
    select h.id as household_id,h.household_code,h.purok,h.sitio,h.household_no
    from public.households h
    where length(p_search)<=150 and (p_sitio='' or h.sitio=p_sitio)
      and (p_search='' or strpos(lower(concat_ws(chr(31),h.household_code,h.purok,h.sitio)),lower(p_search))>0
        or exists(select 1 from public.residents r where r.household_id=h.id
          and strpos(lower(concat_ws(chr(31),r.last_name,r.first_name)),lower(p_search))>0))
  ), page as (
    select * from matches order by purok,household_code
    limit greatest(1,least(p_page_size,100)) offset greatest(p_page,0)::bigint*greatest(1,least(p_page_size,100))
  ), grouped as (
    select p.*,members.* from page p cross join lateral (
      select count(*) as member_count,coalesce(jsonb_agg(m order by m.age desc nulls last,m.last_name,m.id),'[]') as residents
      from (select r.id,r.last_name,r.first_name,r.age,r.sex,r.civil_status,r.occupation,r.category
        from public.residents r where r.household_id=p.household_id) m
    ) members
  )
  select jsonb_build_object('total',(select count(*) from matches),
    'data',coalesce(jsonb_agg(grouped order by purok,household_code),'[]')) from grouped
$$;

revoke execute on function public.search_residents,public.search_households_with_residents from public,anon;
grant execute on function public.search_residents,public.search_households_with_residents to authenticated;
notify pgrst,'reload schema';
