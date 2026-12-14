import { describe, expect, it } from 'vitest';
import { summarize } from './flashState';

describe('summarize', () => {
  it('compte les bonnes réponses et le temps moyen sans les temps écoulés', () => {
    const s = summarize([
      { correct: true, timedOut: false, ms: 2000 },
      { correct: false, timedOut: false, ms: 4000 },
      { correct: false, timedOut: true, ms: 12000 },
    ]);
    expect(s).toMatchObject({ correct: 1, total: 3, avgSeconds: 3 });
  });

  it('félicite un sans-faute', () => {
    expect(summarize([{ correct: true, timedOut: false, ms: 1000 }]).message).toMatch(/Sans faute/);
  });

  it('supporte une série vide', () => {
    expect(summarize([])).toMatchObject({ correct: 0, total: 0, avgSeconds: 0 });
  });
});
