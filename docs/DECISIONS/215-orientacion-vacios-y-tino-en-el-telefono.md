# ADR 215 - Orientación, vacíos y Tino en el teléfono

**Estado:** Aceptada el 2026-12-04. Aplicada entera el 2026-12-04 (ORI.1a a ORI.1g). De los once SVG de Tino que entrega Esteban llegaron seis el 2026-12-05 (ORI.2a); quedan cinco (ORI.2b, [`board/transversal.md`](../board/transversal.md)) y la prueba en el Redmi con la letra al 115 %.
**Fecha:** 2026-12-04
**Autores:** el lienzo "Finko · Orientación, vacíos y Tino (móvil)" de Claude Design, aplicado entero por pedido de Esteban.
**Relación:** Cambia, solo bajo 1024px, el [ADR 016](016-banner-proposito-de-seccion.md) (el banner de propósito como vacío) y el [ADR 107](107-el-peso-de-cada-cosa.md) D5. Cambia la hamaca del [ADR 155](155-inicio-tino-descansa-en-la-hamaca.md) y del [ADR 153](153-inicio-control-del-pago-y-desplegable-de-cuentas.md) D7, las poses del [ADR 129](129-tino-ronda-2-en-el-adulto.md) D3 y del [ADR 188](188-gastos-especificacion-integral.md), y el tono del [ADR 094](094-tino-el-guatin.md) D2 y del [ADR 127](127-identidad-bosque-y-sol.md) D6 para la pose atenta. Mantiene la cabecera "Ahorro" del [ADR 213](213-ahorro-sin-todo-como-gastos.md) y el puente de Día a día del ADR 188. Escritorio no cambia.

---

## Contexto

El lienzo midió las 14 pantallas vacías del teléfono (SW v893, 320 a 440 px, letra al 100, 115 y 130 %) y encontró seis problemas:

1. Conviven dos generaciones de vacíos. Gastos, Calendario, Movimientos y Análisis ya hablan corto; Ahorro, Mis cuentas y Me deben abren con el banner del ADR 016: una pregunta de 3 a 5 líneas y unas 45 palabras.
2. Con el banner la acción baja. Con la letra al 115 % (el Redmi Note 11 de Esteban), "Empezar mi fondo" y "Registrar un préstamo" quedan bajo la barra. A 320 px y 130 %, Mis cuentas pide desplazar 1.608 px.
3. Me deben dice lo mismo dos veces, con dos dibujos.
4. Inicio celebra sin motivo: con una cuenta y nada más, Tino en la hamaca dice "¡Fuera preocupaciones!".
5. Las conexiones van en un solo sentido: Me deben lleva a Deudas, Deudas no lleva a Me deben. El Fondo manda a "Por pagar", una pestaña que en la barra se llama Fijos.
6. Tino repite poses: la lupa en cuatro lugares, el paraguas en Fondo y Límites, el calendario en Fijos y Calendario; Análisis vacío lo muestra dormido.

Y algo que el banner hacía bien: explicar. Al llegar el primer dato el banner se iba y con él la explicación; quien vuelve a la sección con datos no tenía dónde leerla.

## Decisión

### D1. Un vacío es Tino, una frase de propósito y una acción

En el teléfono el banner del ADR 016 deja de ser el vacío. El vacío es Tino con la pose del lugar, al lado del título y no encima; un título de propósito de siete palabras o menos ("Separa hoy lo que pagarás después"), una línea con un ejemplo de aquí (el SOAT, Nequi, el arriendo) y el botón, verbo y objeto, que hace lo mismo que el + de la barra en esa sección. Nunca "No hay datos" ni una pregunta gancho como título.

El texto aprobado del ADR 016 no se borra: pasa entero a la hoja de D2. `renderBannerProposito` deja de pintarlo bajo 1024px sección por sección, a medida que cada vacío corto llega (ORI.1b y 1c). Escritorio lo sigue mostrando como hoy.

### D2. La orientación no se va con los datos: el (?) y la hoja "¿Para qué sirve?"

Cada encabezado del teléfono lleva un (?) antes del ojo, en el color de acción y de 44 px, con datos o sin ellos. Abre la hoja "¿Para qué sirve?" del lugar a la vista (`ui/orientacion.js`, `#modal-para-que`). En los bloques Gastos y Ahorro explica la pestaña activa. Tino se va con el primer dato (ADR 127 D6); el (?) se queda.

La hoja se arma con piezas que ya existen (la hoja de Finko, el copy del ADR 016, las filas que llevan a otro lugar):

- Cabecera con Tino que explica (48 px) y "¿Para qué sirve Reservas?". El lugar se nombra como en la barra; el Fondo va entero ("el Fondo de emergencia").
- El texto del lugar. Los diez lugares que tenían banner usan su texto del ADR 016 tal cual; Fijos, Deudas y Movimientos, que no tenían, estrenan uno.
- "Bueno saber": lo que confunde y no cabe en el vacío ("Aportar no descuenta saldo" en el Fondo).
- "Lo verás también en": dónde reaparece lo que se anota aquí.
- Un grupo de filas: en Ahorro, los cuatro lugares con lo que los distingue y el propio marcado "estás aquí"; en Gastos, "No va aquí" con el lugar correcto de cada confusión; en lo que se llena solo (Movimientos, Calendario, Análisis), "Se llena con lo que anotas en".
- Al pie, qué hace el + de abajo en ese lugar.

