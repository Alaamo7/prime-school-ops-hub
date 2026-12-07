<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## Project rules

- All UI text lives in `src/i18n/en.ts` + `src/i18n/ar.ts` (ar typed as `Dict`); read via `useI18n()`. Why: every label must exist in both languages.
- Layout uses logical Tailwind utilities (`ms-/me-/ps-/pe-/start-/end-/text-start`), never left/right, and `I18nProvider` sets `<html dir>` + Radix `DirectionProvider`. Why: Arabic must render true RTL.
- Dates/times format through `useI18n()` helpers with the school's fixed time zone. Why: SSR and browser must render identical text.
- Pages read and write service desk records through `useDesk()`; ticket detail and mutations call authenticated server functions with bearer middleware. Why: keep persistence and authorization centralized without exposing privileged clients.
- Never read the clock or randomness at module scope; take time from a loader/handler. Why: on Cloudflare Workers `Date.now()` is 0 outside a request (dates became 1970) and SSR/browser must match.
- The language choice is stored in the `itsd_lang` cookie and read by the root loader, which sets `<html lang dir>` on the server. Why: Arabic must render RTL from the first paint.
- Domain types in `src/types/desk.ts` carry `schoolId` on school-owned records. Why: future multi-school support.
- Business rules (due dates, overdue, SLA) live in `src/lib/ticket-rules.ts` with tests beside it.
- Persist authorization roles only in `public.user_roles`; school-scoped RLS uses authenticated, fixed-search-path helpers. Why: editable profiles must never be a privilege source, and the helpers must avoid recursive RLS.
- Provision profiles on Auth INSERT or app-metadata UPDATE only from server-controlled school metadata; reject school changes/removal after provisioning and never overwrite roles. Why: Auth admin creation sets metadata after insertion, and tenant identity must remain immutable.
- Test lifecycle migration SQL against isolated PostgreSQL event fixtures, never live Auth accounts. Why: behavioral trigger regression coverage must not create users or modify seed data.
- Resolve optional reference names through `useI18n().l(value, fallback)` with the bilingual unassigned-reference label. Why: empty or unknown reference IDs must not crash page rendering or sorting.
- Keep app pages under the client-only `_authenticated` layout, using the existing Supabase session check before mounting the desk store and AppShell; keep `/login` public. Why: browser sessions are unavailable during SSR and signed-out visitors must not see protected pages or their sidebar.
- Restricted pages share a session/profile permission guard; sidebar filtering uses the same unchanged permission matrix. Why: hidden navigation must not permit direct URL access.
- Populate ticket name lookups from store users and the school-scoped participant directory before rendering children. Why: restricted roles need display names without access to other profile fields.
- Ticket transitions share tested rules between UI and server; updates compare the persisted version and assignment. Why: prevent stale writes.
- Ticket creates/updates go through the `save_ticket_with_events` RPC so the ticket change and its `ticket_events` rows commit atomically; the detail timeline reads only `read_ticket_events`. Why: a failed history write must never leave an unrecorded change.
