create function public.resident_name_suggestions(p_query text)
returns table (id bigint, first_name text, middle_name text, last_name text, extension_name text)
language sql stable security invoker set search_path = '' as $$
  select r.id, r.first_name, r.middle_name, r.last_name, r.extension_name
  from public.residents r
  where length(trim(p_query)) between 2 and 150
    and (strpos(lower(concat_ws(' ',r.first_name,r.middle_name,r.last_name,r.extension_name)),lower(trim(p_query))) > 0
      or strpos(lower(concat_ws(' ',r.first_name,r.last_name)),lower(trim(p_query))) > 0)
  order by r.last_name, r.first_name, r.id
  limit 20
$$;
revoke execute on function public.resident_name_suggestions(text) from public,anon;
grant execute on function public.resident_name_suggestions(text) to authenticated;
notify pgrst,'reload schema';
