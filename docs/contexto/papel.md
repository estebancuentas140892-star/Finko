# Ficha de contexto: Papel y teclado en Gastos

> Revisado: 2026-12-01 (GAS.20b).

> Ver reglas de uso y plantilla en [`README.md`](README.md). El motor (`ui/preguntas.js`, modo `data-papel`) vive en [`captura.md`](captura.md); el papel de la deuda, en [`deudas.md`](deudas.md). Esta ficha junta lo de cada formulario de Gastos que pasa a papel y teclado con el [ADR 209](../DECISIONS/209-un-papel-para-cada-operacion.md).

---

## Un papel para cada operación (GAS.20, ADR 209)

- **Objetivo**          : llevar papel y teclado a los nueve formularios de Gastos (la "Propuesta 3" del lienzo "Finko · Formularios de deuda"): cada operación con su sello, su color, su cifra y sus renglones; una pregunta abajo y el papel que crece arriba.
- **Estado actual**     : GAS.20a (el motor y las deudas) y GAS.20b (el gasto fijo) cerradas. Faltan abonar (20c), el límite y los gastos hormiga (20d), el nuevo gasto (20e), pagar (20f) y las fichas (20g).
- **Verificado contra** : GAS.20b (2026-12-01).

**Dónde vive**

| Pieza | Archivo | Ancla | Nota |
|---|---|---|---|
| El papel del fijo | `modules/dominio/compromisos/views/formularios.js` | `_htmlPapelFijo()`, `htmlSePagaPapel()`, `htmlCifraPapel(…, { caret, sufijo })` | renglones `#gfijo-papel-monto`, `-que`, `-cat`, `-cuando` y la teja `#gfijo-papel-teja` |
| Quién pinta el papel del fijo | `modules/dominio/compromisos/index.js` | `_pintarPapelFijo(form)` | corre con cada `change`, `input`, el ícono de la categoría nueva y `preguntas:ir`; decide si el primer renglón dice la empresa (`data-papel-de="empresa"`) o la categoría (`"que nueva"`) |
| La teja ancha | `modules/ui/tejas.js` | `medirTejasAnchas(lista)` sobre `[data-tejas-ancha]` | marca `.teja--ancha` (toma la fila) en la teja cuya palabra más larga no cabe en su nombre; la mide `medirTejas` al mostrar la pregunta y el `ResizeObserver` al cambiar de ancho |
| El CSS | `styles/components/captura.css` | bloque "GAS.20b" al final | las familias se aplanan (`display: contents`) en dos columnas; el riel de cada cuánto; los logos de 44 |

**Riesgos**:

- **El primer pago se muda**: en el papel, `_syncCuandoGastoFijo` lleva `#gfijo-inicio` a `#gfijo-ranura-inicio` (el opcional "Primer pago") salvo con "Una sola vez" o "Todos los días", donde queda en la pregunta; escritorio no lo mueve. El rótulo de lo opcional es su `data-resumen` ("Número de contrato") o su `data-opcional`.
- **La empresa no tiene campo obligatorio**: el motor pregunta lo que no tiene respuesta (`respondido`), no solo lo que tiene un `required` vacío; sin eso, tras elegir "Servicios públicos" se saltaba a cuándo.
- **"Una sola vez" espera su fecha**: su chip lleva `data-no-avanza` y elegir la fecha despacha `preguntas:elegido` desde el dominio. El resto de cada cuánto sigue si el día ya está.
- **Las reglas del fijo con pasos** (`#form-gasto-fijo.form-preguntas` de GF.2 a GAS.15i) siguen en `captura.css`: las que solo valen con pasos van con `:not(.form-papel)`.

**Cambios realizados**:

- 2026-12-01 GAS.20b (ADR 209 D4 y D7): el gasto fijo en papel y teclado, con la teja ancha.
- 2026-12-01 GAS.20a (ADR 209 D2, D3 y D8): el motor y las deudas (ver `captura.md` y `deudas.md`).
