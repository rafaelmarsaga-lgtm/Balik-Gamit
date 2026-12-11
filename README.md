# BalikGamit

**An AI-Assisted Campus Lost-and-Found System for Davao del Norte State College**

*"Balik gamit"* is Bisaya for "return of belongings."
IT 415 – Application Development and Emerging Technologies · BSIT 4A · First Semester, SY 2026–2027
Team: Rafael A. Marsaga (lead, analyst, docs) · Iyashmar M. Abdullah (full-stack) · Christan Dave R. Castillo (UI/UX, testing)

Live app: **https://balik-gamit.vercel.app**

---

## The problem

DNSC has no single record of lost and found items. Finders leave items at the **guard house** or the **SDSD (OSDS) Office**, which keeps only a **paper log** (8 entries for 2026, in two different formats; guard-house items, mostly school IDs, are not logged at all). In our survey, **10 of 15 students did not know where found items are kept**, and 5 of the 9 who lost something did not get it back. Claims are often released on a contact number alone.

## Users

| Role | What they do |
|---|---|
| **Campus user** (student, faculty, staff) | Sign up / log in, report lost items, browse the public board, get ID and match alerts |
| **Guard** | Quick-log items turned in at the guard house; mark them "Sent to SDSD" |
| **SDSD staff** | Log items, receive guard items, approve AI tags and public summaries, confirm matches, verify claimants, record releases, view reports |
| **Admin** (SDSD head) | Everything staff can do, plus manage roles, categories and the holding period |

## Core features (official modules)

1. **Authentication & Roles**: email/password sign-up, log in, log out, plus DNSC Google sign-in; role-based access enforced in pages and in the database (RLS).
2. **Found Item Logging**: one record per item from turn-in to release; guard quick-log, SDSD log, private photos, status history. A logged **school ID auto-notifies its owner** by student number (rule-based, no AI).
3. **Lost Reports & Public Board**: users file, edit, close and delete lost reports; a public board shows only approved, non-identifying summaries.
4. **AI Tagging & Matching**: Google Gemini drafts tags and a safe public summary and ranks likely matches; **staff approve everything** before it is posted or anyone is notified.
5. **Claim, Release & Reports**: claimants describe the item before seeing it; staff check ID and record every release; dashboard of return rates and success metrics, CSV export.

## Tech stack

| Layer | Technology |
|---|---|
| Front end | **Next.js 16** (App Router, React Server Components, Server Actions), Tailwind CSS 4 |
| Back end / database | **Supabase**: PostgreSQL, Auth, Row Level Security, Storage (private bucket) |
| AI | Google **Gemini API** (`@google/genai`), server-side only, JSON validated with **zod** |
| Hosting / workflow | **Vercel** (preview per PR, production on `main`), GitHub |
| Tests | Vitest (unit), 40-case AI accuracy script |

## Data model

```
auth.users ─1:1─ profiles (role, student_number)
                   │
categories ──< found_items >── profiles (logged_by, owner_id)
     │              │  └──< status_history (every status change, by trigger)
     │              ├──── claims (1 per released item: claimant, answers, checks, released_by)
     │              └──< matches >── lost_reports ── profiles (owner)
     └──────────────────────────────< lost_reports
profiles ──< notifications
settings (holding period)        public_board  = safe VIEW over found_items
```

| Table | Purpose | Access (RLS) |
|---|---|---|
| `profiles` | Name, email, role, student number | Own row; staff read all; only admins change roles (trigger) |
| `categories` | Item categories, `sensitive`, `is_school_id` flags | Everyone reads; admin writes |
| `settings` | Holding period (days) | Signed-in read; admin updates |
| `found_items` | The single record per found item, incl. hidden verification details | Staff: all. Guard: insert/read own guard-house logs, mark sent |
| `lost_reports` | Users' lost item reports | Owner: full CRUD on own; staff read/update |
| `matches` | AI or rule suggestions + staff decision | Staff; owner sees confirmed only |
| `claims` | Release record | Staff; claimant reads own |
| `status_history` | Audit trail of status changes | Staff read; written by trigger |
| `notifications` | In-app alerts | Owner reads/marks/deletes; staff send |
| `public_board` (view) | Approved summaries only, never school IDs | Public |

## AI guardrails

- The AI **never** approves a claim, releases an item, posts publicly or contacts anyone. Its output is labeled *"AI suggestion – staff will verify."*
- Only item **text** is sent, after masking names, student numbers, phone numbers and emails. No photos.
- **Sensitive categories** (school IDs, phones, wallets/money, documents) are never sent to the AI.
- **Rules first:** same category, found on/after the lost date, within 30 days, at most 15 candidates.
- Output must pass a **zod** schema; invented item IDs are discarded. If the AI is down, the rule filter still ranks candidates.
- `GEMINI_API_KEY` is a server-only environment variable. Users can file at most 10 reports a day.

## Run locally

Requirements: Node.js 20+ and a Supabase project (see **[docs/SETUP.md](docs/SETUP.md)** for the full step-by-step).

```bash
git clone https://github.com/rafaelmarsaga-lgtm/Balik-Gamit.git
cd Balik-Gamit
npm install
cp .env.example .env.local      # then fill in the values below
npm run dev                     # http://localhost:3000
```

Database: in Supabase → SQL Editor, run `supabase/migrations/0001_init.sql`, `supabase/migrations/0002_grants.sql`, `supabase/migrations/0003_report_status_and_notification_guard.sql`, `supabase/migrations/0004_close_matched_report.sql`, then `supabase/seed.sql`.

### Environment variables

| Variable | Required | Where it is used |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | Supabase publishable (or legacy anon) key; safe in the browser because RLS protects the data |
| `GEMINI_API_KEY` | for AI | Server only. Without it the app still works using the rule filter |
| `GEMINI_MODEL` | no | Defaults to `gemini-3.1-flash-lite` |
| `ALLOWED_EMAIL_DOMAIN` | no | e.g. `dnsc.edu.ph`; restricts sign-ups and Google sign-in |
| `NEXT_PUBLIC_SITE_URL` | no | Base URL for sign-in redirects. Leave unset on Vercel (the app uses the request's own address); never set it to localhost there |

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm test` | Unit tests (masking, rule filter, AI output validation) |
| `npm run ai:eval` | 40-case AI match accuracy test (target ≥ 80% top-3) |

## Project docs

- [docs/SETUP.md](docs/SETUP.md): Supabase, Google sign-in, Gemini, Vercel, demo accounts
- [docs/AI-PROMPT-LOG.md](docs/AI-PROMPT-LOG.md): AI-assisted development records
- [docs/VIDEO-SCRIPT.md](docs/VIDEO-SCRIPT.md): presentation outline
- [CLAUDE.md](CLAUDE.md): rules for AI coding assistants working in this repo

## Data privacy (RA 10173)

Consent notices on every form that collects personal data; personal details are visible only to SDSD staff; school IDs and finder details are never public; photos are stored in a private bucket and served through short-lived signed URLs. Seed data is made up: no real student data is stored in this repository.
