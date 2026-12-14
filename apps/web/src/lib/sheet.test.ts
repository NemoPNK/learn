import { describe, expect, it } from 'vitest';
import { splitSheet } from './sheet';

describe('splitSheet', () => {
  it('sépare le bloc « À retenir » du reste de la fiche', () => {
    const s = splitSheet('## À retenir\n\n1. Un\n2. Deux\n\n## Lint\n\nTexte');
    expect(s.essentials).toBe('1. Un\n2. Deux');
    expect(s.rest).toBe('## Lint\n\nTexte');
  });

  it('laisse une fiche sans bloc intacte', () => {
    expect(splitSheet('## Lint\n\nTexte')).toEqual({ essentials: null, rest: '## Lint\n\nTexte' });
  });

  it('accepte une fiche réduite à son bloc', () => {
    expect(splitSheet('## À retenir\n\n1. Un\n')).toEqual({ essentials: '1. Un', rest: '' });
  });
});
