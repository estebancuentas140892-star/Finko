# ADR 241 - Leer recibos con IA abierta cuando hay internet

**Estado:** Propuesta. Código listo (LEC.8, 2026-12-19, SW v973); se activa cuando la función `leer-recibo` esté publicada en Supabase con su clave.
**Fecha:** 2026-12-19
**Autores:** Esteban (pedido: "conectar Finko a una API lectora y solo usar la interna cuando no haya internet", con la condición de que el lector "sea open source y esté bien recomendado"); Claude Opus 5.5 (comparación e implementación).
**Relación:** **Supera el D1 del [ADR 228](228-lector-de-documentos-en-el-telefono.md)** ("todo se lee en el teléfono") para fotos, con internet y con sesión; el resto del 228 sigue igual. Usa la cuenta y el proyecto de Supabase del [ADR 096](096-finko-en-la-nube-con-supabase.md). No toca el ADN, el schema de `fk_v1` ni la CSP (la función vive en el dominio de Supabase, ya permitido); sin dependencias nuevas en la app.

---

## Contexto

El lector del 228 (Tesseract en el teléfono) lee letra por letra. Con un esfero encima, papel térmico o la compresión de WhatsApp se confunde: el caso de referencia es un tiquete de notaría de $10.800 cruzado por un esfero (PR 20 y 25), que necesitó reglas a mano para cada error. Un modelo de visión entiende el recibo completo y deduce el número tapado por el contexto.

## Decisión

### D1. Con internet y sesión, la foto la lee un modelo de visión abierto

Si hay internet y la persona inició sesión en su cuenta de Finko, la foto (en color, 1600 px de lado, JPEG) va a la función `leer-recibo` de Supabase. Devuelve el texto del recibo línea por línea, y Finko lo interpreta con las mismas reglas de `logic.js`. La hoja dice "Leyendo con IA" y el texto sale como "Texto leído con IA".

Sin internet, sin sesión, si la función falla o tarda más de 25 s, lee Tesseract como antes, y la hoja lo avisa siempre, aunque la lectura salga bien: "Esta factura o recibo lo leyó el lector propio de Finko, que aún está en prueba. Revisa bien los datos.", precedido de "No hay internet." o "La lectura con IA no respondió." cuando ese es el motivo (ajuste del mismo día, a pedido; antes no se avisaba sin sesión). Un PDF nunca sale del teléfono: si trae texto no hace falta, y si es escaneado sigue con Tesseract.

### D2. El modelo: Qwen3.8-27B en el plan gratuito de Groq

Condición del pedido: sin presupuesto, gratis hoy y con un resultado excelente. Qwen3.8-27B es un modelo abierto de Qwen (pesos publicados en Hugging Face) que lee imágenes, y Groq lo sirve gratis sin tarjeta: 10 pedidos por minuto, 100 por día, 8.000 tokens por minuto y 200.000 por día (2026-12-19). Cada foto cuenta 2.048 tokens: alcanza para unos 60 recibos al día entre todas las personas de Finko. Al pasar el límite, Groq responde 429 y la app lee con Tesseract.

Descartados:
- **Planes pagos** (Qwen3-VL en DeepInfra, unos $2 COP por recibo; Claude, Gemini, Google Vision): piden tarjeta.
- **Modelos gratuitos de OpenRouter** (Nemotron 3.5 Super VL): 50 pedidos al día para todos y el proveedor gratuito puede guardar lo que recibe.
- **Plan gratuito de Gemini**: el modelo no es abierto y Google usa esos datos para mejorar sus productos.
- **Modelos de solo OCR** (PaddleOCR-VL, GLM-OCR): encabezan OmniDocBench pero transcriben sin entender, y ningún proveedor los da gratis.
- **Servidor propio con GPU**: cuesta.

Al ser abierto, el mismo modelo se puede mover a otro proveedor cambiando dos líneas de la función, si el plan gratuito cambia.

### D3. La clave vive en Supabase, y solo una sesión la gasta

La clave de Groq es un secreto de la Edge Function (`GROQ_API_KEY`), nunca en el repo ni en el teléfono. La función responde solo a quien trae un token de sesión válido (lo comprueba con `/auth/v1/user`): un extraño no puede gastar el cupo diario. La fuente está en `supabase/funciones/leer-recibo.js` y se pega en el editor del panel, igual que los SQL de `supabase/`.

