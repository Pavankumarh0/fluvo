# Bolra — AI interview speaking practice

Short, AI-powered mock interviews for first-time job seekers. Users answer real interview
questions **out loud**, see a transcript, and get specific feedback on grammar, fluency,
clarity, structure and relevance, plus a stronger version of their own answer. Then they
retry and compare.

### Two practice modes

- **Interview mode (default):** a phone call with **Asha**, an illustrated interviewer.
  - You tap the green call button once. After that, the mic stays open for the whole
    call and there are no buttons between turns.
  - She asks each question aloud, with captions. When you pause (about 0.7 s once
    you've given a real answer, 1.2 s early in an answer) she says a short beat
    ("Okay.") straight away, then replies to **what you actually said**.
  - **Adaptive follow-ups.** No model is trained: OpenAI is the interviewer's brain at
    run time. After each answer the server (`src/server/services/conversation.ts`)
    sends the conversation so far to OpenAI with a strict JSON schema. It returns a
    short reaction to your latest answer and decides whether to dig deeper, for example
    "You said you handled an angry customer. What did you say first?", or to move to
    the next planned topic. Follow-ups are capped per topic (2 for interviews of 3 or
    fewer topics, otherwise 1). They are stored on the session, so they're scored and
    shown in the summary like any other question. The reply is idempotent per answer.
    If it fails or takes longer than 15 s, the call continues with the planned script.
  - Measured turn time on the server: speech-to-text about 1.1–2.2 s, reply about
    1.1–1.5 s, and her reaction's voice about 0.8–1.1 s. The browser fetches the next
    question's audio (cached) while the reaction plays.
  - If you start talking over her, she stops. During her reaction, that means you
    carry on with the same answer. During a question, you start answering early.
  - Very short answers get "Could you tell me a little more?" and the recording
    continues. A long silence gets "Take your time."
  - Call controls: mute, end call, "I'm done" and "Ask that again".
  - Answers upload and are scored in the background, and feedback appears right after
    the call.
  - Her lines come from a fixed allowlist in `src/config/interviewer.ts`. The server
    builds the text and caches the audio, which is shared across users. The voice
    activity engine is in `src/hooks/use-call-audio.ts`.
- **Coach mode:** tap to record, listen back, then get feedback after each answer.
  Choose it from the interview start screen, or open any question from the summary.

### Share cards and referrals

- **Score card.** After a call, **Share my score card** creates a public `/share/{id}` page
  and a 1200×630 image (`/share/{id}/card`, also used as the Open Graph image). It shows only
  the score, the role and the number of answers: no name, no answers, no transcript. Share
  pages are `noindex`. The native share sheet attaches the image where supported, and a
  WhatsApp button is always available.
- **Invite friends.** Every user gets a 6-character code (`/?ref=CODE`). The code is captured on
  the public pages and claimed after sign-up, within 14 days of creating the account. When the
  friend finishes a first call with at least one answer, the inviter gets 3 bonus calls and
  the friend gets 2. Rewards are capped at 10 friends per inviter, and self-referral is
  blocked. Bonus calls are used only after the daily free calls run out. Values are in
  `src/config/referral.ts`.

### Motion and social proof

- The landing page uses one IntersectionObserver for scroll reveals (`data-reveal`), CSS-only
  loops (marquee, live call demo, bento demos) and count-ups. Everything animates only
  `transform` and `opacity`, and every loop stops under `prefers-reduced-motion`.
- All numbers on the site come from the product itself: question-bank size, roles, scored skills.
  Add **real** testimonials to `TESTIMONIALS` in `src/config/site.ts` (with the student's
  permission). The section stays hidden while that list is empty. Never invent quotes, ratings
  or user counts.

### App layout

- **Phones:** the app layout with a bottom tab bar.
- **Desktop (≥ 768 px):** a fixed left sidebar (Start practice, Home, History, Progress,
  Profile) and wider content. Home uses two columns on large screens.
- The practice call is always full-screen and focused.

### Marketing website and SEO

- `/` is a static landing page in `src/app/(site)`. It doesn't load Firebase.
- `/interview-practice` and `/interview-practice/{customer-support,sales,bpo,it-fresher,freshers}` are
  role landing pages built from the seed questions, with FAQ and breadcrumb JSON-LD.
- `/privacy` and `/terms` are plain-language pages. Have a lawyer review them before launch.
- `sitemap.xml`, `robots.txt`, canonical URLs, Open Graph and Twitter cards and generated social
  images (`opengraph-image.tsx`) are all included. App screens are `noindex` and disallowed in robots.
- Set `NEXT_PUBLIC_SITE_URL` to the production domain so canonical URLs point to it.
- Page copy lives in `src/config/site.ts`. Plans and prices live in `src/config/pricing.ts`:
  Free is live (its usage limits come from `src/config/plans.ts`), and paid plans show "Coming soon"
  until payments exist.
- `/pricing` and `/for-colleges` (a page for placement cells; set `NEXT_PUBLIC_SUPPORT_EMAIL` to show the contact button).

> Formerly "Fling", then "Fluvoca". See [docs/NAMING.md](docs/NAMING.md) for the naming review.

---

## Quick start

```bash
npm install
cp .env.example .env.local   # already created for you; fill in the keys
npm run dev                  # http://localhost:3000
```

Without keys, the public screens (splash, welcome, sign-in) run and show a clear
**"Setup needed"** notice. `GET /api/health` lists which server integrations are still
missing. It returns names only, never values.

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build && npm start` | Production build and serve |
| `npm test` | Unit tests (audio chunking, retry/backoff, Sarvam error mapping) |
| `npm run test:integration` | **Live** OpenAI and Sarvam calls through the provider modules (small cost; reads `.env.local`) |
| `npm run typecheck` | Generate route types and run the TypeScript check |
| `npm run lint` | ESLint |
| `npm run brand` | Regenerate all logo and icon assets from one geometric definition |

## Configure environment

Every variable is documented in [.env.example](.env.example).

### 1. Firebase (sign-in, database, private audio storage)

1. Create a project at <https://console.firebase.google.com>.
2. **Authentication → Sign-in method:** enable **Google** and **Email/Password**. Under
   **Settings → Authorized domains**, add your deployment domain.
3. **Firestore Database:** create it in production mode.
4. **Storage (optional):** new projects need the Blaze plan for Cloud Storage. Without it,
   leave `FIREBASE_STORAGE_BUCKET` empty. Recordings are then transcribed and discarded,
   so there is no playback in History, and listen-aloud audio is cached in Firestore.
5. **Project settings → General → Your apps → Web app:** copy `apiKey`, `authDomain`,
   `projectId` and `appId` into the `NEXT_PUBLIC_FIREBASE_*` variables.
6. **Project settings → Service accounts → Generate new private key:** copy
   `project_id`, `client_email` and `private_key` into `FIREBASE_PROJECT_ID`,
   `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY`. Keep the `\n` sequences and wrap
   the value in quotes. Set `FIREBASE_STORAGE_BUCKET`, e.g. `your-project.firebasestorage.app`.
7. Deploy the security rules:
   `npx firebase-tools deploy --only firestore:rules,firestore:indexes,storage`

### 2. OpenAI (questions, evaluation, feedback)

Set `OPENAI_API_KEY`. The model defaults to `OPENAI_MODEL=gpt-6-luna`, which costs
$0.10 per 1M input tokens and $0.50 per 1M output tokens and supports structured
outputs. Its availability depends on your API project's access. If it isn't available
to you, set any Responses-API model that supports JSON-schema structured output.

### 3. Sarvam AI (speech-to-text and text-to-speech)

Set `SARVAM_API_KEY`. The defaults are `saaras:v4` for STT (mode `verbatim`, language
auto-detect) and `bulbul:v4-flash` for TTS (speaker `simran_en_customer`, `en-IN`).
TTS speakers are model-specific: v4 IDs look like `name_lang_style`, and v3 names such
as `priya` are rejected by v4.

### 4. Limits and budget

Usage limits work like Claude's. A user's first call opens a usage window of
`LIMIT_WINDOW_HOURS` hours (default 5). Calls, answers and listen-aloud are counted against
that window, and a rolling 7-day cap on calls also applies. Once the window expires, the next
call opens a fresh one.

- Per-plan numbers live in `src/config/plans.ts`: Free and Sprint.
- Bonus calls from referrals are spent only after the window or the week runs out.
- A refused request returns `429 limit_reached` with "Resets in …". The app shows that together
  with an Upgrade button.
- The plan is stored on `users/{uid}.plan` as `{ id, until }`. Only `grantPlan()` in
  `src/server/services/billing.ts` sets it.
- Payments go through **Dodo Payments**, which is the merchant of record and supports UPI and
  cards. To turn them on:
  1. In Dodo, create a one-time product "Interview Sprint" priced at ₹99.
  2. Add a webhook to `https://<domain>/api/webhooks/dodo` for the `payment.succeeded` event.
  3. Set `DODO_PAYMENTS_API_KEY`, `DODO_PAYMENTS_WEBHOOK_SECRET`, `DODO_SPRINT_PRODUCT_ID` and
     `DODO_PAYMENTS_ENVIRONMENT` (`test_mode` or `live_mode`).
- Flow: `/upgrade` calls `POST /api/upgrade/checkout`. The server creates a Dodo checkout
  session and stores `checkouts/{id}` holding the uid, plan and status, then sends the user to
  Dodo. The webhook verifies the Standard Webhooks signature, matches `metadata.checkout_id` and
  grants Sprint once. The return page waits for that confirmation. The browser never sets a
  price or a plan.
- Until those keys are set, `/upgrade` shows "Notify me" instead and records only
  `users/{uid}.upgradeInterest`.

`LIMIT_REQUESTS_PER_MINUTE` is a per-instance burst guard. `GLOBAL_DAILY_BUDGET_USD` is a hard
stop on all AI calls once the day's estimated spend reaches that amount.

## Verification status

| Area | Status |
|---|---|
| UI, navigation, onboarding, design system, logo | Built. The public screens were checked in a browser, and the feedback, transcript and role-card components were previewed. |
| WAV encoding and chunking, retry/backoff, error mapping | Unit-tested (`npm test`). |
| Firebase project `fluvo-interview` | Created. Firestore is in `asia-south1`, and its rules are deployed. Email/Password and Google sign-in are enabled. Admin SDK read/write was verified live. |
| OpenAI evaluation (`gpt-6-luna`, strict JSON schema) | Verified live (`npm run test:integration`). |
| Sarvam TTS (`bulbul:v4-flash`) and STT (`saaras:v4`, a 40 s answer chunked) | Verified live (`npm run test:integration`). |
| Full signed-in flow in the browser | Run in Chrome against a production build, with a test account and synthesised spoken answers. Covered: call, adaptive follow-ups and summary. |
| Live adaptive interview, share card, referrals | Verified live (`npm run test:e2e`, 13 tests). |
| Cloud Storage (recording playback) | Off. It needs the Blaze plan, and the app works without it. |

Suggested first end-to-end test once the keys are in:

1. Sign up with email.
2. Complete onboarding.
3. Start a 3-question HR session.
4. Tap **Hear question** (TTS).
5. Record a 30–60 second answer, play it back, then submit (STT, then evaluation).
6. Read the feedback, choose **Try again**, and compare attempts.
7. Finish the session and check **History** and **Progress**.

---

## Architecture

```
Browser (Next.js client)                    Server (Next.js route handlers, Node)
─────────────────────────                   ────────────────────────────────────
Firebase Auth (sign-in only)  ──ID token──▶ requireUser(): verify token + burst limit
MediaRecorder → 16 kHz mono WAV ──────────▶ /api/answers   validate → store → STT
                                           /api/answers/:id/evaluate  → LLM (JSON schema)
                                           /api/sessions  question pools (cached)
                                           /api/tts       server-built text → cached audio
                                           /api/progress  one aggregate doc read
                                                │
                     ┌──────────────────────────┼──────────────────────────┐
                LlmProvider               SttProvider                 TtsProvider
                (openai.ts)              (sarvam stt)                (sarvam tts)
                     └──────── Firestore + Storage via Admin SDK ──────────┘
```

**Key decisions**

- **The browser uses Firebase for authentication only.** Every Firestore and Storage
  operation goes through authenticated API routes using the Admin SDK. The rules in
  `firestore.rules` and `storage.rules` deny all direct client access. As a result, no
  user can read another user's data, change their scores, or bypass usage limits, even
  with a modified client.
- **Providers are swappable.** `src/server/providers/{llm,stt,tts}` each implement an
  interface, and `providers/index.ts` picks one through `LLM_PROVIDER`, `STT_PROVIDER`
  and `TTS_PROVIDER`. The interview workflow never imports a vendor module directly, and
  every model ID comes from the environment.
- **Long answers are chunked, not truncated.** Sarvam's REST STT accepts up to 30 s of
  audio, and answers can run up to 120 s. The browser encodes each answer as 16 kHz mono
  WAV. The server then splits it into contiguous chunks of 25 s or less, cutting at the
  quietest 200 ms window, transcribes the chunks two at a time, and joins the text in
  order.
- **Evaluation can't be gamed.** The model returns 0–10 rubric scores through a strict
  JSON schema. The server clamps them and computes the overall, language and answer
  scores itself. Language quality (grammar, fluency, clarity) is shown separately from
  answer quality (structure, relevance). The UI states that accent, voice and
  personality are not measured.

**Cost controls**

1. **Short prompts.** Each evaluation sends only the question and transcript, never the
   conversation history.
2. **Shared question pools.** Pools are generated once per role and type, stored in
   `questionBank`, reused by all users and refreshed every 30 days. Hand-written seed
   questions keep practice working if the LLM is unavailable.
3. **Fixed limits.** Sessions have 3 or 5 questions, and the output-token caps are
   configurable.
4. **TTS only on request.** The browser can only ask the server to read a question,
   feedback or example answer; it can never send arbitrary text. Audio is cached in
   Storage under a hash of voice settings plus text, and question audio is shared across
   users.
5. **Idempotent evaluation.** Re-evaluating an answer never costs twice, and there is a
   cap on evaluation retries.
6. **Quotas.** Per-user daily quotas are enforced in Firestore transactions, with an
   in-memory per-minute burst limit and a global daily USD budget. Quota is refunded
   when a failure isn't the user's fault.
7. **Retries only where they help.** Exponential backoff with jitter applies to
   429/5xx responses and honours `Retry-After`. **No retry** on 402 or insufficient
   credits, auth failures or bad input.
8. **Usage logging.** Every call is logged to `usageLog` and `usageDaily` with model,
   units, latency and estimated USD cost. Prompts, transcripts and audio are never
   logged.

**Firestore layout**

```
users/{uid}                              profile (display name only, no email), recentQuestionIds
users/{uid}/sessions/{sid}               role, type, questions[], bestScores, averageScore, status
users/{uid}/sessions/{sid}/attempts/{a}  transcript, duration, wpm, evaluation (embedded, 1:1)
users/{uid}/stats/summary                progress aggregates (counts, score sums, trend, focus counts)
users/{uid}/usage/{yyyy-mm-dd}           quota counters + estimated cost
questionBank/{role}__{hr|role}           shared AI question pools
usageDaily/{date}, usageLog/{id}         cost observability (server only)
ttsCache/{sha256}                        TTS cache when no Storage bucket (server only)
Storage (optional): users/{uid}/answers/{sid}/{a}.wav (private) · tts-cache/{sha256}.mp3
```

**Main source folders**

```
src/config/         brand (configurable name), option sets shared by client and server
src/server/         env, auth, rate limits, usage, prompts, providers, services
src/app/api/        route handlers (validated with zod, every one authenticated)
src/app/(public)/   welcome, sign-in        src/app/onboarding/  onboarding
src/app/(app)/      home, practice setup + room, history, progress, profile
src/components/     design system, logo, feedback view, recorder UI pieces
public/brand/       logo variants, symbol, app icon (SVG)   public/icons/  PWA PNGs
```

## Deployment notes

- **Vercel environment variables.** Copy every variable from `.env.local` into
  Project → Settings → Environment Variables. Then redeploy, because `NEXT_PUBLIC_*`
  values are baked in at build time.
  - For the admin key, the simplest option is `FIREBASE_SERVICE_ACCOUNT`: paste the
    whole service-account JSON file, either raw or base64. It replaces the three
    `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY` values.
  - `FIREBASE_PRIVATE_KEY` also works. Wrapping quotes, literal `\n` and real line
    breaks are all accepted.
- **Check a deployment** by opening `/api/health?deep=1`. It reports any missing
  variables, and it says whether Firestore and Auth accept the admin credentials.
- **Firebase authorized domains.** Add the deployment domain under Authentication →
  Settings → Authorized domains, or Google sign-in will fail there.

- **Node runtime only.** Cache Components requires it.
- **Upload size.** Answers are capped at 120 s, which is about 3.8 MB of WAV, under
  Vercel's 4.5 MB request body limit.
- **Function timeouts.** `maxDuration` is set on the slow routes (answers: 120 s,
  evaluation and TTS: 60 s). Check your platform plan allows these.
- **PWA.** The app installs from the web manifest and icons. There is no offline mode,
  because practice needs the network.
- **Region.** `vercel.json` pins functions to `bom1` (Mumbai), next to Firestore
  (`asia-south1`) and Sarvam, so each interview turn avoids cross-continent round trips.
- **Burst limiter scope.** The per-minute limiter is per server instance. Durable limits
  live in Firestore.
