# ADR 219 - Captura guiada: siempre hay un control abierto y una sola manera de avanzar

**Estado:** Aceptada. En curso: GUI.1 y GUI.2 cerradas (2026-12-06, publicadas juntas: la fila del paso solo cabe con el pie que GUI.2 quita) GUI.3, GUI.4, GUI.5a y GUI.7 (2026-12-06), GUI.6a y GUI.6b (2026-12-09); siguen GUI.6c (Agregar cuenta) y el resto de GUI.5; falta probarla en teléfonos reales (GUI.0 y GUI.8).
**Fecha:** 2026-12-06
**Autores:** el pedido de Esteban ("vamos a aplicar los cambios sugeridos en este enlace"), con el lienzo de Claude Design "Finko · Captura guiada" (`https://claude.ai/artifact/PFg3fwBgkFxKyypSrmxwxM`, fuera del repo: diagnóstico, tres alternativas, la recomendación con cinco decisiones, la arquitectura de interacción, los dos teclados, el flujo de una deuda, las transiciones, los estados, la aplicación a cada formulario, los anchos y las etapas); Claude Opus 5.5 (implementación). Las cinco decisiones que el lienzo deja "para tu visto bueno" se toman con la opción que recomienda: el pedido es aplicar el lienzo tal cual, como se hizo con los lienzos anteriores (ADR 218, ADR 216).
**Relación:** **Cambia** el [ADR 208](208-papel-y-teclado.md) D1 (sin barra de pasos ni Atrás en el papel) y D7 (el dinero se confirma con "Listo"), el [ADR 218](218-un-teclado-para-cada-dato.md) D1 (el pie aparte bajo el teclado) y D9 (nombres con el teclado del teléfono), y hace una excepción al [ADR 199](199-inicio-gastos-y-movimientos-en-todos-los-telefonos.md) (la zona de 44 px) para las teclas de letras. **Completa** el [ADR 209](209-un-papel-para-cada-operacion.md) y el [ADR 216](216-formularios-de-ahorro-con-la-tarjeta-viva.md) con los formularios que todavía preguntan sin vista previa, y **amplía** el [ADR 142](142-formularios-por-tarea.md) D10 (Tino en la ayuda). **Respeta** el [ADR 156](156-registrar-gasto-en-el-telefono-tablero-integral.md) D4 (Nuevo gasto sin salida al teclado del teléfono), el [ADR 142](142-formularios-por-tarea.md) D8 (guardar es un botón ancho con verbo y cifra) y el contrato de siempre: los cálculos, `validar*`, `normalizar*`, los nombres de los campos, el `FormData` y `fk_v1` no cambian; sin migración. Escritorio no cambia.

---

## Contexto

El lienzo revisó `main` en `0932b14` (ENT.5) y concluyó que la captura guiada ya existe: una pregunta a la vez, el papel y la tarjeta viva, el teclado de Finko para cada número, los selectores propios y corregir tocando. La confusión vive en cuatro puntos, todos donde la app depende del teléfono o habla dos idiomas:

1. **Escribir un nombre depende del teclado del teléfono.** Tras elegir una teja el motor avanza a los 180 ms (`PAUSA_ELEGIR_MS`) y recién ahí enfoca el campo: en iPhone, Safari solo abre su teclado si el foco llega dentro del toque. Cuando sí se abre, la bandeja se esconde (`html[data-teclado]`) y la pregunta queda como un rótulo de 13 px. Afecta al menos once preguntas de nombre.
2. **En el papel no se ve cuánto falta ni cómo volver**: el motor vacía el contador y esconde Atrás (ADR 208 D1). "Falta…" dice qué falta, no cuánto.
3. **"Listo" en cada paso suena a final**, y sin papel el mismo motor dice "Siguiente". El botón vive en un pie aparte de 77 px bajo el teclado.
4. **Tres maneras de capturar**: papel, tarjeta viva y preguntas sin vista previa (Ingreso fijo, editar una reserva, el primer paso de Agregar cuenta).

El lienzo compara tres alternativas (formulario con foco automático, conversación, captura guiada con controles propios) y recomienda la tercera sobre el motor que ya existe, con seis reglas: siempre hay un control abierto; el control sigue al dato; la bandeja dice dónde estás; elegir sigue, escribir espera; lo que ya se sabe no se pregunta; el registro se arma a la vista.

## Decisión

### D1. La bandeja dice dónde estás: paso N de M y "Anterior" también en el papel (GUI.1)

