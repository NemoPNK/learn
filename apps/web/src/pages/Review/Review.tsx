import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { Icon } from '../../components/Icon';
import { ErrorState, Loading } from '../../components/PageState';
import { QuestionRunner } from '../../components/QuestionRunner';
import { btn } from '../../components/ui';
import { api } from '../../lib/queries';

export function Review() {
  // Pas de rechargement en arrière-plan : la file reste stable pendant la session.
  const q = useQuery({
    queryKey: ['reviews'],
    queryFn: api.reviews,
    staleTime: Infinity,
    gcTime: 0,
  });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorState error={q.error} />;

  if (q.data.questions.length === 0) {
    return (
      <div className="space-y-6 py-10 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-success-soft text-success">
          <Icon name="check" className="size-7" />
        </div>
        <div className="space-y-1">
          <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight">
            Rien à revoir aujourd’hui
          </h1>
          <p className="text-muted">
            Les questions que tu rencontres reviennent ici au bon moment : J+1, J+3, J+7…
          </p>
        </div>
        <Link to="/cours" className={btn.primary}>
          Avancer dans un cours
        </Link>
      </div>
    );
  }

  return (
    <QuestionRunner
      questions={q.data.questions.map((x) => ({
        ...x,
        eyebrow: `Chapitre ${x.chapter.number} · ${x.chapter.title}`,
      }))}
      context="REVIEW"
      header={<h1 className="text-lg font-semibold tracking-tight">Rappels du jour</h1>}
      end={() => (
        <div className="space-y-6">
          <p className="text-muted">
            {q.data.due > q.data.questions.length
              ? `Il reste ${q.data.due - q.data.questions.length} rappels. Une autre série ?`
              : 'Session terminée. À demain !'}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
            {q.data.due > q.data.questions.length && (
              <button type="button" className={btn.primary} onClick={() => void q.refetch()}>
                Série suivante
              </button>
            )}
            <Link to="/" className={btn.secondary}>
              Retour à l’accueil
            </Link>
          </div>
        </div>
      )}
    />
  );
}
