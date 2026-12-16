# Tasks

Un único grupo: una incidencia y un PR. No depende de ningún otro cambio. Actualiza `docs/documento-funcional.md` y `docs/guia-de-uso.md`, con la captura de «Equipos».

## 1. [OPUS] Colores sugeridos por el escudo

- [x] 1.1 Módulo puro de color: OKLab ↔ hex y ΔE<sub>OK</sub>. Pruebas con valores de referencia
- [ ] 1.2 `logoPalette`: muestreo a 64 px, alfa, fondo del borde (C1), *k-means* determinista, fusión y orden por peso (C2). Pruebas con imágenes sintéticas (rojo y amarillo, azul en fondo blanco, blanco y negro, degradado) y un juego de escudos reales pequeños; mismo resultado en dos ejecuciones
- [x] 1.3 `suggestTeamColors` con principal, secundario y texto (C3) y distinción del otro equipo, por la paleta o aclarando u oscureciendo (C4). Pruebas de los escenarios «Dos equipos rojos» y «Sin alternativa en el escudo»
- [x] 1.4 `logo-loader.ts` devuelve también los píxeles reducidos; medir que el cálculo queda por debajo de 50 ms en un escudo de 1024 px
- [ ] 1.5 `teams-view.ts`: «Escudo» bajo los nombres; rellenar al cargar o sustituir sin aviso ni «Deshacer»; sin selector de archivos con escudo, y «Quitar escudo» y «Cambiar escudo»; paleta en «Colores» con teclado y nombres accesibles; aviso de colores parecidos con «Diferenciar»; «Tomar colores del escudo» solo si se cambian los colores; quitar el escudo no cambia los colores (C5). Pruebas de componentes
- [ ] 1.6 Verificar a mano en el navegador y en el `.exe` con escudos reales de dos equipos del mismo color, y que el marcador con colores de equipo los refleja
- [x] 1.7 Documentación: colores sugeridos, paleta y «Diferenciar» en `documento-funcional.md` y `guia-de-uso.md`; captura de «Equipos» con la paleta
- [x] 1.8 `npm test`, `npm run lint` y `npm run build` en `web/`

## Workflow follow-up

- Archivar el cambio tras fusionar.
