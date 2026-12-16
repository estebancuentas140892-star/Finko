# ADR 220 - Tino sin fondo en toda la app

**Estado:** Aceptada. Aplicada en TIN.1 (2026-12-16).
**Fecha:** 2026-12-16
**Autores:** el pedido del usuario (2026-12-16: "me gusta mucho cómo se ve Tino en Gastos del día a día; tiene buen tamaño y no tiene ningún fondo"); Claude Opus 5.5 (implementación).
**Relación:** **Cambia** el [ADR 127](127-identidad-bosque-y-sol.md) D6, punto "Sobre su sol", y retira el encaje a lo ancho del [ADR 129](129-tino-ronda-2-en-el-adulto.md) D2. **Respeta** el resto del ADR 127 D6 (siempre el dibujo original, dónde aparece y con qué pose), el [ADR 095](095-tino-en-el-sprite.md) (el sprite del niño) y el [ADR 103](103-el-isotipo-de-finko.md) (el isotipo sigue en su teja). Sin cambios de datos.

---

## Contexto

Desde el ADR 127, Tino aparece sobre un disco crema fijo ("su sol"), para conservar sus colores en el tema oscuro. En el teléfono, dos lugares lo sacaron del disco (`.tino-sol--libre`: el primer día de Gastos y el vacío de Deudas). Ahí el dibujo ocupa todo el ancho de su caja y se ve más grande, más claro y más llamativo. El pedido es usar ese estilo en todas las secciones.

Lo que se revisó: las 33 llamadas a `htmlTinoSol()` y las reglas de `.tino-sol` en `identidad.css`, `domain.css` y `captura.css`; capturas a 393 px de Calendario, Ahorro, Análisis, Inicio, Gastos (Día a día, Fijos y Deudas), Movimientos y Me deben en los dos temas.

## Decisión

### D1. Tino va sin fondo, a lo ancho de su caja

`.tino-sol` deja el disco, la sombra y el recorte: la caja mide `--tino-sol` de ancho y el dibujo la llena (`width: 100%`, alto según el dibujo). Es el estilo de `.tino-sol--libre`, que deja de existir como variante. El tamaño que pide cada lugar no cambia: como el dibujo ya no va al 86 % del alto de un disco, Tino se ve más grande con el mismo número.

En el tema oscuro no hace falta el disco: el contorno oscuro del dibujo, el blanco de la cara y la libreta lo separan del fondo (revisado en las capturas de arriba).

### D2. Se va el encaje a lo ancho

`encajeTinoSol()` medía un dibujo acostado para que no se saliera del disco. Sin disco no hay de qué salirse: el dibujo a lo ancho llena su caja igual que el de pie.

### D3. Lo que cede en pantallas angostas

Sin disco, un Tino de pie es más alto que ancho. Donde el alto estaba contado (Movimientos y Análisis a 320 px con la letra al 130 %, ADR 215 D6), su ancho baja de 64 a 44 px para que el botón siga sobre la barra. Las cajas con alto fijo de Límites y Fijos pierden el alto: lo da el dibujo.

## Alternativas rechazadas

- **Un interruptor por lugar** (`libre: true` en cada llamada): deja dos estilos vivos, lo contrario del pedido (una presentación uniforme).
- **Bajar todos los tamaños para conservar el alto de antes**: el pedido es justamente que se vea más grande.

## Consecuencias

- **Positivas:** un solo Tino en toda la app; el CSS pierde el disco, el encaje y las reglas de `.tino-sol--libre`.
- **Negativas:** la escena de "Todo al día" (la hamaca bajo la luna, `todo-al-dia__tino`) no es `.tino-sol` y conserva su luna: es parte del dibujo de esa escena, no un fondo.
- **Verificación:** unitarias (`nino-visual.test.js`, `gastos-pestanas.test.js`) y E2E de orientación, Gastos, reflujo a 320, teléfonos y contraste.
