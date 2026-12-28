# ADR 365: Un color, una sola idea

- **Fecha:** 2026-12-27
- **Estado:** Aceptada. El usuario escogió los tres ajustes. Falta su visto en el celular.
- **Relación:** cumple en más pantallas el [ADR 272](272-un-color-para-cada-parte.md) D2 y ajusta los colores de Deudas y Me deben. Cambia el valor de un pago del [ADR 357](357-el-tema-claro-con-luz-y-la-ventana-de-un-valor.md).

## Contexto

El usuario pidió revisar todos los colores para no confundir a nadie, sin cambiar lo que ya gusta. Se miraron 25 pantallas en claro y en oscuro, y se midió cuánto se parecen los colores, también con daltonismo. No sobran colores: en tres lugares uno solo decía dos cosas.

## Decisión

- **D1. Deudas va en vino y Me deben en violeta.** Son contrarias (lo que debes y lo que te deben) y sus portadas eran las más parecidas entre las secciones con título. Cambian la portada, el sello y el tono suave.
- **D2. Lo que se pagó en otra parte conserva el color de su parte.** Un gasto fijo era celeste en Fijos, índigo en Movimientos y rojo en Análisis. Ahora lleva el dibujo de su categoría, o el sello de Fijos si no tiene. Deudas y Me deben, igual. En Análisis la barra también toma ese color.
- **D3. Lo que falta pagar no va en verde.** En Inicio el valor de un pago lleva el color de la letra. El verde queda para lo que entra, lo que va bien y el botón que acepta.
- **D4. La regla para lo que venga.** Arriba, el color dice en qué parte estás; en el ícono, qué es; y el rojo, el ámbar y el verde solo dicen cómo va.

## Alternativas rechazadas

- **Menos colores, uno por grupo:** ya se había descartado (ADR 272): no distingue Fijos de Deudas.
- **Cambiar las categorías que se parecen con daltonismo** (Bus y Tecnología, por ejemplo): el dibujo y el nombre ya las distinguen.

## Lo que queda por fuera

- "Te faltan" conserva su valor en verde: el usuario lo escogió en esa ventana (ADR 357).
- Fondo, Reservas e Inversión tienen verdes parecidos arriba. Se separan al dibujar Ahorro.
- Metas, cuentas y ahorro siguen con el ícono sobre su color suave en las secciones sin diseño propio.
