import { z } from 'zod';

/** Contrat des routes de l'API (corps de requête et réponses). */

export const confidenceSchema = z.enum(['SURE', 'HESITANT', 'GUESS']);
export type Confidence = z.infer<typeof confidenceSchema>;

export const answerContextSchema = z.enum(['LESSON', 'QUIZ', 'REVIEW', 'EXAM']);

export const answerRequestSchema = z.object({
  response: z.union([z.string().max(500), z.array(z.string().max(100)).max(20)]),
  confidence: confidenceSchema,
  context: answerContextSchema,
});
export type AnswerRequest = z.infer<typeof answerRequestSchema>;

export const answerResultSchema = z.object({
  correct: z.boolean(),
  /** Réponse attendue, lisible (libellé des bons choix ou texte). */
  expected: z.array(z.string()),
  explanation: z.string(),
  nextReviewInDays: z.number().int().nullable(),
});
export type AnswerResult = z.infer<typeof answerResultSchema>;

export const lessonProgressRequestSchema = z.object({
  step: z.number().int().min(0).max(200),
  completed: z.boolean(),
});

export const exerciseResultRequestSchema = z.object({
  status: z.enum(['DONE', 'STRUGGLED']),
  hintsUsed: z.number().int().min(0).max(20),
});

export const progressSchema = z.object({
  lessonsDone: z.number().int(),
  lessonsTotal: z.number().int(),
  exercisesDone: z.number().int(),
  exercisesTotal: z.number().int(),
  questionsMastered: z.number().int(),
  questionsTotal: z.number().int(),
});
export type Progress = z.infer<typeof progressSchema>;

// ---------- Réponses ----------

const publicChoice = z.object({ id: z.string(), label: z.string() });

export const publicQuestionSchema = z.discriminatedUnion('type', [
  z.object({
    id: z.string(),
    type: z.literal('single'),
    prompt: z.string(),
    code: z.string().optional(),
    choices: z.array(publicChoice),
  }),
  z.object({
    id: z.string(),
    type: z.literal('multi'),
    prompt: z.string(),
    code: z.string().optional(),
    choices: z.array(publicChoice),
  }),
  z.object({ id: z.string(), type: z.literal('predict'), prompt: z.string(), code: z.string() }),
]);

export const publicStepSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('text'), title: z.string().optional(), md: z.string() }),
  z.object({ type: z.literal('tip'), md: z.string() }),
  z.object({
    type: z.literal('code'),
    title: z.string().optional(),
    lang: z.string(),
    code: z.string(),
    caption: z.string().optional(),
  }),
  z.object({ type: z.literal('question'), question: publicQuestionSchema }),
  z.object({
    type: z.literal('docs'),
    links: z.array(z.object({ label: z.string(), url: z.string() })),
  }),
]);

export const courseSummarySchema = z.object({
  slug: z.string(),
  title: z.string(),
  subtitle: z.string().nullable(),
  description: z.string(),
  chapterCount: z.number().int(),
  progress: progressSchema,
});
export type CourseSummary = z.infer<typeof courseSummarySchema>;
export const courseListSchema = z.array(courseSummarySchema);

export const chapterSummarySchema = z.object({
  slug: z.string(),
  number: z.number().int(),
  title: z.string(),
  goal: z.string(),
  minutes: z.number().int(),
  progress: progressSchema,
});
export type ChapterSummary = z.infer<typeof chapterSummarySchema>;

export const courseDetailSchema = courseSummarySchema.extend({
  chapters: z.array(chapterSummarySchema),
});
export type CourseDetail = z.infer<typeof courseDetailSchema>;

export const chapterDetailSchema = chapterSummarySchema.extend({
  course: z.object({ slug: z.string(), title: z.string() }),
  lessons: z.array(
    z.object({
      slug: z.string(),
      title: z.string(),
      minutes: z.number().int(),
      stepCount: z.number().int(),
      step: z.number().int(),
      completed: z.boolean(),
    }),
  ),
  exercises: z.array(
    z.object({
      slug: z.string(),
      title: z.string(),
      minutes: z.number().int(),
      status: z.enum(['DONE', 'STRUGGLED']).nullable(),
    }),
  ),
  quizSize: z.number().int(),
  previous: z.object({ slug: z.string(), title: z.string() }).nullable(),
  next: z.object({ slug: z.string(), title: z.string() }).nullable(),
});
export type ChapterDetail = z.infer<typeof chapterDetailSchema>;

export const lessonDetailSchema = z.object({
  slug: z.string(),
  title: z.string(),
  minutes: z.number().int(),
  steps: z.array(publicStepSchema),
  step: z.number().int(),
  completed: z.boolean(),
  /** Leçon suivante du chapitre, ou null si c'est la dernière. */
  next: z.object({ slug: z.string(), title: z.string() }).nullable(),
});
export type LessonDetail = z.infer<typeof lessonDetailSchema>;

export const exerciseDetailSchema = z.object({
  slug: z.string(),
  title: z.string(),
  minutes: z.number().int(),
  goal: z.string(),
  statement: z.string(),
  hints: z.array(z.string()),
  status: z.enum(['DONE', 'STRUGGLED']).nullable(),
  hintsUsed: z.number().int(),
  solutionViewed: z.boolean(),
});
export type ExerciseDetail = z.infer<typeof exerciseDetailSchema>;

export const solutionSchema = z.object({ solution: z.string() });

export const quizSchema = z.object({ questions: z.array(publicQuestionSchema) });

