-- Distinct sitios for filter pills
drop function if exists public.get_distinct_sitios();
create function public.get_distinct_sitios()
returns table (sitio text)
language sql
security definer
set search_path = public
as $$
  select distinct h.sitio from households h order by h.sitio;
$$;

grant execute on function public.get_distinct_sitios() to anon, authenticated;

-- Population aggregate stats (optional sitio filter)
drop function if exists public.get_population_stats();
drop function if exists public.get_population_stats(text);
create function public.get_population_stats(p_sitio text default '')
returns table (
  total bigint, male bigint, female bigint, senior bigint,
  children bigint, adult bigint, unknown_age bigint,
  pwd bigint, solo_parent bigint, voter bigint,
  single bigint, married bigint,
  employed bigint, unemployed bigint, student bigint,
  household_count bigint
)
language sql
security definer
set search_path = public
as $$
  select
    (select count(*) from residents r left join households h on h.id = r.household_id where (p_sitio = '' or h.sitio = p_sitio)),
    (select count(*) from residents r left join households h on h.id = r.household_id where (p_sitio = '' or h.sitio = p_sitio) and r.sex in ('M', 'Male')),
    (select count(*) from residents r left join households h on h.id = r.household_id where (p_sitio = '' or h.sitio = p_sitio) and r.sex in ('F', 'Female')),
    (select count(*) from residents r left join households h on h.id = r.household_id where (p_sitio = '' or h.sitio = p_sitio) and r.age >= 60),
    (select count(*) from residents r left join households h on h.id = r.household_id where (p_sitio = '' or h.sitio = p_sitio) and r.age < 18),
    (select count(*) from residents r left join households h on h.id = r.household_id where (p_sitio = '' or h.sitio = p_sitio) and r.age >= 18 and r.age < 60),
    (select count(*) from residents r left join households h on h.id = r.household_id where (p_sitio = '' or h.sitio = p_sitio) and r.age is null),
    (select count(*) from residents r left join households h on h.id = r.household_id where (p_sitio = '' or h.sitio = p_sitio) and r.category ilike '%PWD%'),
    (select count(*) from residents r left join households h on h.id = r.household_id where (p_sitio = '' or h.sitio = p_sitio) and r.category ilike '%SOLO PARENT%'),
    (select count(*) from residents r left join households h on h.id = r.household_id where (p_sitio = '' or h.sitio = p_sitio) and r.age >= 18),
    (select count(*) from residents r left join households h on h.id = r.household_id where (p_sitio = '' or h.sitio = p_sitio) and r.civil_status ilike 'Single'),
    (select count(*) from residents r left join households h on h.id = r.household_id where (p_sitio = '' or h.sitio = p_sitio) and r.civil_status ilike 'Married'),
    (select count(*) from residents r left join households h on h.id = r.household_id where (p_sitio = '' or h.sitio = p_sitio) and r.occupation is not null and upper(r.occupation) not in ('UNEMPLOYED', 'STUDENT', 'NONE', '')),
    (select count(*) from residents r left join households h on h.id = r.household_id where (p_sitio = '' or h.sitio = p_sitio) and (r.occupation is null or upper(r.occupation) in ('UNEMPLOYED', 'NONE', ''))),
    (select count(*) from residents r left join households h on h.id = r.household_id where (p_sitio = '' or h.sitio = p_sitio) and upper(r.occupation) = 'STUDENT'),
    (select count(*) from households where (p_sitio = '' or sitio = p_sitio));
$$;

grant execute on function public.get_population_stats(text) to anon, authenticated;

-- Per-purok breakdown (optional sitio filter)
drop function if exists public.get_population_by_purok();
drop function if exists public.get_population_by_purok(text);
create function public.get_population_by_purok(p_sitio text default '')
returns table (
  purok text, population bigint, male bigint, female bigint, senior bigint, children bigint
)
language sql
security definer
set search_path = public
as $$
  select
    h.purok,
    count(*)::bigint,
    count(*) filter (where r.sex in ('M', 'Male'))::bigint,
    count(*) filter (where r.sex in ('F', 'Female'))::bigint,
    count(*) filter (where r.age >= 60)::bigint,
    count(*) filter (where r.age < 18)::bigint
  from residents r
  join households h on h.id = r.household_id
  where (p_sitio = '' or h.sitio = p_sitio)
  group by h.purok
  order by h.purok;
$$;

grant execute on function public.get_population_by_purok(text) to anon, authenticated;

