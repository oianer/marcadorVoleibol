import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

/** La versión es la de `__version__` en Python: la misma que el `.exe` y la etiqueta. */
function appVersion(): string {
  const code = readFileSync(
    new URL('../renderer/src/volleyscore_renderer/__init__.py', import.meta.url),
    'utf-8',
  );
  const version = /__version__ = "([^"]+)"/.exec(code)?.[1];
  if (!version) throw new Error('No se encuentra __version__ en renderer/src/volleyscore_renderer/__init__.py');
  return version;
}

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(appVersion()) },
  // La aplicación de Windows la sirve bajo una ruta que cambia en cada arranque.
  base: './',
  server: {
    // Las fuentes están en `fonts/`, fuera de `web/`; hay que permitir servirlas.
    // Al fijar `allow` se pierde el valor por defecto, así que se incluye `.` (web/).
    fs: { allow: ['.', '../fonts'] },
  },
});
