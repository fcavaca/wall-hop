// Offline support. Pages and game files: network first (so a new upload shows up at once),
// with the saved copy as a fallback when there is no internet. Fonts and libraries: saved copy first.
const CACHE = 'wall-hop-v1.3';
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./']).catch(() => {})));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.pathname.endsWith('version.json')) return; // always ask the live site
  const same = u.origin === location.origin;
  const lib = /(^|\.)fonts\.(googleapis|gstatic)\.com$|(^|\.)cdn\.jsdelivr\.net$|^www\.gstatic\.com$/.test(u.hostname);
  if (!same && !lib) return;
  const save = res => { if (res && (res.ok || res.type === 'opaque')) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; };
  if (same) {
    e.respondWith(fetch(r).then(save).catch(() =>
      caches.match(r).then(m => m || (r.mode === 'navigate' ? caches.match('./') : Response.error()))));
  } else {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(save)));
  }
});
