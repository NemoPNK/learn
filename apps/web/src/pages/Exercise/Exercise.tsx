import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useParams } from 'react-router';
import { Icon } from '../../components/Icon';
import { Markdown } from '../../components/Markdown';
import { BackLink, ErrorState, Loading } from '../../components/PageState';
import { btn, card } from '../../components/ui';
import { api } from '../../lib/queries';

export function Exercise() {
  const { course = '', chapter = '', exercise = '' } = useParams();
  const queryClient = useQueryClient();
  const q = useQuery({
    queryKey: ['exercise', course, chapter, exercise],
    queryFn: () => api.exercise(course, chapter, exercise),
  });
  const [hints, setHints] = useState<number | null>(null);
  const solution = useMutation({ mutationFn: () => api.solution(course, chapter, exercise) });
  const result = useMutation({
    mutationFn: (status: 'DONE' | 'STRUGGLED') =>
      api.exerciseResult(course, chapter, exercise, {
        status,
        hintsUsed: hints ?? q.data?.hintsUsed ?? 0,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['exercise', course, chapter, exercise] });
      void queryClient.invalidateQueries({ queryKey: ['chapter', course, chapter] });
    },
  });

  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorState error={q.error} />;
  const e = q.data;
  const shownHints = hints ?? 0;
  const chapterUrl = `/cours/${course}/${chapter}`;

  return (
    <div className="space-y-8">
      <BackLink to={chapterUrl}>Chapitre</BackLink>
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-accent-strong">
          Exercice pratique · {e.minutes} min
        </p>
        <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight">{e.title}</h1>
        <Markdown className="text-muted">{e.goal}</Markdown>
      </header>

      <section aria-labelledby="enonce" className={`${card} space-y-3 p-5`}>
        <h2 id="enonce" className="text-sm font-semibold uppercase tracking-wider text-muted">
          Énoncé
        </h2>
        <Markdown>{e.statement}</Markdown>
      </section>

      <section aria-labelledby="indices" className="space-y-3">
        <h2 id="indices" className="text-sm font-semibold uppercase tracking-wider text-muted">
          Indices
        </h2>
        <p className="text-sm text-muted">
          Cherche d’abord seul. Chaque indice t’en dit un peu plus.
        </p>
        <ol className="space-y-2" aria-live="polite">
          {e.hints.slice(0, shownHints).map((h, i) => (
            <li key={i} className="rounded-xl border border-border bg-surface-2/60 p-4">
              <p className="mb-1 text-xs font-semibold text-accent-strong">Indice {i + 1}</p>
              <Markdown className="text-sm">{h}</Markdown>
            </li>
          ))}
        </ol>
        {shownHints < e.hints.length && (
          <button type="button" className={btn.secondary} onClick={() => setHints(shownHints + 1)}>
            {shownHints === 0 ? 'Voir un indice' : 'Indice suivant'} ({shownHints + 1}/
            {e.hints.length})
          </button>
        )}
      </section>

      <section aria-labelledby="solution" className="space-y-3">
        <h2 id="solution" className="text-sm font-semibold uppercase tracking-wider text-muted">
          Solution
        </h2>
        {solution.data ? (
          <div className={`${card} p-5`}>
            <Markdown>{solution.data.solution}</Markdown>
          </div>
        ) : (
          <>
            <p className="text-sm text-muted">
              {shownHints < e.hints.length
                ? 'Essaie les indices avant : tu retiendras bien mieux en trouvant toi-même.'
                : 'Tu as vu tous les indices. Compare ta solution avec la correction.'}
            </p>
            <button
              type="button"
              className={btn.ghost}
              onClick={() => solution.mutate()}
              disabled={solution.isPending}
            >
              Afficher la solution
            </button>
          </>
        )}
      </section>

      <section aria-labelledby="bilan" className={`${card} space-y-3 p-5`}>
        <h2 id="bilan" className="font-semibold">
          Alors, comment ça s’est passé ?
        </h2>
        <div className="grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            className={btn.primary}
            onClick={() => result.mutate('DONE')}
            disabled={result.isPending}
          >
            <Icon name="check" className="size-4" /> J’ai réussi
          </button>
          <button
            type="button"
            className={btn.secondary}
            onClick={() => result.mutate('STRUGGLED')}
            disabled={result.isPending}
          >
            J’ai eu du mal, à refaire
          </button>
        </div>
        <p role="status" className="text-sm text-muted">
          {result.isSuccess || e.status
            ? (result.variables ?? e.status) === 'DONE'
              ? 'Noté : exercice réussi.'
              : 'Noté : on le marque à refaire.'
            : ''}
        </p>
      </section>
    </div>
  );
}
