# ADR 295 - Lo reunido cuenta hasta que se usa, y otros cinco arreglos de la revisión

**Estado:** Aceptada y aplicada (2026-12-23, SW v1068).
**Fecha:** 2026-12-23
**Autores:** Esteban (pidió revisar la app como tres personas y eligió "Los errores pequeños"). Claude Opus 5.6 (revisión, análisis e implementación).
**Relación:** **Cambia** la regla AP.5 que mantenía el [216](216-formularios-de-ahorro-con-la-tarjeta-viva.md) (la reserva que no se repite se cerraba sola al reunirse), el [268](268-regreso-sin-regano.md) D2 y D3 (con qué fecha queda un pago y qué se pregunta) y el [271](271-primer-uso-nombre-y-donde-esta-tu-dinero.md) D5 en un solo caso. **Extiende** a las metas el "Ya lo usé" del [145](145-los-aportes-de-metas-y-reservas-tienen-fecha.md) D4. **Completa** el [139](139-la-naturaleza-de-un-gasto.md), que dejó pendiente la compra con tarjeta en Movimientos, y precisa su lente del ingreso (D1). **Quita** una pieza que el [073](073-deudas-inventario-con-su-herramienta-al-lado.md) había ubicado. **Respeta** el [053](053-invariante-de-patrimonio.md): un monto se cuenta una vez.

---

## Contexto

La revisión recorrió la app con tres personas inventadas: la que entra de vez en cuando, la juiciosa y la experta. Dejó doce errores verificados. Estos seis no pedían diseño nuevo:

1. Al reunir una meta o una reserva, su dinero desaparecía de "Lo que tienes" y del total de Ahorro (BUG-040). Llegar a la meta se veía como perderlo.
2. Comprar con la tarjeta después de pagarla marcaba pendiente o vencido un mes ya pagado (BUG-043).
3. En Movimientos, la compra con tarjeta restaba el día de la compra y otra vez el día del pago (BUG-048).
4. "Ponte al día" guardaba un pago vencido con la fecha de hoy y no preguntaba por el sueldo, así que la diferencia salía sin explicación (BUG-045).
5. Con un solo gasto anotado, "Qué bueno verte" existía y no se veía: ganaban los primeros pasos (BUG-049).
6. El computador decía "sin actividad" de deudas pagadas ese mes, porque miraba solo la fecha de alta (BUG-050).

## Decisión

### D1. Completa no es gastada

Una meta o una reserva sigue contando hasta que la persona dice que la usó. `usadaEl` (`YYYY-MM-DD`) es el dato que la cierra; `completada` y `completado` solo dicen que se reunió. Sin subir el esquema: el campo que falta significa "sin usar".

- La reserva que no se repite espera completa y trae "Ya la usé", como la que se repite. Al usarla se cierra y sale de la lista.
- La meta cumplida gana "Ya la usé", con confirmación y "Deshacer". Deja un gasto en "Otros" con `metaId`, sin tocar cuentas: ese dinero salió al apartarlo.
- Lo que se pagó con una meta o una reserva es consumo, pero no sale del ingreso del mes: `saleDelIngreso()` lo deja afuera. Sin esto, usar un ahorro se leía en Principiante como "Salió más de lo que entró". Ahí se dice aparte: "Usaste lo que habías guardado". Cambia también la tasa de ahorro, los límites por grupo y el total de "Más".
- Ese gasto no se deshace desde Movimientos, porque dejaría la meta cerrada sin su gasto. Es la misma regla de la reserva.

**Efecto en datos que ya existen:** las reservas y metas completas de antes vuelven a contar en "Lo que tienes". Quien ya gastó ese dinero toca "Ya la usé" una vez o la elimina.

### D2. La cuota del mes no crece por comprar después de pagar

`cuotaDelMes()` (`infra/vencimientos.js`) compara lo pagado con la cuota que había al pagar: lo que sumó una compra o un avance posterior queda para el mes siguiente. La usan Deudas, Calendario y Límites. Es un arreglo sin fecha de corte: el de raíz va con el diseño nuevo de la tarjeta, junto con el BUG-052 (el plan de deudas cree que la cuota subida dura para siempre).

### D3. La compra con tarjeta va sin signo

En Movimientos la fila es neutra y dice "Con la tarjeta ...". No entra en el total del día ni en "salieron"; el resumen la nombra aparte: "salieron $X y $Y con tarjeta de crédito". Gastos y Límites la siguen contando como consumo (139 D2). En "Más", el total es lo que salió y el porcentaje de la categoría mayor se mide contra el consumo.

### D4. "Ponte al día" guarda cada cosa en su día

- Un pago marcado queda en el día en que vencía. Al decir "Sí" aparece esa fecha y se puede cambiar.
- Un ingreso fijo que debió llegar y no está anotado se pregunta: "¿Ya te llegó?". Solo si la ausencia fue de menos de 30 días y no hay uno anotado a 7 días o menos.
- Los ingresos van primero en el plan: explican la diferencia antes que los pagos. Si el saldo ya los traía, quedan anotados sin mover la cuenta.

### D5. A quien vuelve se le saluda primero

Si "Qué bueno verte" aplica, sale, y los primeros pasos esperan a que se cierre. Nunca se ven las dos.

### D6. Sale "Deudas sin actividad" del computador

"Por pagar" y el Calendario ya dicen qué está pendiente con la fecha real de pago. Se borran también el detector (`detectarDeudasDurmiendo()`), su vista y sus pruebas: Esteban dejó la decisión en "lo mejor para la app", y nada más los usaba.

### D7. Textos

- El fondo dice "de 3 meses" también cuando va en el primero.
- "iCloud" conserva su minúscula.
- El aviso de la copia dice "Todavía no tienes ninguna copia" y en el teléfono abre "Guardar una copia".
- La renta cuenta las compras con tarjeta, que es lo que mira la DIAN, y manda a "Ajustes".
- "Cuál deuda pagar primero" solo sale con más de una.
- Al poner un límite se promete lo que pasa: se ve en Inicio al acercarse.

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Que la meta cumplida cuente para siempre | tras el viaje, la app diría que el dinero sigue ahí |
| Crear el gasto solo, al completarla | reunir no es gastar; la persona decide cuándo |
| Migrar las completas de antes como usadas | Finko no sabe cuáles se usaron, y ocultar dinero que existe es el error que se corrige |
| Preguntar ya la fecha de corte de la tarjeta | es parte del diseño nuevo, todavía sin aprobar |
| Arreglar el detector de deudas sin actividad | repetiría lo que "Por pagar" ya dice (ADR 091: un hecho se informa una vez) |

## Consecuencias

- Una bolsa nueva que se pueda "completar" necesita su `usadaEl`, o su dinero desaparece al llegar.
- Quien sume movimientos por dirección debe saber que una fila neutra puede ser consumo: para "cuánto gasté" se usa `esConsumo` (`infra/naturaleza.js`).
