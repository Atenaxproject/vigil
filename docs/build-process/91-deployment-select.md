# 91 — One codebase, one setting per deployment

**Date:** 2026-12-22
**Decided by:** the director, Dec 22, 2026: Vigil becomes an open demo others can adapt for their own country; Florida is the next deployment, then other states and countries.

## Problem

`src/config/crisis.config.ts` was "the only file that changes between deployments". Every Vercel project builds from `main`, so `vigil-florida` built the Venezuela config (its page title read "Vigil — Respuesta a Crisis Venezuela"). The real Florida config lived only on the stale branch `deploy/florida-v2`.

## Change

| Piece | Before | After |
|---|---|---|
| Venezuela content | `crisis.config.ts` | `src/config/deployments/venezuela.crisis.ts` (unchanged values) |
| Florida content | branch `deploy/florida-v2` | `src/config/deployments/florida.crisis.ts` (draft legal text, flagged) |
| Selection | edit the file per branch | `NEXT_PUBLIC_VIGIL_DEPLOYMENT` at build time; unset = `venezuela` |
| Unknown value | n/a | build fails with a clear error (never serves another country by accident) |
| `CURRENT_DEPLOYMENT_ID` (registry) | hard-coded `'venezuela'` | follows the setting |
| Page title, OG locale, nav subtitle, legal text | partly hard-coded Venezuela strings | read from the selected config |

Cherry-picked from `deploy/florida-v2`: `cdf5dca`, `8c15d9a`, `db9dcda` (titles, nav subtitle, legal text moved into config).

## Evidence

- Venezuela (setting unset): built `main` and this branch side by side; the visible text of `/`, `/buscar`, `/informacion`, `/apoyo-usa`, `/privacidad`, `/privacy`, `/terminos`, `/terms` is identical (scripts and timestamps stripped).
- Florida (`NEXT_PUBLIC_VIGIL_DEPLOYMENT=florida`): build passes; title "Vigil — Florida Hurricane Response"; privacy page shows the Florida draft government-data stance.
- `tsc`, lint, `validate-deployments`, 63/63 tests (3 new for the selector).

## Not in this change

- No Vercel setting changes. After merge, `vigil-florida` still builds Venezuela until `NEXT_PUBLIC_VIGIL_DEPLOYMENT=florida` is set on that project. That project is behind Vercel login and not public.
- Florida's legal text stays a draft for the director's and a lawyer's review (`TODO-BEFORE-LAUNCH.md` gates are unchanged).
- No data, schema or provider changes.

## Adding a deployment

1. Copy `venezuela.crisis.ts` to `<id>.crisis.ts` and edit it.
2. Add the id to `VigilDeploymentId` and `DEPLOYMENT_IDS` in `crisis.config.ts`, and to the registry.
3. Set `NEXT_PUBLIC_VIGIL_DEPLOYMENT=<id>` on that deployment's hosting project.

## Reverting

Revert the PR. The Venezuela site is unaffected either way because the setting defaults to `venezuela`.
