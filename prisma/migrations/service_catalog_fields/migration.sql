-- Migration additive : enrichissement du catalogue de prestations.
-- Aucun impact sur les lignes existantes (valeurs par défaut fournies).

ALTER TABLE "services" ADD COLUMN IF NOT EXISTS "subcategory" TEXT;
ALTER TABLE "services" ADD COLUMN IF NOT EXISTS "sessionsincluded" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "services" ADD COLUMN IF NOT EXISTS "bookingmode" TEXT NOT NULL DEFAULT 'slot';
