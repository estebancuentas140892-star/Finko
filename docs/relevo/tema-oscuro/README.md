# El tema oscuro, la separación y la letra

> **Para qué sirve este archivo:** que las cuentas de Astrid (PR 309) y Carlos Mario (PR 308 y 281) lleven a la app lo que Esteban aprobó el 2026-12-31. Qué se decidió y por qué: [ADR 405](../../DECISIONS/405-el-tema-oscuro-azul-y-piedra.md).
> Revisado: 2026-12-31.

**Ya en la app:** "Azul y piedra", en `styles/oscuro.css`. **Al traer `main` a tu rama** llega solo; lo de abajo es lo que falta.

## Qué toma cada PR

| PR | Qué | De dónde |
|---|---|---|
| 309, primera vez | letra, "Lo hago después", los lugares en Inicio y acostado | [`primera-impresion.css`](primera-impresion.css). La frase es "Anota dónde está tu dinero" (`_PREGUNTA`, en `lugares.js`), y en Inicio, "¿Dónde tienes tu dinero?" (405 D20) |
| 308, teclado | sin separación ni línea dorada: [borde con sombra](../franjas/README.md) | la tabla de abajo |
| 281, Registrar | [borde con sombra](../franjas/README.md) en vez de la línea dorada, y piedra de noche | [`registrar-dia.css`](registrar-dia.css) y [`registrar-noche.css`](registrar-noche.css), sobre `factura-al-final/muestra.html` |

Son hojas de muestra, con `!important`: se pasan los valores a las reglas de cada archivo, no se copian enteras.

| | De día | De noche |
|---|---|---|
| Separación, solo acostado (`--fk-saludo-hueco`, `--fk-teclas-separa`) | `#8cc08f` | `#1f6b6e` |
| Luz del borde (`--fk-teclas-luz`) | `inset 0 1.5px 0 rgb(255 255 255 / .7), 0 -3px 11px rgb(60 52 26 / .24)` | `inset 0 1.5px 0 rgb(255 255 255 / .16), 0 -2px 6px rgb(0 0 0 / .22)` |
| "Lo hago después", en franja ([405](../../DECISIONS/405-el-tema-oscuro-azul-y-piedra.md) D6) | `#e2c8a1` a `#e7cfac`, letra `#0f3d2b` | `#0d1828` a `#121f33`, letra `#eaf2ee` |

## El fondo de día, crema con durazno

[ADR 406](../../DECISIONS/406-el-fondo-de-dia.md), **en la app desde el SW v1196.** Manda sobre el verde de `registrar-dia.css` y `primera-impresion.css`. Los valores: `styles/claro.css` en `main`. En estas ramas se quitan los verdes de día propios y se toma esa hoja completa. La muestra: [`fondo-de-dia.css`](fondo-de-dia.css) y [la calculadora](../teclado-fondo-de-dia/README.md).

En el lienzo desde el 2026-12-31, en todas las pantallas de día. **Registrar** tiene solo el color cambiado sobre sus imágenes: la próxima captura sale de la muestra, y su calculadora todavía lleva la distribución anterior.

## El lienzo

Al día en Primera impresión, Inicio, Registrar, "El dato para pagar", los colores y los textos legales. Lo que se reemplazó tiene copia fuera del repositorio.

**Sin probar:** en un celular de verdad, y el contraste de lo que falta en la app.
