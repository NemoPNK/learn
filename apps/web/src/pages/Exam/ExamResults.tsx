import type { ExamResult } from '@learn/shared';
import { Link } from 'react-router';
import { Icon } from '../../components/Icon';
import { Markdown } from '../../components/Markdown';
import { ProgressBar } from '../../components/ProgressBar';
import { btn, card } from '../../components/ui';

type Props = { course: string; result: ExamResult; onRestart: () => void };

export function ExamResults({ course, result, onRestart }: Props) {
  const pct = Math.round((result.correct / result.total) * 100);
  const missed = result.items.filter((i) => !i.correct);

  return (
    <div className="space-y-8">
      <header className={`${card} space-y-3 p-5 text-center`}>
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-accent-strong">
          Résultat de l’examen blanc
        </p>
        <p className="text-4xl font-semibold tabular-nums">
          {result.correct}/{result.total}
        </p>
        <p className="text-muted">
          {pct >= 80
            ? 'Solide. Les quelques questions ratées reviendront dès demain en révision.'
            : pct >= 50
              ? 'C’est en bonne voie. Relis les fiches des chapitres en orange, puis refais un examen.'
              : 'Pas encore. Commence par les fiches des chapitres ci-dessous : tes erreurs reviennent en révision dès demain.'}
        </p>
      </header>

      <section className="space-y-3" aria-labelledby="par-chapitre">
        <h2 id="par-chapitre" className="text-lg font-semibold">
          Par chapitre
        </h2>
        <ul className="space-y-3">
          {result.byChapter.map((c) => (
            <li key={c.number} className={`${card} space-y-2 p-4`}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-medium">
                  {c.number}. {c.title}
                </span>
                <span className="shrink-0 text-sm tabular-nums text-muted">
                  {c.correct}/{c.total}
                </span>
              </div>
              <ProgressBar
                value={c.correct}
                max={c.total}
                label={`Bonnes réponses, chapitre ${c.number}`}
                size="sm"
                tone={c.correct === c.total ? 'success' : 'accent'}
              />
              {c.correct < c.total && (
                <Link
                  to={`/cours/${course}/${c.slug}/fiche`}
                  className="inline-block text-sm text-accent-strong underline underline-offset-4"
                >
                  Relire la fiche
                </Link>
              )}
            </li>
          ))}
        </ul>
      </section>

      {missed.length > 0 && (
        <section className="space-y-3" aria-labelledby="a-revoir">
          <h2 id="a-revoir" className="text-lg font-semibold">
            À revoir ({missed.length})
          </h2>
          <ul className="space-y-3">
            {missed.map((i) => (
              <li key={i.questionId} className={`${card} space-y-3 p-4`}>
                <p className="text-xs text-muted">
                  Chapitre {i.chapter.number} · {i.answered ? 'réponse fausse' : 'sans réponse'}
                </p>
                <Markdown className="font-medium">{i.prompt}</Markdown>
                <div className="flex gap-2 text-sm">
                  <Icon name="check" className="mt-0.5 size-4 shrink-0 text-success" />
                  <div>
                    {i.expected.map((e) => (
                      <Markdown key={e}>{e}</Markdown>
                    ))}
                  </div>
                </div>
                <Markdown className="text-sm text-muted">{i.explanation}</Markdown>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <button type="button" className={btn.primary} onClick={onRestart}>
          Nouvel examen
        </button>
        <Link to={`/cours/${course}`} className={btn.secondary}>
          Retour au cours
        </Link>
      </div>
    </div>
  );
}
