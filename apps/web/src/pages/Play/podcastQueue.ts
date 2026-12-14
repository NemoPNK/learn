import type { CourseCards } from '@learn/shared';
import type { CardMarks } from '../../lib/cards';
import { podcastFor } from '../../lib/podcasts';

/** Un épisode à écouter, avec le nombre de cartes « à revoir » de son chapitre. */
export type Episode = {
  chapter: { number: number; title: string; slug: string };
  audio: string;
  transcript: string;
  minutes: number;
  misses: number;
};

/** 'faibles' : les chapitres les plus ratés d'abord ; 'tout' : dans l'ordre ; sinon un chapitre. */
export type PodcastSource = 'faibles' | 'tout' | string;

/** Épisodes du cours qui existent, avec les erreurs (cartes « à revoir ») par chapitre. */
export function courseEpisodes(course: string, data: CourseCards, marks: CardMarks): Episode[] {
  return data.chapters.flatMap((c) => {
    const p = podcastFor(course, c.slug);
    if (!p) return [];
    const misses = c.cards.filter((card) => marks[card.id]?.known === false).length;
    return [{ chapter: { number: c.number, title: c.title, slug: c.slug }, ...p, misses }];
  });
}

/** File de lecture pour le mode jeu. */
export function podcastQueue(episodes: Episode[], source: PodcastSource): Episode[] {
  const inOrder = [...episodes].sort((a, b) => a.chapter.number - b.chapter.number);
  if (source === 'tout') return inOrder;
  if (source === 'faibles') {
    // Tri stable : à erreurs égales, l'ordre du cours.
    return inOrder.sort((a, b) => b.misses - a.misses);
  }
  return inOrder.filter((e) => e.chapter.slug === source);
}
