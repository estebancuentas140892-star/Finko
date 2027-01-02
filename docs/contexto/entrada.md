# Ficha de contexto: Un teclado para cada dato

> Revisado: 2026-12-20 (ADR 251).

> Ver reglas de uso y plantilla en [`README.md`](README.md). El teclado de Finko y el motor de preguntas viven en [`captura.md`](captura.md); el papel de cada operación, en [`papel.md`](papel.md). Esta ficha junta el sistema de entrada del [ADR 218](../DECISIONS/218-un-teclado-para-cada-dato.md): la bandeja única, los juegos de teclas y el teclado del teléfono por propósito. También la captura guiada del [ADR 219](../DECISIONS/219-captura-guiada.md): dónde estás, una sola manera de avanzar y el teclado de letras.

---

## Sistema de entrada (ENT, ADR 218)

- **Objetivo**          : que el control que aparece dependa del dato que se pide, con una sola bandeja y un solo lenguaje visual (lienzo "Finko · Un teclado para cada dato").
- **Estado actual**     : ENT.1 cerrada (la bandeja única, "Ocultar" y la barra recogida, el ícono del teclado del teléfono en todas las bandejas, mantener "borrar"), ENT.2 cerrada (el teclado de porcentaje y el aviso de la tasa baja), ENT.3 cerrada (el teclado de cantidad con su unidad y su rango), ENT.4 cerrada (las comisiones y la tasa del avance en una mini-hoja) y ENT.5 cerrada (el texto por propósito y saltar a mes y año). La iniciativa está entera; falta el teléfono real.
- **Verificado contra** : ENT.5 (2026-12-06).

**Dónde vive**

