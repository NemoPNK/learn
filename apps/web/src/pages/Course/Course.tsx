import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { Icon } from '../../components/Icon';
import { Markdown } from '../../components/Markdown';
import { BackLink, ErrorState, Loading } from '../../components/PageState';
import { ProgressBar } from '../../components/ProgressBar';
import { card } from '../../components/ui';
import { api } from '../../lib/queries';
import { OfflineSheets } from './OfflineSheets';

export function Course() {
  const { course = '' } = useParams();
  const q = useQuery({ queryKey: ['course', course], queryFn: () => api.course(course) });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorState error={q.error} />;
  const c = q.data;

  return (
    <div className="space-y-8">
      <BackLink to="/cours">Cours</BackLink>
      <header className="space-y-3">
        {c.subtitle && (
          <p className="text-xs font-semibold uppercase tracking-wider text-accent-strong">
            {c.subtitle}
          </p>
        )}
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{c.title}</h1>
        <Markdown className="text-muted">{c.description}</Markdown>
        <ProgressBar
          value={c.progress.lessonsDone}
          max={c.progress.lessonsTotal}
          label="Leçons suivies dans le cours"
          showCount
        />
      </header>

      <ol className="space-y-3">
        {c.chapters.map((ch) => {
          const done =
            ch.progress.lessonsTotal > 0 && ch.progress.lessonsDone === ch.progress.lessonsTotal;
          return (
            <li key={ch.slug}>
              <Link
                to={`/cours/${c.slug}/${ch.slug}`}
                className={`${card} flex gap-4 p-4 transition-colors hover:border-accent/50 sm:p-5`}
              >
                <span
                  className={`flex size-10 shrink-0 items-center justify-center rounded-xl text-sm font-semibold tabular-nums ${
                    done ? 'bg-success-soft text-success' : 'bg-accent-soft text-accent-strong'
                  }`}
                  aria-hidden="true"
                >
                  {String(ch.number).padStart(2, '0')}
                </span>
                <span className="min-w-0 flex-1 space-y-2">
                  <span className="block font-semibold leading-snug">
                    <span className="sr-only">Chapitre {ch.number} : </span>
                    {ch.title}
                  </span>
                  <span className="block text-xs text-muted">
                    {ch.progress.lessonsTotal} leçons · {ch.progress.exercisesTotal} exercice
                    {ch.progress.exercisesTotal > 1 ? 's' : ''} · ~{ch.minutes} min
                    {done && ' · terminé'}
                  </span>
                  <ProgressBar
                    value={ch.progress.lessonsDone}
                    max={ch.progress.lessonsTotal}
                    label={`Progression du chapitre ${ch.number}`}
                    size="sm"
                    tone={done ? 'success' : 'accent'}
                  />
                </span>
              </Link>
            </li>
          );
        })}
      </ol>

      <Link
        to={`/cours/${c.slug}/fiches`}
        className={`${card} flex items-center justify-between gap-4 p-4 transition-colors hover:border-accent/50 sm:p-5`}
      >
        <span className="space-y-1">
          <span className="block font-semibold">Fiches de A à Z</span>
          <span className="block text-sm text-muted">
            L’essentiel du cours sur une page, puis toutes les fiches. Imprimables.
          </span>
        </span>
        <Icon name="file" className="size-5 shrink-0 text-muted" />
      </Link>

      <Link
        to={`/cours/${c.slug}/examen`}
        className={`${card} flex items-center justify-between gap-4 p-4 transition-colors hover:border-accent/50 sm:p-5`}
      >
        <span className="space-y-1">
          <span className="block font-semibold">Examen blanc</span>
          <span className="block text-sm text-muted">
            20 questions de tous les chapitres, 20 minutes, corrigé à la fin.
          </span>
        </span>
        <Icon name="arrow-right" className="size-5 shrink-0 text-muted" />
      </Link>

      <OfflineSheets course={c.slug} />
    </div>
  );
}
