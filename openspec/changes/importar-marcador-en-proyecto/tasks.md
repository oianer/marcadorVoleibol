# Tasks

## 1. Código o enlace en la importación

- [x] 1.1 Reconocer código, enlace para seguir, enlace para anotar o texto no válido (decisión 1); verificar con pruebas en `live-cloud.test.ts` de los escenarios de «Importar por código»
- [x] 1.2 Un solo campo «Código o enlace del partido» con sus mensajes y «Buscar» centrado; verificar en la pantalla de inicio pegando los dos enlaces y el código contra `npm run dev`

## 2. Importar marcador en el proyecto abierto

- [x] 2.1 Función que aplica lo importado al proyecto, con intercambio de equipos y nombres opcionales (decisión 2); verificar con pruebas que conserva diseño, escudos, alineaciones y datos del partido, y que al intercambiar cuadra el resultado de cada set
- [x] 2.2 Diálogo de confirmación con la correspondencia de equipos, las dos casillas y el aviso de sustitución; guardar con `store.add` y volver a montar la pantalla; verificar cancelar, el valor propuesto y que «Deshacer» queda sin nada
- [x] 2.3 Botón «Importar marcador» con icono junto a «Modificar diseño» y panel desplegable fuera de `.player`, con ZIP (avisando si no tiene nada anotado) y partido en directo (entero o un set); verificar en «Marcador» y «Cronología», con vídeo abierto, los escenarios de la especificación y que escribir no anota puntos ni mueve el vídeo
- [x] 2.4 Actualizar `docs/documento-funcional.md`, sus capturas afectadas, `docs/guia-de-uso.md` y, si procede, `docs/problemas-frecuentes.md` (incluye el campo de código o enlace del grupo 1); verificar que las capturas coinciden con la aplicación

## 3. Versión 1.2.1

- [x] 3.1 Subir `__version__` a `1.2.1`, poner lo nuevo en `renderer/bundle/notas.md` y la versión en `docs/documento-funcional.md`; verificar con `npm test`, `npm run lint`, `npm run build`, `build.ps1` y `smoke-test.ps1`, y que el pie muestra 1.2.1
- [ ] 3.2 Con el PR fusionado, etiquetar `v1.2.1` en `main` y esperar a que «Ejecutable de Windows» deje la versión en borrador; verificar el ZIP descargado en una carpeta limpia: importa en un proyecto con diseño propio un partido de la web publicada, pegando el enlace, y genera el vídeo
- [ ] 3.3 Publicar la versión en borrador, con la aprobación de la persona usuaria; verificar que aparece como la última versión

## Workflow follow-up

- Archivar el cambio cuando la incidencia esté fusionada.
