# ADR 257 - La cuenta que cambia cada mes deja su valor nuevo en el fijo

**Estado:** Aceptada y aplicada (2026-12-21, SW v1017).
**Fecha:** 2026-12-21
**Autores:** pedido de la persona dueña del proyecto ("cada vez que la persona escanee la cuenta de servicios que siempre suele cambiar cada mes, Finko actualice la anterior a la nueva"); Claude Opus 5.5 (revisión e implementación).
**Relación:** **Cambia** el [ADR 228](228-lector-de-documentos-en-el-telefono.md) D9 ("el fijo sigue con su valor") para las cuentas que cambian cada mes. Usa el reconocimiento de la empresa del [ADR 243](243-cuentale-a-finko-en-cada-apartado.md) D5 y sigue el [ADR 253](253-finko-llena-y-la-persona-corrige.md): Finko llena, la persona corrige. Sin migración.

---

## Contexto

Escanear, pegar o dictar la cuenta de EPM o de Claro ya reconocía el gasto fijo de esa empresa y abría "Pago de X" con el valor de la factura. El pago quedaba con ese valor, pero el fijo seguía con el de antes ("Tu gasto fijo sigue en $120.000"): el mes siguiente, lo que falta por pagar y el calendario mostraban una cifra vieja, y la persona tenía que editar el fijo a mano.

## Decisión

### D1. Al pagar la cuenta desde su factura, el fijo queda con el valor nuevo

Si el fijo es una cuenta que cambia cada mes (categoría Servicios públicos, Internet y TV o Celular, o lo leído es una cuenta de servicios), "Pago de X" dice "Antes $X, ahora $Y: tu gasto fijo queda en $Y" y la frase sigue a la cifra si se corrige. Al tocar Pagar, el pago se registra y el fijo toma ese valor (`data-actualizar-valor` en el botón; lo aplica `_marcarPagadoGastoFijo()`).

### D2. Sin pregunta: un aviso con Deshacer

Tras pagar, un aviso dice "Energía EPM: antes $120.000, ahora $134.500" con "Deshacer", que devuelve el valor de antes y deja el pago registrado. No se pregunta antes: la persona ya ve el cambio en "Pago de X" y corrige solo si hace falta.

### D3. El arriendo y las suscripciones no cambian solos

En el arriendo, Netflix o una cuota, un pago distinto suele ser un abono, un descuento o un error: el fijo sigue con su valor, como antes.

**Alternativas descartadas:** preguntar "¿Quieres conservar el valor anterior?" en cada pago (una pregunta más, contra el ADR 253); actualizar cualquier fijo (un abono parcial al arriendo lo dejaría mal); guardar un historial de valores (no hace falta para que el mes siguiente diga la cifra correcta).

## Consecuencias

- `agenda/index.js` edita el `monto` del compromiso: ya editaba compromisos y cuentas; no importa otro dominio.
- Vale para la voz y el mensaje pegado: los tres caminos terminan en "Pago de X".
- Pagar desde Gastos fijos o el calendario sin factura no cambia el fijo.

## Pruebas

- Unitarias: `documentos-view.test.js` ("ADR 257": qué cuentas cambian, la frase y el atributo) y `documentos-registrar-gasto.test.js` (pagar, el fijo con el valor nuevo, Deshacer).
