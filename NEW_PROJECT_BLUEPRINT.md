# Private Couple Web App — New Project Blueprint & Starter Reference

> **Purpose:** Self-contained blueprint for building a brand-new, private 2-person web app from scratch — preserving every proven technical pattern, architecture decision, and bug-fix lesson from the previous build, while starting 100% fresh on branding, visual design, colors, copy, database, and repository.

---

## ⚠️ Mandatory Rules for the AI Coding Agent

Before writing any application code, you MUST:

1. **Interview first, build second.** Ask focused questions in small logical batches (2–4 questions per message, never a giant wall of 20 questions) and wait for answers before designing or coding.
2. **Never invent personal facts, names, dates, inside jokes, or memories.** All relationship-specific copy must come directly from the owner. Keep Arabic UI/content in natural **Egyptian Colloquial (عامية مصرية)** unless the owner asks otherwise.
3. **Design System & Skeleton first.** Finalize the visual direction, color palette, typography, layout style, and landing/dashboard skeleton and get owner approval before building out individual sections.
4. **Step-by-step non-developer guidance.** When manual steps are required (GitHub repo creation, Supabase project creation, SQL Editor execution, Vercel deployment, Environment Variables), provide exact numbered click-by-click instructions and wait for confirmation.
5. **No `noindex` compromise:** Always set `robots: { index: false, follow: false }` in Next.js metadata and include `public/robots.txt` (`User-agent: *\nDisallow: /`).

---

## 1. Recommended Tech Stack (100% Free Tier)

- **Framework:** Next.js (App Router, TypeScript, React 18) — full-stack (Frontend + API Routes + Middleware in one repo).
- **Hosting & Cron:** Vercel (Hobby / Free Tier) + `vercel.json` daily cron hitting `/api/keepalive`.
- **Database, Realtime & Storage:** Supabase (Free Tier — Postgres + Realtime Broadcast/Presence/Postgres Changes + Storage bucket `gallery`).
- **Styling & Icons:** Tailwind CSS + `lucide-react`.
- **Animations & Physics:** `framer-motion` (UI transitions), `gsap` (timeline/scroll sequences), `matter-js` (physics mini-games), `canvas-confetti` (celebrations).
- **Media & Maps:**
  - `heic2any` + HTML5 Canvas WebP compression (max 1920px, ~0.82 quality) to handle iPhone/Android HEIC photos, shrink files to ~150–250KB, and strip EXIF/GPS metadata for privacy before upload.
  - `leaflet` + OpenStreetMap (free interactive map, zero API key needed).
  - Jikan / Kitsu / TVMaze public APIs (free movie/anime/series poster & metadata search via `/api/cinema/search`).
- **Avatars (optional):** DiceBear SVG avatars if real photos aren't used for profile badges/game pieces.

---

## 2. Core Architecture & Lessons Learned (Do Not Repeat Past Bugs)

### A. Single Source of Truth (No Code + DB Duplication)
- **Never** hardcode starter content arrays in `constants.ts` and merge them with Supabase rows — that caused duplicate rendering bugs and confusing edits.
- **Supabase is the sole source of truth** for all user-editable content sections. Empty tables simply render an empty state with an "Add" CTA.
- Keep `src/lib/constants.ts` strictly for **global configuration** (`APP_CONFIG`: app name, tagline, start date, `user1` (`p1`) and `user2` (`p2`) display names/emojis/colors/avatars). Never hardcode partner names across 30 components — always resolve via `getPartnerProfile(persona)` / `getOtherPartnerProfile(persona)`.

### B. Reliable Auth Gate & Zero Loading-Screen Hangs
- **Server-side route protection (`src/middleware.ts`):**
  - Matcher: `['/', '/dashboard/:path*']`.
  - Checks `auth_session === 'true'` cookie server-side.
  - Unauthenticated requests to `/dashboard/*` redirect to `/`.
  - Authenticated requests to `/` redirect to `/dashboard`.
- **Verification API (`/api/auth/verify`):**
  - Reads `SITE_PASSWORD` / `NEXT_PUBLIC_START_DATE` from environment variables (never hardcode passwords/dates in client or server code).
  - Supports flexible date digit formats (DDMMYYYY, MMDDYYYY, YYYYMMDD, short DDMM) + exact match.
  - In-memory rate limit: 5-minute lock after 3 failed attempts.
- **Client-side defensive navigation (critical fix from real mobile/in-app browser bugs):**
  - Always put a safety timeout (e.g. `1200ms`) on any initial `isChecking` spinner so the landing page can NEVER stay stuck on a loading screen.
  - Wrap every `localStorage.setItem/getItem`, `document.cookie`, and `confetti()` call in individual `try/catch` blocks (Safari Private Browsing and WhatsApp/Instagram in-app browsers can throw `QuotaExceededError` or block storage/canvas).
  - Always pair `router.push`/`router.replace` with a `window.location.replace('/dashboard')` fallback if the pathname hasn't changed after ~300–1800ms.
  - On `/` mount, if `localStorage` has auth/persona but cookies were dropped, sync `auth_session=true` and `persona` cookies before redirecting to `/dashboard` so `middleware.ts` doesn't bounce back to `/` in a loop.

