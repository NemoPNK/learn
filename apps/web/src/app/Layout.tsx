import { NavLink, Outlet } from 'react-router';
import { Icon } from '../components/Icon';
import { ThemeToggle } from '../components/ThemeToggle';
import { useOffline } from '../lib/offline';
import { APP_VERSION, useNewVersion } from '../lib/update';
import { navItems } from './navigation';

const linkBase =
  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors';

export function Layout() {
  const offline = useOffline();
  const outdated = useNewVersion();
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_1fr]">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2"
      >
        Aller au contenu
      </a>

      {/* Barre latérale (tablette et ordinateur) */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-border bg-surface px-3 py-4 md:flex">
        <div className="mb-6 flex items-center justify-between px-2">
          <span className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <span
              aria-hidden="true"
              className="flex size-7 items-center justify-center rounded-lg bg-accent text-sm font-bold text-on-accent"
            >
              L
            </span>
            Learn
          </span>
          <ThemeToggle />
        </div>
        <nav aria-label="Navigation principale">
          <ul className="space-y-1">
            {navItems.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `${linkBase} ${isActive ? 'bg-accent-soft font-semibold text-accent-strong' : 'text-muted hover:bg-surface-2 hover:text-text'}`
                  }
                >
                  <Icon name={item.icon} />
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <p className="mt-auto px-3 text-xs text-muted">Version {APP_VERSION}</p>
      </aside>

      <div className="flex min-h-dvh flex-col">
        {/* En-tête mobile */}
        <header className="no-print sticky top-0 z-20 flex items-center justify-between border-b border-border bg-bg/90 px-4 py-2 backdrop-blur md:hidden">
          <span className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <span
              aria-hidden="true"
              className="flex size-7 items-center justify-center rounded-lg bg-accent text-sm font-bold text-on-accent"
            >
              L
            </span>
            Learn
          </span>
          <ThemeToggle />
        </header>

        <main
          id="contenu"
          className="mx-auto w-full max-w-3xl flex-1 px-4 pb-28 pt-6 md:px-8 md:pb-12 md:pt-10"
        >
          {outdated && (
            <div
              role="status"
              className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-accent bg-accent-soft px-3 py-2 text-sm"
            >
              <span>Une nouvelle version de Learn est en ligne.</span>
              <button
                type="button"
                className="font-semibold text-accent-strong underline"
                onClick={() => window.location.reload()}
              >
                Mettre à jour
              </button>
            </div>
          )}
          {offline && (
            <p
              role="status"
              className="mb-4 rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm text-muted"
            >
              Hors connexion : tes fiches enregistrées restent lisibles. Les quiz reviendront avec
              le réseau.
            </p>
          )}
          <Outlet />
        </main>

        {/* Barre d'onglets mobile */}
        <nav
          aria-label="Navigation principale"
          className="no-print fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
        >
          <ul className="grid grid-cols-6">
            {navItems.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium ${isActive ? 'text-accent-strong' : 'text-muted'}`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${isActive ? 'bg-accent-soft' : ''}`}
                      >
                        <Icon name={item.icon} />
                      </span>
                      {item.label}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}
