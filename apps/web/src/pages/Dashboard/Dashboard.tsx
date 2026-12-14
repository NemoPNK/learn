import { useQuery } from '@tanstack/react-query';
import { healthResponseSchema } from '@learn/shared';
import { apiFetch } from '../../lib/api';

export function Dashboard() {
  const health = useQuery({
    queryKey: ['health'],
    queryFn: () => apiFetch('/health', healthResponseSchema),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Bonjour</h1>
      <p className="text-muted">Tes cours et tes révisions arriveront ici.</p>
      <p role="status" className="text-sm text-muted">
        {health.isPending && 'Connexion au serveur…'}
        {health.isError && 'Serveur injoignable.'}
        {health.data &&
          `Serveur : ${health.data.status === 'ok' ? 'opérationnel' : 'base de données indisponible'}`}
      </p>
    </div>
  );
}
