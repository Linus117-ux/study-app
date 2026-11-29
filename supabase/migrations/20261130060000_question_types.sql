-- Question types for imported study material: multiple choice (auto-marked), short answer, calculation.
alter table public.questions
  add column type text not null default 'open' check (type in ('open', 'mcq', 'short', 'calculation')),
  add column options jsonb,          -- ["option A", "option B", ...] for mcq
  add column answer text,            -- correct option text (mcq) or the final answer
  add column difficulty text check (difficulty in ('easy', 'medium', 'hard'));
