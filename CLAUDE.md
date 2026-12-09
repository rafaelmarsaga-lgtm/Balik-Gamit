@AGENTS.md

# BalikGamit – notes for AI assistants

AI-assisted lost-and-found system for Davao del Norte State College (IT 415 final project).

## Stack
- Next.js 16 (App Router, Server Components, Server Actions, `src/proxy.ts`), Tailwind CSS 4
- Supabase: Postgres + Row Level Security, Auth (email/password + Google), private Storage bucket `item-photos`
- Google Gemini API via `@google/genai` (server-only), output validated with `zod`
- Deployed on Vercel from GitHub

## Commands
- `npm run dev`: local dev server
- `npm run build`: production build (run before every PR)
- `npm run lint`: ESLint
- `npm test`: unit tests (Vitest)
- `npm run ai:eval`: 40-case AI match accuracy test (needs GEMINI_API_KEY)

## Layout
- `supabase/migrations/0001_init.sql`: schema, RLS policies, triggers (status history, school-ID auto-notify), storage
- `supabase/seed.sql`: categories, settings, made-up sample items
- `src/lib/supabase/*`: server/browser clients; `src/lib/auth.ts`: `getProfile`, `requireRole`
- `src/lib/ai/*`: masking, rule filter, Gemini calls (server only)
- `src/app/<route>/actions.ts`: Server Actions for that route

## Rules that must not be broken
- Every query runs as the signed-in user so RLS applies. Do not add a service-role key.
- Roles: `user` (default), `guard`, `staff`, `admin`. Only admins change roles (DB trigger enforces it).
- The public board reads only the `public_board` view: approved summaries, never school IDs, never finder details or verification details.
- AI guardrails: send item text only, masked first (names, student numbers, phones, emails); never send sensitive categories (IDs, phones, wallets, documents); never send photos; rule filter first (same category, found on/after the lost date, within 30 days, at most 15 candidates); validate JSON with zod; label output "AI suggestion – staff will verify"; staff approve before anything is posted or anyone is notified; app must work when the AI is down.
- `GEMINI_API_KEY` is server-only. Never prefix it with `NEXT_PUBLIC_`.
- Never commit `.env.local`, real student names, or survey data. Seed data is made up.

## Git workflow
- `main` = production (Vercel), `dev` = integration, `feature/<name>` branches → PR into `dev`, reviewed by a teammate.
- Clear, specific commit messages.