export const sheetSchema = z.object({
  title: z.string(),
  number: z.number().int(),
  sheet: z.string(),
});

/** Toutes les fiches d'un cours, pour réviser de A à Z (et imprimer). */
export const courseSheetsSchema = z.object({
  title: z.string(),
  sheets: z.array(sheetSchema.extend({ slug: z.string() })),
});
export type CourseSheets = z.infer<typeof courseSheetsSchema>;

export const reviewQueueSchema = z.object({
  /** Exercices marqués « à refaire » (ratés ou solution vue). */
  exercises: z
    .array(
      z.object({
        slug: z.string(),
        title: z.string(),
        minutes: z.number().int(),
        chapter: z.object({
          number: z.number().int(),
          title: z.string(),
          slug: z.string(),
          courseSlug: z.string(),
        }),
      }),
    )
    .default([]),
  due: z.number().int(),
  questions: z.array(
    publicQuestionSchema.and(
      z.object({
        chapter: z.object({
          number: z.number().int(),
          title: z.string(),
          courseSlug: z.string(),
          slug: z.string(),
        }),
      }),
    ),
  ),
});
export type ReviewQueue = z.infer<typeof reviewQueueSchema>;

export const dashboardSchema = z.object({
  userName: z.string(),
  reviewsDue: z.number().int(),
  resume: z
    .object({
      courseSlug: z.string(),
      chapterSlug: z.string(),
      chapterNumber: z.number().int(),
      lessonSlug: z.string(),
      lessonTitle: z.string(),
      step: z.number().int(),
      stepCount: z.number().int(),
    })
    .nullable(),
  courses: courseListSchema,
});
export type Dashboard = z.infer<typeof dashboardSchema>;

export const deleteAccountRequestSchema = z.object({ confirm: z.literal('SUPPRIMER') });

/* ---------- Examen blanc ---------- */

export const EXAM_SIZE = 20;
/** Une minute par question. */
export const EXAM_MINUTES = EXAM_SIZE;

const examChapterSchema = z.object({
  number: z.number().int(),
  title: z.string(),
  slug: z.string(),
});

export const examSchema = z.object({
  minutes: z.number().int(),
  questions: z.array(publicQuestionSchema.and(z.object({ chapter: examChapterSchema }))),
});
export type Exam = z.infer<typeof examSchema>;

export const examSubmitRequestSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().max(200),
        /** null : question laissée sans réponse. */
        response: z.union([z.string().max(500), z.array(z.string().max(100)).max(20), z.null()]),
      }),
    )
    .min(1)
    .max(60),
});
export type ExamSubmitRequest = z.infer<typeof examSubmitRequestSchema>;

export const examResultSchema = z.object({
  correct: z.number().int(),
  total: z.number().int(),
  byChapter: z.array(
    examChapterSchema.extend({ correct: z.number().int(), total: z.number().int() }),
  ),
  items: z.array(
    z.object({
      questionId: z.string(),
      prompt: z.string(),
      answered: z.boolean(),
      correct: z.boolean(),
      expected: z.array(z.string()),
      explanation: z.string(),
      chapter: examChapterSchema,
    }),
  ),
});
export type ExamResult = z.infer<typeof examResultSchema>;

/* ---------- Mode jeu (cartes qui défilent seules) ---------- */

export const FLASH_DECK_SIZE = 30;

export const flashCardSchema = z.object({
  id: z.string(),
  prompt: z.string(),
  code: z.string().optional(),
  /** Bonne réponse, lisible (libellés des bons choix ou texte attendu). */
  answer: z.array(z.string()),
  explanation: z.string(),
  /** true : question due en révision aujourd'hui. */
  due: z.boolean(),
  chapter: z.object({ number: z.number().int(), title: z.string() }),
});
export type FlashCard = z.infer<typeof flashCardSchema>;

export const flashDeckSchema = z.object({ cards: z.array(flashCardSchema) });
export type FlashDeck = z.infer<typeof flashDeckSchema>;

export const flashFeedbackRequestSchema = z.object({ known: z.boolean() });
export type FlashFeedbackRequest = z.infer<typeof flashFeedbackRequestSchema>;

// ---------- Révision flash ----------

/** Série courte et chronométrée : questions à choix unique, réponse en un tap. */
export const SPRINT_SIZE = 10;
export const SPRINT_SECONDS = 12;

export const sprintSchema = z.object({
  questions: z.array(
    publicQuestionSchema.and(
      z.object({ chapter: z.object({ number: z.number().int(), title: z.string() }) }),
    ),
  ),
});
export type Sprint = z.infer<typeof sprintSchema>;

/** Série ciblée : quelques questions sur les chapitres dont on vient de revoir les cartes. */
export const sprintQuerySchema = z.object({
  chapters: z
    .string()
    .max(1000)
    .optional()
    .transform((v) => (v ? v.split(',').filter(Boolean).slice(0, 30) : [])),
  size: z.coerce.number().int().min(1).max(SPRINT_SIZE).default(SPRINT_SIZE),
});

// ---------- Cartes de révision ----------

export const revisionCardSchema = z.object({
  id: z.string(),
  front: z.string(),
  back: z.string(),
  trap: z.string().optional(),
});
export type RevisionCard = z.infer<typeof revisionCardSchema>;

export const courseCardsSchema = z.object({
  title: z.string(),
  chapters: z.array(
    z.object({
      slug: z.string(),
      number: z.number().int(),
      title: z.string(),
      cards: z.array(revisionCardSchema),
    }),
  ),
});
export type CourseCards = z.infer<typeof courseCardsSchema>;
