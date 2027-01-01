# La Fortuna V2 setup

## Provision a new project

1. Create an empty Supabase project. In **Connect**, copy its **Session pooler** connection string on port **5432**. Replace the password placeholder with the URL-encoded database password. A direct `db.<ref>.supabase.co` connection also works with IPv6. The transaction pooler on 6543 is not supported.
2. Put the following in the repository root's ignored `.env`. Use the publishable key (or legacy anon key) for the web app. The database password is different from the Supabase account password. Never prefix private values with `VITE_` or `EXPO_PUBLIC_`. Keep deployment credentials off hosting services and out of chat.

   ```dotenv
   VITE_SUPABASE_URL=https://PROJECT_REF.supabase.co
   VITE_SUPABASE_ANON_KEY=sb_publishable_...
   SUPABASE_DB_URL=postgresql://postgres.PROJECT_REF:ENCODED_PASSWORD@SESSION_POOLER_HOST:5432/postgres
   ```

   The script checks the project reference and verifies TLS. If the endpoint uses a private CA, download the project's Supabase CA certificate and set `SUPABASE_DB_CA_FILE` to its local path. Shell variables take precedence over `.env`.
3. From the repo root, run `npm ci`, `npm run db:plan`, then `npm run db:push`. The plan checks connectivity and history, not SQL execution. Check that the printed target is the new project. Push refuses to initialize a public schema with existing tables. A transaction lock, filenames and checksums in `lf_meta.migrations` protect subsequent runs. Use this runner consistently; it does not read or write the Supabase CLI's migration history. Add a new timestamped SQL file for future changes instead of editing deployed files.
4. Keep `lf_private` and `lf_meta` outside the Data API's exposed schemas. Enable email/password sign-in. Disable public account registration. Create a confirmed staff user through Supabase Auth. Grant initial roles from your local workstation:

   ```sh
   npm run db:staff -- admin@example.org super_admin
   npm run db:staff -- secretary@example.org secretary
   npm run db:staff -- cashier@example.org treasurer
   ```

   Use real confirmed addresses. For one person with multiple duties use e.g. `secretary,content_manager` without spaces. Super admin alone cannot collect cash, see applications, or verify online payments. The secretary and treasurer can both open Cash & Revenue, record or void cash, and review GCash/LANDBANK payment screenshots. Other roles are `medicines_admin` and `agriculture_admin`.

   Deploy `supabase functions deploy staff-accounts --project-ref PROJECT_REF` for each new project. The function verifies the caller with Supabase Auth and checks the live super admin assignment. Keep the service key in the Edge runtime only. In **Staff & Settings**, create additional users by email, initial password and roles. Accounts are immediately confirmed; no invitation email is sent. Removing the final role removes staff access but keeps the Auth identity. If an account was created without roles, add the missing roles from its row.
5. Sign in at `/admin/login` with your staff email and password. For mobile, set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` in `mobile-admin/.env` and use the same credentials. The website handles office cash entry and online payment screenshot verification. Mobile shows the treasury report. Super admins update the GCash/LANDBANK account details under Document Types. The optional Firebase push function and webhook require separate provider configuration; database deployment creates buckets, policies and device registration, not provider secrets.

## Web sessions and notifications

Remember me is off by default (tab session). Checking it stores the session across browser restarts. The web admin area warns after 14 idle minutes and signs out after 15 for any account assigned `super_admin`, including mixed roles. This is a browser timer, not a Supabase-wide token lifetime. Use a Secretary-only account for an unattended request desk. Keep the admin tab open, interact once to enable audio, and allow sound. Pending requests are checked every 30 seconds; browsers may delay background checks.

## Optional ordinance assistant

Local answers work without credentials. To opt in on Netlify, set `GEMINI_API_KEY` in the Functions runtime only, and `VITE_ORDINANCE_AI_ENABLED=true` at build time. Make the public Supabase URL and publishable key available to the function as well. The function sends the question and matching public ordinance excerpts to Gemini. Never use a `VITE_` prefix for the provider secret.

## Import approved V1 data

Back up the old database and Storage first. Use an empty V2 deployment before accepting new work. Add `LEGACY_SUPABASE_URL` and `LEGACY_DB_URL` for the **old** project in the same formats, optionally `LEGACY_DB_CA_FILE`. The source transaction is read-only. A preview actually transfers records to the new database inside a rolled-back transaction; use only an authorized destination.

```sh
npm run db:import             # preview counts; rollback
npm run db:import -- --apply  # one-time commit after reviewing counts and freezing V1 writes
```

- Households, residents, public content, contact messages, medicine and agriculture data are inserted in dependency order. Prices are matched by document name. Review the six starter prices and remove obsolete services before opening intake. Schema or key conflicts abort the transaction. Review skipped tables in the output. See `scripts/legacy.mjs` for the exact allowlist.
- Prior requests, certificates, templates, signatories, alternate fee records and old statistics are staged in `lf_private.v1_archive` for reconciliation, not activated in the office queues. Resolve outstanding V1 work before switching. V1 tracking codes are not valid in V2. Never treat legacy online payments as office cash.
- No passwords, admin assignments, attendance or penalty records are transferred. The import excludes top-level ID/proof/receipt URLs and verification tokens. It does not copy Storage objects. Reconcile and re-upload approved files, replace old public links, configure signatories and verify templates before retiring old storage.
- Confirm record counts, old financial totals and retention requirements with the office. Test restore, guest tracking, staff access, cash collection, online payment screenshot upload and review, free issuance, private downloads and release on the hosted project. Keep the old project available for rollback; if V2 has accepted writes, freeze both and reconcile differences first. Remove local DB credentials after deployment.

## Verification

`npm run db:test` runs migrations against embedded PostgreSQL with synthetic Auth and Storage schemas. `npm run build` checks the website. In `mobile-admin`, run `npm ci` and `npx tsc --noEmit`. Hosted Supabase Auth, Storage, Realtime, optional push delivery and grade of service under load require separate staging checks.
