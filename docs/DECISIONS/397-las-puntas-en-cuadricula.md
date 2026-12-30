# ADR 397: Las puntas de las casillas en cuadrícula

- **Fecha:** 2026-12-29
- **Estado:** Aceptada por Carlos Mario, para toda la app. Falta en la app: cada pantalla la toma cuando le toque a su ventana. Cambia D12 del [385](385-la-primera-vez-para-todos.md).
- **Alcance:** todo conjunto de casillas en dos o más columnas y dos o más filas.

## Contexto

En "¿Para qué fue?", Carlos Mario vio que las puntas de Antojos y de Moto iban hacia adentro. Hasta ahora, en cuadrícula todas las casillas llevaban la misma curva, y el conjunto no se leía como una sola figura.

## Decisión

- **D1. Las esquinas del conjunto:** curva en la esquina de afuera y en la contraria; las otras dos, en punta.
- **D2. Los lados,** entre dos esquinas: sus dos puntas van en el borde de afuera y sus dos curvas miran al centro.
- **D3. La columna del medio:** curva en las cuatro, en todas las filas.
- **D4. Si un botón cierra el conjunto,** las casillas de los lados de la última fila llevan sus dos puntas en el borde de afuera (como en D2), y el botón lleva puntas arriba y curvas abajo.
- **D5. La medida:** curva de 28 y punta de 14. En un celular angosto, 7 y 3,5 % del ancho. Todas, a la misma distancia.
- **D6. Todo lo de adentro sigue al centro.** Una sola pieza, dos juntas y las listas no cambian.

Se ve en [la lámina del manual](../marca/laminas/LaForma.jpg).

El 2026-12-29 la confirmó viendo la pantalla de categorías con cuatro formas ([imagen](../aprobado/forma-de-casillas.jpg)): escogió la 2, "Curvas y puntas", que ya está así en el lienzo.

## Consecuencias

- "Otro lugar", en la primera vez, y cualquier cuadrícula nueva la siguen. Se revisa al abrir cada ventana. En el lienzo ya la siguen "Anotar un gasto" y "¿Dónde tienes tu dinero?", y desde el 2026-12-30 la lista que abre "Otro lugar" (programada; espera el visto de Astrid a su ventana).
- El código no cambia todavía.

## Alternativas rechazadas

- **La misma curva en todas** (la regla anterior): no forma una sola figura.
- **Las puntas de los lados hacia el centro:** fue lo que Carlos Mario pidió corregir.
- **Un solo bloque** (curva solo en las cuatro esquinas de afuera), **todo curvo** y **todo casi recto:** las vio en la misma pantalla y no las escogió. La app publicada hoy mezcla las cuatro.
- **Dejar por fuera "Otro lugar":** quedaban dos reglas.
