# Mensaje a Claude Design: Registrar, en una sola página

> Revisado: 2026-12-24. **Estado: dibujado y revisado el 2026-12-24.** Los dos arreglos que salieron y la forma nueva de las cuadrículas van en [`dia-a-dia.md`](dia-a-dia.md). Es la parte 3 de [`correcciones-del-lienzo.md`](correcciones-del-lienzo.md), y la reemplaza. Va después de [`una-sola-pagina.md`](una-sola-pagina.md), ya dibujado y revisado.
> **Se pega con** las imágenes `hoy-3-registrar` y `formas-de-los-iconos`. **Pegarlo no aprueba Registrar:** el usuario lo revisa cuando esté dibujado.
> **De dónde salió:** la página de Registrar tiene más de 30 tableros y más de 200 teléfonos, en el estilo anterior. Nada se pierde: lo que no lleva teléfono propio se ve en el "Tócalo" y en "Piezas de Registrar".
> **Lo que pidió el usuario al ver Inicio:** que el ícono de Calendario no termine en punta contra la esquina redonda de la tarjeta, y un diseño central cuando son tres. No le gustó todo redondo. Aprobó una forma para cada cantidad, de dos a cinco o más ([`estilo/`](estilo/README.md)). El ícono solo y el espacio de 14 son propuesta de Claude.
> **Lo que se sumó al comparar con la app:** ninguna cuenta queda en negativo, así que sale "Guardar así" ([ADR 163](../DECISIONS/163-ninguna-cuenta-por-debajo-de-cero.md)); la tarjeta de crédito no se agrega desde Deudas; y otra moneda se ofrece desde Intermedio.