| Pieza | Archivo | Ancla | Nota |
|---|---|---|---|
| Esconder o cambiar el teclado | `modules/ui/teclado-finko.js` | `htmlTecladoFinko({ sistema, ocultar })` → `.kp__aparte` con `[data-kp-sistema]` y `[data-kp-ocultar]` | no se ven (ADR 387 D3): los lee el lector y salen con Tab; sin `sistema` ni `ocultar` no están (Nuevo gasto). La elección visible: el interruptor de Ajustes (`toggle-teclado`) |
| Recoger y abrir | `modules/ui/teclado-finko.js` | `recogerBandeja(bandeja, recoger, { pregunta, valor, foco })`, `escritoEnBarra(valor, modo)`, `tecladoALaVista(bandeja)` | inserta una vez `.bandeja-barra[data-bandeja-abrir]` como hija de la bandeja; marca `data-recogida`; despacha `bandeja:cambio` solo si cambia |
| El gesto y "borrar" mantenido | `modules/ui/teclado-finko.js` | `_vigilarBandeja(bandeja)` (una vez por bandeja, `WeakSet`), `BORRAR_TODO_MS` (550), `RECOGER_PX` (56) | el gesto toca el "Ocultar" visible de la bandeja, así recoge con el campo de la pregunta de ahora |
| La hoja no se cierra sobre el teclado | `modules/ui/hojas.js` | `_bandejaConTeclado(el)` en `_alTocar` | lógica repetida de `tecladoALaVista` para no importar `teclado-finko.js` (que ya importa `hojas.js`) |
| La pregunta de la barra | dominios | `[data-bandeja-q]` (Límite y Monto · Revisar) o `[data-preguntas-t]` (motor) | `_preguntaDe(bandeja)` busca en la bandeja y, sin papel, en el formulario |
| Motor de preguntas | `modules/ui/preguntas.js` | el montaje del teclado (sin papel, `.bandeja.bandeja--suelta`); `ir()` abre las bandejas recogidas; `bandeja:cambio` → `ajustarTira` | |
| Monto · Revisar | `modules/ui/captura-telefono.js` | `montarEtapasMonto(form)` → `.bandeja--etapa` con `.bandeja__q.pmonto__q`, las fichas, el teclado y "Continuar"; `irA()` abre la bandeja | la cifra grande queda arriba sin rótulo |
| Límite | `presupuesto/view.js` + `index.js` | `htmlTecladoFinko({ etiqueta, accion })`; `#limite-pregunta[data-bandeja-q]` | "Listo" es una tecla |
| El modo `porcentaje` | `modules/ui/teclado-finko.js` | `UNIDADES_TASA`, `decimalesDe(campo)`, `entregarConPunto(campo)`; en `montarTecladoFinko`, `apagar()` | el campo dice `data-teclado="porcentaje" data-teclado-unidad="EA\|mensual\|anual"`; los decimales salen de `data-teclado-decimales` o del `step` |
| La cifra con su unidad | `modules/ui/preguntas.js` | `_vestirPorcentaje(input)` → `.kp-cifra` > input + `.kp-cifra__u` | no en `data-papel-en-tarjeta`; el teclado de una tasa anidada va en su `.form-group` |
| El modo `entero` con unidad | `modules/ui/teclado-finko.js` + `modules/ui/preguntas.js` | `UNIDADES_CANTIDAD`, `_fueraDeRango(bloque)` en `seguir()` | el campo dice `data-teclado="entero" data-teclado-unidad="cuotas\|meses"` y su `min`/`max`; el aviso es `p.kp-cifra__rango[data-rango-aviso]` |
| Los montos sueltos | `modules/ui/captura-telefono.js` | `_montarSuelto(form, campo)` al final de `montarEtapasMonto`, para `input[data-miles]` y `input[data-teclado="porcentaje"]` de "Revisar" que no son el monto | la fila es `.recibo--sueltos > .recibo__fila.campo-finko`; `data-fila` en el grupo le da el nombre; la mini-hoja tiene `.bandeja--mini` y `[data-mini-cerrar]` |
| El texto por propósito | `modules/ui/texto-telefono.js` | `vestirTextos(form)` en `_prepararForm` (y en Nuevo gasto); `vestirTexto(input, tipo?)` | el campo dice `data-texto="persona\|entidad\|nota\|busqueda\|identificador\|referencia\|llave"`; una llave busca su tipo en `data-texto-tipo` o en su `[data-llave-fila]` |
| La bandeja flotante (ADR 251) | `modules/ui/teclado-flotante.js` | `CAMPO_FLOTANTE`, `pideFlotante`, `abrirTecladoFlotante`, `cerrarTecladoFlotante`, `initTecladoFlotante` (bootstrap) | toma todo `input[data-miles]` sin `data-kp-montado` (lo pone `montarTecladoFinko`) y todo `input[data-teclado-flotante]`; deja `html[data-teclado="finko"]` y `--fk-vv-alto` para que la hoja se pegue encima (ADR 115); `.bandeja--flotante` en `captura.css`. Con `data-al-listo` en el campo, su pantalla decide qué hace un toque afuera y `rotularListo()` cambia la tecla grande ([ADR 411](../DECISIONS/411-anotar-el-dinero-con-tarjetas.md)) |
| Saltar a mes y año | `modules/ui/calendario-finko.js` | `montarCalendario(raiz, { valor, futura, alElegir })`, `_htmlMeses`, `mesPasado` | `futura` solo en la meta nueva, la reserva nueva y el pago único de una deuda |
| El aviso de la tasa baja | `compromisos/logic/modelo.js` + `compromisos/index.js` | `avisoTasaBaja({ tipo, tasa })`; `#comp-tasa-baja` con `[data-tasa-baja="usar\|dejar"]` en `_wireCondicionesColapsable` | también `#comp-tasa-equivale` (interés mensual → E.A. con `tasaMensualToEA`) |
| El CSS | `styles/components/captura.css` | bloque "ENT.1 (ADR 218)" antes de "En escritorio no hay papel" | las teclas están en el bloque ".kp" del comienzo (`--kp-alto`, 52, 46 o 44 según el alto); `.kp__cab` es solo del de letras; `[data-recogida] > :not(.bandeja-barra)` con `!important` para ganarles a las reglas de cada formulario |

**Riesgos**