Revisa el ADR 208 D1. En el papel y la tarjeta viva, sobre la pregunta va una fila con **"Anterior"** (la flecha, 44 x 44, "Volver a la pregunta anterior"), **"N de M"** y sus segmentos (14 x 5, el de ahora más ancho y oscuro).

- **Cuentan solo las preguntas obligatorias que aplican** (las que el dominio no esconde). Si una elección suma una ("Otra" entidad), el segmento entra a la vista: 1 de 5 pasa a 2 de 6. Lo que deja de aplicar se esconde sin borrarse y descuenta su segmento.
- **Lo opcional** dice "Opcional · vuelve al resumen", sin segmentos. **Corregir desde el papel completo** dice "Corrigiendo · vuelve al resumen". **El papel completo** dice "Todo listo" con todos los segmentos llenos, y la bandeja vuelve a mostrar el título del resumen ("Así queda tu deuda") y "Toca un dato para cambiarlo." sobre el botón de guardar.
- **"Anterior" vuelve con la respuesta puesta**; en la primera pregunta no se ve. Desde una corrección vuelve al papel completo.
- **La pregunta entra desde la derecha** (12 px, 180 ms) y, con "Anterior", desde la izquierda; con movimiento reducido, un fundido.

**Alternativas descartadas:** la barra de pasos de las preguntas sin papel (gasta más alto y repite el nombre de la hoja que el sello ya dice); Atrás en la cabecera de la hoja (queda lejos del pulgar y del dato).

### D2. "Siguiente" entre preguntas; "Listo" solo al volver al resumen (GUI.1)

Revisa el ADR 208 D7. Lo que se escribe se confirma con **"Siguiente"** (con su flecha); **"Listo"** queda para lo que vuelve al papel completo: una corrección desde él y lo opcional de "Agrega si quieres". Guardar sigue siendo un botón ancho con verbo y cifra ("Guardar deuda", "Aportar $100.000", ADR 142 D8 y ADR 216 D5). Elegir sigue solo, como siempre (ADR 178).

**Alternativas descartadas:** "Continuar" (otro verbo más para la misma acción); "Listo" en la última pregunta obligatoria (lo que sigue es ver el papel completo, no terminar).

### D3. "Siguiente" vive dentro del teclado de números (GUI.2)

Revisa el ADR 218 D1. La acción entra al teclado como **cuarta columna a todo el alto**, junto al pulgar derecho, como el Enter de un teclado numérico: la flecha arriba y "Siguiente" (o "Listo") abajo, en 13 px. El pie aparte se va de las preguntas con teclado y el papel gana ese alto.

- La rejilla de 3 x 4 no cambia: 1 a 9, "000" o coma, 0 y borrar, con las mismas teclas de 52.
- **Guardar no es una tecla**: cuando lo que sigue es guardar (`data-seguir-guarda`), el teclado vuelve a tres columnas y abajo va el botón ancho.
- Sin escribir, la tecla se ve gris pero responde: tocarla dice qué falta, en el dato.
- **Alcance**: el motor de preguntas (papel y tarjeta viva), Monto · Revisar (su "Continuar" pasa a "Siguiente", D2) y la mini-hoja de un monto suelto (su "Listo", que puede quedar vacío y no se ve gris). Nuevo gasto conserva su "Continuar": es su propio flujo (ADR 156) y el lienzo no lo toca. El teclado de una tasa anidada en su grupo (el interés de una persona, que se esconde con su interruptor) deja la acción en el pie.
- **Con el teclado del teléfono** (o sin teclado de Finko), las teclas se van y la acción queda como el botón ancho de siempre, en el mismo lugar.
- Es el mismo botón: el motor lo mueve entre el teclado y el pie (`ubicarAccion`), así su rótulo, su estado y quien lo escucha no cambian.
- A 320 px con la letra grande la tecla muestra solo la flecha y su nombre sigue para el lector.

**Alternativas descartadas:** dejar el pie con "Siguiente" (77 px bajo el teclado que el papel necesita); una tecla "Siguiente" de una sola fila (lejos del pulgar y fácil de confundir con un número).

### D4. El teclado de letras de Finko en los nombres que el flujo abre solo (GUI.3)

