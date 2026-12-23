# ADR 292 - Tus recordatorios en el Calendario (MEJ.6c)

**Estado:** Aceptada y aplicada (2026-12-23, SW v1066).
**Fecha:** 2026-12-23
**Autores:** Esteban (pedido del 2026-12-17, punto 4: recordatorios en el calendario; plan de la Etapa 6 aprobado en el documento de la etapa). Claude Opus 5.5 (análisis e implementación).
**Relación:** **Completa** el [237](237-recordatorios-en-el-calendario-del-telefono.md): ese lleva los pagos al calendario del teléfono; este agrega lo que no es un pago. **Respeta** el 237 D1 (llevar todos los pagos sigue solo en Ajustes), D2 (una fecha por evento, sin `RRULE`) y D5 (cómo llega el archivo). **Suma** una fuente al motor de avisos del [066](066-motor-unico-de-avisos.md) y entra en "Por resolver" del [284](284-los-avisos-viven-en-inicio.md). **Revisa** la convención "el permiso de notificaciones se pide desde Ajustes" (066 y [144](144-lo-que-finko-muestra-fuera-de-la-app.md)): ver D5.

---

## Contexto

Revisado el 2026-12-23:

1. El 237 (PR 18) ya lleva los gastos fijos y las deudas al calendario del teléfono. Lo que no es un pago (una cita en el banco, renovar el SOAT, la revisión del carro) no tenía dónde vivir en Finko.
2. El plan aprobado de la Etapa 6 pedía recordatorios propios: qué, día, hora, cada cuánto y cuántos días antes, vistos en el Calendario, en Inicio y en el aviso al abrir, y llevables al teléfono.
3. Una primera versión se hizo en paralelo al PR 18 sobre el main del 18 de diciembre: generador propio con `RRULE` y un selector "¿Es de un pago?". Al unirse el PR 18 quedaba duplicado: dos generadores y dos maneras de recordar un pago.

## Decisión

### D1. Un recordatorio es para lo que no es un pago

`S.recordatorios`: `{ id, concepto, fecha, hora, repeticion, anticipacion, fechaCreacion, version }`. Repetición: una vez, cada semana, cada quincena, cada mes o cada año. Aviso: el mismo día, 1, 3 o 7 días antes. Sin cifra ni cuenta. Sin enlace a un pago: los pagos ya avisan solos y van al teléfono desde Ajustes (237 D1). Sin bump de esquema: `_applyToS` llena la clave que falta con `[]`.

### D2. Las fechas salen del motor de los pagos

`comoItemDeFechas()` le da al recordatorio la forma de un pago y `ocurrenciasEnMes()`/`ocurrenciasEnRango()` (`infra/vencimientos.js`) dicen sus días: "cada mes el 31" cae el 30 en abril; "cada quincena el 5", el 5 y el 20. Calendario, Inicio, el aviso y el archivo dicen lo mismo.

### D3. Viven en el Calendario

- El mes los marca con un rombo gris (`cal-m--aviso`, `cal-dot--recordatorio`): es una nota, no dinero. La cabecera los cuenta y la leyenda los nombra.
- El día los lista con "A mi calendario" y "Cambiar". De hoy en adelante ofrece "Agregar un recordatorio".
- "Tus recordatorios" cierra la pantalla en el teléfono y en el computador, con "Nuevo".
- La hoja `#modal-recordatorio` se apila sobre la del día. Eliminar va en su propia fila (DIS.12, R53) y deja "Deshacer".

### D4. Al teléfono, con el mismo archivo de los pagos

`calendarioICS()` sale de `generarICS()` en `infra/calendario-ics.js`: un formato en un solo lugar. Un evento por fecha del próximo año (237 D2), con `UID` `id-fecha@finko`, `SEQUENCE` = `version` y dos alarmas (los días antes y a la hora). `entregarArchivo()` (`infra/csv.js`) lo entrega: en iPhone por Compartir, en el resto se descarga (237 D5). Ajustes usa la misma función.

### D5. El permiso se pide con el primer recordatorio

Quien crea un recordatorio pidió que le avisen: si las notificaciones nunca se activaron y el navegador aún no preguntó, Finko pregunta ahí. Si dice que sí, quedan activas (`config.notificaciones`). Si no, el recordatorio igual sale en Inicio y en el Calendario. Es la única excepción a "el permiso se pide desde Ajustes"; con la pregunta ya respondida, Finko no vuelve a preguntar.

### D6. En el aviso de Finko y en Por resolver

El motor suma `recordatorio` (severidad alta, sección `agenda`, sin monto) desde el primer día de aviso hasta el día. Interrumpe: suena al abrir ("Hoy: Cita en el banco", "Mañana: …", "En 3 días: …") y lleva a `#agenda`. En el teléfono, Inicio lo pone en "Por resolver" con "los demás avisos" (284 D2), sin color y con "Ver". En el computador, en el panel de avisos de Inicio (`#panel-avisos`), con la etiqueta "Recordatorio".

## Lo que no cambia

Los pagos: sus avisos, su archivo y su bloque de Ajustes. El 066 D1 (sin push con la app cerrada: eso lo da el calendario del teléfono; el push con cuenta sigue en MEJ.6b).

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| `RRULE` en el archivo (la primera versión) | contradice el 237 D2; la quincena necesitaba dos series y el 29, 30 y 31 un `BYSETPOS` |
| Un recordatorio unido a un pago | repetía el aviso del pago y el archivo de Ajustes (ADR 091: un hecho se informa una vez) |
| Generador `.ics` propio | dos formatos para lo mismo (fuente única) |
| Guardar los recordatorios en `S.compromisos` | no son dinero: entrarían a las sumas, al lote y a lo vencido |
| Pedir el permiso solo desde Ajustes | quien acaba de pedir un aviso no sabe que tiene que ir a Ajustes a activarlo |

## Consecuencias

### Positivas

- Lo que no es un pago tiene su lugar y su aviso, con Finko abierta o cerrada.
- Un solo generador y una sola entrega para todo lo que va al calendario del teléfono.

### Negativas / Restricciones

- **El archivo es una foto del próximo año** (como el 237): un recordatorio anual lleva un evento, y al cambiarlo en Finko el del teléfono no cambia solo. La hoja lo dice al guardar un cambio y al borrar.
- **Google Calendar ignora las alarmas de un archivo importado** (237); el Calendario del iPhone y el de Samsung las respetan.
- **Sin perfil de niño:** la hoja no abre en el modo niño.
- **No se verificó en un iPhone ni un Android reales** (queda en la lista de REV.3b).
