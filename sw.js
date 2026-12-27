// Trzyma aplikację w telefonie, żeby działała bez internetu.
// Zmień numer po każdej zmianie listy plików.
const CACHE = 'bar-1';
const FILES = ['./', 'index.html', 'db.js', 'fonts.css', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png',
  ...['latin', 'latin-ext'].flatMap(s => [
    ...[400, 500, 600].map(w => `fonts/barlow-${s}-${w}-normal.woff2`),
    ...[600, 700].map(w => `fonts/barlow-condensed-${s}-${w}-normal.woff2`)])];
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('bar-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
// Najpierw kopia z telefonu, a w tle pobranie nowszej na następne otwarcie.
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(u.href, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(u.origin + u.pathname, r.clone()); return r; });
    if (!hit) return net;
    e.waitUntil(net.catch(() => {}));
    return hit;
  }));
});
