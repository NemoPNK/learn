import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { Icon } from '../../components/Icon';
import { Markdown } from '../../components/Markdown';
import { BackLink, ErrorState, Loading } from '../../components/PageState';
import { PodcastPlayer } from '../../components/PodcastPlayer';
import { ProgressBar } from '../../components/ProgressBar';
import { card } from '../../components/ui';
import { podcastFor } from '../../lib/podcasts';
import { api } from '../../lib/queries';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">{title}</h2>
      {children}
    </section>
  );
}

const row =
  'flex min-h-16 items-center gap-4 px-4 py-3 transition-colors hover:bg-surface-2/60 first:rounded-t-2xl last:rounded-b-2xl';

export function Chapter() {
  const { course = '', chapter = '' } = useParams();
  const q = useQuery({
    queryKey: ['chapter', course, chapter],
    queryFn: () => api.chapter(course, chapter),
  });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorState error={q.error} />;
  const c = q.data;
  const base = `/cours/${course}/${chapter}`;
  const p = c.progress;
  const nextLesson = c.lessons.find((l) => !l.completed);
  const podcast = podcastFor(course, chapter);

  return (
    <div className="space-y-8">
      <BackLink to={`/cours/${course}`}>{c.course.title}</BackLink>

      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent-strong">
          Chapitre {c.number}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{c.title}</h1>
        <Markdown className="text-muted">{c.goal}</Markdown>
      </header>

      <div className={`${card} space-y-4 p-5`}>
        <div className="space-y-1.5">
          <p className="flex justify-between text-sm font-medium">
            <span>Leçons</span>
            <span className="tabular-nums text-muted">
              {p.lessonsDone}/{p.lessonsTotal}
            </span>
          </p>
          <ProgressBar value={p.lessonsDone} max={p.lessonsTotal} label="Leçons terminées" />
        </div>
        {p.exercisesTotal > 0 && (
          <div className="space-y-1.5">
            <p className="flex justify-between text-sm font-medium">
              <span>Exercices</span>
              <span className="tabular-nums text-muted">
                {p.exercisesDone}/{p.exercisesTotal}
              </span>
            </p>
            <ProgressBar value={p.exercisesDone} max={p.exercisesTotal} label="Exercices faits" />
          </div>
        )}
        <div className="space-y-1.5">
          <p className="flex justify-between text-sm font-medium">
            <span>Maîtrise</span>
            <span className="tabular-nums text-muted">
              {p.questionsMastered}/{p.questionsTotal}
            </span>
          </p>
          <ProgressBar
            value={p.questionsMastered}
            max={p.questionsTotal}
            label="Questions maîtrisées"
            tone="success"
          />
          <p className="text-xs text-muted">
            Une question est maîtrisée après deux bonnes réponses, à un jour d’écart au moins.
          </p>
        </div>
        {nextLesson && (
          <Link
            to={`${base}/lecon/${nextLesson.slug}`}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-on-accent hover:bg-accent-strong"
          >
            {p.lessonsDone === 0 && nextLesson.step === 0 ? 'Commencer le chapitre' : 'Continuer'}
            <Icon name="arrow-right" className="size-4" />
          </Link>
        )}
      </div>

      <Section title="Leçons">
        <ol className={`${card} divide-y divide-border`}>
          {c.lessons.map((l, i) => (
            <li key={l.slug}>
              <Link to={`${base}/lecon/${l.slug}`} className={row}>
                <span
                  className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                    l.completed
                      ? 'bg-success text-white'
                      : l.step > 0
                        ? 'bg-accent-soft text-accent-strong'
                        : 'bg-surface-2 text-muted'
                  }`}
                  aria-hidden="true"
                >
                  {l.completed ? <Icon name="check" className="size-4" /> : i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium leading-snug">{l.title}</span>
                  <span className="block text-xs text-muted">
                    {l.minutes} min
                    {l.completed
                      ? ' · terminée'
                      : l.step > 0
                        ? ` · étape ${l.step + 1}/${l.stepCount}`
                        : ''}
                  </span>
                </span>
                <Icon name="arrow-right" className="size-4 text-muted" />
              </Link>
            </li>
          ))}
        </ol>
      </Section>

      {c.exercises.length > 0 && (
        <Section title="Exercices pratiques">
          <ul className={`${card} divide-y divide-border`}>
            {c.exercises.map((e) => (
              <li key={e.slug}>
                <Link to={`${base}/exercice/${e.slug}`} className={row}>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium leading-snug">{e.title}</span>
                    <span className="block text-xs text-muted">
                      {e.minutes} min
                      {e.status === 'DONE'
                        ? ' · réussi'
                        : e.status === 'STRUGGLED'
                          ? ' · à refaire'
                          : ''}
                    </span>
                  </span>
                  <Icon name="arrow-right" className="size-4 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Valider et réviser">
        <div className="grid gap-3 sm:grid-cols-2">
          <Link
            to={`${base}/quiz`}
            className={`${card} space-y-1 p-5 transition-colors hover:border-accent/50`}
          >
            <span className="flex items-center gap-2 font-semibold">
              <Icon name="check" className="size-4 text-accent-strong" /> Quiz du chapitre
            </span>
            <span className="block text-sm text-muted">
              {c.quizSize} questions, corrigées et expliquées.
            </span>
          </Link>
          <Link
            to={`${base}/fiche`}
            className={`${card} space-y-1 p-5 transition-colors hover:border-accent/50`}
          >
            <span className="flex items-center gap-2 font-semibold">
              <Icon name="file" className="size-4 text-accent-strong" /> Fiche de révision
            </span>
            <span className="block text-sm text-muted">L’essentiel sur une page, imprimable.</span>
          </Link>
        </div>
        {podcast && <PodcastPlayer {...podcast} title={c.title} />}
      </Section>

      <nav
        aria-label="Chapitres voisins"
        className="flex justify-between gap-3 border-t border-border pt-6 text-sm"
      >
        {c.previous ? (
          <Link
            to={`/cours/${course}/${c.previous.slug}`}
            className="max-w-[45%] text-muted hover:text-text"
          >
            ← {c.previous.title}
          </Link>
        ) : (
          <span />
        )}
        {c.next && (
          <Link
            to={`/cours/${course}/${c.next.slug}`}
            className="max-w-[45%] text-right font-medium text-accent-strong"
          >
            {c.next.title} →
          </Link>
        )}
      </nav>
    </div>
  );
}
