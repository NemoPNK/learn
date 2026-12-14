import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, loadSettings, readingMs, toSpeech } from './playState';

describe('loadSettings', () => {
  it('garde les valeurs autorisées, voix active par défaut', () => {
    expect(loadSettings('{"think":8,"voice":false}')).toEqual({ think: 8, voice: false });
    expect(loadSettings('{"think":99}')).toEqual(DEFAULT_SETTINGS);
    expect(loadSettings('pas du json')).toEqual(DEFAULT_SETTINGS);
  });
});

describe('toSpeech', () => {
  it('retire le Markdown et dit les flèches', () => {
    expect(toSpeech('**DNS** → `TCP`')).toBe('DNS , puis TCP');
    expect(toSpeech('Voir [la doc](https://react.dev)\n\n```ts\nx\n```')).toBe('Voir la doc');
  });
});

describe('readingMs', () => {
  it('laisse au moins 2,5 s', () => {
    expect(readingMs('court')).toBe(2500);
    expect(readingMs(Array.from({ length: 30 }, () => 'mot').join(' '))).toBe(10000);
  });
});
