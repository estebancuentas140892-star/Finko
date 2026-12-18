# ADR 231 - Los pagos que avisa tu banco (Etapa 4 de la nueva etapa de mejoras)

**Estado:** Aceptada y aplicada (2026-12-18, SW v959), sobre el lector de documentos del [ADR 228](228-lector-de-documentos-en-el-telefono.md).
**Fecha:** 2026-12-17
**Autores:** Esteban (pedido: "una IA gratuita que esté pendiente de los mensajes de texto, el correo o las notificaciones y pregunte: veo que realizaste un pago, ¿deseas que se agregue?", "de la forma que sea más fácil para el usuario"; aprobó el plan por etapas con la decisión 2: los mensajes del banco son su propia iniciativa); Claude Opus 5.5 (análisis e implementación).
**Relación:** **Saca** de NUBE.4 la pieza "compartir texto" (HF.4f del [ADR 091](091-un-hecho-financiero-se-informa-una-vez.md)), que el [ADR 138](138-la-poda-del-tablero-del-13-de-noviembre.md) D2 había dejado en "no iniciar" junto con traer movimientos del banco: compartir un mensaje no trae nada solo ni toca el ADN 3, y Esteban lo pidió. El resto de NUBE.4 (extracto, conciliación, Finko Conectado) sigue igual. **Usa** el lector del ADR 228 (`infra/lector-pesos.js` para montos y fechas, la hoja de resultado con sus tres destinos) y la acción de arranque del [ADR 144](144-lo-que-finko-muestra-fuera-de-la-app.md) D4 (lista cerrada, se borra de la dirección al leerla).

---

## Contexto

