# Problemas frecuentes

## Windows protegió su PC

El programa no está firmado (firmarlo cuesta dinero), así que SmartScreen avisa la primera vez. Si lo has descargado de la página de versiones de este repositorio, pulsa **Más información** y después **Ejecutar de todas formas**.

Para comprobar que el ZIP no se ha alterado, compara el resultado de esta orden de PowerShell con el contenido del archivo `.sha256` publicado junto a él:

```powershell
Get-FileHash .\VolleyScore-Renderer-1.0.0-windows-x64.zip
```

Si un antivirus borra el programa o alguno de sus archivos, vuelve a extraer el ZIP completo y añade la carpeta a sus excepciones.

## El programa no arranca: «Failed to load Python DLL»

Falta la carpeta `_internal`, que tiene que estar junto a `VolleyScore Renderer.exe`. Pasa si se abre el programa desde dentro del ZIP o si se mueve solo el `.exe`. Extrae todo y, si quieres un icono en el escritorio, crea un acceso directo.

## No se encuentra FFmpeg

`ffmpeg.exe` y `ffprobe.exe` tienen que estar en la misma carpeta que `VolleyScore Renderer.exe`. Si faltan (por ejemplo, porque los ha borrado un antivirus), vuelve a extraer el ZIP completo.

## Cuánto ocupa

| Archivo | Orientación a 1080p y 30 fotogramas |
|---|---|
| MOV transparente | Unos 150 MB por minuto con el diseño inicial: unos 13 GB en 90 minutos. Cuanto más grande es el marcador, más ocupa |
| MP4 final | Depende del vídeo y de la calidad; suele parecerse al original |

En 4K o a 60 fotogramas, bastante más. Antes de empezar se calcula si cabe en la carpeta de destino, pero **con el MOV ese cálculo se queda corto**: deja libres unos 20 GB para un partido de 90 minutos. Si no caben, elige otro sitio con **Carpeta de destino** (por ejemplo, un disco externo) o genera solo el MP4.

Si el disco se llena a medias, el programa se detiene, lo explica y no deja archivos a medio hacer.

## Cuánto tarda

Depende del ordenador y del vídeo. Como referencia, para un partido de 90 minutos en un portátil con un i7 de 11.ª generación y vídeos de prueba a 1080p30:

| Qué se genera | Tiempo aproximado |
|---|---|
| MP4 en calidad **Rápida** | De 25 a 40 minutos |
| MP4 en calidad **Equilibrada** | A partir de 35 minutos |
| MP4 en calidad **Alta** | De 50 minutos a más de hora y media |
| MOV transparente | Más de dos horas |

Con **Ambos** se suman los dos. Con la grabación de una cámara real, y sobre todo en 4K, puede tardar bastante más: la ventana estima lo que queda.

Conviene dejar el ordenador enchufado y sin que entre en suspensión. Se puede seguir usando, aunque irá más lento.

## El marcador cambia antes o después de tiempo

En VolleyScore Studio, **Cronología** → **Desplazar (segundos)** mueve todos los eventos, o desde uno concreto: `2` los retrasa dos segundos y `-2` los adelanta. Después exporta otra vez el ZIP y genera de nuevo.

Comprueba también que el vídeo es el mismo sobre el que anotaste: si se ha recortado después, los tiempos cambian.

## El programa no acepta el proyecto

- **Eventos sin tiempo o desordenados**: complétalos en **Cronología** y vuelve a exportar. La pantalla **Exportación** dice cuáles faltan.
- **Todos los cambios son posteriores al final del vídeo**: seguramente no es el vídeo de ese partido. Si solo lo son algunos, se puede continuar, pero no se verán: suele pasar cuando el vídeo es solo una parte del partido. Cada archivo necesita su proyecto (ver la [guía](guia-de-uso.md#crear-el-proyecto)).

## Advertencias sobre el vídeo

Se puede continuar; avisan de lo que puede notarse en el resultado.

| Advertencia | Qué significa |
|---|---|
| Frecuencia de fotogramas variable | Típico de móviles. El MP4 la conserva; el MOV suelto tendrá frecuencia constante |
| HDR o más de 8 bits | El resultado es de 8 bits y los colores pueden cambiar |
| Entrelazado | Pueden verse líneas en los movimientos rápidos |
| Píxeles no cuadrados | El marcador puede verse estirado |

## Algo ha fallado

Pulsa **Abrir registro** en la ventana. El archivo está en `%LOCALAPPDATA%\VolleyScore Renderer\registro.txt` y contiene los detalles técnicos. Incluye las rutas de tus archivos: revísalo antes de compartirlo.

## Han desaparecido mis proyectos de la web

Se guardan en el navegador. No aparecen en otro navegador u ordenador, en una ventana privada ni después de borrar los datos del sitio. Recupéralos importando el ZIP exportado; conviene exportar después de cada partido.
