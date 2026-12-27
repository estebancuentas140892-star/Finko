# ADR 318 - La barra de abajo, con los íconos llenos

**Estado:** Aceptada y en la app (2026-12-26, SW v1093). El usuario la escogió entre dos imágenes.
**Fecha:** 2026-12-26
**Autores:** Linay (los dibujos y la elección). Claude Opus 5.6 (implementación).
**Relación:** **cambia** del [307](307-la-barra-con-la-moneda-dorada.md) los dibujos del D2 y cómo se ilumina la ventana abierta del D3. **Conserva** lo demás: la forma, el verde, el metal, la marca que se desliza y la moneda. El computador y el perfil niño no cambian.

---

## Contexto

- El usuario está dibujando los íconos propios de Finko, para que la app tenga identidad ([plan](../relevo/iconos-propios.md)). Dos son de la barra: el recibo para Gastos y el frasco para Ahorro.
- Pidió que el ícono quieto siga plateado y que el de la ventana abierta quede dorado e iluminado.

## Decisión

### D1. Los cuatro son figuras llenas

Las líneas de cada dibujo son huecos de verdad: por ellos se ve la barra, no un color parecido. Quieto y abierto son el mismo dibujo.

### D2. El abierto se ilumina

La luz cae de la marca hasta el ícono y lo rodea. Llega al 24 % arriba y al 12 % alrededor, y nunca pasa del ancho de su puesto: en 320 px no se corta. El dorado conserva 3 a 1 sobre su parte iluminada.

### D3. Son los dibujos del usuario, tal como los hizo (cambió el 2026-12-26, SW v1095)

- Gastos, Ahorro e Inicio salen calcados de sus archivos, con todos sus detalles. Inicio pasa de la casa a su libreta de apuntes con una alerta.
- Primero se publicó una versión sencilla del recibo y del frasco, porque a 32 px los detalles finos se cierran. El usuario la notó enseguida: le habían cambiado su dibujo.
- **Regla:** un dibujo suyo no se simplifica ni se rehace. Si algo no se lee en pequeño, se le dice y lo ajusta él.
- Falta el de Más: siguen los tres puntos.

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| En línea, y lleno solo el abierto | Era la recomendada: el abierto resalta más. El usuario prefirió los cuatro llenos, para que sus dibujos se vean siempre igual |
| Una versión sencilla de los dibujos | Se publicó un día. El usuario quiere los suyos (D3) |
| Una luz más fuerte, como en la imagen | El 307 ya la había descartado porque molestaba. Es más clara que la de antes (10 %) y más suave que la imagen (30 %) |

## Consecuencias

- `styles/aspecto.css`, sección 4: los íconos de la barra se pintan con `fill`, no con `stroke`. Los demás íconos plateados de la app siguen en línea.
- Los tres pesan entre 5 y 11 KB en `index.html`, más que la guía de 1 KB: es lo que ocupa conservar cada detalle.

## Verificación

- `tests/unit/portadas.test.js`: el dorado sobre la barra iluminada.
- `tests/e2e/boton-central.test.js`: la marca y el dorado sobre la ventana abierta, y los cuatro dibujos.
- Mirada en 320, 393 y 430 px, en los tres niveles, en claro y oscuro.
- Falta verla en un iPhone.
