# Desarrollo

## Qué hace falta

| | Para | Versión |
|---|---|---|
| Git | Todo | |
| Node.js | La interfaz y el ejecutable | 24 (mínimo 22.12) |
| Python | El programa de Windows | 3.12 |
| PowerShell | El programa y su ejecutable | 7 |
| FFmpeg y ffprobe | Probar y ejecutar el programa desde el código | Con `libx264` |

## La interfaz

Es la de la aplicación de Windows y también funciona sola en un navegador, que guarda sus propios proyectos y no puede generar el vídeo.

Desde `web/`:

```bash
npm ci
npm run dev         # servidor local
npm run typecheck
npm run lint
npm test
npm run build       # resultado en web/dist y, las funciones de Vercel, en api/_lib
```

`npm run fixtures` regenera los ZIP de `fixtures/` a partir de `src/export/sample-project.testing.ts`; hay que hacerlo si cambia lo que se exporta. `match-v1.zip` y `match-web.zip`, exportados por versiones anteriores, no se regeneran. El formato del ZIP está en [`formato-proyecto.md`](formato-proyecto.md) y la publicación de la web y las funciones del marcador en directo (`src/server/`), en [`despliegue.md`](despliegue.md). `npm run dev` sirve las funciones de `api/` con una base de datos en memoria.

El ejecutable importa por código de la web publicada (`PUBLISHED_WEB_URL` en [`app-info.ts`](../web/src/domain/app-info.ts)). Para probarlo contra `npm run dev`, compila con `VITE_LIVE_CLOUD_URL=http://localhost:5173 npm run build` y vuelve a compilar sin ella al terminar.

## El programa de Windows

Preparación, pruebas, ejecución, estructura, ejecutable y publicación de versiones: [`renderer/README.md`](../renderer/README.md).

## FFmpeg

Se ejecuta como programa aparte. Se busca junto al ejecutable y, si no está, en el PATH.

CI y el ejecutable usan la misma compilación, la `essentials` de <https://www.gyan.dev/ffmpeg/builds/> (GPL 3), fijada con su huella en [`renderer/fetch-ffmpeg.ps1`](../renderer/fetch-ffmpeg.ps1). Para usarla también en local, desde `renderer/`:

```powershell
$ffmpeg = ./fetch-ffmpeg.ps1
$env:PATH = "$ffmpeg\bin;$env:PATH"
```

Para cambiar de versión:

1. Actualizar `$version` y `$sha256` en `fetch-ffmpeg.ps1` (la huella, con `Get-FileHash`).
2. Actualizar la dirección del código fuente en `renderer/bundle/LEEME.txt`.
3. Comprobar que pasan CI y el flujo «Ejecutable de Windows».

Los binarios no se guardan en Git.

## Cómo se trabaja

Los requisitos y las decisiones de diseño están en `openspec/`, y las tareas, en las incidencias y el tablero de GitHub Projects. Cada incidencia se hace en una rama `feature/N-descripcion` y entra en `main` con un PR que la cierra, con las comprobaciones en verde.

Las comprobaciones dependen de lo que cambie el PR: CI (web y renderer) se omite si solo toca `openspec/`, `docs/` o archivos `.md`; OpenSpec solo se valida si toca `openspec/`; y el ejecutable solo se empaqueta si toca el programa.