- **Las reglas que esconden lo que no es de la pregunta de ahora** (`.form-preguntas .papel-teclado > :not([data-pregunta-on])…`) deben excluir `.bandeja-barra`, o la barra recogida no se ve.
- **`:scope >` en happy-dom** no encuentra la hija recién insertada: la barra se busca entre `children`.
- **La hoja se ajusta al contenido**: recoger la acorta. Si un día la hoja se fija en alto, la barra queda abajo y el papel arriba sin cambios.
- **Una tasa se lee con `FormData`, no con `.value`**: el campo tiene coma. Quien lea `.value` para calcular debe aceptar coma (lo hacen `leerTasaEscrita`, `avisoTasa*` y la tarjeta viva). Un `type="number"` (escritorio) no acepta coma: "Usar 28 %" escribe punto allí.
- **El pie del motor también lleva `[data-pregunta-on]`**: en una prueba, la pregunta de ahora es `[data-pregunta-on][data-pregunta-id]`.
- **En el papel del teléfono, un nombre es un `textarea`** de un renglón: `data-texto` va en el `input` de escritorio y en el `textarea` del teléfono.
- **happy-dom no desmarca los otros radios** de un grupo al marcar uno: en una unitaria, se desmarcan a mano.
- **La bandeja flotante puede aparecer bajo el dedo** que tocó el campo: el `click` cae en un ancestro. Por eso se cierra solo si el toque empezó fuera (`inicio` en `initTecladoFlotante`), y la bandeja cancela `pointerdown` y `mousedown` para no quitarle el foco al campo.
- **`ui/teclado.js` solo quita su marca `abierto`**: si vuelve a quitar cualquier `data-teclado`, la hoja deja de pegarse encima de la bandeja flotante.
- **Playwright no toca una tecla con `aria-disabled`**: para probar que no escribe, `click({ force: true })`.

---

## Captura guiada (GUI, ADR 219)

- **Objetivo**          : que en cada paso haya un control abierto y una sola manera de avanzar, y que la bandeja diga dónde estás (lienzo "Finko · Captura guiada"; sus CAP.0 a CAP.8 son aquí GUI.0 a GUI.8).
- **Estado actual**     : GUI.1 cerrada (paso N de M, "Anterior", "Siguiente" entre preguntas y "Todo listo"), GUI.2 cerrada ("Siguiente" como cuarta columna del teclado; guardar sigue en el pie), GUI.3 cerrada (el teclado de letras en los nombres de Deudas y Me deben), GUI.4 cerrada (las sugerencias de Finko), GUI.5a cerrada (las letras en Metas, Reservas e Inversiones), GUI.7 cerrada (la ⓘ de Tino junto a la pregunta) y GUI.6 cerrada (el ingreso fijo con su papel, editar una reserva con la tarjeta viva y Agregar cuenta en el mismo progreso) y GUI.5b cerrada (las letras en Gastos fijos). Falta GUI.5c (la categoría nueva de un gasto); GUI.0 y GUI.8 esperan el teléfono real.
- **Verificado contra** : GUI.5b (2026-12-09).

**Dónde vive**

