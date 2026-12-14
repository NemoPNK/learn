import type { LessonDetail } from '@learn/shared';
import { CodeBlock } from '../../components/CodeBlock';
import { Markdown } from '../../components/Markdown';

type Step = Exclude<LessonDetail['steps'][number], { type: 'question' }>;

/** Affiche une étape non interactive de leçon. */
export function StepView({ step }: { step: Step }) {
  switch (step.type) {
    case 'text':
      return (
        <div className="space-y-4">
          {step.title && <h2 className="text-xl font-semibold tracking-tight">{step.title}</h2>}
          <Markdown>{step.md}</Markdown>
        </div>
      );
    case 'tip':
      return (
        <aside className="rounded-2xl border border-warning/30 bg-warning-soft p-5">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-warning">
            À retenir
          </p>
          <Markdown>{step.md}</Markdown>
        </aside>
      );
    case 'code':
      return (
        <div className="space-y-4">
          {step.title && <h2 className="text-xl font-semibold tracking-tight">{step.title}</h2>}
          <CodeBlock code={step.code} lang={step.lang} caption={step.caption} />
        </div>
      );
    case 'docs':
      return (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight">Pour aller plus loin</h2>
          <p className="text-muted">La documentation officielle, à garder sous la main :</p>
          <ul className="space-y-2">
            {step.links.map((l) => (
              <li key={l.url}>
                <a
                  href={l.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3 font-medium hover:border-accent/50"
                >
                  {l.label}
                  <span className="text-xs text-muted">
                    {new URL(l.url).hostname}
                    <span className="sr-only"> (nouvel onglet)</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      );
  }
}
