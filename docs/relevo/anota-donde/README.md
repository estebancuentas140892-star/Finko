# El texto de arriba en "Anota dónde está tu dinero"

> Lo pidió Esteban el 2026-12-31: el texto de arriba no está bien distribuido. **Propuesta: falta que escoja.** El lienzo sigue como estaba.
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
| **1. Dos líneas (recomendada)** | 33 px, "Anota dónde / está tu dinero" | 92 px | 8 % más pequeño |
| 2. Una línea | 26,5 px | 29 px | igual |
| 3. A la izquierda | 32 px, dos líneas | 24 px a la izquierda | 6 % más pequeño. Cambia el ADR 400 D1 |

- **En 320x568 y 360x640,** el saludo baja al cuadro, encima de la frase, en una línea.
- **Acostado** ya va así: la flecha sola y la frase en dos líneas. No cambia.

## Qué choca

- El 2026-12-30 Astrid pidió subir el saludo a la altura de la flecha, porque sobraba espacio encima ([cuándo](../lugares-que-se-acomodan/README.md)). Las tres opciones lo bajan otra vez.
- "¿Cuánto tienes?" (PR 383) y "¿Dónde más tienes?" llevan el mismo encabezado. No se tocan acá.

## Para seguir

1. Con la opción escogida, ponerla en el lienzo, "Ve los lugares", en todos los tamaños y de día y de noche, con el Tino que apruebe Esteban (PR 335).
2. Las imágenes salen de `preparar.py` y `hojas.cjs`, con las capturas del lienzo, el paisaje y el Tino del PR 335 (`libreta/hacer.py sin` y `solo-correa.py`), en `/tmp/a`.

**Sin probar:** es una muestra armada, no la app. Falta un nombre largo, contraste alto y un celular de verdad.
