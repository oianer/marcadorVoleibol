# Tasks

Un solo grupo, una incidencia y un PR. Actualizar en el mismo PR `docs/documento-funcional.md` y `docs/guia-de-uso.md`; la captura de «Partidos anteriores» se rehace con la #151 si aún no se ha hecho.

## 1. Guardar y compartir partidos anteriores

- [x] 1.1 Función que convierte un `LiveMatch` guardado en el proyecto del partido entero (D1), con `projectsFromLiveMatch`; prueba con Vitest de que un partido terminado y uno a medias dan el mismo proyecto que al importarlos por código, y de que un partido sin código también se convierte
- [x] 1.2 Icono de descargar en `icons.ts`; botones de descargar y compartir en cada fila de «Partidos anteriores» (D4), solo con icono y `aria-label`
- [x] 1.3 Descargar con `saveCopy` (D2), con el botón deshabilitado mientras se prepara; verificar en el navegador que se descarga «AAAA-MM-DD Local – Visitante.zip» y que funciona sin conexión
- [ ] 1.4 Compartir con `navigator.share` y archivos (D3), solo si `canShare` lo admite; verificar en Android y en un iPhone que se abre el menú de compartir con el ZIP, y en el ordenador que no aparece el botón
- [x] 1.5 Importar el ZIP descargado en la aplicación de Windows (`.exe`) y comprobar equipos, colores, reglas, eventos y que se pueden situar en el vídeo
- [x] 1.6 Documentación; `npm test`, `npm run lint` y `npm run build`
