import { readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { loadCourseDir } from '../modules/content/load.js';

/** Valide tous les fichiers de contenu sans base de données (utilisé en CI). */
const contentRoot = resolve(import.meta.dirname, '../../../../content');
let failed = false;
for (const d of readdirSync(contentRoot).filter((d) =>
  statSync(join(contentRoot, d)).isDirectory(),
)) {
  try {
    const { course, chapters } = loadCourseDir(join(contentRoot, d));
    console.log(`✔ ${course.slug} : ${chapters.length} chapitre(s)`);
  } catch (err) {
    failed = true;
    console.error(`✘ ${d}\n${err instanceof Error ? err.message : String(err)}`);
  }
}
if (failed) process.exitCode = 1;
