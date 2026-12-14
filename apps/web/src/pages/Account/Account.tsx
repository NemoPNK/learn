import { useMutation } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { btn, card } from '../../components/ui';
import { authClient } from '../../lib/auth';
import { clearOfflineData } from '../../lib/offline';
import { api } from '../../lib/queries';

export function Account() {
  const session = authClient.useSession();
  const navigate = useNavigate();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [confirm, setConfirm] = useState('');
  const del = useMutation({
    mutationFn: api.deleteAccount,
    onSuccess: async () => {
      await authClient.signOut();
      await clearOfflineData();
      void navigate('/connexion', { replace: true });
    },
  });

  async function logout() {
    await authClient.signOut();
    await clearOfflineData();
    void navigate('/connexion', { replace: true });
  }

  return (
    <div className="space-y-8">
      <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight md:text-4xl">Compte</h1>

      <section className={`${card} space-y-3 p-5`} aria-labelledby="profil">
        <h2 id="profil" className="font-semibold">
          Profil
        </h2>
        <p className="text-sm text-muted">
          Connecté en tant que{' '}
          <span className="font-medium text-text">{session.data?.user.name}</span>
        </p>
        <button type="button" className={btn.secondary} onClick={() => void logout()}>
          Se déconnecter
        </button>
      </section>

      <section className={`${card} space-y-3 p-5`} aria-labelledby="donnees">
        <h2 id="donnees" className="font-semibold">
          Mes données
        </h2>
        <p className="text-sm text-muted">
          Learn conserve ton nom d’utilisateur, ta progression et tes réponses, uniquement pour
          adapter tes révisions. Aucun e-mail n’est collecté.
        </p>
        <a href="/api/v1/me/export" className={btn.secondary} download>
          Télécharger mes données (JSON)
        </a>
      </section>

      <section
        className="space-y-3 rounded-2xl border border-danger/40 p-5"
        aria-labelledby="suppression"
      >
        <h2 id="suppression" className="font-semibold text-danger">
          Supprimer mon compte
        </h2>
        <p className="text-sm text-muted">
          Ta progression et tes réponses seront effacées définitivement.
        </p>
        <button type="button" className={btn.danger} onClick={() => dialogRef.current?.showModal()}>
          Supprimer mon compte
        </button>
      </section>

      <dialog
        ref={dialogRef}
        aria-labelledby="dlg-title"
        className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-2xl border border-border bg-surface p-6 text-text backdrop:bg-black/50"
        onClose={() => setConfirm('')}
      >
        <form
          method="dialog"
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (confirm === 'SUPPRIMER') del.mutate();
          }}
        >
          <h2 id="dlg-title" className="text-lg font-semibold">
            Supprimer définitivement ?
          </h2>
          <label htmlFor="confirm" className="block text-sm">
            Tape <strong>SUPPRIMER</strong> pour confirmer.
          </label>
          <input
            id="confirm"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="off"
            className="block min-h-11 w-full rounded-xl border border-border bg-bg px-3"
          />
          {del.isError && (
            <p role="alert" className="text-sm text-danger">
              {del.error.message}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className={btn.secondary}
              onClick={() => dialogRef.current?.close()}
            >
              Annuler
            </button>
            <button
              type="submit"
              className={btn.danger}
              disabled={confirm !== 'SUPPRIMER' || del.isPending}
            >
              Supprimer
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
