# Guía de uso

Para poner el marcador en el vídeo de un partido se usan dos programas:

1. **VolleyScore Studio**, una web: anotas lo que pasa en el partido, con el momento del vídeo en que pasa, diseñas el marcador y descargas un ZIP.
2. **VolleyScore Renderer**, un programa de Windows: junta ese ZIP con tu vídeo.

El vídeo no se sube a ningún sitio: la web no lo necesita y el programa trabaja en tu ordenador. El vídeo original no se modifica.

Si algo no va como esperas, mira [problemas frecuentes](problemas-frecuentes.md).

## 1. Anotar el partido en VolleyScore Studio

Abre <https://volleyscore-studio.vercel.app> y ten el vídeo a mano en tu reproductor habitual.

### Crear el proyecto

En **Nuevo proyecto**, escribe el **Nombre del partido** (da nombre a los archivos) y pulsa **Crear proyecto**.

Cada archivo de vídeo necesita su proyecto. Si el partido está grabado en varios, crea uno, usa **Duplicar** en la pantalla de inicio para los demás y ajusta en **Sets** desde qué marcador empieza cada uno.

### Partido, equipos y sets

- **Partido**: elige el **Formato**, al mejor de 3 o de 5 sets. La **Duración del vídeo** es opcional y sirve para avisar de tiempos que se salen de él.
- **Equipos**: **Nombre**, **Abreviatura**, colores y escudo (PNG, JPEG, WebP o SVG, hasta 10 MB) de cada uno. El marcador muestra el **Nombre corto** si lo rellenas; si no, el nombre en el formato horizontal y la abreviatura en el compacto.
- **Sets**: normalmente no hay que tocar nada. Cambia el **Estado inicial** si el vídeo empieza con el partido ya en marcha, y las **Reglas de cada set** si tu competición usa otras.

Todo se guarda solo, según lo escribes.

### Anotar en **Marcador**

El **Tiempo del vídeo** es el que marca tu reproductor en ese momento. Se puede escribir sin signos: `1830` es 18:30 y `11830` es 1:18:30. También `18:30` o `1:18:30.250`.

1. Busca en el vídeo el comienzo del primer set y escribe su tiempo.
2. Elige quién saca y pulsa **Empezar el set 1**.
3. Por cada punto, escribe el tiempo y pulsa **A** o **B** (o el botón **Punto** del equipo). El saque cambia solo.
4. Cuando un equipo gana el set, se cierra solo y la pantalla lo avisa. Escribe el tiempo en que empieza el siguiente, elige quién saca y pulsa **Empezar el set 2**. Si el último punto estaba mal, **Deshacer** reabre el set.

Otras teclas: **Z** deshace, **Y** rehace, **S** cambia el saque y **C** inicia o pausa el cronómetro. Se pueden cambiar en **Atajos de teclado**.

Si prefieres no escribir cada tiempo, usa el **Cronómetro manual**: ajústalo al tiempo del vídeo, dale a la vez que al reproductor y anota con el campo de tiempo vacío. No está conectado al reproductor: si pausas uno, pausa el otro.

Si te equivocas en el marcador, **Corregir el marcador** lo pone como indiques a partir de ese momento.

### Revisar en **Cronología**

Aquí están todos los eventos. Puedes editarlos, insertar los que falten, borrarlos y cambiar su orden.

- Las filas con ⚠ explican qué les pasa. No se puede generar el vídeo con eventos **sin tiempo**, con tiempo negativo o con uno anterior al del evento que les precede.
- Si todo va adelantado o atrasado (por ejemplo, el cronómetro empezó tarde), usa **Desplazar (segundos)**: `1,5` retrasa segundo y medio, `-2` adelanta dos.

### Diseñar en **Diseño**

La vista previa enseña el marcador mientras eliges formato (horizontal o compacto), qué se muestra, colores, tipografía, tamaños, posición y escala. Puedes guardar varios diseños; se usa el que figure en **Diseño en uso**.

En **Cuándo se ve** se decide si el marcador aparece con el primer set o desde el principio del vídeo, y si desaparece antes de que acabe.

### Descargar el ZIP en **Exportación**

Pulsa **Exportar ZIP**. Si el botón dice **Exportar de todos modos**, encima se explica qué falta: ese ZIP sirve de copia de seguridad, pero no para generar el vídeo.

Los proyectos se guardan **en ese navegador y en ese ordenador**. Exporta el ZIP para tener copia o para seguir en otro sitio: se recupera con **Importar un proyecto**.

## 2. Generar el vídeo con VolleyScore Renderer

Necesitas Windows 10 u 11 de 64 bits. No hay que instalar Python ni FFmpeg.

### Descargarlo

1. En la [página de versiones](https://github.com/oianer/marcador/releases), descarga `VolleyScore-Renderer-…-windows-x64.zip`. El repositorio es privado: hace falta una cuenta de GitHub con acceso, o que alguien que lo tenga te pase el ZIP.
2. Haz clic derecho sobre él y elige **Extraer todo**. No abras el programa desde dentro del ZIP.
3. Abre `VolleyScore Renderer.exe`. La primera vez Windows puede [avisar de que no lo conoce](problemas-frecuentes.md#windows-protegió-su-pc).

### Usarlo

1. En **Archivos**, elige el **Proyecto (ZIP)** y el **Vídeo**. La **Carpeta de destino** es la del vídeo, salvo que elijas otra.
2. En **Qué generar**:
   - **Vídeo final (MP4)**: tu vídeo con el marcador puesto. Es lo habitual.
   - **Overlay transparente (MOV)**: solo el marcador, para montarlo tú en un editor de vídeo. [Ocupa mucho](problemas-frecuentes.md#cuánto-ocupa) y [tarda más que el MP4](problemas-frecuentes.md#cuánto-tarda).
   - **Ambos**.
3. En **Calidad del vídeo final**, deja **Equilibrada** salvo que tengas prisa (**Rápida**) o quieras la mejor (**Alta**).
4. Pulsa **Generar**. Si hay algo que debas saber antes, como que falta espacio, se pregunta si quieres continuar.

La ventana muestra el avance y el tiempo que queda. Se puede cancelar. Al terminar, **Abrir carpeta** lleva a los archivos, que se llaman como el partido con ` - marcador` al final.

Antes de generar un partido entero, merece la pena abrir el resultado y comprobar varios puntos repartidos: el principio, la mitad y el final.