Revisa el ADR 218 D9. Los nombres que el flujo abre después de elegir algo ("¿A quién le debes?", "¿Cuál entidad?", "¿A quién le prestaste?" y, en GUI.5, los de Metas, Reservas, Inversiones, Ingreso fijo, Agregar cuenta, Gastos fijos y la categoría nueva de un gasto) abren **un QWERTY en español dentro de Finko**, que mide lo mismo que el de números (232 px a 393 x 873) y escribe en el mismo campo con `inputmode="none"` y su evento `input`.

- **Cuatro filas**: diez letras; siete con la ñ en su lugar; mayúscula, siete letras y borrar; "123", tilde, espacio, punto y la acción (2,5 letras de ancho; el espacio, 4). Capas de números y signos ("123", con ¿ y ¡) y de más signos ("#+=").
- **Mayúscula según el propósito** (`data-texto`, ADR 218 D9): cada palabra en `persona` y `entidad`. Un toque en la mayúscula, la próxima letra; dos, todas.
- **La tilde tiene su tecla**: "´" y luego la vocal. Sin gestos obligatorios.
- **El teclado del teléfono a un toque**, con el mismo ícono y la misma preferencia de hoy (`S.config.tecladoTelefono`). Con él, la pregunta no se esconde. Notas, número de cuenta, referencia, llave y el buscador siguen con el teclado del teléfono: se abren tocando, y ahí el teléfono sí lo muestra.
- **Accesible**: cada tecla es un botón con su nombre ("Mayúscula", "Tilde", "Espacio"), el teclado es un grupo ("Teclado de letras de Finko"), el campo conserva el foco y un teclado físico escribe.
- **Cómo se arma (GUI.3)**: el bloque lo pide con `data-letras` y el motor pone **un solo teclado por formulario** en la bandeja (`[data-kl-zona]`, antes del pie), que se une al campo de la pregunta de ahora; el campo queda marcado (`data-teclado-letras`) para que su propósito no le devuelva el teclado del teléfono. La pregunta se ve en la bandeja aunque se escriba en el papel, y "Siguiente" va al final de la cuarta fila (el mismo botón, `ubicarAccion`). Encima, la fila de sugerencias ya reserva sus 32 px (vacía hasta GUI.4), así el bloque mide 232 como el de números. Mantener una vocal ofrece sus variantes (á, ü; la n, la ñ), sin ser el único camino.
- **Bajo 390 px de ancho** 2,5 letras no alcanzan para "Siguiente" y su flecha (el lienzo mide la acción a 393, 90,8 px): queda la palabra.
- En la bandeja, la dirección del dinero ("Tú le debes a esta persona", ORI.1d) se acerca un poco al texto: sobre el fondo oscuro quedaba en el 4,5:1 justo.

**Alternativas descartadas:** seguir con el teclado del teléfono (el hallazgo 1 no se resuelve sin un control que no dependa del foco); enfocar el campo dentro del toque (no cubre el resto de los casos ni la pregunta escondida); un teclado propio también para notas (se pierden el dictado y la autocorrección, que ahí valen más).

### D5. Las teclas de letras miden menos de 44 px de ancho (GUI.3)

Excepción al ADR 199. Diez letras por fila no caben en 44 px a 393: miden **de 25 a 36 px de ancho** y **40 a 44 de alto** (WCAG 2.2, 2.5.8, pide 24). Al tocar, la letra se agranda sobre la tecla; con movimiento reducido aparece sin animación. Las demás teclas (mayúscula, borrar, "123", espacio, la acción) y todo lo demás de Finko siguen en 44: bajo 760 px de alto las filas miden 40, como el lienzo, y esas teclas ganan 2 px de zona arriba y abajo, dentro del espacio entre filas (GUI.5a). La acción crece con la letra del sistema hasta el 115 % y, a 320 px, cede para que "Siguiente" quepa en sus 2,5 letras.

### D6. Sugerencias de Finko sobre el teclado de letras (GUI.4)

Hasta **tres chips** con lo que ya está en el dispositivo: las entidades de la lista y de Mis cuentas, las plantillas de reserva y las personas de Deudas y Me deben (lectura de solo lectura). Se comparan sin tildes ni mayúsculas, como `normalizarAlias`. Tocar uno completa el texto y espera "Siguiente"; si es una opción de la lista ("Davivienda" en "¿Cuál entidad?"), es elegir: marca su logo y sigue. Nunca corrigen solas. La regla es pura: `sugerirNombres(texto, fuentes)`.