### C. Realtime Sync & Multiplayer Reliability
- **Shared Presence Singleton (`useSitePresence`):**
  - Supabase returns the same channel object if two components on the same page call `supabase.channel('game:site-presence')`. Calling `.on('presence', ...)` twice crashes with `"cannot add presence callbacks after subscribe"`.
  - Keep a single module-level singleton channel with listener `Set` + refcount so `Navbar` and `Dashboard` share live partner status + current section badge cleanly.
- **Mobile Background/Lock-Screen Recovery:**
  - WebSockets silently drop when phones lock or switch apps.
  - Both `useCommunityCollection` (CRUD + `postgres_changes`) and `useGameChannel` (Broadcast + Presence) must re-fetch/re-track on `visibilitychange` (`visible`), `focus`, and `pageshow`, plus run a lightweight 4-second channel state health check (`closed` / `errored` -> recreate channel).
- **Multiplayer Fairness & Ordering:**
  - Always store game state by fixed player keys (`'p1'` / `'p2'`), never relative `"me"` / `"other"`, so both screens compute identical winners (especially in simultaneous games like Reaction Duel and Rock-Paper-Scissors).
  - Include monotonic sequence numbers (`seq`) on board-state broadcasts so out-of-order packets never overwrite newer moves.
  - Support `request_sync` when a player reloads mid-game so the connected partner replies with the current board/turn/score.
  - Guard `localStorage` hydration in Next.js: always initialize React state with server-safe defaults (`0`, `'wheel'`, etc.) and load saved scores inside `useEffect` to prevent hydration mismatch resets.

