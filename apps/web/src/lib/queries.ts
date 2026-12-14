import {
  answerResultSchema,
  chapterDetailSchema,
  courseDetailSchema,
  courseListSchema,
  dashboardSchema,
  examResultSchema,
  courseCardsSchema,
  courseSheetsSchema,
  examSchema,
  flashDeckSchema,
  sprintSchema,
  exerciseDetailSchema,
  lessonDetailSchema,
  quizSchema,
  reviewQueueSchema,
  sheetSchema,
  solutionSchema,
  type AnswerRequest,
  type ExamSubmitRequest,
} from '@learn/shared';
import { z } from 'zod';
import { apiFetch } from './api';

const empty = z.null();
const ch = (course: string, chapter: string) => `/courses/${course}/chapters/${chapter}`;

export const api = {
  dashboard: () => apiFetch('/dashboard', dashboardSchema),
  courses: () => apiFetch('/courses', courseListSchema),
  course: (slug: string) => apiFetch(`/courses/${slug}`, courseDetailSchema),
  chapter: (c: string, chapter: string) => apiFetch(ch(c, chapter), chapterDetailSchema),
  lesson: (c: string, chapter: string, lesson: string) =>
    apiFetch(`${ch(c, chapter)}/lessons/${lesson}`, lessonDetailSchema),
  saveLesson: (
    c: string,
    chapter: string,
    lesson: string,
    body: { step: number; completed: boolean },
  ) =>
    apiFetch(`${ch(c, chapter)}/lessons/${lesson}/progress`, empty, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  exercise: (c: string, chapter: string, ex: string) =>
    apiFetch(`${ch(c, chapter)}/exercises/${ex}`, exerciseDetailSchema),
  solution: (c: string, chapter: string, ex: string) =>
    apiFetch(`${ch(c, chapter)}/exercises/${ex}/solution`, solutionSchema, { method: 'POST' }),
  restartExercise: (c: string, chapter: string, ex: string) =>
    apiFetch(`${ch(c, chapter)}/exercises/${ex}/restart`, empty, { method: 'POST' }),
  exerciseResult: (
    c: string,
    chapter: string,
    ex: string,
    body: { status: 'DONE' | 'STRUGGLED'; hintsUsed: number },
  ) =>
    apiFetch(`${ch(c, chapter)}/exercises/${ex}/result`, empty, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  quiz: (c: string, chapter: string) => apiFetch(`${ch(c, chapter)}/quiz`, quizSchema),
  courseSheets: (c: string) => apiFetch(`/courses/${c}/sheets`, courseSheetsSchema),
  sheet: (c: string, chapter: string) => apiFetch(`${ch(c, chapter)}/sheet`, sheetSchema),
  answer: (questionId: string, body: AnswerRequest) =>
    apiFetch(`/questions/${encodeURIComponent(questionId)}/answers`, answerResultSchema, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  exam: (course: string) => apiFetch(`/courses/${course}/exam`, examSchema),
  submitExam: (course: string, body: ExamSubmitRequest) =>
    apiFetch(`/courses/${course}/exam`, examResultSchema, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  reviews: () => apiFetch('/reviews/today', reviewQueueSchema),
  sprint: (opts?: { chapters: string[]; size: number }) =>
    apiFetch(
      opts ? `/sprint?chapters=${opts.chapters.join(',')}&size=${opts.size}` : '/sprint',
      sprintSchema,
    ),
  cards: (c: string) => apiFetch(`/courses/${c}/cards`, courseCardsSchema),
  flash: () => apiFetch('/flash', flashDeckSchema),
  flashFeedback: (questionId: string, known: boolean) =>
    apiFetch(`/flash/${encodeURIComponent(questionId)}`, empty, {
      method: 'POST',
      body: JSON.stringify({ known }),
    }),
  deleteAccount: () =>
    apiFetch('/me', empty, { method: 'DELETE', body: JSON.stringify({ confirm: 'SUPPRIMER' }) }),
};
