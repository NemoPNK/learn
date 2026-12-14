import type { CourseCards } from '@learn/shared';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Icon } from '../../components/Icon';
import { Markdown } from '../../components/Markdown';
import { ErrorState, Loading } from '../../components/PageState';
import { btn, card } from '../../components/ui';
import { allCards, buildDeck, marksStore, type DeckCard } from '../../lib/cards';
import { api } from '../../lib/queries';
import { QUIZ_SIZE, QuickQuiz } from './QuickQuiz';

const COURSE_DECK = 20;
const SWIPE = 80;

type Setup = { chapter: string | null; onlyReview: boolean };

export function Flash() {
  const courses = useQuery({ queryKey: ['courses'], queryFn: api.courses });
  const slug = courses.data?.[0]?.slug;
  const cards = useQuery({
    queryKey: ['cards', slug],
    queryFn: () => api.cards(slug ?? ''),
    enabled: Boolean(slug),
  });
  const [deck, setDeck] = useState<DeckCard[] | null>(null);
  const [round, setRound] = useState(0);

  if (courses.isError) return <ErrorState error={courses.error} />;
  if (cards.isError) return <ErrorState error={cards.error} />;
  if (!cards.data) return <Loading />;

  const start = (setup: Setup) => {
    const pool = allCards(cards.data).filter(
      (c) => !setup.chapter || c.chapter.slug === setup.chapter,
    );
    const size = setup.chapter ? pool.length : COURSE_DECK;
    setDeck(buildDeck(pool, marksStore.read(), { size, onlyReview: setup.onlyReview }));
    setRound((r) => r + 1);
  };

  if (deck && deck.length > 0) {
    return (
      <Deck
        key={round}
        cards={deck}
        onReplay={(ids) => {
          setDeck(deck.filter((c) => ids.includes(c.id)));
          setRound((r) => r + 1);
        }}
        onQuit={() => setDeck(null)}
      />
    );
  }
  return <SetupScreen data={cards.data} onStart={start} />;
}

function SetupScreen({ data, onStart }: { data: CourseCards; onStart: (s: Setup) => void }) {
  const [chapter, setChapter] = useState<string | null>(null);
  const marks = marksStore.read();
  const pool = allCards(data).filter((c) => !chapter || c.chapter.slug === chapter);
  const toReview = pool.filter((c) => marks[c.id]?.known === false).length;
  const known = pool.filter((c) => marks[c.id]?.known === true).length;

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Icon name="bolt" className="size-6 text-accent" /> Révision flash
        </h1>
        <p className="text-muted">
          Une notion au recto, l’essentiel et le piège au verso. Retourne d’un tap, puis glisse : à
          droite si tu sais, à gauche à revoir. Un QCM de {QUIZ_SIZE} questions pour finir.
        </p>
      </header>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Quelles cartes ?</legend>
        <div className="flex flex-wrap gap-2">
          <Chip checked={chapter === null} onChange={() => setChapter(null)}>
            Tout le cours
          </Chip>
          {data.chapters.map((c) => (
            <Chip
              key={c.slug}
              checked={chapter === c.slug}
              onChange={() => setChapter(c.slug)}
              title={`Chapitre ${c.number} : ${c.title}`}
            >
              {c.number}
            </Chip>
          ))}
        </div>
        <p className="text-sm text-muted">
          {chapter
            ? data.chapters.find((c) => c.slug === chapter)?.title
            : `${COURSE_DECK} cartes prises dans les ${data.chapters.length} chapitres`}
          {' · '}
          {pool.length} cartes, {known} sues, {toReview} à revoir
        </p>
      </fieldset>

      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          className={btn.primary}
          onClick={() => onStart({ chapter, onlyReview: false })}
        >
          C’est parti
        </button>
        {toReview > 0 && (
          <button
            type="button"
            className={btn.secondary}
            onClick={() => onStart({ chapter, onlyReview: true })}
          >
            Seulement mes {toReview} « à revoir »
          </button>
        )}
      </div>
      <p className="hidden text-sm text-muted sm:block">
        Au clavier : <kbd>Espace</kbd> retourne, <kbd>→</kbd> je sais, <kbd>←</kbd> à revoir.
      </p>
    </div>
  );
}

function Chip(props: {
  checked: boolean;
  onChange: () => void;
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <label
      title={props.title}
      className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl border border-border px-3 text-sm font-medium has-[:checked]:border-accent has-[:checked]:bg-accent-soft has-[:checked]:text-accent-strong has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent"
    >
      <input
        type="radio"
        name="chapitre"
        className="sr-only"
        checked={props.checked}
        onChange={props.onChange}
        aria-label={props.title}
      />
      {props.children}
    </label>
  );
}

type DeckProps = {
  cards: DeckCard[];
  onReplay: (ids: string[]) => void;
  onQuit: () => void;
};

