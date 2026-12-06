# ADR 217 - ¿Dónde lo guardas?: saldo o separado, y el espacio de cada entidad

**Estado:** Aceptada y aplicada entera el 2026-12-06 (GUA.1).
**Fecha:** 2026-12-06
**Autores:** el pedido de Esteban ("aplica las sugerencias de este enlace"), con el lienzo de Claude Design "Finko · ¿Dónde lo guardas?: espacios de ahorro por entidad" (`https://claude.ai/artifact/9LbHMDkT494o8PUUGJaxnG`, fuera del repo; catálogo por entidad, la pantalla, el flujo, los estados, las entidades y las pruebas de ancho); Claude Opus 5.5 (implementación).
**Relación:** **Enmienda** el [ADR 174](174-donde-lo-guardas.md) D2 (el dato `guardadoEn` suma `lugar` y `espacio`) y D3 (cómo se dice: "Nequi · Bolsillo «Viaje»" en vez de "Nequi, bolsillo Viaje"). **Extiende** el motor de preguntas ([ADR 142](142-formularios-por-tarea.md), [208](208-papel-y-teclado.md), [209](209-un-papel-para-cada-operacion.md)) con un opcional de varias pantallas, y se pinta sobre la tarjeta viva del [ADR 216](216-formularios-de-ahorro-con-la-tarjeta-viva.md). **Respeta** el [ADR 020](020-fondo-marcador-de-liquidez.md) (el fondo sigue dentro del saldo) y el ADR 174 D1 (nada de esto crea movimientos ni cambia un cálculo).

---

## Contexto

"¿Dónde lo guardas?" (AH.9) pedía la cuenta y, en un mismo campo, "el nombre del bolsillo". El lienzo encontró tres problemas:

1. **"Bolsillo" es palabra de Nequi y de Bancolombia.** En Nu es Cajita; en Nequi también hay Bolsillo Interesante, Meta y Colchón. Quien tiene Nu no sabe qué escribir.
2. **No se distingue dónde está el dinero.** Puede estar en el saldo disponible (lo ves junto al resto) o separado en un espacio de la entidad (lo ves aparte). Es lo primero que hay que saber para encontrarlo en la app del banco.
3. **Dos preguntas en una pantalla** (la cuenta y el nombre), cuando el resto de los formularios del teléfono pregunta una cosa a la vez.

## Decisión

### D1. El dato: la cuenta, saldo o separado, el espacio y su nombre

`guardadoEn: { cuentaId, lugar, espacio, bolsillo }`:

- `lugar`: `'disponible'` (en el saldo disponible), `'separado'` o `null` (no se dijo).
- `espacio`: el id del espacio en el catálogo de la entidad (`'nequi-bolsillo'`, `'nu-cajita'`); solo si está separado. "No lo veo aquí" no guarda espacio.
- `bolsillo`: el nombre que la persona le puso ("Viaje a Cartagena"), opcional y solo si está separado. El campo conserva su nombre de AH.9.

**Sin migración.** Un dato de AH.9 (`{ cuentaId, bolsillo }`) se lee con `normalizarGuardadoEn`: con nombre de bolsillo estaba separado; sin él, no se sabe (`lugar: null`). El tipo de espacio no se adivina.

### D2. Una pregunta por pantalla

En el teléfono, "Dónde lo guardas" de "Agrega si quieres" abre cuatro pantallas, cada una con su pregunta como título:

1. **¿En qué cuenta lo guardas?** Ninguna viene elegida. "Ahora no" vuelve sin dato; con dato, "Quitar dónde lo guardas" lo borra todo.
2. **¿Dónde tienes ese dinero?** "Piensa en cómo lo ves en tu app de Nequi." Dos tejas con su dibujo: "En mi saldo disponible" (termina ahí) y "Lo tengo separado para ahorrar" ("En una Cajita de Nu." si la entidad tiene un solo espacio; si no, "En un espacio aparte dentro de Nequi.").
3. **¿En qué espacio de Nequi?** Solo con dos o más espacios: la lista de la entidad con su dibujo, su descripción y "A plazo" donde aplica, y "No lo veo aquí".
4. **¿Qué nombre le pusiste a tu Bolsillo?** (o "¿Cómo se llama ese espacio en Davivienda?"). "Omitir" lo deja vacío; "Listo" sigue.

Elegir avanza solo, como en las demás preguntas de elegir. Arriba de cada pantalla, la línea **"Guardado en"** crece paso a paso (Nequi · Separado para ahorrar › Bolsillo › «Viaje a Cartagena»): la pieza de ahora se marca y las de antes se tocan para volver a su pregunta, porque el papel no tiene Atrás.

En escritorio los pasos se ven juntos, cada uno cuando hace falta (elegida la cuenta aparece saldo o separado, y así), sin "Ahora no" ni la línea.

El motor de preguntas gana, para cualquier formulario: `data-sigue-a` (un opcional sigue en otro opcional suyo, si se ve; Atrás vuelve al de antes), `data-opcional-elige` (un opcional que se responde eligiendo, sin "Listo"), `data-saltar` en un opcional (su botón, "Omitir", vacía lo escrito) y `[data-papel-sub]` (los renglones de debajo de una fila del papel).

