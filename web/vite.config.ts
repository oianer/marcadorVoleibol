import { defineConfig } from 'vite';

export default defineConfig({
  // La aplicación de Windows la sirve bajo una ruta que cambia en cada arranque.
  base: './',
  server: {
    // Las fuentes están en `fonts/`, fuera de `web/`; hay que permitir servirlas.
    // Al fijar `allow` se pierde el valor por defecto, así que se incluye `.` (web/).
    fs: { allow: ['.', '../fonts'] },
  },
});
