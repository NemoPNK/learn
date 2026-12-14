import { z } from 'zod';

/**
 * Format du contenu pédagogique (fichiers YAML dans /content).
 * Les réponses attendues restent côté serveur : voir les schémas « publics » plus bas.
 */

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug en minuscules et tirets');
const md = z.string().min(1);
const officialUrl = z.url().refine((u) => u.startsWith('https://'), 'URL https obligatoire');

export const choiceSchema = z.object({ id: z.string().min(1), label: md });

const questionBase = {
  id: slug,
  prompt: md,
  code: z.string().optional(),
  explanation: md,
};

export const questionSchema = z.discriminatedUnion('type', [
  z.object({
    ...questionBase,
    type: z.literal('single'),
    choices: z.array(choiceSchema).min(2),
    answer: z.string(),
  }),
  z.object({
    ...questionBase,
    type: z.literal('multi'),
    choices: z.array(choiceSchema).min(2),
    answer: z.array(z.string()).min(1),
  }),
  z.object({
    ...questionBase,
    type: z.literal('predict'),
    code: z.string().min(1),
    answer: z.string().min(1),
    /** Autres formulations acceptées. */
    accept: z.array(z.string()).default([]),
  }),
]);

export type Question = z.infer<typeof questionSchema>;

export const docLinkSchema = z.object({ label: z.string().min(1), url: officialUrl });

export const stepSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('text'), title: z.string().optional(), md }),
  z.object({ type: z.literal('tip'), md }),
  z.object({
    type: z.literal('code'),
    title: z.string().optional(),
    lang: z.string().default('tsx'),
    code: z.string().min(1),
    caption: z.string().optional(),
  }),
  z.object({ type: z.literal('question'), question: questionSchema }),
  z.object({ type: z.literal('docs'), links: z.array(docLinkSchema).min(1) }),
]);

export type Step = z.infer<typeof stepSchema>;

export const lessonSchema = z.object({
  slug,
  title: z.string().min(1),
  minutes: z.number().int().min(1).max(10),
  steps: z.array(stepSchema).min(1),
});

export const exerciseSchema = z.object({
  slug,
  title: z.string().min(1),
  minutes: z.number().int().min(1).max(240),
  goal: md,
  statement: md,
  hints: z.array(md).min(1),
  solution: md,
});

/** Carte de révision : une notion au recto, le point clé (et le piège) au verso. */
export const cardSchema = z.object({
  id: slug,
  front: z.string().min(1).max(120),
  back: md,
  trap: md.optional(),
});
export type Card = z.infer<typeof cardSchema>;

export const chapterSchema = z.object({
  slug,
  number: z.number().int().min(1),
  title: z.string().min(1),
  goal: md,
  lessons: z.array(lessonSchema).min(1),
  exercises: z.array(exerciseSchema).default([]),
  quiz: z.array(questionSchema).min(1),
  sheet: md,
  cards: z
    .array(cardSchema)
    .default([])
    .refine((c) => new Set(c.map((x) => x.id)).size === c.length, 'Identifiant de carte en double'),
});

export const courseSchema = z.object({
  slug,
  title: z.string().min(1),
  subtitle: z.string().optional(),
  description: md,
});

export type ChapterContent = z.infer<typeof chapterSchema>;
export type CourseContent = z.infer<typeof courseSchema>;

/** Version envoyée au navigateur : sans la réponse. */
export type PublicQuestion =
  | Omit<Extract<Question, { type: 'single' }>, 'answer' | 'explanation'>
  | Omit<Extract<Question, { type: 'multi' }>, 'answer' | 'explanation'>
  | Omit<Extract<Question, { type: 'predict' }>, 'answer' | 'explanation' | 'accept'>;

export function toPublicQuestion(q: Question): PublicQuestion {
  if (q.type === 'predict') {
    const { answer: _a, explanation: _e, accept: _acc, ...rest } = q;
    return rest;
  }
  const { answer: _a, explanation: _e, ...rest } = q;
  return rest;
}

export type PublicStep =
  | Exclude<Step, { type: 'question' }>
  | { type: 'question'; question: PublicQuestion };

/** Normalise une réponse libre (prédiction de sortie) pour la comparer. */
export function normalizeAnswer(value: string): string {
  return value
    .trim()
    .replace(/^["'`]|["'`]$/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

/** Corrige une réponse. `response` : id choisi, liste d'ids ou texte. */
export function isCorrect(q: Question, response: string | string[]): boolean {
  switch (q.type) {
    case 'single':
      return typeof response === 'string' && response === q.answer;
    case 'multi': {
      if (!Array.isArray(response)) return false;
      const expected = new Set(q.answer);
      return response.length === expected.size && response.every((r) => expected.has(r));
    }
    case 'predict': {
      if (typeof response !== 'string') return false;
      const given = normalizeAnswer(response);
      return [q.answer, ...q.accept].some((a) => normalizeAnswer(a) === given);
    }
  }
}
