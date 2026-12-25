const CACHE = 'speedometer-95d5b1eeac74', FILES = ["./","manifest.webmanifest","icon-192.png","icon-512.png","assets/index-Dc-QoF8z.js","assets/barlow-semi-condensed-latin-500-normal-CFOoVYFH.woff","assets/barlow-semi-condensed-latin-500-normal-G0uxJNrM.woff2","assets/barlow-semi-condensed-latin-700-normal-BMyZXq_9.woff","assets/barlow-semi-condensed-latin-700-normal-BpqDG8I9.woff2","assets/index-D0Vzd_il.css"];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('speedometer-') && x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
// La page est toujours revérifiée en ligne : sinon une ancienne page demanderait des fichiers disparus.
async function page(url) {
  const saved = () => caches.match('./', { ignoreVary: true });
  const late = new Promise((ok) => setTimeout(() => ok(saved()), 5000));
  const live = fetch(url, { cache: 'no-cache' }).then((r) => (r.ok ? r : saved().then((s) => s || r)), saved);
  return (await Promise.race([live, late])) || live;
}
// Les tuiles de carte viennent d'un autre domaine : elles ne passent pas par ce cache.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(e.request.mode === 'navigate'
    ? page(e.request.url)
    : caches.match(e.request, { ignoreSearch: true, ignoreVary: true }).then((r) => r || fetch(e.request)));
});
