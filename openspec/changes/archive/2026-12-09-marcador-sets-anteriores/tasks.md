# Tasks

## 1. [OPUS] Resultado de los sets anteriores

- [x] 1.1 Añadir `resultsBefore` al estado del partido (S1); probar estado inicial con resultados y solo con sets ganados, varios sets, set sin terminar, corrección y deshacer
- [x] 1.2 Añadir `visible.previousSets` al modelo, al diseño por defecto y al validador (S4); probar paquete y proyecto sin el campo y que exportar e importar lo conserva
- [x] 1.3 Dibujar los resultados en los dos formatos (S3); probar el ganador resaltado, de 0 a 4 sets, elementos ocultos y que con la opción desactivada los SVG no cambian
- [x] 1.4 Fijar el tamaño de la imagen y la posición del marcador dentro de ella (S2); probar los nueve anclajes, con y sin letrero, y que todas las imágenes de un paquete miden igual
- [x] 1.5 Añadir la casilla y el aviso de resultados que faltan al diseñador y adaptar el arrastre; verificar en el navegador la vista previa, el reproductor, el ratón y las flechas
- [x] 1.6 Documentar el campo en `docs/formato-proyecto.md` y la opción en la guía de uso; verificar los pasos en la aplicación
- [x] 1.7 Comparar navegador y renderer con `scripts/compare_svg.py` y generar un MP4 con un cambio de set; verificar en fotogramas ambos formatos y que `npm test` y `pytest` pasan

## Workflow follow-up

- Archivar `volleyscore-v1` y `marcador-tiempos-muertos-y-posicion` antes que este cambio.
