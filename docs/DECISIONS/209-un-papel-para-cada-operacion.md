# ADR 209 - Un papel para cada operación de Gastos

**Estado:** Aceptada (2026-12-01). Se aplica por rebanadas: GAS.20a (D1, D2, D3, D5 en parte y D8; aplicada el 2026-12-01), GAS.20b (D4 y D7; aplicada el 2026-12-01), GAS.20c (D9; aplicada el 2026-12-01), GAS.20d (D10 y D11; aplicada el 2026-12-01), GAS.20e (D6; aplicada el 2026-12-01), GAS.20f (D12; aplicada el 2026-12-01) y GAS.20g (D13; aplicada el 2026-12-01, cierra GAS.20).
**Fecha:** 2026-12-01
**Autores:** el pedido de Esteban ("aplica los cambios sugeridos en este enlace"), con la página "Propuesta 3: toda la sección Gastos" del lienzo de Claude Design "Finko · Formularios de deuda" (`https://claude.ai/artifact/Mvv32FWcgJQdVPN1FJh2ps`, fuera del repo; la Propuesta 1 fue DEU.1 y la 2, DEU.2); Claude Opus 5.5 (implementación)
**Relación:** **Extiende** el [ADR 208](208-papel-y-teclado.md) (papel y teclado) de las deudas a los nueve formularios de Gastos y **cambia** su D4 (lo que falta ya no va en renglones punteados: D2). Para esos formularios revisa el [ADR 142](142-formularios-por-tarea.md) D5 (pregunta, progreso y resumen aparte), el [ADR 180](180-la-pantalla-final-de-registro-es-una-factura.md) D4 (sin pantalla de Revisar: el papel completo es el resumen), el [ADR 199](199-inicio-gastos-y-movimientos-en-todos-los-telefonos.md) D6 (la teja ancha: D4) y el [ADR 123](123-la-hoja-de-formulario-completa.md) D1 (con la tira, se desliza la bandeja: D3). No cambian los `validar*` ni los `normalizar*` de ningún dominio, los nombres de los campos (el `FormData` es el mismo), el modelo, los cálculos ni escritorio: sin migración.

---

## Contexto

El lienzo sumó una tercera página que abre por defecto: papel y teclado llevado a toda la sección Gastos. No copia el papel de la deuda en cada formulario: cada operación tiene su sello, su color, su cifra y sus renglones; lo que comparten es la manera de escribir (una pregunta abajo, el papel que crece arriba y nada que se corte). Trae el sistema, el inventario de lo que hay hoy en main (con las capturas y lo que falla en cada una), 24 pantallas a 393 x 873, pruebas a 320, 360 y 440 px, con valores largos y en claro, y un script que midió 34 pantallas sin textos fuera de su caja ni palabras partidas.

## Decisión

### D1. Cada operación, su papel

| Sello | Operación | Cifra | Renglones | Remate |
|---|---|---|---|---|
| Comprobante | Gasto del día a día | "Gastaste" | categoría y detalle con necesidad o deseo; "Sale de" y "Fecha" en un par | "Guardar gasto" |
| Gasto fijo | Gasto fijo | "Pagas ... cada mes" | empresa o qué es; "Se paga" con el próximo pago | "Guardar gasto fijo" |
| Deuda | Deuda con una entidad | "Debes hoy" | entidad y crédito; la cuota con su día | "Guardar deuda" |
| Deuda personal | Deuda con una persona | "Le debes" | la persona y quién es para ti; cómo le pagas | "Guardar deuda" |
| Abono | Abonar a una deuda | "Abonas" | la deuda; "Después te faltan"; de qué cuenta sale | "Abonar $410.000" |
| Límite | Límite de una categoría | "Máximo al mes" | la categoría o una parte; el medidor "Llevas" y "Quedan" | "Guardar límite" |
| Gastos hormiga | Tope de gastos hormiga | "Una compra pequeña cuesta hasta" | "Este mes, con ese tope": cuántas compras y cuánto | "Guardar gastos hormiga" |
| Pago | Pagar un gasto fijo | "Pagas" | el fijo y su mes; de qué cuenta sale y lo que queda | "Pagar $1.350.000" |
| Pagos | Pagar varios a la vez | "Pagas en total" | cada pago con su marca y su fecha; de qué cuenta sale | "Pagar 3 pagos" |

El renglón de ahora lleva el color de su operación: coral en el comprobante, índigo en el fijo y los pagos, frambuesa en la deuda y el abono, girasol en el límite y los gastos hormiga. El papel y su tinta son los mismos en claro y oscuro (ADR 180 D2); cambian la hoja y los controles.

