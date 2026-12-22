# 92 — Close public intake on an archived deployment

**Date:** 2026-12-22
**Decided by:** the director, Dec 22, 2026: "Close new reports" for Vigil Venezuela. Search stays open, read-only. Nothing is deleted.

## Change

A per-deployment switch, `CRISIS_CONFIG.intake.open`. Venezuela: `false` since 2026-12-22. Florida: `true`.

When intake is closed:

| Surface | Behaviour |
|---|---|
| API paths that create new public records (`src/lib/intake/index.ts`, 13 paths, including service-status reports) | `POST`/`PUT`/`PATCH` answer **410** `intake_closed` from middleware, before rate limiting. `GET` is unchanged. |
| Forms: report a missing person, need help, collection point, connectivity, property assessment, rescuer check-in, service status | Replaced by a bilingual notice (`IntakeClosedNotice`). |
| Mixed pages: community wall, events calendar, resource exchange, volunteers, person notes | Lists stay; the "add" buttons hide and the notice shows. |
| Offline queue | Items answered with 410 are dropped instead of retrying forever. |

Stay open on purpose: search, every existing record, removal requests, contact requests, flags, claims, feedback, the AI assistant and photo search (lean mode still applies).

The notice links to the demo when `intake.demoUrl` is set, otherwise to the public GitHub project, and gives the contact email for correcting or removing a record.

## Database gate (migration 026)

Three tables keep anon INSERT for the submit paths (`missing_persons`, `community_wall`, `missing_person_notes`), so a caller with the public anon key could insert directly. Migration `026_intake_gate.sql` adds one RESTRICTIVE INSERT policy per table, which checks `public.vigil_intake_open()`. The function reads `vigil_settings.intake_open` and defaults to open, so applying the migration alone changes nothing. Existing policies, grants and rows are untouched.

**To close the database side on Venezuela**, someone with access to that Supabase project applies 026 and then runs:

```sql
INSERT INTO public.vigil_settings (key, value)
VALUES ('intake_open', 'false'::jsonb)
ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = now();
```

Until that runs, the app-level closure (middleware 410 and hidden forms) is in force, but direct PostgREST inserts with the anon key are not yet blocked.

## Not in this change

- No data is deleted, moved or anonymised. Retention of the real Venezuela records is a separate decision for the director and a lawyer.
- The public demo (synthetic data only) and the landing page come next.

## Evidence

- `tsc`, lint, `validate-deployments`, 66/66 tests (3 new for the intake switch).
- Local Venezuela build: `POST /api/missing-persons/submit`, `/api/map-markers/submit` and `/api/events` return 410; `/api/removal-request` and `/api/feedback/submit` still reach their handlers; `/reportar`, `/necesito-ayuda` and `/equipo-activo` show the notice; `/buscar` does not.

## Reverting

Set `intake.open: true` in `venezuela.crisis.ts`, or revert the PR.
