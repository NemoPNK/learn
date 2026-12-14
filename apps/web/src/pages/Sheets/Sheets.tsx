import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router';
import { BackLink, ErrorState, Loading } from '../../components/PageState';
import { Essentials, SheetBody } from '../../components/SheetBody';
import { btn } from '../../components/ui';
import { splitSheet } from '../../lib/sheet';
import { api } from '../../lib/queries';

/** Révision de A à Z : l'essentiel de chaque chapitre, puis toutes les fiches. */
export function Sheets() {
  const { course = '' } = useParams();
  const q = useQuery({ queryKey: ['sheets', course], queryFn: () => api.courseSheets(course) });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorState error={q.error} />;
  const { title, sheets } = q.data;

  return (
    <article className="space-y-8">
      <div className="no-print flex items-center justify-between">
        <BackLink to={`/cours/${course}`}>Cours</BackLink>
        <button type="button" className={btn.ghost} onClick={() => window.print()}>
          Imprimer
        </button>
      </div>

      <header className="space-y-1 border-b border-border pb-4">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-accent-strong">
          Fiches de révision · de A à Z
        </p>
        <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight">{title}</h1>
        <p className="text-sm text-muted">
          Lis d’abord l’essentiel (une page), puis la fiche des chapitres où tu hésites.
        </p>
      </header>

      <nav aria-label="Chapitres" className="no-print">
        <ol className="flex flex-wrap gap-2">
          {sheets.map((s) => (
            <li key={s.slug}>
              <a
                href={`#fiche-${s.slug}`}
                className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border border-border px-2 text-sm font-medium hover:bg-surface-2"
                aria-label={`Chapitre ${s.number} : ${s.title}`}
                title={s.title}
              >
                {s.number}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <section aria-labelledby="essentiel" className="space-y-4">
        <h2 id="essentiel" className="text-xl font-bold tracking-tight">
          L’essentiel du cours
        </h2>
        <div className="essentials-grid grid gap-3 lg:grid-cols-2">
          {sheets.map((s) => {
            const { essentials } = splitSheet(s.sheet);
            return essentials ? (
              <Essentials key={s.slug} md={essentials} title={`${s.number}. ${s.title}`} />
            ) : null;
          })}
        </div>
      </section>

      {sheets.map((s) => (
        <section
          key={s.slug}
          id={`fiche-${s.slug}`}
          aria-labelledby={`titre-${s.slug}`}
          className="sheet-page scroll-mt-20 space-y-4 border-t border-border pt-8"
        >
          <header className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-accent-strong">
              Chapitre {s.number}
            </p>
            <h2 id={`titre-${s.slug}`} className="text-xl font-bold tracking-tight">
              {s.title}
            </h2>
          </header>
          <SheetBody sheet={s.sheet} />
        </section>
      ))}
    </article>
  );
}