### D2. El papel crece con lo que respondes

Solo se ve lo respondido y el renglón de ahora. Lo pendiente cabe en una línea al final ("Falta qué es y cuándo se paga"), con un círculo punteado. Sin renglones punteados vacíos ni huecos: los cortes del papel solo van entre partes que se ven. Con todo respondido, el papel es el resumen (lo opcional al final, como en el ADR 208 D6).

### D3. Si no cabe, se recoge

Con un control alto o una pantalla baja, el papel se vuelve una tira de 62 px: la teja (o su recuadro punteado), la cifra o lo primero respondido ("Juan Diego", "Tu límite" si no hay nada) y lo que falta, con un botón que la abre. Abierta, el papel se ve entero y abajo queda "Sigues en ¿En qué fue?" con "Elegir", que la vuelve a recoger. Con el papel completo, se desliza el papel; con la tira, se desliza la bandeja, con un desvanecido abajo. La tira y la pregunta no se van.

### D4. Nada se corta

Las columnas de una rejilla salen de su palabra más larga y, si la palabra más larga de un nombre no cabe en media fila, esa teja toma la fila entera ("Entretenimiento", "Administración"); las demás siguen en dos columnas, sin huecos. Dos datos cortos van en un par ("Sale de" y "Fecha"). Sin puntos suspensivos y sin achicar la letra: 12 px subtítulos, 12,5 px rótulos, 15,5 px valores. La cifra mide 40 px y baja a 33 solo si no cabe en un renglón.

### D5. El teclado de Finko: un control por tipo de dato

Números con fichas encima de cifras que ya conoces ("La cuota $410.000", "El mes pasado gastaste $165.000", los gastos de siempre) y "Listo"; tejas con ícono en dos columnas; tejas de quién por la palabra más larga (3 a 393 px, 2 a 320); logos en 4 columnas con "No está aquí" al final; cuentas, una por fila con lo que te queda (si no alcanza, lo dice en ámbar); días en 7 columnas y "Último día del mes" a lo ancho; un riel para opciones hermanas y cortas ("Mensual", "Quincenal", "Anual", "Otra"); pastillas para dos opciones de largo distinto; el teclado del teléfono para nombres y notas.

### D6. Nuevo gasto (GAS.20e)

Cuánto (con los gastos de siempre como fichas), en qué fue (las categorías en dos columnas, con la tira), qué fue y necesidad o deseo en una sola pregunta. "Sale de" y "Fecha" ya vienen puestos y se cambian tocando su renglón. Si la cuenta no alcanza, su renglón va en ámbar y la bandeja pregunta "¿Con qué completas los $7.500?" con las otras cuentas; "O cambia la cuenta: toca «Sale de» en el papel". Al guardar, la hoja se cierra y queda "Guardado: $48.500" con lo que te queda y "Deshacer".

### D7. Gasto fijo (GAS.20b)

Cuánto, qué pagas (con la tira), la empresa solo si es un servicio (logos en 4 columnas y "No está aquí"), y cada cuánto con qué día en una sola pregunta (el riel y los días). Listo: "Se paga / El 15 de cada mes / El próximo, el 15 de diciembre" y "Agrega si quieres" con débito automático, número de contrato y nota.

### D8. Deudas (GAS.20a)

El papel de la deuda es progresivo (D2): los punteados vacíos pasan a la línea "Falta". "¿Quién es para ti?" va en tres columnas (dos a 320 px): "Prestamista" siempre cabe.

### D9. Abonar a una deuda (GAS.20c)

El papel del abono: la deuda con su teja, "Abonas" con las fichas "La cuota" y "Toda la deuda", "Después te faltan", y "Sale de" con "Fecha" en un par. El remate dice la cifra: "Abonar $410.000".

### D10. Nuevo límite (GAS.20d)

La categoría con lo que llevas este mes ("Llevas $22.000", "Sin gastos"; la que ya tiene límite, apagada), el máximo con "El mes pasado gastaste" como ficha, y el medidor "Llevas" y "Quedan" en el papel. "Toda la categoría" viene puesta; tocarla pregunta "¿Todo Restaurantes o solo una parte?" con dos pastillas, y "Solo una parte" abre su lista con lo que lleva cada una.

### D11. Gastos hormiga (GAS.20d)

El mismo papel en girasol: "Una compra pequeña cuesta hasta" y "Este mes, con ese tope: 6 compras por $41.000".

### D12. Pagar (GAS.20f)

