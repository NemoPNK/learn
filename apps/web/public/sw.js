/* Service worker de Learn : appli installable et fiches lisibles hors connexion.
   Pas de bibliothèque : trois règles simples, lisibles ici. */
const SHELL = 'learn-shell-v2';
const DATA = 'learn-data-v2';
const SHELL_FILES = ['/', '/manifest.webmanifest', '/favicon.svg', '/icons/icon-192.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.addAll(SHELL_FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== SHELL && k !== DATA).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

/** Réseau d'abord, copie en cache ; hors connexion, la dernière copie. */
async function networkFirst(request, cacheName, key = request) {
  const cache = await caches.open(cacheName);
  try {
    // no-store : toujours la version en ligne quand le réseau répond.
    const response = await fetch(request, { cache: 'no-store' });
    if (response.ok) await cache.put(key, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(key);
    if (cached) return cached;
    throw error;
  }
}

/** Fichiers de build (noms avec empreinte) : le cache suffit une fois téléchargés. */
async function cacheFirst(request) {
  const cache = await caches.open(SHELL);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}

// Données gardées hors connexion : la session et le contenu des cours (fiches comprises).
// Jamais les réponses, la progression ni la révision : elles doivent rester exactes.
const OFFLINE_API = [/^\/api\/v1\/auth\/get-session$/, /^\/api\/v1\/courses(\/|$)/];

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    // Toutes les pages de l'appli sont le même index.html.
    event.respondWith(networkFirst(request, SHELL, '/'));
  } else if (url.pathname.startsWith('/assets/')) {
    event.respondWith(cacheFirst(request));
  } else if (OFFLINE_API.some((re) => re.test(url.pathname))) {
    event.respondWith(networkFirst(request, DATA));
  }
});