### D. Privacy-Safe Media Uploads (`/api/upload`)
- Never expose `SUPABASE_SERVICE_ROLE_KEY` in client code or `NEXT_PUBLIC_*` env vars.
- Client compresses to WebP via `<canvas>` (which strips EXIF/GPS metadata) and converts HEIC via `heic2any` with a 12s timeout guard.
- Server `/api/upload` checks `auth_session === 'true'` and valid `persona` (`'p1' | 'p2'`), validates static image MIME types (`webp`, `jpeg`, `png`, `avif` — excludes `gif` since canvas doesn't strip metadata), enforces 10MB max, generates `randomUUID()` filenames (`upsert: false`), and uploads to Supabase Storage bucket `gallery`.

### E. Prevent Supabase Free-Tier Sleep
- Include `/api/keepalive` (`export const dynamic = 'force-dynamic'`) touching a lightweight table (`select('id').limit(1)`), triggered daily by `vercel.json` cron (`"0 12 * * *"`).

---

## 3. Feature Modules Inventory (Choose What to Keep or Reinvent)

Use this menu when deciding the scope of the new site:

1. **Auth & Landing Experience:** Password/date keypad modal + Partner selector (`p1` / `p2`) + live relationship day/hour/second counter.
2. **Dashboard Home:** Live partner presence badge per section card ("Partner is here now") + greeting & day counter.
3. **Timeline / Story (`timeline_events`):** Chronological milestones with custom Arabic/English date parser (`dateUtils.ts`), optional photo, place tag, quote, and GSAP card animations.
4. **Photo Gallery (`gallery_images` + Storage `gallery`):** Mobile-first 1-tap upload, WebP + HEIC conversion, lightbox viewer, caption/date editing.
5. **Places & Interactive Map (`memory_places`):** Saved spots + dream destinations with Leaflet map toggle and coordinate picker modal.
6. **Watchlist / Cinema (`watched_media`):** Search movies/anime/series via `/api/cinema/search`, dual partner ratings (`rating_p1` / `rating_p2`), watchlist vs watched queue, quotes & notes.
7. **Daily Question & Weekly Memory Quiz (`quiz_questions`, `daily_answers`, `daily_questions_bank`, `daily_answer_decoys`):** One daily question per day of year (365-day cycle); once both partners answer, past answers auto-convert into weekly multiple-choice memory quiz questions using seeded deterministic shuffling.
8. **Time Capsule / Vault (`future_messages`):** Future-dated messages locked client-side until `unlock_date <= today`, with optional hint.
9. **Bucket List (`bucket_list`):** Categorized shared goals with completion tracking and confetti.
10. **Love Reasons (`love_reasons`):** Interactive reason cards with live sync.
11. **Private Dictionary (`dictionary_entries`):** Shared inside words/terms with meaning & usage example.
12. **Letter & Next Chapter:** Dedicated interactive letter reveal + teaser page for future life milestones.
13. **Live 2-Player Games Hub (`/dashboard/games` + `/soccer-pool`):**
    - Fortune Wheel (truths/challenges + synced dual answers)
    - XO Duel (5×5, 4-in-a-row)
    - Rock-Paper-Scissors Showdown (with secret moves & 3-2-1 reveal)
    - Live Duo Drawing & Guessing (HTML5 canvas stroke batching + manual/auto guess approval)
    - Speed Reaction Duel (random delay + early-foul detection)
    - Connect 4 (6×7 gravity board)
    - Memory Match (synced card flips)
    - Soccer Pool (`matter-js` 2D physics flick-carrom game persisted in `game_sessions`)

---

## 4. Clean Database Schema Template (Supabase Postgres)

Run once in a **brand-new** Supabase project's **SQL Editor**:

```sql
create table if not exists public.timeline_events (
  id uuid primary key default gen_random_uuid(),
  date text not null,
  title text not null,
  description text not null,
  tag text,
  image_url text,
  place_name text,
  place_category text,
  letter_quote text,
  dict_term text,
  dict_meaning text,
  added_by text,
  created_at timestamptz default now()
);

create table if not exists public.dictionary_entries (
  id uuid primary key default gen_random_uuid(),
  term text not null,
  meaning text not null,
  example text,
  author text,
  added_by text,
  created_at timestamptz default now()
);

create table if not exists public.love_reasons (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  icon text,
  added_by text,
  created_at timestamptz default now()
);

create table if not exists public.bucket_list (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text,
  icon text,
  is_completed boolean default false,
  completed_by text,
  completed_date text,
  added_by text,
  created_at timestamptz default now()
);

create table if not exists public.memory_places (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text,
  date text,
  description text,
  icon text,
  lat double precision,
  lng double precision,
  added_by text,
  created_at timestamptz default now()
);

create table if not exists public.future_messages (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  unlock_date date not null,
  hint text,
  added_by text,
  created_at timestamptz default now()
);

create table if not exists public.watched_media (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  type text not null,
  poster text,
  watched_date text,
  rating_p1 int,
  rating_p2 int,
  quote text,
  note text,
  status text default 'watched',
  added_by text,
  created_at timestamptz default now()
);

create table if not exists public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  options jsonb not null,
  correct_answer int not null default 0,
  hint text,
  added_by text,
  created_at timestamptz default now()
);

create table if not exists public.daily_answers (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  answer_date date not null,
  added_by text,
  created_at timestamptz default now()
);

create table if not exists public.gallery_images (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  title text,
  date text,
  caption text,
  added_by text,
  created_at timestamptz default now()
);

create table if not exists public.game_sessions (
  id text primary key,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);

-- Enable RLS + permissive policy for 2-person private site
do $$
declare
  t text;
begin
  foreach t in array array[
    'love_reasons', 'dictionary_entries', 'timeline_events', 'watched_media',
    'future_messages', 'memory_places', 'bucket_list', 'quiz_questions',
    'daily_answers', 'gallery_images', 'game_sessions'
  ]
  loop
    execute format('alter table public.%I enable row level security;', t);
    execute format('drop policy if exists "allow all %I" on public.%I;', t, t);
    execute format('create policy "allow all %I" on public.%I for all using (true) with check (true);', t, t);
  end loop;
end $$;

-- Enable Supabase Realtime on shared tables
do $$
declare
  t text;
begin
  foreach t in array array[
    'love_reasons', 'dictionary_entries', 'timeline_events', 'watched_media',
    'future_messages', 'memory_places', 'bucket_list', 'quiz_questions',
    'daily_answers', 'gallery_images'
  ]
  loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I;', t);
    end if;
  end loop;
end $$;
```

---

## 5. Required Environment Variables (`.env.local` & Vercel)

```env
SITE_PASSWORD="DD/MM/YYYY"
NEXT_PUBLIC_START_DATE="YYYY-MM-DD"
SESSION_SECRET="replace-with-random-32-plus-char-secret"
NEXT_PUBLIC_SUPABASE_URL="https://your-new-project.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-new-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-new-service-role-key"
```

---

## 6. Kickoff Prompt (انسخه وابدأ بيه المشروع الجديد)

```text
عاوزين نبني موقع خاص جديد من الصفر ليا ولشريكتي (Private 2-Person Web App).
اقرأ ملف `NEW_PROJECT_BLUEPRINT.md` بالكامل الأول والتزم بكل القواعد المعمارية والدروس المستفادة فيه (خصوصاً: الـ Auth Gate والـ middleware، الـ Realtime singleton، التعامل مع الموبايل/HEIC/WebP، وعدم افتراض أي أسماء أو تواريخ أو تصميم من عندك).

متبدأش تكتب كود دلوقتي خالص!
ابدأ بأنك تسألني أسئلة قصيرة ومركزة على دفعات عشان نحدد:
1. اسم المشروع الجديد، أسماءنا وإيموجي/ثيم كل طرف، وتاريخ البداية وباسورد الدخول.
2. الشكل والستايل الجديد بالكامل (Visual Direction، الألوان، الخطوط، المود العام، شكل شاشة الدخول والـ Dashboard).
3. الأقسام والألعاب اللي حابب نختارها من القائمة أو نضيف أفكار جديدة مكانها.

وبعد ما نتفق على التصميم والهيكل، نبدأ نبني الـ Design System والـ Skeleton الأول، وبعدين نجهز الـ Repo الجديد و Supabase و Vercel خطوة بخطوة.
```
