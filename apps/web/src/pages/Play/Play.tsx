import type { FlashCard } from '@learn/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import { CodeBlock } from '../../components/CodeBlock';
import { Markdown } from '../../components/Markdown';
import { ErrorState, Loading } from '../../components/PageState';
import { btn, card } from '../../components/ui';
import { api } from '../../lib/queries';
import {
  ANSWER_CHOICES,
  QUESTION_CHOICES,
  type PlaySettings,
  runReducer,
  settingsStore,
  shortcutFor,
  startRun,
  toSpeech,
} from './playState';

const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

export function Play() {
  const deck = useQuery({
    queryKey: ['flash'],
    queryFn: api.flash,
    staleTime: Infinity,
    gcTime: 0,
  });
  const [settings, setSettings] = useState(settingsStore.read);
  const [playing, setPlaying] = useState(false);

  const update = (patch: Partial<PlaySettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    settingsStore.write(next);
  };

  if (deck.isPending) return <Loading />;
  if (deck.isError) return <ErrorState error={deck.error} />;

  if (playing) {
    return (
      <Run
        key={deck.dataUpdatedAt}
        cards={deck.data.cards}
        settings={settings}
        onQuit={() => setPlaying(false)}
        onAgain={() => void deck.refetch()}
      />
    );
  }

  const due = deck.data.cards.filter((c) => c.due).length;
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Mode jeu</h1>
        <p className="text-muted">
          Pour réviser pendant que tu farmes. Les cartes défilent toutes seules : la question, puis
          la réponse, puis la suivante. Si tu as une main libre, touche « Je savais » ou « Pas su »
          : ça règle tes rappels. Sans réponse, rien n’est noté.
        </p>
      </header>

      <div className={`${card} space-y-5 p-5`}>
        <TimeChoice
          legend="Temps pour la question"
          values={QUESTION_CHOICES}
          value={settings.question}
          onChange={(question) => update({ question })}
        />
        <TimeChoice
          legend="Temps pour la réponse"
          values={ANSWER_CHOICES}
          value={settings.answer}
          onChange={(answer) => update({ answer })}
        />
        {canSpeak && (
          <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
            <input
              type="checkbox"
              className="size-5 accent-[var(--color-accent)]"
              checked={settings.voice}
              onChange={(e) => update({ voice: e.target.checked })}
            />
            Lire à voix haute (pratique si tu ne regardes pas l’écran)
          </label>
        )}
      </div>

      <p className="text-sm text-muted">
        {deck.data.cards.length} cartes
        {due > 0 ? `, dont ${due} à revoir aujourd’hui en premier` : ''}.
      </p>

      <button
        type="button"
        className={`${btn.primary} w-full sm:w-auto`}
        disabled={deck.data.cards.length === 0}
        onClick={() => setPlaying(true)}
      >
        Lancer
      </button>

      <p className="hidden text-sm text-muted sm:block">
        Raccourcis : <kbd>→</kbd> ou <kbd>K</kbd> je savais, <kbd>←</kbd> ou <kbd>J</kbd> pas su,{' '}
        <kbd>Espace</kbd> pause.
      </p>
    </div>
  );
}

function TimeChoice<T extends number>(props: {
  legend: string;
  values: readonly T[];
  value: number;
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">{props.legend}</legend>
      <div className="flex flex-wrap gap-2">
        {props.values.map((v) => (
          <label
            key={v}
            className="flex min-h-11 min-w-16 cursor-pointer items-center justify-center rounded-xl border border-border px-3 text-sm font-medium has-[:checked]:border-accent has-[:checked]:bg-accent-soft has-[:checked]:text-accent-strong has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent"
          >
            <input
              type="radio"
              name={props.legend}
              className="sr-only"
              checked={props.value === v}
              onChange={() => props.onChange(v)}
            />
            {v} s
          </label>
        ))}
      </div>
    </fieldset>
  );
}

type RunProps = {
  cards: FlashCard[];
  settings: PlaySettings;
  onQuit: () => void;
  onAgain: () => void;
};

