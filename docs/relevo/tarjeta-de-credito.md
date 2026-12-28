# Pedido a Claude Design: la tarjeta de crédito

> Revisado: 2026-12-24. **Estado: por pegar, sin dibujar.** Va después de [`correcciones-del-lienzo.md`](correcciones-del-lienzo.md), para dibujarla una sola vez con el estilo aprobado.
> **De dónde sale:** del texto original del usuario, que se había perdido y apareció el 2026-12-24. Las cifras y los casos son los suyos.
> **Al pegarlo se acepta el punto 12:** las tres soluciones que propuso Claude Design. Nadie las había confirmado.
> **Lo que se sumó:** pagar es de Deudas y de Inicio, no del + ([ADR 298](../DECISIONS/298-el-mas-solo-registra.md)); comprar después de haber pagado (BUG-043, [ADR 295](../DECISIONS/295-errores-pequenos-de-la-revision.md) D2) y no decir cuál tarjeta (BUG-057).
> **Lo que se movió:** el límite sugerido y el interés "Al año" pasaron a las correcciones, porque esas pantallas se dibujan otra vez ahí.

> **2026-12-27, ya en la app y aprobado** ([ADR 372](../DECISIONS/372-tarjetas-con-el-aspecto-de-su-banco.md)): en Mis cuentas la tarjeta lleva los colores de su banco, y guarda el corte y la cuota de manejo.