Un fijo: el papel del pago con el fijo y su mes, "Pagas" y "Sale de" con lo que queda; abajo, "¿Desde qué cuenta pagas?" con las cuentas y "Pagar $1.350.000". Varios: cada pago con su marca, su cifra, su fecha y su marca de elegido; "Pagas en total" y de qué cuenta sale; "Pagar 3 pagos".

### D13. Las fichas son el mismo papel (GAS.20g)

La ficha de un gasto y la de una deuda son su papel: cada renglón se toca para cambiarlo y vuelve su control con el valor puesto. Una acción principal abajo ("Repetir este gasto"; "Abonar $410.000" con "Ver sus pagos"); eliminar es la papelera junto a la ✕, con confirmación.

### D14. Estados

Error: el renglón con el problema va en ámbar en el papel y la bandeja ofrece cómo resolverlo; nunca un aviso suelto lejos del dato. Confirmación: la hoja se cierra con un aviso que dice la cifra y lo que queda, con "Deshacer". Carga: el botón dice "Guardando" y el papel se queda quieto; si falla, vuelve el botón y un aviso en ámbar, sin perder nada.

## Alternativas descartadas

- **Copiar el papel de la deuda en cada formulario.** El lienzo lo descarta: cada operación dice cosas distintas (un límite no tiene "Sale de"; un pago no tiene categoría).
- **Renglones punteados para lo que falta (ADR 208 D4).** Medio papel vacío en la primera pregunta, y el papel no cabía con un control alto: la línea "Falta" dice lo mismo en un renglón.
- **Achicar la letra o cortar con puntos suspensivos para que quepa.** El lienzo lo prohíbe (D4): baja de línea o toma la fila.
- **Todo en una sola tarea.** Nueve formularios en cuatro dominios: una rebanada por formulario, con su commit, deja cada uno probado antes del siguiente.

## Ajustes al aplicar

Se escriben con cada rebanada.

**GAS.20a (el motor y las deudas):**

- **Cuándo se recoge.** El motor mide al mostrar cada pregunta y al cambiar el tamaño de la ventana: si el papel entero no cabe en su zona sobre el control, va la tira. A 393 x 873 la deuda nunca la necesita; a 320 x 568, sí, desde "¿Quién es para ti?". Lo que se escribe en el papel (el nombre, otra entidad) no se recoge, y el papel completo (el resumen) se desliza.
- **Qué dice la tira.** Lo de ahora y, como mucho, otro dato de lo que falta ("Falta quién es para ti y cuánto le debes"), para que quepa en dos renglones sin puntos suspensivos; sin nada respondido, el nombre del formulario.
- **"Sigues en"** lleva "Elegir" en una pregunta de elegir y "Escribir" en una de dinero; el lienzo solo dibuja la primera.
- **La línea "Falta"** une con "y"; si el último ya lleva la suya ("la cuota y su día"), va tras una coma: "Falta cuánto debes, la cuota y su día".
- **El color de cada operación** es una variable (`--fk-papel-ahora`) que el formulario elige con `data-papel-color`; sin él, frambuesa (la deuda). Tokens nuevos: coral, índigo y girasol con su fondo.
- **La teja ancha (D4)** llega con el primer formulario que la necesita, el gasto fijo (GAS.20b): las deudas no tienen nombres que la pidan.

**GAS.20b (el gasto fijo):**

- **Las familias se aplanan.** "¿Qué pagas?" son las mismas cuatro familias del formulario (escritorio no cambia), en el teléfono sin sus rótulos y en dos columnas; "Otros" y "Crear categoría" cierran la lista. El nombre de una categoría baja a dos renglones equilibrados antes que cortarse ("Servicios públicos"): cambia la regla de una línea del [ADR 197](197-las-opciones-en-una-linea.md) para el fijo.
- **La teja ancha se mide.** `ui/tejas.js` compara la palabra más larga de cada nombre con el ancho de su nombre a media fila y marca la que no cabe; a 360 px con la letra al 115 %, "Crear categoría" toma la fila.
- **Elegir es seguir, también en cada cuánto.** Tocar el día sigue; cambiar de cada cuánto sigue solo si el día ya está (como el GF.3); "Otra" y "Una sola vez" esperan lo suyo. El primer pago (ADR 187 D4) solo es parte de la pregunta con "Una sola vez" y "Todos los días"; para lo demás pasa a "Agrega si quieres" (el lienzo no lo dibuja, pero quitarlo borraba una función). El aviso del calendario no va: el papel ya dice "Se paga".
- **"¿Qué empresa es?"** en servicios públicos, internet y celular (el lienzo); las plataformas y las aseguradoras conservan su pregunta. "No está aquí" es una teja más, con el lápiz.
- **El primer renglón cambia** según la categoría: con empresas, la empresa ("Empresa ......" mientras se elige) y la categoría debajo; sin ellas, la categoría. El dominio repinta su papel al cambiar de pregunta (`preguntas:ir`), para "cada mes" junto a la cifra en cuanto se pregunta cuándo.
- **Las iniciales en el papel** (un servicio sin empresa) van con la tinta del papel: en el tema oscuro el tono de la familia no contrastaba sobre crema.

