import type { AnswerResult, Sprint } from '@learn/shared';
import { SPRINT_SECONDS } from '@learn/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { CodeBlock } from '../../components/CodeBlock';
import { Icon } from '../../components/Icon';
import { Markdown } from '../../components/Markdown';
import { ErrorState, Loading } from '../../components/PageState';
import { btn, card } from '../../components/ui';
import { api } from '../../lib/queries';
import { type FlashResult, summarize } from './flashState';

type SprintQuestion = Sprint['questions'][number];

export function Flash() {
  const q = useQuery({ queryKey: ['sprint'], queryFn: api.sprint, staleTime: Infinity, gcTime: 0 });
  const [started, setStarted] = useState(false);

  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorState error={q.error} />;

  if (started && q.data.questions.length > 0) {
    return (
      <Run key={q.dataUpdatedAt} questions={q.data.questions} onAgain={() => void q.refetch()} />
    );
  }

  const n = q.data.questions.length;
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Icon name="bolt" className="size-6 text-accent" /> Révision flash
        </h1>
        <p className="text-muted">
          {n} questions, {SPRINT_SECONDS} secondes chacune, une réponse en un tap. Tes rappels du
          jour passent en premier, puis tes points faibles. Environ 2 minutes.
        </p>
      </header>
      <button
        type="button"
        className={`${btn.primary} w-full sm:w-auto`}
        disabled={n === 0}
        onClick={() => setStarted(true)}
      >
        C’est parti
      </button>
      <p className="hidden text-sm text-muted sm:block">
        Au clavier : touches <kbd>1</kbd> à <kbd>4</kbd> pour répondre, <kbd>Entrée</kbd> pour
        passer à la suite.
      </p>
    </div>
  );
}

type Answered = FlashResult & { question: SprintQuestion; feedback: AnswerResult };