### D3. El catálogo de espacios por entidad

`ESPACIOS_AHORRO` en `core/constants.js`, por el id de `BANCOS_CO`, con lo verificado en el lienzo:

| Entidad | Espacios |
|---|---|
| Nequi | Bolsillo, Bolsillo Interesante (a plazo), Meta, Colchón |
| Bancolombia | Bolsillo |
| Nu | Cajita |
| Daviplata | Bolsillo |
| Banco Popular | Bolsillo de Ahorro |
| Banco AV Villas | Bolsillo de Ahorro |
| Scotiabank Colpatria (hoy DAVIbank) | Bolsillo |

- **Sin catálogo confirmado** (Davivienda, Banco de Bogotá, Occidente, Lulo Bank, BBVA, Otro): no hay lista; la pregunta pide escribir cómo se llama, con "Aún no tenemos los espacios de Davivienda".
- **Nunca se muestran opciones de otra entidad.**
- **Una entidad de un solo espacio no lo pregunta:** separado en Nu es su Cajita, también al leer un dato que no lo dice.
- **Efectivo no tiene pasos:** "Guardado en Efectivo".
- **Sumar una entidad es una entrada** en `ESPACIOS_AHORRO`.

### D4. Los dibujos

Las tejas de saldo o separado y la lista de espacios llevan dibujos de trazo, del lenguaje propio de Finko ([ADR 023](023-lenguaje-de-iconografia-propio.md)): la cuenta con monedas adentro, la cuenta con un apartado, y un ícono por espacio (bolsillo, bolsillo que rinde, bandera, candado, cajita). El elegido lleva el visto de las teclas de Finko.

### D5. Cómo se dice

- **En el resumen y en la ficha:** "Nequi · Bolsillo" con «Viaje a Cartagena» debajo y cómo encontrarlo: "En tu app lo verás aparte, en tu Bolsillo." En el saldo: "Nequi" con "En el saldo disponible" y "En tu app lo verás dentro del saldo de Nequi." En una línea: "Nequi · Bolsillo «Viaje a Cartagena»".
- **Separado sin espacio del catálogo:** "Davivienda · Separado «Viaje»" y "En tu app lo verás aparte del saldo."
- **En "Guardado aquí" de la cuenta:** "Meta · Bolsillo «Viaje»: ya salió de este saldo", "en el saldo disponible", "separado «Viaje»".
- **La ficha de "Agrega si quieres"** dice "La cuenta y si está separado".

### D6. Cambiar de cuenta

Cambiar a una cuenta de otra entidad quita **solo** lo que era de la anterior (su espacio) y lo dice sobre la pregunta siguiente: "Cambiaste de Nequi a Nu. Quitamos «Colchón», que era de Nequi. Tu nombre «Viaje» sigue aquí." Saldo o separado y el nombre se quedan. A Efectivo, se quita también saldo o separado.

## Consecuencias

- Quien ahorra en Nu, Daviplata o Popular ve las palabras de su app; quien compara Finko con su banco sabe si buscar en el disponible o aparte.
- El dato crece dos campos opcionales; ningún cálculo los lee (ADR 174 D1).
- El motor gana un opcional de varias pantallas reutilizable.
- El catálogo envejece: una entidad que cambie sus nombres se corrige en una línea.

## Ajustes al aplicar

- **El lienzo dibujó el papel crema; se aplicó sobre la tarjeta viva** (ADR 216), que es hoy la piel de Ahorro. La fila "Guardado en" que el lienzo arma dentro del papel va como la línea de arriba de cada pantalla, porque la tarjeta no tiene esa fila mientras se pregunta.
- **El valor dice el nombre de la cuenta** ("Mi Nu · Cajita"), no el corto de la entidad: una persona puede tener dos cuentas de la misma entidad o una "Otro". Las frases sobre la app dicen la entidad ("tu app de Nu"; Nubank se dice Nu).
- **Un dato de AH.9 con nombre se dice "Nequi · Separado «Viaje»"**: AH.9 llamaba bolsillo a todo, así que no se adivina si era un Bolsillo, una Meta o un Colchón.
- **En una pregunta de elegir no hay "Siguiente"**: volver a una pantalla ya respondida y tocar la misma opción sigue, como en el lienzo.
- **La ayuda del nombre va bajo el título** en el teléfono (la del motor); la del campo queda para escritorio.
- **A 320 px con la letra grande** (contenedor bajo 16,25 rem), las tejas suben el dibujo sobre el texto y la lista suelta sus dibujos. axe (WCAG 2.2 AA) y las zonas de 44 px pasan en cada pantalla a 320 y 393 px, en claro y en oscuro.
- **Los renglones de debajo de una fila del papel son `[data-papel-sub]`**, no `[data-resumen-sub]`: ese ya lo usa el gasto fijo para la factura. Con una nota debajo, el renglón de arriba pesa más y la nota es la más chica.
- **El aviso de error del nombre** dice "El nombre puede tener hasta 40 letras." (antes, "El nombre del bolsillo...").
