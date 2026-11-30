# Prime School Ops Hub

Smart IT Service Desk for Prime International School (graduation project). Bilingual (English / Arabic, LTR / RTL).

**Live app**: https://prime-school-ops-hub.lovable.app

> **Status: front-end prototype.** The app uses in-memory sample data. There is no login, no database and no saved data: everything you create is lost when the page reloads. Roles and permissions are shown on screen but are not enforced. AI features do not exist yet. See [Known limitations](#known-limitations).

This project was started with [Lovable](https://lovable.dev) and is edited in the Lovable editor and in this repository. Changes pushed to the connected branch sync back into Lovable, so do not rewrite published history (no force push, rebase or squash of pushed commits).

## Requirements

| Tool | Version |
|---|---|
| Node.js | 22 or newer (tested with 22.23) |
| Bun (package manager) | 1.4 or newer (tested with 1.4.5) |

Bun is the package manager for this project (`bun.lock` is the only lockfile). Do not add `package-lock.json` or `pnpm-lock.yaml`.
Plain `npm install` fails in some environments (npm 10.9.9: "Cannot read properties of null (reading 'edgesOut')"). `npm install --legacy-peer-deps` works, but it does not use the lockfile, so prefer Bun.

## Commands

```sh
bun install --frozen-lockfile   # install exactly what bun.lock says
bun run dev                     # start the dev server
bun run test                    # unit tests (vitest)
bun run lint                    # ESLint + Prettier check
bun run lint --fix              # auto-fix formatting
bunx tsc --noEmit               # type check
bun run build                   # production build (Cloudflare worker output in .output/)
bun run preview                 # preview the production build
```

More detail is in [INSTALLATION_GUIDE.md](./INSTALLATION_GUIDE.md).

## Stack

React 19, TypeScript 5.9, TanStack Start (file-based routes, SSR), Tailwind CSS 4, shadcn/ui and Radix UI, Recharts, react-hook-form and zod. Deployment target: Cloudflare Worker through Lovable hosting. Planned backend: an independent Supabase project (not connected yet).

## User roles

The four official roles are **Admin**, **IT Manager**, **Technician** and **Staff**. The permission table is in `src/lib/permissions.ts`. It is descriptive only until authentication and database policies are built.

## Ticket statuses

New tickets start as `open`. Current statuses: Open, In Progress, Pending, Resolved, Closed. The full lifecycle (New, Assigned, In Progress, Pending, Resolved, Closed) is planned for the ticket-management phase.

## Project rules

See `AGENTS.md` (Lovable rules and project rules: all UI text in both language files, logical Tailwind classes for RTL, dates formatted through the i18n helpers, data only through `useDesk()`).

## Known limitations

- Sample data only. It is fictional (names, emails, tickets, assets). Sample timestamps are generated relative to the current hour, so counts such as "overdue" change from one page load to the next.
- No authentication, no database, no persistence, no real access control.
- Settings page is read-only. Attachments, notifications, AI features, ticket details, ticket assignment and status changes are not built yet.
- Reports are calculated from the sample tickets only. There is no history before the sample data, no date filter, no CSV export and no print layout yet.
- Test coverage covers business rules and pure logic. There are no end-to-end tests yet.

## Security notes (dependency audit, 27 Nov 2026)

- Vite was updated from 8.1.5 to 8.1.6, which fixes five advisories that affected the dev server (Vite and launch-editor). They did not affect the production build.
- Remaining advisories are in transitive development tools (for example ESLint, Vitest, the Lovable Vite config, TanStack) and in `zod` 3.x (memory exhaustion when validating huge constrained collections; fixed in zod 4.6.6). The zod 3 to 4 upgrade is a major change and is planned together with the backend phase.
- Never commit API keys, passwords or `.env` files with secrets. Supabase service-role keys must never reach browser code.

## Development phases

1. Validation and audit (done). 2. Stabilization (this branch). 3. Supabase database. 4. Authentication and role-based access. 5. Ticket management. 6. Asset management. 7. SLA and technician performance. 8. Knowledge base and reports. 9. AI assistance (human approved). 10. UI polish. 11. Security and testing. 12. Deployment and documentation.
