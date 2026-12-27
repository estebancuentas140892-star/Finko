# Mensaje a Claude Design: correcciones de Fijos

> Revisado: 2026-12-27, por la cuenta de Linay. **Estado: en espera, no se pega todavía.** Fijos quedó dibujado con [su pedido](fijos-en-dos-cuadros.md) y se revisó en el lienzo: los dos cuadros, la portada, los tres niveles, los tamaños, las sumas, y pagar y deshacer en "Tócalo". Esto es lo único que cambia.
> **Falta** el punto 2, el logo y la fecha.

## Lo que se decidió

1. **Una compra a cuotas va en Deudas, nunca en Fijos** (regla de Linay). Se debe y tiene final. Reemplaza la parte de "pagada aparte" del [ADR 277](../DECISIONS/277-fijos-se-pagan-contandolo.md), D8, y deja una sola regla con el [243](../DECISIONS/243-cuentale-a-finko-en-cada-apartado.md) y el [244](../DECISIONS/244-compras-a-cuotas-dichas-y-a-la-vista.md). Con tarjeta de crédito sigue adentro de la tarjeta.
2. **El logo y la fecha: por escoger.** Linay vio dos formas (el logo solo con la fecha en palabras, y los dos cuadros juntos) y no quedó conforme con ninguna. También pidió respetar las puntas según el lugar ([DISENO](../DISENO.md), sección 5). Se le mostraron tres nuevas: una sola pieza, el día en una plaquita y como en Día a día (la recomendada). Con lo que escoja se escribe el punto 2 del mensaje.

## Qué cambia en la app, cuando se programe Fijos

- **Las compras a cuotas que ya están en Fijos** no se mueven solas ni se borran: Finko propone pasarlas, con "Deshacer". Ya existe `pasarADeudas()` y conserva lo pagado.
- **Los totales:** bajan "Falta pagar" y los conteos de Fijos, y sube "Debes en total". "Puedes gastar" y los avisos de Inicio no deben cambiar: cuentan los dos.
- **Registrar:** `anotar-fijo.js` ofrece "Aparte, al almacén, va en Fijos". Pasa a decir que va en Deudas, también al dictarlo o leer una factura.
- **La forma del logo y la fecha,** cuando se escoja, va igual en Deudas.

## El mensaje

```
Fijos quedó muy bien: los dos cuadros, la portada y los tres niveles se quedan como están. Corrige solo lo que sigue, en la página 5, sobre los mismos teléfonos, sin crear otros.
Es este mismo lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Lee completa la página "Contexto" antes de cambiar algo.
Las notas "Cambios" son mías: no las borres ni las muevas.

1. LA NEVERA SALE DE FIJOS
Una compra a cuotas se debe y tiene final: es una deuda. En Fijos solo va lo que vuelve y no se termina, como el arriendo, la luz o Netflix.
- Quita la nevera de todos los teléfonos, en claro y en oscuro, de "Tócalo" y de "Piezas de Fijos".
- Quita también lo que solo servía para ella: la hoja "La nevera, a cuotas", en "Cambiarlo"; "Una compra a cuotas: Finko pregunta", en "Crear uno"; y "Ya terminaron", al final de "Pagados". No las borres del todo: pásalas al punto 14 de "Contexto", en Deudas.
- En "Al límite", si la nevera está entre los ocho pagados, cámbiala por otro pago del mismo valor.

2. EL LOGO Y LA FECHA
(Falta: Linay está escogiendo la forma.)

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
- Punto 14, en Deudas: entra la nevera de Laura, cuota 7 de 12, de $96.500, ya pagada en diciembre. Le faltan 5, que son $482.500, y "Debes en total" pasa de $6.866.000 a $7.348.500. Hay que volver a calcular el plan. Lleva la hoja de la nevera, la pregunta de cómo se paga y "Ya terminaron". Sale "La nevera, en Fijos".
- Punto 14, en Registrar: al anotar una compra a cuotas, "Aparte, al almacén" dice "Va en Deudas, con sus cuotas".
- No cambies Deudas, Registrar ni las demás ventanas ahora.

7. CÓMO REVISAR
En 320, 360, 393 y 430 px, con la letra al 130 %, en claro y en oscuro. Ninguna palabra se parte y ninguna cifra se corta. En "Tócalo": paga el arriendo, deshazlo, abre los dos cuadros y los renglones del final, y cambia a enero. Busca "nevera" y "cuota" en la página: no deben salir.

8. AL TERMINAR
Deja el rótulo "Por aprobar". Actualiza "Contexto". Dime en una lista corta y numerada qué cambiaste y qué se repite. Detente ahí.
```
