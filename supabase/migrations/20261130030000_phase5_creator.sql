-- Phase 5: creator side (clipping channel). Source inbox, clip pipeline, credits,
-- templates, posting schedule, channel time budgets and YouTube stats snapshots.

create type public.permission_status as enum ('unknown', 'requested', 'granted', 'denied', 'not_needed');
create type public.clip_status as enum ('found', 'clipped', 'edited', 'captioned', 'posted');
create type public.clip_type as enum ('news', 'leak', 'gameplay', 'reaction', 'trailer', 'other');

alter table public.settings
  add column creator_unlock_minutes integer not null default 120 check (creator_unlock_minutes between 0 and 960),
  add column channel_daily_min integer not null default 60 check (channel_daily_min between 0 and 480),
  add column research_cap_min integer not null default 25 check (research_cap_min between 5 and 120),
  add column exam_week_channel_min integer not null default 15 check (exam_week_channel_min between 0 and 120),
  add column edit_days smallint[] not null default '{3,6}',     -- ISO weekday numbers (1 = Monday)
  add column youtube_channel_id text;

-- Links saved for later (streams, trailers, videos, posts)
create table public.creator_sources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  url text not null,
  title text,
  creator_name text,                 -- who to credit
  platform text,                     -- youtube, twitch, x, reddit, tiktok, other
  notes text,
  credit_line text,
  permission public.permission_status not null default 'unknown',
  status text not null default 'inbox' check (status in ('inbox', 'used', 'archived')),
  is_news boolean not null default false,
  created_at timestamptz not null default now()
);
create index creator_sources_user_idx on public.creator_sources (user_id, status, created_at desc);

-- Timestamps of moments worth clipping in a source
create table public.source_moments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  source_id uuid not null references public.creator_sources (id) on delete cascade,
  start_seconds integer not null check (start_seconds >= 0),
  end_seconds integer check (end_seconds is null or end_seconds >= start_seconds),
  note text,
  created_at timestamptz not null default now()
);
create index source_moments_source_idx on public.source_moments (source_id, start_seconds);

create table public.clips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  source_id uuid references public.creator_sources (id) on delete set null,
  moment_id uuid references public.source_moments (id) on delete set null,
  title text not null,
  type public.clip_type not null default 'other',
  status public.clip_status not null default 'found',
  caption text,
  hashtags text,
  description text,
  scheduled_at timestamptz,
  -- per platform: {"shorts": {"url": "...", "posted_at": "..."}, "tiktok": {...}, "reels": {...}}
  platforms jsonb not null default '{}',
  youtube_video_id text,
  posted_at timestamptz,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index clips_user_idx on public.clips (user_id, status, position);
create trigger clips_updated before update on public.clips for each row execute function public.set_updated_at();

create table public.creator_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('title', 'caption', 'hashtags', 'description')),
  name text not null,
  body text not null,           -- placeholders: {title} {creator} {credit} {source} {type} {date}
  created_at timestamptz not null default now()
);

-- Time spent on channel work, by kind, for budgets and the weekly report
create table public.channel_sessions (
  id uuid primary key,                    -- generated on the device (offline-safe)
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('research', 'news', 'priority_news', 'editing', 'posting')),
  minutes integer not null check (minutes >= 0),
  started_at timestamptz not null,
  ended_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index channel_sessions_user_idx on public.channel_sessions (user_id, started_at desc);

create table public.channel_stats (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  subscribers bigint,
  views bigint,
  videos integer,
  primary key (user_id, day)
);

alter table public.creator_sources enable row level security;
alter table public.source_moments enable row level security;
alter table public.clips enable row level security;
alter table public.creator_templates enable row level security;
alter table public.channel_sessions enable row level security;
alter table public.channel_stats enable row level security;

create or replace function public.owns_source(s uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.creator_sources where id = s and user_id = (select auth.uid()))
$$;
revoke execute on function public.owns_source(uuid) from public, anon;
grant execute on function public.owns_source(uuid) to authenticated;

create policy "own sources" on public.creator_sources for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own moments" on public.source_moments for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.owns_source(source_id));
create policy "own clips" on public.clips for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and (source_id is null or public.owns_source(source_id)));
create policy "own templates" on public.creator_templates for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own channel sessions" on public.channel_sessions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own channel stats" on public.channel_stats for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
