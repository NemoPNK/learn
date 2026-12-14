import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { Icon } from '../../components/Icon';
import { BackLink, ErrorState, Loading } from '../../components/PageState';
import { QuestionCard } from '../../components/QuestionCard';
import { btn } from '../../components/ui';
import { api } from '../../lib/queries';
import { StepView } from './StepView';

export function Lesson() {
  const { course = '', chapter = '', lesson = '' } = useParams();
  const q = useQuery({
    queryKey: ['lesson', course, chapter, lesson],
    queryFn: () => api.lesson(course, chapter, lesson),
  });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorState error={q.error} />;
  // key : repart de l'étape enregistrée quand on change de leçon.
  return <LessonPlayer key={lesson} data={q.data} course={course} chapter={chapter} />;
}

type PlayerProps = {
  data: NonNullable<Awaited<ReturnType<typeof api.lesson>>>;
  course: string;
  chapter: string;
};

function LessonPlayer({ data, course, chapter }: PlayerProps) {
  const queryClient = useQueryClient();
  const total = data.steps.length;
  const [index, setIndex] = useState(() => (data.completed ? 0 : Math.min(data.step, total - 1)));
  const [finished, setFinished] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const chapterUrl = `/cours/${course}/${chapter}`;

  const save = useMutation({
    mutationFn: (body: { step: number; completed: boolean }) =>
      api.saveLesson(course, chapter, data.slug, body),
    onSuccess: (_d, body) => {
      if (body.completed) {
        void queryClient.invalidateQueries({ queryKey: ['chapter', course, chapter] });
        void queryClient.invalidateQueries({ queryKey: ['course', course] });
        void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      }
    },
  });

  // Le focus suit l'étape : les lecteurs d'écran annoncent le nouveau contenu.
  useEffect(() => {
    headingRef.current?.focus();
  }, [index, finished]);

  function next() {
    if (index + 1 >= total) {
      save.mutate({ step: total, completed: true });
      setFinished(true);
      return;
    }
    setIndex(index + 1);
    save.mutate({ step: index + 1, completed: false });
    window.scrollTo({ top: 0 });
  }

  const step = data.steps[index];
  const shown = finished ? total : index + 1;

  return (
    <div className="space-y-6">
      <div className="no-print sticky top-[3.25rem] z-10 -mx-4 space-y-2 bg-bg/95 px-4 pb-3 pt-1 backdrop-blur md:top-0 md:-mx-8 md:px-8 md:pt-4">
        <div className="flex items-center justify-between gap-3">
          <BackLink to={chapterUrl}>Chapitre</BackLink>
          <span className="text-xs font-medium tabular-nums text-muted">
            Étape {shown} sur {total} · {data.minutes} min
          </span>
        </div>
        <StepBar value={shown} max={total} />
      </div>

      <h1 ref={headingRef} tabIndex={-1} className="text-sm font-semibold text-accent-strong">
        {data.title}
      </h1>

      {finished ? (
        <div className="space-y-6 py-6 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-success-soft text-success">
            <Icon name="check" className="size-7" />
          </div>
          <div className="space-y-1">
            <p className="text-xl font-semibold">Leçon terminée</p>
            <p className="text-muted">
              Les questions vues reviendront dans tes rappels pour bien s’ancrer.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
            {data.next ? (
              <Link to={`${chapterUrl}/lecon/${data.next.slug}`} className={btn.primary}>
                Leçon suivante : {data.next.title}
              </Link>
            ) : (
              <Link to={`${chapterUrl}/quiz`} className={btn.primary}>
                Passer le quiz du chapitre
              </Link>
            )}
            <Link to={chapterUrl} className={btn.secondary}>
              Retour au chapitre
            </Link>
          </div>
        </div>
      ) : step?.type === 'question' ? (
        <QuestionCard
          key={step.question.id}
          question={step.question}
          context="LESSON"
          eyebrow={index === 0 ? 'Essaie avant le cours' : 'Vérifie ta compréhension'}
          continueLabel={index + 1 >= total ? 'Terminer la leçon' : 'Continuer'}
          onContinue={next}
        />
      ) : step ? (
        <div className="space-y-8">
          <StepView step={step} />
          <div className="flex gap-2">
            {index > 0 && (
              <button
                type="button"
                onClick={() => setIndex(index - 1)}
                className={btn.secondary}
                aria-label="Étape précédente"
              >
                <Icon name="arrow-left" className="size-4" />
              </button>
            )}
            <button type="button" onClick={next} className={`${btn.primary} flex-1`}>
              {index + 1 >= total ? 'Terminer la leçon' : 'Continuer'}
              <Icon name="arrow-right" className="size-4" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Progression en segments : une case par étape, comme un carnet qu'on remplit. */
function StepBar({ value, max }: { value: number; max: number }) {
  return (
    <div
      role="progressbar"
      aria-label="Avancement de la leçon"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={`Étape ${value} sur ${max}`}
      className="flex gap-1"
    >
      {Array.from({ length: max }, (_, i) => (
        <span
          key={i}
          className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${i < value ? 'bg-accent' : 'bg-border'}`}
        />
      ))}
    </div>
  );
}
