/* Service worker: rende l'app installabile e la apre anche con rete debole.
   I dati (dati.json e GitHub) NON vengono mai salvati in cache: sono sempre letti aggiornati. */
const CACHE = 'visita-sorv-v23';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/favicon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;   // GitHub API e altri siti: rete
  if (url.pathname.endsWith('/dati.json')) return;                       // dati: sempre dalla rete
  if (req.mode === 'navigate' || url.pathname.endsWith('.html')) {       // pagina: prima la rete (aggiornamenti), poi la cache
    const key = url.pathname.endsWith('cal.html') ? './cal.html' : './index.html';
    e.respondWith(fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(key, c)); } return r; })
      .catch(() => caches.match(key)));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); }
    return r;
  })));
});