- **Cómo se arma (GUI.4)**: `modules/infra/sugerencias-nombres.js`. Cada dominio deja las fuentes de su campo en el contenedor (`data-sugiere`, un JSON con el nombre, la nota, la clase de teja, otros nombres que lo encuentran y, si es una opción de la lista, el radio que elige). Las personas las leen Deudas y Me deben a la vez, por eso la función vive en `infra/` y no en el `logic.js` de uno de los dos (ADR 060, regla 3).
- **Las entidades son las de la lista de Finko** (`BANCOS_CO`, las de Mis cuentas primero): "Davivienda" y "Daviplata" están en la lista y tienen teja en la deuda, así que se eligen; "Nequi" está en la lista pero no tiene teja: completa. "Ya está en Finko" queda para las personas.
- **Orden**: primero lo que empieza como lo escrito, después lo que tiene una palabra que empieza así; a igual puesto, el orden de la fuente. Lo escrito entero ya no se sugiere (salvo una opción que se elige). Si nada empieza así, se mira la **última palabra** ("CDT Banc" sugiere "Bancolombia" y deja "CDT Bancolombia"); esa solo completa y no vuelve a ofrecer el nombre con el que el texto ya termina ("Juan Diego" no sugiere "Juan Diego" por "Diego").
- **Elegir desde una sugerencia** borra lo escrito en "¿Cuál entidad?", marca el radio, avisa al motor (`preguntas:elegido`) y el motor sigue tras la pausa de siempre; "Anterior" vuelve a las tejas, con la elegida.
- La fila mide 32 px siempre (reservada desde GUI.3); sin sugerencias queda callada para el lector (`aria-hidden`). Con el teclado del teléfono, se va con las letras.
- Las iniciales de una persona van en el rosa de Me deben un poco hacia el texto (`color-mix`, como la dirección de la deuda): en rosa puro no llegaban a 4,5:1 ni en la tecla oscura ni en la clara. La misma regla arregla la ficha de "Ya le has prestado a", que en claro tampoco llegaba.

### D7. Las letras en el resto de Finko (GUI.5)

Una rebanada por sección, en el orden del lienzo: Metas, Reservas, Inversiones, Ingreso fijo, Agregar cuenta, Gastos fijos y la categoría nueva de un gasto. Cada campo lo pide con `data-letras`.

- **Metas, Reservas e Inversiones (GUI.5a)**: "¿Qué quieres lograr?" abre las letras solas. "¿Cómo se llama ese pago?" de una reserva ("Escribir otro") sugiere las plantillas con su ícono; tocar una es elegir su teja: pone el nombre y el ícono y sigue a "¿Cuánto necesitas reunir?". "¿Cómo la llamas?" de una inversión sugiere los bancos y las plataformas de la lista, las de Mis cuentas primero; solo completan, por la última palabra ("CDT Banc" deja "CDT Bancolombia").

### D8. Vista previa donde falta (GUI.6)

Completa los ADR 209 y 216: **Ingreso fijo** gana su papel (qué es, "Recibes $X cada mes", "Llega a"), **editar una reserva** usa la tarjeta viva y **Agregar cuenta** entra al mismo progreso. El `FormData` es el mismo antes y después.

- **Ingreso fijo (GUI.6a)**: en el teléfono, el ingreso fijo se arma en su papel: arriba qué es (la teja del tipo, como la categoría de un gasto, el nombre y el tipo debajo), "Recibes $X cada mes" (la frecuencia como la dice la cifra: "cada quincena", "una sola vez", con `cadaIngreso`) y "Llega" con cuándo llega el próximo; abajo, una pregunta a la vez: el tipo en tejas, "¿Cómo lo llamas?" con las letras de Finko, cuánto con el teclado de números y cada cuánto en fichas. El día de pago y la cuenta donde llega quedan en "Agrega si quieres". La categoría y la frecuencia pasan de `<select>` a radios con el mismo nombre (el `FormData` no cambia); editar abre el papel completo. Escritorio sigue con su formulario. Las preguntas sin papel que medía `bandeja-unica.test.js` en el ingreso pasan a editar un límite (Nuevo límite ya tiene papel desde GAS.20d).
- **Editar una reserva (GUI.6b)**: en el teléfono, editar abre la misma tarjeta viva de la reserva nueva con los datos puestos: la plantilla marcada si el nombre es una (a la vista aunque sea de las otras; si no, "Escribir otro"), la cifra, la fecha o "Sin fecha", la frecuencia, dónde lo guardas y la nota. Empieza en la tarjeta completa y guarda con "Actualizar reserva"; `normalizarApartado` conserva lo apartado y la recurrencia. El camino de aportes descuenta lo ya apartado (`vivaNuevaReserva({ actual })`), como el detalle; una reserva guardada sin ícono cuyo nombre es una plantilla muestra el de la plantilla en la teja (solo en la tarjeta: el `FormData` no cambia). En la tarjeta completa de toda tarjeta viva quedaba dos veces "Toca un dato para cambiarlo" (la pista de la tarjeta y la del motor, desde GUI.1): queda la de la tarjeta. Escritorio sigue con su formulario.

