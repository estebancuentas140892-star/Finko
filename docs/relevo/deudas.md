# Mensaje a Claude Design: Deudas, en una sola página, con lo fiado y el almacén

> Revisado: 2026-12-25. **Estado: guardado, no pegar todavía.** Va cuando Fijos esté en la app y Claude Design haya terminado [`igual-a-la-app.md`](igual-a-la-app.md), que ya le cuenta lo de Fijos. **Falta el punto 1:** lo que salga al revisar eso, y dos cosas de los bancos (ADR 315): donde se escoge en qué cuenta está el dinero, Efectivo va en su propia fila, entre los logos y "No está aquí"; y PayPal no pregunta por el 4x1000 ni sube de primero en "¿Cuál banco es?", porque no presta en Colombia: se queda en "8 más". Es la parte 6 de [`correcciones-del-lienzo.md`](correcciones-del-lienzo.md), y la reemplaza.
> **Se pega con** la imagen `hoy-6-deudas`. Se saca otra vez ese día, porque la de ahora lleva la barra anterior.
> **Pegarlo aprueba una propuesta de Claude:** en Intermedio y Avanzado, la lista de deudas sube y queda antes de comparar las dos formas de pagar, igual que en Principiante. Hoy hay que pasar una pantalla entera de avalancha y bola de nieve para llegar a "Tus deudas". La lista ya trae el orden: es la respuesta. La comparación es el porqué.
> **Ya aprobado por el usuario:** Banco, Almacén, Tienda y Otra, más la persona (2026-12-25): el almacén da crédito y la tienda fía. Los formularios de Almacén y de Tienda ya están dibujados en Registrar. En Principiante sale la frase "Te conviene la avalancha" y queda "Ver mi plan" ("Contexto", punto 14).
> **El banco se escoge con los más usados primero** (aprobado el 2026-12-25, [la regla](estilo/README.md#los-más-usados-primero)): los que la persona ya tiene, y "8 más". Scotiabank Colpatria no sale. Ya va en `igual-a-la-app.md`.
> **Falta también:** cambiar "Abonar" y "Pagar solo $300.000" cuando el usuario confirme [las frases que confunden](frases-que-confunden.md): Finko anota el pago, no lo hace.
> **La hoja de una deuda tapa la barra de abajo,** como las demás hojas. En la app todavía se ve la barra encima: se corrige al programar.
> **La tarjeta de crédito no entra acá:** llega con [`tarjeta-de-credito.md`](tarjeta-de-credito.md), que cambia cómo funciona. Por eso su tablero no se toca ni se borra.
> **De dónde salen las cifras:** de las cuentas de la app (`planDeDeudas()`), con los datos de Laura. El lienzo trae otras: termina en marzo, ahorra $220.000, 4 meses antes, y con $1.000.000 dice 1 mes en vez de 2.
> **Lo que se corrigió al comparar con la app:** "Llevas 14 de 30 cuotas" no va, porque Finko no sabe cuántas iban antes de anotarla ([ADR 283](../DECISIONS/283-deudas-dice-por-cual-empezar.md), alternativas). Decir "Ya pagué la cuota" se dibuja en Registrar, que es donde se dice ([298](../DECISIONS/298-el-mas-solo-registra.md) D3).
> **Al programar la lista** (`modules/dominio/compromisos/views/deudas-telefono.js`): "Agregar una deuda", al final de la lista, y las cuatro opciones de la sección vacía (`A_QUIEN`) repiten el +, así que salen ([289](../DECISIONS/289-la-seccion-no-repite-el-mas.md)). La sección vacía queda con la frase y un botón. El máximo legal solo se muestra si llegó de la fuente oficial (`usuraHoy()`).
> **Al programar lo fiado:** `deuda-personal` con la categoría `Fiado`, que ya existe. `tasaSabida()` ya le da 0 a una deuda con una persona, así que no pide interés y va al final en la avalancha y por su tamaño en la bola de nieve. Falta: su nombre ("Fiado", hoy "Le debes a una persona", en `htmlPapelDeuda()`), una fecha de pago sin cuota y que `cuotasDelMes()` la cuente al vencer, y cambiar "¿A quién le debes?" desde "Corregir" sin perder los pagos.
> **Por qué importa pasar de Almacén a Tienda:** hasta ahora "Almacén o tienda" guardaba un fiado como crédito. A esas personas les sale "Falta su interés", y "Ver mi plan" no les puede decir cuánto ahorran.

```
El lienzo quedó igual a la app, con los arreglos del punto 1.

Sigue la ventana 6, Deudas, en este mismo lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Antes de cambiar algo, lee "Contexto", en Sistema Finko, sobre todo los puntos 6, 9, 10, 11, 12 y 14. Te adjunto una imagen: la app de hoy, para la fila "Hoy".

1. LO QUE SALIÓ AL REVISAR LO ANTERIOR
(por completar)

2. DEUDAS, EN UNA SOLA PÁGINA
Responde tres preguntas, en este orden: cuánto debo, qué pago ahora y cuándo termino. Aquí se paga, se abona, se corrige y se escoge por cuál empezar. Anotar una deuda nueva es del +, y ya está en 3 Registrar.
Quiero abrir la página y entenderla: la tabla de cinco filas del punto 12, en el estilo aprobado, con el color y el degradado de Deudas y la barra de abajo nueva. Los mismos datos de Laura, el martes 22 de diciembre.
La forma de usarla y los textos no cambian, salvo lo que pido abajo. Las filas de tema claro y tema oscuro llevan estos ocho grupos:

A. Los tres niveles, con Laura: Principiante, Intermedio y Avanzado.
B. Una deuda por dentro: Davivienda en Principiante y en Avanzado; el almacén; la tienda, que es un fiado.
C. Pagar: la cuota pagada con un toque, con "Deshacer" y "¿Te cobraron más?"; "¿Te cobraron más?", con $18.500 de mora; abonar $1.000.000, que usa el fondo; pagar $428.500, "¿Qué son?"; abonarle $350.000 a su mamá, que es más de lo que le debe.
D. Qué pagar primero: "Ver mi plan" en Principiante, con la otra forma abierta; "Ver mi plan" en Avanzado; la lista en Intermedio, después de escoger la bola de nieve; "Ya no le debes nada a Davivienda", al pagar la última cuota.
E. Lo fiado y el almacén: la lista con los dos; un fiado con la fecha pasada; "Corregir", para pasar de Almacén a Tienda; ya cambiado, con "Deshacer".
F. Corregir y cambiar de lugar: "Corregir"; "¿Cuánto interés te cobran?"; "¿Qué día pagas?"; "¿En qué parte va?"; "¿Pasar Davivienda a Fijos?".
G. Cuando algo falta o no cuadra: falta saber cuánto debe; falta el interés de la tarjeta; la cuota no alcanza ni para el interés; una sola deuda, sin nada que comparar.
H. Casos especiales: la sección vacía; ya no debe nada; "Al límite", con ocho deudas; los montos ocultos; no se guardó el pago.

- Fila Tamaños: Avanzado, en 320, 360, 393 y 430 px.
- Fila Para tocar, los dos que ya existen: "Las deudas de Laura, en Principiante" y "Las deudas de Laura", en Intermedio. En el segundo se paga, se abona, se escoge la forma, se corrige, se pasa un almacén a tienda y una deuda a Fijos o a Me deben.
- "La tarjeta de crédito" no se toca ni se borra: llega con otro pedido. Déjala al final de la página, por fuera de la tabla. En la lista, su fila dice lo mismo que las demás.
- "Agregar" se borra: ya está en Registrar. Lo que no lleva teléfono propio (Marta, Daniel, cuando conviene la bola de nieve, un interés más alto que el máximo legal) se ve en "Piezas de Deudas".

3. EL ORDEN DE LA PANTALLA, IGUAL EN LOS TRES NIVELES
Hoy, en Intermedio y Avanzado, hay que pasar una pantalla entera para llegar a la lista. La lista es la respuesta; la comparación explica por qué.
- Portada: "Debes en total" y la cifra. Desde Intermedio, la barra y dos líneas: "Con tus cuotas terminas en abril de 2028" y "Ya bajaste $4.432.769". "Lo de tu mamá no tiene fecha" sale: la lista ya lo dice.
- "Este mes": la cuota que toca, con "Ya lo pagué", el único botón lleno.
- "Tus deudas, en orden".
- Principiante termina ahí, con el botón "Ver mi plan". Sale la frase de la avalancha.
- Desde Intermedio sigue "Qué pagar primero": la recomendada y la otra, cada una con cuándo termina todo, cuánto paga en intereses y cuál acaba primero. Forman una sola figura, y la casilla de marcar va a la izquierda. Debajo: "Con $100.000 más al mes terminas 5 meses antes" y "Ahorras cerca de $203.000". Y "Ver mi plan".
- Avanzado suma "Intereses al mes", $95.000, y "El más alto", 25,3 %, con "Máximo legal: 29,27 %". Ese máximo cambia cada mes: si Finko no lo tiene al día, no sale.

4. CADA FILA DE LA LISTA
- El número en grande, el logo o el ícono, el nombre y cuánto debe. Si el nombre y la cifra no caben juntos, la cifra baja a su renglón.
- Debajo, máximo dos líneas. La primera, qué hacer: "Págala primero", "Paga solo la cuota" o "Puede esperar". La segunda, cómo va: "Te quedan cerca de 17 cuotas", "Sin fecha" o "Pagas el 31". En Principiante, solo la primera.
- "Este mes: $410.000, para ponerte al día" sale: está justo arriba, en "Este mes". Cuando ya no queda nada por pagar este mes, la deuda número 1 cambia su segunda línea por lo que sigue: "En enero: $262.000, la cuota y $100.000 más".
- En Avanzado, el interés al año va debajo de la cifra: "25,3 %" o "Sin interés".
- "Llevas 14 de 30 cuotas" sale de todas partes, con sus hojitas: Finko no sabe cuántas iban antes de anotarla. Queda "Te quedan cerca de 17 cuotas".
- La barra sale solo si ya bajó algo. Los íconos y los logos siguen la tabla del punto 9.
- Lo vencido va primero y es lo único en rojo.

5. LO FIADO Y EL ALMACÉN
- La tienda es un fiado. En la lista dice "Sin fecha", o "Pagas el 31" si puso un día. Nunca "Falta su interés": no cobra.
- Por dentro dice "Fiado", cuánto debe y cuándo piensa pagarlo. No habla de cuotas. El botón es "Abonar", y pagar todo queda a un toque.
- En la avalancha va al final, con lo que no cobra interés, de la más pequeña a la más grande. En la bola de nieve, por su tamaño. Si pasó el día que la persona puso, sube al principio: "Venció el 20".
- El almacén es un crédito: cuota, día e interés. Si no cobra, dice "Sin interés". Si no se sabe, "Falta su interés".
- "Corregir" lleva una ficha con a quién le debe: "Almacén", con su ícono. Al tocarla salen las cinco opciones de "¿A quién le debes?", las de Registrar. Al pasar a Tienda, antes de guardar: "Queda como fiado" y "Se quitan la cuota y el interés". Después: "Ahora es un fiado" y "Tus pagos siguen ahí", con "Deshacer".

6. UNA DEUDA POR DENTRO
- Arriba, como en Fijos: el papel con la fecha, el nombre y lo que falta, y las fichas para cambiar la cuota, el día y el interés.
- "Cómo vas": la barra con "Ya bajaste $4.144.000 de $10.000.000". Al lado o debajo, "Te quedan cerca de 17 cuotas" y "Terminas en abril de 2028".
- "A dónde va cada cuota": la barra partida, $328.000 bajan la deuda y $82.000 son intereses. En Principiante, con la línea que explica qué es un interés.
- En Avanzado: "18,2 % al año" y "1,4 % al mes"; y "De aquí a abril de 2028 pagarías cerca de $723.000 en intereses".
- "Lo que has pagado", desde Intermedio. Una mora va aparte: "Mora, no baja la deuda".

7. PAGAR
- Donde se escribe dinero, el teclado que hace cuentas.
- Lo que pasa al guardar va en dos fichas que forman una figura. Tu deuda: "Quedas debiendo $4.938.000" y "Terminas 2 meses antes". Tu dinero: "Bancolombia queda en $1.870.000" y "Usas $92.500 de tu fondo".
- "De dónde sale" lleva las cuentas con su logo y "Otra que no está en Finko".
- Ninguna cuenta queda en negativo. Si no alcanza, ofrece otra cuenta o corregir lo que la persona tiene.
- "Es más de lo que debes": "Para terminarla faltan $300.000" y "Te sobran $50.000", con "Pagar solo $300.000".

8. EN 3 REGISTRAR, LO QUE SE DICE
El + no ofrece pagar, pero lo entiende. Agrega dos teléfonos al grupo "Llenar a mano, lo que debes", que hoy tiene tres:
- "Ya pagué la cuota de Davivienda": "Quedas debiendo $5.528.000" y "En Bancolombia te quedan $2.460.000". Botón "Guardar pago".
- "Pagué 200 mil": "¿A cuál deuda?", con Davivienda, la tarjeta y su mamá.
En su "Tócalo" también: "La cuota de diciembre ya está pagada"; "No tienes una deuda con Pedro", con "Es un gasto" y "Crear la deuda"; y el extracto, que no paga nada: deja cuánto debe, la cuota y la fecha.

9. LO QUE DICE
- Salen "Te avisamos antes de cada cuota" y todo "te avisamos". Queda "Lo verás en Inicio unos días antes".
- La sección vacía lleva una frase y un botón: "Aquí va lo que tú debes. Finko te dice qué pagar primero y cuándo terminas." El botón, "Agregar una deuda", abre el + de Deudas. Debajo, pequeño: "¿Te deben a ti? Va en Me deben".
- Con los montos ocultos tampoco se ven las barras ni los porcentajes.
- Cada dato en su línea y sin punto final. Una explicación sí lleva punto.

10. CÓMO REVISAR
Claro y oscuro, en 320, 360, 393 y 430 px, y con la letra al 130 %. Ninguna palabra se parte, ninguna cifra se corta y lo que se toca mide 44 o más.
En el "Tócalo", ponle a una deuda cada nombre de prueba y el valor de 12 cifras; mírala en la lista, ábrela, abónale y oculta los montos. Nada se sale, se monta ni empuja un botón.
Revisa que las cifras cuadren. Son las que calcula la app:
- $5.856.000, $710.000 y $300.000 suman $6.866.000. Si sigue igual, paga $762.000 en intereses y termina en abril de 2028.
- Avalancha: $559.000, noviembre de 2027, 5 meses antes, ahorra $203.000, y acaba primero la tarjeta, en febrero. Bola de nieve: $597.000, el mismo mes, ahorra $165.000, y acaba primero lo de su mamá, en febrero. La avalancha paga $38.000 menos.
- Con $50.000 más al mes: 4 meses antes y $150.000. Con $200.000: 6 meses antes y $245.000.
- Al pagar la cuota: debe $6.538.000, y Bancolombia queda en $2.460.000. Con $18.500 de mora, en $2.441.500, y la deuda no cambia. Avalancha, $505.000; bola de nieve, $542.000; ahorra $175.000.
- Al abonar $1.000.000: debe $5.948.000 y termina en febrero de 2028. El fondo queda en $2.307.500.
- Con el almacén, de $900.000, y la tienda, de $45.000: debe $7.811.000. El orden: Davivienda, la tarjeta, la tienda, su mamá y el almacén. Avalancha, $540.000, noviembre de 2027; bola de nieve, $589.000, octubre de 2027; ahorra $222.000, 5 meses antes. El almacén termina en junio de 2027.
- La cuota que no alcanza: $1.200.000 al 3,5 % al mes. Paga $40.000 y solo el interés son $42.000. Con $75.000 termina en 24 meses.
- "Al límite", en Intermedio: Davivienda $5.856.000, Tarjeta Davivienda $600.000, Tarjeta Bancolombia $710.000, Cooperativa de los maestros $4.200.000, Andrés $120.000, Mi mamá $300.000, "Mantenimiento general de la motocicleta de mi hermana mayor" $3.600.000 y el nombre pegado, un fiado de $999.984.613.999. Suman $999.999.999.999. Ahí "Qué pagar primero" dice "Con estas cuotas las deudas no terminan".

11. AL TERMINAR
- Borra los tableros viejos de Deudas, menos el de la tarjeta, y deja la página con el rótulo "Por aprobar". Fijos sigue aprobada.
- Actualiza sus piezas, su movimiento, las búsquedas que llegan a Deudas y su lista de revisión en Sistema Finko.
- En "Contexto": Fijos aprobada y Deudas en el punto 13; en el 6, las cinco opciones de "¿A quién le debes?"; y saca del punto 14 lo que ya aplicaste.
- Dime en una lista corta y numerada qué decidiste, qué cambia en las demás ventanas y qué se repite en otra, sobre todo en Inicio, Registrar y Fijos.
Detente ahí: no empieces Límites.
```
