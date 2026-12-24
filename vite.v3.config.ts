import { readFileSync, writeFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

/** Script classique en fin de page, comme la version standalone de la V1 : certaines visionneuses Android ignorent les modules. */
const classic = (file: string): Plugin => ({
  name: 'classic', apply: 'build',
  closeBundle() {
    const html = readFileSync(file, 'utf8'), open = '<script type="module" crossorigin>', close = '</script>', a = html.indexOf(open), b = html.indexOf(close, a);
    if (a < 0) throw Error('script principal introuvable');
    const code = html.slice(a + open.length, b), rest = html.slice(0, a) + html.slice(b + close.length), end = rest.lastIndexOf('</body>');
    writeFileSync(file, `${rest.slice(0, end)}<script>${code}</script>\n${rest.slice(end)}`);
  },
});

// Deux sorties : l'application en un fichier HTML (mode app), et le module à intégrer dans un autre projet (mode module).
export default defineConfig(({ mode }) => mode === 'module' ? {
  publicDir: false,
  define: { 'process.env.NODE_ENV': '"production"' },
  build: { target: ['chrome87', 'safari14'], outDir: 'dist-module', emptyOutDir: false, lib: { entry: 'src/v3/module.ts', name: 'SPEEDOMETER_VOL', formats: ['iife'], fileName: () => 'speedometer-vol.js' } },
} : {
  root: 'v3', base: './', plugins: [react(), tailwind(), viteSingleFile(), classic('dist-v3/index.html')], publicDir: false,
  build: { target: ['chrome87', 'safari14'], outDir: '../dist-v3', emptyOutDir: true, chunkSizeWarningLimit: 2500, rolldownOptions: { output: { format: 'iife' } } },
});
