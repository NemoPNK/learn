import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { ErrorState, Loading } from '../../components/PageState';
import { CourseCard } from '../Courses/CourseCard';
import { Icon } from '../../components/Icon';
import { ProgressBar } from '../../components/ProgressBar';
import { btn, card } from '../../components/ui';
import { api } from '../../lib/queries';

function greeting() {
  const h = new Date().getHours();
  return h < 18 ? 'Bonjour' : 'Bonsoir';
}

export function Home() {
  const q = useQuery({ queryKey: ['dashboard'], queryFn: api.dashboard });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorState error={q.error} />;
  const d = q.data;

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
          {greeting()}, {d.userName}
        </h1>
        <p className="text-muted">Voici ce qui t’attend aujourd’hui.</p>
      </header>

      <section aria-labelledby="today" className="grid gap-3 sm:grid-cols-2">
        <h2 id="today" className="sr-only">
          À faire aujourd’hui
        </h2>
        <div className={`${card} flex flex-col justify-between gap-4 p-5`}>
          <div className="space-y-1">
            <p className="flex items-center gap-2 text-sm font-medium text-muted">
              <Icon name="repeat" className="size-4" /> Rappels du jour
            </p>
            <p className="text-3xl font-semibold tabular-nums">{d.reviewsDue}</p>
            <p className="text-sm text-muted">
              {d.reviewsDue === 0
                ? 'Rien à revoir pour l’instant. Avance dans un chapitre.'
                : `question${d.reviewsDue > 1 ? 's' : ''} à revoir, mélangées entre les chapitres.`}
            </p>
          </div>
          {d.reviewsDue > 0 && (
            <Link to="/revision" className={btn.primary}>
              Réviser maintenant
            </Link>
          )}
        </div>

        <div className={`${card} flex flex-col justify-between gap-4 p-5`}>
          {d.resume ? (
            <>
              <div className="space-y-2">
                <p className="flex items-center gap-2 text-sm font-medium text-muted">
                  <Icon name="book" className="size-4" /> Reprendre · chapitre{' '}
                  {d.resume.chapterNumber}
                </p>
                <p className="font-semibold leading-snug">{d.resume.lessonTitle}</p>
                <ProgressBar
                  value={d.resume.step}
                  max={d.resume.stepCount}
                  label="Avancement de la leçon"
                  showCount
                  size="sm"
                />
              </div>
              <Link
                to={`/cours/${d.resume.courseSlug}/${d.resume.chapterSlug}/lecon/${d.resume.lessonSlug}`}
                className={btn.secondary}
              >
                Continuer la leçon
              </Link>
            </>
          ) : (
            <>
              <div className="space-y-1">
                <p className="flex items-center gap-2 text-sm font-medium text-muted">
                  <Icon name="book" className="size-4" /> Apprendre
                </p>
                <p className="font-semibold">Choisis un chapitre pour commencer.</p>
                <p className="text-sm text-muted">Chaque leçon dure moins de 5 minutes.</p>
              </div>
              <Link to="/cours" className={btn.secondary}>
                Voir les cours
              </Link>
            </>
          )}
        </div>
        <Link
          to="/flash"
          className={`${card} flex items-center gap-4 p-5 transition-colors hover:bg-surface-2 sm:col-span-2`}
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
            <Icon name="bolt" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">Révision flash</span>
            <span className="block text-sm text-muted">
              10 questions chronométrées, 2 minutes. Pour aller vite.
            </span>
          </span>
          <Icon name="arrow-right" className="size-5 text-muted" />
        </Link>
      </section>

      <section aria-labelledby="courses" className="space-y-3">
        <h2 id="courses" className="text-lg font-semibold tracking-tight">
          Mes cours
        </h2>
        {d.courses.length === 0 ? (
          <p className="text-muted">Aucun cours pour l’instant.</p>
        ) : (
          <ul className="space-y-3">
            {d.courses.map((c) => (
              <li key={c.slug}>
                <CourseCard course={c} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