```
Vas a continuar el rediseño de Finko en este lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Lee completa la página "Contexto", en Sistema Finko, antes de cambiar algo: esas reglas y ese estilo mandan. Escríbeme en español sencillo.
Si no puedes editar este lienzo, dímelo y detente.

Quiero que la tarjeta de crédito en Finko funcione como en la vida real. Es un medio de pago, igual que Nequi o el efectivo, no una deuda que se agrega. La deuda aparece sola cuando se usa.
Hazlo en las ventanas que ya existen (Inicio, Registrar, Día a día, Fijos y Deudas), con la plantilla de "Contexto" (cuatro filas, claro y oscuro, cada teléfono una sola vez). Lo de la tarjeta entra en las páginas que ya tienen; solo si no cabe en cinco teléfonos por fila, abre una página de esa ventana, con su número. No empieces otra sección. Del + de cada sección y de "Apunte rápido", aquí solo cambia lo de la tarjeta.

1. LA REGLA
- Se crea una sola vez, desde "Cuenta" en el +.
- Aparece en "¿Con qué pagaste?" en todas partes: Día a día, Fijos, la factura, el mensaje del banco y el apunte rápido de Inicio.
- Al pagar con ella, el gasto cuenta en su categoría, tus cuentas no bajan y lo que debes sube solo.
- Pagar la tarjeta baja la cuenta y lo que debes. Las compras no se cuentan otra vez como gasto.
- El cupo nunca se suma a tu dinero disponible.

2. QUÍTALA DE "AGREGAR UNA DEUDA"
- En "¿A quién le debes?" queda: Banco, Almacén o tienda, Otra, y A una persona. Sale "Tarjeta de crédito" en el + de Deudas, en "Agregar" y en el sistema de Registrar.
- Si escribe "debo 500 mil en la Visa" y no tiene esa tarjeta en Finko, le ofrece crearla con ese valor. Si ya la tiene, le pregunta si quiere corregir lo que debe.

3. CREAR LA TARJETA
En "Cuenta", "Tarjeta de crédito". Cambia "Es dinero prestado. Queda en Deudas" por "Para pagar ahora y devolver después".
Pide:
- Banco o nombre.
- Cupo.
- Cuánto debes hoy. Puede ser $0: una tarjeta nueva no debe nada. Ya está en la app, con "No debo nada", igual que "Agregar tarjeta de crédito" en "¿De dónde salió?" (ADR 340): partir de ahí. Lo que ya debía queda en una sola línea: "Lo que ya debías".
- Día de corte y día de pago, con una línea: "Están en tu extracto". El corte y la cuota de manejo ya se pueden poner en la app: partir de ahí.
- Si debe algo, el pago mínimo del último extracto.
En "Agregar más datos": interés al mes, cuota de manejo y "Me cobra interés desde el día de la compra" (apagado; algunas tarjetas lo hacen aunque sea a una cuota).
Solo son obligatorios el nombre y el cupo. Lo que falte lo completa el extracto o se pide cuando haga falta.
En "¿Con qué pagaste?" va al final "Otra cuenta o tarjeta", para crearla ahí mismo sin perder el gasto.

4. CORTE Y PAGO: LO QUE HOY FALTA
En el lienzo solo está el día de pago. Agrega el de corte. Tarjeta Bancolombia de Laura: corte el 20, pago el 10.
- El extracto que cerró el 20 de diciembre se paga el 10 de enero: mínimo $162.000, total $722.000. Una compra de hoy, 22 de diciembre, ya no entra ahí.
- Corrige los audífonos ($120.000 a 3 cuotas): lo que debe sube a $830.000, pero el pago del 10 de enero sigue igual. La primera cuota, de $40.000, llega el 10 de febrero. Hoy el lienzo sube el mínimo de enero a $204.000 y eso no pasa.
- Haz lo mismo con el juego en dólares, el arriendo y la nevera.
- "¿En cuántas cuotas?" ya viene con 1 marcada.
- Al guardar, una línea corta: "La empiezas a pagar el 10 de febrero".
- En la tarjeta, separa "Para pagar el 10 de enero" y "Lo que va para febrero".
- Si ya pagó el extracto y vuelve a comprar, ese pago sigue hecho. La compra va para el siguiente.

5. PAGARLA
Se paga en Deudas, dentro de la tarjeta, o desde "Por resolver" de Inicio. El + no ofrece pagarla, pero si la persona escribe "pagué la tarjeta", la entiende.
Tres opciones: "Pago mínimo", "Total del extracto" y "Otro valor", hasta todo lo que debe hoy.
- El mínimo trae las cuotas del mes, los intereses y, si los hay, la cuota de manejo, el seguro y la mora.
- Mínimo: queda al día, pero sigue debiendo y paga intereses por lo que falta.
- Total del extracto: queda en cero ese extracto. Lo comprado después sigue ahí.
- Al pagar se libera cupo. Muéstralo.
- Los intereses, el seguro y la cuota de manejo sí son un gasto nuevo, porque no compraron nada. Van en "Intereses y cobros". Ejemplo: "De este pago, $12.000 son intereses y cuentan como gasto. Tus compras ya estaban contadas".
- Si no paga el mínimo a tiempo, queda vencida: en rojo en su fila y en Por resolver de Inicio.

6. DÓNDE SE VE
- En Deudas, solo si debe algo: una fila por tarjeta, con cuánto debe y qué paga este mes. Sus compras van adentro.
- Si solo tiene compras a una cuota y no paga intereses, no lleva número en el plan. Su fila dice "Págala completa el 10 de enero y no pagas intereses".
- Si queda en $0, sale de Deudas y sigue en "¿Con qué pagaste?" y con las cuentas, con todo su historial.
- Con las cuentas va en un grupo aparte, "Tarjetas de crédito": con los colores y el logo de su banco, montadas y una abierta a la vez: debes, qué pagas y qué día, cupo que te queda, fecha de corte y cuota de manejo. Así está en la app y ya lo aprobé: cópialo, no lo cambies.

7. CASOS DE LA VIDA REAL
- Avance: "Saqué 200 mil con la tarjeta". No es un gasto: Efectivo sube de $95.000 a $295.000 y lo que debe, de $710.000 a $910.000. Dice antes de guardar que cobra interés desde hoy, y deja anotar la comisión. El gasto se cuenta cuando use ese efectivo.
- Devolución: "Me devolvieron los audífonos". Baja lo que debe y el gasto sale de su categoría y de su límite. No es un ingreso. Si ya no debía nada, queda "A tu favor". También se puede desde el detalle de ese gasto.
- Cuota de manejo: en un ejemplo aparte, $24.500. El mínimo sube a $186.500.
- Un fijo que se cobra solo en la tarjeta, como una suscripción: "Se paga sola" también permite elegir la tarjeta. El día del cobro queda pagado en Fijos y sube lo que debe.
- Dos tarjetas: primero la que más usa, cada una con su banco y su cupo. Si escribe "con tarjeta de crédito" y no dice cuál, Finko muestra las dos para elegir. No escoge por la persona ni saca el dinero de una cuenta.
- Pasa el cupo: conserva "¿El valor está bien?".
- Tarjeta débito: no es esta. Pagar con débito baja la cuenta del banco.
- Mensaje o foto que dice tarjeta de crédito: ya la trae elegida.

8. TARJETAS QUE YA ESTABAN EN DEUDAS
No se pierde nada: conservan lo que deben, sus compras y sus pagos. No se borran ni se crean de nuevo.
- Si ya tiene cupo, funciona de una vez. Solo falta el día de corte.
- Si no tiene cupo, sigue en Deudas igual. Para pagar con ella, dentro de su ficha dice "Agrega el cupo para pagar con ella".
Muéstrame esos dos casos.

9. POR NIVEL
- Principiante: cuánto debe, cuánto paga y qué día, y cuánto cupo queda. Explica en una línea el mínimo, el total y el corte.
- Intermedio: también las compras a cuotas y qué trae el pago.
- Avanzado: también interés, comisión y lo que va para el próximo extracto.

10. MUÉSTRAME
Crear una tarjeta en $0 y otra que ya debe. Pagar un gasto y un fijo con ella. Elegir entre dos tarjetas. La tarjeta por dentro. Pagar el mínimo y el total. Una compra después de haber pagado. Avance, devolución y cuota de manejo. La tarjeta en $0. Los dos casos del punto 8.
Claro y oscuro, en 320, 360, 393 y 430 px, y con la letra al 130 %. Actualiza la versión para tocar y revisa que las sumas cuadren en todas las páginas donde sale la tarjeta.

11. ACTUALIZA LA PÁGINA "CONTEXTO"
- En el punto 6, "A una entidad" ya no incluye la tarjeta ni pide el cupo.
- En el punto 8, agrega la regla del punto 1 de este mensaje.

12. LOS TRES CHOQUES QUE ENCONTRASTE: USA LO QUE PROPUSISTE
- "Debes $710.000 en compras, más $12.000 de intereses", y se puede pagar hasta $722.000.
- Los intereses cuentan como gasto desde ahora. Los gastos de diciembre siguen en $1.286.700.
- Esta regla es solo para la tarjeta. La cuota de Davivienda sigue igual.

Si algo de esto choca con lo ya dibujado o ves una forma más simple, dímelo antes de dibujar.
Al terminar, dime qué decidiste y una lista numerada con lo que cambia en las demás ventanas y lo que se repite en otra. Detente ahí. Si escribo "sigue", apruebo todo: aplícalo en cada una y borra lo anterior.
```
