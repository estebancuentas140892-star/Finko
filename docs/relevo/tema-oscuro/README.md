# El tema oscuro, la separación y la letra

> **Para qué sirve este archivo:** que las cuentas de Astrid (PR 309) y Carlos Mario (PR 308 y 281) lleven a la app lo que Esteban aprobó el 2026-12-31. Qué se decidió y por qué: [ADR 405](../../DECISIONS/405-el-tema-oscuro-azul-y-piedra.md).
> Revisado: 2026-12-31.

**Ya en la app:** "Azul y piedra", en `styles/oscuro.css`. **Al traer `main` a tu rama** llega solo; lo de abajo es lo que falta.

## Qué toma cada PR

| PR | Qué | De dónde |
|---|---|---|
| 309, primera vez | letra, "Lo hago después", separación, los lugares en Inicio y acostado | [`primera-impresion.css`](primera-impresion.css). La frase es "¿Dónde tienes tu dinero?" (`_PREGUNTA`, en `lugares.js`) |
| 308, teclado | la separación, y sin línea dorada | la tabla de abajo |
| 281, Registrar | la separación en vez de la línea dorada, y piedra de noche | [`registrar-dia.css`](registrar-dia.css) y [`registrar-noche.css`](registrar-noche.css), sobre `factura-al-final/muestra.html` |

Son hojas de muestra, con `!important`: se pasan los valores a las reglas de cada archivo, no se copian enteras.

| | De día | De noche |
|---|---|---|
| Separación (`--fk-saludo-hueco`, `--fk-teclas-separa`) | `#a9d3a0` | `#1f6b6e` |
| Luz del borde (`--fk-teclas-luz`) | `inset 0 2px 0 #fff, 0 -3px 11px rgb(13 60 44 / .24)` | `inset 0 1.5px 0 rgb(255 255 255 / .16), 0 -2px 6px rgb(0 0 0 / .22)` |
| "Lo hago después" | `#d3ebcb` a `#b4d9aa`, letra `#0f3d2b` | el azul de hoy, letra `#eaf2ee` |

## El lienzo

Al día en Primera impresión, Inicio, Registrar, "El dato para pagar", los colores y los textos legales. Lo que se reemplazó tiene copia fuera del repositorio.

**Sin probar:** en un celular de verdad, y el contraste de lo que falta en la app.
