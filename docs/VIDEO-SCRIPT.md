# Presentation video outline (Final Project Guidelines, Section X)

Record **from the live Vercel deployment**, not slides alone. Follow this order exactly. Target length: 10–15 minutes.
Prepare beforehand: four logged-in browser profiles (admin, staff, guard, student) or log in/out between parts; reset demo data you want to show fresh.

| # | Section | Who | What to show / say |
|---|---|---|---|
| 1 | **Title** | Rafael | "BalikGamit: An AI-Assisted Campus Lost-and-Found System for Davao del Norte State College." Team names, BSIT 4A. |
| 2 | **Description** | Rafael | Problem: paper log with 8 entries for 2026 in two formats; guard-house IDs not logged; 10 of 15 students didn't know where found items are kept; releases based on a contact number. Users: students/faculty, guards, SDSD staff, admin. What it does: one shared record, lost reports, ID auto-notify, AI tags and match suggestions, verified releases. |
| 3 | **Official modules** | Rafael | Show the 5 modules from the scope form (same names): Authentication & Roles · Found Item Logging · Lost Reports & Public Board · AI Tagging & Matching · Claim, Release & Reports. |
| 4 | **Technologies** | Iyashmar | **Front end:** Next.js 16 (App Router, Server Components, Server Actions), Tailwind CSS. **Back end / database:** Supabase (PostgreSQL, Auth, Row Level Security, Storage) and Google Gemini API, server-side only. Deployed on Vercel from GitHub. |
| 5 | **GitHub & deployment** | Iyashmar | GitHub repo → commit history (incremental, one commit per module), branches `main`/`dev`/`feature/*`, a pull request with a review and its Vercel preview link. Vercel dashboard → production deployment, environment variables (names only, never show values). Open the live URL. |

## Then: live walkthrough of each module (Christan Dave drives, all explain)

1. **Auth & roles:** sign up as a student, log out, log in. Admin page: change a user's role. Show that a student opening `/staff` is redirected (RLS + route guard).
2. **Found item logging:** guard phone view → quick-log a school ID with the student's number → "Sent to SDSD". Student's My reports shows **"Your school ID was found"** (no AI). Staff desk → *Received at SDSD* → item page shows status history.
3. **Lost reports & public board:** student files a lost report in Bisaya ("itom nga tumbler naay sticker"), edits it. Public board shows only general details.
4. **AI tagging & matching:** staff logs a found black tumbler → AI draft summary with the "AI suggestion – staff will verify" label → staff edits and approves → appears on the board. Matches → *Find matches* → AI top-3 with reasons → *Confirm & notify owner*. Mention the guardrails (masked text only, sensitive items never sent, rule filter first, zod validation) and show the `npm run ai:eval` result.
5. **Claim, release & reports:** claimant describes the item before seeing it → try to release without the ID check (refused) → release with every check done → release record. Reports page: success metrics vs targets, past holding period, CSV export.

## Closing (Rafael, 30 s)

- AI-assisted development: we used Claude Code and ChatGPT; show `docs/AI-PROMPT-LOG.md` with one example where we corrected the AI (the masking bug, Record 5).
- Future work: piloting the app at SDSD and the guard house would be a good next step (measure the success metrics with real items), but it is not required for this project, so we are not doing it.

## Submission checklist (Week 17)

- [ ] LMS: final document **PDF**; paste the **Vercel URL** in the submission comment
- [ ] Google Drive folder: upload the video
- [ ] README has the live link and the repo link
- [ ] At least 6 prompt records, including ChatGPT
- [ ] Repo and live link still work on presentation day (Supabase free tier pauses after 1 week idle: open the app the day before)
