# Prime School Ops Hub

Smart IT Service Desk frontend built with React 19, TypeScript, TanStack Start/Router, Tailwind CSS and Supabase Auth + PostgreSQL. Arabic and English layouts are retained.

## Architecture

- UI routes live in `src/routes`; translation dictionaries remain in `src/i18n/en.ts` and `src/i18n/ar.ts`.
- `src/data/desk-store.tsx` is the UI-facing typed store. Reads and writes go through Server Functions in `src/data/service-desk.ts`; handlers validate the Supabase access token, reload the authenticated user/profile, authorize the operation, and query PostgreSQL with that user's token. RLS is the final data boundary.
- `src/data/database.types.ts` is the typed Supabase schema contract; update it after schema changes.
- `database/reference/001_service_desk.sql` is a reviewed reference schema and policy script. **Lovable owns database schema changes in this repository** (see `AGENTS.md`), so this SQL is intentionally outside `supabase/migrations` and must not be applied directly. Have the connected Lovable workflow produce/approve the actual migration from this schema before using database features.
- Knowledge base articles remain static content for now. Report history uses actual ticket rows and no longer injects synthetic monthly totals.

## Local setup

```sh
bun install --frozen-lockfile
cp .env.example .env.local
bun run dev
```

Bun is the package manager (`bun.lock` is the only lockfile; there is no `package-lock.json`, so `npm ci` does not work). Requirements: Node.js 22 or newer, Bun 1.4 or newer. Do not rewrite published history (no force push, rebase or squash of pushed commits): changes sync back into Lovable.

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from a development Supabase project. These are client identifiers, never service-role secrets. `.env.local` is ignored. Public self-registration is currently disabled in code; accounts must be invited through the administrator-controlled Auth process. Email/password confirmation and redirect URLs must be configured in Supabase Auth.

### Local Supabase

```sh
npx supabase init
npx supabase start
npx supabase status
```

Because Lovable manages schema files here, use its database workflow to create the schema migration. For an isolated local-only evaluation, you may manually run the reference SQL in `database/reference/001_service_desk.sql`; review and adapt it to the generated migration format first. Never apply it to production without a reviewed migration and backup plan. `database/reference/seed.sql` contains synthetic development-only tenant/reference data; create synthetic auth users through the local Auth UI so the profile trigger can create staff profiles. Promote a development fixture role only from local privileged SQL.

For remote development, create a non-production Supabase project, configure its Auth email/redirect settings, obtain the URL and publishable/anon key, set them in `.env.local`, and have Lovable generate/review migrations. Do not run remote migrations from this workspace or expose service-role keys.

## Authentication and roles

`/login` authenticates with Supabase email/password. New auth users receive only the `staff` role through the database trigger; elevated roles are assigned by an administrator through a privileged admin process. The profile role/school trigger rejects self-promotion. Server Functions validate the caller and role before data access; PostgreSQL RLS scopes all records to the caller's school and ticket relation. The app currently has no persistent sign-out button or public registration form; Supabase session sign-in is available on the login route.

| Capability                  | Admin | IT Manager |       Technician |    Staff |
| --------------------------- | ----: | ---------: | ---------------: | -------: |
| View all school tickets     |   Yes |        Yes |    Assigned only | Own only |
| Create tickets              |   Yes |        Yes |              Yes |      Yes |
| Assign tickets              |   Yes |        Yes |               No |       No |
| Resolve tickets             |   Yes |        Yes | Assigned tickets |       No |
| View/manage assets          |   Yes |        Yes |              Yes |       No |
| View users/reports          |   Yes |        Yes |               No |       No |
| Manage users/settings/roles |   Yes |         No |               No |       No |

Internal comments are visible to staff roles. Staff users see only their own ticket's public comments. Audit history is actor-bound. Privileged backend keys are not shipped to the client.

## Validation and checks

```sh
bun run typecheck   # tsc --noEmit
bun run lint        # ESLint + Prettier check
bun run test        # unit tests (vitest)
bun run build       # production build
```

Tests cover domain rules, permission mapping and structural assertions for RLS/schema constraints. For actual database policy checks, run local Supabase with synthetic test accounts and add integration tests before production use.

## Known limits

- This phase does not include Active Directory, network discovery, ticket assignment/status mutation screens, settings persistence, file attachments, or a complete public registration UI.
- Login and sign-up Server Functions exist; public self-registration remains disabled unless the optional development school id is configured.
- UI selection data for departments/categories/locations still uses bilingual dictionaries in `src/data/mock/reference.ts`; migrate these identifiers into DB-backed school configuration in a follow-up.
- Remaining mock files contain only synthetic test fixtures and static content; the operational store never loads them.
- The repository's `AGENTS.md` requires schema changes through Lovable; the SQL under `database/reference` is not an applied migration.

## Roles

The four official roles are **Admin**, **IT Manager**, **Technician** and **Staff**. The permission matrix is in `src/lib/permissions.ts`; the Settings page table reads from the same matrix. Ticket statuses: Open, In Progress, Pending, Resolved, Closed.

## Security notes (dependency audit, 27 Nov 2026)

- Vite was updated from 8.1.5 to 8.1.6, which fixes five advisories that affected the dev server (Vite and launch-editor). They did not affect the production build.
- Remaining advisories are in transitive development tools (for example ESLint, Vitest, the Lovable Vite config, TanStack) and in `zod` 3.x. The zod 3 to 4 upgrade is a major change and is planned separately.
- Never commit API keys, passwords or `.env` files with secrets. Supabase service-role keys must never reach browser code.

## Project rules

See `AGENTS.md`. All UI text goes in both language files, use logical Tailwind classes for RTL, format dates through the i18n helpers, and read data only through `useDesk()`. More detail: [INSTALLATION_GUIDE.md](./INSTALLATION_GUIDE.md) and [CHANGELOG.md](./CHANGELOG.md).


## Live demo

[prime-school-ops-hub.lovable.app](https://prime-school-ops-hub.lovable.app), running on synthetic demo data only.

## Screenshots / صور من التطبيق
**Dashboard.** Ticket counts, SLA compliance and average resolution time, computed from the ticket rows.

![Dashboard](docs/screenshots/1-dashboard.png)

**Tickets.** Search and filters by status, priority, department and location; overdue tickets are flagged in the row.

![Tickets list](docs/screenshots/2-tickets-list.png)

**Ticket detail.** The timeline records who created the ticket, who it was assigned to, and every status change with its timestamp.

![Ticket detail and timeline](docs/screenshots/3-ticket-timeline.png)
