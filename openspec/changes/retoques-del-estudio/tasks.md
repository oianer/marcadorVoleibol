# Tasks

Cada grupo es una incidencia y un PR. Los grupos 2 y 3 dependen del 1, porque usan su estilo de campo; el 4 es independiente. Todo PR que cambie algo visible actualiza `docs/documento-funcional.md` y, si les afecta, `docs/guia-de-uso.md` y `docs/problemas-frecuentes.md`, con sus capturas. El `.exe` se regenera al terminar el bloque.

## 1. Campos, títulos y filas de «Partido» y «Equipos»

- [x] 1.1 Línea fina en reposo para los campos editables en la regla común de `components.css`, también dentro de `.ios-row--field`; sin línea en desplegables, interruptores, casillas, colores, archivos y campos desactivados (D1)
- [x] 1.2 Campo del nombre en la cabecera (`project-title.ts`, `shell.css`) con el estilo común (D1)
- [x] 1.3 Token `--text-label` en claro y oscuro para los títulos de grupo y las etiquetas encima de un campo; la portada web lo reutiliza (D2)
- [x] 1.4 «Partido»: nombre del partido en su propia línea; duraciones de portada y alineación en la misma línea, con el mismo campo estrecho (D3)
- [x] 1.5 «Equipos»: «Nombre corto para marcador (opc.)» con 3 caracteres como máximo y en la misma línea; «Nombre» y «Abreviatura» del mismo ancho; nombre corto antiguo más largo conservado (D3)
- [x] 1.6 Revisar que «Anotar», «Seguir» y la portada web se ven igual que antes
- [ ] 1.7 Verificar en el `.exe`, en claro y en oscuro, todas las secciones y diálogos con campos
- [ ] 1.8 Documentación y capturas: `exe-04` a `exe-09`
- [x] 1.9 `npm test`, `npm run lint` y `npm run build` en `web/`

## 2. «Sets» enmarcado

- [x] 2.1 Cada opción y lo que despliega en un único recuadro (D4)
- [x] 2.2 Subgrupo «Sets anteriores» con una fila por set y los dos campos juntos (D4)
- [x] 2.3 Aviso al pie del recuadro de su opción, campos marcados con `aria-invalid` y `aria-describedby` (D4); prueba de que el aviso y las marcas desaparecen al completarlos
- [ ] 2.4 Verificar en el `.exe` en ventana ancha y estrecha
- [ ] 2.5 Documentación y capturas: `exe-10` y `exe-11`
- [x] 2.6 `npm test`, `npm run lint` y `npm run build` en `web/`

## 3. «Diseño» y valores por defecto

- [x] 3.1 Colores generales anidados bajo «Usar los colores de cada equipo»: cuatro desactivado, «Fondo» y «Texto» activado (D5)
- [x] 3.2 Quitar los pies de «Apariencia» y «Posición y escala»; en «Cuándo se ve», solo el aviso de que no llegará a verse (D5)
- [x] 3.3 Proyecto nuevo con portada activada y marcador al comenzar el vídeo; pruebas de que los proyectos y ZIP anteriores no cambian (D6)
- [ ] 3.4 Verificar en el `.exe` con un proyecto nuevo y uno existente
- [ ] 3.5 Documentación y capturas: `exe-04`, `exe-05`, `exe-25` a `exe-27`
- [x] 3.6 `npm test`, `npm run lint` y `npm run build` en `web/`

## 4. Reproductor más grande y modo «Ampliar»

- [ ] 4.1 Alto del vídeo según la ventana, con un mínimo de un tercio (D7)
- [ ] 4.2 Botón «Ampliar» y modo a toda la ventana, por encima de cabecera y barra de estado (D7)
- [ ] 4.3 Barra flotante con punto, tiempo muerto, «Deshacer», «Finalizar set», reproducir/pausa, barra de tiempo y «Reducir»; se oculta sin movimiento y vuelve con ratón o teclado (D7)
- [ ] 4.4 Atajos iguales; salir con `Escape`, «Reducir» o al cambiar de sección; foco y accesibilidad de la barra
- [ ] 4.5 Verificar en el `.exe` con un vídeo real, ventana normal y maximizada
- [ ] 4.6 Documentación (`documento-funcional.md`, `guia-de-uso.md`) y capturas `exe-12` a `exe-17` y las nuevas del modo ampliado
- [ ] 4.7 `npm test`, `npm run lint` y `npm run build` en `web/`; regenerar el `.exe` al terminar el bloque
