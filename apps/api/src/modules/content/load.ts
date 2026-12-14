import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  chapterSchema,
  courseSchema,
  type ChapterContent,
  type CourseContent,
} from '@learn/shared';
import { parse } from 'yaml';

export type LoadedCourse = { course: CourseContent; chapters: ChapterContent[] };

function readYaml(file: string): unknown {
  return parse(readFileSync(file, 'utf8'));
}

function formatIssues(file: string, issues: { path: PropertyKey[]; message: string }[]): string {
  return issues.map((i) => `${file} › ${i.path.map(String).join('.')} : ${i.message}`).join('\n');
}

/** Lit et valide un dossier de cours : course.yaml + un fichier par chapitre (NN-*.yaml). */
export function loadCourseDir(dir: string): LoadedCourse {
  const courseFile = join(dir, 'course.yaml');
  const course = courseSchema.safeParse(readYaml(courseFile));
  if (!course.success) throw new Error(formatIssues(courseFile, course.error.issues));

  const chapters: ChapterContent[] = [];
  const files = readdirSync(dir)
    .filter((f) => /^\d{2}-.*\.ya?ml$/.test(f))
    .sort();
  for (const f of files) {
    const file = join(dir, f);
    const parsed = chapterSchema.safeParse(readYaml(file));
    if (!parsed.success) throw new Error(formatIssues(file, parsed.error.issues));
    chapters.push(parsed.data);
  }
  checkUniqueness(chapters);
  return { course: course.data, chapters };
}

function checkUniqueness(chapters: ChapterContent[]) {
  const dup = (label: string, values: string[]) => {
    const seen = new Set<string>();
    for (const v of values) {
      if (seen.has(v)) throw new Error(`${label} en double : ${v}`);
      seen.add(v);
    }
  };
  dup(
    'Chapitre',
    chapters.map((c) => c.slug),
  );
  dup(
    'Numéro de chapitre',
    chapters.map((c) => String(c.number)),
  );
  for (const c of chapters) {
    dup(
      `Leçon (${c.slug})`,
      c.lessons.map((l) => l.slug),
    );
    dup(
      `Exercice (${c.slug})`,
      c.exercises.map((e) => e.slug),
    );
    dup(
      `Question (${c.slug})`,
      questionsOf(c).map((q) => q.question.id),
    );
  }
}

/** Toutes les questions d'un chapitre, avec leur origine. */
export function questionsOf(chapter: ChapterContent) {
  const fromLessons = chapter.lessons.flatMap((l) =>
    l.steps.flatMap((s) =>
      s.type === 'question' ? [{ origin: 'LESSON' as const, question: s.question }] : [],
    ),
  );
  const fromQuiz = chapter.quiz.map((question) => ({ origin: 'QUIZ' as const, question }));
  return [...fromLessons, ...fromQuiz];
}

export function questionKey(courseSlug: string, chapterSlug: string, questionId: string): string {
  return `${courseSlug}.${chapterSlug}.${questionId}`;
}
