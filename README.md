# LeadFlow

A CRM for small sales teams: leads, a drag-and-drop pipeline, follow-up automation, reports, team roles and an audit log, with a smart lead score that shows the reason behind every number.

**Live app:** https://ehabmahmoudramadan-crypto.github.io/leadflow/
**Pricing page:** https://ehabmahmoudramadan-crypto.github.io/leadflow/pricing/

It runs on a real backend: Supabase Postgres with Auth and row-level security. There is no mock data path in the app; every list, form and chart reads and writes real rows.

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 14 (App Router, static export) |
| Language | TypeScript |
| Styling | Tailwind CSS 3.4, design tokens in `:root` |
| Components | shadcn-style Radix primitives in `components/ui` |
| Motion | Framer Motion 11 |
| Charts | Recharts 2.13 |
| Backend | Supabase (Postgres, Auth, RLS), `@supabase/supabase-js` |
| Hosting | GitHub Pages, built by the workflow in `.github/workflows/deploy.yml` |

## Pages

`/login` sign in and create account · `/onboarding` first-run setup · `/` dashboard · `/leads` lead list with search, filters and CSV import/export · `/leads/detail` lead detail with the score breakdown, timeline and follow-ups · `/pipeline` kanban with drag between stages · `/tasks` · `/automation` · `/reports` · `/team` roles and audit log · `/integrations` · `/settings` · `/pricing` · `/reset-password` · `/form` the public lead capture form

## Run it locally

```bash
npm install
npm run dev
```

The app needs these variables in `.env.local`:

| Variable | What it is |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL, e.g. `https://<ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | The **publishable / anon** key. Safe in the browser: RLS is what protects the data. |
| `NEXT_PUBLIC_BASE_PATH` | Sub-path the site is served from. Use `/leadflow` for GitHub Pages, leave empty for a root domain or local dev. |
| `NEXT_PUBLIC_DEMO_EMAIL` | Optional. Fills the "Explore the live demo" button. |
| `NEXT_PUBLIC_DEMO_PASSWORD` | Optional, pairs with the line above. |

Never put the Supabase **service role** key in this app, or in any file that ships to the browser. It bypasses RLS and would hand every tenant's data to anyone who opens dev tools.

## Database

`supabase/schema.sql` is the whole database in one file. Run it in the Supabase SQL editor on a fresh project.

It creates:

- eight tables, all prefixed `lf_`: `lf_organisations`, `lf_profiles`, `lf_leads`, `lf_stages`, `lf_activities`, `lf_tasks`, `lf_automations`, `lf_audit`
- `lf_current_org()` and `lf_current_role()`, the helpers every policy calls
- `lf_handle_new_user()`, the trigger that gives each new signup an organisation and an owner profile
- row-level security on every table, keyed on `org_id`, so a signed-in user can only ever read and write rows belonging to their own organisation. Tenant isolation lives in the database, not in the UI, so a hand-crafted API call from another tenant returns nothing.
- `lf_seed_demo()`, which fills the caller's organisation with a realistic pipeline
- explicit `grant` statements: creating tables in the SQL editor does not grant access to the `authenticated` role, and without those grants every query fails with `permission denied for table ...` even though RLS is correct.

Roles are `owner`, `admin`, `manager` and `agent`; write policies check the role where the product says they should.

### Website form capture

`supabase/website-form.sql` adds a public form key per organisation and an anon-callable `lf_public_lead()` function. A submission creates a real lead in that organisation's pipeline with source **website**, in the New Lead stage, assigned round-robin to the least loaded Sales Agent when auto-distribution is on. Each workspace's link is shown in Settings under Lead intake; the form itself is the public `/form?k=<key>` page and needs no account.

## Build and deploy

The site is a static export, so the deploy is a build plus an upload:

```bash
NEXT_PUBLIC_BASE_PATH=/leadflow \
NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co \
NEXT_PUBLIC_SUPABASE_ANON_KEY=<publishable key> \
NEXT_PUBLIC_DEMO_EMAIL=<demo email> \
NEXT_PUBLIC_DEMO_PASSWORD=<demo password> \
npx next build

tar -czf site.tar.gz -C out .
```

Commit `site.tar.gz` to `main`. The Pages workflow unpacks it into `_site` and publishes it.

**Verify a deploy by the deployed asset, not the green tick.** The workflow can report success while Pages still serves the previous build; compare the chunk hash in the live HTML with the one in `out/`.

## Repository layout

```
app/                routes; (app)/ holds the signed-in shell
components/         ui primitives, shell, and one folder per product area
lib/store.tsx       the data layer: auth, workspace queries, all mutations
lib/scoring.ts      lead scoring, 0-100, with the reason for each factor
lib/supabase/       browser client built from the public env vars
supabase/schema.sql tables, RLS, triggers and seed
site.tar.gz         the built site that Pages publishes
```

## Auth flows

Email and password through Supabase Auth. Signup sends a confirmation link; the app tells the user to confirm before signing in. Password reset sends a recovery link that lands on `/reset-password`, where the new password is set on the recovery session. Both flows send mail through the project's configured SMTP sender.

## Status

Product, database and permissions are built and tested against the live database: signup with email confirmation, password reset, tenant isolation (one organisation's session reads 36 leads, another reads 0), and the full page set at 1440, 768 and 390 px.

Known limit: auth mail currently goes out from a Gmail sender, which caps volume at roughly 500 recipients a day and can be filtered as spam. A custom domain with a dedicated transactional provider is the next step for anything beyond a pilot.
