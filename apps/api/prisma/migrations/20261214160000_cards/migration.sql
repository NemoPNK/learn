-- Cartes de révision par chapitre (recto, verso, piège)
ALTER TABLE "Chapter" ADD COLUMN "cards" JSONB NOT NULL DEFAULT '[]';
