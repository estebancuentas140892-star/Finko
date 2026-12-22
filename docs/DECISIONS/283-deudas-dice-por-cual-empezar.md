# ADR 283 - Deudas: qué pagar este mes, por cuál empezar y cuánto baja cada pago

**Estado:** Aceptada y aplicada (2026-12-22, SW v1053).
**Fecha:** 2026-12-22
**Autores:** el lienzo de Claude Design (sección Deudas, corregido), dentro del pedido de llevar ese lienzo a la app y de que Finko numere las deudas según la estrategia que la persona elija. Claude Opus 5.6 (implementación).
**Relación:** en el teléfono **sustituye** la pantalla de Deudas, su ficha, el abono y el plan de salida: las dos puertas (bancos y personas), el inventario y la hoja del plan del [182](182-gastos-cada-cosa-con-su-forma-y-su-color.md), [189](189-revision-tecnica-de-gastos-y-motor-de-deudas.md), [190](190-el-plan-de-deudas-del-lienzo.md), [191](191-las-deudas-del-lienzo.md), [202](202-cada-dato-en-su-sitio.md) y [203](203-lo-esencial-en-la-fila-el-resto-en-la-factura.md); el papel del abono y de la deuda del [209](209-un-papel-para-cada-operacion.md); y el puente de la sección vacía del [215](215-orientacion-vacios-y-tino-en-el-telefono.md) D3, que ahora es un enlace. **Cambia en toda la app** el D3 del [002](002-abono-deudas.md) (D4 de acá). **Conserva** los formularios del [207](207-los-formularios-de-deuda.md), la tarjeta como una sola deuda ([051](051-tarjeta-de-credito-producto-integrado.md)), el motor de estrategias, el [225](225-inflacion-y-usura-al-dia.md) y el computador como estaba.

---

## Contexto

La sección mostraba saldos y un simulador, y dejaba a la persona decidir sola. Además, cada pago bajaba la deuda completo: quien pagaba $400.000 de cuota veía bajar $400.000, y el banco solo $280.000. La deuda de Finko terminaba antes que la real.

## Decisión

### D1. Primero cuánto debes y qué toca

La pantalla abre con el total, cuánto falta de cuotas este mes y cuándo terminas. Después, las deudas en el orden en que conviene pagarlas, con su número.

### D2. Lo vencido va antes que la estrategia

Ponerse al día es siempre el primer paso, de lo más viejo a lo más nuevo, y el rojo es solo de lo vencido. Con todo al día, manda la forma elegida.

### D3. Finko recomienda, la persona elige

- **Avalancha** (la que más cobra) va por interés: primero el que se sabe, después el que falta, al final lo que no cobra.
- **Bola de nieve** (la más pequeña) va por saldo.
- Se recomienda la bola de nieve si su primera deuda termina dos meses antes o más y no cuesta más de un 3 % de intereses extra. Si no, la avalancha.
- Si las dos dan el mismo orden, no se pregunta nada.
- Cada forma dice cuándo acabas la primera, cuándo acabas todo y cuánto ahorras frente a pagar solo las cuotas. El ahorro es la misma cifra en toda la hoja.
- Lo que se abona de más parte de $100.000 y nunca pasa de lo que queda libre este mes.
- Elegir el plan ordena y calcula (`config.planDeudas`). **No cambia ninguna cuota**: el botón que las subía en el teléfono sale.

### D4. Un pago baja la deuda sin su interés

El gasto guarda `interes` (el del mes, si otro pago no lo cubrió ya) y `cargo` (mora, seguros u otro cobro), y la deuda baja por el resto (`loQueBaja()`). Rige también en el computador, el lote y los pagos automáticos, porque el saldo es uno solo. Los pagos anteriores no se recalculan. Sin saber el interés, no se descuenta nada y se pide el dato.

### D5. Pagar es un toque

"Ya lo pagué" paga la cuota de la cuenta de siempre si alcanza sin usar el fondo; si no, abre la hoja con las cuentas. Se abona otro valor con atajos (la cuota, todo). En la tarjeta, pago mínimo y pago total. Si se paga más que la cuota, se puede decir qué fue lo de más. Todo se deshace.

### D6. El detalle se corrige dato por dato

Como en Fijos ([277](277-fijos-se-pagan-contandolo.md) D4). Dice cuántas cuotas quedan, cuánto de la próxima es interés y cuánto baja la deuda.

### D7. Avisos solo con un dato cierto

- "Con esta cuota, la deuda no baja", con la cuota que sí la baja.
- "Parece más alto que el máximo legal", solo si la usura del mes llegó de la fuente oficial (`usuraHoy()`). Sin ese dato no hay aviso. Quien ya revisó su tasa no lo vuelve a ver.

### D8. Una deuda puede estar en otra parte

Pasa a Fijos o a Me deben, y un fijo con cuotas pasa a Deudas, conservando sus pagos. Si volver haría contar dos veces el mismo dinero, la hoja lo dice antes.

### D9. En Principiante se ve menos, desde un solo lugar

La tabla `_VE` de `views/deudas-telefono.js` decide qué bloque ve cada nivel. Está pensada para recortarla cuando llegue el diseño más corto.

## Alternativas rechazadas

| Alternativa | Por qué no |
|---|---|
| Recomendar siempre la avalancha | Con diferencias de pocos pesos, acabar una deuda pronto ayuda más a seguir |
| Que el plan suba las cuotas | La cuota la fija el banco; el dato quedaría falso |
| Recalcular los pagos viejos con interés | Cambiaría saldos que la persona ya cuadró con su banco |
| Un máximo legal fijo de respaldo | Lo prohíbe el ADR 225 D5: cambia cada mes |
| "Llevas 14 de 30 cuotas" | Finko no sabe cuántas iban antes de anotarla: se dice cuántas quedan |

## Límites

- El interés es una estimación con la tasa anual y el saldo: el banco usa sus propias fechas de corte.
- El botón Registrar dentro de Deudas abre la hoja anterior de deuda nueva. Contar una deuda o un abono por voz, foto o mensaje queda para la segunda etapa.
- No se puede guardar una deuda sin saber cuánto se debe.
- Los avances, el cupo y la ficha completa siguen en "Ver todos los datos" y en Mis cuentas.
- Quedó código del diseño anterior sin entrada en el teléfono: tarjeta LIM.1.

## Cómo se verifica

`tests/unit/interes-deuda.test.js`, `deudas-plan.test.js` y `acciones-deuda.test.js`; `tests/e2e/deudas-telefono.test.js` paga, abona, deshace, elige plan, corrige, pasa una deuda a otra parte y mide 320 a 430 px.
