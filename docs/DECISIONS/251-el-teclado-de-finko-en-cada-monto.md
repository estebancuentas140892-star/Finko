# ADR 251 - El teclado de Finko en cada monto: la bandeja flotante

**Estado:** Aceptada y aplicada (2026-12-20, SW v1009).
**Fecha:** 2026-12-20
**Autores:** pedido de la persona dueña del proyecto ("pusimos un teclado propio con números y otro con letras para llenar los formularios, ya que cuando se activaba el teclado del celular tapaba prácticamente las casillas a llenar"); Claude Opus 5.5 (revisión e implementación).
**Relación:** **Extiende** el teclado de Finko del [ADR 142](142-formularios-por-tarea.md) D3 y la bandeja del [ADR 218](218-un-teclado-para-cada-dato.md) D1 y D2 a los montos que no estaban en un formulario por pasos. **Usa** el mecanismo del [ADR 115](115-el-pie-se-apoya-sobre-el-teclado.md) (la hoja se pega encima del teclado) sin cambiarlo. **Respeta** el [ADR 219](219-captura-guiada.md) D4 y el [ADR 218](218-un-teclado-para-cada-dato.md) D9: notas, titular, número de cuenta, referencia, llave y buscador siguen con el teclado del teléfono. No toca el ADN ni el modelo: sin migración.

---

## Contexto

La revisión en el teléfono de todos los formularios encontró que los de pasos (gasto, gasto fijo, deudas, Me deben, metas, reservas, inversiones, fondo, ingresos, cuentas, transferencias, abonos, aportes, pagos) ya escriben el dinero con el teclado de Finko. Quedaban montos sueltos que todavía abrían el del teléfono, porque viven fuera del motor de preguntas o de Monto · Revisar:

- el perfil fiscal (ingresos brutos, consumos con tarjeta, consignaciones);
- el valor y la tasa de un gasto fijo en otra moneda (`inputmode="decimal"`);
- la cuota que va con su día en la misma pantalla (`data-sin-teclado`);
- la distribución del ingreso, los filtros de valor de Movimientos, la estrategia de deudas, el plan de salida y lo que llegó en otra moneda.

En el iPhone, ese teclado tapa media pantalla.

## Decisión

### D1. Una bandeja flotante para cada monto sin teclado propio

En el teléfono (bajo 1024 px), todo `input[data-miles]` que no tiene ya su teclado de Finko, y todo `input[data-teclado-flotante]`, abre al tocarlo una bandeja fija abajo con el mismo teclado de 12 teclas, el ícono del teclado del teléfono, "Ocultar" y "Listo" como cuarta columna (`ui/teclado-flotante.js`). `montarTecladoFinko` marca su campo (`data-kp-montado`) para que la bandeja no lo tome dos veces.

### D2. La hoja se pega encima, como con el teclado del teléfono

Abierta, la bandeja deja en `<html>` `data-teclado="finko"`, `--fk-vv-alto` (el alto que queda libre) y `--fk-vv-arriba: 0`: las mismas reglas del ADR 115 pegan la hoja abierta encima, con su modo escritura, y el campo sube a la vista (`llevarCampoALaVista`). En una página, el final gana el alto de la bandeja (`--fk-kp-flotante`) para que el campo pueda subir. `ui/teclado.js` solo quita su propia marca (`abierto`).

### D3. El campo es el mismo

Escribe con `input` y, al cerrar con otro valor, avisa `change`, que es lo que algunos de estos campos escuchan. Tocar la bandeja no le quita el foco al campo. Cierran "Listo", "Ocultar", deslizar hacia abajo, tocar fuera y que el campo pierda el foco. `FormData`, `validar*` y `normalizar*` no cambian.

### D4. Decimales

`data-teclado-flotante="decimal"` usa el teclado con coma; `data-teclado-decimales` dice cuántos (la tasa de cambio, 4) y `data-teclado-max` cuántos enteros (9 por defecto). En el modo `decimal`, `montarTecladoFinko` ahora lee los decimales del campo (`decimalesDe`) como ya hacía el porcentaje.

### D5. La preferencia de siempre

Con "Usar el teclado del teléfono" (`S.config.tecladoTelefono`) la bandeja no sale, como en el resto de Finko. El ícono de la bandeja la cambia.

**Alternativas descartadas:** montar una bandeja propia en cada formulario suelto (nueve lugares para el mismo cambio, y los que vengan después quedan sin ella); pasar estos formularios al motor de preguntas (cambia su forma, no solo su teclado); el teclado de letras de Finko también en notas y referencias (se pierden el dictado y la autocorrección del teléfono, como ya decidió el ADR 219 D4, y la persona lo confirmó el 2026-12-20: "solo los valores con Finko").

## Consecuencias

- `modules/ui/teclado-flotante.js` es nuevo: `CAMPO_FLOTANTE`, `pideFlotante` (pura), `abrirTecladoFlotante`, `cerrarTecladoFlotante`, `initTecladoFlotante` (bootstrap).
- `.bandeja--flotante` en `captura.css`.
- Los `input type="number"` sueltos (porcentajes de la distribución, tasas de la estrategia) siguen con el teclado del teléfono: una coma no cabe en ese tipo de campo.
- Falta probarlo en un iPhone real.

## Pruebas

- Unitarias (`teclado-flotante.test.js`): qué campos la piden, abrir al enfocar, escribir, "Listo" con su `change`, la preferencia del teléfono, el decimal con cuatro decimales y el campo con teclado propio que no la abre.
- E2E (`teclado-flotante.test.js`, 390 x 844 táctil): el perfil fiscal con la casilla encima de la bandeja y otro monto en la misma bandeja; el fijo en dólares con coma y "Ocultar"; el gasto a mano sin bandeja flotante.
