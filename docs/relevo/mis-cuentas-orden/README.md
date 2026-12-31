# El orden de Mis cuentas

> **Para qué sirve este archivo:** cómo se ordena y se ve la sección, según lo que escogió Esteban el 2026-12-30 y el 31. Escogido no es aprobado: nada está programado. **En pausa** (Esteban, 2026-12-31): la revisa cuando termine Primera impresión.

**Escogido** (se ve en [`orden.js`](orden.js), que usa [`cobros-diseno`](../cobros-diseno/)):

- **La parte de arriba es un jean** con tres bolsillos, "Cuentas", "Crédito" y "Me llegó". El que se ve está abierto; los otros, cerrados con solapa y botón de cobre. "Crédito" sale si tiene tarjetas, y "Me llegó", con su primer ingreso. Con uno solo, el jean va liso.
- **La billetera:** el cuero café rodea las tarjetas, sin puntadas, porque parecía jean. Lleva un surco y el borde oscuro.
- **Pestañas de cuero "Ahorros" y "Corrientes",** solo si tiene de las dos. Con un solo tipo no salen. Las billeteras digitales van con las de ahorros, y Efectivo se ve en las dos.
- **Los botones en espejo:** Transferir y Retirar, Pagar deuda y Ver compras. El ícono, a la misma distancia de su borde; el texto, centrado en su lado.
- **El sueldo:** correa azul con taches, título y valor grabados. Debajo, los días sueltos empiezan en hoy y el pago se acerca. **Antes, el día de pago es una pila pequeña de nuestros billetes, sin fecha, con la regla de abajo. Ese día, la correa se abre y el billete sale de ella, como de un cajero** (2026-12-31).
- **El billete con aspecto de verdad,** detrás del cuero, y uno para cada valor. No dice qué billetes lleva la persona, solo cuánto:

| Efectivo | Billete | Color |
|---|---|---|
| Menos de $10.000 | La ballena del Pacífico | azul |
| De $10.000 a $19.999 | La rama de café | rosado |
| De $20.000 a $49.999 | El sombrero vueltiao | naranja |
| De $50.000 a $99.999 | La orquídea | morado |
| $100.000 o más | Las palmas del Cocora | verde |
| $0 | Ninguno: el renglón de Efectivo no sale | |

**El billete es solo el efectivo** (Esteban, 2026-12-31). Con $0 y alguna cuenta, desaparece el renglón y solo se ven las tarjetas, sin "No llevas nada encima"; del bolsillo "Cuentas" asoman esas tarjetas. Sin cuentas ni efectivo sale "Tu billetera está vacía", con "Poner mi primera cuenta".

**Cómo se anota el efectivo si no está el renglón:** con "Retirar", con el + y "Me llegó dinero", o con el + y "Una cuenta o tarjeta". Al tener más de $0, el billete vuelve solo. **Propuesta de Claude, sin respuesta:** que esa última opción diga "Banco, efectivo o tarjeta", porque hoy dice "Banco, billetera o crédito" y no se sabe que sirve para el efectivo; si ya lo tenía en $0, pregunta "¿Cuánto llevas?" y no crea otro.

**Cuántos billetes salen** en el sueldo y en cada día de "Me llegó" (Esteban, 2026-12-31): entre más dinero, más billetes. Adelante, el que corresponde al valor según la tabla; detrás, los de menor valor, cada uno de otro color. Uno; dos desde $50.000; tres desde $100.000; cuatro desde $500.000; cinco desde $1.000.000. Los cortes los propuso Claude. Está en `billetico()`.

**La correa va separada de la billetera** (Esteban, 2026-12-31).

**Falta escoger:** los íconos de Ahorros y Corrientes. Hoy van sin íconos ([`iconos.mjs`](iconos.mjs)).

**Falta su visto** de los cinco billetes.

**Descartado el billete único** (Esteban, 2026-12-31): el verde con sombrero, medallón y cinta tricolor, igual para cualquier valor. Lo reemplazan los cinco de la tabla. El sombrero sigue solo en el naranja.