-- Paginated resident search with directory filters
drop function if exists public.search_residents(text, int, int);
drop function if exists public.search_residents(text, int, int, text);
drop function if exists public.search_residents(text, int, int, text, text, text, text, text);
create function public.search_residents(
  p_search text default '',
  p_page int default 0,
  p_page_size int default 50,
  p_sitio text default '',
  p_age_group text default '',
  p_sex text default '',
  p_civil_status text default '',
  p_category text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_offset int := p_page * p_page_size;
  v_total bigint;
  v_data jsonb;
begin
  select count(*) into v_total
  from residents r
  left join households h on h.id = r.household_id
  where (p_sitio = '' or h.sitio = p_sitio)
    and (
      p_search = ''
      or r.last_name ilike '%' || p_search || '%'
      or r.first_name ilike '%' || p_search || '%'
      or r.category ilike '%' || p_search || '%'
      or r.civil_status ilike '%' || p_search || '%'
      or r.occupation ilike '%' || p_search || '%'
      or r.sex ilike '%' || p_search || '%'
      or r.age::text ilike '%' || p_search || '%'
      or h.purok ilike '%' || p_search || '%'
      or h.sitio ilike '%' || p_search || '%'
    )
    and (
      p_age_group = ''
      or (p_age_group = 'children' and r.age between 0 and 17)
      or (p_age_group = 'adult' and r.age between 18 and 59)
      or (p_age_group = 'senior' and r.age >= 60)
      or (p_age_group = 'unknown' and r.age is null)
    )
    and (
      p_sex = ''
      or upper(coalesce(r.sex, '')) = upper(p_sex)
      or (p_sex = 'M' and upper(coalesce(r.sex, '')) = 'MALE')
      or (p_sex = 'F' and upper(coalesce(r.sex, '')) = 'FEMALE')
    )
    and (p_civil_status = '' or upper(coalesce(r.civil_status, '')) = upper(p_civil_status))
    and (p_category = '' or upper(coalesce(r.category, '')) = upper(p_category));

  select coalesce(jsonb_agg(sub ORDER BY sub.last_name), '[]'::jsonb) into v_data
  from (
    select r.id, r.last_name, r.first_name, r.age, r.sex, r.civil_status, r.occupation, r.category, h.purok, h.sitio
    from residents r
    left join households h on h.id = r.household_id
    where (p_sitio = '' or h.sitio = p_sitio)
      and (
        p_search = ''
        or r.last_name ilike '%' || p_search || '%'
        or r.first_name ilike '%' || p_search || '%'
        or r.category ilike '%' || p_search || '%'
        or r.civil_status ilike '%' || p_search || '%'
        or r.occupation ilike '%' || p_search || '%'
        or r.sex ilike '%' || p_search || '%'
        or r.age::text ilike '%' || p_search || '%'
        or h.purok ilike '%' || p_search || '%'
        or h.sitio ilike '%' || p_search || '%'
      )
      and (
        p_age_group = ''
        or (p_age_group = 'children' and r.age between 0 and 17)
        or (p_age_group = 'adult' and r.age between 18 and 59)
        or (p_age_group = 'senior' and r.age >= 60)
        or (p_age_group = 'unknown' and r.age is null)
      )
      and (
        p_sex = ''
        or upper(coalesce(r.sex, '')) = upper(p_sex)
        or (p_sex = 'M' and upper(coalesce(r.sex, '')) = 'MALE')
        or (p_sex = 'F' and upper(coalesce(r.sex, '')) = 'FEMALE')
      )
      and (p_civil_status = '' or upper(coalesce(r.civil_status, '')) = upper(p_civil_status))
      and (p_category = '' or upper(coalesce(r.category, '')) = upper(p_category))
    order by r.last_name
    limit p_page_size offset v_offset
  ) sub;

  return jsonb_build_object('total', v_total, 'data', v_data);
end;
$$;

grant execute on function public.search_residents(text, int, int, text, text, text, text, text) to anon, authenticated;

-- Paginated household search with nested residents (directory grouped by household)
drop function if exists public.search_households_with_residents(text, int, int, text);
create function public.search_households_with_residents(
  p_search text default '',
  p_page int default 0,
  p_page_size int default 20,
  p_sitio text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_offset int := p_page * p_page_size;
  v_total bigint;
  v_data jsonb;
begin
  select count(distinct h.id) into v_total
  from households h
  left join residents r on r.household_id = h.id
  where (p_sitio = '' or h.sitio = p_sitio)
    and (
      p_search = ''
      or h.household_code ilike '%' || p_search || '%'
      or h.purok ilike '%' || p_search || '%'
      or h.sitio ilike '%' || p_search || '%'
      or r.last_name ilike '%' || p_search || '%'
      or r.first_name ilike '%' || p_search || '%'
    );

  select coalesce(jsonb_agg(household_obj order by sort_purok, sort_code), '[]'::jsonb) into v_data
  from (
    select
      h.purok as sort_purok,
      h.household_code as sort_code,
      jsonb_build_object(
        'household_id', h.id,
        'household_code', h.household_code,
        'purok', h.purok,
        'sitio', h.sitio,
        'household_no', h.household_no,
        'member_count', (select count(*) from residents rc where rc.household_id = h.id),
        'residents', coalesce((
          select jsonb_agg(
            jsonb_build_object(
              'id', r.id,
              'last_name', r.last_name,
              'first_name', r.first_name,
              'age', r.age,
              'sex', r.sex,
              'civil_status', r.civil_status,
              'occupation', r.occupation,
              'category', r.category
            )
            order by r.age desc nulls last, r.last_name asc nulls last
          )
          from residents r
          where r.household_id = h.id
        ), '[]'::jsonb)
      ) as household_obj
    from households h
    where (p_sitio = '' or h.sitio = p_sitio)
      and (
        p_search = ''
        or h.household_code ilike '%' || p_search || '%'
        or h.purok ilike '%' || p_search || '%'
        or h.sitio ilike '%' || p_search || '%'
        or exists (
          select 1 from residents rs
          where rs.household_id = h.id
            and (
              rs.last_name ilike '%' || p_search || '%'
              or rs.first_name ilike '%' || p_search || '%'
            )
        )
      )
    order by h.purok, h.household_code
    limit p_page_size offset v_offset
  ) sub;

  return jsonb_build_object('total', v_total, 'data', v_data);
end;
$$;

grant execute on function public.search_households_with_residents(text, int, int, text) to anon, authenticated;
