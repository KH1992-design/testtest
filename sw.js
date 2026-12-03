// Budgetplanner – service worker: maakt de app offline beschikbaar.
// Verhoog VERSIE bij elke nieuwe versie van de app.
const VERSIE = 'budgetplanner-v10';
const BESTANDEN = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  // Elk bestand apart bewaren: één ontbrekend bestand mag de installatie niet blokkeren
  e.waitUntil(caches.open(VERSIE).then(c => Promise.all(BESTANDEN.map(f => c.add(f).catch(() => null)))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSIE && k !== 'budgetplanner-fonts').map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Lettertypes: eerst uit cache, anders ophalen en bewaren
  if (url.hostname.includes('fonts.googleapis.com') || url.hostname.includes('fonts.gstatic.com')) {
    e.respondWith(caches.open('budgetplanner-fonts').then(async c => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      try { const r = await fetch(e.request); c.put(e.request, r.clone()); return r; } catch (err) { return new Response('', { status: 504 }); }
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  // App-bestanden: netwerk eerst (voor updates), anders uit cache (offline)
  e.respondWith(
    fetch(e.request).then(r => {
      const kopie = r.clone();
      caches.open(VERSIE).then(c => c.put(e.request, kopie));
      return r;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
