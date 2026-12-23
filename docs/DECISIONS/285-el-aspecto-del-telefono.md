# ADR 285 - En el teléfono, cada sección abre con una portada de su color

**Estado:** Aceptada y aplicada (2026-12-23, SW v1055).
**Fecha:** 2026-12-23
**Autores:** pedido directo (los colores planos hacen ver la app anticuada; más moderna, sin perder rapidez), con el lienzo de Claude Design. Claude Opus 5.6 (implementación).
**Relación:** en el teléfono **cambia** el aspecto, no el contenido, de Inicio ([270](270-inicio-por-niveles-en-el-telefono.md)), Primer uso ([271](271-primer-uso-nombre-y-donde-esta-tu-dinero.md)), Más y Buscar ([273](273-ubicarse-mas-y-buscar.md)), Registrar ([275](275-una-sola-pantalla-para-anotar.md)), Día a día ([276](276-dia-a-dia-por-piezas.md)), Fijos ([277](277-fijos-se-pagan-contandolo.md)) y Deudas ([283](283-deudas-dice-por-cual-empezar.md)), cuya vista de Principiante además se acorta. **Aplica** el degradado de identidad del [033](033-direccion-visual-premium.md) (D2: dos paradas, solo en la parte de arriba, contraste medido en la parada más fuerte) y su lista prohibida (D6). **Conserva** los colores por parte ([272](272-un-color-para-cada-parte.md)), el rojo solo para lo vencido ([284](284-los-avisos-viven-en-inicio.md)), el perfil niño y el computador como estaban.

---

## Contexto

Cada dato vivía en una caja de color plano con borde. Con muchas cajas iguales nada resaltaba, y la app se veía de otra época.

## Decisión

### D1. Portada y hoja

La sección abre con una portada: un degradado del color de su parte, con el nombre, los controles y la cifra en grande, en blanco. Encima sube una hoja clara de esquinas curvas con el resto. La llevan Inicio, Día a día, Fijos, Deudas, Límites, Más, Buscar, Registrar y Primer uso. Las demás secciones siguen igual hasta que estén dibujadas.

### D2. Lo que informa conserva la forma de pieza; lo que se toca es redondo

Los botones pasan a ser redondos y uno solo por pantalla va lleno. Las listas pierden el borde de cada fila: las separa una línea.

### D3. Una capa que se puede quitar

Todo vive en `styles/aspecto.css`, en su propia capa de la cascada. Sin su línea en `main.css`, el teléfono vuelve a lo anterior. Los colores son variables (`--fk-portada-*`) en `tokens.css` y `themes.css`.

### D4. Solo degradados y sombras

Sin vidrio borroso, sin imágenes y sin animación continua. El único movimiento es la respuesta al toque, y no corre con movimiento reducido. La portada es un pseudo-elemento del último bloque de arriba (`.portada`), sin más elementos en la página.

### D5. Principiante ve Deudas en corto

Qué pagar este mes, una frase con lo que le conviene y "Ver mi plan". El plan completo, con las dos formas y los números, está en esa hoja. Intermedio y Avanzado lo ven en la pantalla.

### D6. La barra del sistema toma el color de la portada

`sincronizarColorBarra()` lee la portada de la sección o de la pantalla abierta. En un iPhone, donde la hora siempre va en blanco sobre la app, ahora se lee también en claro.

## Medición

`scripts/perf/fluidez.js`, CPU 4x, 3.000 gastos, 5 rondas, una versión tras otra en la misma máquina:

| | Antes | Después |
|---|---|---|
| Suma de las nueve interacciones | 2.697 ms | 2.694 ms |
| Dibujo por cuadro al deslizar | 2,2 a 2,5 ms | 1,1 a 1,3 ms |

El dibujo es más liviano porque hay menos cajas con sombra. La primera versión de la hoja de estilos era un 35 % más lenta en estilo: los selectores que terminan en `:is(…)` o `~ *` se comparan con cada elemento de la página. Se escribieron uno por uno.

El contraste sobre los dos extremos de cada degradado, con las hojas del logo encima y en los dos temas, lo mide `tests/unit/portadas.test.js`: axe no ve un pseudo-elemento.

## Alternativas descartadas

- **Vidrio borroso** (`backdrop-filter`). Obliga a redibujar al deslizar y baja el contraste.
- **Repartir los cambios en las hojas de cada sección.** Devolverlos pediría tocar ocho archivos.
- **La portada como elemento propio.** Son nodos que solo decoran en cada sección.

## Diferencias con el lienzo

- No dice "te avisamos un día antes": Finko no puede prometer un aviso a una hora.
- Límites también lleva portada, para que las cuatro pestañas de Gastos se vean iguales.
- Más conserva el botón de tema junto al ojo.
- Las pestañas de Gastos siguen con su color al deslizar.
- Los botones "Agregar" y la hoja del + no cambian: su diseño no está dibujado.
