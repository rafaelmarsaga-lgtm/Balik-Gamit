# BalikGamit setup guide

Follow these steps in order. Total time: about 45 minutes. Steps marked **(optional)** can be skipped if you are short on time; the app still works.

---

## 1. Supabase project (10 min)

1. Go to <https://supabase.com> → **New project**. Name: `balikgamit`, region: **Southeast Asia (Singapore)**. Save the database password somewhere safe.
2. When it is ready, open **SQL Editor → New query**. Paste all of `supabase/migrations/0001_init.sql` and click **Run**. It should say *Success*. Then do the same with `supabase/migrations/0002_grants.sql`, `supabase/migrations/0003_report_status_and_notification_guard.sql` and `supabase/migrations/0004_close_matched_report.sql`.
3. New query again: paste `supabase/seed.sql` → **Run**. (Adds categories, the 90-day holding period and 4 made-up sample items.)
4. **Authentication → Sign In / Providers → Email**: for the demo, turn **off** "Confirm email" so test accounts can log in right away. (Turn it back on for a real pilot.)
5. **Project Settings → API Keys**: copy the **Project URL** and the **publishable key** (or the legacy `anon` key).

## 2. Local environment (3 min)

```bash
cp .env.example .env.local
```

Fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, then:

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. The yellow "Supabase is not configured" bar should be gone and the board should show the 4 sample items.

## 3. Demo accounts and the first admin (5 min)

1. In the app, **Sign up** four accounts (any emails you control, or made-up ones if email confirmation is off):
   - `admin@…` (SDSD head), `staff@…` (SDSD staff), `guard@…` (guard), `student@…` (student)
2. In Supabase **SQL Editor**, make the first admin:
   ```sql
   update public.profiles set role = 'admin' where email = 'admin@your-email';
   ```
3. Log in as the admin → **Admin** → set the staff account to *SDSD staff* and the guard account to *Guard*.
4. Log in as the student → **Profile** → enter a made-up student number, e.g. `2023-00001`.

Write the demo emails and passwords into your team's private notes, **not** into the repo.

## 4. Gemini API key (5 min)

1. Go to <https://aistudio.google.com/apikey> → **Create API key**.
2. The proposal uses the **paid tier** (prompts are not used to improve Google's products). Enable billing on the key's Google Cloud project and set a **monthly budget alert** (e.g. ₱100). Check current prices: <https://ai.google.dev/gemini-api/docs/pricing>.
3. Put the key in `.env.local` as `GEMINI_API_KEY=...` and restart `npm run dev`.
4. Run the accuracy test: `npm run ai:eval` (target: ≥ 80% top-3). Screenshot the result for the documentation.

Without a key, everything still works: items save without AI tags and matching uses the rule filter.

## 5. Google sign-in (optional, 15 min)

1. <https://console.cloud.google.com> → create a project → **APIs & Services → OAuth consent screen**: External, app name BalikGamit, add your emails as test users.
2. **Credentials → Create credentials → OAuth client ID → Web application**.
   - Authorized redirect URI: `https://<your-project-ref>.supabase.co/auth/v1/callback`
3. Copy the client ID and secret into Supabase **Authentication → Sign In / Providers → Google** and enable it.
4. Supabase **Authentication → URL Configuration**:
   - Site URL: your Vercel URL (after step 6)
   - Redirect URLs: `http://localhost:3000/auth/callback` and `https://<your-app>.vercel.app/auth/callback`
5. Optional: set `ALLOWED_EMAIL_DOMAIN=dnsc.edu.ph` (confirm the real DNSC domain first) to allow only school accounts.

## 6. Deploy to Vercel (10 min)

1. Push the code to GitHub (`main` branch). The repo must be **public** for Hobby-plan deployments from teammates' commits.
2. <https://vercel.com/new> → import `rafaelmarsaga-lgtm/Balik-Gamit` → framework *Next.js* (auto-detected).
3. **Environment Variables**: add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `GEMINI_API_KEY`. Do not copy `NEXT_PUBLIC_SITE_URL=http://localhost:3000`; without it the app uses its own address (e.g. `https://balik-gamit.vercel.app`).
4. **Deploy**. Open the URL and log in with a demo account.
5. Back in Supabase **URL Configuration**, add the Vercel URL (step 5.4).
6. Put the live URL at the top of `README.md` and in the LMS submission comment.

## 7. Team Git workflow (required for the GitHub grade)

```bash
git checkout -b dev && git push -u origin dev
```

- On GitHub: **Settings → Branches → Add rule** for `main`: require a pull request before merging.
- Each teammate works on `feature/<name>` branches from `dev`, opens a PR into `dev`, and another teammate reviews it (open the Vercel preview link before approving).
- Merge `dev → main` to release to production.
- Good first PRs for teammates: their own records in `docs/AI-PROMPT-LOG.md`, UI copy and Bisaya labels (Christan Dave), RLS testing notes (Iyashmar).

## 8. Before recording: test checklist

Log in as each role and confirm:

- [ ] **Student**: sign up, log out, log in; file a lost report (tumbler, black, today); edit it; delete a second report
- [ ] **Guard**: quick-log a school ID with the student's number → it appears in My logs → *Sent to SDSD*
- [ ] **Student**: an alert says the school ID was found (ID auto-notify)
- [ ] **Staff**: Staff desk → *From guard house* → *Received at SDSD*
- [ ] **Staff**: log a black tumbler with a sticker → AI draft appears → edit → tick *Approved* → it shows on the public board
- [ ] **Staff**: Matches → *Find matches* on the student's report → *Confirm & notify owner*
- [ ] **Student**: alert about the possible match
- [ ] **Staff**: open the item → Claim & release → try releasing without the ID check (refused) → complete it → release record shows
- [ ] **Staff**: Reports shows the counts; CSV downloads
- [ ] **Admin**: change a role; add, rename and delete a category; change the holding period
- [ ] **RLS check**: as the student, open `/staff` → redirected; as the guard, open `/reports` → redirected
- [ ] Phone view: open the Vercel link on a phone
