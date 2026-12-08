# Tasks

## 1. [OPUS] Esquema 2, posición en porcentaje y nombre que se muestra

- [x] 1.1 Añadir al modelo y al validador de importación los campos de E8; verificar con `npm run typecheck` y las pruebas de importación
- [x] 1.2 Implementar la migración de paquetes y de IndexedDB; probar con un ZIP y una base de datos de la versión 1, incluidos los casos de nombre y posición de E8
- [x] 1.3 Cambiar la colocación a porcentajes en la web y el renderer (E4) y las dos distancias del diseñador; probar que ambos cumplen los casos nuevos de `fixtures/placement.json`
- [x] 1.4 Usar `nameStyle` al dibujar (E7); probar las tres opciones y el nombre vacío en los dos formatos
- [x] 1.5 Admitir la versión 2 en el renderer, regenerar `fixtures/` y actualizar `docs/formato-proyecto.md`; verificar `npm test` y `pytest`

## 2. [OPUS] Tiempos muertos: reglas y línea temporal

- [ ] 2.1 Añadir el evento `timeout`, su validación y la cuenta por set (E1); probar máximo, set nuevo, corrección, estado inicial y deshacer
- [ ] 2.2 Añadir a la línea temporal el fin del letrero (E2); probar los 30 s, el corte por punto o set, dos seguidos y el final del marcador
- [ ] 2.3 Documentar el evento en `docs/formato-proyecto.md` y verificar que un proyecto con tiempos muertos se exporta e importa idéntico

## 3. [OPUS] Tiempos muertos: marcas y letrero

- [ ] 3.1 Dibujar las marcas (E6); probar máximos 0, 2 y 5 en los dos formatos, sin cambio de ancho ni de tamaño entre sets
- [ ] 3.2 Dibujar el letrero con su franja (E3); probar que el marcador no se mueve con anclaje superior, central e inferior
- [ ] 3.3 Comparar el resultado del navegador y del renderer con `scripts/compare_svg.py` y generar un MP4 con tiempos muertos; verificar en fotogramas cuándo aparecen y desaparecen

## 4. [SONNET] Tiempos muertos en la aplicación

- [ ] 4.1 Añadir el máximo por set y los ya pedidos en **Sets** y al empezar un set; verificar en el navegador los valores por defecto y los rechazos
- [ ] 4.2 Añadir al panel los botones, los disponibles y los atajos `Q` y `W`; probar el conflicto con atajos propios y verificar el registro solo con teclado
- [ ] 4.3 Mostrar, editar, insertar y buscar tiempos muertos en la cronología; verificar que el que sobra se señala
- [ ] 4.4 Actualizar la guía de uso y verificar los pasos en el navegador

## 5. [SONNET] Diseñador: arrastrar y opciones nuevas

- [ ] 5.1 Implementar el arrastre y las flechas (E5); probar la función de posición y verificar en el navegador, con ratón, teclado y pantalla táctil simulada, que los campos coinciden
- [ ] 5.2 Añadir el selector de nombre, la etiqueta «Apilado» y las casillas de marcas y letrero; verificar la vista previa en un tiempo muerto
- [ ] 5.3 Actualizar la guía de uso y problemas frecuentes y verificar los pasos en el navegador

## 6. [SONNET] Reproductor de vídeo

No depende de los grupos anteriores.

- [ ] 6.1 Abrir un vídeo local con sus controles y teclas en **Marcador** y **Cronología** (E9); verificar que conserva la posición, explica un formato no reproducible y no hace peticiones de red
- [ ] 6.2 Tomar del vídeo el tiempo de los eventos; probar la preferencia entre tiempo escrito, vídeo y cronómetro
- [ ] 6.3 Mostrar el marcador sobre el vídeo; probar el estado en un instante, con eventos sin tiempo, y comparar con un MP4 generado en los mismos instantes
- [ ] 6.4 Completar tiempos pendientes e ir al momento de un evento; verificar con un proyecto sin tiempos, incluidos un final de set y deshacer
- [ ] 6.5 Usar un fotograma del vídeo como fondo en **Diseño**; verificar con un vídeo horizontal y otro vertical
- [ ] 6.6 Actualizar la guía de uso y problemas frecuentes y verificar los pasos en el navegador

## 7. [OPUS] Verificación integral

- [ ] 7.1 Ampliar las pruebas integrales con tiempos muertos, apilado y posición arrastrada, del proyecto al MP4; verificar tiempos, posición y alfa
- [ ] 7.2 Seguir el recorrido completo en la web desplegada y con el ejecutable: partir de un proyecto anterior al cambio, anotar con el reproductor, mover, exportar y generar. La persona usuaria sigue a mano el apartado «Usarlo» de la guía, pendiente de la tarea 21.1 de `volleyscore-v1`

## Workflow follow-up

- Archivar `volleyscore-v1` antes que este cambio.
- Publicar la v1.0.0 cuando este cambio esté fusionado.
- Con la v1.0.0 publicada, descargar el ZIP desde la página de versiones y aceptar el aviso de SmartScreen; con ello se completa la tarea 21.1 de `volleyscore-v1`.
