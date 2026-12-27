# ADR 317 - Día a día en dos cuadros: Historial y En qué se va

**Estado:** Aceptada y aplicada (2026-12-26, SW v1092).
**Fecha:** 2026-12-26
**Autores:** el usuario (pidió que ninguna ventana abrume y aprobó el dibujo), Claude Design (lo dibujó) y Claude Opus 5.6 (propuso los dos cuadros y los programó).
**Relación:** solo en el teléfono, **cambia** qué abre la ventana en el [276](276-dia-a-dia-por-piezas.md) y el [310](310-dia-a-dia-con-el-estilo-nuevo.md) (D1 y D3), y del [309](309-inicio-por-grupos.md), D1, que los cuadros sean solo de Inicio. **Conserva** las piezas, las semanas y el recibo por dentro; que los avisos y consejos van en Inicio ([284](284-los-avisos-viven-en-inicio.md), 310 D5), y que el + solo registra ([298](298-el-mas-solo-registra.md)). El computador no cambia.

---

## Contexto

Al abrir Día a día salía todo seguido: en qué se va, esta semana, las anteriores y, en Avanzado, el promedio. Lo primero era un análisis, que es lo que más carga a quien solo quiere ver lo que anotó. El usuario pidió repartirlo como Inicio, "de la forma que pueda entenderlo mejor" la persona.

## Decisión

### D1. Dos cuadros y uno abierto

- **Historial:** esta semana, las anteriores y "Ver todo en Movimientos".
- **En qué se va:** las piezas por categoría; en Avanzado, el promedio y el estimado; y al final, "Ver más en Análisis".
- Cada uno dice cuántos hay: "12 gastos" y "9 categorías". Por eso la portada dice solo "Sin contar fijos ni deudas".
- Sin gastos en el mes no salen. Con los montos ocultos siguen diciendo cuántos hay.

### D2. La pieza de Inicio, con el color de la sección

- Los dos llevan el degradado de Día a día; el cerrado se apaga y su letra se lee igual. Rojo, ámbar y verde siguen siendo de los grupos de Inicio.
- Un cuadro cerrado no lleva alertas ni consejos.
- En una pantalla angosta o con la letra grande, cuántos hay baja del nombre, y los dos quedan del mismo alto.

### D3. Cuál abre

| Camino | Abre |
|---|---|
| Entrar a Día a día, por donde sea | Historial |
| "Ver gastos", en un consejo de Inicio | En qué se va |
| Anotar un gasto con el + | Historial |
| Cambiar de mes, corregir, borrar o cerrar una hoja | El que estaba |

### D4. Una línea dice para qué sirve

"Lo que gastaste, día por día." y "Dónde se te va más dinero.". En Principiante sale siempre; en los demás, la primera vez que se ve cada cuadro (`S.config.cuadrosVistos`).

## Alternativas rechazadas

- **Un tercer cuadro de consejos:** repetiría Inicio.
- **Llamar "Análisis" al segundo:** se confunde con la ventana Análisis.
- **El enlace "Análisis", como venía en el dibujo:** quien llega por primera vez no sabe qué abre. "Ver más en Análisis" sí lo dice.
- **Recordar el último cuadro abierto:** la ventana abriría distinto cada vez.
- **Otra forma para los cuadros (2026-12-27):** el usuario pidió ideas, vio siete para Fijos y Día a día, y prefirió la de hoy. Después escogió un acabado nuevo (metal, luz dorada en el abierto y lo importante en grande) y pidió unirlos con la parte superior. Escogió "Sobre el borde": se sienten botones y no parte de la portada. La barra de Gastos y Ahorro pasa a piezas de metal. Falta que quede dibujado en el lienzo. Cuáles fueron: [decisión 5](../relevo/fijos-correcciones.md).

## Lo que falta

- El dibujo también abre una semana desde "Ver estos 4 gastos", en Tu semana. Ese botón no existe en la app: va con Tu semana.
- En el lienzo, para el siguiente pedido: el enlace pasa a "Ver más en Análisis"; detrás de "Pasar a Fijos" se ve todavía el Día a día anterior; y "Contexto", punto 13, nombra Fijos en lo que ya está y en lo que falta.
- Propuesto para después, sin aprobar: Fijos, con "Por pagar" y "Pagados"; Deudas, con "Por pagar" y "Ya pagadas". Límites, sin cuadros: ya responde una sola pregunta.