**Descartado:** arriba, el cuero azul o café, el paisaje, el estuche de monedas y el cajero. Para señalar el bolsillo, el parche, la marquilla y la placa. En el sueldo, el gancho dorado, los billetes en abanico, la fecha sobre los billetes, la billetera pequeña, el bolsillo, el carriel, el sobre, el almanaque, las monedas, el camino del mes y la línea amarilla. En los íconos, marranito, libreta, mata, mochila, tienda y celular. Los nombres "Lo tuyo", "Débito" y "Prestado".

**Siguiente paso, cuando Esteban retome:**

1. Que revise los ocho cuadros en el lienzo, "Otras ventanas". El de "Cuando te llega dinero" y el de "Mover, repartir, corregir y dejar de usar" son propuesta de Claude y no los ha comentado.
2. Mostrarle los íconos de Ahorros y Corrientes, y la tabla de lo que cobra cada banco ([cobros](../cobros-de-la-tarjeta.md)), que aprueba él.
3. Preguntarle si está de acuerdo con que los traslados entre cuentas propias no sumen para la renta (ADR 404, D4).
4. Con su "aprobado": ADR (el sobregiro es excepción al 163), programar, probar en los tres niveles y publicar. Ahí se corrigen BUG-069 y BUG-071, y Privacidad nombra las llaves de Bre-B y el vencimiento (PR 303).

**Propuesto por Claude, sin respuesta:**

- "Agregar cuenta" e "Ingreso fijo" salen: se crean desde el + (ADR 289 D3), cuando el + ya pida el cupo de una tarjeta y un ingreso que todavía no llega.
- "Solo informativo", que hoy sale vacío (BUG-069), se quita.
- "Repartir mi ingreso" queda adentro, al tocar el sueldo.

**Lo que queda por mirar:** con varias cuentas, la fecha del sueldo queda abajo y hay que deslizar.

## Cuando llega dinero

Pedido por Esteban el 2026-12-31. **Falta su visto.** Dibujo: `pantallas.js`, ventanas `I-*`, en [cobros-diseno](../cobros-diseno/).

- La correa se toca. Antes del pago muestra el sueldo, con "Ya me llegó" y "Cambiar estos datos". El día de pago pregunta "¿Ya te llegó el sueldo?".
- **Finko nunca suma el sueldo solo:** espera la respuesta. Con otro valor, pregunta si los próximos también serán así.
- Al confirmar suben la cuenta y el total, y la correa pasa al próximo. Se puede deshacer.
- El + de esta sección pregunta qué se anota. El valor y la cuenta se escriben en Registrar (PR 281); lo nuevo es "¿Cada cuánto te llega?" y "¿Qué día te llega?". "Solo esta vez" no crea sueldo fijo.

- **Dos ingresos fijos:** la correa muestra el que llega primero y nombra el otro. Al tocarla salen los dos.

## El historial de lo que llega

Pedido por Esteban el 2026-12-31: consultar qué día le pagaron y guardar la foto de la consignación. Dibujo: `LLEGO` en `orden.js` y ventanas `H-*`; en el lienzo, `Q-llego`. **Falta su visto.**

