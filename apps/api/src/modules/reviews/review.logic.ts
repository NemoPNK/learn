/** Révision espacée : fonctions pures, testées unitairement. */

export const INTERVALS = [1, 3, 7, 21, 60] as const;
export const MASTERY_SUCCESSES = 2;
const DAY_MS = 24 * 60 * 60 * 1000;
/** Une erreur revient vite dans Réviser : le jour même, pas le lendemain. */
export const RETRY_MS = 10 * 60 * 1000;

export type ReviewState = {
  intervalDays: number;
  successCount: number;
  lastSuccessAt: Date | null;
  nextReviewAt: Date;
};

export type Outcome = { correct: boolean; confidence: 'SURE' | 'HESITANT' | 'GUESS' };

export function initialState(now: Date): ReviewState {
  return { intervalDays: 0, successCount: 0, lastSuccessAt: null, nextReviewAt: now };
}

function nextInterval(current: number): number {
  return INTERVALS.find((i) => i > current) ?? INTERVALS[INTERVALS.length - 1] ?? 60;
}

/**
 * Applique une réponse.
 * - Réussite sûre ou hésitante : intervalle suivant. Ne compte comme réussite « espacée »
 *   que si la précédente date d'au moins un jour (ou s'il n'y en a pas).
 * - Échec ou réponse au hasard : la question revient dans 10 minutes, l'intervalle repart
 *   de zéro (la prochaine réussite la reprogramme à J+1), une réussite de moins.
 */
export function applyOutcome(state: ReviewState, outcome: Outcome, now: Date): ReviewState {
  const success = outcome.correct && outcome.confidence !== 'GUESS';
  if (!success) {
    return {
      intervalDays: 0,
      successCount: Math.max(0, state.successCount - 1),
      lastSuccessAt: null,
      nextReviewAt: new Date(now.getTime() + RETRY_MS),
    };
  }
  const spaced =
    !state.lastSuccessAt || now.getTime() - state.lastSuccessAt.getTime() >= DAY_MS * 0.9;
  if (!spaced) {
    // Déjà réussie aujourd'hui : on garde le rappel prévu.
    return state;
  }
  const intervalDays = nextInterval(state.intervalDays);
  return {
    intervalDays,
    successCount: state.successCount + 1,
    lastSuccessAt: now,
    nextReviewAt: new Date(now.getTime() + intervalDays * DAY_MS),
  };
}

export function isMastered(state: Pick<ReviewState, 'successCount'>): boolean {
  return state.successCount >= MASTERY_SUCCESSES;
}

/** Mélange la file en évitant deux questions du même chapitre à la suite quand c'est possible. */
export function interleave<T extends { chapterId: string }>(items: T[], random = Math.random): T[] {
  const groups = new Map<string, T[]>();
  for (const item of [...items].sort(() => random() - 0.5)) {
    const list = groups.get(item.chapterId) ?? [];
    list.push(item);
    groups.set(item.chapterId, list);
  }
  const result: T[] = [];
  let last: string | null = null;
  while (result.length < items.length) {
    const candidates = [...groups.entries()]
      .filter(([, list]) => list.length > 0)
      .sort((a, b) => b[1].length - a[1].length);
    const pick = candidates.find(([id]) => id !== last) ?? candidates[0];
    if (!pick) break;
    const item = pick[1].shift();
    if (item) result.push(item);
    last = pick[0];
  }
  return result;
}
