# ADR 208 - Papel y teclado: los formularios de deuda

**Estado:** Aceptada y aplicada (2026-11-30, DEU.2).
**Fecha:** 2026-11-30
**Autores:** el pedido de Esteban ("vamos a realizar los cambios propuestos en este enlace"), con la página "Propuesta 2: papel y teclado" del lienzo de Claude Design "Finko · Formularios de deuda" (`https://claude.ai/artifact/Mvv32FWcgJQdVPN1FJh2ps`, fuera del repo); Claude Opus 5.5 (implementación)
**Relación:** **Cambia** el [ADR 207](207-los-formularios-de-deuda.md) del mismo día (la Propuesta 1 del lienzo): D3 (entidad, "Otra" y el tipo en una pantalla), D4 y D8 (las ayudas que nombran a quién se le debe), D5 (la cuota y el día en una pantalla, con su línea), D6 (la factura de Revisar), D7 y D9 (la persona y quién es en una pantalla; las tres formas en una línea) y D11 (cuatro pasos). Conserva sus D1 y D2 (desde la pestaña, directo al tipo de la puerta; la hoja dice el tipo) y su D10 (sin débito automático para una persona, "Te prestó el" con las filas, la ayuda de los prestamistas solo con Prestamista). Para las deudas revisa el [ADR 142](142-formularios-por-tarea.md) D5 (pregunta, progreso y resumen aparte), el [ADR 180](180-la-pantalla-final-de-registro-es-una-factura.md) D4 (el resumen es una factura) y el [ADR 191](191-las-deudas-del-lienzo.md) D1 (pasos con nombre). No cambian `validarCompromiso`, `normalizarCompromiso`, `datosDeFormaPago`, los nombres de los campos ni el modelo: sin migración. Escritorio no arma el papel.

---

## Contexto

El lienzo, ya aplicado en su Propuesta 1 (DEU.1), sumó una segunda página que abre por defecto: "Papel y teclado". La deuda se escribe en su papel mientras se responde; abajo, el teclado de Finko cambia según el dato. No hay campos ni pasos: el papel muestra lo que falta y, al terminar, ya es el resumen. Trae el concepto con una tabla de cada elemento frente a la Propuesta 1, seis pantallas de la entidad, siete de la persona, una prueba de experiencia (seis tareas y nueve casos límite medidos) y pruebas en claro, con valores largos y a 360 x 740.

## Decisión

### D1. Papel y teclado es un modo del motor de preguntas

`ui/preguntas.js` gana `data-papel` en el formulario y un `[data-papel-hoja]` (oculto) adentro: el papel va arriba, en una zona que se desplaza si no cabe; debajo, la ranura de donde sale, y el teclado de Finko con la pregunta de ahora, su control y los pies. Sin barra de pasos, sin "Siguiente" y sin pantalla de Revisar. El dominio pone en el papel sus renglones (`data-papel-de` dice de qué preguntas es cada uno) y el motor marca el de ahora, cede el renglón a lo que se escribe en él, pone el cursor y pinta lo opcional. Las deudas son las únicas que lo piden.

### D2. La hoja mide lo que necesita

Alto máximo del ADR 123 D1, no completo: detrás se ve la pestaña de donde vienes. Sale la teja junto al título: el sello del papel ya dice "Deuda" o "Deuda personal". El título sigue siendo el del ADR 207 D2.

### D3. Deuda con una entidad: cinco respuestas y guardar

1. **"¿Con qué entidad es?"**: los once logos y "Otra" como la teja número doce, en cuatro columnas, con "En «Otra»: cooperativas, almacenes, apps y fondos." debajo. Elegir avanza.
2. **"¿Cuál entidad?"**, solo con "Otra": se escribe en el renglón del papel con el teclado del teléfono; la teja toma las iniciales. Su tecla "siguiente" avanza.
3. **"¿Qué crédito es?"**: las seis tejas en tres columnas, con su ícono arriba, y "¿Es una tarjeta de crédito? Agrégala en Mis cuentas".
4. **"¿Cuánto debes hoy?"** con "Lo que te falta, no lo que te prestaron.", en el teclado de Finko.
5. **"¿Cuánto pagas cada mes?"** en el teclado de Finko y **"¿Qué día pagas la cuota?"** con los 31 días y "Último día del mes".

### D4. El papel dice qué falta

El sello (isotipo, "Finko" y el tipo), un corte de puntos, la teja con quién y qué es, un corte de guiones, la cifra ("DEBES HOY", "LE DEBES"), otro corte y cómo se paga. Lo que falta va sobre una línea punteada con su rótulo ("Tipo de crédito ........", "Cuota y día ...."); lo respondido se imprime ("Davivienda" grande, "Libre inversión" debajo; "Cuota / $400.000 el 28 de cada mes", y mientras falta el día, "$400.000 el ...... de cada mes"). El renglón de ahora va en frambuesa; la cifra se escribe con su cursor y su lectura en palabras. Tocar un renglón vuelve a su control con el valor puesto; el de varios datos (la cuota y el día) los recorre en fila y vuelve.

### D5. Deuda con una persona: seis respuestas y guardar

