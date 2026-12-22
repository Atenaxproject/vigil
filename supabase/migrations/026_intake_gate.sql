-- ============================================================
-- VIGIL — Intake gate at the database (prompt 92)
--
-- Why: an archived deployment (Venezuela since 2026-12-22) closes public
-- intake in Next.js (middleware 410 + hidden forms), but three tables keep
-- anon INSERT for the submit paths (migration 024, section B/C):
-- missing_persons, community_wall, missing_person_notes. A caller holding
-- the public anon key could still insert directly through PostgREST.
--
-- What: one RESTRICTIVE INSERT policy per table, AND-ed with the existing
-- permissive policies, so it changes nothing while intake is open and
-- blocks anon/authenticated inserts once it is closed. Existing policies,
-- grants and rows are untouched. The service role (admin tools, API
-- routes that use it) bypasses RLS as before.
--
-- Default: intake OPEN when no setting row exists, so applying this file
-- alone changes no behaviour. To close a deployment's intake, run once on
-- THAT deployment's database:
--   INSERT INTO public.vigil_settings (key, value)
--   VALUES ('intake_open', 'false'::jsonb)
--   ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = now();
-- To reopen: same statement with 'true'.
--
-- Idempotent. No data is changed or deleted.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.vigil_settings (
  key        text PRIMARY KEY,
  value      jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Settings are read only through the SECURITY DEFINER function below.
ALTER TABLE public.vigil_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.vigil_settings FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.vigil_intake_open()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(
    (SELECT (value)::text::boolean FROM public.vigil_settings WHERE key = 'intake_open'),
    true
  );
$$;

REVOKE ALL ON FUNCTION public.vigil_intake_open() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.vigil_intake_open() TO anon, authenticated;

DROP POLICY IF EXISTS "intake_open_gate" ON public.missing_persons;
CREATE POLICY "intake_open_gate" ON public.missing_persons
  AS RESTRICTIVE FOR INSERT TO anon, authenticated
  WITH CHECK (public.vigil_intake_open());

DROP POLICY IF EXISTS "intake_open_gate" ON public.community_wall;
CREATE POLICY "intake_open_gate" ON public.community_wall
  AS RESTRICTIVE FOR INSERT TO anon, authenticated
  WITH CHECK (public.vigil_intake_open());

DROP POLICY IF EXISTS "intake_open_gate" ON public.missing_person_notes;
CREATE POLICY "intake_open_gate" ON public.missing_person_notes
  AS RESTRICTIVE FOR INSERT TO anon, authenticated
  WITH CHECK (public.vigil_intake_open());
