# El texto de arriba en "Anota dónde está tu dinero"

> Lo pidió Esteban el 2026-12-31: el texto de arriba no está bien distribuido. **Escogió la 1, "Dos líneas"**, ese día. Ya está en el lienzo; falta su visto y ponerla en la app.
> Se borra cuando esté en la app.

## Qué se encontró

Medido en 393x873, sobre el lienzo:

- El saludo comparte fila con la flecha de volver. Queda a 15 px del borde de arriba y a 15 de la frase.
- De la frase a la oreja de Tino hay 77 px: el texto queda pegado arriba, con el vacío debajo.
- La frase deja 21 px a cada lado. Cumple los 16 de Google, pero se ve llena.
- En 320x568 y 360x640, el saludo va arriba, junto a la flecha, y la frase abajo, en el cuadro de los lugares: Tino los separa.

Las guías: [Apple](https://developer.apple.com/design/human-interface-guidelines/layout.md) pide juntar lo que va junto y separarlo con espacio. Google, [16 dp de margen](https://developer.android.com/design/ui/mobile/guides/layout-and-content/content-structure) y, en sus barras grandes, [el título en una segunda fila, debajo de la flecha](https://developer.android.com/reference/kotlin/androidx/compose/material3/LargeTopAppBar.composable).

## Las tres opciones ([imagen](opciones.webp))

En todas, la flecha va sola en su fila, y el saludo y la frase forman un solo bloque.

| Opción | Frase | Márgenes | Tino |
|---|---|---|---|
| **1. Dos líneas (escogida)** | 33 px, "Anota dónde / está tu dinero" | 92 px | 8 % más pequeño |
| 2. Una línea | 26,5 px | 29 px | igual |
| 3. A la izquierda | 32 px, dos líneas | 24 px a la izquierda | 6 % más pequeño. Cambia el ADR 400 D1 |

- **En 320x568 y 360x640,** el saludo baja al cuadro, encima de la frase, en una línea.
- **Acostado** ya va así: la flecha sola y la frase en dos líneas. No cambia.

## Qué choca

- El 2026-12-30 Astrid pidió subir el saludo a la altura de la flecha, porque sobraba espacio encima ([cuándo](../lugares-que-se-acomodan/README.md)). Las tres opciones lo bajan otra vez.
- "¿Cuánto tienes?" (PR 383) y "¿Dónde más tienes?" llevan el mismo encabezado. No se tocan acá.

## Las medidas de la escogida

En 393x873, desde arriba. La letra y Tino crecen con el ancho.

| Qué | Medida |
|---|---|
| Flecha | 66x58, sola en su fila |
| Saludo | 20 px, desde y=67 |
| Frase | 33 px, interlínea 1,14, 5 px debajo del saludo; "Anota dónde" y "está tu dinero" |
| De la frase a Tino | 22 px |
| Tino | `tino-libreta` (PR 335), 760x833; el borde del cuadro lo corta en 785. Ancho hasta 77,5 % |

- **Menos de 700 px de alto:** saludo y frase dentro del cuadro, en una línea cada uno. En 320, 17 y 22 px; en 360, 18,5 y 25. El cuadro sube 20 y 24 px.
- **Acostado:** el bloque empieza en y=62; en el pequeño, 60.

## Para seguir

1. **Ya está en el lienzo** (2026-12-31), en todos sus casos: `lugares/saludo-*`, `lugares/arreglo-*`, `tema/esquina-*`, `tema/mejoras-*`, `p9/cuadro3-*-1` y `p9/cuadro4-*-0`. Las arman `lienzo.cjs`, `pegar.py` y `otras-ventanas.py`.
2. Con su visto, cambiar [`la-referencia.jpg`](../../aprobado/la-referencia.jpg), que muestra el texto anterior, y programarla con el resto de la ventana 1.

**Con un aviso arriba** ("Quitaste Nequi"), el saludo y la frase se esconden mientras dura: el aviso tapaba solo la primera línea y la otra quedaba cortada. Lo propuso Claude; falta el visto.

**Con un nombre muy largo** (dibujado en 320x568, 360x640, 360x780, 393x873, 430x932, 780x360 y 568x320, de día y de noche, con 11, 17 y 27 letras): el saludo va en un renglón y baja hasta 14 px, con 24 px libres a cada lado (12 en la mitad de 568x320). Si ni así cabe, dice solo "¡Mucho gusto!", como en el [ADR 407](../../DECISIONS/407-decir-tu-nombre-en-la-app.md), D3. **Su renglón conserva el alto: la frase no se mueve.** Antes de corregirlo, 17 letras se cortaban en 568x320.

**Sin probar:** es un dibujo, no la app. Falta un celular de verdad.
