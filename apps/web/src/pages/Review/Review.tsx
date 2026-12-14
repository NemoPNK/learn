import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { Icon } from '../../components/Icon';
import { ErrorState, Loading } from '../../components/PageState';
import { QuestionRunner } from '../../components/QuestionRunner';
import { btn } from '../../components/ui';
import { marksStore } from '../../lib/cards';
import { api } from '../../lib/queries';
import type { ReviewQueue } from '@learn/shared';

/** Exercices à refaire et cartes Flash à revoir : les erreurs ne disparaissent pas. */
function OtherMistakes({ exercises }: { exercises: ReviewQueue['exercises'] }) {
  const cards = Object.values(marksStore.read()).filter((m) => !m.known).length;
  if (exercises.length === 0 && cards === 0) return null;
  return (
    <section aria-labelledby="autres-erreurs" className="space-y-3 text-left">
      <h2 id="autres-erreurs" className="text-lg font-semibold tracking-tight">
        À reprendre aussi
      </h2>
      <ul className="space-y-2">
        {exercises.map((e) => (
          <li key={`${e.chapter.slug}/${e.slug}`}>
            <Link
              to={`/cours/${e.chapter.courseSlug}/${e.chapter.slug}/exercice/${e.slug}`}
              className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 hover:bg-surface-2"
            >
              <span className="min-w-0">
                <span className="block font-medium">Exercice à refaire : {e.title}</span>
                <span className="block text-xs text-muted">
                  Chapitre {e.chapter.number} · {e.chapter.title} · {e.minutes} min
                </span>
              </span>
              <Icon name="arrow-right" className="size-4 shrink-0 text-muted" />
            </Link>
          </li>
        ))}
        {cards > 0 && (
          <li>
            <Link
              to="/flash"
              className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 hover:bg-surface-2"
            >
              <span className="block font-medium">
                {cards} carte{cards > 1 ? 's' : ''} Flash à revoir
              </span>
              <Icon name="arrow-right" className="size-4 shrink-0 text-muted" />
            </Link>
          </li>
        )}
      </ul>
    </section>
  );
}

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
        <OtherMistakes exercises={q.data.exercises} />
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-success-soft text-success">
          <Icon name="check" className="size-7" />
        </div>
        <div className="space-y-1">
          <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight">
            Aucune question à revoir
          </h1>
          <p className="text-muted">
            Une erreur revient ici 10 minutes après. Une bonne réponse revient au bon moment : J+1,
            J+3, J+7…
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
          <OtherMistakes exercises={q.data.exercises} />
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
