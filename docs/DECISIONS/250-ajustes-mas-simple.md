# ADR 250 - Ajustes más simple: 13 bloques en vez de 19

**Estado:** Aceptada y aplicada (2026-12-20, SW v1008).
**Fecha:** 2026-12-20
**Autores:** pedido de la persona dueña del proyecto ("aparece demasiada información y hay cosas que pueden unificarse"); Claude Opus 5.5 (análisis e implementación).
**Relación:** **Modifica** [ADR 112](112-ajustes-como-indice-en-el-telefono.md) D6 (el escritorio ya no conserva el orden de siempre: usa los grupos del teléfono) y [ADR 136](136-ajustes-del-adulto-en-el-telefono.md) D1 (el tema deja de ser un interruptor en la fila: va dentro de "Apariencia"). Conserva todo lo demás de los dos (filas que se despliegan en su sitio, teja, estado y aviso). No toca el ADN.

---

## Contexto

A 390 px Ajustes tenía 19 filas en cuatro grupos (1.477 px cerrado) y, con todo abierto, 7.455 px. Varias filas eran una sola cosa partida en dos o tres (tema, letra y centavos; actualizar, instalar y atajos), y "Acerca de" repetía el salario mínimo de "Valores al día" y afirmaba "Tus datos: solo en este dispositivo" y "Cuenta: no necesitas una", que dejaron de ser ciertos con la copia en la nube (ADR 096). El interruptor del tema decía "Tema oscuro activo" estando apagado.

## Decisión

### D1. Cuatro grupos, 13 bloques, iguales en los dos anchos

| Grupo | Bloques |
|---|---|
| Tú y tu familia | Tu perfil (nombre, ingresos y nivel) · Familia · Candado de acceso |
| Tus datos | Copia en la nube · Respaldo y exportación · Tus categorías · Impuestos |
| La app en este teléfono ("La app" en el computador) | Apariencia (tema, letra y centavos) · Recordatorios · Actualizar e instalar (actualizar, instalar y atajos) |
| Información | Comparte Finko · Centro Legal · Acerca de Finko (versión y valores al día) |

En el teléfono son filas (ADR 112); desde 1024 px, tarjetas abiertas.

### D2. Unir sin reescribir: `_unir()`

`config/view.js` une bloques que ya existen: el primero pone la tarjeta y el título; los demás entran como partes (`.config-section--parte`), con su título como subtítulo `<h3>` y sus ids intactos. `config/index.js` los cablea igual y la hoja del avatar sigue llegando a `config-perfil-title`.

### D3. La línea de cada fila unida dice lo que importa

"Tu perfil" dice el nombre y el nivel; "Apariencia", el tema y la letra (se actualiza sin repintar al cambiar cualquiera de los dos).

### D4. Lo que sobraba o mentía, fuera

- "Acerca de" queda en la versión y una frase cierta: "Tus datos viven en este teléfono; si activas la copia en la nube, también en tu cuenta". El salario mínimo vive solo en "Valores al día".
- El interruptor del tema dice "Tema claro": encendido es claro, que es lo que hace.

## Alternativas rechazadas

- **Unir nube y respaldo en un bloque "Copia de seguridad":** el bloque quedaba de más de 1.600 px abierto, con dos flujos (cuenta y archivo) que se leen mejor separados.
- **Una pantalla nueva por grupo (navegación en dos niveles):** más toques para todo y otra convención de navegación; las filas que se despliegan ya resuelven la altura.
- **Dejar el escritorio como estaba:** dos órdenes distintos para la misma sección confunden a quien usa Finko en los dos.

## Consecuencias

- 19 a 13 filas; cerrado, el índice baja de 1.477 a 1.064 px a 390 px.
- El dólar de hoy ya no sale en la línea de una fila: se ve dentro de "Acerca de Finko".