1. **"¿A quién le debes?"**, escrito en el papel, con sus iniciales en la teja redonda.
2. **"¿Quién es para ti?"**: las siete tejas en cuatro columnas.
3. **"¿Cuánto le debes?"** con "Lo que te falta, no lo que te prestó.". Ya no nombra a la persona (ADR 207 D8).
4. **"¿Cómo le vas a pagar?"**: tres renglones con su ícono: "Una cuota cada mes", "Todo en una fecha" y "Cuando pueda".
5. Según lo elegido: **"¿Cuánto le pagas cada mes?"** y **"¿Qué día le pagas?"**; **"¿Qué día le pagas todo?"** con el calendario de Finko (elegir la fecha avanza); o nada.

En el papel, "Le pagas / $100.000 el 10 de cada mes", "Le pagas / Todo el martes 15 de diciembre" o "Le pagas / Cuando pueda", con el ícono de su forma.

### D6. Revisar ya está hecho

Con lo obligatorio respondido, el papel es el resumen: lo opcional con valor va como filas ("Te prestó el / Hoy, 30 de noviembre" primero) y lo demás al final, bajo "Agrega si quieres", cada uno con "+", en el orden de `data-resumen-opcionales`. La tasa de la entidad lleva "Sugerida" con la estrella girasol (girasol sugiere, ADR 182). Abajo queda un solo botón: "Guardar deuda" ("Actualizar deuda" al editar, que abre así).

### D7. El dinero se confirma con "Listo"

Elegir es seguir; el dinero se escribe en el teclado de Finko y se confirma con "Listo". El ícono del teclado, junto a la pregunta, cambia al del teléfono (y de vuelta), con la misma preferencia de siempre (`S.config.tecladoTelefono`).

### D8. Las dos ayudas

Quedan "Lo que te falta, no lo que te prestaron" (o "prestó") y la ⓘ de la tasa con Tino. Salen la de la cuota y la que nombraba la entidad.

### D9. Escritorio

El mismo formulario sin el motor: el papel no se arma y cada pregunta es un grupo con su rótulo a la vista, en el orden del teléfono.

## Alternativas descartadas

- **Quedarse con la Propuesta 1, aplicada esa misma tarde.** El lienzo trae la 2 como la nueva y la abre por defecto; el pedido es aplicar lo propuesto. Manda el tablero más nuevo.
- **Un componente de papel aparte del motor.** El lienzo pide "cambia la disposición, no el motor": un segundo armazón duplicaría avanzar, validar y corregir.
- **Copiar el papel desde la factura en cada pregunta.** El nombre y "Otra" se escriben en el papel: necesitan el campo real ahí, no una copia.
- **Mostrar lo opcional desde el principio.** El lienzo lo deja para el final ("nunca aparece antes de lo obligatorio").

## Ajustes al aplicar

- **Zonas de 44 px.** Los dos renglones de quién miden 28 y su zona crece hacia afuera (el sello arriba, el corte abajo); los días miden 44 (el lienzo, 40). El calendario va a 40 (36 bajo 760 de alto), con 6 px entre días.
- **Débito automático, Recibí este dinero y Te cobra interés** abren en el teclado su interruptor (y su cuenta o su tasa), como antes; agregarlos no los enciende solos.
- **"¿Cuál entidad?"** se escribe en un renglón: un nombre largo se desplaza mientras se escribe y se imprime partido en dos renglones equilibrados al terminar. Las iniciales salen de las dos primeras palabras, como en el resto de la app ("Cooperativa Financiera John F. Kennedy" da "CF", como en el lienzo).
- **Con el teclado del teléfono abierto** (escribir en el papel), abajo queda solo ese teclado; cerrado, "Listo".
- **"¿Con quién es?"** (sin puerta) sigue antes del papel, como en el ADR 191; el papel llega con el tipo elegido.
- **El ícono de "Otra" (CAT.2d)** pasa a ser un opcional ("Ícono"): elegir el tipo ya avanza.
- **El movimiento de la hoja al cambiar de alto** (el resorte de la Prueba) no se aplicó: la hoja cambia de alto sin animación. Lo mismo que la Prueba deja para un teléfono real: TalkBack (cada renglón es un botón con su nombre, "Entidad: Davivienda. Cambiar"; el teclado es un grupo con su pregunta).
- **El ícono del teclado** es nuevo en el sprite (`i-teclado`, `assets/svg/iconos/simbolos/teclado.svg`).

## Consecuencias

- `ui/preguntas.js`: `data-papel` y sus atributos (`data-papel-de`, `data-papel-cede`, `data-papel-escribe`, `data-papel-ranura`, `data-papel-caret-de`, `data-papel-extra`, `data-papel-sugerida`, `data-elige`), el evento `preguntas:elegido` y el orden de las preguntas en `data-pregunta-orden` (lo que se escribe en el papel cambia de lugar en el DOM).
- `views/formularios.js` gana las puras `htmlRenglonPapel`, `htmlTejaPapelDeuda`, `htmlCifraPapel` y `htmlPagoPapel`; `htmlConfirmaPagoDeuda` y `htmlFacturaQuienDeuda` quedan sin uso en la app (siguen con sus pruebas).
- `ui/teclado-finko.js`: `htmlTecladoFinko({ icono })`. Tokens nuevos: `--fk-papel-frambuesa`, `--fk-papel-frambuesa-bg`, `--fk-papel-punteado`, `--fk-papel-ranura` y `--fk-tecla-bg`.
- Sale el CSS de DEU.1 que ya no tiene HTML ("Otra" a la vista, el segmentado de tres formas, la línea que confirma, la caja del nombre).
- Pruebas: unitarias del motor en modo papel y de los renglones; E2E `formularios-deuda.test.js` reescrita (con axe WCAG 2.2 y zonas de 44 en cada pantalla de la entidad).
