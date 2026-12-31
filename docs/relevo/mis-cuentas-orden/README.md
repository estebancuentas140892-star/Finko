# El orden de Mis cuentas

> **Para qué sirve este archivo:** cómo se ordena y se ve la sección, según lo que escogió Esteban el 2026-12-30 y el 31. Escogido no es aprobado: nada está programado.

**Escogido** (se ve en [`orden.js`](orden.js), que usa [`cobros-diseno`](../cobros-diseno/)):

- **La parte de arriba es un jean** con dos bolsillos, "Cuentas" y "Crédito". El que se ve está abierto, con la billetera adentro; el otro, cerrado con solapa y botón de cobre. Sin tarjetas de crédito, el jean va liso.
- **La billetera:** el cuero café rodea las tarjetas, sin puntadas, porque parecía jean. Lleva un surco y el borde oscuro.
- **Pestañas de cuero "Ahorros" y "Corrientes",** solo si tiene de las dos. Con un solo tipo no salen. Las billeteras digitales van con las de ahorros, y Efectivo se ve en las dos.
- **Los botones en espejo:** Transferir y Retirar, Pagar deuda y Ver compras. El ícono, a la misma distancia de su borde; el texto, centrado en su lado.
- **El sueldo:** correa azul con taches, título y valor grabados. Debajo, los días sueltos empiezan en hoy y el pago se acerca. **Antes, el día de pago es una pila pequeña de nuestros billetes, uno sobre otro, sin fecha. Ese día, la correa se abre y el billete sale de ella, como de un cajero** (2026-12-31).
- **El billete con aspecto de verdad,** detrás del cuero, y uno para cada valor. No dice qué billetes lleva la persona, solo cuánto:

| Efectivo | Billete | Color |
|---|---|---|
| Menos de $10.000 | La ballena del Pacífico | azul |
| De $10.000 a $19.999 | La rama de café | rosado |
| De $20.000 a $49.999 | El sombrero vueltiao | naranja |
| De $50.000 a $99.999 | La orquídea | morado |
| $100.000 o más | Las palmas del Cocora | verde |
| Nada | Ninguno: se ve el forro vacío | cuero |

**Falta escoger:** los íconos de Ahorros y Corrientes. Hoy van sin íconos ([`iconos.mjs`](iconos.mjs)).

**Falta su visto** de los cinco billetes.

**Descartado:** arriba, el cuero azul o café, el paisaje, el estuche de monedas y el cajero. Para señalar el bolsillo, el parche, la marquilla y la placa. En el sueldo, el gancho dorado, los billetes en abanico, la fecha sobre los billetes, la billetera pequeña, el bolsillo, el carriel, el sobre, el almanaque, las monedas, el camino del mes y la línea amarilla. En los íconos, marranito, libreta, mata, mochila, tienda y celular. Los nombres "Lo tuyo", "Débito" y "Prestado".

**Siguiente paso:** esperar que lo revise en el lienzo (tablero `Q-orden`) y diga "aprobado".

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

Pedido por Esteban el 2026-12-31: consultar qué día le pagaron y guardar la foto de la consignación. **Falta que escoja** cómo se ve en la sección (`llegado()` en `orden.js`: día por día, los últimos o barras) y su visto al historial (ventanas `H-*`).

- **Descartado, 2026-12-31:** la lista blanca debajo del sueldo. Parecía parte del ingreso fijo y no iba con el jean ni el cuero. Falta que escoja entre un tercer bolsillo, "Me llegó", una carpeta de cuero y un bolsillo abajo (`est` en `llegado()`).
- Para quien se rebusca, y para quien tiene sueldo y un extra. Se llena solo con el + y el sueldo confirmado; no se anota dos veces. Movimientos lee lo mismo.
- Busca por quién pagó o por qué, en todos los meses, y suma lo encontrado. Una cámara señala los que tienen foto.
- Cada ingreso abre su factura, con "Agregar la foto". Usa el almacén de documentos del teléfono (ADR 232) y lo planeado en el PR 122 (ADR 296): la foto no va a la nube ni a la copia de seguridad.

## Los avisos y las esquinas, los últimos

Esteban vio el 2026-12-31 un aviso anterior. Ahora salen de la rama del PR 309, que no está en la app: el aviso del [ADR 391](../../DECISIONS/391-el-aviso-del-color-del-lugar.md) (D6 a D9) y la X en la esquina (394 D21). Volver es la esquina de enfrente. Un traslado entre dos cuentas va en verde.

**Para tomar las fotos,** correr `tablero.mjs` desde una copia con esa rama unida, hasta que se publique.

## El fondo de día, crema con durazno

Escogido por Esteban el 2026-12-31, 9:22 a. m., sin la luz nocturna del computador y viéndolo junto a los otros: `#eed8ba`, la mitad entre la crema `#e2dac6` y el durazno `#fbdaaf`. Reemplaza el verde de la app (`#e2e9df`). **Falta su visto.**

- Las casillas pasan a marfil (`#fffaf3`). Bancos, billetes, jean y cuero no cambian. La franja verde `#a9d3a0` entre las dos partes se queda.
- Está en `orden.js` y en los siete cuadros de Mis cuentas del lienzo.
- **La calculadora** lleva el mismo fondo, sin dorado ([valores](../teclado-fondo-de-dia/README.md)). Las demás ventanas siguen en verde.
- **Descartado:** verde, guayaba, crema sola, durazno solo y cremas más oscuras.

## Mover, repartir, corregir y dejar de usar

Dibujado el 2026-12-31, propone Claude. **Falta su visto.** Ventanas `T-*`, `R-*`, `K-*` y `E-*`.

- **Transferir** pregunta qué hizo con el dinero: otra cuenta, un pago o un préstamo. **Retirar** pregunta si el cajero cobró. Cuánto y a dónde, en Registrar (PR 281). Si no alcanza, ofrece pasar lo que hay.
- **Avanzado** suma dos líneas al final: cómo se reparte su dinero y lo que le cobraron en el año, solo con lo que anotó.
- **Repartir** se ofrece en el aviso, al confirmar el sueldo. Viene hecho: pagos del mes, lo que guarda y lo que queda para gastar. Solo cambia lo que guarda y para qué. Si no alcanza, no sugiere guardar: lleva a ordenar los pagos. Reemplaza "Distribuir mi ingreso". Finko no mueve el dinero del banco.
- **Corregir el saldo:** el lápiz junto al valor. Si sabe qué pasó, queda anotado; si no, se corrige y ya.
- **"Ya no la uso"** reemplaza "Archivar", en "Mi cuenta". Si la cuenta tiene dinero, pregunta qué pasó con él. Al pie dice cuántas ya no usa, para volver a usarlas.
- **Sin cuentas:** la billetera vacía y un solo botón, que abre "¿Dónde tienes tu dinero?".
