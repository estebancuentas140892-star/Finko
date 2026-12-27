# ADR 343 - A Tino se le ven la cara y las manos

**Estado:** Aceptada (2026-12-27, SW v1129). Falta el visto del usuario en su celular.
**Fecha:** 2026-12-27
**Autores:** Linay (el error, visto en un Redmi Note 11). Claude Opus 5.6 (propuesta e implementación).
**Relación:** **cambia** la medida de Tino en el [324](324-registrar-y-la-primera-vez-como-inicio.md) (D10 y la pantalla del nombre).

---

## Contexto

En la primera vez, el cuadro de "¿Cómo te llamas?" le tapaba a Tino la boca y el cuerpo. Su tamaño salía del alto de la pantalla, sin saber cuánto medía el cuadro: con más letra, el cuadro crecía y lo tapaba.

## Decisión

- **D1. Tino mide lo que deja el cuadro.** Su ancho sale del espacio que queda, de modo que el borde del cuadro siempre cae debajo de las manos (65 % del dibujo). Nunca baja de 130 px. Rige en el nombre, en "¿Dónde tienes tu dinero?" y en Inicio sin cuentas.
- **D2. El cuadro ocupa menos:** las dos salidas van en un renglón, y el logo, en un lugar pequeño. El logo no se quita (lo pidió el usuario).
- **D3. Los bancos siguen de a tres con más letra;** pasan a dos cuando ya no caben.
- **D4. Con el teclado abierto Tino se esconde,** como antes: ahí el espacio es para escribir.
- **D5. 393 x 787 es medida fija de prueba** con la letra al 100, 115 y 130 %: es lo que deja un Redmi Note 11 con los botones de Android a la vista.

## Alternativas descartadas

- **Quitar el logo:** el usuario quiere que esté y combine con el diseño.
- **Recortar a Tino solo a la cara:** ya se descartó.

## Verificación

320 x 568, 360 x 640, 360 x 720 y 393 x 787; letra al 100, 115 y 130 %; claro y oscuro. Falta un iPhone real y el Redmi mismo.
