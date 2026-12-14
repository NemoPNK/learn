import { useMutation } from '@tanstack/react-query';
import { btn, card } from '../../components/ui';
import { saveSheetsOffline } from '../../lib/offline';

/** Télécharge les fiches du cours pour les relire sans réseau (métro, train…). */
export function OfflineSheets({ course }: { course: string }) {
  const save = useMutation({ mutationFn: () => saveSheetsOffline(course) });
  if (!('serviceWorker' in navigator)) return null;

  return (
    <section className={`${card} space-y-3 p-4 sm:p-5`} aria-labelledby="hors-connexion">
      <h2 id="hors-connexion" className="font-semibold">
        Fiches hors connexion
      </h2>
      <p className="text-sm text-muted">
        Garde les fiches de ce cours sur ton téléphone pour réviser sans réseau.
      </p>
      <button
        type="button"
        className={btn.secondary}
        disabled={save.isPending}
        onClick={() => save.mutate()}
      >
        {save.isPending ? 'Enregistrement…' : 'Enregistrer les fiches'}
      </button>
      <p aria-live="polite" className="text-sm">
        {save.isSuccess && `${save.data} fiches disponibles hors connexion.`}
        {save.isError && (
          <span className="text-danger">Enregistrement impossible : réessaie avec du réseau.</span>
        )}
      </p>
    </section>
  );
}
