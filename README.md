# Study — Units, Focus & Creator Tools

A personal study app for one student (BBS Financial Engineering). It plans revision for all 8 units, turns uploaded files into practice, and limits distractions and channel work. It has three parts:

| Part | Folder | What it is |
| --- | --- | --- |
| **Web app (PWA)** | `src/`, `supabase/` | Next.js 16 + Supabase. Install it on a laptop or phone from the browser. |
| **Chrome extension** | `extension/` | Blocks distracting sites on the laptop during focus sessions, outside channel windows and at bedtime. |
| **Android app** | `mobile/` | Expo app: the web app in a WebView, plus a native module that blocks apps, turns on Do Not Disturb, runs the phone-down challenge and adds a home-screen widget. |

Core rule: **study goals come first; channel and free time unlock after them.**

---

## Features by phase

### Phase 1 — Core
- **Units → chapters → topics**: add, rename, reorder and archive each level. Each unit has a code, lecturer, colour, credits, CAT dates and an exam date; the 8 units are seeded.
- **Files**: upload any file (or save a link) to a unit or chapter, with in-app previews.
- **Flashcards**: FSRS scheduling, a daily review queue, and offline review that syncs later.
- **Question bank** with KaTeX maths and worked solutions.
- **Mistake log**: a wrong answer comes back until you get it right 3 times in a row.
- **Pomodoro timer** (25/5, 50/10 or custom) that logs minutes to a unit and chapter.
- **Home screen**: due reviews, exam countdowns and a big Start button.

### Phase 2 — Plan and track
- **Auto study plan** built from exam/CAT dates, **exam scope** (tick the chapters in the next CAT), credits and mastery. Weak chapters get more slots.
- **Catch-up**: missed sessions are carried into later days. **Start** on a plan item opens the timer, and the logged minutes count towards that item.
- **Mastery %** per chapter, worked out from your flashcards and your latest answers. Chapter status follows your results unless you set it by hand.
- **Progress page**: an all-units overview (readiness, next exam, hours this week), a mastery heatmap, accuracy trends and an 8-week study grid. Streaks, weekly goals, and nudges such as "Business Law not touched in 4 days".
- **Weekly report**: hours by unit, what improved, what is still weak, and next week's focus.
- **Google Calendar**: a private calendar feed of exams, CATs and the plan. In Google Calendar choose *Other calendars → From URL* and paste the link from the Plan page.

### Phase 3 — AI (Claude, runs only when you tap)
- **Read any file**:
  - PDF, Word and PowerPoint text is extracted for free.
  - Photos and scans (handwriting and maths) are read by Claude.
  - Lectures are transcribed by Whisper with timestamps, plus a summary.
- **Make flashcards and exam questions** from a file or pasted notes. You tick what to keep; each item links back to its file, and the original and the cards are shown side by side.
- **"I'm stuck" hints** in three levels (nudge, next step, full solution) and a **photo solver** that saves to the question bank.
- **Syllabus import**: paste a course outline and AI proposes chapters and topics for you to confirm.
- **Explain it back** (Feynman): AI marks the gaps in your explanation.
- **Chat that answers only from your notes.**
- **Full-text search** across everything, including text inside PDFs, images and recordings.
- Every result is cached, so repeating a request costs nothing. Usage and an estimated cost are shown in Settings.

### Import from an AI chat (no API key needed)
**Home → Import from AI chat** (also on each unit and chapter):
1. Pick the unit and chapter (or create a new chapter) and the number of flashcards and questions.
2. **Copy prompt**, open Claude or ChatGPT, attach your notes, paste and send.
3. Paste the JSON reply (or upload a `.json` file), tick what to keep, and **Save**.

The importer copes with code fences and extra text around the JSON, and with multiple-choice answers given as a letter. Multiple-choice questions become tap-to-answer and mark themselves; wrong answers go to the mistake log. Calculation questions keep their step-by-step working as the solution.

