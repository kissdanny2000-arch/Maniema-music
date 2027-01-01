// ManiMusic : service worker v89 (démarrage rapide + page de secours hors connexion)
// La page est toujours redemandée au réseau (jamais l'ancienne version) ; seules les réponses réussies sont gardées.
const V = 'maniMusic-v89';
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './logo-icon.png', './logo-partage.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return; // Supabase, Workers, Tigris, polices : jamais touchés
  const page = r.mode === 'navigate';
  const req = page ? new Request(r, { cache: 'no-cache' }) : r;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok && (page || ASSETS.includes('.' + u.pathname))) {
        const cp = res.clone();
        caches.open(V).then(c => c.put(page ? './index.html' : r, cp));
      }
      return res;
    }).catch(() => caches.match(r).then(m => m || caches.match('./index.html')))
  );
});
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch (_) {}
  e.waitUntil(self.registration.showNotification('ManiMusic', {
    body: d.body || 'Nouvelle notification', icon: './icon-192.png',
    tag: 'mm' + (d.id || ''), data: { link: d.link || '' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const l = e.notification.data.link;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    if (cs.length) { cs[0].postMessage({ nt: l }); return cs[0].focus(); }
    return self.clients.openWindow('./?nt=' + encodeURIComponent(l));
  }));
});
