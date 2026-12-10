# AI-Assisted Development Documentation

Project: **BalikGamit** · IT 415 Final Project · BSIT 4A
Tools used: **Claude Code** (in VS Code / Claude desktop app), **ChatGPT**

> Guideline (Section V): at least 6 prompt records across the project, with at least one from each phase:
> scaffolding · frontend · backend/database · debugging/refactoring. The guidelines also require **ChatGPT**,
> so records 7–8 must be done by the team in ChatGPT.
>
> **Team: review every record and rewrite the evaluation in your own words before submitting.**
> Records 1–6 describe what actually happened in our Claude Code session on Dec 9, 2026.

| # | Phase | Tool | Result |
|---|---|---|---|
| 1 | Scaffolding / planning | Claude Code | Partially correct |
| 2 | Backend / database | Claude Code | Correct after review |
| 3 | Frontend | Claude Code | Partially correct |
| 4 | Backend + AI integration | Claude Code | Partially correct |
| 5 | Debugging | Claude Code | Correct |
| 6 | Debugging / refactoring | Claude Code | Correct |
| 7 | (team fills in) | ChatGPT | |
| 8 | (team fills in) | ChatGPT | |

---

## Record 1: Project scaffolding and plan

- **Phase:** Initial project / page scaffolding
- **Tool:** Claude Code
- **Purpose:** Turn our proposal, scope submission and the Final Project Guidelines into a build plan and a working Next.js + Supabase project.
- **Prompt:**
  > Read all the files in this folder and understand it. These are the additional instructions and guidelines for the project. Help us complete this project. *(followed by: "this is the github repo but there is nothing in there yet … there is no Supabase project and Gemini key set up yet … week 17 is probably this week")*
