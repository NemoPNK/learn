/** Réglages du mode jeu, gardés dans le navigateur. */
export type PlaySettings = { think: number; voice: boolean };

export const DEFAULT_SETTINGS: PlaySettings = { think: 5, voice: true };
export const THINK_CHOICES = [3, 5, 8] as const;

const KEY = 'learn.play.v2';

export function loadSettings(raw: string | null): PlaySettings {
  if (!raw) return DEFAULT_SETTINGS;
  try {
    const v = JSON.parse(raw) as Partial<PlaySettings>;
    return {
      think: THINK_CHOICES.find((n) => n === v.think) ?? DEFAULT_SETTINGS.think,
      voice: v.voice !== false,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export const settingsStore = {
  read: () => loadSettings(localStorage.getItem(KEY)),
  write: (s: PlaySettings) => localStorage.setItem(KEY, JSON.stringify(s)),
};

/** Texte lisible à voix haute : sans Markdown, sans blocs de code, symboles dits en mots. */
export function toSpeech(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/→/g, ', puis ')
    .replace(/≤/g, ' inférieur ou égal à ')
    .replace(/[*_#>|~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Durée de lecture silencieuse quand la voix est coupée : environ 3 mots par seconde. */
export function readingMs(text: string): number {
  return Math.max(2500, Math.round((text.split(/\s+/).length / 3) * 1000));
}
