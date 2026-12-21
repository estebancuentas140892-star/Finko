# ADR 254 - Un solo formulario al hablar: la colilla no vuelve, su contenido va en la factura

**Estado:** Aceptada y aplicada (2026-12-20, SW v1012).
**Fecha:** 2026-12-20
**Autores:** pedido de la persona dueña del proyecto ("se están abriendo dos formularios cuando hablo, quedó el anterior y el que tú creaste, organiza para que solo aparezca uno y mira qué tiene cada uno para que lo agreguemos al que tiene el diseño tipo factura"); Claude Opus 5.5 (revisión e implementación).
**Relación:** **Supera** el [ADR 248](248-de-lo-dicho-a-la-factura-en-un-paso.md) D2 (cerrar la factura sin guardar devolvía la colilla) y la excepción de D1 (con un aviso, la colilla se quedaba a la vista). **Conserva** el ADR 248 D1 y D3 y el [ADR 243](243-cuentale-a-finko-en-cada-apartado.md) (Finko decide el apartado y la persona puede elegir otro). No toca el ADN ni el modelo: sin migración.

---

## Contexto

Lo dicho abre la factura del apartado (ADR 248 D1). Al cerrarla, o al deslizarla hacia abajo, aparecía la colilla: otra hoja con el valor, los datos, "Lo que dijiste", "Decirlo otra vez", "Escribir a mano" y "¿Va en otro lado?". Con un aviso (ya lo anotaste, las cuotas sin tarjeta) la colilla salía primero. Para la persona eran dos formularios con lo mismo.

Lo que la colilla tenía y la factura no: lo que se dijo, el aviso, "¿Va en otro lado?" y "Decirlo otra vez". El valor y los datos ya están en la factura. "Escribir a mano" sobra: la factura ya es el formulario para corregir.

## Decisión

### D1. Siempre a la factura

Finko toca el botón de la colilla también cuando hay un aviso. Sin valor entendido, o en otra moneda, la hoja de la voz sigue diciendo "No entendí cuánto fue" (no es un formulario). Si el apartado pide elegir el fijo o la deuda, la lista sale en la hoja de la voz, como antes.

### D2. La franja de lo dicho, bajo el título de la factura

Una línea con el micrófono, lo que se dijo y "Cambiar". "Cambiar" despliega "¿Va en otro lado?" (los mismos apartados de la colilla) y "Decirlo otra vez". El aviso, si lo hay, va debajo. Elegir otro apartado cierra esa factura y abre la del otro; "Decirlo otra vez" la cierra y vuelve a la voz con lo dicho en el recuadro. Cerrar la factura no deja nada abierto, y la franja se va con ella.

**Alternativas descartadas:** dejar la colilla pero no la factura (la persona pidió el diseño tipo factura); mover la colilla a un paso dentro de cada formulario (toca seis formularios de cuatro dominios; la franja es una sola pieza de `documentos`); quitar "¿Va en otro lado?" (Finko a veces se equivoca de apartado y es la forma de corregirlo sin repetir).

## Consecuencias

- `documentos/index.js`: `_irALaFactura()` ya no se detiene con un aviso; `_ponerFranja()` y `_quitarFranja()` reemplazan `_vigilarFactura()` y `_vuelta`. Guardan lo dicho y su puerta, porque cerrar la hoja de la voz los suelta (`_cancelar`).
- `documentos/view.js`: `htmlFranjaDicho()`. `styles/components/domain.css`: `.dicho-franja`.
- La franja se inserta tras `.modal__header` de la hoja que abre: un formulario que vuelva a pintar su cabecera la borraría.

## Pruebas

- Unitaria (`apartado.test.js`): la franja en la factura del gasto, "¿Va en otro lado?" desde ella abre el gasto fijo sin la colilla, y cerrarlo no deja nada abierto.
- E2E (`dictado.test.js`, `dictado-apartados.test.js`): un solo formulario, "Decirlo otra vez" desde la franja, cerrar sin otra hoja, cambiar de apartado dos veces sin dos hojas, y la franja desplegada cabe en 320, 375 y 430 px con la letra al 130 %.
