# 93 — Demo mode: made-up data built into the app

**Date:** 2026-12-23 · **Decision by:** Orlando (demo data built into the app, not a separate database)

## Why
Vigil Venezuela's live use is over (spec 92). Vigil now serves as an open demo:
people explore every section in test mode, see what was built, and learn how to
run it for their own country. The demo must never show or store a real record.

## What
One build flag, `NEXT_PUBLIC_VIGIL_DEMO=1`, on its own Vercel project:

- **Data:** `createClient` (browser, server) and `createAdminClient` return an
  in-memory stand-in (`src/lib/demo/`) with the same call shape for what Vigil
  uses (`from`, filters, `or`, order, range, single, count, insert/update/upsert/
  delete, `rpc`, auth, storage, realtime). Seeded rows are fictional
  (surnames like "Ejemplo", "Prueba"), on real towns so the map behaves.
  Public views drop contact fields as the real views do.
- **Writes:** the server builds a fresh store per call, so a visitor's
  submission is accepted and then gone; no write reaches another visitor.
  The browser keeps one store per page load, gone on reload.
- **Forms open:** `INTAKE_OPEN` is true in demo mode, whatever the deployment's
  own `intake.open` says, so visitors can try every form.
- **No paid or outbound calls:** Anthropic and Resend are off in demo mode
  even if keys are present. Sign-in is off; `/admin` redirects to login.
- **Never indexed:** `robots: noindex` in metadata and `X-Robots-Tag: noindex,
  nofollow` on every response.
- **Always labelled:** a sticky bilingual banner ("Demo · datos ficticios /
  made-up data") on every page, plus "Demo ·" in the title.
- Public hazard feeds (USGS, EMSC, GDACS…) stay live; they are public data.

With the flag unset, nothing changes.

## Deploy
New Vercel project from the same repo with `NEXT_PUBLIC_VIGIL_DEMO=1` and no
Supabase, Anthropic or Resend variables. Point the Venezuela archive notice's
`intake.demoUrl` at it once it has an address.

## Verify
`npx vitest run src/lib/demo`; `NEXT_PUBLIC_VIGIL_DEMO=1 npm run build`, then
every main page renders with the banner and no archive notice; POST to a submit
route answers success and a second read does not show it; `/admin` → 307.
