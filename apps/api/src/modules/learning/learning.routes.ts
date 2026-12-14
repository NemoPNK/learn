import {
  answerRequestSchema,
  deleteAccountRequestSchema,
  examSubmitRequestSchema,
  flashFeedbackRequestSchema,
  sprintQuerySchema,
  exerciseResultRequestSchema,
  lessonProgressRequestSchema,
} from '@learn/shared';
import { Router } from 'express';
import type { PrismaClient } from '../../generated/prisma/client.js';
import { parseInput } from '../../lib/validate.js';
import type { LearningService } from './learning.service.js';

type P = { course: string; chapter: string; lesson: string; exercise: string; id: string };

export function learningRoutes(service: LearningService, prisma: PrismaClient) {
  const r = Router();
  const base = '/courses/:course/chapters/:chapter';

  r.get('/me', (_req, res) => {
    res.json(res.locals.user);
  });

  r.get('/dashboard', async (_req, res) => {
    res.json(await service.dashboard(res.locals.user));
  });

  r.get('/courses', async (_req, res) => {
    res.json(await service.listCourses(res.locals.user.id));
  });

  r.get('/courses/:course', async (req, res) => {
    res.json(await service.getCourse(res.locals.user.id, req.params.course));
  });

  r.get(base, async (req, res) => {
    const p = req.params as Pick<P, 'course' | 'chapter'>;
    res.json(await service.getChapter(res.locals.user.id, p.course, p.chapter));
  });

  r.get(`${base}/sheet`, async (req, res) => {
    const p = req.params as Pick<P, 'course' | 'chapter'>;
    res.json(await service.getSheet(p.course, p.chapter));
  });

  r.get(`${base}/quiz`, async (req, res) => {
    const p = req.params as Pick<P, 'course' | 'chapter'>;
    res.json(await service.getQuiz(p.course, p.chapter));
  });

  r.get(`${base}/lessons/:lesson`, async (req, res) => {
    const p = req.params as Pick<P, 'course' | 'chapter' | 'lesson'>;
    res.json(await service.getLesson(res.locals.user.id, p.course, p.chapter, p.lesson));
  });

  r.put(`${base}/lessons/:lesson/progress`, async (req, res) => {
    const p = req.params as Pick<P, 'course' | 'chapter' | 'lesson'>;
    const input = parseInput(lessonProgressRequestSchema, req.body);
    await service.saveLessonProgress(res.locals.user.id, p.course, p.chapter, p.lesson, input);
    res.status(204).end();
  });

  r.get(`${base}/exercises/:exercise`, async (req, res) => {
    const p = req.params as Pick<P, 'course' | 'chapter' | 'exercise'>;
    res.json(await service.getExercise(res.locals.user.id, p.course, p.chapter, p.exercise));
  });

  r.post(`${base}/exercises/:exercise/solution`, async (req, res) => {
    const p = req.params as Pick<P, 'course' | 'chapter' | 'exercise'>;
    res.json(await service.revealSolution(res.locals.user.id, p.course, p.chapter, p.exercise));
  });

  r.post(`${base}/exercises/:exercise/restart`, async (req, res) => {
    const p = req.params as Pick<P, 'course' | 'chapter' | 'exercise'>;
    await service.restartExercise(res.locals.user.id, p.course, p.chapter, p.exercise);
    res.status(204).end();
  });

  r.put(`${base}/exercises/:exercise/result`, async (req, res) => {
    const p = req.params as Pick<P, 'course' | 'chapter' | 'exercise'>;
    const input = parseInput(exerciseResultRequestSchema, req.body);
    await service.saveExerciseResult(res.locals.user.id, p.course, p.chapter, p.exercise, input);
    res.status(204).end();
  });

  r.post('/questions/:id/answers', async (req, res) => {
    const input = parseInput(answerRequestSchema, req.body);
    res.json(await service.answer(res.locals.user.id, req.params.id, input));
  });

  r.get('/courses/:course/sheets', async (req, res) => {
    res.json(await service.getCourseSheets(req.params.course));
  });

  r.get('/courses/:course/exam', async (req, res) => {
    res.json(await service.getExam(req.params.course));
  });

  r.post('/courses/:course/exam', async (req, res) => {
    const body = parseInput(examSubmitRequestSchema, req.body);
    res.json(await service.submitExam(res.locals.user.id, req.params.course, body));
  });

  r.get('/sprint', async (req, res) => {
    const opts = parseInput(sprintQuerySchema, req.query);
    res.json(await service.sprint(res.locals.user.id, opts));
  });

  r.get('/courses/:course/cards', async (req, res) => {
    res.json(await service.getCourseCards(req.params.course));
  });

  r.get('/flash', async (_req, res) => {
    res.json(await service.flashDeck(res.locals.user.id));
  });

  r.post('/flash/:id', async (req, res) => {
    const { known } = parseInput(flashFeedbackRequestSchema, req.body);
    await service.flashFeedback(res.locals.user.id, req.params.id, known);
    res.status(204).end();
  });

  r.get('/reviews/today', async (_req, res) => {
    res.json(await service.reviewQueue(res.locals.user.id));
  });

  // RGPD : export et suppression du compte.
  r.get('/me/export', async (_req, res) => {
    const userId = res.locals.user.id;
    const data = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        email: true,
        createdAt: true,
        lessonProgress: { select: { lessonId: true, step: true, completedAt: true } },
        exerciseProgress: {
          select: { exerciseId: true, status: true, hintsUsed: true, solutionViewed: true },
        },
        attempts: {
          select: {
            questionId: true,
            context: true,
            response: true,
            correct: true,
            confidence: true,
            createdAt: true,
          },
        },
        reviews: {
          select: { questionId: true, intervalDays: true, successCount: true, nextReviewAt: true },
        },
      },
    });
    res.setHeader('Content-Disposition', 'attachment; filename="learn-mes-donnees.json"');
    res.json(data);
  });

  r.delete('/me', async (req, res) => {
    parseInput(deleteAccountRequestSchema, req.body);
    await prisma.user.delete({ where: { id: res.locals.user.id } });
    res.status(204).end();
  });

  return r;
}
