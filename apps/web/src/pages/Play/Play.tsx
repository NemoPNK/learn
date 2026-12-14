import type { CourseCards } from '@learn/shared';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Markdown } from '../../components/Markdown';
import { ErrorState, Loading } from '../../components/PageState';
import { btn, card } from '../../components/ui';
import { allCards, buildDeck, marksStore, type DeckCard } from '../../lib/cards';
import { api } from '../../lib/queries';
import { PodcastRun } from './PodcastRun';
import { courseEpisodes, podcastQueue, type Episode, type PodcastSource } from './podcastQueue';
import { THINK_CHOICES, type PlaySettings, readingMs, settingsStore, toSpeech } from './playState';

const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;
const DECK_SIZE = 25;
type Source = 'faibles' | 'tout' | string;

export function Play() {
  const courses = useQuery({ queryKey: ['courses'], queryFn: api.courses });
  const slug = courses.data?.[0]?.slug;
  const cards = useQuery({
    queryKey: ['cards', slug],
    queryFn: () => api.cards(slug ?? ''),
    enabled: Boolean(slug),
  });
  const [settings, setSettings] = useState(settingsStore.read);
  const [deck, setDeck] = useState<DeckCard[] | null>(null);
  const [round, setRound] = useState(0);
  const [queue, setQueue] = useState<Episode[] | null>(null);

  if (courses.isError) return <ErrorState error={courses.error} />;
  if (cards.isError) return <ErrorState error={cards.error} />;
  if (!cards.data) return <Loading />;

  const update = (patch: Partial<PlaySettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    settingsStore.write(next);
  };

  const start = (source: Source) => {
    const every = allCards(cards.data);
    const pool =
      source === 'faibles' || source === 'tout'
        ? every
        : every.filter((c) => c.chapter.slug === source);
    setDeck(buildDeck(pool, marksStore.read(), { size: DECK_SIZE }));
    setRound((r) => r + 1);
  };

  const episodes = courseEpisodes(slug ?? '', cards.data, marksStore.read());
  const listen = (source: PodcastSource) => setQueue(podcastQueue(episodes, source));

  if (queue && queue.length > 0) {
    return <PodcastRun queue={queue} onQuit={() => setQueue(null)} />;
  }
  if (deck && deck.length > 0) {
    return (
      <Player
        key={round}
        cards={deck}
        settings={settings}
        onAgain={() => setRound((r) => r + 1)}
        onQuit={() => setDeck(null)}
      />
    );
  }
  return (
    <Setup
      data={cards.data}
      episodes={episodes}
      settings={settings}
      onChange={update}
      onStart={start}
      onListen={listen}
    />
  );
}

type SetupProps = {
  data: CourseCards;
  settings: PlaySettings;
  onChange: (p: Partial<PlaySettings>) => void;
  onStart: (s: Source) => void;
  episodes: Episode[];
  onListen: (s: PodcastSource) => void;
};

function Setup({ data, episodes, settings, onChange, onStart, onListen }: SetupProps) {
  const [mode, setMode] = useState<'cartes' | 'podcasts'>('cartes');
  const [source, setSource] = useState<Source>('faibles');
  const marks = marksStore.read();
  const weak = allCards(data).filter((c) => marks[c.id]?.known === false).length;

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Mode jeu</h1>
        <p className="text-muted">
          Révise à l’oreille pendant que tu joues. Learn lit une notion, te laisse quelques secondes
          pour y répondre dans ta tête, puis lit la réponse et le piège. Les cartes s’enchaînent
          toutes seules. Ou écoute les podcasts du cours à la suite.
        </p>
      </header>

      {episodes.length > 0 && (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Écouter</legend>
          <div className="flex flex-wrap gap-2">
            <Choice name="mode" checked={mode === 'cartes'} onChange={() => setMode('cartes')}>
              Les cartes
            </Choice>
            <Choice name="mode" checked={mode === 'podcasts'} onChange={() => setMode('podcasts')}>
              Les podcasts
            </Choice>
          </div>
        </fieldset>
      )}

      {mode === 'podcasts' ? (
        <PodcastSetup episodes={episodes} onListen={onListen} />
      ) : (
        <>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Quoi écouter ?</legend>
            <div className="flex flex-wrap gap-2">
              <Choice
                name="source"
                checked={source === 'faibles'}
                onChange={() => setSource('faibles')}
              >
                Mes points faibles{weak > 0 ? ` (${weak})` : ''}
              </Choice>
              <Choice name="source" checked={source === 'tout'} onChange={() => setSource('tout')}>
                Tout le cours
              </Choice>
              {data.chapters.map((c) => (
                <Choice
                  key={c.slug}
                  name="source"
                  checked={source === c.slug}
                  onChange={() => setSource(c.slug)}
                  label={`Chapitre ${c.number} : ${c.title}`}
                >
                  {c.number}
                </Choice>
              ))}
            </div>
            <p className="text-sm text-muted">
              {source === 'faibles'
                ? 'Tes cartes « à revoir » d’abord, puis celles que tu n’as jamais vues.'
                : source === 'tout'
                  ? `${DECK_SIZE} cartes de tout le cours, les moins sues d’abord.`
                  : data.chapters.find((c) => c.slug === source)?.title}
            </p>
          </fieldset>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Temps pour réfléchir</legend>
            <div className="flex flex-wrap gap-2">
              {THINK_CHOICES.map((t) => (
                <Choice
                  key={t}
                  name="think"
                  checked={settings.think === t}
                  onChange={() => onChange({ think: t })}
                >
                  {t} s
                </Choice>
              ))}
            </div>
          </fieldset>

          {canSpeak ? (
            <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
              <input
                type="checkbox"
                className="size-5 accent-[var(--color-accent)]"
                checked={settings.voice}
                onChange={(e) => onChange({ voice: e.target.checked })}
              />
              Lire à voix haute
            </label>
          ) : (
            <p className="text-sm text-muted">
              Ton navigateur ne sait pas lire à voix haute : les cartes défileront à l’écran.
            </p>
          )}

          <button
            type="button"
            className={`${btn.primary} w-full sm:w-auto`}
            onClick={() => onStart(source)}
          >
            Lancer
          </button>
          <p className="hidden text-sm text-muted sm:block">
            Au clavier : <kbd>Espace</kbd> pause, <kbd>→</kbd> je sais, <kbd>←</kbd> à revoir.
          </p>
        </>
      )}
    </div>
  );
}

