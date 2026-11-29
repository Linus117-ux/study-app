# Study — Units, Focus & Practice (Phase 1)

A personal study app for one student (BBS Financial Engineering), built as an installable PWA for laptop and Android phone.

**Phase 1 covers:** units → chapters → topics, file uploads, FSRS flashcards with offline review, a question bank with KaTeX maths, an automatic mistake log, a Pomodoro timer that logs study minutes, and a home screen with due reviews and exam countdowns. There are no AI features yet.

Stack: Next.js 16 (App Router, TypeScript), Tailwind CSS v4, Supabase (Postgres, Auth, Storage), `ts-fsrs`, KaTeX, IndexedDB (`idb`) and a hand-written service worker.

---

## Features

| Area | What it does |
| --- | --- |
| **Units** | Seeded with 8 units. You can add, rename, reorder (↑/↓) and archive/restore them. Each unit stores a code, lecturer, colour, credit weight, exam date, semester and any number of CAT dates. |
| **Chapters & topics** | Add, rename, reorder and archive. Each chapter has a status: not started / learning / revising / mastered. |
| **Files** | Upload any file type to a unit, optionally filed under a chapter, or save a link. Images, PDFs, audio, video, text/CSV and YouTube links preview in the app; other types open or download. The per-file size limit is set in Settings. |
| **Flashcards** | Per-chapter cards with FSRS scheduling and a daily review queue across all units. Reviews work offline and sync later. Shortcuts: <kbd>Space</kbd> shows the answer, <kbd>1</kbd>–<kbd>4</kbd> rate it. |
| **Question bank** | Each question has a worked solution, marks and a source (e.g. "Past paper 2024 Q3"). Maths renders with KaTeX. |
| **Mistake log** | Marking an answer "Got it wrong" adds it to the log automatically. It comes back until you get it right **3 times in a row**: it is due again at once, then after 1 day, then after 3 days. A wrong answer resets the streak. |
| **Pomodoro** | 25/5, 50/10 or custom lengths. Focus minutes are logged to a unit and chapter. The timer survives reloads and the phone sleeping, and it works offline. |
| **Home** | Big **Start session** button, cards due, mistakes due, minutes studied today, and countdowns to each unit's next CAT or exam. |
| **App** | Installable PWA, mobile-first bottom tabs (every main action is within 2 taps), dark mode (system/light/dark), email + password login. |

### Offline
- **Flashcard review** works fully offline. Cards are copied to IndexedDB each time the Review screen opens online. Each review is saved on the device with a device-generated id and uploaded when the connection returns, so retries never create duplicates. A card's state is only overwritten by a newer review.
- **Timer** works offline; its sessions are queued the same way.
- Other screens show the last version you opened, or an "You're offline" page.

---

## Folder structure

```
supabase/
  config.jsonc                     local Supabase settings (Docker)
  migrations/20261129000000_phase1_core.sql   schema, RLS, storage bucket, seed trigger
public/
  sw.js                            service worker (app shell + offline pages)
  icons/                           PWA icons
src/
  proxy.ts                         session refresh + redirect to /login (Next 16 "proxy" = middleware)
  app/
    page.tsx                       Home
    units/ , units/[id]/           unit list, unit detail (details, CATs, chapters, files)
    chapters/[id]/                 chapter: cards · questions · topics · files tabs
    review/                        FSRS review (client-only, offline)
    practice/                      chapter question practice / mistake practice
    mistakes/                      mistake log
    timer/                         Pomodoro
    files/[id]/                    file preview
    settings/ , login/ , offline/ , auth/callback/
    manifest.ts                    PWA manifest
  components/                      UI (OrderedList, FileManager, ReviewSession, Timer, …)
  lib/
    supabase/{client,server,env}.ts
    database.types.ts              generated from the schema (npm run db:types)
    fsrs.ts  offline.ts  math.ts  dates.ts  files.ts  request.ts  types.ts
```

### Database (all tables have `user_id` + row-level security)

