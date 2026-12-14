import type { ReactNode } from 'react';
import { Icon } from './Icon';

type Props = { title: string; children: ReactNode; className?: string };

/** Encadré « À retenir » : barre d'accent, icône ampoule, fond doux. */
export function Callout({ title, children, className = '' }: Props) {
  return (
    <section
      className={`rounded-xl border border-accent/25 border-l-4 border-l-accent bg-accent-soft p-4 sm:p-5 ${className}`}
    >
      <h2 className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.08em] text-accent-strong">
        <Icon name="bulb" className="size-4" />
        {title}
      </h2>
      {children}
    </section>
  );
}
