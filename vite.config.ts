import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

/** Produit sw.js avec la liste exacte des fichiers construits, pour l'usage hors ligne. */
const offline = (): Plugin => ({
  name: 'offline', apply: 'build',
  generateBundle(_, bundle) {
    const files = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', ...Object.keys(bundle).filter((f) => f !== 'index.html' && !f.endsWith('.map'))];
    const version = createHash('sha256').update(Object.values(bundle).map((b) => ('code' in b ? b.code : b.source)).join('')).digest('hex').slice(0, 12);
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: `const CACHE = 'speedometer-${version}', FILES = ${JSON.stringify(files)};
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
` });
  },
});

/** Script classique en fin de page : certaines visionneuses Android ignorent les modules. */
const classic = (): Plugin => ({
  name: 'classic', apply: 'build',
  closeBundle() {
    const file = 'dist-standalone/index.html', html = readFileSync(file, 'utf8'), open = '<script type="module" crossorigin>', close = '</script>';
    const a = html.indexOf(open), b = html.indexOf(close, a);
    if (a < 0) throw Error('script principal introuvable');
    const code = html.slice(a + open.length, b), rest = (html.slice(0, a) + html.slice(b + close.length)).replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?/g, '');
    const end = rest.lastIndexOf('</body>');
    writeFileSync(file, `${rest.slice(0, end)}<script>${code}</script>\n${rest.slice(end)}`);
  },
});

export default defineConfig(({ mode }) => {
  const version = `${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`;
  const alone = mode === 'standalone'; // un seul fichier HTML, sans installation
  return {
    base: './',
    define: { __VERSION__: JSON.stringify(version) },
    plugins: [react(), tailwind(), ...(alone ? [viteSingleFile(), classic()] : [offline()])],
    publicDir: alone ? false as const : 'public',
    build: { target: ['chrome87', 'safari14'], ...(alone ? { rolldownOptions: { output: { format: 'iife' as const } } } : {}), outDir: alone ? 'dist-standalone' : 'dist', chunkSizeWarningLimit: 2500 },
    test: { include: ['src/tests/**/*.test.ts'] },
  };
});