- **Escogido:** un bolsillo más, "Me llegó". Adentro, **semana por semana**, como la fila del sueldo: cada día de pago lleva sus billetes y el día sin pagos, ninguno. Debajo, los pagos **por renglones, sin cuadro**, con el día a la izquierda.
- **La cámara es un sticker** en su propia columna, pegada al borde derecho: el valor crece hacia la izquierda y nunca la mueve. Sin fotos en la semana, esa columna no sale (Esteban, 2026-12-31).
- **La línea de hoy,** de día en dorado oscuro (`#a86a00` a `#8f5600`) y más gruesa, porque el dorado claro no se notaba; de noche, el dorado de siempre. Igual en la fila del sueldo.
- Al tocar "Esta semana" se abre el mes; las flechas cambian de semana o de mes. Al tocar un día queda solo lo de ese día.
- **Descartado:** la lista blanca debajo del sueldo (parecía del ingreso fijo), el recibo largo (parecía una sola factura y obligaba a deslizar), el calendario en caja blanca, de cuero, de pared o cosido, las fichas blancas, un día a la vez, los recibos cortos, el billete con el signo y el día dentro del billete.
- Para quien se rebusca, y para quien tiene sueldo y un extra. Se llena solo con el + y el sueldo confirmado; no se anota dos veces. Movimientos lee lo mismo.
- Busca por quién pagó o por qué, en todos los meses, y suma lo encontrado. Una cámara señala los que tienen foto.
- Cada ingreso abre su factura, con "Agregar la foto". Usa el almacén de documentos del teléfono (ADR 232) y lo planeado en el PR 122 (ADR 296): la foto no va a la nube ni a la copia de seguridad.

## Los avisos y las esquinas, los últimos

Esteban vio el 2026-12-31 un aviso anterior. Ahora salen de la rama del PR 309, que no está en la app: el aviso del [ADR 391](../../DECISIONS/391-el-aviso-del-color-del-lugar.md) (D6 a D9) y la X en la esquina (394 D21). Volver es la esquina de enfrente. Un traslado entre dos cuentas va en verde.

**Para tomar las fotos,** correr `tablero.mjs` desde una copia con esa rama unida, hasta que se publique. Esa copia lleva también el `styles/claro.css` de `main`: si no, las ventanas que salen desde Gasté, Inicio o Deudas quedan con el verde de antes.

## El fondo de día, crema con durazno

Escogido por Esteban el 2026-12-31, 9:22 a. m., sin la luz nocturna del computador y viéndolo junto a los otros: `#eed8ba`, la mitad entre la crema `#e2dac6` y el durazno `#fbdaaf`. Reemplazó el verde de la app (`#e2e9df`). **En la app.**

- Las casillas pasan a marfil (`#fffaf3`). Bancos, billetes, jean y cuero no cambian. La separación verde (405 D3) entre las dos partes se queda.
- Está en `orden.js` y en los ocho cuadros de Mis cuentas del lienzo.
- **La calculadora** lleva el mismo fondo, sin dorado ([valores](../teclado-fondo-de-dia/README.md)). En la app desde el SW v1196 ([ADR 406](../../DECISIONS/406-el-fondo-de-dia.md)).
- **Descartado:** verde, guayaba, crema sola, durazno solo y cremas más oscuras.

## Mover, repartir, corregir y dejar de usar

Dibujado el 2026-12-31, propone Claude. **Falta su visto.** Ventanas `T-*`, `R-*`, `K-*` y `E-*`.

- **Transferir** pregunta qué hizo con el dinero: otra cuenta, un pago o un préstamo. **Retirar** pregunta si el cajero cobró. Cuánto y a dónde, en Registrar (PR 281). Si no alcanza, ofrece pasar lo que hay.
- **Avanzado** suma dos líneas al final: cómo se reparte su dinero y lo que le cobraron en el año, solo con lo que anotó.
- **Repartir** se ofrece en el aviso, al confirmar el sueldo. Viene hecho: pagos del mes, lo que guarda y lo que queda para gastar. Solo cambia lo que guarda y para qué. Si no alcanza, no sugiere guardar: lleva a ordenar los pagos. Reemplaza "Distribuir mi ingreso". Finko no mueve el dinero del banco.
- **Corregir el saldo:** el lápiz junto al valor. Si sabe qué pasó, queda anotado; si no, se corrige y ya.
- **"Ya no la uso"** reemplaza "Archivar", en "Mi cuenta". Si la cuenta tiene dinero, pregunta qué pasó con él. Al pie dice cuántas ya no usa, para volver a usarlas.
- **Sin cuentas:** la billetera vacía y un solo botón, que abre "¿Dónde tienes tu dinero?".
