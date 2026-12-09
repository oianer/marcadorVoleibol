import { defineConfig } from 'vite';

/**
 * Empaqueta las funciones del servidor en un único módulo para Vercel (`api/_lib/server.mjs`):
 * Vercel compila cada fichero de `api/` por separado y Node no resuelve las importaciones sin
 * extensión de `src/`. Las dependencias van dentro, así que `api/` no necesita `node_modules`.
 */
export default defineConfig({
  build: {
    ssr: 'src/server/vercel.ts',
    outDir: '../api/_lib',
    emptyOutDir: true,
    target: 'node22',
    minify: false,
    rolldownOptions: { output: { entryFileNames: 'server.mjs', format: 'es' } },
  },
  ssr: { noExternal: true, target: 'node' },
});