1. **Una página web no puede leer los SMS, el correo ni las notificaciones de otras apps.** No hay API para eso en ningún navegador. Android lo permite solo a una app nativa con permiso de notificaciones, que exige tienda, firma y un paso de compilación (ADN 1). La única API de SMS de la web (WebOTP) lee solo un código de verificación pedido por la misma página.
2. **Lo que sí se puede, gratis y sin servidor:**
   - **Android** (Chrome, Finko instalado): Finko aparece en "Compartir" de cualquier app con el [Web Share Target](https://web.dev/web-share-target). Desde el SMS o la notificación del banco, "Compartir" y "Finko" abren la app con el texto.
   - **iPhone:** Safari no tiene Web Share Target (el [error 194593 de WebKit](https://bugs.webkit.org/show_bug.cgi?id=194593) sigue abierto en diciembre de 2026). Queda copiar el mensaje y pegarlo en Finko.
   - **Correo:** reenviar a una dirección de Finko pediría un servidor que reciba correos (ADN 3 y un costo). Copiar y pegar funciona igual que con un SMS.
3. **No hace falta una IA.** Los mensajes de los bancos colombianos son plantillas fijas: verbo ("Compraste", "Pagaste", "Transferiste", "Recibiste"), monto con `$`, comercio o destinatario, fecha y los últimos dígitos de la cuenta o la tarjeta. Unas reglas los leen en el teléfono, sin internet y sin mandar datos a nadie. Una IA gratuita en la nube vería los movimientos de la persona y fallaría sin red.
4. **El lector de recibos ya resolvió la mitad.** Su hoja muestra lo leído y ofrece registrar un gasto, abonar a una deuda o pagar un gasto fijo, siempre con confirmación (ADR 228 D9). Un mensaje del banco es otra forma de entrada a la misma hoja.

## Decisión

### D1. Finko no lee mensajes solo: la persona se los pasa

Nada corre en segundo plano ni pide permisos de SMS o notificaciones. La persona comparte o pega el mensaje; desde ahí Finko hace el resto. Es el único camino gratuito, sin servidor y que respeta el ADN.

### D2. Una sola puerta: la hoja del lector

"Escanear un recibo" suma "Pegar un mensaje del banco". El texto pasa por `interpretarMensaje()` (pura, en `documentos/`) y cae en la misma hoja de resultado, con los mismos destinos y la misma regla: **nada se guarda sin que la persona lo confirme en su formulario**. Si el mensaje dice que el dinero entró ("Recibiste", "te consignaron", "abono a tu cuenta"), el destino es "Anotar como ingreso".

### D3. Cómo llega el mensaje en cada teléfono

- **Android:** `share_target` en `manifest.json`, por GET, con parámetros propios (`fk_titulo`, `fk_texto`, `fk_url`) para no chocar con otros. Al arrancar, si vienen, se borran de la dirección (como `?accion=`, ADR 144 D4) y se abre la hoja con el texto. Fuera del onboarding o en el perfil de un niño, se ignoran.
- **iPhone y computador:** "Pegar un mensaje del banco" lee el portapapeles con el permiso del sistema. Si el sistema no lo permite, muestra un campo de texto para pegar a mano.

### D4. Reglas, no IA

`interpretarMensaje()` reconoce el sentido (sale o entra) por el verbo, el monto con `leerMonto()`, el comercio o destinatario tras "en" o "a", la fecha con `leerFecha()` y el banco por su nombre al inicio. Lo que no reconoce queda en null y la hoja lo pide (ADR 228: nunca se completa con un supuesto). Un mensaje sin monto dice "No encontré un pago en este mensaje" y deja el texto a la vista. El texto del mensaje no se guarda: solo el registro que la persona confirme, con el comercio en la nota.

### D5. Sin anotar dos veces

Si ya hay un gasto con el mismo monto en la misma fecha o el día anterior, la hoja lo dice antes de seguir ("Ya anotaste $45.900 el 17 de diciembre") y deja continuar: puede ser otra compra igual.

## Alternativas descartadas

- **Leer las notificaciones con una app nativa** (Android): exige tienda, compilación y mantener otra app; rompe el ADN 1.
- **Una IA gratuita en la nube** que lea el mensaje: manda los movimientos de la persona a un tercero, falla sin red y sus planes gratuitos cambian sin aviso.
- **Reenviar correos a Finko:** pide un servidor que reciba correo (ADN 3) y un costo.
- **Atajos de iPhone** que abran Finko con cada SMS del banco: posible con la misma dirección de Android, pero configurarlo pide pasos que no todo el mundo sabe dar. Queda para después, con una guía, si Esteban lo pide.

## Consecuencias

- El caso más común (compra con tarjeta o pago desde la cuenta) se anota en tres toques en Android y cuatro en iPhone, sin escribir el monto.
- Las reglas se afinan con mensajes reales: Esteban aporta de 10 a 20 con los datos tapados. Cada formato nuevo es una prueba más, no código nuevo.
- `manifest.json` cambia: el navegador puede tardar en ver el destino de "Compartir" hasta que actualice la app instalada.
- **Al aplicarse (MEJ.4):** la hoja abre con el campo para pegar y ofrece "Pegar lo que copiaste" solo si el navegador deja leer el portapapeles: leerlo al entrar pedía un permiso antes de que la persona viera para qué. Registrar suma la fila "Un mensaje del banco", que abre ese mismo campo. La categoría sale del último gasto con ese comercio y, si no hay, de una lista corta de comercios conocidos; si no, queda vacía. El ingreso abre "Ingreso puntual" con monto, fecha y "De X".
- **Con el primer mensaje real (MEJ.4b, 2026-12-18):** uno del Banco de Bogotá dejaba el comercio al final, antes de "¿Dudas? Llama a la Servilinea", y Finko no lo encontraba. El nombre ahora termina también en el cierre que ponen los bancos ("Dudas", "Inquietudes", "Info", "Llama", "fue aprobada"), sin la pasarela antes del asterisco ("PAYU*NETFLIX" es Netflix) ni la ciudad que el datáfono le pega ("AMAZON COM BOGOTA" es Amazon.com). Y si el banco que escribe tiene una sola cuenta activa de la persona, el gasto sale de ella (o el ingreso entra a ella); con dos cuentas de ese banco o con tarjeta de crédito, la elige la persona.
