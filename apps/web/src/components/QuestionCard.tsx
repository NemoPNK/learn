import { useMutation } from '@tanstack/react-query';
import type { AnswerResult, Confidence } from '@learn/shared';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { api } from '../lib/queries';
import { CodeBlock } from './CodeBlock';
import { Icon } from './Icon';
import { Markdown } from './Markdown';
import { btn } from './ui';

type Choice = { id: string; label: string };
export type PublicQuestion =
  | {
      id: string;
      type: 'single' | 'multi';
      prompt: string;
      code?: string | undefined;
      choices: Choice[];
    }
  | { id: string; type: 'predict'; prompt: string; code: string };

type Props = {
  question: PublicQuestion;
  context: 'LESSON' | 'QUIZ' | 'REVIEW';
  /** Appelé après correction, avec le résultat. */
  onAnswered?: (result: AnswerResult) => void;
  /** Bouton affiché sous la correction. */
  continueLabel?: string;
  onContinue?: () => void;
  eyebrow?: string;
};

const confidences: { value: Confidence; label: string }[] = [
  { value: 'SURE', label: 'Sûr' },
  { value: 'HESITANT', label: 'J’hésite' },
  { value: 'GUESS', label: 'Au hasard' },
];

export function QuestionCard({
  question,
  context,
  onAnswered,
  continueLabel,
  onContinue,
  eyebrow,
}: Props) {
  const id = useId();
  const [single, setSingle] = useState<string | null>(null);
  const [multi, setMulti] = useState<string[]>([]);
  const [text, setText] = useState('');
  const [confidence, setConfidence] = useState<Confidence>('SURE');

  const mutation = useMutation({
    mutationFn: () =>
      api.answer(question.id, {
        response:
          question.type === 'single' ? (single ?? '') : question.type === 'multi' ? multi : text,
        confidence,
        context,
      }),
    onSuccess: (r) => onAnswered?.(r),
  });

  const result = mutation.data;
  const continueRef = useRef<HTMLButtonElement>(null);

  // Après correction, le focus va sur « Continuer » (clavier et lecteur d'écran).
  useEffect(() => {
    if (result) continueRef.current?.focus({ preventScroll: true });
  }, [result]);
  const ready =
    question.type === 'single'
      ? single !== null
      : question.type === 'multi'
        ? multi.length > 0
        : text.trim() !== '';

  function submit(e: FormEvent) {
    e.preventDefault();
    if (ready && !result) mutation.mutate();
  }

  return (
    <form onSubmit={submit} className="space-y-5" aria-describedby={`${id}-prompt`}>
      {eyebrow && (
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-accent-strong">
          {eyebrow}
        </p>
      )}
      <div id={`${id}-prompt`}>
        <Markdown className="text-[1.0625rem] font-medium">{question.prompt}</Markdown>
      </div>
      {question.code && <CodeBlock code={question.code} lang="tsx" />}

      {question.type !== 'predict' ? (
        <fieldset disabled={Boolean(result)} className="space-y-2.5">
          <legend className="sr-only">
            {question.type === 'multi' ? 'Plusieurs réponses possibles' : 'Une seule réponse'}
          </legend>
          {question.type === 'multi' && (
            <p className="text-sm text-muted">Plusieurs réponses possibles.</p>
          )}
          {question.choices.map((c) => {
            const checked = question.type === 'single' ? single === c.id : multi.includes(c.id);
            return (
              // Le texte du libellé vient du composant Markdown, que la règle ne sait pas lire.
              // eslint-disable-next-line jsx-a11y/label-has-associated-control
              <label
                key={c.id}
                htmlFor={`${id}-${c.id}`}
                className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 transition-colors ${
                  checked
                    ? 'border-accent bg-accent-soft'
                    : 'border-border bg-surface hover:bg-surface-2'
                } ${result ? 'cursor-default' : ''}`}
              >
                <input
                  id={`${id}-${c.id}`}
                  type={question.type === 'single' ? 'radio' : 'checkbox'}
                  name={`${id}-choice`}
                  value={c.id}
                  checked={checked}
                  onChange={() =>
                    question.type === 'single'
                      ? setSingle(c.id)
                      : setMulti((m) =>
                          m.includes(c.id) ? m.filter((x) => x !== c.id) : [...m, c.id],
                        )
                  }
                  className="mt-1 size-4 accent-[var(--accent)]"
                />
                <span className="flex-1">
                  <Markdown>{c.label}</Markdown>
                </span>
              </label>
            );
          })}
        </fieldset>
      ) : (
        <div className="space-y-2">
          <label htmlFor={`${id}-text`} className="text-sm font-medium">
            Ta réponse
          </label>
          <input
            id={`${id}-text`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={Boolean(result)}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className="block min-h-12 w-full rounded-xl border border-border bg-surface px-4 font-mono text-sm"
          />
        </div>
      )}

      {!result && (
        <>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-muted">Ta confiance</legend>
            <div className="grid grid-cols-3 gap-2">
              {confidences.map((c) => (
                <label
                  key={c.value}
                  className={`flex min-h-11 cursor-pointer items-center justify-center rounded-lg border text-sm font-medium ${
                    confidence === c.value
                      ? 'border-accent bg-accent-soft text-accent-strong'
                      : 'border-border text-muted'
                  }`}
                >
                  <input
                    type="radio"
                    name={`${id}-confidence`}
                    value={c.value}
                    checked={confidence === c.value}
                    onChange={() => setConfidence(c.value)}
                    className="sr-only"
                  />
                  {c.label}
                </label>
              ))}
            </div>
          </fieldset>
          <button
            type="submit"
            className={`${btn.primary} w-full`}
            disabled={!ready || mutation.isPending}
          >
            {mutation.isPending ? 'Correction…' : 'Valider'}
          </button>
          {mutation.isError && (
            <p role="alert" className="text-sm text-danger">
              {mutation.error.message}
            </p>
          )}
        </>
      )}

      <div aria-live="polite">
        {result && (
          <div
            className={`space-y-3 rounded-xl border p-4 ${result.correct ? 'border-success/40 bg-success-soft' : 'border-danger/40 bg-danger-soft'}`}
          >
            <p
              className={`flex items-center gap-2 font-semibold ${result.correct ? 'text-success' : 'text-danger'}`}
            >
              <Icon name={result.correct ? 'check' : 'x'} />
              {result.correct ? 'Bonne réponse' : 'Pas tout à fait'}
            </p>
            {!result.correct && (
              <div className="text-sm">
                <span className="font-medium">Réponse attendue : </span>
                {result.expected.map((e) => (
                  <Markdown key={e}>{e}</Markdown>
                ))}
              </div>
            )}
            <Markdown className="text-sm">{result.explanation}</Markdown>
            {result.nextReviewInDays && (
              <p className="text-xs text-muted">
                Prochain rappel dans {result.nextReviewInDays} jour
                {result.nextReviewInDays > 1 ? 's' : ''}.
              </p>
            )}
          </div>
        )}
      </div>

      {result && onContinue && (
        <button
          ref={continueRef}
          type="button"
          onClick={onContinue}
          className={`${btn.primary} w-full`}
        >
          {continueLabel ?? 'Continuer'}
          <Icon name="arrow-right" className="size-4" />
        </button>
      )}
    </form>
  );
}
