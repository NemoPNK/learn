import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { ErrorState, Loading } from '../../components/PageState';
import { CourseCard } from '../Courses/CourseCard';
import { Icon } from '../../components/Icon';
import { ProgressBar } from '../../components/ProgressBar';
import { btn, card, cardLink, eyebrow } from '../../components/ui';
import { api } from '../../lib/queries';

function greeting() {
  const h = new Date().getHours();
  return h < 18 ? 'Bonjour' : 'Bonsoir';
}

const today = () =>
  new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(
    new Date(),
  );

export function Home() {
  const q = useQuery({ queryKey: ['dashboard'], queryFn: api.dashboard });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorState error={q.error} />;
  const d = q.data;
  const main = d.courses[0];
  const mastered = d.courses.reduce((n, c) => n + c.progress.questionsMastered, 0);
  const questions = d.courses.reduce((n, c) => n + c.progress.questionsTotal, 0);
  const lessonsDone = d.courses.reduce((n, c) => n + c.progress.lessonsDone, 0);
  const lessonsTotal = d.courses.reduce((n, c) => n + c.progress.lessonsTotal, 0);

  return (
    <div className="space-y-10">
      <header className="space-y-1">
        <p className="text-sm font-medium text-muted first-letter:uppercase">{today()}</p>
        <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight md:text-4xl">
          {greeting()}, {d.userName}
        </h1>
      </header>

      {/* Une seule chose à faire en premier, mise en avant. */}
      <section aria-labelledby="next" className={`${card} overflow-hidden`}>
        <div className="space-y-4 p-5 sm:p-6">
          <h2 id="next" className={eyebrow}>
            Ta prochaine étape
          </h2>
          {d.reviewsDue > 0 ? (
            <>
              <div className="space-y-1">
                <p className="text-xl font-bold leading-snug">
                  {d.reviewsDue} question{d.reviewsDue > 1 ? 's' : ''} à revoir
                </p>
                <p className="text-muted">
                  Mélangées entre les chapitres, au bon moment pour ne pas oublier.
                </p>
              </div>
              <Link to="/revision" className={`${btn.primary} w-full sm:w-auto`}>
                Réviser maintenant <Icon name="arrow-right" className="size-4" />
              </Link>
            </>
          ) : d.resume ? (
            <>
              <div className="space-y-3">
                <div className="space-y-1">
                  <p className="text-sm text-muted">Chapitre {d.resume.chapterNumber}</p>
                  <p className="text-xl font-bold leading-snug">{d.resume.lessonTitle}</p>
                </div>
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
                className={`${btn.primary} w-full sm:w-auto`}
              >
                Continuer la leçon <Icon name="arrow-right" className="size-4" />
              </Link>
            </>
          ) : (
            <>
              <div className="space-y-1">
                <p className="text-xl font-bold leading-snug">Choisis un chapitre</p>
                <p className="text-muted">Chaque leçon dure moins de 5 minutes.</p>
              </div>
              <Link to="/cours" className={`${btn.primary} w-full sm:w-auto`}>
                Voir les cours <Icon name="arrow-right" className="size-4" />
              </Link>
            </>
          )}
        </div>
      </section>

      <section aria-labelledby="stats" className="space-y-3">
        <h2 id="stats" className="sr-only">
          Où tu en es
        </h2>
        <ul className="grid grid-cols-3 gap-3">
          <Stat label="Rappels du jour" value={String(d.reviewsDue)} />
          <Stat label="Leçons suivies" value={`${lessonsDone}/${lessonsTotal}`} />
          <Stat label="Questions maîtrisées" value={`${mastered}/${questions}`} />
        </ul>
      </section>

      <section aria-labelledby="tools" className="space-y-3">
        <h2 id="tools" className="text-lg font-bold tracking-tight">
          Réviser autrement
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          <Shortcut
            to="/flash"
            icon="bolt"
            title="Révision flash"
            text="Cartes et petit QCM, quelques minutes."
          />
          {main && (
            <Shortcut
              to={`/cours/${main.slug}/fiches`}
              icon="file"
              title="Toutes les fiches"
              text="L’essentiel du cours, à relire ou imprimer."
            />
          )}
          {main && (
            <Shortcut
              to={`/cours/${main.slug}/examen`}
              icon="check"
              title="Examen blanc"
              text="20 questions en 20 minutes, comme le jour J."
            />
          )}
          <Shortcut
            to="/jeu"
            icon="play"
            title="Mode jeu"
            text="Les questions lues à voix haute, en continu."
          />
        </ul>
      </section>

      <section aria-labelledby="courses" className="space-y-3">
        <h2 id="courses" className="text-lg font-bold tracking-tight">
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

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <li className={`${card} space-y-1 p-3 sm:p-4`}>
      <p className="text-xl font-bold tabular-nums sm:text-2xl">{value}</p>
      <p className="text-xs leading-snug text-muted sm:text-sm">{label}</p>
    </li>
  );
}

type ShortcutProps = {
  to: string;
  icon: 'bolt' | 'file' | 'check' | 'play';
  title: string;
  text: string;
};

function Shortcut({ to, icon, title, text }: ShortcutProps) {
  return (
    <li>
      <Link to={to} className={`${cardLink} flex h-full items-center gap-4 p-4`}>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-strong">
          <Icon name={icon} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{title}</span>
          <span className="block text-sm text-muted">{text}</span>
        </span>
        <Icon name="arrow-right" className="size-4 shrink-0 text-muted" />
      </Link>
    </li>
  );
}
