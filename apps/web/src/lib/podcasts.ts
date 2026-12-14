/**
 * Épisodes audio de révision, servis en fichiers statiques depuis `public/podcasts/`.
 * Pour chaque épisode : `<cours>/<chapitre>.mp3` (l'audio) et `.txt` (la transcription).
 * Ajouter un épisode = déposer les deux fichiers et l'inscrire ici.
 */
const episodes: Record<string, Record<string, { minutes: number }>> = {
  'cda-m02': {
    'concevoir-avant-de-coder': { minutes: 6 },
  },
};

export function podcastFor(course: string, chapter: string) {
  const e = episodes[course]?.[chapter];
  if (!e) return null;
  const base = `/podcasts/${course}/${chapter}`;
  return { ...e, audio: `${base}.mp3`, transcript: `${base}.txt` };
}
