-- Phase 1 core schema: units > chapters > topics, files, flashcards (FSRS),
-- question bank, mistake log, study sessions, settings.
-- Every row belongs to one user; RLS limits each user to their own rows.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.chapter_status as enum ('not_started', 'learning', 'revising', 'mastered');
create type public.file_kind as enum ('file', 'link');

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Settings (one row per user)
-- ---------------------------------------------------------------------------
create table public.settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  max_upload_mb integer not null default 50 check (max_upload_mb between 1 and 5000),
  pomodoro_focus_min integer not null default 25 check (pomodoro_focus_min between 1 and 240),
  pomodoro_break_min integer not null default 5 check (pomodoro_break_min between 1 and 60),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Units
-- ---------------------------------------------------------------------------
create table public.units (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  code text,
  lecturer text,
  colour text not null default '#6366f1',
  credit_weight numeric(5, 2) not null default 1 check (credit_weight >= 0),
  exam_date date,
  semester text,
  position integer not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index units_user_idx on public.units (user_id, position);

-- CAT (continuous assessment test) dates, many per unit
create table public.unit_cats (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  unit_id uuid not null references public.units (id) on delete cascade,
  title text not null default 'CAT',
  date date not null,
  created_at timestamptz not null default now()
);
create index unit_cats_unit_idx on public.unit_cats (unit_id, date);

-- ---------------------------------------------------------------------------
-- Chapters and topics
-- ---------------------------------------------------------------------------
create table public.chapters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  unit_id uuid not null references public.units (id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  status public.chapter_status not null default 'not_started',
  position integer not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index chapters_unit_idx on public.chapters (unit_id, position);

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  chapter_id uuid not null references public.chapters (id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  position integer not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index topics_chapter_idx on public.topics (chapter_id, position);

-- ---------------------------------------------------------------------------
-- Files and links (bytes live in Storage bucket "study-files")
-- ---------------------------------------------------------------------------
create table public.files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  unit_id uuid not null references public.units (id) on delete cascade,
  chapter_id uuid references public.chapters (id) on delete set null,
  kind public.file_kind not null default 'file',
  name text not null,
  storage_path text,            -- "<user_id>/<uuid>/<filename>" for kind = 'file'
  mime_type text,
  size_bytes bigint,
  url text,                     -- for kind = 'link'
  created_at timestamptz not null default now(),
  constraint files_kind_shape check (
    (kind = 'file' and storage_path is not null) or (kind = 'link' and url is not null)
  )
);
create index files_unit_idx on public.files (unit_id, chapter_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Flashcards with FSRS state (fields mirror ts-fsrs Card)
-- ---------------------------------------------------------------------------
create table public.flashcards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  chapter_id uuid not null references public.chapters (id) on delete cascade,
  topic_id uuid references public.topics (id) on delete set null,
  front text not null,
  back text not null,
  due timestamptz not null default now(),
  stability double precision not null default 0,
  difficulty double precision not null default 0,
  elapsed_days integer not null default 0,
  scheduled_days integer not null default 0,
  learning_steps integer not null default 0,
  reps integer not null default 0,
  lapses integer not null default 0,
  state smallint not null default 0,      -- 0 New, 1 Learning, 2 Review, 3 Relearning
  last_review timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index flashcards_due_idx on public.flashcards (user_id, due) where archived_at is null;
create index flashcards_chapter_idx on public.flashcards (chapter_id);

-- id is generated on the device so offline reviews can be retried without duplicates
create table public.review_logs (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  flashcard_id uuid not null references public.flashcards (id) on delete cascade,
  rating smallint not null check (rating between 1 and 4),   -- 1 Again, 2 Hard, 3 Good, 4 Easy
  state smallint not null,
  due timestamptz not null,
  stability double precision not null,
  difficulty double precision not null,
  elapsed_days integer not null,
  last_elapsed_days integer not null,
  scheduled_days integer not null,
  learning_steps integer not null default 0,
  reviewed_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index review_logs_card_idx on public.review_logs (flashcard_id, reviewed_at);

-- ---------------------------------------------------------------------------
-- Question bank, attempts and mistake log
-- ---------------------------------------------------------------------------
create table public.questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  chapter_id uuid not null references public.chapters (id) on delete cascade,
  topic_id uuid references public.topics (id) on delete set null,
  question text not null,        -- Markdown-ish text with $inline$ and $$block$$ LaTeX
  solution text not null default '',
  marks numeric(5, 1),
  source text,                   -- e.g. "Past paper 2024 Q3"
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index questions_chapter_idx on public.questions (chapter_id, created_at);

create table public.question_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete cascade,
  correct boolean not null,
  answer text,
  created_at timestamptz not null default now()
);
create index question_attempts_q_idx on public.question_attempts (question_id, created_at);

-- One row per question that has ever been answered wrong.
-- Open while resolved_at is null; resolved after 3 correct answers in a row.
create table public.mistakes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete cascade,
  wrong_count integer not null default 1,
  correct_streak integer not null default 0,
  last_answer text,
  due_at timestamptz not null default now(),
  last_wrong_at timestamptz not null default now(),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (question_id)
);
create index mistakes_open_idx on public.mistakes (user_id, due_at) where resolved_at is null;

-- Maintain the mistake log from attempts. Runs as the inserting user, so RLS still applies.
create or replace function public.apply_attempt_to_mistakes()
returns trigger language plpgsql as $$
declare
  m public.mistakes%rowtype;
begin
  select * into m from public.mistakes where question_id = new.question_id;

  if not new.correct then
    insert into public.mistakes (user_id, question_id, last_answer, due_at, last_wrong_at)
    values (new.user_id, new.question_id, new.answer, now(), now())
    on conflict (question_id) do update
      set wrong_count = public.mistakes.wrong_count + 1,
          correct_streak = 0,
          last_answer = excluded.last_answer,
          due_at = now(),
          last_wrong_at = now(),
          resolved_at = null;
  elsif found and m.resolved_at is null then
    -- correct answer on an open mistake: space it out, resolve on the 3rd in a row
    update public.mistakes
      set correct_streak = m.correct_streak + 1,
          due_at = now() + case m.correct_streak + 1 when 1 then interval '1 day' else interval '3 days' end,
          resolved_at = case when m.correct_streak + 1 >= 3 then now() else null end
      where id = m.id;
  end if;
  return new;
end $$;

create trigger question_attempts_mistakes
after insert on public.question_attempts
for each row execute function public.apply_attempt_to_mistakes();

-- ---------------------------------------------------------------------------
-- Study sessions (Pomodoro log)
-- ---------------------------------------------------------------------------
create table public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  unit_id uuid references public.units (id) on delete set null,
  chapter_id uuid references public.chapters (id) on delete set null,
  mode text not null default 'pomodoro',      -- '25/5', '50/10', 'custom'
  focus_minutes integer not null check (focus_minutes >= 0),
  started_at timestamptz not null,
  ended_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index study_sessions_user_idx on public.study_sessions (user_id, started_at desc);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
create trigger units_updated before update on public.units for each row execute function public.set_updated_at();
create trigger chapters_updated before update on public.chapters for each row execute function public.set_updated_at();
create trigger topics_updated before update on public.topics for each row execute function public.set_updated_at();
create trigger flashcards_updated before update on public.flashcards for each row execute function public.set_updated_at();
create trigger questions_updated before update on public.questions for each row execute function public.set_updated_at();
create trigger settings_updated before update on public.settings for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Cross-table ownership checks: children must point at the same user's parent
-- ---------------------------------------------------------------------------
create or replace function public.owns_unit(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.units where id = u and user_id = (select auth.uid()))
$$;
create or replace function public.owns_chapter(c uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.chapters where id = c and user_id = (select auth.uid()))
$$;
create or replace function public.owns_question(q uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.questions where id = q and user_id = (select auth.uid()))
$$;
create or replace function public.owns_flashcard(f uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.flashcards where id = f and user_id = (select auth.uid()))
$$;

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------
alter table public.settings enable row level security;
alter table public.units enable row level security;
alter table public.unit_cats enable row level security;
alter table public.chapters enable row level security;
alter table public.topics enable row level security;
alter table public.files enable row level security;
alter table public.flashcards enable row level security;
alter table public.review_logs enable row level security;
alter table public.questions enable row level security;
alter table public.question_attempts enable row level security;
alter table public.mistakes enable row level security;
alter table public.study_sessions enable row level security;

create policy "own settings" on public.settings for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "own units" on public.units for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "own cats" on public.unit_cats for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.owns_unit(unit_id));

create policy "own chapters" on public.chapters for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.owns_unit(unit_id));