### D9. "¿Qué significa?" con Tino (GUI.7)

Amplía el ADR 142 D10. En los términos financieros (la tasa, las cuotas que faltan, el 4x1000, la cuota de manejo y el plazo), una **ⓘ junto a la pregunta** abre una mini-hoja con Tino y el texto que ya existe en el código (`data-mini-ayuda`). Explicar no interrumpe: se cierra y sigues donde ibas, sin perder lo escrito.

- **Cómo se arma (GUI.7)**: el bloque dice `data-ayuda-tino="id"`; en el papel, el motor pone la ⓘ (`.preg__que`, 32 px con su zona de 44; su fila va encima de la ayuda que entra con su animación y solo la ⓘ recibe el toque, para no tapar "Anterior" ni las teclas de arriba) al final del título si la mini-hoja `#id` está en el mismo formulario, y el `data-mini-ayuda` de siempre la abre. `htmlAyudaTino` (`ui/mini-hoja.js`) arma la mini-hoja: Tino explicando, el texto y "Entendido". Fuera del papel no se pone.
- **Dónde**: la tasa y las cuotas que faltan de una deuda; el 4x1000 y la cuota de manejo de una cuenta; la tasa y el plazo de una inversión. La tasa de la deuda ya tenía su mini-hoja con Tino detrás de una ⓘ en el texto de ayuda: en el papel esa ⓘ se esconde, para no abrir la misma hoja desde dos lugares. Los textos son los de las ayudas que ya estaban en el código.

## Lo que no cambia

Los cálculos y sus fórmulas; `validar*` y `normalizar*`; los nombres de los campos y el contrato `FormData`; `fk_v1` (ningún dato nuevo, ninguna migración); los formularios de escritorio; Tino solo en la ayuda, "Primero necesitas una cuenta" y los logros (ADR 142 D10).

## Consecuencias

- El lienzo numera las etapas CAP.0 a CAP.8; "CAP.1" ya existía en la historia (las capturas del teléfono, 2026-11-30), así que aquí son **GUI.0 a GUI.8** con el mismo orden. GUI.0 (medir en un iPhone y el Redmi qué preguntas de nombre se quedan sin teclado) y GUI.8 (teléfonos reales, letra al 115 y 130 %, TalkBack, VoiceOver, teclado físico y `pnpm perf:fluidez`) esperan los teléfonos: quedan en el tablero.
- Las pruebas E2E que buscaban "Listo" entre preguntas del papel cambian a "Siguiente".

## Pruebas

