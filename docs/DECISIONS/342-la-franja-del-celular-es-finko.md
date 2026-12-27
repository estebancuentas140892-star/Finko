# ADR 342: La franja del celular es parte de Finko

- **Fecha:** 2026-12-27
- **Estado:** Vigente. Completa D11 del [ADR 098](098-finko-movil-2-primera-entrega.md) y ajusta dónde empiezan la luz del [ADR 331](331-la-parte-de-arriba-en-metal.md) y la placa del [335](335-arriba-sin-nombre-y-en-placa.md).
- **Alcance:** el teléfono, en todas las secciones y ventanas, en los dos temas. El niño conserva su fondo.

## Contexto

En Android, la franja de la hora, la señal y la batería se veía de otro color, con un corte justo debajo: tomaba el color claro de la sección, y Finko empezaba con la placa oscura o con la luz del metal. El usuario pidió que todo se vea como una misma app. El celular solo deja poner ahí un color liso.

## Decisión

- **D1. Cada pantalla tiene su `--franja`:** el tono medio de su portada, o el de su placa. Es el color de la franja y el de la primera línea de Finko.
- **D2. El degradado y la luz empiezan más abajo,** en unos 50 px. Así no se ve dónde termina el celular y empieza Finko.
- **D3. Al bajar,** cuando la portada ya no se ve, la franja toma el fondo de la pantalla. En Gastos y Ahorro la placa se queda arriba, y la franja también.
- **D4. Con una ventana encima,** la franja se oscurece lo mismo que el resto.
- **D5. En iPhone** Finko ya se dibuja debajo de la hora: la luz empieza desde el borde del celular, sin franja aparte.

## Alternativas rechazadas

- **Dejar la franja negra o verde en toda la app.** El corte se vería en casi todas las secciones.
- **Pantalla completa, sin la hora.** Se pierden la hora, la batería y los avisos.
- **Quitar la luz de arriba.** El usuario la pidió.

## Consecuencia

`ui/franja.js` se entera de los cambios de sección, tema, ventana y altura. Una ventana nueva no hace nada especial; una pantalla completa nueva lleva `con-portada` y su `--franja`.
