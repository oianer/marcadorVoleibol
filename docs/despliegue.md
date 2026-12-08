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

## Alta (una sola vez)

Hacerlo con `vercel.json` ya en `main`: sin él, Vercel puede publicar tal cual los archivos del repositorio, que es privado.

1. En <https://vercel.com/new>, entrar con la cuenta de GitHub propietaria del repositorio e importar `marcador`.
2. Dejar **Root Directory** en la raíz (`./`) y no cambiar los ajustes de compilación: mandan los de `vercel.json`.
3. Pulsar **Deploy**. La rama de producción es `main`.

Si el proyecto ya existe en Vercel porque se desplegó con `npx vercel`, no se importa de nuevo: se conecta el repositorio en **Settings** → **Git**.

Desde entonces, cada fusión en `main` publica en producción y cada PR obtiene una vista previa.

## Comprobar

Abrir la URL pública y:

1. Crear un proyecto, o importar [`fixtures/match.zip`](../fixtures/match.zip).
2. En **Exportación**, descargar el ZIP.
3. Recargar la página: el proyecto sigue ahí.

Cada dirección guarda sus propios proyectos: los de una vista previa o de `localhost` no aparecen en producción. Para pasarlos de una a otra, exportar e importar.

## Volver atrás

En Vercel, **Deployments** → el despliegue anterior → **⋯** → **Promote to Production** (o **Instant Rollback**).
