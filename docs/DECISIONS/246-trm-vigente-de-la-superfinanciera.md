# ADR 246 - El dólar de hoy es la TRM vigente de la Superfinanciera

**Estado:** Vigente.
**Fecha:** 2026-12-20
**Autores:** Claude Opus 5.5 (pedido directo: "el dólar no muestra el dato correcto").
**Relación:** **Cambia** el [ADR 222](222-gastos-en-cualquier-moneda.md) en la fuente del dólar (Frankfurter queda de respaldo). Toda consulta sigue por `infra/fuentes.js` y el interruptor de Ajustes ([ADR 223](223-integraciones-por-una-sola-puerta.md)). Cumple la regla 12 de `CLAUDE.md`: API oficial, sin cifra fija. Sin migración.

---

## Contexto

El domingo 20 de diciembre de 2026, "Dólar hoy" decía $3.459,43, TRM del 18 de dic. La TRM que regía ese día era $3.445,69 (certificada el viernes, vigente del sábado 19 al lunes 21). Frankfurter (proveedor BANREP) guarda solo días hábiles con la fecha de vigencia, así que el fin de semana se quedaba con la del viernes: un día atrasada, y con lo pagado en esos días calculado con una tasa que ya no regía.

## Decisión

### D1. La fuente del dólar

`consultarTasa('USD')` pide primero a datos.gov.co el conjunto `32sa-8pi3` (TRM de la Superintendencia Financiera, la misma que publica el Banco de la República) la última fila con `vigenciadesde` hasta hoy: la de mañana, si ya salió, no se toma. Si no llega, sigue como antes: Frankfurter BANREP y luego la referencia de Frankfurter. La fuente se guarda como `BANREP` (la TRM oficial) para no tocar lo que ya se lee con ese valor.

### D2. La vigencia viaja con la tasa

La cotización guarda `hasta` (fin de la vigencia) cuando es mayor que `fecha`. Una TRM cuya vigencia cubre hoy no se vuelve a pedir, y el texto dice "TRM del 19 de dic al 21 de dic".

## Alternativas rechazadas

- **Corregir la fecha de Frankfurter a mano** (tomar la del viernes como vigente hasta el lunes): seguiría mostrando el valor del viernes, que no es el que rige el fin de semana.
- **El precio del dólar en el mercado** (el que muestran Google y las casas de cambio): cambia cada minuto y no es la tasa oficial con la que se liquidan las compras con tarjeta y los gastos en dólares.

## Consecuencias

- Un pedido más por día a datos.gov.co, que ya estaba en la CSP y en `FUENTES.datos`.
- Lo guardado sin `hasta` se renueva solo en la siguiente consulta (a lo sumo 12 horas).
