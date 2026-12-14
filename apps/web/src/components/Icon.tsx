type IconName =
  | 'home'
  | 'book'
  | 'repeat'
  | 'user'
  | 'sun'
  | 'moon'
  | 'check'
  | 'arrow-right'
  | 'arrow-left'
  | 'x'
  | 'file'
  | 'play'
  | 'bolt'
  | 'bulb'
  | 'headphones';

const paths: Record<IconName, string> = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zm0 16V5m15 14v2H6',
  repeat: 'M17 2l3 3-3 3M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3m13-3v2a4 4 0 0 1-4 4H4',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2m0 18v2M4.2 4.2l1.4 1.4m12.8 12.8 1.4 1.4M1 12h2m18 0h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  check: 'M20 6 9 17l-5-5',
  'arrow-right': 'M5 12h14m-6-6 6 6-6 6',
  'arrow-left': 'M19 12H5m6 6-6-6 6-6',
  x: 'M18 6 6 18M6 6l12 12',
  bolt: 'M13 2 4 14h7l-1 8 9-12h-7z',
  bulb: 'M9 18h6m-5 4h4m1.1-8c.2-1 .6-1.7 1.4-2.5A4.7 4.7 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.8.8 1.2 1.5 1.4 2.5',
  play: 'M6 11h4m-2-2v4m7-1h.01M18 10h.01M17.3 5H6.7a4 4 0 0 0-4 3.6l-.6 6.1A2.9 2.9 0 0 0 7 16.9L9 15h6l2 1.9a2.9 2.9 0 0 0 4.9-2.2l-.6-6.1A4 4 0 0 0 17.3 5z',
  headphones: 'M3 18v-6a9 9 0 0 1 18 0v6M21 19a2 2 0 0 1-2 2h-1v-6h3zM3 19a2 2 0 0 0 2 2h1v-6H3z',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zm0 0v6h6M8 13h8m-8 4h5',
};

type Props = { name: IconName; className?: string };

/** Icône décorative : le texte voisin porte le sens. */
export function Icon({ name, className = 'size-5' }: Props) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path d={paths[name]} />
    </svg>
  );
}
