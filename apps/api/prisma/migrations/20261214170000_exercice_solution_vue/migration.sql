-- Un exercice « réussi » après avoir vu la solution n'est pas validé : il repasse à refaire.
UPDATE "ExerciseProgress" SET "status" = 'STRUGGLED' WHERE "status" = 'DONE' AND "solutionViewed" = true;
