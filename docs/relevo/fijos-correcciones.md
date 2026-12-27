# Mensaje a Claude Design: correcciones de Fijos

> Revisado: 2026-12-27, por la cuenta de Linay. **Estado: por pegar.** Fijos quedó dibujado con [su pedido](fijos-en-dos-cuadros.md) y se revisó en el lienzo: los dos cuadros, la portada, los tres niveles, los tamaños, las sumas, y pagar y deshacer en "Tócalo". Esto es lo único que cambia.
> **Se pega con** una imagen que tiene Linay: `logo-y-fecha`. Vale la A.

## Lo que se decidió

1. **Una compra a cuotas va en Deudas, nunca en Fijos** (regla de Linay). Se debe y tiene final. Reemplaza la parte de "pagada aparte" del [ADR 277](../DECISIONS/277-fijos-se-pagan-contandolo.md), D8, y deja una sola regla con el [243](../DECISIONS/243-cuentale-a-finko-en-cada-apartado.md) y el [244](../DECISIONS/244-compras-a-cuotas-dichas-y-a-la-vista.md). Con tarjeta de crédito sigue adentro de la tarjeta.
2. **El logo solo, a la izquierda, y la fecha en palabras.** Linay propuso eso o los dos cuadros juntos, y dejó decidir según cómo se viera. Se probaron en 393 y 320 px, y con la letra al 130 %: con dos cuadros, en 320 px se parten las palabras ("Mantenimien-to") y, con letra grande, el valor se sale de su lugar.

## Qué cambia en la app, cuando se programe Fijos

- **Las compras a cuotas que ya están en Fijos** no se mueven solas ni se borran: Finko propone pasarlas, con "Deshacer". Ya existe `pasarADeudas()` y conserva lo pagado.
- **Los totales:** bajan "Falta pagar" y los conteos de Fijos, y sube "Debes en total". "Puedes gastar" y los avisos de Inicio no deben cambiar: cuentan los dos.
- **Registrar:** `anotar-fijo.js` ofrece "Aparte, al almacén, va en Fijos". Pasa a decir que va en Deudas, también al dictarlo o leer una factura.
- **La fecha en palabras** va igual en Deudas. En "Tu semana" y en Calendario el día se queda, porque ahí es lo que se busca.

## El mensaje

