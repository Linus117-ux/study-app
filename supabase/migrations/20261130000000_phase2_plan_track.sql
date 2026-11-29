-- Phase 2: exam scope, mastery, auto chapter status, daily plans, goals, snapshots, calendar feed.

-- ---------------------------------------------------------------------------
-- Settings and chapter flags
-- ---------------------------------------------------------------------------
alter table public.settings
  add column daily_minutes integer not null default 180 check (daily_minutes between 0 and 960),
  add column weekly_goal_hours numeric(5, 1) not null default 20 check (weekly_goal_hours >= 0),
  add column weekly_goal_chapters integer not null default 4 check (weekly_goal_chapters >= 0),
  add column calendar_token uuid not null default gen_random_uuid();

alter table public.chapters
  add column in_scope boolean not null default true,       -- part of the next CAT / final
  add column status_locked boolean not null default false; -- true when status was set by hand

-- ---------------------------------------------------------------------------
-- Mastery per chapter (live view, respects RLS of the caller)
--   cards:     0 for new cards, else stability / 21 days, capped at 1
--   questions: 1 if the latest attempt was right, else 0 (unattempted = 0)
--   mastery:   mean of the parts that exist
-- ---------------------------------------------------------------------------
create or replace view public.chapter_progress with (security_invoker = true) as
with cards as (
  select chapter_id, count(*) as n_cards,
         avg(case when state = 0 then 0 else least(1, stability / 21.0) end) as card_score,
         count(*) filter (where due <= now()) as due_cards
  from public.flashcards where archived_at is null group by chapter_id
), last_attempt as (
  select distinct on (question_id) question_id, correct
  from public.question_attempts order by question_id, created_at desc
), qs as (
  select q.chapter_id, count(*) as n_questions,
         avg(case when la.correct then 1 else 0 end) as question_score,
         count(la.question_id) as attempted
  from public.questions q left join last_attempt la on la.question_id = q.id
  where q.archived_at is null group by q.chapter_id
)
select c.id as chapter_id, c.user_id, c.unit_id,
       coalesce(cards.n_cards, 0)::int as n_cards,
       coalesce(cards.due_cards, 0)::int as due_cards,
       coalesce(qs.n_questions, 0)::int as n_questions,
       coalesce(qs.attempted, 0)::int as attempted,
       round(coalesce(
         case
           when cards.n_cards > 0 and qs.n_questions > 0 then (cards.card_score + qs.question_score) / 2
           when cards.n_cards > 0 then cards.card_score
           when qs.n_questions > 0 then qs.question_score
         end, 0)::numeric, 3) as mastery
from public.chapters c
left join cards on cards.chapter_id = c.id
left join qs on qs.chapter_id = c.id;

-- Status follows results unless it was set by hand.
create or replace function public.refresh_chapter_status(ch uuid)
returns void language plpgsql set search_path = '' as $$
declare p record; s public.chapter_status;
begin
  select * into p from public.chapter_progress where chapter_id = ch;
  if not found then return; end if;
  s := case
    when p.mastery >= 0.85 then 'mastered'
    when p.mastery >= 0.5 then 'revising'
    when p.attempted > 0 or p.n_cards > 0 then 'learning'
    else 'not_started' end;
  update public.chapters set status = s where id = ch and not status_locked and status <> s;
end $$;

create or replace function public.trg_status_from_attempt()
returns trigger language plpgsql set search_path = '' as $$
begin
  perform public.refresh_chapter_status((select chapter_id from public.questions where id = new.question_id));
  return new;
end $$;
create trigger question_attempts_status after insert on public.question_attempts
for each row execute function public.trg_status_from_attempt();

create or replace function public.trg_status_from_card()
returns trigger language plpgsql set search_path = '' as $$
begin
  perform public.refresh_chapter_status(new.chapter_id);
  return new;
end $$;
create trigger flashcards_status after insert or update of stability, state on public.flashcards
for each row execute function public.trg_status_from_card();

-- ---------------------------------------------------------------------------
-- Daily plans
-- ---------------------------------------------------------------------------
create table public.plan_days (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);

create table public.plan_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  unit_id uuid references public.units (id) on delete cascade,
  chapter_id uuid references public.chapters (id) on delete cascade,
  kind text not null check (kind in ('learn', 'practice', 'revise', 'review', 'mistakes')),
  minutes integer not null check (minutes > 0),
  done_minutes integer not null default 0,
  reason text,
  position integer not null default 0,
  status text not null default 'todo' check (status in ('todo', 'done', 'missed', 'skipped')),
  created_at timestamptz not null default now()
);
create index plan_items_day_idx on public.plan_items (user_id, day, position);

alter table public.study_sessions add column plan_item_id uuid references public.plan_items (id) on delete set null;

-- Logged focus minutes count towards the plan item they were started from.
create or replace function public.trg_session_to_plan()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.plan_item_id is not null then
    update public.plan_items
      set done_minutes = done_minutes + new.focus_minutes,
          status = case when done_minutes + new.focus_minutes >= minutes then 'done' else status end
      where id = new.plan_item_id;
  end if;
  return new;
end $$;
create trigger study_sessions_plan after insert on public.study_sessions
for each row execute function public.trg_session_to_plan();

-- Daily mastery history for "what improved" in the weekly report
create table public.mastery_snapshots (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  chapter_id uuid not null references public.chapters (id) on delete cascade,
  day date not null,
  mastery numeric(4, 3) not null,
  primary key (chapter_id, day)
);

alter table public.plan_days enable row level security;
alter table public.plan_items enable row level security;
alter table public.mastery_snapshots enable row level security;

create policy "own plan days" on public.plan_days for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own plan items" on public.plan_items for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (unit_id is null or public.owns_unit(unit_id))
    and (chapter_id is null or public.owns_chapter(chapter_id))
  );
create policy "own snapshots" on public.mastery_snapshots for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.owns_chapter(chapter_id));

-- ---------------------------------------------------------------------------
-- Calendar feed (ICS) by secret token, for Google Calendar "From URL"
-- ---------------------------------------------------------------------------
create or replace function public.calendar_events(token uuid)
returns table (uid text, title text, starts_on date, minutes integer, kind text)
language sql stable security definer set search_path = '' as $$
  with me as (select user_id from public.settings where calendar_token = token)
  select 'exam-' || u.id, u.name || ' — Exam', u.exam_date, null::int, 'exam'
    from public.units u join me on me.user_id = u.user_id
    where u.exam_date is not null and u.archived_at is null
  union all
  select 'cat-' || c.id, u.name || ' — ' || c.title, c.date, null, 'cat'
    from public.unit_cats c join public.units u on u.id = c.unit_id join me on me.user_id = c.user_id
    where u.archived_at is null
  union all
  select 'plan-' || p.id,
         coalesce(u.name, 'Study') || coalesce(' · ' || ch.title, '') || ' (' || p.kind || ')',
         p.day, p.minutes, 'plan'
    from public.plan_items p join me on me.user_id = p.user_id
    left join public.units u on u.id = p.unit_id left join public.chapters ch on ch.id = p.chapter_id
    where p.day >= current_date - 7 and p.status <> 'skipped'
$$;
revoke all on function public.calendar_events(uuid) from public;
grant execute on function public.calendar_events(uuid) to anon, authenticated;

revoke execute on function public.refresh_chapter_status(uuid) from public, anon;
grant execute on function public.refresh_chapter_status(uuid) to authenticated;