| Table | Purpose |
| --- | --- |
| `settings` | Max upload size (MB) and custom Pomodoro lengths, one row per user |
| `units` | Name, code, lecturer, colour, credit weight, exam date, semester, position, archived_at |
| `unit_cats` | CAT dates per unit |
| `chapters` | Title, status, position, archived_at |
| `topics` | Title, position, archived_at |
| `files` | `kind` = file (Storage path, mime, size) or link (url), with unit and optional chapter |
| `flashcards` | Front/back plus the FSRS state (due, stability, difficulty, reps, lapses, state, …) |
| `review_logs` | One row per review; the id is generated on the device |
| `questions` | Question, worked solution, marks, source |
| `question_attempts` | Every self-marked attempt. An insert trigger updates `mistakes` |
| `mistakes` | Open/resolved mistakes with wrong count, correct streak and next due time |
| `study_sessions` | Logged focus blocks (minutes, unit, chapter, start/end) |

Storage: a private bucket `study-files`. Each user can only read and write under `<their user id>/…`.
A trigger on `auth.users` seeds the 8 units and a settings row for every new account.

---

## Local development

Requirements: Node 20+, Docker (for local Supabase).

```bash
npm install
npm run db:start            # starts Postgres/Auth/Storage in Docker and applies the migration
cp .env.example .env.local  # then paste the URL + publishable key printed by db:start
npm run dev                 # http://localhost:3000
```

Open the app, choose **Create your account**, and sign up. Local Supabase does not require email confirmation.

Useful scripts:

| Script | |
| --- | --- |
| `npm run db:reset` | Recreate the local DB from migrations (wipes local data) |
| `npm run db:types` | Regenerate `src/lib/database.types.ts` after schema changes |
| `npm run typecheck` / `npm run lint` | Checks |
| `npm run build && npm start` | Production build. The service worker only registers in production |

### Environment variables

| Variable | Where to find it |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase dashboard → Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Same page → **Publishable** key (`sb_publishable_…`). The legacy `anon` key also works: set `NEXT_PUBLIC_SUPABASE_ANON_KEY` instead. |

Both are safe to expose to the browser because row-level security protects the data. No service-role key is used anywhere.

---

## Hosted Supabase setup

1. Create a project at [supabase.com](https://supabase.com) (the free tier is enough).
2. Apply the schema:
   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```
   Alternatively, paste `supabase/migrations/20261129000000_phase1_core.sql` into the SQL editor and run it.
3. **Authentication → URL Configuration:** set **Site URL** to your Vercel URL (e.g. `https://study-yourname.vercel.app`) and add `https://study-yourname.vercel.app/auth/callback` to the redirect URLs.
4. Sign up once in the deployed app. If email confirmation is on, click the link in the email.
5. **Lock it to just you:** go to Authentication → Sign In / Providers and turn off **Allow new users to sign up**. Your account keeps working and nobody else can register.
6. **File size:** the free plan caps uploads at 50 MB per file (Storage → Settings). The in-app limit (Settings → Max size per uploaded file) is checked before uploading. Keep it at or below the project limit.

## Deploy to Vercel

1. Push this folder to a GitHub repository.
2. In [Vercel](https://vercel.com/new), import the repository. The framework preset is detected as Next.js, and the default build settings work as-is.
3. Under **Environment Variables**, add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for Production (and Preview if you use it).
4. Deploy. Then put the deployed URL into Supabase's Site URL and redirect URLs (step 3 above).

## Install as an app

- **Android (Chrome):** open the site → ⋮ menu → **Add to Home screen / Install app**.
- **Laptop (Chrome/Edge):** use the install icon in the address bar.

After you sign in, the app saves Home, Review and Timer for offline use. Open **Review** once while online so your cards are copied to the device.

---

## Notes and limits (Phase 1)
- Reorder uses ↑/↓ buttons rather than drag-and-drop, which is more reliable on phones.
- Chapter status is set by hand. Automatic status from quiz results comes in a later phase.
- The mistake log covers question-bank answers. Flashcards you fail ("Again") are already rescheduled by FSRS, so they are not added to the mistake log as well.
- Files upload directly from the browser to Supabase Storage. There is no background processing or compression yet; that comes with Phase 3's file pipeline.
- `next.config.ts` turns `partialPrefetching` off on purpose. With it on, prefetched pages carry per-user data that can be stale right after an edit.
