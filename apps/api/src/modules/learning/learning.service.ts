import {
  isCorrect,
  questionSchema,
  stepSchema,
  toPublicQuestion,
  type AnswerRequest,
  type AnswerResult,
  type ChapterDetail,
  type CourseDetail,
  cardSchema,
  type CourseCards,
  type CourseSheets,
  type CourseSummary,
  type Dashboard,
  type Exam,
  type ExamResult,
  type ExamSubmitRequest,
  EXAM_MINUTES,
  EXAM_SIZE,
  FLASH_DECK_SIZE,
  type FlashDeck,
  type ExerciseDetail,
  type LessonDetail,
  type PublicStep,
  type Question,
  type ReviewQueue,
  SPRINT_SIZE,
  type Sprint,
} from '@learn/shared';
import { z } from 'zod';
import type { PrismaClient } from '../../generated/prisma/client.js';
import { AppError } from '../../lib/errors.js';
import { drawAcrossChapters, scoreByChapter } from '../exam/exam.logic.js';
import { applyOutcome, initialState, interleave } from '../reviews/review.logic.js';
import { pickSprint } from '../reviews/sprint.logic.js';
import { progressByChapter, sumProgress } from './progress.js';

const stepsSchema = z.array(stepSchema);
const hintsSchema = z.array(z.string());
const REVIEW_BATCH = 20;

const notFound = () => new AppError('NOT_FOUND', 'Contenu introuvable.', 404);

function publicQuestion(q: Question, key: string) {
  return { ...toPublicQuestion(q), id: key };
}

function expectedLabels(q: Question): string[] {
  switch (q.type) {
    case 'single':
      return q.choices.filter((c) => c.id === q.answer).map((c) => c.label);
    case 'multi':
      return q.choices.filter((c) => q.answer.includes(c.id)).map((c) => c.label);
    case 'predict':
      return [q.answer];
  }
}

