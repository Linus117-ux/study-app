-- Phase 6: enforcement. One source of truth for "what is blocked right now", shared by the
-- Chrome extension and the Android app, which authenticate with revocable device tokens.

alter table public.settings
  add column timezone text not null default 'UTC',
  add column blocking_mode text not null default 'warn' check (blocking_mode in ('off', 'warn', 'block')),
  add column blocked_sites text[] not null default '{youtube.com,reddit.com,x.com,twitter.com,tiktok.com,instagram.com,facebook.com}',
  add column allowed_sites text[] not null default '{studio.youtube.com}',
  add column blocked_apps text[] not null default '{com.google.android.youtube,com.zhiliaoapp.musically,com.ss.android.ugc.trill,com.reddit.frontpage,com.twitter.android,com.instagram.android,com.facebook.katana,com.snapchat.android}',
  add column earn_minutes_per_hour integer not null default 15 check (earn_minutes_per_hour between 0 and 60),
  add column bedtime_start time not null default '23:00',
  add column bedtime_end time not null default '06:00',
  add column exam_bedtime_start time not null default '22:30',
  add column lock_phrase text not null default 'I am choosing to stop studying early and I accept that this breaks my focus session.',
  add column phone_down_challenge boolean not null default false,
  add column auto_dnd boolean not null default true;

-- The session running right now (at most one per user), so every device can see it.
create table public.active_sessions (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('study', 'channel', 'free')),
  detail text,                  -- channel kind, or unit name for study
  lock boolean not null default false,
  started_at timestamptz not null default now(),
  ends_at timestamptz not null,
  broken_at timestamptz         -- set if the phone-down challenge was failed
);

-- Free-app minutes spent from earned screen time
create table public.screen_time_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  minutes integer not null check (minutes >= 0),
  source text not null default 'app',
  created_at timestamptz not null default now()
);
create index screen_time_usage_idx on public.screen_time_usage (user_id, day);

create table public.device_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  token_hash text not null unique,     -- sha256 of the token; the token itself is shown once
  created_at timestamptz not null default now(),
  last_seen_at timestamptz
);