- **Response summary:** Read the handoff notes, proposal, scope form and guidelines; listed the graded requirements (CRUD, 3+ related tables, RLS, README, 6 prompt records, ChatGPT required); scaffolded Next.js 16 with Supabase SSR clients; asked us to choose the sign-in method (we chose email/password **and** Google) and whether to commit per module.
- **Evaluation:** **Partially correct.** The plan matched our official 5 modules. Problems: `create-next-app` refused the folder name `Balik-Gamit` (npm names can't have capitals), so it scaffolded into a temp folder and moved the files; the first commit accidentally left out the scaffold files because one listed file (`postcss.config.mjs`) did not exist, and the commits had to be redone before pushing.
- **What we changed:** Turned off Next.js 16 `cacheComponents` (every page depends on the signed-in user, so pages render per request); kept both sign-in methods so we can demo each role with test accounts.

## Record 2: Database schema and Row Level Security

- **Phase:** Backend / database
- **Tool:** Claude Code
- **Purpose:** Create the Supabase tables, relationships and RLS policies for the four roles.
- **Prompt:** *(part of the build request)* Build the schema from Section 8.2 of our handoff: profiles, found_items, lost_reports, matches, claims, status_history, plus notifications, categories and settings. RLS on every table; the public board must expose only approved summary fields through a view; school IDs never public.
- **Response summary:** `supabase/migrations/0001_init.sql` with 9 tables and foreign keys, enums for statuses, helper functions (`is_staff()`, `is_admin()`), triggers for status history, role-change protection and **school ID auto-notify by student number**, a `public_board` view, a private storage bucket and policies.
- **Evaluation:** **Correct after review.** While writing the setup guide, Claude found its own bug: the role-protection trigger would also block creating the **first admin** from the SQL Editor (no signed-in user there). Fixed by allowing updates when `auth.uid()` is null (trusted database access only).
- **What we changed:** Verified the policies by role using the test checklist in `docs/SETUP.md` (student cannot open staff pages; guard sees only own logs).

## Record 3: Guard quick-log and staff desk UI

- **Phase:** Frontend implementation
- **Tool:** Claude Code
- **Purpose:** Mobile-first pages for guards (log an item in under a minute) and SDSD staff (one record per item from turn-in to release).
- **Prompt:** *(part of the build request)* Build Module 2: guard quick-log with photo, place, time and finder; "Sent to SDSD" button; SDSD log form with hidden verification details; staff desk with tabs and search; item page with edit, status history and delete. Bisaya/English labels, phones first.
- **Response summary:** Shared form components, client-side photo upload to the private bucket, staff desk tabs (From guard house / At SDSD / Needs summary / Released), item record page.
- **Evaluation:** **Partially correct.** ESLint (React rules) failed: `Date.now()` was called during render to pre-fill the date field. In the browser preview the hero's "Log in" button was invisible (white text on white) because two background classes conflicted.
- **What we changed:** Moved the time calculation into a helper (`toManilaInput()`); replaced the conflicting button with explicit classes; checked the layout at phone width (375 px).

## Record 4: Gemini tagging and match suggestions with guardrails

- **Phase:** Backend + AI integration
- **Tool:** Claude Code
- **Purpose:** Implement the two AI uses from the proposal (tags + safe summary; top-3 match ranking) with every guardrail.
- **Prompt:** *(part of the build request)* Implement Module 4 following our AI rules: send masked text only, never sensitive categories, rule filter first (same category, on/after lost date, 30 days, ≤15), structured JSON validated with zod, staff approve before posting or notifying, fallback when the AI is down. Re-check the current model ID and pricing.
- **Response summary:** `src/lib/ai/` (masking, prompts, zod schemas, rule filter, Gemini client); staff "Match review" page with Confirm / Reject; the AI output is labelled "AI suggestion – staff will verify"; IDs the AI invents are discarded; a 40-case test set and `npm run ai:eval`.
- **Evaluation:** **Partially correct.** It checked Google's docs: `gemini-3.1-flash-lite` (the model in our proposal) is still available, and a newer `gemini-3.5-flash-lite` exists at a higher price. We kept 3.1 to match the proposal's budget and made the model an environment variable. Regular users cannot read found items because of RLS, so match suggestions run when **staff** click *Find matches*, not when a student files a report.
- **What we changed:** Ran the 40-case test (`npm run ai:eval`, Dec 11, 2026, `gemini-3.1-flash-lite`, free tier).
  - **First run: 35/40 (87.5%).** All 5 misses were API errors, not wrong answers: 4 × HTTP 429 (free tier allows 15 requests/minute) and 1 × HTTP 503 (model busy). The first script counted these as AI mistakes.
  - We asked Claude Code to space requests (~13/minute), retry on 429/503 using Google's suggested wait, and report API errors separately.
  - **Second run: 40/40 top-3 and 40/40 top-1 (100%)**, 0 API errors (target ≥ 80%).
  - Limitation: the test set is made up by us and each case has only 2–6 candidates in its category; the pilot with real descriptions is the real measure. *(Team: add a screenshot of the run.)*

## Record 5: Debugging the personal-data mask

- **Phase:** Debugging
- **Tool:** Claude Code
- **Purpose:** A unit test failed: `maskPersonalData("name: Juan Dela Cruz")` returned the name unmasked.
- **Prompt:** *(Claude Code ran the tests itself)* `npm test` → `Expected: "name: [name]"  Received: "name: Juan Dela Cruz"`
- **Response summary:** It tested the regular expression on its own (it worked), then found the cause: the regex was built inside a JavaScript template string, where `\b` and `\s` lose their backslashes (`\b` becomes a backspace character). A first fix attempt only changed the constant and not the place it was used, so the test failed again until both were fixed. Final fix: build the pattern with `String.raw` and use that one constant everywhere.
- **Evaluation:** **Correct.** All 12 unit tests pass. Without this test, names would have been sent to the AI, which breaks a key privacy guardrail.
- **What we changed:** Kept the test as a regression test.

## Record 6: Reports dashboard bugs found in review

- **Phase:** Debugging / refactoring
- **Tool:** Claude Code
- **Purpose:** Build the reports dashboard with the proposal's success metrics, and make the production build correct.
- **Prompt:** *(part of the build request)* Build Module 5 reports: items held/claimed, days to return, items past the holding period, and the success metrics (complete records, IDs returned within 3 school days, verified releases, AI accuracy).
- **Response summary:** Two problems found while reviewing its own output: (1) the average days to return paired claims with the wrong items after a `filter()` changed the array indexes; it was refactored to `flatMap` so each claim stays with its item. (2) `npm run build` marked most pages *static* when the Supabase env vars were missing, which could cache one user's page for everyone. Fixed by calling `connection()` in `getProfile()` so every signed-in page renders per request.
- **Evaluation:** **Correct.** The rebuilt route list shows every page as dynamic (ƒ).
- **What we changed:** Nothing more; we verified the build output.

---

## Record 7: (ChatGPT, to be done by the team)

- **Phase:** *(suggested: frontend or documentation)*
- **Tool:** ChatGPT
- **Purpose:** *(e.g. improve the Bisaya labels on the forms so they sound natural to DNSC students)*
- **Prompt:** *(paste the exact prompt)*
- **Response summary:**
- **Evaluation:** correct / partially correct / incorrect, and why
- **What we changed before using it:**

## Record 8: (ChatGPT, to be done by the team)

- **Phase:** *(suggested: backend/database review)*
- **Tool:** ChatGPT
- **Purpose:** *(e.g. ask ChatGPT to review our RLS policies in `0001_init.sql` for a way a student could read another student's lost report)*
- **Prompt:**
- **Response summary:**
- **Evaluation:**
- **What we changed before using it:**
