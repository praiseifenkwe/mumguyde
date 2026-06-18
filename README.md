# MumGuide

Nigerian maternal health mobile app guiding first-time mothers from pregnancy discovery through
their child's first year of vaccinations. Built with Expo (React Native), Supabase, and
HelpMum's open-source AI models on HuggingFace.

---

## Features

- **Pregnancy mode** — weekly baby development cards, WHO 8-contact ANC schedule, danger signs
- **Vaccine mode** — NPHCDA schedule tracking (birth → 15 months), record given vaccines
- **MamaBot AI** — HelpMum's maternal health LLM answering questions in EN/YO/IG/HA
- **Find Care** — nearest primary health centers on OpenStreetMap (no Google billing)
- **Push reminders** — weekly pregnancy tips + vaccine due alerts at 08:00 WAT
- **EPDS** — Edinburgh Postnatal Depression Scale check-in
- **Multilingual** — English, Yoruba, Igbo, Hausa

---

## Tech Stack

| Layer | Choice |
|---|---|
| Mobile | Expo ~56 + Expo Router v4 (file-based routing) |
| Backend | Vercel Serverless Functions (Node 22) |
| Database | Supabase (PostgreSQL + Auth + RLS) |
| AI | HuggingFace Inference API (MamaBot-Llama, Vax-Llama, translator models) |
| Maps | react-native-maps + OpenStreetMap Overpass API |
| State | Zustand |
| i18n | react-i18next (`compatibilityJSON: 'v4'`) |
| Push | Expo Push Notifications |

---

## Monorepo Structure

```
mumguide/
├── mobile/          ← Expo React Native app
├── api/             ← Vercel serverless functions
└── supabase/        ← DB migrations + seed data
```

---

## Getting Started

### 1. Prerequisites

```bash
node >= 22
npm >= 10
npx eas-cli (for builds)
Supabase account + project
HuggingFace account + API key
Vercel account
```

### 2. Clone and install

```bash
git clone https://github.com/YOUR_ORG/mumguide.git
cd mumguide
npm install          # installs all workspaces
```

### 3. Environment variables

Copy `.env.example` to `.env.local` in both `mobile/` and `api/`:

```bash
cp .env.example mobile/.env.local
cp .env.example api/.env.local
```

Fill in the values:

```
# mobile/.env.local
EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJ...
EXPO_PUBLIC_API_BASE_URL=http://localhost:3000   # or your Vercel URL

# api/.env.local
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...
HUGGINGFACE_API_KEY=hf_...
CRON_SECRET=some-long-random-secret
```

### 4. Supabase setup

```bash
# Link to your project
npx supabase link --project-ref YOUR_PROJECT_REF

# Apply migrations (creates all 8 tables + RLS policies)
npx supabase db push

# Seed reference data (vaccine schedule, antenatal schedule, danger signs, pregnancy content)
npm run seed

# Generate TypeScript types from your schema
npm run types
```

In the Supabase dashboard → Auth → Configuration:
- **Site URL**: `mumguide://`
- **Redirect URLs**: add `exp+mumguide://**`
- **Email OTP**: make sure email provider is enabled

### 5. Run locally

```bash
# Terminal 1 — Mobile (Expo Go or dev build)
npm run mobile

# Terminal 2 — API (Vercel dev)
npm run api:dev
```

---

## Deployment

### API (Vercel)

```bash
cd api
vercel --prod
```

Set these environment variables in the Vercel dashboard:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `HUGGINGFACE_API_KEY`
- `CRON_SECRET`

The daily cron (`0 8 * * *` UTC = 09:00 WAT) is configured in `api/vercel.json` and will
automatically run once deployed to Vercel Pro/Team plan (Hobby plan does not support crons).

### Mobile (EAS Build)

```bash
cd mobile
npm install -g eas-cli
eas login

# Android APK for internal testers
eas build --platform android --profile preview

# iOS build for TestFlight
eas build --platform ios --profile preview

# Production store builds
eas build --platform all --profile production
```

Before production builds, update `eas.json`:
- Replace `EXPO_PUBLIC_API_BASE_URL` with your Vercel production URL
- Fill in Apple ID, App Store Connect App ID, and Team ID under `submit.production.ios`
- Add `google-service-account.json` for Play Store submission

---

## Seed Data

Reference tables are pre-populated via `supabase/seed/run-seed.ts`:

| Table | Rows |
|---|---|
| vaccine_schedule | 28 (7 age points × 4 languages) |
| antenatal_schedule | 32 (8 contacts × 4 languages) |
| danger_signs | ~80 (4 categories × 4 languages) |
| pregnancy_content | 40 (English only — see note below) |

**Yoruba/Igbo/Hausa pregnancy content**: The 40 weeks of pregnancy content are seeded in
English. Use `HelpMumHQ/AI-translator-eng-to-9ja` to batch-translate, then review with a
native speaker before committing the JSON files.

---

## AI Models (HuggingFace)

| Model ID | Purpose |
|---|---|
| `HelpMumHQ/MamaBot-Llama` | General maternal health Q&A |
| `HelpMumHQ/vax-llama-1` | Nigeria vaccine Q&A |
| `HelpMumHQ/AI-translator-9ja-to-eng` | Yoruba/Igbo/Hausa → English |
| `HelpMumHQ/AI-translator-eng-to-9ja` | English → Yoruba/Igbo/Hausa |

Models may take 20–60 seconds to warm up on first request. The app pings both models on
startup (`api.warmUp()`) to minimise cold-start latency.

---

## NDPC Compliance

- Minimal data collection (email, language, dates only)
- Row-Level Security enforces per-user data isolation
- Privacy Policy accessible from onboarding + Journey tab
- Account deletion available in Privacy Policy screen
- No third-party analytics in MVP
- Chat messages are NOT stored

---

## Security Notes

- HuggingFace API key and Supabase service role key are **server-side only** (Vercel env vars)
- Mobile app uses the anon key (safe for public) + RLS policies
- Rate limiting: 10 req/min per IP on `/api/ask` (in-memory MVP; upgrade to Upstash Redis for production)
- OTP authentication via Supabase Auth (no passwords stored)