Las filas y los chips cierran la hoja y navegan.

### D3. Puentes en los dos sentidos

Cuando lo que se busca vive en otro lugar, una fila punteada lo dice en una línea y lleva directo. Es la fila que ya existía en Día a día y en Me deben, no un componente nuevo (`htmlPuente`):

- Habla con la duda ("¿Alguien te debe a ti?") y nombra la ruta tal como se ve en la barra ("Eso va en Más › Me deben").
- La teja lleva el color y el ícono del destino.
- Toda la fila es el toque, 52 px como mínimo.
- Si dice "Va en", solo navega. Si dice "Anota" o "Agrega", llega con el formulario abierto y con lo ya escrito (el monto, el nombre).
- Uno por vacío, dos solo en Ahorro. Con datos, solo dentro de un formulario o en la hoja de D2.

Las seis confusiones reales y su puente: Día a día o Fijos; Fijos o Deudas (nuevo, en el vacío de Fijos y al final de "Qué es" en el formulario del fijo); Deudas o Me deben (nuevo en Deudas); Mis cuentas o Movimientos (nuevo en Movimientos sin cuentas); Fondo, Reservas o Metas; y las pantallas que se llenan solas. "Por pagar" desaparece de los textos: el lugar se llama Fijos.

### D4. Primera visita y vacío son estados distintos

`S.config.seccionesVistas` guarda los lugares que ya abriste, con lectura defensiva como el ADR 016 D3 (sin campo, o con basura, es una lista vacía) y sin subir el esquema. Un lugar se anota cuando su vacío se pinta a la vista; sigue siendo "primera visita" mientras no te vayas de él, para que un repintado no cambie la pantalla bajo tus ojos.

- **Primera visita:** Tino de 84 a 104 px, el título, la línea con el ejemplo, la acción y "Ver para qué sirve", que abre la hoja de D2.
- **Vacío (ya la conoces):** Tino de 48 a 56 px, el mismo título, sin la línea, la acción más arriba y un puente si hay una confusión real.

### D5. Siete estados, cada uno con su tono

Primera visita, vacío, con información, calma, sin resultados, error y éxito. La calma se separa del vacío porque hoy se confunden (problema 4):

- **Calma:** solo con pagos anotados y ninguno pendiente. La hamaca sale con un fijo o una deuda activa y todo al día; "tranquilo", con "Nada que atender hoy". Sin nada anotado no es calma, es primera visita: Inicio muestra "Tus primeros pasos" hasta completarlos.
- **Sin resultados:** qué no se encontró y una salida. La lupa es de buscar.
- **Error:** qué pasó y cómo seguir, junto al campo, con la cifra. Sin Tino. En el error de saldo del gasto el primario es "Elegir otra cuenta".
- **Éxito:** la consecuencia en cifras (ADR 062). Tino celebra solo en los ocho hitos del ADR 127 D9.

### D6. La acción se ve sin desplazar

En 393 y 360 px con la letra al 115 %, la acción principal de cada vacío queda sobre la barra. Orden fijo: encabezado, pestañas, título de propósito, acción, puente. Desde el 115 % Tino baja de 104 a 64 px y al 130 % a 48 o sale: se achica Tino antes que la letra. Las listas largas van en rejilla (los tipos de cuenta en 2 x 2). A 320 px y 130 % las pestañas son un riel que se desliza con la activa a la vista.

### D7. Una pose por lugar

Se reasignan las quince poses que existen: la lupa solo para buscar, el paraguas solo en el Fondo, el calendario solo en Calendario, "tranquilo" solo en "Nada que atender hoy". Análisis deja a Tino dormido por "pensando". Se piden cinco poses nuevas (anota, frascos, factura, catalejo, cuenta) y se completan las fichas de las seis ya pedidas. "Preocupado mirando una fecha" pasa a "atento": sin susto ni tristeza.

Mientras Esteban no entregue los SVG, cada pose nueva se nombra en el código con su interina (`POSE_TINO_INTERINA`): anota y frascos con explica, factura con con-calendario, catalejo con anima, cuenta con explica (saluda queda para las bienvenidas), gráfica con pensando; separa y ataja, ya pedidas, con explica.

## Aplicación por rebanadas

| Rebanada | Qué |
|---|---|
| ORI.1a | El (?) y la hoja (D2), el puente y la primera visita como piezas (D3, D4). |
| ORI.1b | Los vacíos de Ahorro sin banner (D1, D4, D6). |
| ORI.1c | Mis cuentas y Me deben sin banner. |
| ORI.1d | Los puentes nuevos de Gastos (D3). |
| ORI.1e | Movimientos, Calendario, Análisis y el menú Más sin datos. |
| ORI.1f | Inicio: la guía, la hamaca y "Atención hoy" (D5). |
| ORI.1g | Error, poses y tamaños de Tino, el riel a 320 px (D5, D6, D7). |