## Consecuencias

- Con sesión e internet, la foto sale del teléfono hacia Supabase y Groq (Estados Unidos). Es la excepción al D1 del 228; el resto de Finko no cambia.
- Sin costo. El cupo diario es compartido: si Finko crece, se agota antes y más lecturas caen en Tesseract.
- Groq marca el modelo como vista previa: puede cambiar o retirarse. La app no se rompe, lee con Tesseract.
- iPhone: igual que en Android; necesita internet y la sesión iniciada.
- Pendiente: medir la precisión con el tiquete de la notaría y los recibos de LEC.6b cuando la función esté publicada.

---

## Resolución en implementación (2026-12-19, sin cuenta)

- **D1 y D3, sin pedir cuenta:** "con sesión" dejaba la IA para nadie, porque la nube solo tenía invitados. Ahora, sin cuenta, Finko crea sola una **sesión anónima** de Supabase (`sesionParaLeer()` en `infra/nube.js`, clave `fk_nube_lector`, aparte de la cuenta) y la renueva. Con cuenta, usa la de la cuenta. La función `leer-recibo` no cambia: sigue exigiendo un token válido del proyecto, y Supabase limita las sesiones anónimas nuevas por IP (30 por hora por defecto).
- **La sesión anónima no guarda nada:** [`supabase/004-lector-sin-cuenta.sql`](../../supabase/004-lector-sin-cuenta.sql) suma una regla restrictiva que le niega la tabla `registros`; sin registros tampoco puede pedir el código de un niño. Su prueba está en `pruebas-seguridad.sql`.
- **El aviso:** desaparece el motivo `sin-sesion`; con internet siempre se intenta la IA y, si falla, el aviso dice "La lectura con IA no respondió."
- **Requisito en el panel:** "Allow anonymous sign-ins" encendido (Authentication > Sign In / Providers). Si está apagado, la IA no lee y lee Tesseract, como antes.
- **Descartadas:** abrir la función a la clave pública (cualquiera que lea el código de la app gastaría el cupo sin el límite por IP) y exigir cuenta con correo (la persona tendría que registrarse para leer un recibo).
- **Privacidad:** la sección 4.6 de la política dice ahora que la foto sale con internet. La re-aceptación queda para la revisión jurídica (LEG).

---

## Sin internet: un modelo de visión en el teléfono, probado y descartado (2026-12-19)

Pedido: sumar una IA abierta y pequeña que lea en el teléfono sin internet, "siempre y cuando no afecte la experiencia de usuario y la app no se vuelva lenta". Se midió con transformers.js (la misma librería que correría en el navegador) sobre cuatro fotos reales (notaría impresa con esfero, Cañaflecha, Quiruequipos y la forma multiusos, las tres a mano) y dos versiones malas de la notaría (comprimida como WhatsApp y girada).

| Modelo (q4/q8) | Descarga | Totales bien | Nota |
|---|---|---|---|
| Florence-2 base | ~180 MB | 0 de 4 | notaría "10.000", lo demás ilegible |
| SmolVLM 256M y 500M | 250-490 MB | 0 de 4 | se acercan ("9200", "6.502") sin acertar |
| Granite Docling 258M | ~310 MB | 0 de 2 | entra en bucle |
| LFM2.5-VL 450M | ~350 MB | 0 de 3 | notaría "10.000 €" |
| Qwen3.5 0,8B | ~700 MB | 1 de 4 | lee la notaría completa (2 de 3 versiones); la de WhatsApp entra en bucle; a mano falla |

Tiempo de Qwen3.5 0,8B por recibo en un servidor de 4 núcleos: 55 s; con un solo hilo, 98 s. En Safari la app no tiene aislamiento de origen (COOP/COEP), así que el motor corre en un hilo y en WASM, más lento que eso: varios minutos por recibo en un iPhone, y 700 MB en la memoria de una pestaña que iOS cierra antes.

**Decisión:** no se suma. Los modelos que caben en el teléfono no leen mejor que Tesseract, y el único que sí lee lo impreso no cumple la condición (700 MB y minutos por foto). Sin internet sigue Tesseract con su aviso (D1). Se revisa si aparece un modelo de menos de 300 MB que lea la notaría completa, o si Safari corre estos modelos con WebGPU a velocidad útil.
