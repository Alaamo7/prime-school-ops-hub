# Roadmap

- [x] Design system, bilingual (EN/AR, RTL) layout, sidebar, sample data
- [x] Dashboard, Tickets, Create Ticket, Assets, Knowledge Base, User Management
- [x] Reports and Settings pages
- [x] Rename school to Prime International School / مدرسة برايم الدولية
- [x] Verify in browser (EN + AR, desktop + mobile)

## Supabase stabilization

- [ ] Repair fail-closed Auth lifecycle provisioning; run isolated SQL regressions and existing tests, verify automatic build, and commit without creating users

- [x] Protect app routes while keeping login public; run routing and role regression tests and verify the automatic build

- [x] Apply unseeded service desk migration with four roles and school-scoped RLS
- [x] Configure and verify the requested public environment values
- [x] Verify schema, grants, security findings and focused tests; report exact results
