import type { PrismaClient } from '../../generated/prisma/client.js';
import { questionKey, questionsOf, type LoadedCourse } from './load.js';

/**
 * Importe (ou met à jour) un cours en base. Idempotent : les identifiants des questions
 * sont stables, la progression est conservée. Un élément retiré du fichier est supprimé.
 */
export async function importCourse(
  prisma: PrismaClient,
  { course, chapters }: LoadedCourse,
  position = 0,
) {
  await prisma.$transaction(
    async (tx) => {
      const dbCourse = await tx.course.upsert({
        where: { slug: course.slug },
        create: { ...course, position },
        update: { ...course, position },
      });

      await tx.chapter.deleteMany({
        where: { courseId: dbCourse.id, slug: { notIn: chapters.map((c) => c.slug) } },
      });

      for (const ch of chapters) {
        const data = {
          number: ch.number,
          title: ch.title,
          goal: ch.goal,
          sheet: ch.sheet,
          cards: ch.cards,
        };
        const dbChapter = await tx.chapter.upsert({
          where: { courseId_slug: { courseId: dbCourse.id, slug: ch.slug } },
          create: { courseId: dbCourse.id, slug: ch.slug, ...data },
          update: data,
        });

        await tx.lesson.deleteMany({
          where: { chapterId: dbChapter.id, slug: { notIn: ch.lessons.map((l) => l.slug) } },
        });
        for (const [position, l] of ch.lessons.entries()) {
          const lesson = { position, title: l.title, minutes: l.minutes, steps: l.steps };
          await tx.lesson.upsert({
            where: { chapterId_slug: { chapterId: dbChapter.id, slug: l.slug } },
            create: { chapterId: dbChapter.id, slug: l.slug, ...lesson },
            update: lesson,
          });
        }

        await tx.exercise.deleteMany({
          where: { chapterId: dbChapter.id, slug: { notIn: ch.exercises.map((e) => e.slug) } },
        });
        for (const [position, e] of ch.exercises.entries()) {
          const exercise = {
            position,
            title: e.title,
            minutes: e.minutes,
            goal: e.goal,
            statement: e.statement,
            hints: e.hints,
            solution: e.solution,
          };
          await tx.exercise.upsert({
            where: { chapterId_slug: { chapterId: dbChapter.id, slug: e.slug } },
            create: { chapterId: dbChapter.id, slug: e.slug, ...exercise },
            update: exercise,
          });
        }

        const questions = questionsOf(ch).map((q, position) => ({
          id: questionKey(course.slug, ch.slug, q.question.id),
          origin: q.origin,
          position,
          data: q.question,
        }));
        await tx.question.deleteMany({
          where: { chapterId: dbChapter.id, id: { notIn: questions.map((q) => q.id) } },
        });
        for (const q of questions) {
          const { id, ...rest } = q;
          await tx.question.upsert({
            where: { id },
            create: { id, chapterId: dbChapter.id, ...rest },
            update: { chapterId: dbChapter.id, ...rest },
          });
        }
      }
    },
    { timeout: 60_000 },
  );
}
