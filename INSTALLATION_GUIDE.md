# Installation Guide

For Prime School Ops Hub (front end with Supabase Auth and database code). Last verified 27 Nov 2026 before the merge with the Supabase foundation; the merged result was checked on 30 Nov 2026 with `tsc`, lint, tests and build only, not in a browser.

## 1. Requirements

- Node.js 22 or newer. Check with `node -v`.
- Bun 1.4 or newer. Install from https://bun.sh, then check with `bun --version`.
- Git.

## 2. Get the code

```sh
git clone https://github.com/Alaamo7/prime-school-ops-hub.git
cd prime-school-ops-hub
git checkout phase-2/stabilization   # until the pull request is merged
```

The repository is private. You need to be signed in to GitHub with access.

## 3. Install

```sh
bun install --frozen-lockfile
```

`bunfig.toml` sets a 24 hour supply-chain guard: package versions published less than a day ago are skipped. Do not add exceptions without a reason.

If you must use npm: `npm install --legacy-peer-deps` (plain `npm install` fails in some environments). This ignores `bun.lock`.

## 4. Run

```sh
bun run dev
```

Open the address shown in the terminal. Switch language with the button in the header.

## 5. Check quality

```sh
bunx tsc --noEmit    # type check, expect no output
bun run lint         # expect 0 errors (10 known warnings, see below)
bun run test         # unit tests
bun run build        # production build
```

Known lint warnings: 10 `react-refresh/only-export-components` warnings. They are in shadcn/ui files (badge, button, form, navigation-menu, sidebar, toggle) that export a style helper next to a component, and in `desk-store.tsx` and `I18nProvider.tsx`, which export a provider and its hook. They only affect hot reload in development, not behavior. They were left as warnings on purpose instead of turning the rule off.

## 6. Environment variables

`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` come from a development Supabase project (see `.env.example` and the README). Without them the app starts, shows "Database unavailable" and loads no data. Keep secrets out of Git. The service-role key must never be placed in browser code.

## 7. Build and deploy

`bun run build` creates the Cloudflare worker output in `.output/`. Deployment to the live app is done through Lovable, not from this repository by hand. Do not deploy a branch without approval.

## 8. About `package.json` overrides

`"overrides": { "rolldown": "1.2.1" }` pins the bundler (rolldown) used by Vite 8 to one exact version. It was in the project template. The reason is not written in the repository (probably to keep builds reproducible with the Lovable Vite config), so it was left unchanged. Confirm the reason in Lovable before removing it.

## 9. Troubleshooting

| Problem                        | Fix                                                                                    |
| ------------------------------ | -------------------------------------------------------------------------------------- |
| `npm install` error `edgesOut` | Use Bun, or `npm install --legacy-peer-deps`                                           |
| Dates show 1970                | Never read the clock at module level. See AGENTS.md                                    |
| Arabic page not RTL            | Check the `itsd_lang` cookie and that new styles use `ms-`/`me-`/`ps-`/`pe-` utilities |