function Run({ questions, onAgain }: { questions: SprintQuestion[]; onAgain: () => void }) {
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Answered[]>([]);
  const [startedAt, setStartedAt] = useState(() => performance.now());
  const [now, setNow] = useState(startedAt);
  const current = questions[index];
  const shown = results[index];
  const limit = SPRINT_SECONDS * 1000;

  const send = useMutation({
    mutationFn: (v: { question: SprintQuestion; choice: string; timedOut: boolean; ms: number }) =>
      api.answer(v.question.id, {
        response: v.choice,
        // Sous chrono, une bonne réponse compte comme une hésitation : le rappel avance quand même.
        confidence: v.timedOut ? 'GUESS' : 'HESITANT',
        context: 'REVIEW',
      }),
    onSuccess: (feedback, v) =>
      setResults((r) => [
        ...r,
        {
          question: v.question,
          feedback,
          correct: feedback.correct,
          timedOut: v.timedOut,
          ms: v.ms,
        },
      ]),
  });

  const choose = (choice: string, timedOut = false) => {
    if (!current || shown || send.isPending) return;
    send.mutate({
      question: current,
      choice,
      timedOut,
      ms: Math.min(performance.now() - startedAt, limit),
    });
  };
  const next = () => {
    if (!shown) return;
    send.reset();
    setIndex((i) => i + 1);
    const t = performance.now();
    setStartedAt(t);
    setNow(t);
  };
  // Après la correction, le focus va sur « Suivante » : Entrée enchaîne.
  const nextButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (shown) nextButton.current?.focus();
  }, [shown]);

  const actions = useRef({ choose, next });
  useLayoutEffect(() => {
    actions.current = { choose, next };
  });

  // Chrono : le temps écoulé compte comme une erreur.
  const waiting = Boolean(current) && !shown && !send.isPending && !send.isError;
  useEffect(() => {
    if (!waiting) return;
    const id = window.setInterval(() => {
      const t = performance.now();
      setNow(t);
      if (t - startedAt >= limit) actions.current.choose('', true);
    }, 100);
    return () => window.clearInterval(id);
  }, [waiting, startedAt, limit]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement).closest('input, textarea, select')) return;
      const n = Number(e.key);
      const q = questions[index];
      if (q?.type === 'single' && n >= 1 && n <= q.choices.length) {
        const c = q.choices[n - 1];
        if (c) actions.current.choose(c.id);
      } else if (e.key === 'Enter' && !(e.target as HTMLElement).closest('button, a')) {
        actions.current.next();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [questions, index]);

  if (!current) {
    const s = summarize(results);
    const missed = results.filter((r) => !r.correct);
    return (
      <div className="space-y-6">
        <header className="space-y-2 text-center">
          <h1 className="text-2xl font-semibold tracking-tight">Série terminée</h1>
          <p className="text-4xl font-semibold tabular-nums">
            {s.correct} / {s.total}
          </p>
          <p className="text-muted">
            {s.avgSeconds > 0 && `${s.avgSeconds} s par réponse en moyenne. `}
            {s.message}
          </p>
        </header>
        {missed.length > 0 && (
          <section className="space-y-3" aria-labelledby="a-revoir">
            <h2 id="a-revoir" className="text-lg font-semibold tracking-tight">
              À retenir
            </h2>
            <ul className="space-y-2">
              {missed.map((r) => (
                <li key={r.question.id} className={`${card} space-y-1 p-4 text-sm`}>
                  <Markdown className="font-medium">{r.question.prompt}</Markdown>
                  <p className="font-semibold text-success">{r.feedback.expected.join(' · ')}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button type="button" className={btn.primary} onClick={onAgain}>
            Nouvelle série
          </button>
          <Link to="/" className={btn.secondary}>
            Retour à l’accueil
          </Link>
        </div>
      </div>
    );
  }

  const left = Math.max(0, limit - (now - startedAt));
  const chosen = send.variables?.choice;
  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-base font-semibold tracking-tight">
          Révision flash{' '}
          <span className="font-normal text-muted">
            · {index + 1} / {questions.length}
          </span>
        </h1>
        <span className="text-sm tabular-nums text-muted">
          {shown ? '' : `${Math.ceil(left / 1000)} s`}
        </span>
      </header>

      <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-surface-2">
        <div
          className={`h-full rounded-full ${left < 4000 ? 'bg-danger' : 'bg-accent'}`}
          style={{ width: `${shown ? 0 : (left / limit) * 100}%` }}
        />
      </div>

      <section className={`${card} space-y-4 p-5`}>
        <p className="text-xs font-medium text-muted">
          Chapitre {current.chapter.number} · {current.chapter.title}
        </p>
        <Markdown className="text-lg! font-semibold leading-snug!">{current.prompt}</Markdown>
        {current.code && <CodeBlock code={current.code} />}

        {current.type === 'single' && (
          <ul className="grid gap-2">
            {current.choices.map((c, i) => {
              const isChosen = chosen === c.id;
              const isGood = shown?.feedback.expected.includes(c.label);
              const state = !shown
                ? 'border-border hover:bg-surface-2'
                : isGood
                  ? 'border-success bg-success-soft'
                  : isChosen
                    ? 'border-danger bg-danger-soft'
                    : 'border-border opacity-60';
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    disabled={Boolean(shown) || send.isPending}
                    onClick={() => choose(c.id)}
                    className={`flex min-h-12 w-full items-center gap-3 rounded-xl border px-4 py-2 text-left text-sm font-medium transition-colors disabled:cursor-default ${state}`}
                  >
                    <span className="hidden size-6 shrink-0 items-center justify-center rounded-md bg-surface-2 text-xs text-muted sm:flex">
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                      <Markdown>{c.label}</Markdown>
                    </span>
                    {shown && isGood && <Icon name="check" className="size-5 text-success" />}
                    {shown && isChosen && !isGood && (
                      <Icon name="x" className="size-5 text-danger" />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <div aria-live="polite">
          {send.isError && (
            <p className="text-sm text-danger">
              Réponse non envoyée.{' '}
              <button
                type="button"
                className="underline"
                onClick={() => send.variables && send.mutate(send.variables)}
              >
                Réessayer
              </button>
            </p>
          )}
          {shown && (
            <div className="space-y-1 border-t border-border pt-3">
              <p className={`font-semibold ${shown.correct ? 'text-success' : 'text-danger'}`}>
                {shown.correct ? 'Juste' : shown.timedOut ? 'Temps écoulé' : 'Raté'}
              </p>
              <Markdown className="text-sm! text-muted">{shown.feedback.explanation}</Markdown>
            </div>
          )}
        </div>
      </section>

      {shown && (
        <button type="button" className={`${btn.primary} w-full`} onClick={next} ref={nextButton}>
          {index + 1 < questions.length ? 'Suivante' : 'Voir le score'}
        </button>
      )}
    </div>
  );
}
