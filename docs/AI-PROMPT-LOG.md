# AI-Assisted Development Documentation

Project: **BalikGamit** · IT 415 Final Project · BSIT 4A
Tools used: **Claude Code** (in VS Code / Claude desktop app), **ChatGPT**

> Guideline (Section V): at least 6 prompt records across the project, with at least one from each phase:
> scaffolding · frontend · backend/database · debugging/refactoring. The guidelines also require **ChatGPT**,
> so records 7–8 were done by the team in ChatGPT (screenshots in the final PDF).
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
| 7 | Frontend (Bisaya labels) | ChatGPT | Correct, one change adopted |
| 8 | Backend / database security review | ChatGPT | Partially correct |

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
  - Limitation: the test set is made up by us and each case has only 2–6 candidates in its category; testing with real descriptions (for example in a future pilot, which is recommended but outside this project's scope) would be the stronger measure. A screenshot of the run is in the final PDF.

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

## Record 7: Reviewing the Bisaya form labels

- **Phase:** Frontend
- **Tool:** ChatGPT
- **Purpose:** Check that the Bisaya (Cebuano) half of each bilingual label sounds natural to DNSC students and guards, not machine-translated.
- **Prompt:**

  ```text
  I'm building a lost-and-found web app for Davao del Norte State College (DNSC) in Tagum City, Philippines. Students and campus guards use it on their phones. Each form label shows English first, then Bisaya (Cebuano) after a "·". These are the current Bisaya parts:

  - "What is it? · Unsa ni?"
  - "Describe it · Ihulagway"
  - "Description · Paghulagway"
  - "Where found · Asa nakit-an"
  - "Finder · Ang nakakita"
  - "What did you lose? · Unsa ang nawala?"
  - "Where did you lose it? · Asa nawala?"
  - "Log item · I-log"
  - "File report · I-submit"
  - Guard page subtitle: "I-log ang gamit nga gihatag."
  - Login page: "Sulod gamit ang imong DNSC account."

  For each one:
  1. Is the Bisaya natural for a college student in Davao del Norte, or does it sound too formal, too literal, or wrong?
  2. Suggest a better version if needed, keeping it short enough for a button or a form label on a phone.
  3. Explain briefly why.

  Also tell me if any two labels should use the same word for consistency (for example "Ihulagway" vs "Paghulagway").
  ```
- **Response summary:** Said the labels were already natural and recommended keeping almost all of them. It explained that *Ihulagway* (verb, "describe it") and *Paghulagway* (noun, "description") should stay different because they have different grammatical jobs, and that English-Bisaya mixes like *I-log* and *I-submit* are normal for students. Its one definite change: the guard subtitle *"I-log ang gamit nga gihatag"* → **"I-log ang butang nga gitugyan"**, because *butang* is clearer for a lost object and *gitugyan* means "handed over / entrusted". Smaller ideas: add "?" to *Asa nakit-an*, and use *Ngalan sa nakakita* if the Finder field asks for a name. It also advised having DNSC students and a guard review the labels.
- **Evaluation:** **Correct**, but mostly a confirmation. Two of its smaller suggestions did not fit our UI: "Finder · Ang nakakita" is the heading of a group that already has separate Name / Contact no. / Course fields, so *Ngalan sa nakakita* would be wrong there; and "Where found" is not phrased as a question in English, so adding "?" only to the Bisaya half would be inconsistent.
- **What we changed before using it:** Applied only the guard subtitle change (`src/app/guard/page.tsx`). Everything else stays.

## Record 8: Security review of the RLS policies

- **Phase:** Backend / database
- **Tool:** ChatGPT
- **Purpose:** Get a second opinion on our Row Level Security: can a student read or change another student's data, or do something they shouldn't with their own rows?
- **Prompt:** Pasted the `my_role()` / `is_staff()` functions, the `lost_reports` table, and every `lost_reports`, `matches` and `notifications` policy from `supabase/migrations/0001_init.sql`, then asked: *"1. Can a student read, change, or delete another student's lost report, match, or notification? 2. Can a student do anything with their OWN rows that they shouldn't be allowed to (for example, changing a column only staff should control)? 3. Are there any risks with the security definer functions? List each problem with severity and a fixed SQL policy."*
- **Response summary:** Found **no cross-student access**: lost reports, matches and notifications are all limited to their owner (or staff). It then listed problems inside a student's *own* rows, with SQL fixes: (1) a student can change their own report's `status` (rated High); (2) a student can edit the text of their own notifications, not just mark them read (High); (3) the security-definer functions should use `search_path = ''`; (4) revoke `EXECUTE` on the functions from `anon`; (5) make sure students cannot change `profiles.role` (Critical *if* allowed); (6) make sure RLS is enabled; (7) guards are not treated as staff.
- **Evaluation:** **Partially correct.** We checked every point against our real migration:

  | ChatGPT point | Our check | Verdict |
  |---|---|---|
  | No cross-student access | Matches our policies and the access checks we ran with two accounts | Correct |
  | Student can change own report status | True: a student could set their own report to *matched* or *resolved* without staff. Impact is limited to their own report, so we rate it Medium, not High | **Real, fixed** |
  | Student can rewrite own notification text | True: `0002_grants.sql` grants UPDATE on all columns. Only affects what that student sees, so Low | **Real, fixed** |
  | Its lost-report trigger | Would block **all** status changes by students, which breaks our "Close report" button. Its INSERT policy also duplicated what a trigger can do | Wrong for our app; we wrote our own |
  | Its notification trigger (`read_at` column) | Our column is `read`, and a column-level GRANT is simpler than a trigger | Replaced with a GRANT |
  | `profiles.role` self-promotion | Already blocked by our `guard_role_change` trigger (only admins change roles) | Already handled |
  | RLS enabled | `enable row level security` is on every table in 0001 | Already handled |
  | `search_path = public` | Valid hardening, but users can't create objects through the Supabase API, so not exploitable | Noted, not changed |
  | Revoke EXECUTE from anon | We grant it on purpose (0002); for anon `is_staff()` just returns false | Not needed |
  | Guards not staff | Intended: guards only log items (project handoff, roles) | By design |
- **What we changed before using it:** Wrote `supabase/migrations/0003_report_status_and_notification_guard.sql`: a trigger that lets a student only **close** their own open report (new reports always start *open*; staff are unrestricted), and a column-level grant so users can only update the `read` column of notifications. Ran it in Supabase, then tested it in the SQL Editor as the student account (each test inside `begin … rollback`, so no data changed): setting their own report to *matched* failed with "Only SDSD staff can change a report's status"; changing a notification's title failed with "permission denied for table notifications"; marking their 4 notifications read still worked. Screenshots are in the final PDF. While checking the live site we noticed 0003 still blocked one real case: the "I found it" button also shows on *matched* reports. `0004_close_matched_report.sql` lets a student close a report that is open **or** matched; all other status changes stay staff-only.
