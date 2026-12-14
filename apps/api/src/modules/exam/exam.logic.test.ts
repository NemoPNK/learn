import { describe, expect, it } from 'vitest';
import { drawAcrossChapters, scoreByChapter, shuffle } from './exam.logic.js';

const items = ['a', 'b', 'c'].flatMap((chapterId) =>
  Array.from({ length: 10 }, (_, i) => ({ id: `${chapterId}${i}`, chapterId })),
);

describe('shuffle', () => {
  it('garde les mêmes éléments sans modifier l’entrée', () => {
    const input = [1, 2, 3, 4, 5];
    const out = shuffle(input);
    expect(out.toSorted()).toEqual(input);
    expect(input).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('drawAcrossChapters', () => {
  it('tire la taille demandée, sans doublon', () => {
    const drawn = drawAcrossChapters(items, 20);
    expect(drawn).toHaveLength(20);
    expect(new Set(drawn.map((d) => d.id)).size).toBe(20);
  });

  it('répartit entre tous les chapitres', () => {
    const drawn = drawAcrossChapters(items, 9);
    const counts = ['a', 'b', 'c'].map((c) => drawn.filter((d) => d.chapterId === c).length);
    expect(counts).toEqual([3, 3, 3]);
  });

  it('s’arrête quand il n’y a plus de questions', () => {
    expect(drawAcrossChapters(items.slice(0, 4), 20)).toHaveLength(4);
  });
});

describe('scoreByChapter', () => {
  it('compte les bonnes réponses par chapitre, triées par numéro', () => {
    const rows = scoreByChapter([
      { correct: true, chapter: { number: 2, title: 'B' } },
      { correct: false, chapter: { number: 1, title: 'A' } },
      { correct: true, chapter: { number: 2, title: 'B' } },
    ]);
    expect(rows).toEqual([
      { number: 1, title: 'A', correct: 0, total: 1 },
      { number: 2, title: 'B', correct: 2, total: 2 },
    ]);
  });
});
