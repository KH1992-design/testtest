// Budgetplanner – service worker: maakt de app offline beschikbaar.
// Verhoog VERSIE bij elke nieuwe versie van de app.
// De app haalt niets van buiten het eigen webadres, behalve koersen bij de eigen Cloudflare Worker (tabblad Beleggen).
// Die verzoeken gaan niet via de cache: alleen eigen bestanden worden bewaard.
const VERSIE = 'budgetplanner-v34';
const BESTANDEN = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png',
  './pdf.min.mjs', './pdf.worker.min.mjs', './fredoka.woff2', './nunito.woff2'];

self.addEventListener('install', e => {
  // Elk bestand apart bewaren: één ontbrekend bestand mag de installatie niet blokkeren
  e.waitUntil(caches.open(VERSIE).then(c => Promise.all(BESTANDEN.map(f => c.add(f).catch(() => null)))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Oude versies en de vroegere cache met Google-lettertypes opruimen
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSIE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // App-bestanden: netwerk eerst (voor updates), anders uit cache (offline)
  e.respondWith(
    fetch(e.request).then(r => {
      const kopie = r.clone();
      caches.open(VERSIE).then(c => c.put(e.request, kopie));
      return r;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
