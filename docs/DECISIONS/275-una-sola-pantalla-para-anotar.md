# ADR 275 - Una sola pantalla para anotar: "¿Qué anotamos?"

**Estado:** Aceptada y aplicada (2026-12-22, SW v1044).
**Fecha:** 2026-12-22
**Autores:** el lienzo de Claude Design (sección Registrar), dentro del pedido de llevar ese lienzo a la app. Claude Opus 5.6 (implementación).
**Relación:** solo en el teléfono, **sustituye** la hoja de tejas de Registrar ([040](040-navegacion-v2-visual.md)) y la hoja de voz del gasto y el ingreso ([242](242-cuentale-a-finko.md), [248](248-de-lo-dicho-a-la-factura-en-un-paso.md), [256](256-un-solo-formulario-al-hablar.md)). **Conserva** el lector ([228](228-lector-de-documentos-en-el-telefono.md), [264](264-leer-el-extracto-del-banco.md)), "Finko llena y la persona corrige" ([253](253-finko-llena-y-la-persona-corrige.md)), que ninguna cuenta quede en negativo ([163](163-ninguna-cuenta-por-debajo-de-cero.md)) y el computador como estaba. Usa los colores del [272](272-un-color-para-cada-parte.md).

---

## Contexto

Registrar abría diez tejas y cada una llevaba a otra hoja. Había que saber primero qué era (¿gasto?, ¿fijo?, ¿deuda?) para poder contarlo, y la voz, la foto y el mensaje del banco eran tres caminos distintos.

## Decisión

### D1. Una caja, y Finko decide qué es

La caja recibe lo escrito, lo dicho y lo pegado. Debajo están las dos opciones de siempre (gasto e ingreso), la factura, lo que la persona más repite y el resto. Desde Gastos, Ahorro y los demás lugares que abrían esa hoja se llega a la misma pantalla.

### D2. Entender es de reglas y pasa en el teléfono

`documentos/entender.js` parte la frase, le pone tipo, valor, nombre, día, cuenta y categoría, y separa varios gastos dichos de una vez. No usa inteligencia artificial ni internet. Una pregunta ("¿cuánto he gastado?") no se anota: ofrece abrir donde se responde.

### D3. Se ve cómo queda y se corrige tocando

La tarjeta muestra el valor, el nombre y las fichas; cada una se cambia sola, sin tocar las demás. Principiante ve la cuenta y el día; Intermedio suma categoría y límite; Avanzado suma libre y promedio diario. En un ingreso, lo que queda después de los pagos se llama "Puedes gastar"; "Libre" es el disponible menos el fondo.

### D4. Un aviso a la vez y siempre con salida

Sin valor, no alcanza o ya está anotado. Cuando no alcanza, el botón principal es la salida: usar la cuenta que sí puede, completar con otra o corregir lo que hay en esa cuenta. El lienzo tenía "Guardar así"; se cambió porque dejaba la cuenta en negativo.

### D5. Guardar usa el mismo camino que el formulario

`anotarGastos()`, `anotarIngreso()`, `anotarPagoPersonal()` y `anotarDelExtracto()` son la única puerta: 4x1000, tarjeta, límites y Deshacer son los de siempre. Un pago que ya está en Fijos se paga ahí y no crea un gasto aparte.

### D6. Lo demás pasa lleno a su formulario

Fijos, deudas, metas, reservas, límites, inversión, fondo, préstamos y traslados se revisan en su propio formulario, que abre con lo dicho puesto (`ui/formulario-sabido.js`).

### D7. Cada archivo sabe a dónde va

Factura a Día a día, colilla de pago a Mis cuentas y extracto a Movimientos. La colilla (`documentos/colilla.js`) anota lo que llegó a la mano y muestra ganado y descontado; se acepta en PDF o en foto. El extracto sigue sin mover el saldo.

Antes de la primera foto se dice lo mismo que la política de privacidad, sección 4.6: la foto va a un servicio de inteligencia artificial, no se guarda en la nube y sin internet la lee el teléfono. Se ve una vez (`config.avisoFoto`).

### D8. Una sola pieza para oír

`ui/voz.js` pide el permiso, escucha y suelta el micrófono. La usan esta pantalla y las hojas de voz que quedan en Fijos, Deudas y Por pagar.

## Alternativas rechazadas

| Alternativa | Por qué no |
|---|---|
| Cámara dentro de Finko, con visor y luz | La del celular enfoca mejor y ya la conoce la persona |
| Entender con inteligencia artificial | Sin internet no funcionaría y lo escrito saldría del teléfono |
| Guardar también fijos, deudas y metas desde la tarjeta | Piden datos que la frase no trae; su formulario ya los tiene |
| Repartir una factura en varias categorías por producto | El lector todavía no los separa con confianza: se muestra la lista |

## Cómo se verifica

`tests/unit/anotar-entender.test.js`, `anotar-datos.test.js` y `voz.test.js`; `tests/e2e/anotar.test.js` guarda por cada camino y mide 320, 360 y 430 px.
