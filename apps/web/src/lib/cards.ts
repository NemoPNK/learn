import type { CourseCards, RevisionCard } from '@learn/shared';

/** Ce que l'on retient de chaque carte : su ou à revoir, et quand. Gardé dans le navigateur. */
export type CardMark = { known: boolean; at: number };
export type CardMarks = Record<string, CardMark>;
export type DeckCard = RevisionCard & { chapter: { number: number; title: string; slug: string } };

const KEY = 'learn.cards';

export function readMarks(raw: string | null): CardMarks {
  if (!raw) return {};
  try {
    const v: unknown = JSON.parse(raw);
    if (typeof v !== 'object' || v === null) return {};
    const out: CardMarks = {};
    for (const [id, m] of Object.entries(v)) {
      if (typeof m === 'object' && m !== null && 'known' in m && 'at' in m) {
        out[id] = { known: m.known === true, at: Number(m.at) || 0 };
      }
    }
    return out;
  } catch {
    return {};
  }
}

export const marksStore = {
  read: () => readMarks(localStorage.getItem(KEY)),
  mark(id: string, known: boolean) {
    const all = marksStore.read();
    all[id] = { known, at: Date.now() };
    localStorage.setItem(KEY, JSON.stringify(all));
  },
};

export function allCards(data: CourseCards): DeckCard[] {
  return data.chapters.flatMap((c) =>
    c.cards.map((card) => ({
      ...card,
      chapter: { number: c.number, title: c.title, slug: c.slug },
    })),
  );
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

/** Paquet : les « à revoir » d'abord, puis les jamais vues, puis les sues (chaque groupe mélangé). */
export function buildDeck(
  cards: DeckCard[],
  marks: CardMarks,
  opts: { size: number; onlyReview?: boolean },
  random: () => number = Math.random,
): DeckCard[] {
  const review = cards.filter((c) => marks[c.id]?.known === false);
  if (opts.onlyReview) return shuffle(review, random).slice(0, opts.size);
  const unseen = cards.filter((c) => !marks[c.id]);
  const known = cards.filter((c) => marks[c.id]?.known === true);
  return [...shuffle(review, random), ...shuffle(unseen, random), ...shuffle(known, random)].slice(
    0,
    opts.size,
  );
}
