-- ClassHub, migration 0009: a health check for monitoring (docs/operations/runbook.md).
-- Takes no input and reads no data, so it is safe for anyone to call: it only proves the
-- database answers.
create function public.health_check() returns text
language sql stable security invoker set search_path = public as $$ select 'ok'::text $$;

revoke execute on function public.health_check() from public;
grant execute on function public.health_check() to anon, authenticated, service_role;
