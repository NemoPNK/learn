/** Réglages du mode jeu, gardés dans le navigateur. */
export type PlaySettings = { question: number; answer: number; voice: boolean };

export const DEFAULT_SETTINGS: PlaySettings = { question: 8, answer: 6, voice: false };
export const QUESTION_CHOICES = [5, 8, 12, 20] as const;
export const ANSWER_CHOICES = [4, 6, 10] as const;

const KEY = 'learn.play.settings';

export function loadSettings(raw: string | null): PlaySettings {
  if (!raw) return DEFAULT_SETTINGS;
  try {
    const v = JSON.parse(raw) as Partial<PlaySettings>;
    return {
      question: QUESTION_CHOICES.find((n) => n === v.question) ?? DEFAULT_SETTINGS.question,
      answer: ANSWER_CHOICES.find((n) => n === v.answer) ?? DEFAULT_SETTINGS.answer,
      voice: v.voice === true,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export const settingsStore = {
  read: () => loadSettings(localStorage.getItem(KEY)),
  write: (s: PlaySettings) => localStorage.setItem(KEY, JSON.stringify(s)),
};

/** Texte lisible à voix haute : sans balises Markdown ni blocs de code. */
export function toSpeech(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_#>|~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export type Shortcut = 'known' | 'unknown' | 'pause' | null;

/** Raccourcis : → ou K = je savais, ← ou J = pas su, Espace ou P = pause. */
export function shortcutFor(key: string): Shortcut {
  switch (key.toLowerCase()) {
    case 'arrowright':
    case 'k':
      return 'known';
    case 'arrowleft':
    case 'j':
      return 'unknown';
    case ' ':
    case 'p':
      return 'pause';
    default:
      return null;
  }
}

/** Déroulé d'un paquet : la question, puis la réponse, puis la carte suivante. */
export type Phase = 'question' | 'answer';

export type RunState = {
  total: number;
  index: number;
  phase: Phase;
  elapsed: number;
  paused: boolean;
  known: number;
  unknown: number;
  done: boolean;
};

export type RunAction =
  | { type: 'tick'; ms: number; questionMs: number; answerMs: number }
  | { type: 'mark'; known: boolean }
  | { type: 'reveal' }
  | { type: 'pause' };

export function startRun(total: number): RunState {
  return {
    total,
    index: 0,
    phase: 'question',
    elapsed: 0,
    paused: false,
    known: 0,
    unknown: 0,
    done: total === 0,
  };
}

function advance(s: RunState): RunState {
  const index = s.index + 1;
  return { ...s, index, phase: 'question', elapsed: 0, done: index >= s.total };
}

export function runReducer(s: RunState, a: RunAction): RunState {
  if (s.done) return s;
  switch (a.type) {
    case 'tick': {
      if (s.paused) return s;
      const elapsed = s.elapsed + a.ms;
      if (s.phase === 'question' && elapsed >= a.questionMs) {
        return { ...s, phase: 'answer', elapsed: 0 };
      }
      if (s.phase === 'answer' && elapsed >= a.answerMs) return advance(s);
      return { ...s, elapsed };
    }
    case 'reveal':
      return s.phase === 'question' ? { ...s, phase: 'answer', elapsed: 0 } : s;
    case 'mark':
      return advance(a.known ? { ...s, known: s.known + 1 } : { ...s, unknown: s.unknown + 1 });
    case 'pause':
      return { ...s, paused: !s.paused };
  }
}
