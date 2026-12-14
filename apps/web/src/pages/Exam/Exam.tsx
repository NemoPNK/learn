import { EXAM_MINUTES, EXAM_SIZE, type Exam as ExamData, type ExamResult } from '@learn/shared';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { Icon } from '../../components/Icon';
import { BackLink } from '../../components/PageState';
import { ProgressBar } from '../../components/ProgressBar';
import { btn, card } from '../../components/ui';
import { api } from '../../lib/queries';
import { ExamQuestion } from './ExamQuestion';
import { ExamResults } from './ExamResults';
import { formatClock, normalize, type ExamAnswer } from './examState';

type Running = { exam: ExamData; deadline: number | null };

/** Examen blanc : questions de tous les chapitres, minuté, corrigé à la fin. */
export function Exam() {
  const { course = '' } = useParams();
  const [timed, setTimed] = useState(true);
  const [running, setRunning] = useState<Running | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, ExamAnswer>>({});
  const [result, setResult] = useState<ExamResult | null>(null);
  const [confirming, setConfirming] = useState(false);

  const start = useMutation({
    mutationFn: () => api.exam(course),
    onSuccess: (exam) => {
      setRunning({ exam, deadline: timed ? Date.now() + exam.minutes * 60_000 : null });
      setIndex(0);
      setAnswers({});
      setResult(null);
      setConfirming(false);
    },
  });

  const submit = useMutation({
    mutationFn: (exam: ExamData) =>
      api.submitExam(course, {
        answers: exam.questions.map((q) => ({
          questionId: q.id,
          response: normalize(answers[q.id] ?? null),
        })),
      }),
    onSuccess: (r) => {
      setResult(r);
      setRunning(null);
      window.scrollTo({ top: 0 });
    },
  });

  if (result) {
    return <ExamResults course={course} result={result} onRestart={() => setResult(null)} />;
  }

  if (!running) {
    return (
      <div className="space-y-6">
        <BackLink to={`/cours/${course}`}>Cours</BackLink>
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-accent-strong">
            Examen blanc
          </p>
          <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight">
            Teste-toi sur tout le cours
          </h1>
        </header>
        <ul className={`${card} space-y-2 p-5 text-sm`}>
          <li>{EXAM_SIZE} questions tirées dans tous les chapitres, mélangées.</li>
          <li>{EXAM_MINUTES} minutes, une minute par question.</li>
          <li>Pas de correction avant la fin : comme le jour J.</li>
          <li>Tes erreurs reviennent ensuite en révision.</li>
        </ul>
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={!timed}
            onChange={(e) => setTimed(!e.target.checked)}
            className="size-4 accent-[var(--accent)]"
          />
          Sans limite de temps
        </label>
        <button
          type="button"
          className={`${btn.primary} w-full sm:w-auto`}
          disabled={start.isPending}
          onClick={() => start.mutate()}
        >
          {start.isPending ? 'Préparation…' : 'Commencer l’examen'}
        </button>
        {start.isError && (
          <p role="alert" className="text-sm text-danger">
            {start.error.message}
          </p>
        )}
      </div>
    );
  }

  const { exam, deadline } = running;
  const question = exam.questions[index];
  if (!question) return null;
  const total = exam.questions.length;
  const answered = exam.questions.filter((q) => normalize(answers[q.id] ?? null) !== null).length;
  const last = index + 1 === total;

  const missing = total - answered;
  // Premier appui : on signale les questions vides. Second appui : on rend la copie.
  function finish() {
    if (missing > 0 && !confirming) {
      setConfirming(true);
      return;
    }
    submit.mutate(exam);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium tabular-nums text-muted">
          Question {index + 1}/{total}
        </span>
        {deadline !== null && <Countdown deadline={deadline} onEnd={() => submit.mutate(exam)} />}
      </div>
      <ProgressBar value={answered} max={total} label="Questions répondues" />

      <ExamQuestion
        key={question.id}
        question={question}
        value={answers[question.id] ?? null}
        onChange={(v) => setAnswers((a) => ({ ...a, [question.id]: v }))}
      />

      <div className="flex gap-2">
        <button
          type="button"
          className={btn.secondary}
          disabled={index === 0}
          onClick={() => setIndex((i) => i - 1)}
          aria-label="Question précédente"
        >
          <Icon name="arrow-left" className="size-4" />
        </button>
        {last ? (
          <button
            type="button"
            className={`${btn.primary} flex-1`}
            disabled={submit.isPending}
            onClick={finish}
          >
            {submit.isPending ? 'Correction…' : 'Terminer et voir le résultat'}
          </button>
        ) : (
          <button
            type="button"
            className={`${btn.primary} flex-1`}
            onClick={() => setIndex((i) => i + 1)}
          >
            Question suivante
            <Icon name="arrow-right" className="size-4" />
          </button>
        )}
      </div>
      {!last && (
        <button type="button" className={`${btn.ghost} w-full`} onClick={finish}>
          Terminer maintenant
        </button>
      )}
      <p aria-live="polite" className="text-sm text-muted">
        {confirming &&
          missing > 0 &&
          `${missing} question${missing > 1 ? 's' : ''} sans réponse. Appuie encore sur « Terminer » pour rendre ta copie.`}
      </p>
      {submit.isError && (
        <p role="alert" className="text-sm text-danger">
          {submit.error.message} Tes réponses sont gardées : réessaie.
        </p>
      )}
    </div>
  );
}

/** Temps restant. Annoncé aux lecteurs d'écran à 5 minutes et à 1 minute seulement. */
function Countdown({ deadline, onEnd }: { deadline: number; onEnd: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  const ended = useRef(false);
  const left = (deadline - now) / 1000;

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (left <= 0 && !ended.current) {
      ended.current = true;
      onEnd();
    }
  }, [left, onEnd]);

  const warning = left <= 60 ? 'Plus qu’une minute.' : left <= 300 ? 'Plus que 5 minutes.' : '';
  return (
    <>
      <span
        role="timer"
        aria-label="Temps restant"
        className={`rounded-lg px-2.5 py-1 font-mono text-sm tabular-nums ${left <= 60 ? 'bg-danger-soft text-danger' : 'bg-surface-2 text-muted'}`}
      >
        {formatClock(left)}
      </span>
      <span className="sr-only" aria-live="polite">
        {warning}
      </span>
    </>
  );
}
