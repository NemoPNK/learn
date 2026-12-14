import { describe, expect, it } from 'vitest';
import { pickSprint } from './sprint.logic.js';

const q = (id: string, chapterId = 'c1') => ({ id, chapterId });

describe('pickSprint', () => {
  it('met les rappels dus en premier, puis les points faibles', () => {
    const out = pickSprint([q('d1')], [q('w1'), q('d1')], [q('p1'), q('p2'), q('w1')], 3);
    expect(out.map((x) => x.id).slice(0, 2)).toEqual(['d1', 'w1']);
    expect(out).toHaveLength(3);
    expect(new Set(out.map((x) => x.id)).size).toBe(3);
  });

  it('ne dépasse pas la taille demandée', () => {
    const due = Array.from({ length: 15 }, (_, i) => q(`d${i}`, `c${i % 3}`));
    expect(pickSprint(due, [q('w')], [q('p')], 10)).toHaveLength(10);
  });

  it('complète avec le reste du cours quand il n’y a rien à revoir', () => {
    const pool = [q('a', 'c1'), q('b', 'c2'), q('c', 'c3')];
    expect(pickSprint([], [], pool, 10)).toHaveLength(3);
  });
});
