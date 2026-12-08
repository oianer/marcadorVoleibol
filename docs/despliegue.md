# Despliegue de VolleyScore Studio en Vercel

La web es un sitio estático: no hay servidor, base de datos ni variables de entorno. Los proyectos se guardan en el navegador y no se envían a ninguna parte.

## Configuración

Está en [`vercel.json`](../vercel.json), en la raíz del repositorio:

| Ajuste | Valor |
|---|---|
| Framework | Ninguno (sitio estático) |
| Instalación | `npm ci --prefix web` |
| Compilación | `npm run build --prefix web` |
| Resultado | `web/dist` |

El directorio raíz del proyecto en Vercel tiene que ser el del repositorio, no `web/`, porque la compilación toma las tipografías de [`fonts/`](../fonts).

No hacen falta reglas de reescritura: la navegación usa `#hash`.

## Dónde está publicada

<https://volleyscore-studio.vercel.app>, proyecto `volleyscore-studio` del equipo `rotamos`.

## Congelada

La web sigue publicada como estaba el 2026-12-08, pero ya no recibe cambios: lo nuevo va a la aplicación de Windows. `vercel.json` desactiva los despliegues automáticos (`git.deploymentEnabled`), así que ni las fusiones ni los PR publican nada.

## Publicar

Solo si se descongela: con `deploymentEnabled`, cada fusión en `main` publica en producción y cada PR obtiene una vista previa.

Para conectarlo (**Settings** → **Git**), la aplicación de Vercel necesita acceso a `oianer/marcadorVoleibol` en GitHub; si solo está autorizada sobre repositorios concretos, hay que añadirlo.

### A mano

Si hace falta publicar sin pasar por GitHub: con la sesión iniciada (`npx vercel login`), desde la raíz del repositorio y con `main` actualizado:

```bash
npx vercel link --project volleyscore-studio --scope rotamos   # solo la primera vez
npx vercel deploy --prod --scope rotamos
```

Se sube la carpeta local, también lo que esté sin confirmar. `link` crea un `.env.local` que no hace falta.

## Comprobar

Abrir la URL pública y:

1. Crear un proyecto, o importar [`fixtures/match.zip`](../fixtures/match.zip).
2. En **Exportación**, descargar el ZIP.
3. Recargar la página: el proyecto sigue ahí.

Cada dirección guarda sus propios proyectos: los de una vista previa o de `localhost` no aparecen en producción. Para pasarlos de una a otra, exportar e importar.

## Volver atrás

En Vercel, **Deployments** → el despliegue anterior → **⋯** → **Promote to Production** (o **Instant Rollback**).
