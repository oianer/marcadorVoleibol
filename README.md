# VolleyScore

Añade un marcador gráfico a grabaciones de partidos de voleibol.

Es un programa para Windows:

- `web/`: la interfaz, para configurar el partido, registrar los puntos con su tiempo y diseñar el marcador.
- `renderer/`: la ventana que la muestra, el guardado y la generación del vídeo mediante FFmpeg.

Los vídeos nunca salen del ordenador del usuario.

Los requisitos están en `openspec/`; el estado del trabajo, en el tablero de GitHub Projects.

## Documentación

- [Guía de uso](docs/guia-de-uso.md) y [problemas frecuentes](docs/problemas-frecuentes.md).
- [Desarrollo](docs/desarrollo.md): preparar el entorno, FFmpeg y el ejecutable.

En <https://volleyscore-studio.vercel.app> se anota un partido en directo desde el móvil y se sigue desde otros; el programa lo importa por su código. Más información: [`docs/despliegue.md`](docs/despliegue.md).
