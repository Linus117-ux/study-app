-- Phase 4: formula sheets, law case briefs and IRAC essay practice.

create table public.formulas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  unit_id uuid not null references public.units (id) on delete cascade,
  chapter_id uuid references public.chapters (id) on delete set null,
  title text not null,
  latex text not null,
  note text,
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index formulas_unit_idx on public.formulas (unit_id, position);

create table public.case_briefs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  unit_id uuid not null references public.units (id) on delete cascade,
  chapter_id uuid references public.chapters (id) on delete set null,
  name text not null,              -- e.g. Carlill v Carbolic Smoke Ball Co [1893] 1 QB 256
  facts text not null default '',
  issue text not null default '',
  rule text not null default '',
  holding text not null default '',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index case_briefs_unit_idx on public.case_briefs (unit_id, name);

create table public.irac_answers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  unit_id uuid not null references public.units (id) on delete cascade,
  prompt text not null,
  issue text not null default '',
  rule text not null default '',
  application text not null default '',
  conclusion text not null default '',
  feedback jsonb,
  created_at timestamptz not null default now()
);
create index irac_answers_unit_idx on public.irac_answers (unit_id, created_at desc);

create trigger case_briefs_updated before update on public.case_briefs for each row execute function public.set_updated_at();

alter table public.formulas enable row level security;
alter table public.case_briefs enable row level security;
alter table public.irac_answers enable row level security;

create policy "own formulas" on public.formulas for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.owns_unit(unit_id) and (chapter_id is null or public.owns_chapter(chapter_id)));
create policy "own case briefs" on public.case_briefs for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.owns_unit(unit_id) and (chapter_id is null or public.owns_chapter(chapter_id)));
create policy "own irac answers" on public.irac_answers for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.owns_unit(unit_id));