function Deck({ cards, onReplay, onQuit }: DeckProps) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [review, setReview] = useState<string[]>([]);
  const [drag, setDrag] = useState(0);
  const [quiz, setQuiz] = useState(false);
  const startX = useRef<number | null>(null);
  const current = cards[index];

  const answer = (known: boolean) => {
    if (!current) return;
    marksStore.mark(current.id, known);
    if (!known) setReview((r) => [...r, current.id]);
    setIndex((i) => i + 1);
    setFlipped(false);
    setDrag(0);
  };
  const actions = useRef({ answer, flip: () => setFlipped((f) => !f) });
  useLayoutEffect(() => {
    actions.current = { answer, flip: () => setFlipped((f) => !f) };
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement;
      if (target.closest('input, textarea, select')) return;
      if (e.key === 'ArrowRight') actions.current.answer(true);
      else if (e.key === 'ArrowLeft') actions.current.answer(false);
      else if (e.key === ' ' && !target.closest('button, a')) {
        e.preventDefault();
        actions.current.flip();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!current) {
    const chapters = [...new Set(cards.map((c) => c.chapter.slug))];
    const known = cards.length - review.length;
    const after = (
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
        {review.length > 0 && (
          <button type="button" className={btn.primary} onClick={() => onReplay(review)}>
            Revoir {review.length > 1 ? `mes ${review.length} cartes` : 'ma carte'} « à revoir »
          </button>
        )}
        <button type="button" className={btn.secondary} onClick={onQuit}>
          Autres cartes
        </button>
        <Link to="/" className={btn.ghost}>
          Accueil
        </Link>
      </div>
    );
    if (quiz) return <QuickQuiz chapters={chapters} end={after} />;
    return (
      <div className="space-y-6 py-4 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Paquet terminé</h1>
        <p className="text-muted">
          <span className="font-semibold text-success">{known} sues</span> ·{' '}
          <span className="font-semibold text-danger">{review.length} à revoir</span>
        </p>
        <div className={`${card} space-y-3 p-5`}>
          <p className="font-semibold">Vérifie avec un QCM de {QUIZ_SIZE} questions</p>
          <p className="text-sm text-muted">
            Sur les chapitres que tu viens de voir, chronométré, corrigé tout de suite.
          </p>
          <button type="button" className={`${btn.primary} w-full`} onClick={() => setQuiz(true)}>
            Lancer le QCM
          </button>
        </div>
        {after}
      </div>
    );
  }

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    startX.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (startX.current !== null) setDrag(e.clientX - startX.current);
  };
  const onPointerUp = () => {
    const d = drag;
    startX.current = null;
    if (d > SWIPE) answer(true);
    else if (d < -SWIPE) answer(false);
    else {
      if (Math.abs(d) < 8) setFlipped((f) => !f);
      setDrag(0);
    }
  };

  const hint = drag > SWIPE / 2 ? 'Je sais' : drag < -SWIPE / 2 ? 'À revoir' : null;
  return (
    <div className="flex min-h-[calc(100dvh-14rem)] flex-col gap-4 md:min-h-[calc(100dvh-8rem)]">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-base font-semibold tracking-tight">
          Révision flash{' '}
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

      {/* Zone de glisser / toucher. Au clavier : le bouton « Retourner » et les flèches. */}
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          startX.current = null;
          setDrag(0);
        }}
        style={{
          transform: `translateX(${drag}px) rotate(${drag / 25}deg)`,
          touchAction: 'pan-y',
        }}
        className={`${card} relative flex flex-1 cursor-grab select-none flex-col justify-center gap-4 p-6 pt-12 text-left ${
          hint === 'Je sais' ? 'border-success' : hint === 'À revoir' ? 'border-danger' : ''
        }`}
      >
        <span className="absolute left-5 top-4 text-xs font-medium text-muted">
          Chapitre {current.chapter.number} · {current.chapter.title}
        </span>
        {hint && (
          <span
            className={`absolute right-5 top-4 rounded-full px-2 py-0.5 text-xs font-semibold ${
              hint === 'Je sais' ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger'
            }`}
          >
            {hint}
          </span>
        )}
        {!flipped ? (
          <>
            <span className="text-center text-[clamp(1.4rem,1.1rem+2vw,2.4rem)] font-semibold leading-tight">
              {current.front}
            </span>
            <span className="text-center text-sm text-muted">Touche pour retourner</span>
          </>
        ) : (
          <div className="space-y-4" aria-live="polite">
            <span className="block text-sm font-semibold text-muted">{current.front}</span>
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
      </div>

      <div className="sticky bottom-20 grid grid-cols-[1fr_auto_1fr] gap-2 md:bottom-4">
        <button
          type="button"
          className={`${btn.secondary} min-h-14 text-base`}
          onClick={() => answer(false)}
        >
          ← À revoir
        </button>
        <button
          type="button"
          className={`${btn.ghost} min-h-14 border border-border px-3`}
          aria-pressed={flipped}
          onClick={() => setFlipped((f) => !f)}
        >
          Retourner
        </button>
        <button
          type="button"
          className={`${btn.primary} min-h-14 text-base`}
          onClick={() => answer(true)}
        >
          Je sais →
        </button>
      </div>
    </div>
  );
}
