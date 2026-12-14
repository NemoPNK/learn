import { describe, expect, it } from 'vitest';
import { applyOutcome, initialState, interleave, isMastered } from './review.logic.js';

const DAY = 24 * 60 * 60 * 1000;
const t0 = new Date('2026-12-14T10:00:00Z');
const at = (days: number) => new Date(t0.getTime() + days * DAY);

describe('applyOutcome', () => {
  it('programme le premier rappel le lendemain après une réussite', () => {
    const s = applyOutcome(initialState(t0), { correct: true, confidence: 'SURE' }, t0);
    expect(s.intervalDays).toBe(1);
    expect(s.successCount).toBe(1);
    expect(s.nextReviewAt).toEqual(at(1));
  });

  it('allonge l’intervalle à chaque réussite espacée : 1, 3, 7, 21, 60, 60', () => {
    let s = initialState(t0);
    let day = 0;
    const seen: number[] = [];
    for (let i = 0; i < 6; i++) {
      s = applyOutcome(s, { correct: true, confidence: 'HESITANT' }, at(day));
      seen.push(s.intervalDays);
      day += s.intervalDays;
    }
    expect(seen).toEqual([1, 3, 7, 21, 60, 60]);
  });

  it('ne compte pas deux réussites le même jour', () => {
    const s1 = applyOutcome(initialState(t0), { correct: true, confidence: 'SURE' }, t0);
    const s2 = applyOutcome(
      s1,
      { correct: true, confidence: 'SURE' },
      new Date(t0.getTime() + 3600_000),
    );
    expect(s2.successCount).toBe(1);
    expect(isMastered(s2)).toBe(false);
  });

  it('déclare maîtrisée après deux réussites espacées', () => {
    const s1 = applyOutcome(initialState(t0), { correct: true, confidence: 'SURE' }, t0);
    const s2 = applyOutcome(s1, { correct: true, confidence: 'SURE' }, at(1));
    expect(isMastered(s2)).toBe(true);
  });

  it('ramène à J+1 après un échec', () => {
    const s1 = applyOutcome(initialState(t0), { correct: true, confidence: 'SURE' }, t0);
    const s2 = applyOutcome(s1, { correct: true, confidence: 'SURE' }, at(1));
    const s3 = applyOutcome(s2, { correct: false, confidence: 'SURE' }, at(4));
    expect(s3.intervalDays).toBe(1);
    expect(s3.successCount).toBe(1);
    expect(s3.nextReviewAt).toEqual(at(5));
  });

  it('traite une bonne réponse « au hasard » comme un échec', () => {
    const s = applyOutcome(initialState(t0), { correct: true, confidence: 'GUESS' }, t0);
    expect(s.successCount).toBe(0);
    expect(s.intervalDays).toBe(1);
  });
});

describe('interleave', () => {
  it('évite deux questions du même chapitre à la suite', () => {
    const items = [
      { id: 1, chapterId: 'a' },
      { id: 2, chapterId: 'a' },
      { id: 3, chapterId: 'b' },
      { id: 4, chapterId: 'b' },
      { id: 5, chapterId: 'c' },
    ];
    const out = interleave(items);
    expect(out).toHaveLength(5);
    for (let i = 1; i < out.length; i++) expect(out[i]?.chapterId).not.toBe(out[i - 1]?.chapterId);
  });
});