**GAS.20c (abonar a una deuda):**

- **"Sale de" y "Fecha" vienen puestos** (la cuenta habitual de la deuda y hoy), así que no se preguntan: mientras se escribe la cifra el papel dice la deuda, "Abonas" y "Después te faltan"; los dos renglones y la nota opcional salen en el papel completo (`data-papel-resumen`). Tocar "Sale de" abre las cuentas ya desplegadas; tocar "Fecha", el calendario.
- **Las fichas escriben, no siguen.** "La cuota" y "Toda la deuda" van sobre el teclado de Finko (`data-atajos`); tocar una pone su cifra y se confirma con "Listo", como lo tecleado: así se puede corregir antes de seguir.
- **La cuenta que no alcanza** lo dice en su renglón, en ámbar: "Tiene $300.000, faltan $110.000" (D14).
- **El título.** En el teléfono la hoja dice "Abonar a una deuda" y el papel dice cuál; escritorio, sin papel, sigue con la deuda en el título.
- **Las piezas del papel se comparten**: el renglón, la cifra y la fila con ícono (`htmlFilaPapel`) pasan a `ui/papel.js`, porque el límite las usa también y ningún dominio importa a otro.

**GAS.20d (el límite y los gastos hormiga):**

- **El límite arma su papel a mano.** Su hoja ya se repintaba en cada paso (GAS.15k), así que no pasa por el motor: usa las piezas de `ui/papel.js`, la tira y el color girasol. Sin "Atrás": se corrige tocando el renglón (la categoría vuelve a elegirla; lo que abarca pregunta "¿Todo o solo una parte?").
- **Las categorías sin áreas**, en una rejilla con la teja ancha, como "¿Qué pagas?" del fijo.
- **El máximo viene propuesto**: al elegir la categoría, la propuesta del motor (LIM.1c) ya está escrita con su medidor, y "El mes pasado gastaste" es la ficha. Salen los tres montos sugeridos de GAS.15k. "Listo" sin cifra no sigue. Con "Solo una parte", el máximo es el de la parte y empieza vacío: la propuesta es de la categoría.
- **Gastos hormiga sí va por el motor**: una pregunta (el tope) y el papel completo. El máximo al mes, que el lienzo no dibuja, va en "Agrega si quieres" (quitarlo borraba el sobre). "Este mes, con ese tope" aparece con el tope escrito.

**GAS.20f (pagar un fijo y pagar varios):**

- **La hoja de la cuenta no importa la interfaz.** "¿Desde qué cuenta pagas?" vive en `infra/cuenta-helper.js`; quien llama le pasa `papel: { titulo, pintar(cuenta) }` y el dominio arma el papel con `ui/papel.js` (`htmlPapelPago`). En escritorio, la hoja de siempre.
- **Con una sola cuenta no hay hoja**, como antes: el pago sale de ella sin preguntar.
- **"Pagar 3 pagos" paga sin otra hoja** cuando la cuenta de "Sale de" alcanza: el papel ya dijo de dónde sale y cuánto queda. Tocar "Sale de", o pagar con una que no alcanza, abre "¿Desde qué cuenta pagas?" con "Volver" y "Completa el pago" (ADR 152 D6 y D7). Con una sola cuenta, "Sale de" no se toca.
- **El título del lote sigue diciendo el estado** ("Pagos vencidos", "Pagos para hoy", ADR 151): el lienzo dice "Pagar varios", pero es lo que Atención hoy prometió. Sale el conteo "2 de 3 seleccionados": el botón lo dice ("Pagar 2 pagos").
- **Si no cabe.** El pago de un fijo se desliza entero con el botón abajo: a 320 x 568 el papel no se aplasta. El papel del lote se desliza sobre el botón, y en un papel angosto (360 px o menos) la cifra de cada pago baja bajo su nombre.
- **Cada cuenta dice cómo queda**: el tipo corto junto al nombre ("Bancolombia Ahorros") y debajo "Te quedan" o, en ámbar, "No alcanza: tiene $342.500".

**GAS.20e (el nuevo gasto):**

