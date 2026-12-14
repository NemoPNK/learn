import { splitSheet } from '../lib/sheet';
import { Callout } from './Callout';
import { Markdown } from './Markdown';

/** Encadré « À retenir » mis en avant, puis le reste de la fiche. */
export function Essentials({ md, title = 'À retenir' }: { md: string; title?: string }) {
  return (
    <Callout title={title} className="essentials">
      <Markdown className="essentials-list">{md}</Markdown>
    </Callout>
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
