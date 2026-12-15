-- Migration additive : illustration des prestations.
ALTER TABLE "services" ADD COLUMN IF NOT EXISTS "image" TEXT;
