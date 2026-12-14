import { describe, expect, it } from 'vitest';
import {
  isCorrect,
  normalizeAnswer,
  questionSchema,
  toPublicQuestion,
  type Question,
} from './content.js';

const single: Question = questionSchema.parse({
  id: 'q1',
  type: 'single',
  prompt: 'Quelle balise ?',
  choices: [
    { id: 'a', label: 'div' },
    { id: 'b', label: 'button' },
  ],
  answer: 'b',
  explanation: 'Un bouton déclenche une action.',
});

const multi: Question = questionSchema.parse({
  id: 'q2',
  type: 'multi',
  prompt: 'Lesquels ?',
  choices: [
    { id: 'a', label: 'A' },
    { id: 'b', label: 'B' },
    { id: 'c', label: 'C' },
  ],
  answer: ['a', 'c'],
  explanation: '…',
});

const predict: Question = questionSchema.parse({
  id: 'q3',
  type: 'predict',
  prompt: 'Qu’affiche ce code ?',
  code: 'console.log(typeof null)',
  answer: 'object',
  explanation: 'Bizarrerie historique.',
});

describe('isCorrect', () => {
  it('corrige un choix unique', () => {
    expect(isCorrect(single, 'b')).toBe(true);
    expect(isCorrect(single, 'a')).toBe(false);
    expect(isCorrect(single, ['b'])).toBe(false);
  });

  it('exige tous les bons choix et aucun mauvais', () => {
    expect(isCorrect(multi, ['c', 'a'])).toBe(true);
    expect(isCorrect(multi, ['a'])).toBe(false);
    expect(isCorrect(multi, ['a', 'b', 'c'])).toBe(false);
  });

  it('tolère casse, espaces et guillemets en prédiction', () => {
    expect(isCorrect(predict, '  "Object" ')).toBe(true);
    expect(isCorrect(predict, 'null')).toBe(false);
  });
});

describe('toPublicQuestion', () => {
  it('ne divulgue ni réponse ni explication', () => {
    for (const q of [single, multi, predict]) {
      const pub = toPublicQuestion(q);
      expect(pub).not.toHaveProperty('answer');
      expect(pub).not.toHaveProperty('explanation');
      expect(pub).not.toHaveProperty('accept');
    }
  });
});

it('normalizeAnswer', () => {
  expect(normalizeAnswer(' `Hello   World` ')).toBe('hello world');
});
