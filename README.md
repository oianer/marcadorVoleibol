# VolleyScore

Añade un marcador gráfico a grabaciones de partidos de voleibol.

- **VolleyScore Studio** (`web/`): aplicación web para configurar el partido, registrar los puntos con su tiempo y diseñar el marcador. Exporta un ZIP.
- **VolleyScore Renderer** (`renderer/`): programa para Windows que lee ese ZIP y genera el vídeo con el marcador mediante FFmpeg.

Los vídeos nunca salen del ordenador del usuario.

Los requisitos están en `openspec/`; el estado del trabajo, en el tablero de GitHub Projects.

## Documentación

- [Guía de uso](docs/guia-de-uso.md) y [problemas frecuentes](docs/problemas-frecuentes.md).
- [Desarrollo](docs/desarrollo.md): preparar el entorno, FFmpeg y el ejecutable.

La web está en <https://volleyscore-studio.vercel.app>. Cómo se publica: [`docs/despliegue.md`](docs/despliegue.md).
