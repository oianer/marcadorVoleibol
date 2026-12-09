# Design

## Decisiones

- **Fuente única: `__version__`.** Es la que ya fijan la etiqueta y `build.ps1`. `vite.config.ts` la lee del archivo de Python y la inyecta como constante al compilar la interfaz, de modo que `.exe`, interfaz y etiqueta no pueden divergir y no hay que sincronizar `web/package.json` ni pedirle la versión al programa. `web/package.json` queda como está (`0.0.0`, es privado).
- **Fecha: la del commit, fijada al empaquetar.** `build.ps1` escribe `build-info.json` (`{"date": "AAAA-MM-DD"}`, `git log -1 --format=%cs`) y lo incluye en el ejecutable. No es la de cada arranque ni la de compilación. Sin ese archivo (desarrollo, pruebas) no hay fecha.
- **La interfaz pide la fecha al programa** (`app_info` en el puente) porque solo el programa sabe qué se empaquetó; la versión también viene de ahí en el `.exe` y, en un navegador, de la constante compilada.
- **Dónde se muestra:** pie de la pantalla de inicio. Un navegador no tiene fecha de versión, así que solo muestra la versión.
