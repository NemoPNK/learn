import type { Exam } from '@learn/shared';
import { useId } from 'react';
import { CodeBlock } from '../../components/CodeBlock';
import { Markdown } from '../../components/Markdown';
import type { ExamAnswer } from './examState';

type Props = {
  question: Exam['questions'][number];
  value: ExamAnswer;
  onChange: (value: ExamAnswer) => void;
};

/** Une question d'examen : on répond, la correction viendra à la fin. */
export function ExamQuestion({ question, value, onChange }: Props) {
  const id = useId();
  return (
    <div className="space-y-5">
      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-accent-strong">
        Chapitre {question.chapter.number} · {question.chapter.title}
      </p>
      <div id={`${id}-prompt`}>
        <Markdown className="text-[1.0625rem] font-medium">{question.prompt}</Markdown>
      </div>
      {question.code && <CodeBlock code={question.code} lang="tsx" />}

      {question.type === 'predict' ? (
        <div className="space-y-2">
          <label htmlFor={`${id}-text`} className="text-sm font-medium">
            Ta réponse
          </label>
          <input
            id={`${id}-text`}
            value={typeof value === 'string' ? value : ''}
            onChange={(e) => onChange(e.target.value)}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className="block min-h-12 w-full rounded-xl border border-border bg-surface px-4 font-mono text-sm"
          />
        </div>
      ) : (
        <fieldset className="space-y-2.5" aria-describedby={`${id}-prompt`}>
          <legend className="sr-only">
            {question.type === 'multi' ? 'Plusieurs réponses possibles' : 'Une seule réponse'}
          </legend>
          {question.type === 'multi' && (
            <p className="text-sm text-muted">Plusieurs réponses possibles.</p>
          )}
          {question.choices.map((c) => {
            const selected = Array.isArray(value) ? value : [];
            const checked = question.type === 'single' ? value === c.id : selected.includes(c.id);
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
                }`}
              >
                <input
                  id={`${id}-${c.id}`}
                  type={question.type === 'single' ? 'radio' : 'checkbox'}
                  name={`${id}-choice`}
                  value={c.id}
                  checked={checked}
                  onChange={() =>
                    onChange(
                      question.type === 'single'
                        ? c.id
                        : checked
                          ? selected.filter((x) => x !== c.id)
                          : [...selected, c.id],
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
      )}
    </div>
  );
}
