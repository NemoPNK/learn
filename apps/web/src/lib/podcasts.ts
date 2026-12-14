/**
 * Épisodes audio de révision, servis en fichiers statiques depuis `public/podcasts/`.
 * Pour chaque épisode : `<cours>/<chapitre>.mp3` (l'audio) et `.txt` (la transcription).
 * Ajouter un épisode = déposer les deux fichiers et l'inscrire ici.
 */
const episodes: Record<string, Record<string, { minutes: number }>> = {
  'cda-m02': {
    'concevoir-avant-de-coder': { minutes: 6 },
    'frontend-et-contrat-api': { minutes: 7 },
    figma: { minutes: 6 },
    'html-css': { minutes: 6 },
    'accessibilite-rgaa': { minutes: 6 },
    'javascript-moderne': { minutes: 6 },
    'typescript-outillage': { minutes: 6 },
    'composants-react': { minutes: 6 },
    'etat-et-effets': { minutes: 6 },
    'formulaires-validation': { minutes: 6 },
    'router-et-query': { minutes: 6 },
    'authentification-etat-global': { minutes: 6 },
    'qualite-tests-securite': { minutes: 6 },
    'performances-compatibilite': { minutes: 6 },
  },
};

export function podcastFor(course: string, chapter: string) {
  const e = episodes[course]?.[chapter];
  if (!e) return null;
  const base = `/podcasts/${course}/${chapter}`;
  return { ...e, audio: `${base}.mp3`, transcript: `${base}.txt` };
}
