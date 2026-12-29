# ADR 384: El nivel se escoge en "Tu perfil"

- **Fecha:** 2026-12-28
- **Estado:** Vigente. Cambia el [ADR 267](267-ajustes-con-el-diseno-nuevo.md) (el nivel en la tarjeta de Ajustes) y completa el [ADR 370](370-el-tema-en-tu-perfil.md).
- **Alcance:** el teléfono, en los tres niveles. El computador conserva "Cómo ves Finko" en Ajustes y el modo niño no cambia.

## Contexto

En el teléfono el nivel solo se cambiaba en Ajustes. El usuario pidió tenerlo en la ventana que abre la inicial de Inicio, para cambiarlo fácil, y escogió entre tres opciones.

## Decisión

- **D1. Tres teclas arriba de "Cómo se ve Finko":** Principiante, Intermedio y Avanzado, con las mismas teclas del tema. Cambia al tocarlo, sin cerrar la ventana, y la app de atrás se actualiza de una vez.
- **D2. Debajo, una línea** dice qué trae el nivel escogido. Siempre ocupa dos renglones: así las teclas no se mueven al cambiar.
- **D3. Un solo lugar en el teléfono.** Sale de Ajustes, como salió el tema de Más. Buscar "nivel" abre esta ventana, y el renglón de Ajustes en Más ya no lo nombra.
- **D4. Solo Avanzado dice que lo trae todo.** Antes los dos decían "Finko completo", y a Intermedio le faltan cifras que solo salen en Avanzado. Los límites salen del texto de Intermedio porque también están en Principiante.
- **D5. Si los tres nombres no caben en fila** (celular angosto o letra grande), la letra baja a 13 px y, si no alcanza, van uno debajo del otro.
- **D6. La ventana se desliza si no cabe,** y en un celular bajito va con menos aire. Antes su último renglón, Ajustes, quedaba cortado y no se alcanzaba con el dedo.

## Alternativas rechazadas

- **Tres renglones con su explicación:** un toque, pero ocupa casi toda la pantalla.
- **Un renglón que abre otra ventana:** más corta, pero dos toques.
- **Dejarlo también en Ajustes:** dos lugares para lo mismo.
