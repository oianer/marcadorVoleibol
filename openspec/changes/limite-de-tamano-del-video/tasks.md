# Tasks

Cada grupo es una incidencia y un PR. El grupo 2 depende del 1. Todo PR que cambie algo visible actualiza `docs/documento-funcional.md` y, si les afecta, `docs/guia-de-uso.md` y `docs/problemas-frecuentes.md`, con sus capturas.

## 1. Motor del renderer: peso máximo, resolución y dos modos

- [x] 1.1 Leer la tasa de bits del audio del original en `VideoInfo` y usarla en el cálculo del audio (copiado u otra); 256 kbps si no se sabe (D1)
- [x] 1.2 Tabla de niveles y función de estimación en `composition.py`: tasa disponible, bits por píxel y fotograma, nivel, peso estimado y peso mínimo posible (D1, D4); pruebas con los ejemplos de la especificación
- [x] 1.3 Propuesta de resolución menor: escalera de lado corto, medidas pares, sin propuesta si ya es 1280x720 o menos, y peso necesario cuando nada basta (D5)
- [x] 1.4 Escalado al principio del filtro y marcador, presentación y colocación calculados con la resolución de salida; `check_result` con las medidas de salida (D6); prueba de que el marcador conserva posición y proporción en 4K → Full HD
- [x] 1.5 Modo «Rápido»: una pasada con calidad constante y techo de tasa; aviso de peso real si se pasa (D2)
- [x] 1.6 Modo «Lento»: primera pasada con análisis en la carpeta temporal, segunda con tasa media limitada a la de «Alta»; las dos fases con su progreso y el tiempo restante, y cancelación en cualquiera de las dos sin archivos sueltos (D3)
- [x] 1.7 `RenderJob`, `video_job.prepare` y el puente: recibir peso máximo, modo y resolución aceptada; método `estimate_limit`; avisos de espacio con el peso máximo (D7)
- [x] 1.8 Verificar con grabaciones reales (4K a 50 imágenes por segundo y una de móvil): pesos de «Rápido» y «Lento» frente al máximo, tiempos de ambos, que el resultado se ve bien y que los umbrales de los niveles encajan; ajustarlos si no (D4)
- [x] 1.9 `pytest`, `ruff` y lo que ejecute CI en `renderer/`

## 2. Pantalla «Vídeo» y documentación

- [x] 2.1 `services/desktop.ts` y `storage/video-settings.ts`: peso máximo, unidad y modo por proyecto, con lectura tolerante de ajustes antiguos o dañados (D8)
- [x] 2.2 `video-view.ts`: campo «Peso máximo» con unidad, elección «Rápido»/«Lento» con su explicación y aviso de tiempo, calidad apartada mientras hay peso máximo (D9); sin términos técnicos
- [x] 2.3 Aviso de cuánto se notará, con peso estimado, actualizado con una pequeña espera al cambiar el campo; propuesta de resolución con «Usar esa resolución» y «Dejar como está»; confirmación antes de generar si se verá bastante peor (D5, D7)
- [x] 2.4 Valores no válidos: texto no numérico, peso menor del mínimo y dos fases de avance en la barra
- [x] 2.5 Verificar en el `.exe` los escenarios de «Peso máximo en la pantalla de vídeo», «Modo del ajuste de peso» y «Aviso de pérdida de calidad» con un vídeo real; con y sin presentación
- [x] 2.6 Documentación: `documento-funcional.md` (4.9 Vídeo), `guia-de-uso.md` (generar el vídeo y cuándo usar el peso máximo) y `problemas-frecuentes.md` («Cuánto ocupa» y «Cuánto tarda», con el tiempo de «Lento»); lenguaje inclusivo en los textos nuevos
- [x] 2.7 Capturas afectadas (`exe-29-video.png` y las nuevas del peso máximo, el aviso y la propuesta), como indica `docs/desarrollo.md`
- [ ] 2.8 `npm test`, `npm run lint` y `npm run build` en `web/`; regenerar el `.exe` tras fusionar
