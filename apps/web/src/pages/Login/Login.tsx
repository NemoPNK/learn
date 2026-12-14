import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { ThemeToggle } from '../../components/ThemeToggle';
import { btn } from '../../components/ui';
import { authClient, technicalEmail } from '../../lib/auth';

const USERNAME = /^[a-zA-Z0-9_.]{3,30}$/;

export function Login() {
  const session = authClient.useSession();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (session.data) return <Navigate to="/" replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!USERNAME.test(username)) {
      setError(
        'Le nom d’utilisateur fait 3 à 30 caractères : lettres, chiffres, point ou tiret bas.',
      );
      return;
    }
    if (mode === 'signup' && password.length < 10) {
      setError('Le mot de passe doit faire au moins 10 caractères.');
      return;
    }
    setPending(true);
    const res =
      mode === 'login'
        ? await authClient.signIn.username({ username, password })
        : await authClient.signUp.email({
            email: technicalEmail(username),
            name: username,
            username,
            password,
          });
    setPending(false);
    if (res.error) {
      setError(
        res.error.status === 429
          ? 'Trop de tentatives. Patiente une minute.'
          : mode === 'login'
            ? 'Nom d’utilisateur ou mot de passe incorrect.'
            : (res.error.message ?? 'Inscription impossible.'),
      );
      return;
    }
    await session.refetch();
    void navigate('/', { replace: true });
  }

  const errorId = 'login-error';

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <div className="flex justify-end p-3">
        <ThemeToggle />
      </div>
      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-5 pb-16">
        <div className="mb-8 space-y-2 text-center">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-accent text-xl font-bold text-on-accent">
            L
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {mode === 'login' ? 'Bon retour' : 'Créer ton compte'}
          </h1>
          <p className="text-sm text-muted">Réviser un peu chaque jour, c’est ce qui marche.</p>
        </div>

        <form
          onSubmit={submit}
          noValidate
          className="space-y-4"
          aria-describedby={error ? errorId : undefined}
        >
          <div className="space-y-1.5">
            <label htmlFor="username" className="text-sm font-medium">
              Nom d’utilisateur
            </label>
            <input
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value.trim())}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              aria-invalid={Boolean(error)}
              className="block min-h-12 w-full rounded-xl border border-border bg-surface px-4"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="password" className="text-sm font-medium">
              Mot de passe
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              aria-invalid={Boolean(error)}
              aria-describedby={mode === 'signup' ? 'password-help' : undefined}
              className="block min-h-12 w-full rounded-xl border border-border bg-surface px-4"
            />
            {mode === 'signup' && (
              <p id="password-help" className="text-xs text-muted">
                10 caractères minimum.
              </p>
            )}
          </div>
          {error && (
            <p
              id={errorId}
              role="alert"
              className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger"
            >
              {error}
            </p>
          )}
          <button type="submit" disabled={pending} className={`${btn.primary} w-full`}>
            {pending ? 'Un instant…' : mode === 'login' ? 'Se connecter' : 'Créer mon compte'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setMode(mode === 'login' ? 'signup' : 'login');
            setError(null);
          }}
          className={`${btn.ghost} mt-4 w-full`}
        >
          {mode === 'login'
            ? 'Pas encore de compte ? Créer un compte'
            : 'Déjà un compte ? Se connecter'}
        </button>
      </main>
    </div>
  );
}
