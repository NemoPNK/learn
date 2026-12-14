import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';
import { card } from './ui';

const speeds = [1, 1.25, 1.5] as const;

type Props = { audio: string; transcript: string; minutes: number; title: string };

/**
 * Lecteur d'un épisode de révision. Le lecteur natif du navigateur garde l'accessibilité
 * (clavier, lecteur d'écran) et la lecture écran verrouillé sur téléphone.
 */
export function PodcastPlayer({ audio, transcript, minutes, title }: Props) {
  const ref = useRef<HTMLAudioElement>(null);
  const [speed, setSpeed] = useState<number>(1);
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    if (ref.current) ref.current.playbackRate = speed;
  }, [speed]);

  function loadTranscript(open: boolean) {
    if (!open || text !== null) return;
    fetch(transcript)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .then(setText)
      .catch(() => setText('Transcription indisponible pour le moment.'));
  }

  return (
    <div className={`${card} space-y-4 p-5`}>
      <div className="space-y-1">
        <p className="flex items-center gap-2 font-semibold">
          <Icon name="headphones" className="size-4 text-accent-strong" /> Podcast de révision
        </p>
        <p className="text-sm text-muted">
          L’essentiel du chapitre à l’oreille, en {minutes} minutes environ. Idéal dans les
          transports.
        </p>
      </div>
      {/* Audio seul : la transcription complète ci-dessous tient lieu de sous-titres (RGAA 4.1). */}
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio
        ref={ref}
        src={audio}
        controls
        preload="none"
        className="w-full"
        aria-label={`Podcast : ${title}`}
        onLoadedMetadata={(e) => (e.currentTarget.playbackRate = speed)}
      />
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
      <details onToggle={(e) => loadTranscript(e.currentTarget.open)}>
        <summary className="min-h-11 cursor-pointer py-2 text-sm font-medium text-accent-strong">
          Lire la transcription
        </summary>
        <div className="space-y-3 pt-2 text-sm leading-relaxed text-muted">
          {text === null
            ? 'Chargement…'
            : text
                .split(/\n\s*\n/)
                .map((para, i) => <p key={i}>{para.replace(/^\.\.\. /gm, '')}</p>)}
        </div>
      </details>
    </div>
  );
}
