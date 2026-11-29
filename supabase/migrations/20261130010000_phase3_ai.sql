-- Phase 3: AI features. Extracted text/transcripts on files, provenance on generated
-- cards and questions, a cache of AI results (with token usage), and full-text search.

alter table public.files
  add column extracted_text text,                 -- PDF/Word/PowerPoint text, OCR of images, or lecture transcript
  add column transcript_segments jsonb,           -- [{start, end, text}] for audio/video
  add column summary text,                        -- AI summary (lectures)
  add column text_source text check (text_source in ('pdf', 'docx', 'pptx', 'text', 'ocr', 'transcript', 'link')),
  add column search tsvector generated always as (
    to_tsvector('english', coalesce(name, '') || ' ' || coalesce(extracted_text, '') || ' ' || coalesce(summary, ''))
  ) stored;
create index files_search_idx on public.files using gin (search);

alter table public.flashcards
  add column source_file_id uuid references public.files (id) on delete set null,
  add column ai_generated boolean not null default false,
  add column search tsvector generated always as (to_tsvector('english', front || ' ' || back)) stored;
create index flashcards_search_idx on public.flashcards using gin (search);
create index flashcards_source_idx on public.flashcards (source_file_id);

alter table public.questions
  add column source_file_id uuid references public.files (id) on delete set null,
  add column ai_generated boolean not null default false,
  add column search tsvector generated always as (to_tsvector('english', question || ' ' || solution || ' ' || coalesce(source, ''))) stored;
create index questions_search_idx on public.questions using gin (search);
create index questions_source_idx on public.questions (source_file_id);

-- Every AI call is cached by a hash of its inputs, so the same request is never paid for twice.
create table public.ai_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null,               -- generate | hint | solve | syllabus | feynman | ocr | summary | chat
  cache_key text not null,
  output jsonb not null,
  model text,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, kind, cache_key)
);
create index ai_results_user_idx on public.ai_results (user_id, created_at desc);
alter table public.ai_results enable row level security;
create policy "own ai results" on public.ai_results for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Search across chapters, cards, questions and files (including text inside PDFs, images and recordings).
create or replace function public.search_all(q text)
returns table (kind text, id uuid, title text, snippet text, chapter_id uuid, unit_id uuid, rank real)
language sql stable set search_path = '' as $$
  with query as (select websearch_to_tsquery('english', q) as tsq)
  select 'card', f.id, left(f.front, 140), left(f.back, 200), f.chapter_id, c.unit_id, ts_rank(f.search, query.tsq)
    from public.flashcards f join public.chapters c on c.id = f.chapter_id, query
    where f.archived_at is null and f.search @@ query.tsq
  union all
  select 'question', x.id, left(x.question, 140), coalesce(x.source, ''), x.chapter_id, c.unit_id, ts_rank(x.search, query.tsq)
    from public.questions x join public.chapters c on c.id = x.chapter_id, query
    where x.archived_at is null and x.search @@ query.tsq
  union all
  select 'file', fl.id, fl.name,
         ts_headline('english', coalesce(fl.extracted_text, fl.summary, ''), query.tsq, 'MaxWords=25, MinWords=8'),
         fl.chapter_id, fl.unit_id, ts_rank(fl.search, query.tsq)
    from public.files fl, query
    where fl.search @@ query.tsq
  union all
  select 'chapter', ch.id, ch.title, '', ch.id, ch.unit_id, 1.0
    from public.chapters ch
    where ch.archived_at is null and ch.title ilike '%' || q || '%'
  order by 7 desc
  limit 60
$$;
revoke execute on function public.search_all(text) from public, anon;
grant execute on function public.search_all(text) to authenticated;
