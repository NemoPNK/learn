import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { SheetBody } from '../../components/SheetBody';
import { BackLink, ErrorState, Loading } from '../../components/PageState';
import { btn } from '../../components/ui';
import { api } from '../../lib/queries';

export function Sheet() {
  const { course = '', chapter = '' } = useParams();
  const q = useQuery({
    queryKey: ['sheet', course, chapter],
    queryFn: () => api.sheet(course, chapter),
  });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorState error={q.error} />;

  return (
    <article className="space-y-6">
      <div className="no-print flex items-center justify-between">
        <BackLink to={`/cours/${course}/${chapter}`}>Chapitre</BackLink>
        <button type="button" className={btn.ghost} onClick={() => window.print()}>
          Imprimer
        </button>
      </div>
      <header className="space-y-1 border-b border-border pb-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent-strong">
          Fiche de révision · chapitre {q.data.number}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">{q.data.title}</h1>
      </header>
      <SheetBody sheet={q.data.sheet} />
      <Link to={`/cours/${course}/fiches`} className={`${btn.secondary} no-print`}>
        Toutes les fiches du cours
      </Link>
    </article>
  );
}
