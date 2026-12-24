# Política de privacidad de Finko

**Versión:** 0.2 (borrador, pendiente de revisión jurídica)
**Fecha:** 2026-12-23
**Aplica a:** Finko en su modelo local-only (`https://finko-brown.vercel.app`).

---

## En pocas palabras

- **Tus datos financieros nunca salen de tu dispositivo.** Finko no tiene servidores, ni cuentas, ni bases de datos. Nadie en Finko puede ver lo que registras.
- Finko **no recolecta nada**: sin analytics, sin rastreadores, sin publicidad, sin cookies.
- Lo único que viaja por internet es la descarga de la app misma (los archivos que la componen), como al abrir cualquier página web. Si escaneas la foto de un recibo con internet, Finko la manda a leer con inteligencia artificial y no la guarda; sin internet, la lee en tu dispositivo (sección 4.6).
- Tú controlas todo: exportas, importas o borras tu información desde Ajustes cuando quieras.

---

## 1. El principio: privacidad por diseño

Finko fue construida para que la privacidad no dependa de promesas sino de arquitectura. La aplicación no tiene servidor propio ni sistema de cuentas: técnicamente no existe un lugar donde Finko pueda recibir, almacenar o procesar tu información. Esta política describe ese modelo y lo que sí ocurre cuando usas la app.

## 2. Qué información registras y dónde vive

2.1. Al usar Finko ingresas información financiera personal: ingresos, gastos, deudas, ahorros, metas, cuentas, recordatorios y preferencias de la app.

2.2. Toda esa información se guarda **exclusivamente en el almacenamiento local (`localStorage`) del navegador de tu dispositivo**. No se transmite a Finko ni a terceros, no se respalda en ninguna nube y no se sincroniza con otros dispositivos.

2.3. Finko no te pide nombre, correo, teléfono, documento de identidad ni ningún dato de contacto. No hay registro ni inicio de sesión.

## 3. Qué NO hace Finko

- No usa herramientas de analítica ni de medición de audiencia.
- No usa cookies (ver el [Aviso de cookies y almacenamiento local](aviso-de-cookies.md)).
- No muestra publicidad ni comparte información con anunciantes.
- No incluye SDKs ni scripts de terceros. Las únicas consultas a servicios externos mientras la usas son las de los valores al día (sección 4.4): el dólar del día, la tasa de usura del mes y, si tienes gastos fijos en otra moneda, su tasa; y la lectura con IA de la foto de un recibo que escanees (sección 4.6).
- No vende, alquila ni cede datos, porque no los tiene.

## 4. Lo único que viaja por internet: la descarga de la app

4.1. Finko es una aplicación web. Para instalarla o actualizarla, tu navegador descarga los archivos de la app (HTML, CSS, JavaScript, iconos) desde el proveedor de hosting (Vercel Inc.), que sirve archivos estáticos.

4.2. Como cualquier servidor web, el proveedor de hosting procesa datos técnicos de la conexión (por ejemplo, la dirección IP y el navegador usado) para entregar los archivos y proteger su infraestructura. Ese procesamiento es propio del hosting y ocurre bajo las políticas de Vercel; **no incluye ninguno de tus datos financieros**, que nunca se envían.

4.3. Una vez instalada, la app funciona sin conexión: el service worker guarda una copia local de los archivos y solo vuelve a la red para buscar actualizaciones de la propia app.

4.4. **Tasas de cambio.** Una vez al día, Finko consulta el dólar del día (la TRM) para mostrártelo en Ajustes, en "Valores al día". Y si registras un gasto fijo que te cobran en otra moneda (por ejemplo, euros), consulta también su tasa de referencia. Las dos consultas van a Frankfurter (`api.frankfurter.dev`), un servicio público y gratuito que publica tasas de bancos centrales, incluida la TRM del Banco de la República. La consulta solo dice qué moneda quieres convertir a pesos: **no lleva ninguno de tus datos financieros**, ni el valor de tus gastos, ni quién eres. Como cualquier conexión, ese servicio ve datos técnicos (la dirección IP y el navegador). Sin conexión, Finko usa la última tasa guardada en tu dispositivo o la que escribas tú. Puedes apagar estas consultas en Ajustes, en "Valores al día": desde ese momento Finko no se conecta a ningún servicio de tasas.

