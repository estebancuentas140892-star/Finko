# El orden de Mis cuentas

> **Para qué sirve este archivo:** cómo se ordena la sección con las tarjetas nuevas, según lo que dijo Esteban el 2026-12-30. Sin programar y sin aprobar.

**Escogido:**

- Dos cuadros en el borde de la portada: **"Cuentas"** (con el efectivo y el ingreso) y **"Crédito"** (las tarjetas). "Prestado" se cambió por "Crédito", que es la palabra escrita en la tarjeta. Adentro sigue diciendo "Es dinero prestado: no suma arriba".
- En la billetera, el ícono de la derecha va en su borde derecho: "Ver compras" y "Retirar".
- El billete va completo y entra detrás del cuero, sin corte ni franja vacía.
- El fondo claro de la app le gusta: es suave y no molesta a la vista. Es el de hoy (ADR 360).

- **Ahorros y corriente:** en el renglón donde decía "Tus cuentas y lo que te llega" van "Cuentas de ahorros" y "Corrientes", y se toca una para ver las suyas. "Ahorro" solo se confunde con el de la barra. Las billeteras digitales van con las de ahorros, y Efectivo se ve en las dos. Solo sale cuando la persona tiene de las dos. **Le gustó la idea (2026-12-31), no el diseño.**
- **El billete con aspecto de verdad.** Le gustó mucho (2026-12-31): papel con margen, trenzas, medallón, sello, serie, hilo y doblez, con otros detrás. Guardado y afuera es el mismo. Reemplaza al del vueltiao.
- **Un billete para cada valor,** idea de Esteban (2026-12-31), y desde cierto monto, uno solo:

| Efectivo | Billete | Color |
|---|---|---|
| Menos de $10.000 | La ballena del Pacífico | azul |
| De $10.000 a $19.999 | La rama de café | rosado |
| De $20.000 a $49.999 | El sombrero vueltiao | naranja |
| De $50.000 a $99.999 | La orquídea | morado |
| $100.000 o más | Las palmas del Cocora | verde |
| Nada | Ninguno: se ve el forro vacío | cuero |

El color no avisa nada: poco efectivo no es malo. No dice qué billetes lleva la persona, solo cuánto.

- **El renglón:** pestañas de cuero que salen de la billetera (2026-12-31).

- **Corrientes** lleva el cheque firmado (2026-12-31). Pidió que los íconos se relacionen con Colombia: el borde lleva el tejido del vueltiao.

- **El primer cuadro se llama "Cuentas"** y dice "3 y efectivo" (2026-12-31). "Lo tuyo" le sonó raro. "Débito" no va: el efectivo y Nequi no son débito.
- **El sueldo se acerca a hoy** (2026-12-31): la fila empieza en hoy, cada día con su nombre y sin cuadros. Si falta mucho, unos puntos resumen los días de en medio. En la última semana, la hoja del almanaque se corre un puesto cada día. Dice "Te llega en 30 días". Descartó el sobre verde, el bolsillo, el monedero, el azul, el camino del mes, los próximos tres y el cuadro blanco: nada debe parecer un cuadro pegado.

**Falta escoger:**

1. **Los íconos de Ahorros y Corrientes.** Nada de guardar: es la cuenta de todos los días. Descartó marranito, moneda, libreta, mata, mochila tejida, tienda, celular y tarjeta débito. Ahora: sin íconos, con el nombre grabado en el cuero (recomendada), el recibo del cajero o el sombrero vueltiao ([`iconos.mjs`](iconos.mjs)).
2. **La correa que separa el sueldo.** Le gusta de cuero y con el título grabado (2026-12-31), pero no lo convence del todo. Ahora: azul con remaches (recomendada), con punta y broche, o con caída. Descartó la curva con línea dorada, las lomas, la hebilla y la que abraza la billetera.
3. **La parte de arriba.** Le gusta de cuero azul (2026-12-31), pero no lo convence del todo. **Sin línea amarilla** en el escogido. Ahora, con el azul menos fuerte y el hilo de la billetera: un solo bolsillo (recomendada), con borde café o con la trenza del vueltiao. Descartó todo de cuero café y el paisaje.

**Falta su visto** de los cinco billetes.

**Siguiente paso:** con eso escogido, pasarlo a `cobros-diseno/pantallas.js`, para que salga en todas las fotos de Mis cuentas, y montarlo en el lienzo (`Q-cuentas` y `Q-tarjeta`). En un celular de 320 px, la letra del billete hay que agrandarla: hoy baja a 11 px.

**Propuesto por Claude, sin respuesta:**

- "Agregar cuenta" e "Ingreso fijo" salen: se crean desde el + (ADR 289 D3), cuando el + ya pida el cupo de una tarjeta y un ingreso que todavía no llega.
- "Solo informativo", que hoy sale vacío (BUG-069), se quita.
- "Repartir mi ingreso" queda adentro, al tocar el sueldo.

Se rehace con [`opciones.mjs`](opciones.mjs) (`FK_SOLO=valores`, `sueldo`, `arriba`, `billete` o `credito`) y [`billetes.mjs`](../billete/billetes.mjs).