alter table public.active_sessions enable row level security;
alter table public.screen_time_usage enable row level security;
alter table public.device_tokens enable row level security;
create policy "own active session" on public.active_sessions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own usage" on public.screen_time_usage for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own device tokens" on public.device_tokens for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- State for a user (used by the web app with its session, and by devices via token)
-- ---------------------------------------------------------------------------
create or replace function public.compute_enforcement(uid uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  s public.settings%rowtype;
  a public.active_sessions%rowtype;
  tz text;
  local_now timestamp;
  local_day date;
  local_t time;
  study_today integer;
  used_today integer;
  earned integer;
  exam_week boolean;
  bed_start time;
  in_bed boolean;
  mode text;
  block boolean;
  until timestamptz;
  msg text;
begin
  select * into s from public.settings where user_id = uid;
  if not found then return null; end if;
  tz := coalesce(nullif(s.timezone, ''), 'UTC');
  local_now := now() at time zone tz;
  local_day := local_now::date;
  local_t := local_now::time;

  select * into a from public.active_sessions where user_id = uid and ends_at > now() and broken_at is null;

  select coalesce(sum(focus_minutes), 0) into study_today from public.study_sessions
    where user_id = uid and (started_at at time zone tz)::date = local_day;
  select coalesce(sum(minutes), 0) into used_today from public.screen_time_usage where user_id = uid and day = local_day;
  earned := floor(study_today * s.earn_minutes_per_hour / 60.0);

  exam_week := exists (select 1 from public.units where user_id = uid and archived_at is null and exam_date between local_day and local_day + 7)
            or exists (select 1 from public.unit_cats where user_id = uid and date between local_day and local_day + 7);
  bed_start := case when exam_week then s.exam_bedtime_start else s.bedtime_start end;
  in_bed := case when bed_start > s.bedtime_end then local_t >= bed_start or local_t < s.bedtime_end
                 else local_t >= bed_start and local_t < s.bedtime_end end;

  if a.kind = 'study' then
    mode := 'focus'; block := true; until := a.ends_at; msg := 'Focus session — distractions are blocked until it ends.';
  elsif in_bed then
    mode := 'bedtime'; block := true; until := null; msg := 'Bedtime lock. Put the phone down.';
  elsif a.kind = 'channel' and a.detail in ('research', 'news', 'priority_news') then
    mode := 'channel_window'; block := false; until := a.ends_at; msg := 'Channel window open.';
  elsif a.kind = 'free' then
    mode := 'free_time'; block := false; until := a.ends_at; msg := 'Free time from earned minutes.';
  else
    mode := 'default'; block := true; until := null;
    msg := case when earned - used_today > 0 then format('Blocked outside windows. You have %s earned minutes to spend.', earned - used_today)
                else 'Blocked outside windows. Study to earn free time.' end;
  end if;

  return jsonb_build_object(
    'mode', mode,
    'enforce', s.blocking_mode,
    'block', block and s.blocking_mode <> 'off',
    'until', until,
    'message', msg,
    'blocked_sites', to_jsonb(s.blocked_sites),
    'allowed_sites', to_jsonb(s.allowed_sites),
    'blocked_apps', to_jsonb(s.blocked_apps),
    'study_minutes_today', study_today,
    'earned_minutes', earned,
    'used_minutes', used_today,
    'balance_minutes', greatest(0, earned - used_today),
    'exam_week', exam_week,
    'bedtime', jsonb_build_object('start', bed_start, 'end', s.bedtime_end, 'active', in_bed),
    'session', case when a.user_id is null then null else jsonb_build_object('kind', a.kind, 'detail', a.detail, 'lock', a.lock, 'started_at', a.started_at, 'ends_at', a.ends_at) end,
    'phone_down_challenge', s.phone_down_challenge,
    'auto_dnd', s.auto_dnd,
    'server_time', now()
  );
end $$;
revoke all on function public.compute_enforcement(uuid) from public, anon, authenticated;

-- Signed-in web app: own state
create or replace function public.my_enforcement() returns jsonb
language sql stable security definer set search_path = '' as $$
  select public.compute_enforcement((select auth.uid()))
$$;
revoke all on function public.my_enforcement() from public, anon;
grant execute on function public.my_enforcement() to authenticated;

-- Devices: identify by token hash
create or replace function public.device_user(p_token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare uid uuid;
begin
  if p_token is null or length(p_token) < 20 then return null; end if;
  update public.device_tokens set last_seen_at = now()
    where token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
    returning user_id into uid;
  return uid;
end $$;
revoke all on function public.device_user(text) from public, anon, authenticated;

create or replace function public.device_state(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := public.device_user(p_token);
begin
  if uid is null then return jsonb_build_object('error', 'invalid_token'); end if;
  return public.compute_enforcement(uid);
end $$;

create or replace function public.device_report_usage(p_token text, p_minutes integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := public.device_user(p_token); tz text;
begin
  if uid is null then return jsonb_build_object('error', 'invalid_token'); end if;
  if p_minutes is null or p_minutes <= 0 or p_minutes > 240 then return jsonb_build_object('error', 'bad_minutes'); end if;
  select coalesce(nullif(timezone, ''), 'UTC') into tz from public.settings where user_id = uid;
  insert into public.screen_time_usage (user_id, day, minutes, source) values (uid, (now() at time zone tz)::date, p_minutes, 'android');
  return public.compute_enforcement(uid);
end $$;

-- Phone-down challenge failed: end the session, keep the minutes done so far
create or replace function public.device_break_session(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := public.device_user(p_token);
begin
  if uid is null then return jsonb_build_object('error', 'invalid_token'); end if;
  update public.active_sessions set broken_at = now() where user_id = uid and kind = 'study' and ends_at > now() and broken_at is null;
  return public.compute_enforcement(uid);
end $$;

revoke all on function public.device_state(text) from public;
revoke all on function public.device_report_usage(text, integer) from public;
revoke all on function public.device_break_session(text) from public;
grant execute on function public.device_state(text) to anon, authenticated;
grant execute on function public.device_report_usage(text, integer) to anon, authenticated;
grant execute on function public.device_break_session(text) to anon, authenticated;