### Phase 4 — Unit tools (`/tools`, and **Tools** on each unit)
| Unit | Tools |
| --- | --- |
| All maths units | Random-number practice (wrong answers go to the mistake log), printable LaTeX formula sheets |
| Probability | Binomial/Poisson/normal visualiser with sliders |
| Advanced Calculus | Function grapher with derivative and integral |
| Differential Equations | Step-by-step solvers (2nd-order constant coefficients, 1st-order linear), slope field with Euler table and RK4 |
| Corporate Finance | TVM calculator: NPV/IRR with workings, annuities, bonds (price, YTM, duration), WACC with CAPM |
| Financial Reporting | Journal-entry drills, consolidation workings (goodwill, NCI, group RE), IFRS quick reference |
| Macroeconomics | IS-LM and AD-AS simulators with shiftable curves |
| Business Law | Case briefs (facts, issue, rule, holding) with quiz mode; IRAC essay practice with AI marking |
| Communication Skills | Presentation timer with cues; speech recording with words per minute and filler-word count |

### Phase 5 — Creator side (`/creator`)
- **Channel time budgets**:
  - Channel time stays locked until the daily study goal is met.
  - Research sessions are capped (25 min by default), and there is one news window a day.
  - Same-day news gets a 30-minute priority window, even before the goal.
  - In exam weeks (a CAT or exam within 7 days) you get one short session a day.
- **"Saw something?"** saves a link without opening it. It's on the timer during focus and on the Channel page. On Android you can also use **Share → Study**.
- **Source inbox**:
  - timestamps of moments to clip; each link jumps to its moment
  - the creator to credit and a credit line
  - permission status
- **Pipeline board**: found → clipped → edited → captioned → posted.
- **Templates** for titles, captions, hashtags and descriptions, which fill in the credit line.
- **One posting schedule** for Shorts, TikTok and Reels, and batch-editing days.
- **YouTube stats** (views, subscribers, top clips by type), an upload streak, and channel hours and clips posted in the weekly report.

### Phase 6 — Enforcement
- One server-side rule decides what is blocked right now:
  - **Focus session**: everything on your list is blocked.
  - **Bedtime lock**: everything is blocked, starting earlier in exam weeks.
  - **Channel window**: sites are open.
  - **Free time**: open while you spend earned minutes (1 h study = 15 min by default).
  - **Otherwise** distracting sites and apps are blocked. YouTube Studio is always allowed.
- **Rollout**: Off → Warnings → Hard block (Settings → Blocking). Warnings mode shows a warning with a 5-minute bypass.
- **Lock mode**: stopping a session early means typing a long sentence, and pausing is off.
- **Phone-down challenge**:
  - On the web, leaving the app for more than 20 s breaks the session.
  - In the Android app, lifting the phone breaks it.
- **Focus control page** (`/focus`): the current state, earned minutes and connected devices. A wind-down reminder appears 30 minutes before bedtime.
- **Chrome extension** and **Android app**: see below. Each device uses its own revocable token.

---

## Setup

### 1. Supabase
The schema is in `supabase/migrations/` and is applied in filename order. The hosted project `study-app` already has all of them. For a new project, run `npx supabase link --project-ref <ref>` and then `npx supabase db push`.

In the dashboard:
- **Authentication → URL Configuration**: set the Site URL to your Vercel address, and add `<address>/auth/callback` as a redirect URL.
- **Authentication → Sign In / Providers**: after creating your account, turn off *Allow new users to sign up*.

### 2. Vercel environment variables
| Variable | Needed for | Where to get it |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | everything | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | everything | same page (publishable key) |
| `ANTHROPIC_API_KEY` | Phase 3 AI and IRAC marking | console.anthropic.com → API keys |
| `OPENAI_API_KEY` | lecture transcription (Whisper) | platform.openai.com → API keys |
| `YOUTUBE_API_KEY` | channel stats | Google Cloud Console → enable *YouTube Data API v3* → Credentials → API key |

