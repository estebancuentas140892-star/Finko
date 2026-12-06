# Ficha de contexto: Un teclado para cada dato

> Revisado: 2026-12-06 (ENT.4).

> Ver reglas de uso y plantilla en [`README.md`](README.md). El teclado de Finko y el motor de preguntas viven en [`captura.md`](captura.md); el papel de cada operación, en [`papel.md`](papel.md). Esta ficha junta el sistema de entrada del [ADR 218](../DECISIONS/218-un-teclado-para-cada-dato.md): la bandeja única, los juegos de teclas y el teclado del teléfono por propósito.

---

## Sistema de entrada (ENT, ADR 218)

- **Objetivo**          : que el control que aparece dependa del dato que se pide, con una sola bandeja y un solo lenguaje visual (lienzo "Finko · Un teclado para cada dato").
- **Estado actual**     : ENT.1 cerrada (la bandeja única, "Ocultar" y la barra recogida, el ícono del teclado del teléfono en todas las bandejas, mantener "borrar"), ENT.2 cerrada (el teclado de porcentaje y el aviso de la tasa baja), ENT.3 cerrada (el teclado de cantidad con su unidad y su rango) y ENT.4 cerrada (las comisiones y la tasa del avance en una mini-hoja). Falta ENT.5 (texto por propósito y saltar a mes y año).
- **Verificado contra** : ENT.4 (2026-12-06).

**Dónde vive**

| Pieza | Archivo | Ancla | Nota |
|---|---|---|---|
| La cabecera de la bandeja | `modules/ui/teclado-finko.js` | `htmlTecladoFinko({ icono, ocultar })` → `.kp__cab` con `[data-kp-sistema]` y `[data-kp-ocultar]` | `ocultar` va con `icono` salvo que se diga otra cosa; sin `sistema` no hay cabecera (Nuevo gasto) |
| Recoger y abrir | `modules/ui/teclado-finko.js` | `recogerBandeja(bandeja, recoger, { pregunta, valor, foco })`, `escritoEnBarra(valor, modo)`, `tecladoALaVista(bandeja)` | inserta una vez `.bandeja-barra[data-bandeja-abrir]` como hija de la bandeja; marca `data-recogida`; despacha `bandeja:cambio` solo si cambia |
| El gesto y "borrar" mantenido | `modules/ui/teclado-finko.js` | `_vigilarBandeja(bandeja)` (una vez por bandeja, `WeakSet`), `BORRAR_TODO_MS` (550), `RECOGER_PX` (56) | el gesto toca el "Ocultar" visible de la bandeja, así recoge con el campo de la pregunta de ahora |
| La hoja no se cierra sobre el teclado | `modules/ui/hojas.js` | `_bandejaConTeclado(el)` en `_alTocar` | lógica repetida de `tecladoALaVista` para no importar `teclado-finko.js` (que ya importa `hojas.js`) |
| La pregunta de la barra | dominios | `[data-bandeja-q]` (Límite y Monto · Revisar) o `[data-preguntas-t]` (motor) | `_preguntaDe(bandeja)` busca en la bandeja y, sin papel, en el formulario |
| Motor de preguntas | `modules/ui/preguntas.js` | el montaje del teclado (`icono: true` siempre; sin papel, `.bandeja.bandeja--suelta`); `ir()` abre las bandejas recogidas; `bandeja:cambio` → `ajustarTira` | |
| Monto · Revisar | `modules/ui/captura-telefono.js` | `montarEtapasMonto(form)` → `.bandeja--etapa` con `.bandeja__q.pmonto__q`, las fichas, el teclado y "Continuar"; `irA()` abre la bandeja | la cifra grande queda arriba sin rótulo |
| Límite | `presupuesto/view.js` + `index.js` | `htmlTecladoFinko({ icono: true })`; `#limite-pregunta[data-bandeja-q]` | antes `sistema: false` |
| El modo `porcentaje` | `modules/ui/teclado-finko.js` | `UNIDADES_TASA`, `porcentajeEnPalabras(valor, unidad)`, `decimalesDe(campo)`, `entregarConPunto(campo)`; en `montarTecladoFinko`, `apagar()` | el campo dice `data-teclado="porcentaje" data-teclado-unidad="EA\|mensual\|anual"`; los decimales salen de `data-teclado-decimales` o del `step` |
| La cifra con su unidad | `modules/ui/preguntas.js` | `_vestirPorcentaje(input)` → `.kp-cifra` > input + `.kp-cifra__u`, y `p.kp-cifra__lee` | no en `data-papel-en-tarjeta`; el teclado de una tasa anidada va en su `.form-group` |
| El modo `entero` con unidad | `modules/ui/teclado-finko.js` + `modules/ui/preguntas.js` | `UNIDADES_CANTIDAD`, `cantidadEnPalabras(valor, unidad)`; `_fueraDeRango(bloque)` en `seguir()` | el campo dice `data-teclado="entero" data-teclado-unidad="cuotas\|meses"` y su `min`/`max`; el aviso es `p.kp-cifra__rango[data-rango-aviso]` |
| Los montos sueltos | `modules/ui/captura-telefono.js` | `_montarSuelto(form, campo)` al final de `montarEtapasMonto`, para `input[data-miles]` y `input[data-teclado="porcentaje"]` de "Revisar" que no son el monto | la fila es `.recibo--sueltos > .recibo__fila.campo-finko`; `data-fila` en el grupo le da el nombre; la mini-hoja tiene `.bandeja--mini` y `[data-mini-cerrar]` |
| El aviso de la tasa baja | `compromisos/logic/modelo.js` + `compromisos/index.js` | `avisoTasaBaja({ tipo, tasa })`; `#comp-tasa-baja` con `[data-tasa-baja="usar\|dejar"]` en `_wireCondicionesColapsable` | también `#comp-tasa-equivale` (interés mensual → E.A. con `tasaMensualToEA`) |
| El CSS | `styles/components/captura.css` | bloque "ENT.1 (ADR 218)" antes de "En escritorio no hay papel" | escala de teclas `:is(.papel-teclado, .bandeja) .kp__k` con sus `@media` después de la base; `.kp__cab` absoluta (en la suelta, en el flujo con `order: -1`); `[data-recogida] > :not(.bandeja-barra)` con `!important` para ganarles a las reglas de cada formulario |

