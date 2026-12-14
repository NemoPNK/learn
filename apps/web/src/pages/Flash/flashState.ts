/** Résultat d'une question de la série flash. */
export type FlashResult = { correct: boolean; timedOut: boolean; ms: number };

/** Bilan affiché à la fin : score, temps moyen et une phrase d'encouragement. */
export function summarize(results: FlashResult[]) {
  const correct = results.filter((r) => r.correct).length;
  const answered = results.filter((r) => !r.timedOut);
  const avg = answered.length
    ? answered.reduce((sum, r) => sum + r.ms, 0) / answered.length / 1000
    : 0;
  const ratio = results.length ? correct / results.length : 0;
  const message =
    ratio === 1
      ? 'Sans faute. Les rappels s’espacent.'
      : ratio >= 0.7
        ? 'Solide. Les erreurs reviennent demain dans tes rappels.'
        : 'Les erreurs reviennent demain dans tes rappels : c’est comme ça qu’elles rentrent.';
  return { correct, total: results.length, avgSeconds: Math.round(avg * 10) / 10, message };
}
