# ADR 379 - La app rápida en cualquier celular, y un tope para que siga así

**Estado:** Aceptada (2026-12-28)
**Fecha:** 2026-12-28
**Autores:** Carlos Mario (pedido: que funcione bien en cualquier celular y que no se vuelva lenta con cada cambio, sin tocar funciones ni diseño), Claude Opus 5.6.
**Relación:** sigue el [373](373-la-app-responde-al-toque.md) y amplía el [294](294-los-archivos-se-juntan-al-publicar.md).

---

## Contexto

El 373 mejoró el toque. Al abrir, un celular como el Redmi Note 11 seguía cerca de un segundo sin responder. Y nada avisaba si un cambio nuevo volvía a frenarla: se notaba en el teléfono, semanas después.

## Decisión

### D1. Lo que no se ve no se prepara

- **Ventanas sin abrir:** van en `display: none` hasta que `despertarOverlay()` las despierta. Con `content-visibility: hidden` el navegador todavía armaba los formularios para revisar sus campos.
- **Lo que se mide antes de abrir despierta primero su ventana:** registrar un gasto, crear un límite y abonar. Apagada, todo mide cero. Se buscaron con toda la suite E2E y un detector de medidas: son esas tres.
- **Dibujos:** al publicar, `scripts/html-ligero.js` pasa los `<symbol>` a un `<svg>` apagado. Los degradados no se mueven: apagados dejan de pintar. También quita comentarios y sangría.

### D2. Una cuenta de dinero se hace una vez por pintada

Unas diez piezas de Inicio preguntan qué pagos faltan, y cada una recorría todo. `unaPorVuelta()` (`infra/misma-vuelta.js`) guarda la respuesta **solo mientras dura esa pintada** y la borra con cada `state:change`. Cada quien recibe su copia. No se usa `memo.js` porque guarda entre pintadas, y estas cuentas dependen del día de hoy.

### D3. Los idiomas del navegador, cuando hagan falta

Nombres de monedas y fechas largas cargaban el catálogo de idiomas al abrir. Las monedas esperan a que alguien las pida; las fechas largas en español las escribe `formateadorFecha()`, iguales letra por letra. Lo demás lo sigue haciendo `Intl`.

### D4. La barra de abajo solo mueve, no repinta

El color del nombre cambia de una vez en lugar de fundirse en 0,12 segundos: cada cuadro de ese fundido rehacía los íconos. Es lo único que se puede notar.

### D5. Un tope automático

`tests/unit/rendimiento.test.js` arma lo que se publica y falla si pasa de su tope: peso del código, los estilos y la página, piezas que se preparan al abrir y reglas que se prueban a todos los elementos. **Primero se quita lo que sobra;** un tope solo se sube midiendo con `pnpm perf:fluidez`, y se dice en el PR.

### D6. Cambiar de tema calcula la página una vez (PERF.23)

El 2026-12-28 el usuario probó en su Redmi: solo notaba lento pasar de claro a oscuro. Se calculaba todo tres veces.

- **`::selection` empieza en `body`:** si alcanza a `<html>`, el navegador recalcula la página al empezar y al terminar el fundido. Los demás elementos lo heredan; en Safari y Firefox, que no lo heredan, va suelto dentro de `@supports`. `body ::selection` no sirve: hace más pesado abrir el +.
- **Los degradados que no leen un color del tema van al lado de `<body>`:** `apartarDegradados()` los mueve después de arrancar. Eran más de la mitad de las piezas.

## Alternativas rechazadas

- **Quitar el fundido del cambio de tema:** es lo aprobado, y ya no es lo que frena.

- **Pasar las ventanas a `hidden` después de arrancar:** la revisión de los formularios se corría para el primer +, unos 90 ms más lento.
- **Un tope en milisegundos:** el mismo código da distinto en cada computador; fallaría sin razón.
- **Acortar los nombres del código al publicar:** pesa 23 % menos, pero abrir mejoró cerca de 5 %, casi lo que varía una medición, y los errores dejarían de leerse.
- **Quitar degradados, sombras o animaciones:** cambia lo aprobado.

## Consecuencias

- Los tiempos están en [`BASELINE.md`](../../scripts/perf/BASELINE.md), PERF.22. Son de una simulación, no del Redmi.
- Una cuenta que cambie datos sin emitir `state:change` a mitad de una pintada leería lo viejo hasta que termine. Hoy ninguna lo hace.
- **Volver atrás:** cada parte se quita sola. En `publicar.js`, `apartarDibujos` y `sinRelleno`; en los demás, su línea.
