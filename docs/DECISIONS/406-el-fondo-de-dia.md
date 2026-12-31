# ADR 406: El fondo de día, crema con durazno

- **Fecha:** 2026-12-31
- **Estado:** Vigente. Esteban pidió publicarlo el 2026-12-31 (SW v1196). Cambia el [ADR 360](360-el-fondo-verde-claro-y-los-botones-que-flotan.md) D1. Lo demás del 360 sigue.
- **Alcance:** el teléfono, en el tema claro y en los tres niveles. El computador, el niño y el tema oscuro ([405](405-el-tema-oscuro-azul-y-piedra.md)) no cambian.

## Contexto

Al diseñar Mis cuentas, el verde muy claro no combinaba con el jean ni con el cuero. Esteban probó cremas y duraznos en esa sección y en la calculadora, escogió la mezcla de los dos y después pidió: "aplica el fondo claro elegido en todo". Se escogió de día: la luz nocturna del computador había cambiado los colores la noche anterior.

## Decisión

- **D1. Un solo fondo de día en toda la app: `#eed8ba`,** parejo, con luz arriba y un grano apenas visible, en la página y en las ventanas.
- **D2. Lo que era blanco sobre ese fondo va en marfil, `#fffaf3`:** tarjetas, casillas y listas. La sombra pasa de verde a café.
- **D3. No cambian** la parte de arriba de cada apartado, la barra de abajo, el +, los botones, los colores de cada sección, los paisajes ni la factura.
- **D4. La calculadora lleva el mismo fondo,** sin dorado y con la separación verde del 405 D3 ([valores](../relevo/teclado-fondo-de-dia/README.md)).
- **D5. Los textos se oscurecen un poco** para seguir en 7 a 1.

## Alternativas rechazadas

- **Dejar verde lo demás:** Mis cuentas y la calculadora parecerían de otra app.
- **La crema sola (`#e2dac6`) o el durazno solo:** la primera se veía apagada y el segundo competía con los botones.

## Consecuencias

- Vive en `styles/claro.css`: una pantalla nueva lo recibe sola. También lo que era plata: las teclas de la calculadora y los botones secundarios van en marfil y crema.
- Un color nuevo se mide contra `#eed8ba` (`tests/unit/portadas.test.js`).
- Los apartados de tono café (Movimientos y Ajustes) resaltan menos sobre este fondo: se revisan en su turno.
