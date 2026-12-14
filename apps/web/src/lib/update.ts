import { useEffect, useState } from 'react';

export const APP_VERSION = __APP_VERSION__;

async function latestVersion(): Promise<string | null> {
  try {
    const res = await fetch('/version.json', { cache: 'no-store' });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    return typeof data === 'object' && data !== null && 'version' in data
      ? String(data.version)
      : null;
  } catch {
    return null;
  }
}

/** Vrai quand une version plus récente est en ligne (vérifié au retour sur l'onglet et toutes les 5 min). */
export function useNewVersion(): boolean {
  const [outdated, setOutdated] = useState(false);
  useEffect(() => {
    if (!import.meta.env.PROD) return;
    const check = () => {
      void latestVersion().then((v) => {
        if (v && v !== APP_VERSION) setOutdated(true);
      });
    };
    const onVisible = () => document.visibilityState === 'visible' && check();
    check();
    const id = window.setInterval(check, 5 * 60 * 1000);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);
  return outdated;
}
