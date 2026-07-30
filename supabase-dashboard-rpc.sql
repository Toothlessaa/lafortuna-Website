-- Dashboard aggregate stats (returns one row with all counts)
drop function if exists public.get_dashboard_stats();
create function public.get_dashboard_stats()
returns table (
  population bigint, officials bigint, announcements bigint, ordinances bigint,
  projects bigint, projects_completed bigint, projects_ongoing bigint, projects_upcoming bigint,
  achievements bigint, messages bigint,
  medicines bigint, medicines_low_stock bigint,
  households bigint, purok_count bigint,
  farmers bigint, farms bigint,
  pest_reports bigint, pest_reports_active bigint,
  programs bigint, programs_active bigint
)
language sql
security definer
set search_path = public
as $$
  select
    (select count(*) from residents),
    (select count(*) from officials),
    (select count(*) from announcements),
    (select count(*) from ordinances),
    (select count(*) from projects),
    (select count(*) from projects where status = 'Completed'),
    (select count(*) from projects where status = 'Ongoing'),
    (select count(*) from projects where status = 'Upcoming'),
    (select count(*) from achievements),
    (select count(*) from contact_messages),
    (select count(*) from medicines),
    (select count(*) from medicines where stock <= threshold),
    (select count(*) from households),
    (select count(distinct h.purok) from households h),
    (select count(*) from farmers),
    (select count(*) from farms),
    (select count(*) from pest_reports),
    (select count(*) from pest_reports where status != 'Resolved'),
    (select count(*) from distribution_programs),
    (select count(*) from distribution_programs where status in ('Upcoming', 'Ongoing'));
$$;

grant execute on function public.get_dashboard_stats() to anon, authenticated;
