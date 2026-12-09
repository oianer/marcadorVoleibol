# Tasks

## 1. [OPUS] Último set como los demás al terminar el partido

- [ ] 1.1 Añadir el resultado del último set y ocultar los puntos al terminar (U1, U2); probar los dos formatos, ganador A y B, opción activada y desactivada, puntuación oculta, sin resultados anteriores, set que no decide, corrección y deshacer
- [ ] 1.2 Conservar los tamaños y colocar las marcas de tiempos muertos (U2, U3); probar alto de fila con los puntos como celda más alta, cinco parejas en el horizontal, sets ganados visibles y ocultos, y marcas sin celda de equipo
- [ ] 1.3 Reservar el sitio (U4); probar los nueve anclajes, que todas las imágenes de un paquete miden igual y que los SVG no cambian si el partido no termina o la opción está desactivada
- [ ] 1.4 Verificar en el navegador la vista previa, el arrastre y el reproductor en el último punto
- [ ] 1.5 Actualizar la guía de uso; verificar los pasos en la aplicación
- [ ] 1.6 Comparar navegador y renderer con `scripts/compare_svg.py` y generar un MP4 con el final de un partido; verificar en fotogramas ambos formatos y que `npm test` y `pytest` pasan

## Workflow follow-up

- Archivar `marcador-sets-anteriores` y `fin-del-partido`, en ese orden, antes que este cambio.
