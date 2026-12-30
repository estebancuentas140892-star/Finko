# Historial de cambios de las políticas

> Registro público y versionado de todo cambio en los documentos legales de Finko.
> La app compara la versión aceptada por el usuario contra la vigente para decidir
> si pide re-aceptación (LEG.2).

## En pocas palabras

Cada vez que un documento legal cambia, aquí queda constancia de qué cambió, cuándo y por qué. Así siempre puedes saber exactamente qué versión aceptaste y qué ha cambiado desde entonces.

## Registro

| Fecha | Documento | Versión | Cambio |
|---|---|---|---|
| 2026-12-30 | Todos | 0.3 | Cambio importante: los diez documentos pasan a tres (Tus datos, Términos de uso, y Marcas y licencias), escritos por preguntas. Ahora dicen que hay una cuenta opcional con copia en la nube, que la voz puede pasar por el navegador y qué se guarda de un niño. Todos aceptan de nuevo. El contacto dice que está por definir ([ADR 398](../DECISIONS/398-privacidad-y-terminos-por-preguntas.md)). |
| 2026-12-24 | Licencias de terceros | 0.1 | Cambio menor: se suma la fuente tipográfica Onest (OFL-1.1), que Finko usa en el teléfono ([ADR 301](../DECISIONS/301-el-estilo-nuevo.md)). |
| 2026-12-23 | Política de privacidad | 0.2 | Cambio importante: quien ya usa Finko la acepta de nuevo (LEG.3). Reúne las consultas a internet que se sumaron desde la 0.1: tasas de cambio y dólar del día (4.4), tasa de usura (4.5) y lectura con IA de la foto de un recibo (4.6). En el teléfono de un niño no se pide: aceptó un adulto por él. |
| 2026-12-19 | Política de privacidad | 0.1 | La sección 4.6 y el resumen dicen que, con internet, la foto de un recibo se lee con IA: va a una función de Finko en Supabase y de ahí a Groq, con una sesión anónima sin datos de la persona, y no se guarda en la nube. Un PDF sigue sin salir del dispositivo ([ADR 241](../DECISIONS/241-leer-recibos-con-ia-abierta.md)). Cambia el uso de la información: queda pendiente decidir la re-aceptación en la revisión jurídica (LEG). |
| 2026-12-17 | Política de privacidad | 0.1 | Cambio menor: la sección 4.6 nueva describe el lector de recibos ([ADR 228](../DECISIONS/228-lector-de-documentos-en-el-telefono.md)): lee fotos y PDF en el dispositivo, el documento no se envía a nadie y el lector se descarga una vez del mismo hosting de la app. |
| 2026-12-17 | Licencias de terceros | 0.1 | Cambio menor: la sección 1.5 nueva lista las librerías del lector de recibos (Tesseract.js, su modelo de español, PDF.js y jsQR, todas Apache 2.0) y la 2.1 las nombra como la única excepción a "sin librerías en ejecución" ([ADR 228](../DECISIONS/228-lector-de-documentos-en-el-telefono.md)). |
| 2026-12-17 | Política de privacidad | 0.1 | Cambio menor: la sección 4.5 nueva describe la consulta mensual de la tasa de usura a datos.gov.co (Superintendencia Financiera) y las secciones 3 y 5 la nombran ([ADR 225](../DECISIONS/225-inflacion-y-usura-al-dia.md)). La consulta no lleva ningún dato de la persona y se apaga con el mismo interruptor. |
| 2026-12-17 | Política de privacidad | 0.1 | Cambio menor: la sección 4.4 dice que Finko consulta el dólar del día una vez al día, aunque no tengas fijos en otra moneda, y que el interruptor está en "Valores al día" ([ADR 224](../DECISIONS/224-valores-al-dia.md)). Lo que viaja no cambia: solo el código de la moneda. |
| 2026-12-17 | Política de privacidad | 0.1 | Cambio menor: las secciones 4.4 y 5 dicen que la consulta de tasas de cambio se puede apagar en Ajustes ([ADR 223](../DECISIONS/223-integraciones-por-una-sola-puerta.md)). Lo que viaja no cambia: solo el código de la moneda. |
| 2026-12-16 | Política de privacidad | 0.1 | Cambio menor: se describe la consulta de tasas de cambio (sección 4.4) para los gastos fijos en otra moneda ([ADR 222](../DECISIONS/222-gastos-en-cualquier-moneda.md)). Solo viaja el código de la moneda, nunca datos financieros; el modelo local-only no cambia. |
| 2026-11-05 | Licencias de terceros | 0.1 | Cambio menor: se suma la fuente tipográfica Plus Jakarta Sans (OFL-1.1), que la identidad visual de Finko usa en títulos y cifras ([ADR 127](../DECISIONS/127-identidad-bosque-y-sol.md)). |
| 2026-08-15 | Términos y condiciones, Política de privacidad, Tratamiento de datos personales, Aviso de cookies, README | 0.1 | Cambio menor: la cláusula de cambio de modelo (CFG.4) deja de describir una decisión pendiente y confirma la que se tomó ([ADR 043](../DECISIONS/043-sincronizacion-multidispositivo-y-cuentas.md), Aceptado). Finko no incorpora cuentas ni sincronización. El fondo no cambia: el modelo local-only sigue siendo el mismo que describían los borradores desde el día uno. |
| 2026-07-09 | Todo el paquete (10 documentos) | 0.1 | Primera redacción de los documentos. |

## Criterio de re-aceptación

- **Cambio importante** (pide re-aceptación en la app): modificaciones que alteren derechos u obligaciones del usuario, el modelo de datos (por ejemplo, si la cláusula CFG.4 se reabriera y Finko pasara a ofrecer cuentas o sincronización), el alcance de la responsabilidad o el uso de la información.
- **Cambio menor** (solo se registra aquí): correcciones de redacción, datos de contacto, actualizaciones de la lista de licencias o marcas, aclaraciones que no cambian el fondo. La entrada del 2026-08-15 es de este tipo: confirma por escrito una decisión ya tomada, sin alterar el modelo que los documentos describían.
