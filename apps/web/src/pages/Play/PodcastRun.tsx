import { useEffect, useRef, useState } from 'react';
import { btn, card } from '../../components/ui';
import type { Episode } from './podcastQueue';

const speeds = [1, 1.25, 1.5] as const;

type Props = { queue: Episode[]; onQuit: () => void };

/**
 * Enchaîne les podcasts de la file. Le lecteur natif garde la lecture écran verrouillé
 * et les commandes du téléphone (suivant / précédent via Media Session).
 */
export function PodcastRun({ queue, onQuit }: Props) {
  const ref = useRef<HTMLAudioElement>(null);
  const [index, setIndex] = useState(0);
  const [speed, setSpeed] = useState<number>(1);
  const current = queue[index];

  useEffect(() => {
    if (ref.current) ref.current.playbackRate = speed;
  }, [speed]);

  // Lecture lancée par le clic sur « Lancer » ; les épisodes suivants s'enchaînent seuls.
  useEffect(() => {
    if (!current) return;
    void ref.current?.play().catch(() => undefined);
    const session = navigator.mediaSession;
    if (!session || typeof MediaMetadata === 'undefined') return;
    session.metadata = new MediaMetadata({
      title: `Chapitre ${current.chapter.number} : ${current.chapter.title}`,
      artist: 'Learn · podcast de révision',
    });
    session.setActionHandler('nexttrack', () => setIndex((i) => i + 1));
    session.setActionHandler('previoustrack', () => setIndex((i) => Math.max(0, i - 1)));
    return () => {
      session.setActionHandler('nexttrack', null);
      session.setActionHandler('previoustrack', null);
    };
  }, [current]);

  if (!current) {
    return (
      <div className="space-y-6 py-6 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Écoute terminée</h1>
        <p className="text-muted">
          {queue.length} {queue.length > 1 ? 'épisodes écoutés' : 'épisode écouté'}.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button type="button" className={btn.primary} onClick={() => setIndex(0)}>
            Réécouter
          </button>
          <button type="button" className={btn.secondary} onClick={onQuit}>
            Autre sélection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-base font-semibold tracking-tight">
          Podcasts{' '}
          <span className="font-normal text-muted">
            · {index + 1} / {queue.length}
          </span>
        </h1>
        <button type="button" className={btn.ghost} onClick={onQuit}>
          Quitter
        </button>
      </header>

      <section className={`${card} space-y-4 p-5`}>
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted">
            Chapitre {current.chapter.number}
            {current.misses > 0 ? ` · ${current.misses} cartes à revoir` : ''}
          </p>
          <p className="text-xl font-semibold leading-tight">{current.chapter.title}</p>
        </div>
        {/* La transcription de chaque épisode est sur la page du chapitre (RGAA 4.1). */}
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <audio
          key={current.audio}
          ref={ref}
          src={current.audio}
          controls
          preload="auto"
          className="w-full"
          aria-label={`Podcast : ${current.chapter.title}`}
          onLoadedMetadata={(e) => (e.currentTarget.playbackRate = speed)}
          onEnded={() => setIndex((i) => i + 1)}
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div role="group" aria-label="Vitesse de lecture" className="flex gap-2">
            {speeds.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={speed === s}
                onClick={() => setSpeed(s)}
                className={`min-h-11 min-w-14 rounded-xl border px-3 text-sm font-semibold tabular-nums transition-colors ${
                  speed === s
                    ? 'border-accent bg-accent-soft text-accent-strong'
                    : 'border-border text-muted hover:bg-surface-2'
                }`}
              >
                ×{String(s).replace('.', ',')}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              className={btn.secondary}
              disabled={index === 0}
              onClick={() => setIndex((i) => i - 1)}
            >
              Précédent
            </button>
            <button type="button" className={btn.secondary} onClick={() => setIndex((i) => i + 1)}>
              Suivant
            </button>
          </div>
        </div>
      </section>

      {queue.length > 1 && (
        <ol className="space-y-1" aria-label="File d’écoute">
          {queue.map((e, i) => (
            <li key={e.chapter.slug}>
              <button
                type="button"
                aria-current={i === index ? 'true' : undefined}
                onClick={() => setIndex(i)}
                className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm ${
                  i === index
                    ? 'bg-accent-soft font-semibold text-accent-strong'
                    : 'hover:bg-surface-2'
                }`}
              >
                <span className="w-6 tabular-nums text-muted">{e.chapter.number}</span>
                <span className="flex-1">{e.chapter.title}</span>
                <span className="text-muted">{e.minutes} min</span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
