# MAX HACKING

Responsive React + TypeScript security operations dashboard, prepared for Android installation as a PWA. Portuguese is the default interface language; Chichewa is available from the language menu.

## Run locally

1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from your Lovable Cloud/Supabase project.
4. Apply `supabase/migrations/202612250001_initial_schema.sql` to the project database.
5. Run `npm run dev`.

Only the public/anon key belongs in browser configuration. Never expose a Supabase service-role key in this app.

If the database is not configured, the sign-in screen provides a clearly labelled, non-persistent preview. Preview metrics and activity are sample data; no authentication or security operation is simulated as successful.

## Provision the first administrator

After creating the owner's account through the application and confirming its email, run this statement in the trusted Supabase SQL editor, replacing the email with the exact owner account:

```sql
update public.roles
set role = 'admin', analyst_status = 'approved'
where user_id = (
  select id from auth.users where email = 'owner@example.com'
);
```

Role assignments are not user-editable. Administrators can approve analyst applications and asset/test requests from the application. The database migration enables Row Level Security, restricts table access by role and owner, validates RPC requests, and records privileged authorization events.

## Safety and current scope

- Asset registration records an authorization declaration and remains pending until an administrator reviews it.
- A test request requires an approved analyst/admin role plus current administrator-approved asset authorization. Each request itself remains pending until an administrator approves it.
- Approving a request does not execute a security test. This foundation has no network scanner, Movitel, payment, social account, or other third-party integration.
- Simulated payment records are examples only; the schema does not process real payments.
- Use the included SQL migration before enabling authentication against a project. The first administrator must be provisioned through the trusted SQL editor.

## Build

```sh
npm run build
```
