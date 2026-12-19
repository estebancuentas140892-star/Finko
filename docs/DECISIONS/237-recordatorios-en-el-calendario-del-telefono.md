# ADR 237 - Recordatorios en el calendario del teléfono (MEJ.6)

**Estado:** Aceptada y aplicada (2026-12-18, SW v964).
**Fecha:** 2026-12-18
**Autores:** Linay (pedido: "habilitar las notificaciones y recordatorios directamente en el dispositivo para estar al tanto de los pagos y vencimientos"); Claude Opus 5.5 (análisis e implementación).
**Relación:** **Ejecuta** MEJ.6 del tablero ([`board/transversal.md`](../board/transversal.md)). **Respeta** el [ADR 066](066-motor-unico-de-avisos.md) D1 (sin push ni fondo): el aviso con la app cerrada lo da el calendario, no Finko. **Aplica** el [ADR 144](144-lo-que-finko-muestra-fuera-de-la-app.md) D1 a una superficie nueva fuera de la app. MEJ.6b (Web Push por Supabase, solo con cuenta) sigue aparte y reabriría el 066 D1.

---

## Contexto

Revisado el 2026-12-18:

1. **Finko ya notifica, pero solo al abrirla** (ADR 066 D1): un service worker no lee `localStorage`, así que con la app cerrada no tiene con qué calcular un vencimiento. Quien no abre Finko el día del pago no se entera.
2. **En el iPhone es más corto todavía.** Safari en una pestaña no tiene la API de notificaciones: Ajustes decía "Tu navegador no soporta notificaciones push". Con Finko agregada a la pantalla de inicio (iOS 16.4 o más reciente) sí puede pedir el permiso, pero igual avisa solo al abrirla. El push real en iPhone exige la app instalada **y** un servidor que envíe (claves VAPID, suscripciones guardadas): eso es MEJ.6b, con la nube.
3. **El calendario del teléfono avisa con la app cerrada**, en iPhone y en Android, sin permisos, sin cuenta y sin servidor. Un archivo `.ics` (RFC 5545) con un evento por pago y su alarma basta.

## Decisión

### D1. "Llevar a mi calendario" en Ajustes, Recordatorios

Un bloque "En el calendario de tu teléfono" dentro de Recordatorios, en los cuatro estados del permiso (sin soporte, bloqueado, por pedir, concedido): no depende de él y es justo lo que le sirve a quien no puede activarlo. Una sola entrada (fuente única); no se repite en Calendario ni en Por pagar.

### D2. Un evento por vencimiento, un año, sin regla de repetición

Las fechas salen de `vencimientosDesde()`, la regla del Calendario y de "Por pagar" (el 31 en un mes de 30, el quincenal, el bimestral en su ciclo, la fecha del primer pago). Entran los gastos fijos y las deudas activas de los próximos 365 días; quedan fuera las deudas saldadas y los fijos diarios (365 alarmas son ruido). Cada evento tiene `UID` estable (`id-fecha@finko`).

### D3. La persona elige la anticipación y la hora; no se guardan

"Avisarme": un día antes (sugerido), el mismo día o tres días antes. "A esta hora": 8:00 sugerida. Hora flotante (sin zona): suena a esa hora donde esté el teléfono. Se eligen cada vez que se lleva el archivo; guardarlas pedía un campo nuevo en `S.config` para algo que se usa pocas veces.

### D4. Con el ojo o el candado, el evento no lleva el valor

El calendario se ve en la pantalla bloqueada y suele sincronizar con iCloud o Google. Con `config.bloqueo` activo o los montos ocultos, el título es "Pagar Arriendo"; sin ninguno, "Pagar Arriendo: $1.200.000". El nombre sí va: sin él el recordatorio no sirve, y la persona eligió llevarlo.

### D5. Cómo llega el archivo en cada teléfono

- **iPhone:** por la hoja de Compartir (`navigator.share` con el archivo), que ofrece Calendario o Guardar en Archivos; desde Archivos, tocarlo abre "Agregar todo". Un enlace de descarga en la app instalada abre una vista previa en vez de descargar ([WebKit 275288](https://bugs.webkit.org/show_bug.cgi?id=275288)).
- **Android y computador:** se descarga como el respaldo (`descargarArchivo()` de `infra/csv.js`) y se abre con el calendario.
- El copy de Ajustes sin notificaciones deja de decir "push" y, en iPhone sin instalar, dice qué hace falta (agregarla a la pantalla de inicio) y que el calendario avisa aunque no se abra.

## Lo que no cambia

La notificación al abrir, el número del ícono y su opt-in (ADR 066 y 144). Ningún dato sale del teléfono: el archivo lo lleva la persona.

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Web Push ahora | pide servidor y suscripciones (ADN 3); en iPhone, además, la app instalada. Es MEJ.6b, con la nube |
| `RRULE` mensual en vez de fechas | reimplementa la regla de frecuencias en otro formato; el quincenal clampeado y el 31 se desalinearían del Calendario |
| Suscripción a un calendario por URL (`webcal://`) | necesita un servidor que sirva el archivo al día |
| Notification Triggers / `periodicsync` | sin soporte en Safari; en Chrome, experimental o atado a la frecuencia de uso |
| Guardar hora y anticipación | campo nuevo para un uso esporádico (D3) |

## Consecuencias

### Positivas

- El aviso llega con Finko cerrada, también en el iPhone sin instalar.
- Las fechas coinciden con el Calendario de Finko.

### Negativas / Restricciones

- **El archivo es una foto del momento:** un pago nuevo, editado o borrado no se refleja hasta volver a llevarlo, y reimportar puede duplicar eventos en calendarios que no actualizan por `UID`. El copy lo dice.
- **Google Calendar ignora las alarmas de un archivo importado** y pone las suyas por defecto; el Calendario del iPhone y el de Samsung las respetan.
- **No se verificó en un iPhone ni un Android reales** (el entorno no tiene teléfonos): queda en la lista de REV.3b.
