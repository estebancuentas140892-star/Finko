# ADR 292 - En el teléfono, el + pregunta lo de la sección donde se toca

**Estado:** Aceptada y aplicada (2026-12-23, SW v1064).
**Fecha:** 2026-12-23
**Autores:** pedido directo (cada espacio registra de acuerdo con lo suyo), con el lienzo de Claude Design. Claude Opus 5.6 (implementación).
**Relación:** en el teléfono **sustituye** del [275](275-una-sola-pantalla-para-anotar.md) y del [288](288-un-solo-formulario-desde-el-mas.md) la primera pantalla del + en Día a día, Fijos, Deudas y Límites, y **sustituye** la tabla del [289](289-la-seccion-no-repite-el-mas.md) D3 (qué le falta al +). **Amplía** el [175](175-a-donde-se-paga.md) D5: una deuda con una entidad también guarda sus datos para pagar. El computador no cambia.

---

## Contexto

El + abría la misma pantalla en toda la app: "¿Qué anotamos?", una caja y diez tipos. En Deudas ofrecía primero una deuda nueva, aunque casi siempre se va a abonar; en Límites ofrecía tomar una foto, que ahí no sirve.

## Decisión

### D1. Cada sección, su pregunta

| Sección | Título | Formas de contarlo | Qué se elige |
|---|---|---|---|
| Día a día | "¿En qué gastaste?" | Hablar, Tomar foto, Subir foto o PDF, Pegar mensaje | Con qué pagaste, o lo que más anotas |
| Fijos | "¿Qué pago fijo es?" | Foto o PDF de la factura, Hablar, Pegar mensaje | Pagar uno que ya tengo, o crear uno nuevo |
| Deudas | "¿Qué deuda es?" | Hablar, Extracto o comprobante, Pegar mensaje | Abonar, o agregar una deuda |
| Límites | "¿Cuál es tu límite?" | Hablar | Toda la categoría, o solo una parte |

Lo que se elige pasa ya puesto al formulario. Sale marcada la opción que sirve según lo que hay: sin deudas, "Agregar una deuda". Inicio y las demás secciones siguen como en el 288.

### D2. "Anotar otra cosa" abre todo

Un enlace al final. La sección pone lo suyo primero; no encierra.

### D3. Lo que es de otra parte se dice y se guarda donde va

Escribir "almuerzo 18 mil" en Deudas dice "Esto parece un gasto. Se guarda en Día a día. Tú sigues en Deudas", con "No, es una deuda", que conserva el valor. No se guarda nada sin que se vea. En Deudas, un comprobante o un mensaje que nombra una deuda que ya existe es un abono.

### D4. Los datos que le faltaban al +

- **Pago fijo**: qué es (servicio, suscripción, arriendo, otro), cada cuánto a la vista, y si es una compra a cuotas.
- **Deuda con una entidad**: cuota, interés al mes o al año y día de pago a la vista; en "Agregar más datos", los datos para pagar y "Se paga sola". Los datos se copian desde la deuda.
- **Límite de una sola parte** de la categoría. Puede vivir junto al de toda la categoría.
- **Ingreso que todavía no llega** (D5) y **para cuántos meses** es el fondo.

### D5. Un ingreso que no ha llegado no suma

Con "Todavía no" queda con `porConfirmar: true` y su fecha. Ese día "Por resolver" pregunta "¿Ya te llegó?": con "Sí" se anota y sube la cuenta; con "Todavía no", vuelve a preguntar al otro día, hasta 31 días. Mientras tanto no sale "te llega hoy" ni la propuesta de repartirlo.

### D6. Una tarjeta de crédito no es una deuda que se agrega

Sale de "¿A quién le debes?". La línea "¿Es una tarjeta de crédito?" lleva a agregarla en Mis cuentas, con su cupo. Una frase como "debo 500 mil en la Visa" se sigue entendiendo.

### D7. Los botones que quedan

"Agregar una deuda" sale de la lista de Deudas. En los vacíos de Deudas y del Fondo, el botón abre el +. Siguen "Agregar cuenta" (la tarjeta con su cupo se crea ahí) e "Ingreso fijo", hasta el rediseño de Mis cuentas.

## Alternativas rechazadas

- **Dejar la misma pantalla y cambiar solo el orden.** La persona tenía que leer diez opciones para abonar a una deuda.
- **Preguntar todo paso a paso.** Más toques. Son dos elecciones como máximo antes del formulario.
- **"No sé cuánto debo".** Finko trata una deuda en $0 como terminada: quedaría fuera de los totales sin decirlo.

## Consecuencias

- Una sección nueva define lo suyo en `LUGARES` y `htmlOpciones()` de `ui/mano-opciones.js`.
- `normalizarCompromiso()` ya no escribe `datosPago` en una deuda con una entidad: el formulario del computador no los pide y los borraba.
- Sin cambio de esquema: `porConfirmar`, `fechaInicio` del ingreso y `config.ingresoTodavia` son opcionales.
