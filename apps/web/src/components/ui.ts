/** Classes partagées : une seule source pour les boutons et cartes. */
export const btn = {
  primary:
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-[0.9375rem] font-semibold text-on-accent shadow-sm transition-colors hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-50',
  secondary:
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-5 py-2.5 text-[0.9375rem] font-semibold text-text transition-colors hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-50',
  ghost:
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-muted transition-colors hover:bg-surface-2 hover:text-text',
  danger:
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-danger px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90',
};

export const card = 'rounded-2xl border border-border bg-surface shadow-card';

/** Carte cliquable : se soulève légèrement au survol. */
export const cardLink = `${card} block transition-[border-color,transform] hover:-translate-y-px hover:border-accent/50 motion-reduce:hover:translate-y-0`;

/** Petit libellé au-dessus d'un titre (« Chapitre 5 », « À retenir »). */
export const eyebrow = 'text-xs font-semibold uppercase tracking-[0.08em] text-accent-strong';
