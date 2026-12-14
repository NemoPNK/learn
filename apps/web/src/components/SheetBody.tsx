import { splitSheet } from '../lib/sheet';
import { Markdown } from './Markdown';

/** Encadré « À retenir » mis en avant, puis le reste de la fiche. */
export function Essentials({ md, title = 'À retenir' }: { md: string; title?: string }) {
  return (
    <section className="essentials rounded-2xl border-l-4 border-accent bg-accent-soft p-4 sm:p-5">
      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-accent-strong">
        {title}
      </h2>
      <Markdown className="essentials-list">{md}</Markdown>
    </section>
  );
}

export function SheetBody({ sheet }: { sheet: string }) {
  const { essentials, rest } = splitSheet(sheet);
  return (
    <div className="space-y-6">
      {essentials && <Essentials md={essentials} />}
      {rest && <Markdown className="sheet">{rest}</Markdown>}
    </div>
  );
}
