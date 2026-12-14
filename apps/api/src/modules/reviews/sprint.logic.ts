import { drawAcrossChapters } from '../exam/exam.logic.js';
import { interleave } from './review.logic.js';

type Item = { id: string; chapterId: string };

/**
 * Série flash : rappels dus d'abord, puis points faibles, puis questions tirées
 * dans tous les chapitres pour compléter. Jamais deux fois la même question.
 */
export function pickSprint<T extends Item>(
  due: T[],
  weak: T[],
  pool: T[],
  size: number,
  random: () => number = Math.random,
): T[] {
  const picked: T[] = [];
  const seen = new Set<string>();
  const take = (items: T[]) => {
    for (const item of items) {
      if (picked.length >= size) return;
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      picked.push(item);
    }
  };
  take(interleave(due, random));
  take(weak);
  take(
    drawAcrossChapters(
      pool.filter((q) => !seen.has(q.id)),
      size - picked.length,
      random,
    ),
  );
  return picked;
}
