# Mensaje a Claude Design: correcciones de Fijos

> Revisado: 2026-12-27, por la cuenta de Linay. **Estado: en pausa, no se pega.** El punto 2, el logo y la fecha, se vuelve a decidir: la fecha pegada le quitaba la forma al cuadro. Fijos quedó dibujado con [su pedido](fijos-en-dos-cuadros.md) y se revisó en el lienzo: los dos cuadros, la portada, los tres niveles, los tamaños, las sumas, y pagar y deshacer en "Tócalo". Esto es lo único que cambia.
> **Se pega con** una imagen que tiene Linay: `logo-y-fecha`.

## Lo que se decidió

1. **Una compra a cuotas va en Deudas, nunca en Fijos** (regla de Linay). Se debe y tiene final. Reemplaza la parte de "pagada aparte" del [ADR 277](../DECISIONS/277-fijos-se-pagan-contandolo.md), D8, y deja una sola regla con el [243](../DECISIONS/243-cuentale-a-finko-en-cada-apartado.md) y el [244](../DECISIONS/244-compras-a-cuotas-dichas-y-a-la-vista.md). Con tarjeta de crédito sigue adentro de la tarjeta.
2. **El logo y la fecha, en una sola pieza.** Lo escogió Linay entre cinco formas: el logo arriba y la fecha pegada debajo. Pidió que la fecha no se cierre tanto abajo y que las puntas sigan la [tabla según el lugar](estilo/README.md). Se probó en 393 y 320 px, con la letra al 130 %, en oscuro y vencido.

## Qué cambia en la app, cuando se programe Fijos

- **Las compras a cuotas que ya están en Fijos** no se mueven solas ni se borran: Finko propone pasarlas, con "Deshacer". Ya existe `pasarADeudas()` y conserva lo pagado.
- **Los totales:** bajan "Falta pagar" y los conteos de Fijos, y sube "Debes en total". "Puedes gastar" y los avisos de Inicio no deben cambiar: cuentan los dos.
- **Registrar:** `anotar-fijo.js` ofrece "Aparte, al almacén, va en Fijos". Pasa a decir que va en Deudas, también al dictarlo o leer una factura.
- **La pieza del logo y la fecha** es nueva: va en Fijos y, después, en Deudas. En "Tu semana" y en Calendario el día se queda como está.

## El mensaje

```
Fijos quedó muy bien: los dos cuadros, la portada y los tres niveles se quedan como están. Corrige solo lo que sigue, en la página 5, sobre los mismos teléfonos, sin crear otros.
Es este mismo lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Lee completa la página "Contexto" antes de cambiar algo. Te adjunto una imagen con el logo y la fecha en una sola pieza: así debe quedar.
Las notas "Cambios" son mías: no las borres ni las muevas.

1. LA NEVERA SALE DE FIJOS
Una compra a cuotas se debe y tiene final: es una deuda. En Fijos solo va lo que vuelve y no se termina, como el arriendo, la luz o Netflix.
- Quita la nevera de todos los teléfonos, en claro y en oscuro, de "Tócalo" y de "Piezas de Fijos".
- Quita también lo que solo servía para ella: la hoja "La nevera, a cuotas", en "Cambiarlo"; "Una compra a cuotas: Finko pregunta", en "Crear uno"; y "Ya terminaron", al final de "Pagados". No las borres del todo: pásalas al punto 14 de "Contexto", en Deudas.
- En "Al límite", si la nevera está entre los ocho pagados, cámbiala por otro pago del mismo valor.

2. EL LOGO Y LA FECHA, EN UNA SOLA PIEZA
Hoy el cuadrito de la fecha va a la izquierda y el logo, pequeño, al lado del nombre. Ahora son una sola pieza, a la izquierda: el logo de la empresa, o el ícono de la categoría, arriba y la fecha pegada debajo, como en la imagen.
- En las listas de "Por pagar" y en "Lo que sigue": el logo mide 48 por 48; la fecha, 48 por 23, en 13 y negrita, "26 ene"; entre los dos, 2. Al lado, el nombre, el valor y un solo dato: "En 14 días", "Cada 2 meses" o "El banco lo descuenta solo". La casilla sigue a la derecha.
- En la tarjeta con botón: el logo, de 60 por 60; la fecha, de 60 por 28, en 15. Al lado, el nombre y el valor. La franja de arriba sigue.
- La fecha va en el azul claro de Fijos. Si ya venció, en rojo con la letra blanca. En "Este mes no tocan", solo con el contorno, "20 ene", y sale "Vuelve en enero".
- Las puntas siguen la misma tabla de siempre, según el lugar en la lista, y la pieza cuenta como un solo cuadro: el logo lleva las dos de arriba y la fecha, las dos de abajo. En orden (arriba izquierda, arriba derecha, abajo derecha, abajo izquierda):
  Primero: 16, 6, 9, 3. Segundo: 6, 16, 9, 9. Los del medio: 11, 11, 7, 7. Penúltimo: 16, 16, 9, 3. Último: 6, 16, 3, 9.
  Si son dos: 16, 6, 9, 3 y 6, 16, 3, 9. Si son tres, el del medio: 6, 16, 9, 3. Uno solo: 16, 6, 3, 9. En la tarjeta con botón: 18, 18, 11, 11.
- La fecha se curva menos que el logo a propósito: es más bajita y, con la misma curva, se cierra. Donde se juntan los dos, 3.
- El logo no lleva sombra sobre la fecha.
- "Pagados" no cambia: el logo solo, con la fecha debajo del nombre. Sus puntas también siguen la tabla.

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
- Regla: en una lista de pagos por hacer, el logo y la fecha son una sola pieza, con las puntas de la tabla. En "Tu semana", en Inicio, y en Calendario, el día se queda como está.
- Punto 14, en Deudas: entra la nevera de Laura, cuota 7 de 12, de $96.500, ya pagada en diciembre. Le faltan 5, que son $482.500, y "Debes en total" pasa de $6.866.000 a $7.348.500. Hay que volver a calcular el plan. Lleva la hoja de la nevera, la pregunta de cómo se paga y "Ya terminaron". Sale "La nevera, en Fijos". La fecha y el logo del banco, en una sola pieza.
- Punto 14, en Registrar: al anotar una compra a cuotas, "Aparte, al almacén" dice "Va en Deudas, con sus cuotas".
- No cambies Deudas, Registrar ni las demás ventanas ahora.

7. CÓMO REVISAR
En 320, 360, 393 y 430 px, con la letra al 130 %, en claro y en oscuro. Ninguna palabra se parte y ninguna cifra se corta. En "Tócalo": paga el arriendo, deshazlo, abre los dos cuadros y los renglones del final, y cambia a enero. Busca "nevera" y "cuota" en la página: no deben salir.

8. AL TERMINAR
Deja el rótulo "Por aprobar". Actualiza "Contexto". Dime en una lista corta y numerada qué cambiaste y qué se repite. Detente ahí.
```
