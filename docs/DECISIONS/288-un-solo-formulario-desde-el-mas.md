# ADR 288 - En el teléfono, el + abre todos los formularios y son uno solo

**Estado:** Aceptada y aplicada (2026-12-23, SW v1057).
**Fecha:** 2026-12-23
**Autores:** pedido directo (el botón central es el centro de todo y sirve para llenar cualquier formulario), con el lienzo de Claude Design ("Llenar a mano"). Claude Opus 5.6 (implementación).
**Relación:** en el teléfono **supera** el [148](148-el-boton-central-registra-segun-la-seccion.md) (el botón central ya no abre el alta de la sección) y **sustituye** del [275](275-una-sola-pantalla-para-anotar.md) las tejas de "O elige qué es" y el paso a los formularios de cada sección. **Precisa** el [282](282-registrar-es-la-puerta-para-contar.md) (el tipo de la sección se sugiere, no se impone) y el [277](277-fijos-se-pagan-contandolo.md) (D6: en Fijos, el + ya no abre "¿Qué pagaste?"). **Conserva** la caja, la voz, la foto y el mensaje del 275 y el computador como estaba.

---

## Contexto

El + abría una pantalla distinta en cada sección, y cada formulario tenía su orden y sus palabras. Había que aprender doce. Una deuda o un abono contados por voz terminaban en la hoja anterior.

## Decisión

### D1. El + abre siempre lo mismo

"¿Qué anotamos?": la caja con Hablar, Foto o archivo y Pegar mensaje, y debajo "Llenar a mano". Lo de la sección donde se toca va primero y en grande ("Estás en Fijos"); los de siempre, debajo; "Ver todas" muestra los doce. El nombre accesible del botón no cambia.

### D2. Un formulario para todo

El orden no cambia nunca: cuánto, qué es, los datos en fichas ya llenas, "Agregar más datos" y cómo queda. Solo cambian el color y las palabras. Lo que Finko puede saber (cuenta, fecha, categoría, banco) no se pregunta.

### D3. Cambiar no es empezar de nuevo

"Cambiar" conserva el valor, el nombre y la fecha. El nombre se vacía si pasa de una cosa a una persona: "Droguería" no es a quién se le debe.

### D4. Donde ya hay algo, se pregunta cuál de las dos

Deuda o abono, meta nueva o dinero para una, guardar o sacar del fondo, prestar o que paguen. Si no hay nada a qué abonarle, no se pregunta.

### D5. Cerrar no borra

Lo llenado queda en `config.borrador` y el + ofrece seguir. Uno solo: el siguiente lo reemplaza. No se guardan ahí la factura ni la tasa del dólar.

### D6. Avisos: uno, y solo frena lo imposible

Frenan una cuenta que no alcanza ([163](163-ninguna-cuenta-por-debajo-de-cero.md)) y un abono mayor que la deuda. Lo repetido avisa y el botón dice "Guardar otro".

### D7. Guardan las funciones de siempre

`mano-guardar.js` llama a las del dominio. Cada tipo devuelve dónde quedó y cómo deshacerlo.

## Lo que se apartó del lienzo

- "No sé cuánto debo" no está: una deuda sin saldo no sirve para el plan de Deudas.
- "Finko te avisa antes" pasó a "Lo verás en Inicio unos días antes": es lo que la app hace.
- Una meta y una reserva no piden cuenta: la app no guarda una por meta. La cuenta se elige al poner el dinero.
- La cuenta no pregunta si el dinero se puede sacar cuando se quiera.
- Los botones "Agregar" de cada sección se quedan mientras se confirma que el + los reemplaza.
- "Me pagan cada mes el 30" sigue en el formulario de ingresos que se repiten: ese dinero todavía no llegó.

## Alternativas rechazadas

- **Mejorar los doce formularios uno por uno.** Deja doce órdenes distintos.
- **Que el + abra directo el formulario de la sección.** Es más corto ahí, pero impredecible, y esconde la voz y la foto.
- **Preguntar "¿Salir sin guardar?".** Interrumpe; guardar el borrador resuelve lo mismo.

## Consecuencias

- Un tipo nuevo es una entrada en `FORMULARIOS`, su `_GUARDAR` y sus líneas en `comoQueda()`.
- Sacar del fondo es un aporte en negativo con su nota.
- Los formularios anteriores siguen vivos para el computador y para "Agregar".