```
Fijos quedó muy bien: los dos cuadros, la portada y los tres niveles se quedan como están. Corrige solo lo que sigue, en la página 5, sobre los mismos teléfonos, sin crear otros.
Es este mismo lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Lee completa la página "Contexto" antes de cambiar algo. Te adjunto una imagen: compara dos formas de mostrar el logo y la fecha, y vale la A.
Las notas "Cambios" son mías: no las borres ni las muevas.

1. LA NEVERA SALE DE FIJOS
Una compra a cuotas se debe y tiene final: es una deuda. En Fijos solo va lo que vuelve y no se termina, como el arriendo, la luz o Netflix.
- Quita la nevera de todos los teléfonos, en claro y en oscuro, de "Tócalo" y de "Piezas de Fijos".
- Quita también lo que solo servía para ella: la hoja "La nevera, a cuotas", en "Cambiarlo"; "Una compra a cuotas: Finko pregunta", en "Crear uno"; y "Ya terminaron", al final de "Pagados". No las borres del todo: pásalas al punto 14 de "Contexto", en Deudas.
- En "Al límite", si la nevera está entre los ocho pagados, cámbiala por otro pago del mismo valor.

2. EL LOGO A LA IZQUIERDA Y LA FECHA EN PALABRAS
Sale el cuadrito con el día en todo Fijos. El logo de la empresa, o el ícono de la categoría, va solo a la izquierda, como ya está en "Pagados":
- En la tarjeta con botón: el logo, de 56; el nombre y, debajo, "Vence el 26 de diciembre". Después, el valor y el botón. La franja de arriba sigue: "Vence en 4 días".
- En las listas de "Por pagar": el logo, de 42; el nombre; el valor; y "Vence el 18 de enero". Si el banco lo descuenta, "Se descuenta solo el 11 de enero", en una sola frase. Sale "En 14 días". La casilla sigue a la derecha.
- En "Este mes no tocan": el logo, de 42; el nombre; "Cada 2 meses"; y "Vuelve el 20 de enero". El valor, a la derecha.
- En "Lo que sigue": lo mismo, con "Vence el 5 de enero".
- En lo vencido, la franja roja sigue, y la fecha va en rojo y en negrita: "Venció el 26 de diciembre".
- En "Al límite", las palabras no se parten. La fecha puede bajar de renglón, sin separar el día del mes.
- El orden no cambia: primero lo que vence antes.
- En la fila "Hoy", "La fecha dice qué pagar primero" pasa a "Lo que vence antes va primero".

3. EL TELÉFONO QUE FALTÓ
En "Crear uno", "El plan del celular quedó en Fijos" todavía muestra Fijos como antes. Déjalo igual a los demás: la portada, los dos cuadros con "Por pagar" abierto y la barra. Las hojas de ese grupo no cambian: van con Registrar.

4. LAS SUMAS, SIN LA NEVERA
- Diciembre: por pagar, $1.350.000 en 1 pago. Pagados, $99.000, $44.900, $120.000 y $87.300 son $351.200, en 4 pagos. "Fijos de diciembre": $1.701.200. Las hojas de la portada son 5, con 4 llenas.
- Los % de Avanzado: Gimnasio 6, Netflix 3, Internet 7 y Luz 5. El arriendo, ya pagado, 79.
- Al pagar el arriendo: 0 y 5 pagos, y Pagados suma $1.701.200. El fondo y Bancolombia quedan igual que ahora.
- "Fijos de enero": $1.763.900, en 6 y 0 pagos. Con la factura de EPM guardada: $1.807.900, en 7 y 0 pagos.
- Noviembre, en "Piezas de Fijos": $1.765.800.
- Dos vencidos: 2 y 4 pagos. Faltan $1.405.000.
- El plan del celular: 2 y 4 pagos. Faltan $1.405.000, y su hoja dice "Con este, tus fijos suman $1.756.200 en diciembre".
- "Al límite" sigue en 5 y 8 pagos.
Marta y Elena no cambian.

5. SISTEMA FINKO
Actualiza "Piezas de Fijos", "Las búsquedas que llegan a Fijos", "Movimiento de Fijos" y "Lista de revisión de Fijos" con lo de arriba. En las búsquedas, "Compra a cuotas" lleva a Deudas.

6. PARA "CONTEXTO"
- Regla: una compra a cuotas va en Deudas. Con tarjeta de crédito, adentro de la tarjeta. En Fijos, solo lo que vuelve y no se termina.
- Regla: en la lista de una sección, el logo o el ícono va solo a la izquierda y la fecha se dice en palabras. El cuadrito del día queda en "Tu semana", en Inicio, y en Calendario, porque ahí el día es lo que se busca.
- Punto 14, en Deudas: entra la nevera de Laura, cuota 7 de 12, de $96.500, ya pagada en diciembre. Le faltan 5, que son $482.500, y "Debes en total" pasa de $6.866.000 a $7.348.500. Hay que volver a calcular el plan. Lleva la hoja de la nevera, la pregunta de cómo se paga y "Ya terminaron". Sale "La nevera, en Fijos". El logo va a la izquierda, sin el cuadrito de la fecha.
- Punto 14, en Registrar: al anotar una compra a cuotas, "Aparte, al almacén" dice "Va en Deudas, con sus cuotas".
- No cambies Deudas, Registrar ni las demás ventanas ahora.

7. CÓMO REVISAR
En 320, 360, 393 y 430 px, con la letra al 130 %, en claro y en oscuro. Ninguna palabra se parte y ninguna cifra se corta. En "Tócalo": paga el arriendo, deshazlo, abre los dos cuadros y los renglones del final, y cambia a enero. Busca "nevera" y "cuota" en la página: no deben salir.

8. AL TERMINAR
Deja el rótulo "Por aprobar". Actualiza "Contexto". Dime en una lista corta y numerada qué cambiaste y qué se repite. Detente ahí.
```
