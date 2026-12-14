/** Logique pure de l'examen blanc : tirage et bilan. Testable sans base. */

/** Mélange de Fisher-Yates (copie, l'entrée n'est pas modifiée). */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

/**
 * Tire `size` questions en répartissant au mieux entre les chapitres (tour à tour),
 * pour qu'un examen couvre tout le cours au lieu de piocher dans un seul chapitre.
 */
export function drawAcrossChapters<T extends { chapterId: string }>(
  items: readonly T[],
  size: number,
  random: () => number = Math.random,
): T[] {
  const byChapter = new Map<string, T[]>();
  for (const item of shuffle(items, random)) {
    const list = byChapter.get(item.chapterId) ?? [];
    list.push(item);
    byChapter.set(item.chapterId, list);
  }
  const queues = shuffle([...byChapter.values()], random);
  const picked: T[] = [];
  while (picked.length < size && queues.some((q) => q.length > 0)) {
    for (const q of queues) {
      const next = q.shift();
      if (next && picked.length < size) picked.push(next);
    }
  }
  return shuffle(picked, random);
}

type Graded<C> = { correct: boolean; chapter: C };

/** Score par chapitre, dans l'ordre des chapitres. */
export function scoreByChapter<C extends { number: number }>(graded: readonly Graded<C>[]) {
  const map = new Map<number, C & { correct: number; total: number }>();
  for (const g of graded) {
    const row = map.get(g.chapter.number) ?? { ...g.chapter, correct: 0, total: 0 };
    row.total += 1;
    if (g.correct) row.correct += 1;
    map.set(g.chapter.number, row);
  }
  return [...map.values()].sort((a, b) => a.number - b.number);
}
