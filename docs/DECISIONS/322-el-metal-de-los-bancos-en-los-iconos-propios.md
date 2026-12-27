# ADR 322 - El metal de los bancos en los íconos propios, con líneas negras

**Estado:** Aceptada y en la app (2026-12-26, SW v1099). El usuario la escogió entre cuatro, sobre imágenes de la app.
**Fecha:** 2026-12-26
**Autores:** Linay (las ideas, los dibujos y la elección). Claude Opus 5.6 (implementación).
**Relación:** **cambia** el [319](319-los-iconos-propios-y-moto-aparte-de-carro.md) D1 (las líneas eran huecos) y D3 (las que esperan dibujo iban sin cuadro), y el [320](320-los-dibujos-propios-en-mas.md) D2 (plateados en oscuro). **Extiende** a los íconos propios el metal del [311](311-los-logos-parejos-y-con-brillo.md). **No toca** la barra de abajo ([318](318-la-barra-con-los-iconos-llenos.md)).

---

## Contexto

Las líneas de cada dibujo eran huecos. En oscuro se veían negras; en claro dejaban ver la tarjeta blanca, y la cara de Mascotas parecía el negativo de una foto.

## Decisión

- **D1. El cuadro lleva el metal de los bancos** en el color de su categoría: dos luces arriba y sombra abajo, con cuatro tonos de `infra/tonos.js`. Desde el SW v1100 los colores son más vivos y casi sin sombra (`tonosDeIcono()`): con los de los bancos, el dibujo se veía apagado.
- **D2. Las líneas van en negro, con un filo de luz al lado** (SW v1100): la misma línea en blanco, corrida, como grabada. Lo que el dibujo deja vacío por fuera (el pedazo suelto de la pizza, la abertura de la claqueta) sigue vacío.
- **D3. Es igual en claro y en oscuro.** Sale del tono claro de cada categoría, el de `tokens.css`. Las barras conservan su tono oscuro en el tema claro.
- **D4. En Más, igual,** con el color de cada parte.
- **D5. Las que esperan dibujo** (Antojos, Familia, Tecnología y Otros) llevan el mismo cuadro, con su figura de línea en negro.
- **D6. En un celular limitado,** una luz, una sombra y sin filo ([313](313-completo-y-sencillo.md)).
- **D7. El ojo que tapa los valores lleva un $ en lugar del iris.** Tapado, queda tachado y sin iris. El de la contraseña de la copia conserva su iris (`i-ver`): ahí no se tapa dinero.

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Fondo negro con las líneas de su color | De lejos todas se parecen, y la cara sigue como un negativo |
| Fondo plateado, como la barra | En claro el cuadro se pierde sobre la tarjeta blanca, y el color queda débil |
| El metal de su color con las líneas en plata | Mascotas sigue como un negativo |
| Líneas en un tono muy oscuro de cada color | Más suave, pero Moto, Café y Hogar pierden nitidez |
| Solo aclarar el metal, solo el color vivo, o vivo y sin reflejos | El usuario las comparó con la escogida |
| Líneas más delgadas | Se borran las cejas de Mascotas y los limpiaparabrisas del Carro |
| Luces blancas y sombras negras para todos | Ocupa menos, pero apaga los colores |

## Consecuencias

- `scripts/metal-iconos.js` escribe el cuadro de cada archivo. Se corre al cambiar un color o al llegar un dibujo.
- El cuadro es un `<pattern>` que va fuera de cada `<symbol>`: así cada ícono en pantalla son dos figuras. Con seis capas en cada uno, abrir Registrar recalculaba más de la cuenta en un celular limitado (`equipo-limitado.test.js`).
- `index.html` crece 41 KB (unos 3 KB comprimido).

## Verificación

- `tests/unit/metal-iconos.test.js`: cada dibujo con los tonos de su color y las líneas en negro.
- Mirada en 320, 360, 393 y 430 px, con la letra al 130 %, en los tres niveles, en claro y oscuro, en versión sencilla y en el computador.
- Falta verla en un iPhone.