- **El gasto arma su papel a mano**, como el límite: sus etapas ya existían (ADR 156) y el papel reemplaza la barra de pasos y "Volver": cada renglón se toca para volver a su pregunta. La ficha de un gasto guardado sigue con su factura hasta GAS.20g.
- **La tira** sale si el papel no cabe sobre la etapa: a 320 x 568 desde el monto; a 393 x 873 cabe entero, también con las categorías.
- **"¿Qué fue?" son pastillas** y "¿Fue una necesidad o un deseo?" va debajo de ellas (antes, ADR 185 D4, dentro de la opción elegida): el papel ya dice que falta, en su pastilla punteada.
- **Completar con otra cuenta** ofrece solo las que cubren lo que falta. El gasto se guarda repartido, dos gastos con la misma operación (como "Completa el pago" de escritorio), y "Deshacer" quita los dos. Sin ninguna, lo dice y se cambia la cuenta en "Sale de".
- **El aviso al guardar** sigue siendo "Tinto · $4.500" con la consecuencia (ADR 188 D6): ya dice la cifra y lo que queda. El lienzo dice "Guardado: $48.500".
- **"Sale de" y "Fecha" se apilan** si un nombre no cabe en su mitad (`apilarParPapel`, que sirve también al abono, donde "Bancolombia" se montaba sobre "Fecha" a 320) o si la cuenta no alcanza.
- **Un renglón del papel también tiene el freno del toque** (ADR 199 D15): el segundo toque de un temblor caía en el papel y volvía atrás.
- **La fecha** dice "Hoy" o el día con su nombre ("Viernes 13 de noviembre"), como el abono.

**GAS.20g (las fichas):**

- **La ficha del gasto es el papel del gasto nuevo** con `data-ficha`, sin renglón de ahora. Abajo, "Toca un renglón para cambiarlo.", el límite de su categoría si lo tiene, "Repetir este gasto" y la salida a Movimientos (ADR 194 D1): el lienzo no dibuja los dos del medio, pero quitarlos borraba funciones. Se van del teléfono la factura del gasto, sus barras, la banda bosque con el isotipo y "Volver".
- **Cada cambio se guarda al volver al papel**, con "Deshacer" (FORM.2d, como antes). En la ficha, "Listo" en la cifra vuelve al papel sin pasar por la categoría.
- **La tira se quita antes de mover el papel:** a 320 x 568 el papel completo empezaba cortado arriba (el navegador conservaba el desplazamiento de la tira). Pasaba también en el gasto nuevo.
- **La deuda vive en la hoja de la fila** (`#modal-detalle-fila`): el nombre y la papelera, como la ficha del fijo; el papel frambuesa con quién (dos renglones), "Te falta", la cuota del mes con su vencimiento (en ámbar si venció), "Se paga", la tasa y, en una tarjeta, el cupo con lo disponible; en "Agrega si quieres", la tasa si falta, las cuotas que faltan y la nota. Cada renglón abre "Editar deuda" en su pregunta y, al seguir, vuelve a su papel completo; el día, que no tiene renglón propio en el papel del formulario, va con `irAPreguntaDesdeResumen` (`ui/preguntas.js`).
- **Abajo:** "Abonar $410.000" ("Archivar esta deuda" si ya no debe nada; nada si la cuota del mes está pagada) y "Ver sus pagos" si los hay; en una tarjeta, "Sacar un avance" y "Ver en Mis cuentas". La llave para pagar y los avances, encima de los botones. Sale "Editar": cada renglón edita.
- **Sin la pista en la deuda:** el lienzo no la dibuja; la flecha de cada renglón dice que se toca.
- **La ficha del fijo no cambia** (la factura con filas que se tocan de GAS.15g): D13 nombra el gasto y la deuda.

## Consecuencias

- `ui/preguntas.js` (modo `data-papel`): el papel progresivo, la línea "Falta", la tira, las fichas sobre el teclado (`data-atajos`) y lo que va al final (`data-papel-resumen`); `ui/tejas.js`: la teja ancha; `ui/papel.js`: el renglón, la cifra, la fila, "Sale de" (`saleDePapel`) el papel de un pago (`htmlPapelPago`) y el par que se apila (`apilarParPapel`) que comparten los dominios; `irAPreguntaDesdeResumen` (`ui/preguntas.js`) para abrir una pregunta desde una ficha.
- Cada dominio pinta su papel con los renglones de `views/formularios.js` (deudas) o los suyos; el sello sale de `htmlFacturaSello`. Las fichas: `_htmlFichaPapel` (`gastos/telefono.js`) y `htmlFichaDeuda` (`compromisos/views/detalle.js`).
- Pruebas: unitarias del motor y de cada papel; E2E por formulario, con axe y zonas de 44 px.
