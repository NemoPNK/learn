import { useSyncExternalStore } from 'react';
import { api } from './queries';

/** Cache du service worker qui garde la session et le contenu des cours (voir public/sw.js). */
const DATA_CACHE = 'learn-data-v2';

function subscribe(onChange: () => void) {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

/** true quand le navigateur se sait hors connexion. */
export function useOffline(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => !navigator.onLine,
    () => false,
  );
}

/** Charge toutes les fiches d'un cours : le service worker en garde une copie. Renvoie leur nombre. */
export async function saveSheetsOffline(course: string): Promise<number> {
  const detail = await api.course(course);
  await Promise.all(detail.chapters.map((ch) => api.sheet(course, ch.slug)));
  return detail.chapters.length;
}

/** À la déconnexion : plus aucune donnée de ce compte dans le cache de l'appareil. */
export async function clearOfflineData(): Promise<void> {
  if ('caches' in window) await caches.delete(DATA_CACHE);
}
