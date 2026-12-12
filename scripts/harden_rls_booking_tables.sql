-- =============================================================================
-- DURCISSEMENT RLS — TABLES DE RÉSERVATION (LOT 7)
-- =============================================================================
-- Objectif :
--   1. Activer RLS sur les tables de booking + google_calendar_tokens, qui
--      n'étaient PAS couvertes par scripts/enable_rls_sabrina_tables.sql.
--      → Sans RLS, la clé anon PUBLIC (NEXT_PUBLIC_SUPABASE_ANON_KEY) pouvait
--        lire/écrire ces tables via PostgREST, y compris les refresh tokens
--        Google Calendar (google_calendar_tokens). FAILLE CRITIQUE.
--   2. Passer ces tables en "deny-by-default" : seul le rôle service_role
--      (backend / prisma) peut agir. anon & authenticated n'ont AUCUN accès.
--   3. Retirer la policy INSERT publique sur reservations (le flux de vente
--      écrit via Server Actions + prisma, jamais via la clé anon).
--
-- IMPORTANT :
--   * Prisma se connecte avec le rôle postgres (propriétaire des tables), qui
--     bypass RLS sauf si FORCE ROW LEVEL SECURITY. On n'active donc PAS FORCE,
--     sinon le site et les webhooks se cassent.
--   * Script idempotent : rejouable sans erreur.
--   * À exécuter dans Supabase → SQL Editor, APRÈS validation explicite.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- A. Tables de booking : RLS activée, accès réservé au service_role
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  t text;
  tables text[] := ARRAY[
    'availability_rules',
    'availability_slots',
    'unavailabilities',
    'slot_locks',
    'google_calendar_tokens'
  ];
BEGIN
  FOREACH t IN ARRAY tables LOOP
    -- Activer RLS (sans FORCE : le rôle postgres/prisma continue de bypasser)
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', t);

    -- Nettoyer d'éventuelles policies permissives publiques préexistantes
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', 'Public can read ' || t, t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', 'Public can insert ' || t, t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', 'Public can manage ' || t, t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', 'Enable read access for all users', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', 'Enable insert/update/delete for all users', t);

    -- Accès complet uniquement pour le backend
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', 'Service role can manage ' || t, t);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL TO service_role USING (true) WITH CHECK (true);',
      'Service role can manage ' || t, t
    );
  END LOOP;
END $$;

-- -----------------------------------------------------------------------------
-- B. reservations : retirer l'INSERT public (le flux passe par prisma)
--    On conserve la policy service_role existante.
-- -----------------------------------------------------------------------------
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can insert reservations" ON public.reservations;

DROP POLICY IF EXISTS "Service role can manage reservations" ON public.reservations;
CREATE POLICY "Service role can manage reservations"
ON public.reservations FOR ALL TO service_role USING (true) WITH CHECK (true);

COMMIT;

-- =============================================================================
-- VÉRIFICATION (à lancer après COMMIT) — toutes les tables doivent afficher
-- rowsecurity = true et un nombre de policies cohérent (1 = service_role only
-- pour les tables de booking, 1 pour reservations).
-- =============================================================================
SELECT
    tablename,
    rowsecurity AS "RLS",
    (SELECT COUNT(*) FROM pg_policies p WHERE p.tablename = t.tablename) AS "Policies"
FROM pg_tables t
WHERE schemaname = 'public'
  AND tablename IN (
    'availability_rules',
    'availability_slots',
    'unavailabilities',
    'slot_locks',
    'google_calendar_tokens',
    'reservations'
  )
ORDER BY tablename;
