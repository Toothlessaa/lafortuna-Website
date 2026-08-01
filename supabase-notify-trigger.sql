-- Push notification trigger: fires the notify-admins Edge Function on new document requests.
-- Alternative to the Dashboard webhook when the supabase_functions schema is missing
-- (Database Webhooks -> "schema supabase_functions does not exist").
-- Run in Supabase Dashboard -> SQL Editor. Replace REPLACE_WITH_SERVICE_ROLE_KEY
-- with the service_role key (Settings -> API).

create extension if not exists pg_net with schema extensions;

create or replace function public.notify_admins_webhook()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform net.http_post(
    url := 'https://coxkdzmnatxyhiswehxn.supabase.co/functions/v1/notify-admins',
    body := jsonb_build_object(
      'type', 'INSERT',
      'table', 'document_requests',
      'record', to_jsonb(new)
    ),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer REPLACE_WITH_SERVICE_ROLE_KEY'
    ),
    timeout_milliseconds := 5000
  );
  return new;
end;
$$;

drop trigger if exists notify_admins_new_request on public.document_requests;
create trigger notify_admins_new_request
after insert on public.document_requests
for each row execute function public.notify_admins_webhook();