export function createLearningService(prisma: PrismaClient) {
  async function findChapter(courseSlug: string, chapterSlug: string) {
    const chapter = await prisma.chapter.findFirst({
      where: { slug: chapterSlug, course: { slug: courseSlug } },
      include: { course: true },
    });
    if (!chapter) throw notFound();
    return chapter;
  }

  async function chapterMinutes(chapterIds: string[]) {
    const [l, e] = await Promise.all([
      prisma.lesson.groupBy({
        by: ['chapterId'],
        where: { chapterId: { in: chapterIds } },
        _sum: { minutes: true },
      }),
      prisma.exercise.groupBy({
        by: ['chapterId'],
        where: { chapterId: { in: chapterIds } },
        _sum: { minutes: true },
      }),
    ]);
    const map = new Map<string, number>();
    for (const row of [...l, ...e])
      map.set(row.chapterId, (map.get(row.chapterId) ?? 0) + (row._sum.minutes ?? 0));
    return map;
  }

  async function listCourses(userId: string): Promise<CourseSummary[]> {
    const courses = await prisma.course.findMany({
      orderBy: { position: 'asc' },
      include: { chapters: { select: { id: true } } },
    });
    const progress = await progressByChapter(
      prisma,
      userId,
      courses.flatMap((c) => c.chapters.map((ch) => ch.id)),
    );
    return courses.map((c) => ({
      slug: c.slug,
      title: c.title,
      subtitle: c.subtitle,
      description: c.description,
      chapterCount: c.chapters.length,
      progress: sumProgress(
        c.chapters.map((ch) => progress.get(ch.id)).filter((p) => p !== undefined),
      ),
    }));
  }

  async function getCourse(userId: string, slug: string): Promise<CourseDetail> {
    const course = await prisma.course.findUnique({
      where: { slug },
      include: { chapters: { orderBy: { number: 'asc' } } },
    });
    if (!course) throw notFound();
    const ids = course.chapters.map((c) => c.id);
    const [progress, minutes] = await Promise.all([
      progressByChapter(prisma, userId, ids),
      chapterMinutes(ids),
    ]);
    const chapters = course.chapters.map((c) => ({
      slug: c.slug,
      number: c.number,
      title: c.title,
      goal: c.goal,
      minutes: minutes.get(c.id) ?? 0,
      progress: progress.get(c.id) ?? sumProgress([]),
    }));
    return {
      slug: course.slug,
      title: course.title,
      subtitle: course.subtitle,
      description: course.description,
      chapterCount: chapters.length,
      progress: sumProgress(chapters.map((c) => c.progress)),
      chapters,
    };
  }

  async function getChapter(
    userId: string,
    courseSlug: string,
    chapterSlug: string,
  ): Promise<ChapterDetail> {
    const chapter = await findChapter(courseSlug, chapterSlug);
    const [lessons, exercises, quizSize, siblings, progress, minutes] = await Promise.all([
      prisma.lesson.findMany({
        where: { chapterId: chapter.id },
        orderBy: { position: 'asc' },
        include: { progress: { where: { userId } } },
      }),
      prisma.exercise.findMany({
        where: { chapterId: chapter.id },
        orderBy: { position: 'asc' },
        include: { progress: { where: { userId } } },
      }),
      prisma.question.count({ where: { chapterId: chapter.id, origin: 'QUIZ' } }),
      prisma.chapter.findMany({
        where: { courseId: chapter.courseId },
        orderBy: { number: 'asc' },
        select: { slug: true, title: true, number: true },
      }),
      progressByChapter(prisma, userId, [chapter.id]),
      chapterMinutes([chapter.id]),
    ]);
    const index = siblings.findIndex((s) => s.slug === chapter.slug);
    const link = (s: (typeof siblings)[number] | undefined) =>
      s ? { slug: s.slug, title: s.title } : null;
    return {
      slug: chapter.slug,
      number: chapter.number,
      title: chapter.title,
      goal: chapter.goal,
      minutes: minutes.get(chapter.id) ?? 0,
      progress: progress.get(chapter.id) ?? sumProgress([]),
      course: { slug: chapter.course.slug, title: chapter.course.title },
      lessons: lessons.map((l) => ({
        slug: l.slug,
        title: l.title,
        minutes: l.minutes,
        stepCount: stepsSchema.parse(l.steps).length,
        step: l.progress[0]?.step ?? 0,
        completed: Boolean(l.progress[0]?.completedAt),
      })),
      exercises: exercises.map((e) => ({
        slug: e.slug,
        title: e.title,
        minutes: e.minutes,
        status: e.progress[0]?.status ?? null,
      })),
      quizSize,
      previous: link(siblings[index - 1]),
      next: link(siblings[index + 1]),
    };
  }

  async function getLesson(
    userId: string,
    courseSlug: string,
    chapterSlug: string,
    lessonSlug: string,
  ): Promise<LessonDetail> {
    const chapter = await findChapter(courseSlug, chapterSlug);
    const lessons = await prisma.lesson.findMany({
      where: { chapterId: chapter.id },
      orderBy: { position: 'asc' },
      include: { progress: { where: { userId } } },
    });
    const index = lessons.findIndex((l) => l.slug === lessonSlug);
    const lesson = lessons[index];
    if (!lesson) throw notFound();
    const next = lessons[index + 1];
    const steps: PublicStep[] = stepsSchema.parse(lesson.steps).map((s) =>
      s.type === 'question'
        ? {
            type: 'question',
            question: publicQuestion(s.question, `${courseSlug}.${chapterSlug}.${s.question.id}`),
          }
        : s,
    );
    return {
      slug: lesson.slug,
      title: lesson.title,
      minutes: lesson.minutes,
      steps,
      step: lesson.progress[0]?.step ?? 0,
      completed: Boolean(lesson.progress[0]?.completedAt),
      next: next ? { slug: next.slug, title: next.title } : null,
    };
  }

  async function saveLessonProgress(
    userId: string,
    courseSlug: string,
    chapterSlug: string,
    lessonSlug: string,
    input: { step: number; completed: boolean },
  ) {
    const chapter = await findChapter(courseSlug, chapterSlug);
    const lesson = await prisma.lesson.findUnique({
      where: { chapterId_slug: { chapterId: chapter.id, slug: lessonSlug } },
    });
    if (!lesson) throw notFound();
    const existing = await prisma.lessonProgress.findUnique({
      where: { userId_lessonId: { userId, lessonId: lesson.id } },
    });
    const completedAt = existing?.completedAt ?? (input.completed ? new Date() : null);
    await prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId, lessonId: lesson.id } },
      create: { userId, lessonId: lesson.id, step: input.step, completedAt },
      update: { step: input.step, completedAt },
    });
  }

  async function findExercise(courseSlug: string, chapterSlug: string, exerciseSlug: string) {
    const chapter = await findChapter(courseSlug, chapterSlug);
    const exercise = await prisma.exercise.findUnique({
      where: { chapterId_slug: { chapterId: chapter.id, slug: exerciseSlug } },
    });
    if (!exercise) throw notFound();
    return exercise;
  }

  async function getExercise(
    userId: string,
    courseSlug: string,
    chapterSlug: string,
    exerciseSlug: string,
  ): Promise<ExerciseDetail> {
    const e = await findExercise(courseSlug, chapterSlug, exerciseSlug);
    const p = await prisma.exerciseProgress.findUnique({
      where: { userId_exerciseId: { userId, exerciseId: e.id } },
    });
    return {
      slug: e.slug,
      title: e.title,
      minutes: e.minutes,
      goal: e.goal,
      statement: e.statement,
      hints: hintsSchema.parse(e.hints),
      status: p?.status ?? null,
      hintsUsed: p?.hintsUsed ?? 0,
      solutionViewed: p?.solutionViewed ?? false,
    };
  }

  async function revealSolution(
    userId: string,
    courseSlug: string,
    chapterSlug: string,
    exerciseSlug: string,
  ) {
    const e = await findExercise(courseSlug, chapterSlug, exerciseSlug);
    await prisma.exerciseProgress.upsert({
      where: { userId_exerciseId: { userId, exerciseId: e.id } },
      // Voir la solution, c'est ne pas l'avoir trouvée : l'exercice passe « à refaire ».
      create: { userId, exerciseId: e.id, solutionViewed: true, status: 'STRUGGLED' },
      update: { solutionViewed: true, status: 'STRUGGLED' },
    });
    return { solution: e.solution };
  }

  /** Recommencer un exercice : on repart sans indice ni solution vus. Il reste « à refaire ». */
  async function restartExercise(
    userId: string,
    courseSlug: string,
    chapterSlug: string,
    exerciseSlug: string,
  ) {
    const e = await findExercise(courseSlug, chapterSlug, exerciseSlug);
    await prisma.exerciseProgress.upsert({
      where: { userId_exerciseId: { userId, exerciseId: e.id } },
      create: { userId, exerciseId: e.id, status: 'STRUGGLED' },
      update: { solutionViewed: false, hintsUsed: 0, status: 'STRUGGLED' },
    });
  }

  async function saveExerciseResult(
    userId: string,
    courseSlug: string,
    chapterSlug: string,
    exerciseSlug: string,
    input: { status: 'DONE' | 'STRUGGLED'; hintsUsed: number },
  ) {
    const e = await findExercise(courseSlug, chapterSlug, exerciseSlug);
    const current = await prisma.exerciseProgress.findUnique({
      where: { userId_exerciseId: { userId, exerciseId: e.id } },
    });
    // Réussi après avoir vu la solution : refusé, il faut recommencer l'exercice.
    if (input.status === 'DONE' && current?.solutionViewed) {
      throw new AppError(
        'SOLUTION_VIEWED',
        'Tu as vu la solution : recommence l’exercice sans elle pour le valider.',
        409,
      );
    }
    await prisma.exerciseProgress.upsert({
      where: { userId_exerciseId: { userId, exerciseId: e.id } },
      create: { userId, exerciseId: e.id, ...input },
      update: input,
    });
  }

  async function getQuiz(courseSlug: string, chapterSlug: string) {
    const chapter = await findChapter(courseSlug, chapterSlug);
    const questions = await prisma.question.findMany({
      where: { chapterId: chapter.id, origin: 'QUIZ' },
      orderBy: { position: 'asc' },
    });
    return { questions: questions.map((q) => publicQuestion(questionSchema.parse(q.data), q.id)) };
  }

  async function getSheet(courseSlug: string, chapterSlug: string) {
    const c = await findChapter(courseSlug, chapterSlug);
    return { title: c.title, number: c.number, sheet: c.sheet };
  }

  async function getCourseCards(courseSlug: string): Promise<CourseCards> {
    const course = await prisma.course.findUnique({
      where: { slug: courseSlug },
      include: {
        chapters: {
          orderBy: { number: 'asc' },
          select: { slug: true, title: true, number: true, cards: true },
        },
      },
    });
    if (!course) throw notFound();
    return {
      title: course.title,
      chapters: course.chapters.map((c) => ({
        slug: c.slug,
        number: c.number,
        title: c.title,
        cards: z
          .array(cardSchema)
          .parse(c.cards)
          .map((card) => ({ ...card, id: `${c.slug}.${card.id}` })),
      })),
    };
  }

  async function getCourseSheets(courseSlug: string): Promise<CourseSheets> {
    const course = await prisma.course.findUnique({
      where: { slug: courseSlug },
      include: {
        chapters: {
          orderBy: { number: 'asc' },
          select: { slug: true, title: true, number: true, sheet: true },
        },
      },
    });
    if (!course) throw notFound();
    return { title: course.title, sheets: course.chapters };
  }

  async function answer(
    userId: string,
    questionId: string,
    input: AnswerRequest,
    now = new Date(),
  ): Promise<AnswerResult> {
    const row = await prisma.question.findUnique({ where: { id: questionId } });
    if (!row) throw notFound();
    const q = questionSchema.parse(row.data);
    const correct = isCorrect(q, input.response);

    const current = await prisma.reviewItem.findUnique({
      where: { userId_questionId: { userId, questionId } },
    });
    const next = applyOutcome(
      current ?? initialState(now),
      { correct, confidence: input.confidence },
      now,
    );

    await prisma.$transaction([
      prisma.questionAttempt.create({
        data: {
          userId,
          questionId,
          context: input.context,
          response: input.response,
          correct,
          confidence: input.confidence,
        },
      }),
      prisma.reviewItem.upsert({
        where: { userId_questionId: { userId, questionId } },
        create: { userId, questionId, ...next },
        update: next,
      }),
    ]);

    return {
      correct,
      expected: expectedLabels(q),
      explanation: q.explanation,
      nextReviewInDays: next.intervalDays || null,
    };
  }

  async function examQuestions(courseSlug: string, ids?: string[]) {
    const course = await prisma.course.findUnique({ where: { slug: courseSlug } });
    if (!course) throw notFound();
    return prisma.question.findMany({
      where: {
        origin: 'QUIZ',
        chapter: { courseId: course.id },
        ...(ids ? { id: { in: ids } } : {}),
      },
      include: { chapter: { select: { number: true, title: true, slug: true } } },
    });
  }

  /** Examen blanc : des questions de quiz tirées dans tous les chapitres, sans les réponses. */
  async function getExam(courseSlug: string): Promise<Exam> {
    const drawn = drawAcrossChapters(await examQuestions(courseSlug), EXAM_SIZE);
    return {
      minutes: EXAM_MINUTES,
      questions: drawn.map((q) => ({
        ...publicQuestion(questionSchema.parse(q.data), q.id),
        chapter: q.chapter,
      })),
    };
  }

  /**
   * Corrige l'examen d'un coup. Chaque réponse compte aussi pour la révision espacée :
   * une question ratée (ou laissée vide) revient dès demain.
   */
  async function submitExam(
    userId: string,
    courseSlug: string,
    input: ExamSubmitRequest,
    now = new Date(),
  ): Promise<ExamResult> {
    const ids = [...new Set(input.answers.map((a) => a.questionId))];
    const rows = await examQuestions(courseSlug, ids);
    if (rows.length !== ids.length) throw notFound();
    const byId = new Map(rows.map((r) => [r.id, r]));
    const current = await prisma.reviewItem.findMany({
      where: { userId, questionId: { in: ids } },
    });
    const states = new Map(current.map((c) => [c.questionId, c]));

    const items = ids.map((id) => {
      const row = byId.get(id);
      if (!row) throw notFound();
      const q = questionSchema.parse(row.data);
      const response = input.answers.find((a) => a.questionId === id)?.response ?? null;
      const correct = response !== null && isCorrect(q, response);
      return {
        questionId: id,
        prompt: q.prompt,
        answered: response !== null,
        correct,
        expected: expectedLabels(q),
        explanation: q.explanation,
        chapter: row.chapter,
        response,
      };
    });

    await prisma.$transaction(
      items.flatMap((it) => {
        const next = applyOutcome(
          states.get(it.questionId) ?? initialState(now),
          { correct: it.correct, confidence: 'SURE' },
          now,
        );
        return [
          prisma.questionAttempt.create({
            data: {
              userId,
              questionId: it.questionId,
              context: 'EXAM',
              response: it.response ?? '',
              correct: it.correct,
              confidence: 'SURE',
            },
          }),
          prisma.reviewItem.upsert({
            where: { userId_questionId: { userId, questionId: it.questionId } },
            create: { userId, questionId: it.questionId, ...next },
            update: next,
          }),
        ];
      }),
    );

    const result = items.map(({ response: _response, ...rest }) => rest);
    return {
      correct: result.filter((r) => r.correct).length,
      total: result.length,
      byChapter: scoreByChapter(result),
      items: result,
    };
  }

  /**
   * Mode jeu : les questions dues d'abord (révision espacée), complétées par des questions
   * de quiz tirées dans tous les chapitres. La réponse est incluse : l'utilisateur s'auto-évalue.
   */
  async function flashDeck(userId: string, now = new Date()): Promise<FlashDeck> {
    const include = { chapter: { select: { id: true, number: true, title: true } } };
    const dueItems = await prisma.reviewItem.findMany({
      where: { userId, nextReviewAt: { lte: now } },
      orderBy: { nextReviewAt: 'asc' },
      take: FLASH_DECK_SIZE,
      include: { question: { include } },
    });
    const dueIds = new Set(dueItems.map((i) => i.questionId));
    const pool =
      dueItems.length < FLASH_DECK_SIZE
        ? await prisma.question.findMany({
            where: { origin: 'QUIZ', id: { notIn: [...dueIds] } },
            include,
          })
        : [];
    const extra = drawAcrossChapters(
      pool.map((q) => ({ ...q, chapterId: q.chapter.id })),
      FLASH_DECK_SIZE - dueItems.length,
    );
    const rows = [
      ...interleave(dueItems.map((i) => ({ ...i.question, chapterId: i.question.chapter.id }))),
      ...extra,
    ];

    return {
      cards: rows.map((row) => {
        const q = questionSchema.parse(row.data);
        return {
          id: row.id,
          prompt: q.prompt,
          ...(q.code ? { code: q.code } : {}),
          answer: expectedLabels(q),
          explanation: q.explanation,
          due: dueIds.has(row.id),
          chapter: { number: row.chapter.number, title: row.chapter.title },
        };
      }),
    };
  }

  /** « Je savais » / « Pas su » : compte comme une révision, sans réponse détaillée. */
  async function flashFeedback(
    userId: string,
    questionId: string,
    known: boolean,
    now = new Date(),
  ) {
    const exists = await prisma.question.findUnique({
      where: { id: questionId },
      select: { id: true },
    });
    if (!exists) throw notFound();
    const current = await prisma.reviewItem.findUnique({
      where: { userId_questionId: { userId, questionId } },
    });
    // Une auto-évaluation vaut moins qu'une réponse vérifiée : « je savais » compte comme une hésitation.
    const next = applyOutcome(
      current ?? initialState(now),
      { correct: known, confidence: 'HESITANT' },
      now,
    );
    await prisma.$transaction([
      prisma.questionAttempt.create({
        data: {
          userId,
          questionId,
          context: 'REVIEW',
          response: '',
          correct: known,
          confidence: 'HESITANT',
        },
      }),
      prisma.reviewItem.upsert({
        where: { userId_questionId: { userId, questionId } },
        create: { userId, questionId, ...next },
        update: next,
      }),
    ]);
  }

  /** Révision flash : rappels dus, puis points faibles, puis le reste du cours. */
  async function sprint(
    userId: string,
    opts: { chapters: string[]; size: number } = { chapters: [], size: SPRINT_SIZE },
    now = new Date(),
  ): Promise<Sprint> {
    const inChapters = opts.chapters.length ? { chapter: { slug: { in: opts.chapters } } } : {};
    const single = { data: { path: ['type'], equals: 'single' }, ...inChapters };
    const include = { chapter: { select: { number: true, title: true } } };
    const [dueItems, weakItems, pool] = await Promise.all([
      prisma.reviewItem.findMany({
        where: { userId, nextReviewAt: { lte: now }, question: single },
        orderBy: { nextReviewAt: 'asc' },
        take: SPRINT_SIZE,
        include: { question: { include } },
      }),
      // Points faibles : jamais réussies, ou ratées récemment (intervalle remis à 1 jour).
      prisma.reviewItem.findMany({
        where: {
          userId,
          nextReviewAt: { gt: now },
          OR: [{ successCount: 0 }, { intervalDays: { lte: 1 } }],
          question: single,
        },
        orderBy: { nextReviewAt: 'asc' },
        take: SPRINT_SIZE,
        include: { question: { include } },
      }),
      prisma.question.findMany({ where: { origin: 'QUIZ', ...single }, include }),
    ]);
    const picked = pickSprint(
      dueItems.map((i) => i.question),
      weakItems.map((i) => i.question),
      pool,
      opts.size,
    );
    return {
      questions: picked.map((row) => ({
        ...publicQuestion(questionSchema.parse(row.data), row.id),
        chapter: row.chapter,
      })),
    };
  }

  async function reviewQueue(userId: string, now = new Date()): Promise<ReviewQueue> {
    const where = { userId, nextReviewAt: { lte: now } };
    const [due, items] = await Promise.all([
      prisma.reviewItem.count({ where }),
      prisma.reviewItem.findMany({
        where,
        orderBy: { nextReviewAt: 'asc' },
        take: REVIEW_BATCH,
        include: {
          question: { include: { chapter: { include: { course: { select: { slug: true } } } } } },
        },
      }),
    ]);
    const mixed = interleave(items.map((i) => ({ ...i, chapterId: i.question.chapterId })));
    const toRedo = await prisma.exerciseProgress.findMany({
      where: { userId, status: 'STRUGGLED' },
      orderBy: { updatedAt: 'asc' },
      include: {
        exercise: {
          include: {
            chapter: {
              select: { slug: true, number: true, title: true, course: { select: { slug: true } } },
            },
          },
        },
      },
    });
    return {
      exercises: toRedo.map((p) => ({
        slug: p.exercise.slug,
        title: p.exercise.title,
        minutes: p.exercise.minutes,
        chapter: {
          number: p.exercise.chapter.number,
          title: p.exercise.chapter.title,
          slug: p.exercise.chapter.slug,
          courseSlug: p.exercise.chapter.course.slug,
        },
      })),
      due,
      questions: mixed.map((i) => ({
        ...publicQuestion(questionSchema.parse(i.question.data), i.questionId),
        chapter: {
          number: i.question.chapter.number,
          title: i.question.chapter.title,
          slug: i.question.chapter.slug,
          courseSlug: i.question.chapter.course.slug,
        },
      })),
    };
  }

  async function dashboard(
    user: { id: string; name: string },
    now = new Date(),
  ): Promise<Dashboard> {
    const [reviewsDue, last, courses] = await Promise.all([
      prisma.reviewItem.count({ where: { userId: user.id, nextReviewAt: { lte: now } } }),
      prisma.lessonProgress.findFirst({
        where: { userId: user.id, completedAt: null },
        orderBy: { updatedAt: 'desc' },
        include: {
          lesson: { include: { chapter: { include: { course: { select: { slug: true } } } } } },
        },
      }),
      listCourses(user.id),
    ]);
    return {
      userName: user.name,
      reviewsDue,
      resume: last
        ? {
            courseSlug: last.lesson.chapter.course.slug,
            chapterSlug: last.lesson.chapter.slug,
            chapterNumber: last.lesson.chapter.number,
            lessonSlug: last.lesson.slug,
            lessonTitle: last.lesson.title,
            step: last.step,
            stepCount: stepsSchema.parse(last.lesson.steps).length,
          }
        : null,
      courses,
    };
  }

  return {
    listCourses,
    getCourse,
    getChapter,
    getLesson,
    saveLessonProgress,
    getExercise,
    revealSolution,
    restartExercise,
    saveExerciseResult,
    getQuiz,
    getSheet,
    answer,
    getExam,
    submitExam,
    flashDeck,
    flashFeedback,
    getCourseSheets,
    getCourseCards,
    sprint,
    reviewQueue,
    dashboard,
  };
}

export type LearningService = ReturnType<typeof createLearningService>;
