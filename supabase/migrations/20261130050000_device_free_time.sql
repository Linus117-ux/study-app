-- Let a device (Android block screen / widget) spend earned minutes as free time.
create or replace function public.device_start_free_time(p_token text, p_minutes integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := public.device_user(p_token); st jsonb; tz text;
begin
  if uid is null then return jsonb_build_object('error', 'invalid_token'); end if;
  st := public.compute_enforcement(uid);
  if st->>'mode' in ('focus', 'bedtime') then return jsonb_build_object('error', 'not_now'); end if;
  if p_minutes is null or p_minutes < 1 or p_minutes > (st->>'balance_minutes')::int then return jsonb_build_object('error', 'not_enough_earned'); end if;
  select coalesce(nullif(timezone, ''), 'UTC') into tz from public.settings where user_id = uid;
  insert into public.screen_time_usage (user_id, day, minutes, source) values (uid, (now() at time zone tz)::date, p_minutes, 'android');
  insert into public.active_sessions (user_id, kind, started_at, ends_at) values (uid, 'free', now(), now() + make_interval(mins => p_minutes))
    on conflict (user_id) do update set kind = 'free', detail = null, lock = false, started_at = now(), ends_at = excluded.ends_at, broken_at = null;
  return public.compute_enforcement(uid);
end $$;
revoke all on function public.device_start_free_time(text, integer) from public;
grant execute on function public.device_start_free_time(text, integer) to anon, authenticated;
