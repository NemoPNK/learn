import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './Icon';
import { ProgressBar } from './ProgressBar';
import { QuestionCard, type PublicQuestion } from './QuestionCard';

type Props = {
  questions: (PublicQuestion & { eyebrow?: string })[];
  context: 'QUIZ' | 'REVIEW';
  header: ReactNode;
  /** Écran de fin, avec le score. */
  end: (score: { correct: number; total: number }) => ReactNode;
};

/** Enchaîne des questions, une par écran, avec barre de progression et score final. */
export function QuestionRunner({ questions, context, header, end }: Props) {
  const queryClient = useQueryClient();
  const [index, setIndex] = useState(0);
  const [correct, setCorrect] = useState(0);
  const titleRef = useRef<HTMLParagraphElement>(null);
  const done = index >= questions.length;

  useEffect(() => {
    titleRef.current?.focus();
    if (done) {
      // La maîtrise et les rappels ont changé.
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['chapter'] });
      void queryClient.invalidateQueries({ queryKey: ['course'] });
    }
  }, [index, done, queryClient]);

  const q = questions[index];

  return (
    <div className="space-y-6">
      <div className="sticky top-[3.25rem] z-10 -mx-4 space-y-2 bg-bg/95 px-4 pb-3 pt-1 backdrop-blur md:top-0 md:-mx-8 md:px-8 md:pt-4">
        {header}
        <ProgressBar
          value={Math.min(index + (done ? 0 : 1), questions.length)}
          max={questions.length}
          label="Avancement"
          showCount
        />
      </div>
      <p ref={titleRef} tabIndex={-1} className="sr-only outline-none">
        {done ? 'Terminé' : `Question ${index + 1} sur ${questions.length}`}
      </p>
      {done ? (
        <div className="space-y-6 py-4 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
            <Icon name="check" className="size-7" />
          </div>
          <p className="text-3xl font-semibold tabular-nums">
            {correct}/{questions.length}
          </p>
          {end({ correct, total: questions.length })}
        </div>
      ) : q ? (
        <QuestionCard
          key={q.id}
          question={q}
          context={context}
          eyebrow={q.eyebrow}
          onAnswered={(r) => r.correct && setCorrect((c) => c + 1)}
          continueLabel={index + 1 >= questions.length ? 'Voir mon résultat' : 'Question suivante'}
          onContinue={() => {
            setIndex(index + 1);
            window.scrollTo({ top: 0 });
          }}
        />
      ) : null}
    </div>
  );
}