function PodcastSetup(props: { episodes: Episode[]; onListen: (s: PodcastSource) => void }) {
  const [source, setSource] = useState<PodcastSource>('faibles');
  const weak = props.episodes.filter((e) => e.misses > 0).length;
  const minutes = props.episodes.reduce((n, e) => n + e.minutes, 0);
  return (
    <>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Quels épisodes ?</legend>
        <div className="flex flex-wrap gap-2">
          <Choice
            name="episodes"
            checked={source === 'faibles'}
            onChange={() => setSource('faibles')}
          >
            Mes points faibles d’abord
          </Choice>
          <Choice name="episodes" checked={source === 'tout'} onChange={() => setSource('tout')}>
            Tout dans l’ordre
          </Choice>
          {props.episodes.map((e) => (
            <Choice
              key={e.chapter.slug}
              name="episodes"
              checked={source === e.chapter.slug}
              onChange={() => setSource(e.chapter.slug)}
              label={`Chapitre ${e.chapter.number} : ${e.chapter.title}`}
            >
              {e.chapter.number}
            </Choice>
          ))}
        </div>
        <p className="text-sm text-muted">
          {source === 'faibles'
            ? weak > 0
              ? `Les ${weak} chapitres où tu as le plus de cartes « à revoir » passent en premier, puis les autres.`
              : 'Pas encore de carte « à revoir » : les épisodes passent dans l’ordre du cours.'
            : source === 'tout'
              ? `Les ${props.episodes.length} épisodes à la suite, environ ${Math.round(minutes / 6) / 10} h.`
              : props.episodes.find((e) => e.chapter.slug === source)?.chapter.title}
        </p>
      </fieldset>
      <button
        type="button"
        className={`${btn.primary} w-full sm:w-auto`}
        onClick={() => props.onListen(source)}
      >
        Lancer l’écoute
      </button>
    </>
  );
}

function Choice(props: {
  name: string;
  checked: boolean;
  onChange: () => void;
  label?: string;
  children: React.ReactNode;
}) {
  return (
    <label
      title={props.label}
      className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl border border-border px-3 text-sm font-medium has-[:checked]:border-accent has-[:checked]:bg-accent-soft has-[:checked]:text-accent-strong has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent"
    >
      <input
        type="radio"
        name={props.name}
        className="sr-only"
        checked={props.checked}
        onChange={props.onChange}
        aria-label={props.label}
      />
      {props.children}
    </label>
  );
}

/** Lit un texte (ou attend le temps de le lire). Se résout aussi quand on annule. */
function say(text: string, voice: boolean, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) return resolve();
    if (!voice || !canSpeak) {
      const id = window.setTimeout(resolve, readingMs(text));
      signal.addEventListener('abort', () => {
        window.clearTimeout(id);
        resolve();
      });
      return;
    }
    const u = new SpeechSynthesisUtterance(toSpeech(text));
    u.lang = 'fr-FR';
    u.rate = 1.05;
    // Filet de sécurité : certains navigateurs ne signalent jamais la fin de la lecture.
    const guard = window.setTimeout(resolve, readingMs(text) * 2 + 4000);
    const done = () => {
      window.clearTimeout(guard);
      resolve();
    };
    u.onend = done;
    u.onerror = done;
    signal.addEventListener('abort', () => {
      window.speechSynthesis.cancel();
      done();
    });
    window.speechSynthesis.speak(u);
  });
}

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const id = window.setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      window.clearTimeout(id);
      resolve();
    });
  });
}