- GUI.1: unitarias del motor (`preguntas.test.js`): la fila de paso con su texto y sus segmentos, "Anterior" que vuelve con la respuesta, el segmento que entra con "Otra", "Opcional · vuelve al resumen", "Corrigiendo", "Todo listo" y los rótulos "Siguiente" y "Listo". E2E: la deuda con "Otra" entidad de punta a punta con el progreso y "Anterior"; axe y zonas de 44 en la fila.
- GUI.6a: unitarias (`mis-cuentas-papel.test.js`): `cadaIngreso`, el papel con las cuatro preguntas y los mismos campos, `pintarPapelIngreso` ("Recibes", "cada quincena", "los días 15 y 30"), editar en el resumen con el `FormData` de siempre y el escritorio sin papel. E2E (`captura-guiada.test.js`): el salario nuevo de punta a punta (12 tejas, el nombre con las letras, 2.500.000, "Quincenal", "Recibes $2.500.000 cada quincena", el día 15 desde "Agrega si quieres") con axe; editar un arriendo abre el papel completo y "Actualizar ingreso fijo" sin tocar nada guarda lo mismo. Medido a 393 x 873 y a 320 x 568 con la letra al 115 %: nada fuera de la pantalla. Suite 896/896, unitarias 6976/6976.
- GUI.6b: unitarias (`apartados.test.js`): editar en el teléfono va en la tarjeta viva con todo puesto y la plantilla marcada (o "Escribir otro"); el camino descuenta lo apartado. E2E (`captura-guiada.test.js`): editar el SOAT abre la tarjeta completa con su plantilla marcada, su ícono, la cifra, la nota, una sola pista y "Actualizar reserva"; cambiar la cifra desde su ficha guarda 600.000 y deja lo apartado, la fecha, la frecuencia y la nota; axe. Suite 892/894 (2 saltadas), unitarias 6971/6971.
- GUI.7: unitarias de `preguntas.test.js` (la ⓘ con su `data-mini-ayuda` y su nombre solo en la pregunta que la pide, ninguna sin su mini-hoja, `htmlAyudaTino`). E2E: la tasa de una deuda abre a Tino y vuelve con lo escrito; el 4x1000, la cuota de manejo, la tasa y el plazo de una inversión llevan su ⓘ; axe. `formularios-telefono.test.js` toca la ⓘ de la pregunta. Suite 889/891 (2 saltadas); los 2 rojos (la ⓘ tapada por la ayuda que entra, en la tarjeta viva) se arreglaron y sus 13 archivos repitieron 169/169, unitarias 6969/6969.
- GUI.5a: E2E (`captura-guiada.test.js`): la meta "Viaje" con las letras, "Siguiente" y las letras que se van; la reserva "matr" sugiere "Matrícula escolar" con su ícono y elegirla sigue a "¿Cuánto necesitas reunir?"; la inversión "cdt banc" completa con Bancolombia; axe en las tres. `ahorro-tarjeta-viva.test.js` deja fuera de la zona de 44 solo las letras, la tilde y el punto (D5), y a 320 x 640 con la letra al 130 % mide "Siguiente". Suite 888/890 (2 saltadas), unitarias 6966/6966.
- GUI.4: unitarias de `sugerencias-nombres.test.js` (sin tildes ni mayúsculas, tres como máximo y su orden, lo ya escrito, los repetidos, otros nombres, la última palabra que solo completa, las personas de los dos dominios, las entidades con Mis cuentas primero y la teja que se elige, el atributo que va y vuelve) y de `teclado-letras.test.js` (la fila reservada y callada, los chips con su teja y su nota, las teclas que sugieren, completar, elegir un radio, un campo sin fuentes). E2E: "Juan Diego ya está en Finko" completa y espera "Siguiente" (fila de 32, bloque de 232); "Davivienda en la lista" elige su logo y sigue a "¿Qué crédito es?"; Me deben sugiere las personas de Deudas y la fila se va con el teclado del teléfono; los chips en claro; axe. Suite 886/888 (2 saltadas), unitarias 6966/6966.
- GUI.3: unitarias de `teclado-letras.test.js` (la mayúscula por propósito, la doble para fijarla, escribir y borrar sobre la selección y un emoji, la tilde muerta, las capas de 20 medias columnas con la ñ tras la l, escribir "Juan D", las variantes al mantener, el teclado del teléfono y "Ocultar", el escritorio sin letras) y de `preguntas.test.js` (un solo teclado antes del pie, la pregunta a la vista, "Siguiente" en la cuarta fila y de vuelta al pie al seguir; sin `data-letras`, como antes). E2E (`captura-guiada.test.js`): "¿A quién le debes?" con las medidas del lienzo (letras de 44 x 25 a 36, bloque de teclas de 194), la mayúscula por palabra, borrar y "Anterior"; "¿Cuál entidad?" con la tilde, "123" y el teclado del teléfono como barra con "Siguiente" ancho; Me deben a 320 x 568 (letras de 40, nada fuera, "Siguiente" sin flecha) y en claro, con axe y zonas de 44 salvo las letras. Suite 881/883 (2 saltadas), unitarias 6948/6948.
- GUI.2: unitarias de `teclado-finko.test.js` (la acción en la rejilla, `ubicarAccion` de un teclado a otro y al pie, el teclado vacío, el 0 de una cantidad) y de `preguntas.test.js` (la cuarta columna en el dinero y de vuelta al pie al elegir, guardar en el pie, el papel completo, lo opcional sin gris). E2E (`captura-guiada.test.js`): la columna a todo el alto y las teclas de 70 a 90 px a 393, gris y responde, ancha con el teclado del teléfono, claro y oscuro con axe y zonas de 44; aportar a una meta con guardar en el pie; Monto · Revisar y la mini-hoja de la comisión. `bandeja-unica.test.js` y `formularios-deuda.test.js` (el abono vuelve a caber entero) lo confirman.
