# Tasks

## 1. [OPUS] Fin del partido en el marcador

- [ ] 1.1 Añadir `matchEnd` al estado del marcador (F1); probar mejor de 3 y de 5, set que no decide, proyecto que empieza en el último set (con resultados y solo con sets ganados), corrección, deshacer y set de más
- [ ] 1.2 Mostrar los sets ganados al terminar (F3); probar en los dos formatos, con los sets visibles y ocultos, con y sin sets anteriores, con todo oculto, y que los demás elementos conservan su tamaño
- [ ] 1.3 Dibujar el letrero (F4); probar ganador A y B, con y sin colores de equipo, aviso de tiempo muerto oculto y que prevalece sobre un tiempo muerto en curso
- [ ] 1.4 Reservar el sitio (F2); probar los nueve anclajes, que todas las imágenes de un paquete miden igual y que los SVG no cambian si el partido no termina
- [ ] 1.5 Verificar en el navegador la vista previa, el arrastre y el reproductor en el último punto
- [ ] 1.6 Documentarlo en la guía de uso, con los sets anteriores que hay que indicar en el vídeo del último set; verificar los pasos en la aplicación
- [ ] 1.7 Comparar navegador y renderer con `scripts/compare_svg.py` y generar un MP4 con el final de un partido; verificar en fotogramas ambos formatos y que `npm test` y `pytest` pasan

## Workflow follow-up

- Archivar `volleyscore-v1`, `marcador-tiempos-muertos-y-posicion` y `marcador-sets-anteriores` antes que este cambio.