## Consecuencias

- El texto del ADR 016 queda a un toque en el teléfono, también con datos. Antes solo se leía con la sección vacía.
- Un dato nuevo en `S.config` sin migración: un respaldo viejo se lee como "nada visto" y la primera visita se repite una vez.
- El encabezado de Movimientos, Calendario, Me deben, Mis cuentas y Análisis pasa a una rejilla de columnas explícitas (título, (?), ojo, +) bajo 1024px; la línea de cada sección sigue ocupando todo el ancho bajo el título. Con la letra grande en un teléfono angosto la teja de la sección cede su sitio al (?) (D6: cede el dibujo, no la letra).
- Los textos de los vacíos dejan de vivir en `PROPOSITOS_SECCION` para el teléfono; las pruebas comparan la hoja contra ese texto para que no se separen.
- "Por pagar" sale de lo que ve el teléfono (ORI.1d), no de escritorio, donde sigue siendo el nombre de la barra. Un texto que solo ve el teléfono nombra la ruta ("Gastos › Fijos", "Gastos › Deudas"); uno que comparten los dos anchos dice "tus fijos" o "tus deudas"; uno que solo ve escritorio no cambia.
- El puente de Deudas vacía es más alto que la calma que reemplaza: en pantallas bajas Tino cede 18 px más (sigue entre 64 y 104 de ancho) para que el puente quede sobre la barra desde 360 x 640.
- Una pieza fija dentro de un formulario de preguntas en papel (la dirección del dinero, "¿Es al revés?") se muda a `.papel-teclado`, que esconde lo que no es la pregunta a la vista; `captura.css` las exceptúa y `identidad.css` decide cuándo se ven.
- Lo que se llena solo dice de dónde se llena (ORI.1e). La hoja Más sin datos lleva, en cada destino, la línea de para qué sirve, y en cada grupo su regla ("se llena solo", "aquí anotas"); con datos vuelve la línea de estado. El Calendario sin nada con fecha pliega la rejilla a la semana de hoy, sin flechas: el mes completo vuelve con el primer pago o ingreso. Movimientos vacío dice qué lo llena y, sin cuentas, lleva el puente a Mis cuentas.
- Con la letra al 130 % en 320 px, Movimientos y Análisis vacíos dejan a Tino en 64 px por consulta de contenedor en em: la acción queda sobre la barra.
- "Tus primeros pasos" (ORI.1f) no guarda pasos: los lee de los datos (una cuenta activa, un gasto, un fijo o una deuda activa). Solo guarda dos marcas en `config.seccionesVistas`: que la guía se vio abierta en Inicio y que su cierre ya salió. El cierre sale una vez y solo a quien vio la guía abierta; quien ya tenía todo anotado no lo ve. Mientras la guía está abierta, o su cierre a la vista, no cuelga la hamaca: con un fijo y sin gastos, Inicio dice "2 de 3" y "Nada pendiente hoy", no "¡Fuera preocupaciones!".
- El error de saldo del gasto en el teléfono (ORI.1g) cambia el primario: mientras la cuenta no alcance y nada complete lo que falta, "Elegir otra cuenta" va primero y abre la hoja de "Sale de"; "Guardar gasto" queda al lado, apagado. Si los dos no caben en una línea, se apilan.
- Las pestañas de Gastos y Ahorro dejan el 2 x 2 de TEL.1b ([ADR 199](199-inicio-gastos-y-movimientos-en-todos-los-telefonos.md) D5): siempre una fila; si no cabe, el riel se desplaza, `shell.js` deja la activa a la vista y el borde derecho se desvanece mientras quede algo (`data-sigue`).
- Deudas y Fijos vacíos con la letra grande (ORI.1g): donde el vacío de Deudas mide menos de 16.5em, Tino va al lado del título; bajo 14.5em quedan el título y las dos tarjetas, y en la tarjeta de Fijos bajo 15em, el título y los chips. La frase y los ejemplos viven en la hoja del (?). Así la acción queda sobre la barra a 320 px con la letra al 115 y 130 % y a 360 px al 130 %.
- `paraguas` sale de `POSE_TINO_INTERINA`: el paraguas es `reserva` y queda en el Fondo; Límites usa `ataja`.

## Alternativas

- **Dejar el banner y acortarlo.** No: el problema es que el texto largo compite con la acción. Acortarlo pierde lo que el ADR 016 aprobó.
- **Un recorrido guiado la primera vez.** No: tapa la pantalla que intenta explicar y no vuelve cuando hace falta. La hoja está siempre a un toque.
- **El (?) también en escritorio.** No: el escritorio tiene espacio para el banner y no está en el alcance del lienzo.
- **Guardar las visitas en `localStorage` aparte.** No: no viajaría en el respaldo ni en la nube; `S.config` ya tiene la lectura defensiva.
- **Esperar los SVG nuevos para aplicar.** No: las interinas dejan la estructura lista y cambiar la pose es una línea.