```
Inicio y Primera impresión quedaron muy bien: una sola página cada una, y se entienden de una mirada. Las dos están aprobadas.

Sigue la ventana 3, Registrar, en este mismo lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Antes de cambiar algo, lee "Contexto", en Sistema Finko, sobre todo los puntos 9, 10, 12 y 14. Te adjunto dos imágenes: la app de hoy, para la fila "Hoy", y un arreglo de los íconos.

1. PRIMERO, UN ARREGLO PEQUEÑO EN INICIO
En "Por resolver", el ícono de Calendario termina en punta casi tocando la esquina redonda de la tarjeta. La imagen muestra cómo está y cómo quedaría.
Las formas dependen de cuántos íconos hay en la lista. La imagen las muestra todas:
- El primero lleva la forma del logo y el último, su espejo. Con dos, solo esos: "Ten cuidado" ya está bien.
- Tres, como aquí: el del centro, Restaurantes, en punta a la izquierda y redondo a la derecha.
- Cuatro: los dos del centro son redondos, con una sola punta, a la izquierda. La del segundo mira al de arriba, y la del tercero, al de abajo.
- Cinco o más: igual que cuatro, y los que van entre esos dos llevan las cuatro esquinas iguales y suaves: 11, la mitad entre la redonda (16) y la punta (6).
- Uno solo, como "Tu semana está lista": redondo a la izquierda, junto a la tarjeta, y en punta a la derecha.
- Si un renglón entra o sale de la lista, las formas se acomodan de nuevo. En una cuadrícula siguen como un tablero de ajedrez.
- Debajo del último ícono queda el mismo espacio que a su izquierda: 14. Hoy Calendario tiene 9.
Hazlo en "2 Inicio", sobre los mismos teléfonos: claro, oscuro, tamaños y "Tócalo". Cámbialo en el punto 9 de "Contexto" y úsalo en todas las ventanas.

2. REGISTRAR, EN UNA SOLA PÁGINA
Hoy son más de 30 tableros y más de 200 teléfonos. Quiero abrir la página y entenderla: la tabla de cinco filas del punto 12, en el estilo aprobado y con el color y el degradado de cada sección.
- La forma de usarlo, los textos y las cifras no cambian, salvo lo que pido abajo. Los mismos datos de Laura y Marta, el martes 22 de diciembre.
- Las filas de tema claro y tema oscuro llevan estos ocho grupos, con máximo cinco teléfonos cada uno:

A. El + en cada lugar: Inicio, Día a día, Fijos, Deudas y Límites.
B. Apunte rápido: el gasto vacío con su teclado; el gasto lleno con categoría; ya guardado, con "Deshacer" y "Anotar otro"; una transferencia; un préstamo.
C. Finko entiende lo que le dicen: "Almuerzo 22 mil con Nequi" en Principiante, Intermedio y Avanzado; "Pagué la luz"; "Netflix 10 dólares".
D. Con una foto o un mensaje: tomar la foto; leyendo; el gasto que leyó; el mensaje del banco; la factura de la luz en Fijos.
E. Llenar a mano, lo de cada día: Gasto, Ingreso, Entre cuentas, Pago fijo, y Deuda con un banco.
F. Llenar a mano, lo demás: Límite, Fondo, Meta, Me deben y Cuenta. Reserva e Inversión se llenan como Meta: muéstralas en el "Tócalo".
G. Lo que se toca para cambiar: ¿con qué pagaste?, ¿cuándo fue?, ¿en qué fue?, ¿cada cuánto se paga? y el interés.
H. Casos especiales: la primera vez en Día a día; seguir con lo que dejó a medias; no alcanza en esa cuenta; Finko no entendió; textos y cifras largas con la letra al 130 %.

- Fila Tamaños: "Apunte rápido" con su teclado y el + de Deudas, que tiene las palabras más largas, en 320, 360, 393 y 430 px.
- Fila Para tocar: los dos "Tócalo" que ya existen, al día.
- Lo que ya habías dibujado y falta programar se tiene que ver: el cupo de la tarjeta en Cuenta, los datos para pagar y "Se paga sola" en Deuda, "¿Ya te llegó?" en Ingreso y los meses del fondo en Fondo.
- Lo que no tiene teléfono propio, como tres gastos a la vez, un gasto repetido, los montos ocultos o una foto que no se lee, queda en el "Tócalo" o en "Piezas de Registrar". Revisa que esté ahí antes de borrar los tableros viejos.

3. EL + SOLO REGISTRA
Pagar, abonar, aportar y cobrar se hacen en cada sección.
- Fijos: salen "Pagar" y la lista de lo que falta. Queda "¿Qué quieres crear?".
- Deudas: salen "Abonar" y la lista de deudas. Queda "¿A quién le debes?", y la segunda forma dice "Foto o PDF".
- En "¿A quién le debes?" sale también "Tarjeta de crédito". Es una forma de pagar, no una deuda que se agrega: se crea en Cuenta. Quedan Banco, Almacén o tienda, Otra, y A una persona. El resto de la tarjeta llega en otro pedido: no lo dibujes ahora.
- Dentro de una deuda o de un pago fijo, el + es el de su sección, sin nada elegido.
- Metas, Reservas y Me deben abren directo lo nuevo. Salen "Dinero para una meta", "Dinero para una reserva" y "Me pagaron". Fondo queda igual, con "Guardar" y "Sacar".
- "Pagué la luz" marca ese pago fijo y no crea otro.
- "Luz 95 mil", o su factura en Fijos: "Queda su valor en Fijos, sin pagar" y, debajo, "Cuando lo pagues, lo marcas ahí". El botón dice "Guardar el valor".
- "Anotar un gasto" y "Anotar un ingreso", del "Tócalo" de Primera impresión, abren el + con esa opción ya marcada.

4. LO QUE MÁS ANOTAS
En el + de Día a día va antes de "¿Con qué pagaste?", porque ese toque ya trae la cuenta.
- Hasta tres gastos que la persona repite. Un toque llena qué fue, cuánto y con qué pagó; ella revisa y guarda.
- Se ve sin bajar la hoja, también en 360 px.
- No lleva pagos fijos ni deudas. Si todavía no repite nada, no aparece.
- "Apunte rápido" no la lleva.

5. QUÉ CORREGIR
- No alcanza en esa cuenta: quita "Guardar así". En la vida real nadie paga con dinero que no tiene, y en Finko ninguna cuenta queda en negativo. Quedan "Usar Bancolombia" y "Corregir lo que tengo".
- "Pagué en otra moneda" se ofrece desde Intermedio. En Principiante, solo a quien ya la usa. Si alguien escribe "10 dólares", Finko lo entiende en cualquier nivel.
- El interés de una deuda con un banco lleva "Al mes", ya marcada, y "Al año".
- Límite sugerido, para que ninguno nazca casi lleno: Ropa, $240.000, y Mercado de Marta, $145.000.
- Primera vez en Día a día: dice "o llénalo a mano" y nada se llama así. Que se entienda qué tocar, sin sumar un paso.
- "Finko te lo recuerda en Inicio" pasa a "Lo verás en Inicio". "Gasto sin nombre" e "Ingreso sin nombre" pasan a "Sin nombre".
- Cada dato en su línea y sin punto final, máximo dos por ficha o aviso. "En Bancolombia te quedan $2.820.000" es un solo dato.
- En 320 px, las fichas de Fijos y de Deudas van en una columna, y los días del calendario miden 44 de ancho.
- El aviso de la primera foto queda como está: dice que se envía a un servicio de inteligencia artificial.

6. CÓMO REVISAR
Claro y oscuro, en 320, 360, 393 y 430 px, y con la letra al 130 %. Ninguna palabra se parte, ninguna cifra se corta y lo que se toca mide 44 o más. Con el teclado abierto se ven el valor y "Guardar". Revisa que las sumas cuadren con Inicio, y que al guardar salga el Inicio nuevo.

7. AL TERMINAR
- Borra los tableros viejos de Registrar, y deja la página con el rótulo "Por aprobar".
- Actualiza sus piezas, su movimiento y su lista de revisión en Sistema Finko.
- En "Contexto": Registrar en el punto 13, y saca del punto 14 lo que ya aplicaste.
- Dime en una lista corta y numerada qué decidiste, qué cambia en las demás ventanas y qué se repite en otra.
Detente ahí: no empieces Día a día.
```
