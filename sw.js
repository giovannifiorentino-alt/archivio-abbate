// Service worker: mette in cache SOLO il guscio dell'app (niente dati, niente token).
// L'archivio sta in IndexedDB; le chiamate a GitHub e i JSON passano sempre dalla rete.
const VERSIONE = 'abbate-guscio-v1';
const GUSCIO = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSIONE).then(c => c.addAll(GUSCIO)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSIONE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;          // GitHub, miniature: rete diretta
  if (url.pathname.endsWith('.json')) return;               // dati: mai in cache
  if (req.mode === 'navigate') {
    // pagina: rete se c'è (così arrivano le nuove versioni), altrimenti copia in cache
    e.respondWith(fetch(req).then(r => {
      if (r.ok) { const copia = r.clone(); caches.open(VERSIONE).then(c => c.put('./index.html', copia)); }
      return r;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req)));
});