function Run({ cards, settings, onQuit, onAgain }: RunProps) {
  const [s, dispatch] = useReducer(runReducer, cards.length, startRun);
  const feedback = useMutation({
    mutationFn: (v: { id: string; known: boolean }) => api.flashFeedback(v.id, v.known),
  });
  const current = cards[s.index];
  const questionMs = settings.question * 1000;
  const answerMs = settings.answer * 1000;
  const duration = s.phase === 'question' ? questionMs : answerMs;

  // Horloge réelle : un onglet en arrière-plan ralentit les intervalles, pas le temps écoulé.
  useEffect(() => {
    if (s.paused || s.done) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      dispatch({ type: 'tick', ms: Math.min(now - last, 1000), questionMs, answerMs });
      last = now;
    }, 200);
    return () => window.clearInterval(id);
  }, [s.paused, s.done, questionMs, answerMs]);

  const mark = (known: boolean) => {
    if (!current) return;
    feedback.mutate({ id: current.id, known });
    dispatch({ type: 'mark', known });
  };
  const markRef = useRef(mark);
  useLayoutEffect(() => {
    markRef.current = mark;
  });

  // Raccourcis clavier, sauf quand un champ ou un bouton a le focus pour Espace.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement;
      if (target.closest('input, select, textarea, [contenteditable]')) return;
      const action = shortcutFor(e.key);
      if (!action) return;
      if (action === 'pause' && target.closest('button, a')) return;
      e.preventDefault();
      if (action === 'pause') dispatch({ type: 'pause' });
      else markRef.current(action === 'known');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Garde l'écran allumé pendant la partie, si le navigateur le permet.
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    navigator.wakeLock
      ?.request('screen')
      .then((l) => (lock = l))
      .catch(() => undefined);
    return () => void lock?.release();
  }, []);

  // Voix : la question, puis la réponse.
  useEffect(() => {
    if (!canSpeak || !settings.voice || !current) return;
    window.speechSynthesis.cancel();
    if (s.paused) return;
    const text =
      s.phase === 'question'
        ? toSpeech(current.prompt)
        : `Réponse : ${toSpeech(current.answer.join(', '))}`;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'fr-FR';
    window.speechSynthesis.speak(u);
  }, [current, s.phase, s.paused, settings.voice]);

  useEffect(() => () => void (canSpeak && window.speechSynthesis.cancel()), []);

  if (s.done || !current) {
    return (
      <div className="space-y-6 py-6 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Paquet terminé</h1>
        <p className="text-muted">
          Je savais : {s.known} · Pas su : {s.unknown} · Sans réponse :{' '}
          {s.total - s.known - s.unknown}.
          {s.unknown > 0 && ' Les « pas su » reviendront demain dans tes rappels.'}
        </p>
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button type="button" className={btn.primary} onClick={onAgain}>
            Nouveau paquet
          </button>
          <button type="button" className={btn.secondary} onClick={onQuit}>
            Réglages
          </button>
        </div>
      </div>
    );
  }

  const left = Math.max(0, Math.ceil((duration - s.elapsed) / 1000));
  return (
    <div className="flex min-h-[calc(100dvh-14rem)] flex-col gap-4 md:min-h-[calc(100dvh-8rem)]">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-base font-semibold tracking-tight">
          Mode jeu{' '}
          <span className="font-normal text-muted">
            · {s.index + 1} / {s.total}
          </span>
        </h1>
        <div className="flex gap-1">
          <button type="button" className={btn.ghost} onClick={() => dispatch({ type: 'pause' })}>
            {s.paused ? 'Reprendre' : 'Pause'}
          </button>
          <button type="button" className={btn.ghost} onClick={onQuit}>
            Quitter
          </button>
        </div>
      </header>

      <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-surface-2">
        <div
          className={`h-full rounded-full ${s.phase === 'question' ? 'bg-accent' : 'bg-success'}`}
          style={{ width: `${Math.min(100, (s.elapsed / duration) * 100)}%` }}
        />
      </div>

      <section className={`${card} flex-1 space-y-4 p-5 sm:p-6`} aria-live="polite">
        <p className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted">
          <span>
            Chapitre {current.chapter.number} · {current.chapter.title}
          </span>
          {current.due && (
            <span className="rounded-full bg-accent-soft px-2 py-0.5 text-accent-strong">
              À revoir
            </span>
          )}
        </p>
        <Markdown className="text-[clamp(1.25rem,1rem+2vw,2.25rem)]! leading-snug! font-semibold">
          {current.prompt}
        </Markdown>
        {current.code && <CodeBlock code={current.code} />}

        {s.phase === 'answer' ? (
          <div className="space-y-2 border-t border-border pt-4">
            <p className="text-[clamp(1.1rem,0.95rem+1.2vw,1.75rem)] font-semibold text-success [font-variant-ligatures:none]">
              {current.answer.join(' · ')}
            </p>
            <div className="text-muted">
              <Markdown>{current.explanation}</Markdown>
            </div>
          </div>
        ) : (
          <button
            type="button"
            className={btn.secondary}
            onClick={() => dispatch({ type: 'reveal' })}
          >
            Voir la réponse
          </button>
        )}
      </section>

      <p className="text-center text-sm text-muted">
        {s.paused
          ? 'En pause'
          : s.phase === 'question'
            ? `Réponse dans ${left} s`
            : `Carte suivante dans ${left} s`}
        {feedback.isError && ' · Dernière réponse non enregistrée (réseau)'}
      </p>

      <div className="sticky bottom-20 grid grid-cols-2 gap-3 md:bottom-4">
        <button
          type="button"
          className={`${btn.secondary} min-h-14 text-base`}
          onClick={() => mark(false)}
        >
          Pas su
        </button>
        <button
          type="button"
          className={`${btn.primary} min-h-14 text-base`}
          onClick={() => mark(true)}
        >
          Je savais
        </button>
      </div>
    </div>
  );
}