| Pieza | Archivo | Ancla | Nota |
|---|---|---|---|
| La fila del paso | `modules/ui/preguntas.js` | `[data-preguntas-paso-fila]` arriba de `.preguntas__cab` (solo papel); `pintarPaso(id, lista)` en `ir()` | cuenta los bloques visibles sin `data-sin-paso`; fuera de la lista = opcional; con `desdeResumen` = corrigiendo |
| "Anterior" | `modules/ui/preguntas.js` | `[data-preguntas-volver]` en la fila; `volverA()` decide, `volver()` marca `haciaAtras` | se esconde en el primer paso, en el resumen y en la puerta |
| El verbo | `modules/ui/preguntas.js` | `rotularSeguir(bloque, { guarda, listo })` → `data-seguir-dice` | en el papel, "Siguiente" con flecha; "Listo" solo al volver al resumen; `data-seguir` no cuenta en el papel |
| La puerta | `compromisos/views/formularios.js` | "¿Con quién es?" con `data-sin-paso` | no tiene fila |
| La acción en el teclado | `modules/ui/teclado-finko.js` | `htmlTecladoFinko({ accion })`, `ubicarAccion(boton, kp, pie)`; en `montarTecladoFinko`, `.kp--vacio` | mueve el mismo botón; `.kp--accion` en la rejilla y `.kp__accion` en el botón |
| Dónde va "Siguiente" | `modules/ui/preguntas.js` | `rotularSeguir()` busca el `.kp` hijo del `[data-kp-zona]` hijo del bloque; `data-pie-vacio` en el pie; `data-vacio-sigue` en lo opcional | con guarda, o sin teclado propio (una tasa anidada), al pie |
| Monto · Revisar y la mini-hoja | `modules/ui/captura-telefono.js` | `_ACCION_SIGUIENTE` (`[data-etapa-seguir]`) y `_ACCION_LISTO` (`[data-mini-cerrar][data-vacio-sigue]`) | sin `.modal__footer` en la bandeja |
| El teclado de letras | `modules/ui/teclado-letras.js` | `CAPAS` (20 medias columnas), `aplicarTecla()` pura, `htmlTecladoLetras()`, `montarTecladoLetras(raiz)` → `{ conectar(campo), refrescar() }` | sin campo propio: el motor lo une al de la pregunta de ahora; `pointerdown` con `preventDefault` para no quitar el foco |
| Quién usa letras | `modules/ui/preguntas.js` | `data-letras` en el bloque; `[data-kl-zona]` antes del pie; `usaLetras(b)`, `form-papel--letras`; `data-letras-parte` pide las letras solo si esa parte se ve y `preguntas:letras` repinta | Deudas, Me deben, Metas, Reservas, Inversiones, Ingreso fijo, Agregar cuenta y Gastos fijos (la empresa sin logo, `#gfijo-sin-empresa`, y la categoría nueva) |
| La ⓘ de Tino | `modules/ui/preguntas.js`, `modules/ui/mini-hoja.js` | `.preg__que` al final del título; `htmlAyudaTino({ id, titulo, texto })` | el bloque dice `data-ayuda-tino="id"` y la mini-hoja `#id` va en el mismo `form`; sin ella no hay ⓘ |
| Pasos fuera del formulario | `modules/ui/preguntas.js` | `data-pasos-antes="2"`, `data-pasos-fuera="banco tipo"`; evento `preguntas:antes` | la hoja que abre el formulario los pone y los limpia (Agregar cuenta, `_sinPasosPrevios`) |
| Las sugerencias | `modules/infra/sugerencias-nombres.js` | `sugerirNombres`, `sugerirAlEscribir` (la última palabra), `fuentesPersonas`, `fuentesEntidades`, `atributoSugerencias`/`leerSugerencias` | el dominio pone `data-sugiere` en el bloque (`_sugiereEntidades`, `_sugierePersonas` en `formularios.js`; Me deben en `view.js`); el teclado las lee al `conectar` |
| El propósito no pisa las letras | `modules/ui/texto-telefono.js` | `vestirTexto` salta `inputmode` con `data-teclado-letras` | el teclado de letras decide `none` o `text` |
| El CSS | `styles/components/captura.css` | bloques "GUI.1 (ADR 219)", "GUI.2", "GUI.3" y "GUI.5b" (la pregunta que se desliza sobre las letras) al final | `.preg__anterior` con `z-index: 1` (el título tapaba su margen negativo); entradas en `prefers-reduced-motion: no-preference` |

**Riesgos**

- **Una prueba que mide la hoja** ahora incluye la fila del paso (y la cabecera del resumen).
- **axe durante el fundido**: revisar después de la animación (180 ms) o con movimiento reducido.
- **Un bloque que se muestra u oculta** (Otra entidad) cambia M: la cuenta se rehace en cada `ir()`.
- **El botón de seguir no siempre está en el pie**: una prueba lo busca como `[data-preguntas-seguir]` en el formulario, no dentro de `[data-preguntas-pie]` (salvo guardar).
- **Con el teclado del teléfono, `.kp` sigue a la vista** si lleva la acción: lo que se esconde son sus teclas (`.kp__k`).
- **Las teclas de letras se repiten en las tres capas** ("borrar", "mayúscula"): en una prueba, `:visible`. Las letras con tilde no tienen tecla: tilde y luego la vocal.
- **Una sugerencia que elige** necesita el radio en el mismo `form` (`name=valor` de `elige`); si no lo encuentra, solo completa.
- **La zona de las letras también lleva `data-pregunta-on`**: una regla para la pregunta de ahora en la bandeja pide `[data-pregunta-id][data-pregunta-on]`.
- **La acción de las letras mide 2,5 letras**: bajo 390 px de ancho va sin flecha; un rótulo más largo que "Siguiente" no cabe.