**Riesgos**

- **Las reglas que esconden lo que no es de la pregunta de ahora** (`.form-preguntas .papel-teclado > :not([data-pregunta-on])…`) deben excluir `.bandeja-barra`, o la barra recogida no se ve.
- **`:scope >` en happy-dom** no encuentra la hija recién insertada: la barra se busca entre `children`.
- **La hoja se ajusta al contenido**: recoger la acorta. Si un día la hoja se fija en alto, la barra queda abajo y el papel arriba sin cambios.
- **Una tasa se lee con `FormData`, no con `.value`**: el campo tiene coma. Quien lea `.value` para calcular debe aceptar coma (lo hacen `leerTasaEscrita`, `avisoTasa*` y la tarjeta viva). Un `type="number"` (escritorio) no acepta coma: "Usar 28 %" escribe punto allí.
- **El pie del motor también lleva `[data-pregunta-on]`**: en una prueba, la pregunta de ahora es `[data-pregunta-on][data-pregunta-id]`.
- **Playwright no toca una tecla con `aria-disabled`**: para probar que no escribe, `click({ force: true })`.

**Cambios realizados**

- 2026-12-06 ENT.1 (ADR 218 D1 a D4): la bandeja única, la escala 52/48/46/44, "Ocultar" y la barra recogida, el ícono en Monto · Revisar, sin papel y Límite, mantener "borrar".
- 2026-12-06 ENT.2 (ADR 218 D5 y D6): el teclado de porcentaje en las tasas de deuda, Me deben e inversión, con su unidad, su lectura y coma a la vista; el aviso de 0,28 % E.A.
- 2026-12-06 ENT.3 (ADR 218 D7): el teclado de cantidad en las cuotas que faltan (1 a 600, aviso ámbar al pasarse) y el plazo de la inversión ("Sin plazo fijo · 0"), con su unidad y su lectura.
- 2026-12-06 ENT.4 (ADR 218 D8): la comisión del retiro y del avance y la tasa del avance como filas de "Revisar" que abren una mini-hoja con la bandeja.

**Cambios pendientes**

- ENT.3 a ENT.5 (tarjeta ENT en [`board/transversal.md`](../board/transversal.md)).
- El teléfono real: el Redmi con la letra al 115 % y un iPhone.
