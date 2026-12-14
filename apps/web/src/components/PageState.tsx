import { Link } from 'react-router';

/** États de chargement et d'erreur communs, annoncés aux lecteurs d'écran. */
export function Loading({ label = 'Chargement…' }: { label?: string }) {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">{label}</span>
      <div className="h-7 w-2/3 animate-pulse rounded-lg bg-surface-2" />
      <div className="h-4 w-full animate-pulse rounded bg-surface-2" />
      <div className="h-4 w-5/6 animate-pulse rounded bg-surface-2" />
      <div className="h-32 w-full animate-pulse rounded-2xl bg-surface-2" />
    </div>
  );
}

export function ErrorState({ error }: { error: Error }) {
  return (
    <div role="alert" className="space-y-3 rounded-2xl border border-danger/40 bg-danger-soft p-5">
      <p className="font-semibold text-danger">Impossible d’afficher cette page.</p>
      <p className="text-sm">{error.message}</p>
      <Link to="/" className="text-sm font-medium underline underline-offset-4">
        Revenir à l’accueil
      </Link>
    </div>
  );
}

export function BackLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <Link
      to={to}
      className="no-print -ml-2 inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-muted hover:text-text"
    >
      <span aria-hidden="true">←</span> {children}
    </Link>
  );
}
