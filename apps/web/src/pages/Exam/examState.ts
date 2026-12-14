/** Une réponse d'examen : null tant que la question est laissée vide. */
export type ExamAnswer = string | string[] | null;

/** « 07:05 » à partir d'un nombre de secondes. */
export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** Une réponse vide (rien coché, texte blanc) compte comme « sans réponse ». */
export function normalize(answer: ExamAnswer): ExamAnswer {
  if (answer === null) return null;
  if (Array.isArray(answer)) return answer.length > 0 ? answer : null;
  return answer.trim() === '' ? null : answer;
}
