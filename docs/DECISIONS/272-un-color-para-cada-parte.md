# ADR 272 - Un color para cada parte de Finko

**Estado:** Aceptada y aplicada (2026-12-22, SW v1042).
**Fecha:** 2026-12-22
**Autores:** la persona dueña del proyecto notó que varias partes compartían color y aprobó la paleta en el lienzo de Claude Design. Claude Opus 5.6 (implementación).
**Relación:** los tonos de la portada y del sello los ajusta el [ADR 395](395-los-colores-no-se-confunden.md); **amplía** el [ADR 270](270-inicio-por-niveles-en-el-telefono.md) D7 (los colores de las piezas) y cambia en Inicio los tonos de pagos, fondo, cuentas, inversión y deudas. **Convive** con los colores por dominio del [031](031-identidad-de-color-por-seccion.md) mientras cada sección no se rediseñe.

---

## Contexto

Día a día, Fondo y Reservas usaban el mismo verde; Fijos y Calendario, el mismo lila. El color no ayudaba a saber en qué parte de Finko se estaba ni a cuál pertenecía un pago.

## Decisión

### D1. Catorce colores, ninguno repetido

| Parte | Color | Parte | Color |
|---|---|---|---|
| Día a día | durazno | Inversión | turquesa |
| Fijos | cielo | Mis cuentas | azul |
| Deudas | rosado | Movimientos | café |
| Límites | amarillo | Me deben | fucsia |
| Fondo | verde | Calendario | lila |
| Reservas | oliva | Análisis | gris azul |
| Metas | morado | Ajustes | arena |

Cada uno tiene un fondo suave (`--fk-parte-<id>`) y un fuerte para el ícono y la figura (`--fk-parte-<id>-fuerte`), en claro y en oscuro. El `id` es el hash del lugar.

### D2. El color dice a qué parte pertenece algo, en cualquier pantalla

El arriendo es cielo en Inicio porque es un fijo; la cuota de un crédito, rosada; lo que se aparta para una reserva, oliva; "Ver pagos más", lila, porque abre el Calendario. Basta poner `data-parte="<id>"` y usar `--parte` y `--parte-fuerte`.

### D3. Nunca va solo

Siempre con el nombre o el ícono. El rojo sigue siendo solo de lo vencido, el amarillo pálido de Tino y el verde claro de lo que va bien.

### D4. Las secciones por dentro cambian cuando les toque su rediseño

Hoy lo llevan Inicio, Más, el buscador y la marca de las pestañas de Gastos y Ahorro. Los íconos y gráficas de cada sección siguen con su color de dominio.

## Alternativas rechazadas

| Alternativa | Por qué no |
|---|---|
| Cambiar los `--fk-dom-*` de una vez | Tocaría el computador y gráficas de secciones que todavía no se han diseñado |
| Un color por grupo (Gastos, Ahorro, Más) | No distingue Fijos de Deudas, que es donde la gente duda |

## Cómo se verifica

`tests/unit/tokens-partes.test.js`: los catorce existen en los dos temas, no se repiten y el texto se lee sobre cada fondo (4,5:1), igual que el ícono sobre su fuerte (3:1). `tests/e2e/ubicarse.test.js` pasa axe en claro y en oscuro.