After adding variables in Vercel, **redeploy** (Deployments → ⋯ → Redeploy). Each AI feature shows a clear message until its key is set, and everything else works without them. Your YouTube channel ID (starting `UC…`) goes in the app's Settings.

AI uses `claude-opus-5-5` with structured outputs. Server-side refusal fallbacks are on, so if a request is declined on safety grounds it is retried on a fallback model.

### 3. Local development
```bash
npm install
npm run db:start            # local Supabase in Docker (applies migrations)
cp .env.example .env.local  # paste the local URL + key; add AI_MOCK=1 for canned AI answers
npm run dev
```
`npm run db:types` regenerates `src/lib/database.types.ts` after schema changes.

---

## Chrome extension (laptop)
1. In the app: **Settings → Devices → Create token**, named e.g. "Laptop Chrome". Copy the token.
2. In Chrome, open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, and choose the `extension/` folder.
3. The extension's settings page opens; if it doesn't, click the extension icon → Settings. Enter your app address (`https://…vercel.app`) and the token, then **Save & test**.

The extension checks every 30 seconds and right when a session ends. Hard-block mode sends blocked sites to a countdown page. Warnings mode offers "Continue anyway (5 min)". The icon badge shows **ON** while blocking.

## Android app (phone)
> **Status: not yet compiled or tested.** The code typechecks, but a full build couldn't finish in the development environment because of unreliable network access to Maven. The website, the PWA and the Chrome extension are fully tested. Without the Android app you still get the timers, lock mode, warnings and "phone-down" (leaving the app) on the phone through the installed PWA; only native app-blocking, Do Not Disturb and the widget need this app.

The app wraps the web app and adds native blocking. Build the APK either way:

- **In the cloud (no Android tools needed)**:
  ```bash
  cd mobile && npm install
  npx eas-cli@latest login
  npx eas-cli@latest build -p android --profile preview
  ```
  Download the APK from the link it prints and install it on the phone. You may need to allow installs from your browser.
- **Locally** (Android SDK 37, NDK 27.1 and JDK 17+):
  ```bash
  cd mobile && npm install && npx expo prebuild -p android
  cd android && ./gradlew assembleRelease
  ```
  The APK is written to `android/app/build/outputs/apk/release/`.

On first launch:
1. Enter the app address and a device token (create one named "Phone" in Settings → Devices).
2. Tap each permission:
   - **App blocking (Accessibility)**: Settings → Accessibility → Installed apps → *Study focus guard* → On. It only sees which app opens.
   - **Usage access**: counts time in distracting apps.
   - **Do Not Disturb access**: turns on DND during focus sessions.
3. Sign in to Study inside the app (the same account).
4. Add the **Study progress** widget from your home screen's widget list.

Blocked Android apps are listed by package name in Settings → Blocking. The defaults cover YouTube, TikTok, Reddit, X, Instagram, Facebook and Snapchat.

---

## Folder structure
```
src/app/            pages: / plan progress review mistakes practice timer focus units chapters files
                    tools creator solve search settings; api/ (ai, plan, calendar, creator, device)
src/components/     UI (ai/, tools/, creator/ …)
src/lib/            supabase clients, planner, stats, fsrs, offline sync, ai/, tools/, creator/
supabase/migrations schema, RLS, functions (one file per phase)
public/sw.js        service worker (offline review, timer, app shell)
extension/          Chrome extension (Manifest V3)
mobile/             Expo Android app; native module in mobile/modules/focus-guard
```

## Notes
- Every table has row-level security. Devices reach only their own user's state through hashed, revocable tokens.
- Free Supabase projects pause after a week without use; restore them from the dashboard.
- Watch time needs YouTube Studio or the YouTube Analytics API (Google sign-in), which an API key can't read, so it isn't shown.
- iPhone app-blocking is not built, as the spec says it isn't needed.