4.5. **Tasa de usura.** Una vez al mes, Finko consulta la tasa de interés bancario corriente que certifica la Superintendencia Financiera, publicada en el portal de datos abiertos del Estado (`www.datos.gov.co`), para mostrarte la tasa de usura vigente y avisarte si una deuda la supera. La consulta es la misma para todos: **no lleva ninguno de tus datos**, ni tus deudas, ni sus tasas. Como cualquier conexión, ese servicio ve datos técnicos (la dirección IP y el navegador). Si la consulta falla, Finko no muestra la usura. Se apaga con el mismo interruptor de la sección 4.4.

4.6. **Lector de recibos.** Si escaneas la foto de un recibo o una factura y tienes internet, Finko la envía, sin ningún otro dato tuyo, a una función propia en Supabase (servidores en São Paulo, Brasil), que la pasa a Groq (Estados Unidos) para que un modelo de inteligencia artificial abierto la lea y devuelva su texto. Para que esa función solo atienda a Finko, la app crea una sesión anónima en Supabase: no lleva tu nombre, tu correo ni tus datos financieros. Finko no guarda la foto en la nube; Groq la procesa según sus propias políticas. Sin internet, o si ese servicio no responde, Finko lee la foto **en tu dispositivo**. Un PDF siempre se lee en tu dispositivo y no se envía a nadie. La primera vez, la app descarga su lector propio (unos 4 MB) desde el mismo proveedor de hosting de la sección 4.1 y lo guarda para funcionar sin conexión. Finko no registra nada de lo que lee sin que tú lo confirmes.

## 5. Tus controles

Desde la sección Ajustes puedes, en cualquier momento:

- **Exportar** un respaldo completo de tus datos (archivo JSON) o tus gastos (CSV).
- **Importar** un respaldo para restaurar o mover tu información a otro dispositivo.
- **Borrar todos los datos** de la app en el dispositivo.
- **Apagar las consultas de valores al día** en internet: tasas de cambio y tasa de usura (secciones 4.4 y 4.5).

Borrar los datos de navegación del sitio desde el navegador tiene el mismo efecto que borrar desde Ajustes: la información se elimina de forma definitiva, sin copia en ninguna parte.

## 6. Tu responsabilidad: el respaldo

La contraparte de que nadie más tenga tus datos es que nadie puede recuperarlos por ti. Si el dispositivo se pierde, se daña o se borra su almacenamiento, la información solo sobrevive si exportaste un respaldo. La app te avisa cuando el espacio local se acerca al límite y te sugiere exportar.

## 7. Menores de edad

Finko no recolecta datos de nadie, incluidos menores de edad. Si un menor usa la app, su información queda igualmente solo en el dispositivo, bajo el control de quien lo administre.

## 8. Cambios a esta política

8.1. Cualquier cambio se registra en el [Historial de cambios](historial-de-cambios.md) y, si es importante, la app pedirá tu aceptación de la versión nueva.

8.2. **Cambio de modelo:** esta política describe el modelo local-only vigente. Esa decisión ya se tomó de forma explícita (2026-08-15): Finko no ofrece cuentas ni sincronización. Si se reabriera en el futuro, esta política se reescribirá por completo antes de activar esas funciones, identificando responsable del tratamiento, finalidades, encargados y canales para ejercer tus derechos, y se pedirá tu consentimiento expreso.

## 9. Contacto

Preguntas o solicitudes sobre privacidad: `[PENDIENTE: correo de contacto]`. El marco de derechos sobre datos personales en Colombia está en la [Política de tratamiento de datos personales](tratamiento-de-datos-personales.md).
