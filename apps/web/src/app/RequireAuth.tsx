import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { authClient } from '../lib/auth';

export function RequireAuth({ children }: { children: ReactNode }) {
  const session = authClient.useSession();
  if (session.isPending) {
    return (
      <div role="status" className="flex min-h-dvh items-center justify-center text-sm text-muted">
        Chargement…
      </div>
    );
  }
  if (!session.data) return <Navigate to="/connexion" replace />;
  return <>{children}</>;
}
