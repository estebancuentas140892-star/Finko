# ADR 273 - Ubicarse: Más en tres grupos y buscar en todo Finko

**Estado:** Aceptada y aplicada (2026-12-22, SW v1042).
**Fecha:** 2026-12-22
**Autores:** pedido de la persona dueña del proyecto (que quien entra por primera vez encuentre fácil cada parte, y revisar si la barra y Más funcionan); entregó el lienzo de Claude Design. Claude Opus 5.6 (implementación).
**Relación:** **sustituye** el [ADR 069](069-bloque-gastos-en-la-barra-movil.md) D6 (la hoja Más y su techo de 444 px), el [108](108-mas-dice-como-esta-cada-destino.md) (las líneas de la hoja), el [098](098-finko-movil-2-primera-entrega.md) D5 y el [188](188-gastos-especificacion-integral.md) D4 en lo que hace la lupa, y el [106](106-un-encabezado-tres-niveles.md) D4 (el "+" del encabezado). **Cambia** en el teléfono la línea bajo el título de los ADR 134 a 136 y el ojo del Calendario del [211](211-calendario-y-analisis-en-el-telefono.md). **Conserva** la barra de abajo, el [200](200-movimientos-buscar-y-filtrar.md) (buscar y filtrar dentro de Movimientos) y el (?) del [215](215-orientacion-vacios-y-tino-en-el-telefono.md). Usa los colores del [272](272-un-color-para-cada-parte.md).

---

## Contexto

1. "Más" era una lista en una hoja: seis nombres parecidos que había que saberse.
2. La lupa solo estaba en Inicio y Gastos, y solo buscaba movimientos.
3. El encabezado cambiaba de una sección a otra: a veces con línea, a veces con "+", y el ojo en sitios distintos.
4. Guardar una copia estaba a tres toques, dentro de Ajustes.

## Decisión

### D1. La barra no cambia

Inicio, Gastos, Registrar, Ahorro y Más. De las tres opciones del lienzo se aplica la A, la recomendada: las tres piden casi los mismos toques (17, 16 y 17 en diez búsquedas) y esta deja reconocer un nombre en vez de pensar qué escribir.

### D2. Más es una pantalla con tres grupos

**Tu dinero** (Mis cuentas con el total y dónde está, Movimientos, Me deben), **Tus fechas y tu resumen** (Calendario, Análisis) y **Tú y Finko** (Guardar una copia, Ajustes). Cada parte tiene su color y su figura.

Es una sección (`#mas`) y no una hoja: la barra sigue a la vista y Atrás vuelve a ella. En el computador no existe: `#mas` lleva a Inicio.

La línea de cada parte depende del nivel: Principiante lee para qué sirve; Intermedio, qué hay hoy; Avanzado, la cifra. Lo vencido va siempre en su aviso rojo.

El ojo de Más es propio y empieza como el de Mis cuentas. Mientras no se toque, ninguna línea destapa lo que otra sección tapó. Buscar tapa si el ojo está cerrado donde se busca o en la sección del dato. El botón del tema se queda en su encabezado, porque es su único lugar en el teléfono.

### D3. Un solo encabezado

Nombre, (?), lupa y ojo, en ese orden y en el mismo lugar, en todas las secciones. En Inicio, la letra de la persona va en vez del (?). La línea que explicaba la sección vive en el (?). El "+" sale: registrar es el botón central de la barra, que abre el alta de la sección a la vista. El botón sigue en el DOM porque la barra lo usa ([148](148-el-boton-central-registra-segun-la-seccion.md)).

### D4. Buscar en Finko

La lupa abre siempre lo mismo. Sin escribir, fichas para ir a cualquier parte. Al escribir, partes de Finko, pagos, personas que deben y movimientos.

Entiende las palabras de la gente, con o sin tildes: "tope" es Límites, "le debo" es Deudas, "SOAT" es Reservas, el nombre de una cuenta es Mis cuentas. También "mercado de diciembre" y "más de 100 mil". Son reglas en el teléfono (`infra/partes.js`, `infra/buscar.js`), sin internet. Si no encuentra nada, ofrece las tres partes más cercanas.

Es un diálogo y no una sección: en iPhone el teclado solo abre si el foco llega dentro del mismo toque. Los pagos no estaban en el lienzo; se suman porque "¿ya pagué el arriendo?" es una de sus diez preguntas y un pago pendiente no es un movimiento.

### D5. Guardar una copia, a dos toques

Más dice si hay una y de cuándo. La hoja crea el mismo archivo de Ajustes, que también la sigue ofreciendo. En iPhone sale por "Compartir" (correo, Archivos, nube); en Android se descarga, porque Chrome no comparte ese tipo de archivo.

Los pasos para ponerle contraseña ahí mismo y para enviarla llegaron al lienzo después: los aplica el [ADR 274](274-guardar-una-copia-y-recuperarla.md).

El lienzo dice "a tu celular le falta espacio". Finko no puede saber la causa, así que dice "puede que".

### D6. Ejemplos que cambian

La caja de buscar y el nombre de "Otro lugar" muestran un ejemplo distinto cada vez, en orden (`infra/ejemplos.js`, `config.ejemplos`, opcional y sin migración). Si nombra una cuenta, usa una que la persona tiene. Las demás cajas lo reciben cuando se rediseñe su sección.

## Alternativas rechazadas

| Alternativa | Por qué no |
|---|---|
| Quitar Más y dejar esos accesos al final de Inicio (B del lienzo) | Gana un toque en Análisis, pero hay que bajar para encontrarlo |
| Poner Buscar en la barra en vez de Más (C del lienzo) | Pide escribir a quien apenas empieza |
| Que la letra de Inicio abra Ajustes directo | Su hoja es el único lugar para pasarle el teléfono a un niño; Ajustes sigue dentro de ella |
| Que la pieza tocada crezca hasta volverse el encabezado | Retrasa la llegada a la sección; queda para cuando cada una tenga su encabezado de color |
| Buscar con IA | Pide internet y envía datos; las reglas alcanzan |

## Cómo se verifica

`tests/unit/buscar.test.js` (las palabras del lienzo), `tests/unit/menu-mas.test.js` (niveles, montos ocultos, muchos datos) y `tests/e2e/ubicarse.test.js` (320 a 430 px, letra al 130 %, claro y oscuro, axe).
