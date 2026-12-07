# Tipografías

Lista cerrada de fuentes del marcador. La web y el renderer de Python usan estos mismos archivos y no cargan fuentes del sistema. Son TTF estáticos en pesos normal (400) y negrita (700), con soporte de Ñ y vocales con tilde.

Todas se distribuyen sin modificar bajo la licencia SIL Open Font License 1.1; el texto de cada una está en su `OFL.txt`.

| Familia | Carpeta | Origen |
|---|---|---|
| Inter 4.1 | `inter/` | Versión 4.1 de https://github.com/rsms/inter (`extras/ttf/`) |
| Oswald | `oswald/` | https://github.com/googlefonts/OswaldFont, commit `89795261` (`fonts/ttf/`) |
| Barlow Condensed | `barlow-condensed/` | https://github.com/google/fonts, commit `4662aa00` (`ofl/barlowcondensed/`) |
| Rajdhani | `rajdhani/` | https://github.com/google/fonts, commit `4662aa00` (`ofl/rajdhani/`) |

Roboto Condensed no está porque solo se publica como fuente variable; se ha sustituido por Rajdhani, que tiene estáticos.

Para añadir una familia: TTF estáticos 400 y 700, su `OFL.txt` y una fila en esta tabla.
