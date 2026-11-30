# Changelog

## Merge with the Supabase foundation (PR #1) (30 Nov 2026)

- Phase 2 was merged on top of `main` after PR #1 (Supabase Auth, server-side role checks, reference schema) was merged.
- Roles stay Admin, IT Manager, Technician, Staff everywhere, including `database/reference/001_service_desk.sql`, `database.types.ts` and the Server Functions. PR #1 used Supervisor and Requester; they map to IT Manager and Staff.
- Ticket status `pending` replaces `on_hold` in the reference schema and database types too.
- One permission matrix (`ROLE_PERMISSIONS`); the Settings table reads from it.
- The in-memory store and its tests were dropped because PR #1 replaced the store with Supabase-backed reads and writes.
- Not verified in a browser or against a real Supabase project.

## Phase 2: Stabilization (27 Nov 2026, branch `phase-2/stabilization`)

### Changed

- Official roles are now Admin, IT Manager, Technician, Staff (replaces Supervisor and Requester) in types, sample users, badges, settings table and both languages.
- Ticket status `on_hold` is now `pending` ("Pending" / "قيد الانتظار").
- Dashboard counts Resolved and Closed separately and shows a Pending card (7 cards).
- Reports monthly chart is now calculated only from the tickets in the store. The hard-coded `MONTHLY_HISTORY` numbers were removed.
- Vite 8.1.5 to 8.1.6 (security fixes for the dev server).
- Package manager is Bun (documented). README rewritten; leftover prompt line removed.
- Source formatted with the project's Prettier (318 formatting errors fixed, no logic change).

### Fixed or made honest

- Settings page is read-only, its Save button is disabled and a notice explains why (it used to show a toast saying nothing was saved).
- Removed the non-functional attachment box from Create Ticket.
- Removed "AI-powered" wording from the page title, description and tagline (no AI exists yet).

### Added

- `src/lib/permissions.ts`, `report-stats.ts`, `filters.ts`, `validation.ts` (logic moved out of pages so it can be tested).
- New unit tests for roles and permissions, report statistics, filters, validation and i18n.
- INSTALLATION_GUIDE.md, CHANGELOG.md.

### Not changed (deferred)

- Zod 3 to 4, other major upgrades, the 10 react-refresh lint warnings, sample-data reproducibility, i18n keys for the removed attachment box (kept for the attachments phase).
