# ADR 236 - Gastos fijos por etapas: pausar, reactivar y un último pago

**Estado:** Aceptada. D1 a D7 aplicadas en ETP.1 (2026-12-18, SW v965); D8 y D9 en ETP.2 (2026-12-20, SW v1000). D9 superada por el [ADR 252](252-pausar-un-fijo-sin-fechas.md) (el alta no pide fechas).
**Fecha:** 2026-12-18
**Autores:** pedido directo ( "el transporte de los niños se paga de enero a junio, en julio salen a vacaciones"; "una suscripción a Netflix que decido no pagar durante un mes, pero quiero reactivar al siguiente"; pausar, reactivar o poner fechas de inicio y fin sin eliminar y volver a registrar); Claude Opus 5.5 (diseño e implementación).
**Relación:** **Amplía** el D4 del [ADR 187](187-cada-pestana-con-su-cifra-y-cada-vencimiento-con-su-pago.md) (la fecha del primer pago) con su par, el último pago, y con pausas. No cambia el schema de `fk_v1` (sigue en v60): los dos campos son opcionales y sin migración.

---

## Contexto

Un gasto fijo vencía para siempre desde su primer pago. Para dejar de pagarlo un tiempo había dos salidas, las dos malas:

- **Eliminarlo y crearlo otra vez:** pierde el dato para pagar, el débito automático y la unión con sus pagos.
- **Dejarlo:** queda "Vencido" cada mes que no se paga, suma a "Lo que falta este mes" y Finko avisa.

## Decisiones

### D1. Dos datos en el fijo, leídos por el motor de vencimientos

- `fechaFin`: 'YYYY-MM-DD' del último pago. Después no vence.
- `pausas`: `[{ desde, hasta }]`. Ningún día dentro de una pausa vence. `hasta` null es "hasta que lo reactives".

El filtro vive en `ocurrenciasEnMes` (`infra/vencimientos.js`), junto al del primer pago. Así lo heredan sin cambios el Calendario, Por pagar, lo vencido, los avisos y notificaciones, el lote, el débito automático y la distribución. Lo que no se puede leer se ignora: nunca rompe el calendario.

Rechazadas:

- **Usar `activo: false`:** ya significa "archivado" y saca el fijo de todas las listas; no dice cuándo vuelve.
- **Una lista de meses saltados (`'2026-07'`):** no sirve para un semanal ni un quincenal, y no permite "hasta que lo reactive".

### D2. Una etapa por día: activo, en pausa o terminado

`etapaDelFijo(item, hoy)` la dice. En el mes en curso, un fijo en pausa o terminado sin nada vencido:

- va al grupo **"En pausa"** de Por pagar (al final, sin círculo de pago), con "En pausa hasta el 31 de jul", "En pausa hasta que lo reactives" o "Terminó el 30 de jun";
- en escritorio, su tarjeta lo dice en el chip y no ofrece "Marcar pagado";
- su ficha no ofrece "Registrar el pago".

Lo vencido **antes** de la pausa se sigue debiendo: ese fijo queda en "Vencido".

### D3. Pausar por fechas, desde la ficha del fijo

La ficha suma la sección "Pausar o terminar". Plegado bajo "Pausar por fechas o ponerle un último pago": "Pausar desde" (hoy por defecto) y "Hasta" (opcional). Dos pausas que se pisan o se tocan se juntan en una.

Rechazado: ponerlo en el formulario "Editar gasto fijo". Ese formulario pregunta cómo es el fijo; pausar es algo que se le hace, como "Ya lo había pagado".

### D4. Saltar un solo pago (el caso de Netflix)

Un fijo activo ofrece "Saltar el pago del 25 de jul": una pausa de un día, el del próximo vencimiento. Vale para cualquier frecuencia, y el siguiente vence como siempre.

### D5. Reactivar

"Reactivar ahora" termina la pausa de hoy el día anterior (o la quita si empezaba hoy). Las pausas programadas para después se quedan y se listan con "Quitar".

### D6. El último pago (el caso del transporte escolar)

"Último pago", con su fecha; no puede ir antes del primer pago. Terminado, la ficha ofrece "Volver a pagarlo", que lo quita. La historia de pagos no se toca.

Cada cambio de D3 a D6 trae "Deshacer" en el aviso.

### D7. En pausa o terminado, no cuesta este mes

`calcularCompromisoMensual` da 0 para un fijo que hoy está en pausa o terminado. Lo heredan:

- las suscripciones activas;
- el total de compromisos de Análisis;
- los fijos que resta el plan de deudas.

### D8. Una pausa que se repite cada año (ETP.2)

Bajo "Hasta", la casilla "Repetir cada año en estas fechas". La pausa guarda `cadaAnio: true` y vale cada año en las mismas fechas, desde la primera:

- **Pide fecha final y dura menos de un año.** Puede cruzar el año (del 15 de dic al 15 de ene). El 29 de febrero cae el 28 en los años que no lo tienen. Lo que no cumple se lee como una pausa de una sola vez.
- **No se junta con las de una sola vez.** Saltar un pago en agosto no se come la serie de julio.
- **"Reactivar ahora" corta solo este año:** las veces pasadas quedan como pausas de una sola vez, la de hoy termina ayer y la serie sigue el año que viene. Nada de antes vuelve a vencer.
- **"Quitar" deja de repetirla:** las veces que ya empezaron se quedan, como pausas de una sola vez.
- La ficha la lista siempre como "Cada año, del 1 de jul al 31 de jul". `etapaDelFijo` da la vez de hoy y la próxima.

Rechazadas:

- **Guardar meses (`[7]`):** no sirve para vacaciones del 15 de dic al 15 de ene ni para una semana.
- **Un campo `repiteHasta` o una lista de años saltados:** otro vocabulario para lo mismo; las pausas de una sola vez ya dicen "este año no".

### D9. El último pago desde el alta (ETP.2)

El formulario del gasto fijo suma "Último pago" a lo opcional: en el teléfono, en "Agrega si quieres", con la pregunta "¿Hasta cuándo lo pagas?" y la misma fila de fecha que "Primer pago"; en escritorio, en "Más opciones". Las reglas son las de D6: una fecha real, no antes del primer pago. Al editar se ve con su fecha, y borrarla guarda `null`. Un pago de "Una sola vez" no lo guarda.

## Consecuencias

- **Sin migración ni schema nuevo.** Un fijo sin los campos funciona como antes. La nube los sincroniza con el resto del registro.
- **ETP.2 cerró lo pendiente** (D8 y D9).
- **Las deudas no se pausan:** su cuota sigue la regla del ADR 183 D3. Pausar una deuda es otra decisión, porque los intereses siguen corriendo.