create policy "own topics" on public.topics for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.owns_chapter(chapter_id));

create policy "own files" on public.files for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid()) and public.owns_unit(unit_id)
    and (chapter_id is null or public.owns_chapter(chapter_id))
  );

create policy "own flashcards" on public.flashcards for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.owns_chapter(chapter_id));

create policy "own review logs" on public.review_logs for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.owns_flashcard(flashcard_id));

create policy "own questions" on public.questions for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.owns_chapter(chapter_id));

create policy "own attempts" on public.question_attempts for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.owns_question(question_id));

create policy "own mistakes" on public.mistakes for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.owns_question(question_id));

create policy "own sessions" on public.study_sessions for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (unit_id is null or public.owns_unit(unit_id))
    and (chapter_id is null or public.owns_chapter(chapter_id))
  );

-- ---------------------------------------------------------------------------
-- Storage: private bucket, each user only touches "<their uid>/..."
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('study-files', 'study-files', false)
on conflict (id) do nothing;

create policy "own study files read" on storage.objects for select to authenticated
  using (bucket_id = 'study-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own study files insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'study-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own study files update" on storage.objects for update to authenticated
  using (bucket_id = 'study-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own study files delete" on storage.objects for delete to authenticated
  using (bucket_id = 'study-files' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------------------------------------------------------------------------
-- Seed: the 8 units + settings row for every new account
-- ---------------------------------------------------------------------------
create or replace function public.seed_user(uid uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.settings (user_id) values (uid) on conflict do nothing;

  if not exists (select 1 from public.units where user_id = uid) then
    insert into public.units (user_id, name, colour, position) values
      (uid, 'Probability',            '#6366f1', 0),
      (uid, 'Advanced Calculus',      '#0ea5e9', 1),
      (uid, 'Differential Equations', '#14b8a6', 2),
      (uid, 'Corporate Finance',      '#22c55e', 3),
      (uid, 'Financial Reporting',    '#eab308', 4),
      (uid, 'Macroeconomics',         '#f97316', 5),
      (uid, 'Business Law',           '#ef4444', 6),
      (uid, 'Communication Skills',   '#d946ef', 7);
  end if;
end $$;
revoke all on function public.seed_user(uuid) from public, anon, authenticated;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.seed_user(new.id);
  return new;
end $$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Seed any accounts that existed before this migration
select public.seed_user(id) from auth.users;
