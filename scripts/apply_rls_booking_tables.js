/**
 * Applique le durcissement RLS (LOT 7) sur les tables de booking + reservations.
 * Équivalent programmatique de scripts/harden_rls_booking_tables.sql.
 *
 * - Prisma se connecte avec le rôle postgres (owner) : bypass RLS (pas de FORCE),
 *   donc l'app et les webhooks continuent de fonctionner normalement.
 * - RLS activée + seul service_role autorisé => anon/authenticated bloqués.
 *
 * Usage : node scripts/apply_rls_booking_tables.js
 */
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const BOOKING_TABLES = [
  "availability_rules",
  "availability_slots",
  "unavailabilities",
  "slot_locks",
  "google_calendar_tokens",
];

const PERMISSIVE_POLICIES = (t) => [
  `Public can read ${t}`,
  `Public can insert ${t}`,
  `Public can manage ${t}`,
  `Public can update ${t}`,
  `Public can delete ${t}`,
  "Enable read access for all users",
  "Enable insert/update/delete for all users",
];

async function run(sql) {
  await prisma.$executeRawUnsafe(sql);
}

(async () => {
  try {
    for (const t of BOOKING_TABLES) {
      await run(`ALTER TABLE public."${t}" ENABLE ROW LEVEL SECURITY`);
      for (const pol of PERMISSIVE_POLICIES(t)) {
        await run(`DROP POLICY IF EXISTS "${pol}" ON public."${t}"`);
      }
      const servicePolicy = `Service role can manage ${t}`;
      await run(`DROP POLICY IF EXISTS "${servicePolicy}" ON public."${t}"`);
      await run(
        `CREATE POLICY "${servicePolicy}" ON public."${t}" FOR ALL TO service_role USING (true) WITH CHECK (true)`
      );
      console.log(`OK  ${t}  (RLS on, service_role only)`);
    }

    // reservations : retirer l'INSERT public, garder service_role
    await run(`ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY`);
    await run(
      `DROP POLICY IF EXISTS "Public can insert reservations" ON public.reservations`
    );
    await run(
      `DROP POLICY IF EXISTS "Service role can manage reservations" ON public.reservations`
    );
    await run(
      `CREATE POLICY "Service role can manage reservations" ON public.reservations FOR ALL TO service_role USING (true) WITH CHECK (true)`
    );
    console.log("OK  reservations  (public INSERT removed, service_role only)");

    // Vérification
    const rows = await prisma.$queryRawUnsafe(`
      SELECT t.tablename AS "table", t.rowsecurity AS "rls",
        (SELECT COUNT(*) FROM pg_policies p WHERE p.tablename = t.tablename)::int AS "policies"
      FROM pg_tables t
      WHERE t.schemaname = 'public'
        AND t.tablename IN ('availability_rules','availability_slots','unavailabilities','slot_locks','google_calendar_tokens','reservations')
      ORDER BY t.tablename;`);
    console.table(rows);
  } catch (e) {
    console.error("FAILED:", e.message);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
})();
