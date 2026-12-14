import { readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { loadCourseDir } from '../modules/content/load.js';
import { importCourse } from '../modules/content/import.js';
import { loadEnv } from '../lib/env.js';
import { createPrisma } from '../lib/prisma.js';

const contentRoot = resolve(import.meta.dirname, '../../../../content');
const env = loadEnv();
const prisma = createPrisma(env.DATABASE_URL);

const dirs = readdirSync(contentRoot)
  .filter((d) => statSync(join(contentRoot, d)).isDirectory())
  .sort();

try {
  for (const [position, d] of dirs.entries()) {
    const loaded = loadCourseDir(join(contentRoot, d));
    await importCourse(prisma, loaded, position);
    const questions = loaded.chapters.reduce((n, c) => n + c.quiz.length, 0);
    console.log(
      `✔ ${loaded.course.title} : ${loaded.chapters.length} chapitre(s), ${questions} question(s) de quiz`,
    );
  }
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