type PlayerProps = {
  cards: DeckCard[];
  settings: PlaySettings;
  onAgain: () => void;
  onQuit: () => void;
};

function Player({ cards, settings, onAgain, onQuit }: PlayerProps) {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<'front' | 'think' | 'back'>('front');
  const [paused, setPaused] = useState(false);
  const [known, setKnown] = useState(0);
  const current = cards[index];

  const next = () => {
    setPhase('front');
    setIndex((i) => i + 1);
  };
  const mark = (isKnown: boolean) => {
    if (!current) return;
    marksStore.mark(current.id, isKnown);
    if (isKnown) setKnown((k) => k + 1);
    next();
  };

  // Déroulé d'une carte : recto lu, temps pour réfléchir, verso et piège lus, carte suivante.
  useEffect(() => {
    if (!current || paused) return;
    const ctrl = new AbortController();
    const { signal } = ctrl;
    void (async () => {
      await say(current.front, settings.voice, signal);
      if (signal.aborted) return;
      setPhase('think');
      await wait(settings.think * 1000, signal);
      if (signal.aborted) return;
      setPhase('back');
      const back = current.trap ? `${current.back} Piège : ${current.trap}` : current.back;
      await say(back, settings.voice, signal);
      await wait(1200, signal);
      if (signal.aborted) return;
      setPhase('front');
      setIndex((i) => i + 1);
    })();
    return () => ctrl.abort();
  }, [current, paused, settings.voice, settings.think]);

  const actions = useRef({ mark, togglePause: () => setPaused((p) => !p) });
  useLayoutEffect(() => {
    actions.current = { mark, togglePause: () => setPaused((p) => !p) };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement;
      if (target.closest('input, textarea, select')) return;
      if (e.key === 'ArrowRight') actions.current.mark(true);
      else if (e.key === 'ArrowLeft') actions.current.mark(false);
      else if (e.key === ' ' && !target.closest('button, a')) {
        e.preventDefault();
        actions.current.togglePause();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Écran allumé pendant l'écoute, si le navigateur le permet.
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    navigator.wakeLock
      ?.request('screen')
      .then((l) => (lock = l))
      .catch(() => undefined);
    return () => void lock?.release();
  }, []);

  if (!current) {
    return (
      <div className="space-y-6 py-6 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Écoute terminée</h1>
        <p className="text-muted">
          {cards.length} cartes écoutées
          {known > 0 ? `, ${known} marquées « je sais »` : ''}.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button type="button" className={btn.primary} onClick={onAgain}>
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
    <div className="flex min-h-[calc(100dvh-14rem)] flex-col gap-4 md:min-h-[calc(100dvh-8rem)]">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-base font-semibold tracking-tight">
          Mode jeu{' '}
          <span className="font-normal text-muted">
            · {index + 1} / {cards.length}
          </span>
        </h1>
        <button type="button" className={btn.ghost} onClick={onQuit}>
          Quitter
        </button>
      </header>

      <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-surface-2">
        <div
          className="h-full rounded-full bg-accent"
          style={{ width: `${(index / cards.length) * 100}%` }}
        />
      </div>

      <section className={`${card} flex flex-1 flex-col justify-center gap-4 p-6`}>
        <p className="text-xs font-medium text-muted">
          Chapitre {current.chapter.number} · {current.chapter.title}
        </p>
        <p className="text-[clamp(1.4rem,1.1rem+2vw,2.4rem)] font-semibold leading-tight">
          {current.front}
        </p>
        {phase === 'think' && (
          <p className="text-muted" role="status">
            Réponds dans ta tête…
          </p>
        )}
        {phase === 'back' && (
          <div className="space-y-3 border-t border-border pt-4">
            <Markdown className="sheet text-[clamp(1.05rem,0.95rem+0.8vw,1.35rem)]!">
              {current.back}
            </Markdown>
            {current.trap && (
              <div className="flex gap-2 rounded-xl bg-danger-soft p-3 text-sm">
                <span className="font-semibold text-danger">Piège</span>
                <Markdown>{current.trap}</Markdown>
              </div>
            )}
          </div>
        )}
      </section>

      <p className="text-center text-sm text-muted">
        {paused ? 'En pause' : settings.voice && canSpeak ? 'Lecture à voix haute' : 'Lecture'}
      </p>

      <div className="sticky bottom-20 grid grid-cols-[1fr_auto_1fr] gap-2 md:bottom-4">
        <button
          type="button"
          className={`${btn.secondary} min-h-14 text-base`}
          onClick={() => mark(false)}
        >
          ← À revoir
        </button>
        <button
          type="button"
          className={`${btn.ghost} min-h-14 border border-border px-4`}
          onClick={() => setPaused((p) => !p)}
        >
          {paused ? 'Reprendre' : 'Pause'}
        </button>
        <button
          type="button"
          className={`${btn.primary} min-h-14 text-base`}
          onClick={() => mark(true)}
        >
          Je sais →
        </button>
      </div>
    </div>
  );
}
