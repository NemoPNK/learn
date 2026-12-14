import { describe, expect, it } from 'vitest';
import { buildDeck, readMarks, type DeckCard } from './cards';

const card = (id: string): DeckCard => ({
  id,
  front: id,
  back: 'b',
  chapter: { number: 1, title: 't', slug: 's' },
});

describe('buildDeck', () => {
  const cards = ['a', 'b', 'c', 'd'].map(card);
  const marks = { a: { known: true, at: 1 }, b: { known: false, at: 1 } };

  it('met les « à revoir » en premier, puis les jamais vues, puis les sues', () => {
    expect(buildDeck(cards, marks, { size: 10 }).map((c) => c.id)[0]).toBe('b');
    expect(
      buildDeck(cards, marks, { size: 10 })
        .map((c) => c.id)
        .at(-1),
    ).toBe('a');
  });

  it('respecte la taille et le filtre « à revoir »', () => {
    expect(buildDeck(cards, marks, { size: 2 })).toHaveLength(2);
    expect(buildDeck(cards, marks, { size: 10, onlyReview: true }).map((c) => c.id)).toEqual(['b']);
  });
});

describe('readMarks', () => {
  it('ignore un stockage illisible', () => {
    expect(readMarks('nope')).toEqual({});
    expect(readMarks('{"x":{"known":false,"at":3},"y":5}')).toEqual({ x: { known: false, at: 3 } });
  });
});