**Cambios realizados**

- 2026-12-06 ENT.1 (ADR 218 D1 a D4): la bandeja única, la escala 52/48/46/44, "Ocultar" y la barra recogida, el ícono en Monto · Revisar, sin papel y Límite, mantener "borrar".
- 2026-12-06 ENT.2 (ADR 218 D5 y D6): el teclado de porcentaje en las tasas de deuda, Me deben e inversión, con su unidad, su lectura y coma a la vista; el aviso de 0,28 % E.A.
- 2026-12-06 ENT.3 (ADR 218 D7): el teclado de cantidad en las cuotas que faltan (1 a 600, aviso ámbar al pasarse) y el plazo de la inversión ("Sin plazo fijo · 0"), con su unidad y su lectura.
- 2026-12-06 ENT.4 (ADR 218 D8): la comisión del retiro y del avance y la tasa del avance como filas de "Revisar" que abren una mini-hoja con la bandeja.
- 2026-12-06 ENT.5 (ADR 218 D9 y D10): cada texto con el teclado del teléfono de su propósito (la llave según su tipo) y el calendario que salta a los doce meses y de año, con lo pasado apagado en las fechas por venir.
- 2026-12-06 GUI.1 (ADR 219 D1 y D2): en el papel, paso N de M con segmentos, "Anterior", "Siguiente" entre preguntas y "Todo listo" en el resumen; la pregunta entra de lado.
- 2026-12-06 GUI.2 (ADR 219 D3): "Siguiente" como cuarta columna del teclado de números (gris sin escribir, ancha con el teclado del teléfono), sin pie; guardar sigue en el pie; Monto · Revisar y la mini-hoja de un monto suelto.
- 2026-12-06 GUI.3 (ADR 219 D4 y D5): el teclado de letras de Finko en "¿A quién le debes?", "¿Cuál entidad?" y "¿A quién le prestaste?", con la pregunta en la bandeja y "Siguiente" en su cuarta fila.
- 2026-12-09 GUI.5b (ADR 219 D7): las letras en Gastos fijos ("No está aquí" con `data-letras-parte` y `preguntas:letras`, "Crea tu categoría"); la pregunta alta se desliza sobre las letras.
- 2026-12-09 GUI.6c (ADR 219 D8): Agregar cuenta en el mismo progreso; "¿Cómo se llama tu entidad?" con las letras en el formulario.
- 2026-12-09 GUI.6a (ADR 219 D8): el ingreso fijo con su papel en el teléfono (`renderFormIngreso(ingreso, { papel })`, `pintarPapelIngreso`, `cadaIngreso`).
- 2026-12-09 GUI.6b (ADR 219 D8): editar una reserva en el teléfono con la tarjeta viva (`_formApartadoPapel(frecuencia, apartado)`, `_tejasReserva(elegida)`).
- 2026-12-06 GUI.7 (ADR 219 D9): la ⓘ de Tino junto a la pregunta en la tasa, las cuotas que faltan, el 4x1000, la cuota de manejo y el plazo.
- 2026-12-06 GUI.5a (ADR 219 D7): las letras en Metas, Reservas (las plantillas se eligen desde la sugerencia, `_sugierePlantillas`) e Inversiones (`_sugiereEntidades`, solo completan).
- 2026-12-06 GUI.4 (ADR 219 D6): las sugerencias de Finko sobre las letras: personas de Deudas y Me deben, entidades de la lista (la que tiene teja se elige), la última palabra.

**Cambios pendientes**

- GUI.5c: las letras en la categoría nueva de un gasto (tarjeta GUI en [`board/transversal.md`](../board/transversal.md)).
- El teléfono real: el Redmi con la letra al 115 % y un iPhone.
