import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  loadSettings,
  runReducer,
  shortcutFor,
  startRun,
  toSpeech,
} from './playState';

describe('loadSettings', () => {
  it('garde les valeurs autorisées et remplace le reste', () => {
    expect(loadSettings('{"question":12,"answer":4,"voice":true}')).toEqual({
      question: 12,
      answer: 4,
      voice: true,
    });
    expect(loadSettings('{"question":999,"answer":"x"}')).toEqual(DEFAULT_SETTINGS);
    expect(loadSettings('pas du json')).toEqual(DEFAULT_SETTINGS);
    expect(loadSettings(null)).toEqual(DEFAULT_SETTINGS);
  });
});

describe('toSpeech', () => {
  it('retire le Markdown et les blocs de code', () => {
    expect(toSpeech('Que fait **`useState`** ?\n\n```ts\nconst a = 1;\n```')).toBe(
      'Que fait useState ?',
    );
    expect(toSpeech('Voir [la doc](https://react.dev)')).toBe('Voir la doc');
  });
});

describe('shortcutFor', () => {
  it('associe les touches aux actions', () => {
    expect(shortcutFor('ArrowRight')).toBe('known');
    expect(shortcutFor('K')).toBe('known');
    expect(shortcutFor('j')).toBe('unknown');
    expect(shortcutFor(' ')).toBe('pause');
    expect(shortcutFor('a')).toBeNull();
  });
});

describe('runReducer', () => {
  const tick = (ms: number) => ({ type: 'tick' as const, ms, questionMs: 8000, answerMs: 6000 });

  it('montre la réponse puis passe à la carte suivante tout seul', () => {
    let s = startRun(2);
    s = runReducer(s, tick(7000));
    expect(s.phase).toBe('question');
    s = runReducer(s, tick(1000));
    expect(s).toMatchObject({ phase: 'answer', elapsed: 0, index: 0 });
    s = runReducer(s, tick(6000));
    expect(s).toMatchObject({ phase: 'question', index: 1, known: 0, unknown: 0 });
  });

  it('ne bouge pas en pause', () => {
    const s = runReducer(runReducer(startRun(3), { type: 'pause' }), tick(60000));
    expect(s).toMatchObject({ index: 0, phase: 'question', elapsed: 0 });
  });

  it('compte les réponses et termine le paquet', () => {
    let s = startRun(2);
    s = runReducer(s, { type: 'mark', known: true });
    s = runReducer(s, { type: 'reveal' });
    expect(s.phase).toBe('answer');
    s = runReducer(s, { type: 'mark', known: false });
    expect(s).toMatchObject({ known: 1, unknown: 1, done: true });
    expect(runReducer(s, { type: 'mark', known: true })).toBe(s);
  });
});
