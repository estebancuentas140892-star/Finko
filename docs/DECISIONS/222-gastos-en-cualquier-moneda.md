# ADR 222 - Gastos fijos en cualquier moneda, con la tasa del día

**Estado:** Aceptada. Aplicada en MON.1 (2026-12-16).
**Fecha:** 2026-12-16
**Autores:** el pedido del usuario (2026-12-16: "una infraestructura universal de monedas que pueda crecer sin tener que rediseñarse cada vez que se incorpore una nueva divisa", con conversión automática); Claude Opus 5.5 (auditoría e implementación).
**Relación:** **Reemplaza** la regla de USD.1 y USD.2 (fijos en dólares con tasa escrita a mano, "sin APIs externas"), que nunca llegó a producción: el usuario la cambió de forma explícita en el pedido de MON.1. **Extiende** el [ADR 221](221-mostrar-centavos.md) (montos con centavos) y el [ADR 096](096-finko-en-la-nube-con-supabase.md) (la configuración viaja con la nube). **Respeta** las reglas 2 (offline-first) y 3 (sin servidor propio) de `CLAUDE.md`. Sin migración.

---

## Contexto

USD.2 dejó los gastos fijos en dólares con una tasa que la persona escribía en cada cobro. El usuario pidió extenderlo a cualquier moneda (EUR, MXN, CLP y las que vengan) con la conversión automática a pesos, sin servicios de pago, conservando la operación sin conexión y sin tocar los gastos en pesos ni la historia.

La fuente evaluada es Frankfurter (`https://api.frankfurter.dev/v2`): gratuita, sin llave, con CORS abierto. `/currencies` lista unas 160 monedas, todas con tasa directa a COP, y con `providers=BANREP` entrega la TRM oficial del dólar.

## Decisión

### D1. El catálogo sale de `Intl` y de la fuente de tasas

`infra/monedas.js` (pura) describe cualquier código ISO 4217 con `Intl`: nombre en español, símbolo, decimales (CLP y JPY 0, KWD 3) y región. El catálogo para elegir son 13 monedas frecuentes más los códigos que entrega `/currencies` (guardados en `S.config.cotizaciones.catalogo`, refrescados a lo sumo cada 7 días). Se excluyen COP (la base), metales y unidades de cuenta (prefijo X) y códigos que el navegador no conoce. Agregar una moneda no pide código nuevo.

### D2. Las tasas, centralizadas y en el cliente

`infra/cotizaciones.js` guarda una cotización por moneda en `S.config.cotizaciones.tasas[M] = { tasa, fecha, consultada, fuente, indirecta }`. Una consulta por moneda y a lo sumo cada 12 horas, aunque la usen varios fijos. El dólar sale primero de la TRM (BANREP) y, si no llega, de la referencia de Frankfurter. La fecha es la de la tasa (no la de la consulta): un fin de semana o un festivo muestran la del último día hábil. Más de 4 días de diferencia la marca como desactualizada.

### D3. El cruce por el dólar solo con fechas compatibles

Sin tasa directa, se cruza M→USD→COP si las dos fechas distan a lo sumo 3 días; queda marcada `indirecta` y se dice ("Tasa del 15 de dic, por el dólar"). Si no hay un camino confiable, no hay tasa: Finko nunca inventa una ni guarda una en cero.

### D4. El fijo guarda su moneda; `monto` son los pesos estimados

Campos: `moneda`, `montoOriginal`, `tasaCambio`, `tasaFecha`, `tasaFuente` ('BANREP', 'frankfurter' o 'usuario'), `tasaIndirecta`. En pesos, todos en `null` y nada cambia. `monto` = `montoOriginal × tasaCambio`, sin redondeos intermedios, a centavos al final. Al abrir la app con red, las tasas se ponen al día y los pesos estimados de cada fijo también.

### D5. Cada pago guarda su conversión y lo que de verdad te cobraron

Al pagar, "¿Cuánto te cobraron?" trae una tasa por moneda (editable) y, por cada fijo, lo estimado; la persona lo corrige con lo que cobró su banco. El gasto guarda `monto` (lo real, el que usan saldos y análisis), `montoEstimado`, `moneda`, `montoOriginal`, `tasaCambio`, `tasaFecha`, `tasaIndirecta` y `periodo`. Repartido entre cuentas, la última parte se lleva el resto para que las partes sumen exacto. Los pagos de antes nunca se recalculan.

### D6. Sin conexión, nunca bloquea

Sin red se usa la última tasa guardada con su fecha y el aviso si está desactualizada; sin ninguna, se pide escribirla (queda como fuente 'usuario', con la fecha de hoy). Un error de la consulta no reemplaza la tasa guardada.

## Alternativas rechazadas

- **Supabase Edge Functions con una tabla de tasas:** pide cuenta, un servidor que mantener y un despliegue; Finko funciona sin cuenta y la consulta del cliente cuesta lo mismo (cero). La caché local ya centraliza las tasas por dispositivo y viaja con la nube cuando hay cuenta.
- **Lista fija de seis monedas:** obliga a tocar el código por cada moneda nueva.
- **Tasa siempre a mano (USD.2):** el usuario la descartó; queda como respaldo sin conexión.
- **Recalcular la historia con la tasa nueva:** falsea lo que de verdad se pagó.
- **Proveedores con llave (Open Exchange Rates, Fixer):** de pago o con límites que exigen registro.

## Consecuencias

- **Positivas:** cualquier moneda con su tasa del día; lo real y lo estimado separados; la historia queda fija.
- **Negativas:** primera conexión a un servicio externo durante el uso. Se actualizó la Política de privacidad (sección 4.4, cambio menor) y la CSP (`connect-src https://api.frankfurter.dev`). La consulta solo lleva el código de la moneda.
- **Riesgo:** las tasas de referencia no incluyen comisiones del banco ni el diferencial de la tarjeta; por eso el valor real es editable y es el que cuenta. Si Frankfurter dejara de responder, Finko sigue con la última tasa o la escrita.
