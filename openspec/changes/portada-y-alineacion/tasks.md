# Tasks

## 1. [OPUS] Anteponer pantallas en el renderer

- [ ] 1.1 Componer pantallas y grabación en una sola codificación (F2); verificar fotograma a fotograma a 25, 29,97, 30, 50, 60 fps y VFR que los cambios del marcador caen en su instante
- [ ] 1.2 Anteponer silencio a cada pista de audio; verificar la sincronización con audio AAC, PCM, varias pistas y sin audio
- [ ] 1.3 Adaptar la comprobación del resultado, el progreso y la estimación de espacio a la nueva duración; verificar que sin presentación la salida no cambia

## 2. [OPUS] Datos, dibujo y esquema 3

- [ ] 2.1 Añadir los datos de F3, la migración y la validación; probar paquetes de las versiones 1 y 2
- [ ] 2.2 Dibujar la portada y la alineación (F1); probar datos incompletos, textos largos, un solo equipo y 14 jugadoras
- [ ] 2.3 Incluirlas en el paquete y leerlas en el renderer; regenerar `fixtures/`, actualizar `docs/formato-proyecto.md` y verificar `npm test` y `pytest`

## 3. [SONNET] Sección de presentación en la web

- [ ] 3.1 Crear la sección con los datos del partido, las jugadoras, las duraciones y la vista previa; verificar en el navegador los rechazos y el aviso sin jugadoras
- [ ] 3.2 Actualizar la guía de uso y problemas frecuentes y verificar los pasos en el navegador

## 4. [OPUS] Verificación integral

- [ ] 4.1 Automatizar del proyecto con presentación al MP4; verificar duración, orden de las pantallas, tiempos del marcador y audio
- [ ] 4.2 Recorrido completo con el ejecutable y una grabación real; verificar la legibilidad a 720p
