import { describe, expect, it } from 'vitest';
import { formatClock, normalize } from './examState';

describe('formatClock', () => {
  it('affiche minutes et secondes sur deux chiffres', () => {
    expect(formatClock(1200)).toBe('20:00');
    expect(formatClock(65.2)).toBe('01:06');
    expect(formatClock(-3)).toBe('00:00');
  });
});

describe('normalize', () => {
  it('traite une réponse vide comme « sans réponse »', () => {
    expect(normalize('  ')).toBeNull();
    expect(normalize([])).toBeNull();
    expect(normalize(null)).toBeNull();
    expect(normalize('42')).toBe('42');
    expect(normalize(['a'])).toEqual(['a']);
  });
});
