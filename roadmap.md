# Roadmap

## Recorded ticket audit log
- [x] Apply one migration with school-scoped events, idempotent creation backfill, and atomic mutation/history writes
- [x] Read recorded events in the bilingual ticket timeline
- [x] Test event mapping, rendering, permissions, rollback, and run the full suite
- [ ] Verify a real signed-in flow (blocked: no user-managed Supabase verification session)

## Existing-schema ticket workflow
- [x] Add guarded ticket details, assignment and status actions using existing columns
- [x] Link ticket rows and show live dashboard/report aggregates
- [x] Test transitions, permissions and mocked save/read-back flows; verify automatic build
- [ ] Verify signed-in browser flow (blocked: user-managed Supabase cannot mint a verification session)
- [x] Verify the committed workflow: run full Vitest suite, inspect automatic build result, locate participant-directory migration, and report changed files

- [x] Design system, bilingual (EN/AR, RTL) layout, sidebar, sample data
- [x] Dashboard, Tickets, Create Ticket, Assets, Knowledge Base, User Management
- [x] Reports and Settings pages
- [x] Rename school to Prime International School / مدرسة برايم الدولية
- [x] Verify in browser (EN + AR, desktop + mobile)

## Supabase stabilization

- [x] Filter navigation and guard restricted pages using the existing permission matrix
- [x] Apply the supplied ticket-participant directory migration and repair ticket name lookups
- [x] Run the full regression suite, verify the build, and commit on the stabilization branch

- [x] Repair fail-closed Auth lifecycle provisioning; run isolated SQL regressions and existing tests, verify automatic build, and commit without creating users
- [x] Fix missing/unknown department and sibling reference lookups with bilingual Unassigned fallback; run rendering regressions without changing requester mapping or navigation

- [x] Protect app routes while keeping login public; run routing and role regression tests and verify the automatic build

- [x] Apply unseeded service desk migration with four roles and school-scoped RLS
- [x] Configure and verify the requested public environment values
- [x] Verify schema, grants, security findings and focused tests; report exact results
