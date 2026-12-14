import type { Progress } from '@learn/shared';
import type { PrismaClient } from '../../generated/prisma/client.js';
import { MASTERY_SUCCESSES } from '../reviews/review.logic.js';

const empty = (): Progress => ({
  lessonsDone: 0,
  lessonsTotal: 0,
  exercisesDone: 0,
  exercisesTotal: 0,
  questionsMastered: 0,
  questionsTotal: 0,
});

/** Progression d'un utilisateur pour une liste de chapitres. */
export async function progressByChapter(
  prisma: PrismaClient,
  userId: string,
  chapterIds: string[],
) {
  const [lessons, exercises, questions] = await Promise.all([
    prisma.lesson.findMany({
      where: { chapterId: { in: chapterIds } },
      select: { chapterId: true, progress: { where: { userId }, select: { completedAt: true } } },
    }),
    prisma.exercise.findMany({
      where: { chapterId: { in: chapterIds } },
      select: {
        chapterId: true,
        progress: { where: { userId }, select: { status: true, solutionViewed: true } },
      },
    }),
    prisma.question.findMany({
      where: { chapterId: { in: chapterIds } },
      select: { chapterId: true, reviews: { where: { userId }, select: { successCount: true } } },
    }),
  ]);

  const map = new Map<string, Progress>(chapterIds.map((id) => [id, empty()]));
  const get = (id: string) => map.get(id) ?? empty();

  for (const l of lessons) {
    const p = get(l.chapterId);
    p.lessonsTotal++;
    if (l.progress[0]?.completedAt) p.lessonsDone++;
  }
  for (const e of exercises) {
    const p = get(e.chapterId);
    p.exercisesTotal++;
    // Validé = réussi sans avoir vu la solution. « À refaire » ne compte pas.
    const ep = e.progress[0];
    if (ep?.status === 'DONE' && !ep.solutionViewed) p.exercisesDone++;
  }
  for (const q of questions) {
    const p = get(q.chapterId);
    p.questionsTotal++;
    if ((q.reviews[0]?.successCount ?? 0) >= MASTERY_SUCCESSES) p.questionsMastered++;
  }
  return map;
}

export function sumProgress(list: Progress[]): Progress {
  return list.reduce((acc, p) => {
    for (const key of Object.keys(acc) as (keyof Progress)[]) acc[key] += p[key];
    return acc;
  }, empty());
}
