# ADR 223 - Integraciones gratuitas: una sola puerta a internet y lo demás dentro de Finko

**Estado:** Aceptada. Aplicada en INT.1, INT.2 y REC.2 (2026-12-17).
**Fecha:** 2026-12-17
**Autores:** el pedido del usuario (2026-12-17: ampliar Finko con APIs y funciones inteligentes "sin gastos obligatorios, suscripciones ni facturación por uso", con una arquitectura central de integraciones y protección contra costos); Claude Opus 5.5 (investigación, informe e implementación).
**Relación:** **Extiende** el [ADR 222](222-gastos-en-cualquier-moneda.md): las tasas siguen consultándose desde el teléfono (su D2 queda igual) y ahora pasan por una capa común. **Respeta** el [ADR 066](066-motor-unico-de-avisos.md) D1 (sin push ni fondo) y el [ADR 004](004-eliminar-tasa-usura.md) (sin usura). **Extiende** REC.1 (`detectarGastosRecurrentes`). Respeta las reglas 2, 3, 9 y 10 de `CLAUDE.md`. Sin migración.

---

## Contexto

El informe "Finko: integraciones gratuitas y funcionalidades inteligentes" (Claude Docs, 2026-12-17) evaluó monedas, indicadores colombianos, notificaciones, gastos recurrentes, facturas, IA y Open Finance con la clasificación del usuario (A gratuita y sostenible, B gratuita con límites, C costo bajo, D no viable). Conclusión: todo lo pedido se resuelve con una sola fuente externa (Frankfurter, ya en producción) y lógica propia. La primera etapa toma lo de categoría A que no pide diseño nuevo.

## Decisión

### D1. Toda consulta externa pasa por `infra/fuentes.js`

Un registro (`FUENTES`) nombra cada fuente lógica (`tasas`) con su URL, su tiempo límite (6 s), su tope por sesión (60), los fallos que la pausan (3) y la pausa (30 min). `pedirFuente(id, ruta)` aplica en orden: interruptor de la persona, interruptor de la fuente, conexión, pausa, tope, pedido igual en curso compartido, tiempo límite y validación del dominio. Un 4xx no cuenta como fallo (es la pregunta, no la fuente); red caída, 5xx o respuesta inválida sí. Cualquier "no" devuelve `null` y el dominio sigue con lo guardado. Los contadores viven en memoria: no se guardan ni viajan con la nube.

### D2. La persona puede apagar los servicios externos

Ajustes, "Tus datos", trae "Tasas de cambio" con el interruptor "Consultar la tasa del día en internet" (`S.config.serviciosExternos`, encendido salvo que se apague; viaja con `config`). Apagado, Finko no sale a la red: usa la última tasa guardada o la escrita. La Política de privacidad lo dice (4.4 y 5, cambio menor).

### D3. Historial local de tasas y la tasa de un día pasado

`S.config.cotizaciones.historial[M]` guarda las tasas de referencia que llegan (no las escritas a mano), una por fecha, las últimas 90, como `[fecha, tasa, fuente, indirecta]`. `cotizacionEnFecha(M, fecha)` da la del último día publicado hasta esa fecha si no tiene más de 4 días, sin red. "Pagado por fuera" la usa para el vencimiento que salda; sin ella, sigue con la última tasa del fijo.

### D4. Actualización inteligente

Una tasa de referencia cuya fecha ya es la de hoy (o de mañana: la TRM se publica el día hábil anterior) no se vuelve a pedir. La regla de 12 horas sigue para las demás, también para la escrita por la persona.

### D5. REC.2: el concepto en los gastos recurrentes

El concepto de un gasto es su descripción (la del extracto) o su nota, sin mayúsculas, tildes, números ni signos. Dos conceptos distintos nunca se juntan; un gasto sin concepto se junta por el valor (5 %), como en REC.1. Con el mismo concepto y cadencia mensual, el valor puede variar hasta 20 % y se sugiere el promedio ("Pagas unos $88.300 en Energía EPM cada mes"). La clave de "No es un gasto fijo" lleva el concepto y no el valor, para que un valor que varía no vuelva a preguntar; sin concepto, la clave de REC.1 no cambia. No se sugiere lo que ya es un fijo activo: con concepto, uno de la misma frecuencia cuyo nombre comparte una palabra de 4 letras o más; sin concepto, uno de la misma frecuencia y valor.

## Alternativas rechazadas

- **Mover las tasas a una Edge Function de Supabase con `pg_cron`:** cabe en el plan gratis (500.000 llamadas), pero exige cuenta, se pausa sin uso y revierte el ADR 222 D2. Queda a decisión del usuario.
- **Contadores de consumo guardados en `S.config`:** cada pedido escribiría la configuración y la nube la subiría. La caché de cada dominio ya evita consultar entre sesiones; el tope por sesión corta los errores que repiten pedidos.
- **Firebase Cloud Messaging o Web Push con servidor:** piden servidor y revierten el ADR 066 D1. El recordatorio que avisa con Finko cerrada, si se hace, va por el calendario del teléfono (.ics), con su propio ADR.
- **IA externa para recurrencias o análisis:** manda movimientos a un tercero; las reglas propias bastan.
- **Un margen de 20 % sin concepto:** junta gastos distintos del mismo valor aproximado y llena la pantalla de sugerencias falsas.

## Consecuencias

- **Positivas:** una sola puerta para cualquier fuente futura, con interruptor, tope y pausa; las tasas de días pasados sin red; recurrencias por comercio y con valores que varían.
- **Negativas:** la clave de una sugerencia con concepto es nueva: lo descartado en REC.1 con un gasto que traía nota puede volver a salir una vez. El tope y la pausa son por sesión: una sesión nueva vuelve a intentar.
- **Riesgo:** una fuente nueva sigue pidiendo cambiar la CSP (`connect-src`) y la Política de privacidad; la capa no lo evita, lo ordena.
