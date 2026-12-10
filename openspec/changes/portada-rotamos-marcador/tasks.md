# Tasks

## 1. Nombre y marca Rotamos

- [x] 1.1 Generar desde `assets/IconoRotamos.png` el favicon y el icono de acceso directo en PNG (`web/public/`) y el `.ico` (`renderer/bundle/`), cuadrados y sin deformar; verificar abriendo cada imagen
- [x] 1.2 Enlazar el favicon en `index.html` con rutas relativas y poner el título «Marcador»; verificar el icono en la pestaña con `npm run dev` y que los archivos salen en `web/dist` al compilar
- [x] 1.3 Cabecera con el logotipo sobre círculo claro y «Marcador» como enlace al inicio, sin el botón «Inicio»; cambiar `APP_NAME` y revisar los mensajes que remiten a «Inicio»; verificar desde una sección de un proyecto y a 400 px de ancho
- [x] 1.4 Cambiar a «Marcador» los textos visibles de `renderer/` (título, diálogos, errores, `LEEME.txt`) sin tocar nombres de archivos ni carpetas; actualizar `README.md`; verificar con `pytest` y buscando «VolleyScore» que solo quedan identificadores
- [x] 1.5 Pasar el `.ico` a PyInstaller en `build.ps1`; verificar con `build.ps1` y `smoke-test.ps1`, el icono en el Explorador, la ventana y la barra de tareas, y que se ven los proyectos que ya había

## 2. Portada y partidos disputados

- [ ] 2.1 Añadir la ruta `#/disputado`; verificar con las pruebas de `routes.test.ts`
- [ ] 2.2 Pantalla de partidos disputados con los tres botones desplegables (nuevo; ZIP y código; lista), portada del `.exe`; al crear varios proyectos por código se despliega la lista; verificar a mano cada escenario de «Pantalla de partidos disputados» y que ZIP, duplicar, exportar y eliminar siguen funcionando
- [ ] 2.3 Portada de la web con los tres botones y el desplegable de «Seguir un partido», con la versión al pie; verificar con `npm run dev` seguir un código y volver atrás desde cada destino
- [ ] 2.4 Mover los partidos anotados en el dispositivo a la pantalla de anotar y quitar de ella «‹ Inicio»; verificar continuar y eliminar uno, y la pantalla sin ninguno
- [ ] 2.5 Revisar la web a 400 px de ancho, sin desplazamiento horizontal, y regenerar el `.exe` para comprobar que su portada es la de disputados; verificar con `npm test`, `npm run lint`, `npm run build` y `smoke-test.ps1`

## Workflow follow-up

- Archivar el cambio cuando las incidencias estén fusionadas.
- Publicar la versión nueva del `.exe` cuando la persona usuaria lo pida.
