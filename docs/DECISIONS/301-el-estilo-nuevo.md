# ADR 301 - El estilo nuevo en el teléfono: una letra, tarjetas blancas e Inicio con el dinero arriba

**Estado:** Aceptada. El usuario aprobó publicarla el 2026-12-24.
**Fecha:** 2026-12-24
**Autores:** Esteban (aprobó el estilo y pidió programarlo), con los lienzos de Claude Design. Claude Opus 5.6 (implementación).
**Relación:** en el teléfono **cambia** la letra del [127](127-identidad-bosque-y-sol.md); las formas, los botones y la barra del [285](285-el-aspecto-del-telefono.md); los tonos del [272](272-un-color-para-cada-parte.md); el orden de "Por resolver" y el saldo proyectado del [284](284-los-avisos-viven-en-inicio.md) (D5); los textos por nivel del [286](286-finko-te-aconseja-en-inicio.md) (D6), el lugar de "Te faltan" y Calendario del [287](287-inicio-es-un-cartel.md) (D3), y el dibujo del primer uso del [271](271-primer-uso-nombre-y-donde-esta-tu-dinero.md). **Conserva** todas las cuentas ([270](270-inicio-por-niveles-en-el-telefono.md), [302](302-lo-que-falta-cuenta-lo-que-llega-antes.md)), el orden y los umbrales de los consejos (286), el computador y el perfil niño.

---

## Contexto

El usuario aprobó el 2026-12-24 un estilo para todo Finko ([qué se aprobó](../relevo/tres-disenos.md), [cómo se ve](../relevo/estilo/README.md)). Claude Design dejó en ese estilo la base común (Sistema Finko), Inicio y Primera impresión. Las demás ventanas esperan su dibujo.

## Decisión

### D1. La base llega a todo el teléfono

- **Una sola letra,** Onest. Los números van con la misma, y la cifra grande no cambia de letra. En las cifras grandes cada número ocupa su propio ancho: con el ancho fijo, el 1 deja huecos. En las listas siguen de ancho fijo.
- **Tarjetas blancas** con sombra suave, sin borde. Los íconos de Finko van sobre un degradado del color de su sección.
- **Los botones son redondos,** con uno solo lleno por pantalla.
- **La barra de abajo flota,** blanca y redonda.

Las ventanas sin dibujo reciben esta base y conservan su contenido y su orden: no se les inventa una forma.

### D2. Las puntas se acomodan al lugar

Regla del usuario (2026-12-24): si todas las puntas miran al mismo lado, pierde estética.

- **Las fichas que van juntas forman una sola figura,** redonda por fuera, como la hoja, y en punta entre una y otra. Si una entra o sale, las esquinas se acomodan.
- **Una sola, o una tarjeta con varios renglones:** toda redonda. **Las sueltas de distinto ancho,** también.
- **La que ya tiene su valor y trae opciones debajo,** como Nequi en el primer uso: redonda arriba y en punta abajo.
- **Una barra partida:** redonda en los extremos y en punta donde se parte.
- **Los íconos de una lista también son una figura,** según cuántos hay. El primero lleva la forma del logo y el último, su espejo. Con tres, el del centro es una hoja de lado. Con cuatro, los dos del medio son gotas con la punta hacia el de arriba y hacia el de abajo. Con cinco o más, entre las dos gotas van cuadros de cuatro esquinas iguales. Las medidas: [`estilo/`](../relevo/estilo/README.md).
- **Uno solo** va redondo hacia la tarjeta, y debajo del último queda el mismo espacio que a su izquierda: ninguna punta queda contra una esquina redonda.
- Se voltea el cuadro de color, nunca el dibujo. Los logos de empresas llevan las cuatro esquinas iguales y no cuentan. En una cuadrícula, los íconos van como un tablero de ajedrez.
- **Las casillas de marcar siguen la misma tabla,** según cuántas hay, y en espejo si van a la derecha (regla del usuario, 2026-12-24). Miden 28 px, con el mismo borde y el mismo ✓. En "Pagos pendientes" y en los filtros de Movimientos, que esperan su dibujo, cambia la forma y no el tamaño.
- Los botones siguen redondos.

**Cómo se dice en el código:** el contenedor lleva `juntas` (una debajo de otra), `juntas-en-dos` (dos columnas), `alternan` (una lista sin fichas) o `alternan-sueltos` (varias en un renglón, cada una de su ancho). Una lista que se marca lleva `casillas`, y cada cuadro, `casilla` (a la derecha, también `casilla--derecha`). La cuenta está en un solo sitio, la sección 1b de `aspecto.css`, y ninguna ficha escribe su propia medida.

### D3. Lo que acompaña al dinero va con el dinero

"Te faltan $852.500 / para tus pagos hasta el 31, sin tocar tu fondo" sube a la portada, igual en los tres niveles, con "Ver opciones". Si no falta, no aparece. Ahí también van el plan que la persona eligió y el fondo que no está a la mano.

### D4. Calendario es el último renglón de "Por resolver"

Deja de ser una tarjeta aparte. Dice cuántos pagos faltan y cuánto suman, y lleva al Calendario. "Te alcanza con tu ingreso del 28" pasa a la frase de la portada, junto al dinero del que habla.

### D5. Lo primero manda

Lo más urgente va en su propia tarjeta, con la cifra grande y el único botón lleno. Al pagarlo, el siguiente ocupa ese lugar. Lo demás comparte una tarjeta, hasta tres renglones, y "Ver todos" sale solo si hay más.

### D6. Cada dato en su línea

Regla del usuario: "Debes $5.000.000" y, debajo, "Bancolombia queda en $3.000.000", sin punto final. Vale en Inicio, en los consejos (título y máximo dos líneas, iguales en los tres niveles) y en los avisos que salen al pagar, guardar o anotar. Una explicación sigue de corrido.

### D7. El aviso de lo que pasó

Lo que sale después de "Ya la pagué" es una tarjeta: qué se pagó, cómo quedó cada cosa y "Deshacer". Es la misma en toda la app.

### D8. El primer uso llena la pantalla

- **El nombre y la cifra van sobre la portada,** que toma el espacio que sobre. No quedan huecos abajo.
- **"¿Dónde tienes tu dinero?":** dos columnas en todos los teléfonos, con el logo arriba. Al empezar llenan la pantalla; después de escoger la primera, se achican.
- **La llegada a Inicio** es una sola tarjeta a todo el alto, con Tino y un botón: durazno si hay dinero, verde si las cuentas están en cero.
- **El monto que se escribe siempre se ve,** con su pregunta, también cuando aparece "Suman".

## Lo que se apartó del lienzo

| En el lienzo | En la app | Por qué |
|---|---|---|
| El aviso de lo que pasó va dentro de la hoja, arriba de "Por resolver" | Flota sobre la barra de abajo, con ese mismo dibujo, y se cierra a los 8 segundos | Se ve sin importar hasta dónde se deslizó, y no corre el siguiente botón debajo del dedo |
| Los consejos en otro orden | El orden y los umbrales del 286 | Solo cambiaba el texto |
| En Avanzado, solo "Te faltan" | También "Puedes gastar $X después de pagar", cuando no falta | Es la cifra que esa persona busca |
| Un dibujo propio en algunos íconos | Los del catálogo de Finko, y el logo de la empresa si lo hay | Un ícono, un solo dibujo en toda la app |
| Sin salida cuando falta un dato | Conserva "Ahora no" | Quien no quiere llenarlo no puede quedar atrapado |

## Lo que falta

- **Las ventanas sin dibujo:** Registrar y Gastos conservan su orden de antes. Ahorro, Mis cuentas, Movimientos, Me deben, Calendario, Análisis y Ajustes tienen la base, no una forma nueva.
- **Tres casos especiales del lienzo de Inicio:** la tarjeta "No se guardó el pago", la pregunta "¿Todavía tienes eso?" después de mucho tiempo y el primer renglón de quien empieza. El primero ya está ([377](377-el-pago-que-no-se-guardo.md)); los otros dos siguen como estaban (ASP.3 en el [tablero](../BOARD.md)).
- **Las casillas de los bancos con el color de su logo,** que el usuario escogió después: esperan su dibujo ([`estilo/`](../relevo/estilo/README.md)).
- **Verlo en un iPhone y un Android reales.**

## Velocidad

`scripts/perf/fluidez.js`, procesador 4 veces más lento, 3.000 gastos, 5 rondas, mediana en milisegundos:

| Qué | Antes | Ahora |
|---|---|---|
| Abrir la app | 2.112 | 2.174 |
| Pantalla sin responder al abrir | 1.424 | 1.270 |
| Ir a Gastos | 335 | 362 |
| Ir a Ahorro | 321 | 322 |
| Volver a Inicio | 322 | 313 |
| Abrir Registrar | 303 | 306 |
| Abrir Más | 306 | 341 |
| Deslizar Inicio, por cuadro | 1,3 | 1,1 |

Queda igual para quien la usa: lo que sube son unas centésimas. Las esquinas que dependen del lugar cuestan cerca de un 5 % de la cuenta de estilos.

La última prueba encontró que escoger la categoría de un gasto había pasado de 45 a 300 ms: las reglas que cuentan los íconos se comparaban con toda la página. Ahora empiezan por la lista y toma 50.

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Publicar Inicio nuevo y dejar el resto con la letra y las tarjetas de antes | Se ven dos aplicaciones distintas al cambiar de sección |
| Inventar la forma nueva de las ventanas que no tienen dibujo | El dibujo lo hace Claude Design y lo aprueba el usuario |
| Íconos que solo se turnan, uno derecho y otro en espejo | Con un número impar, el último quedaba con la punta contra la esquina redonda de la tarjeta |
| Una segunda letra para las cifras | Dos estilos en la misma línea y otra letra que descargar |

## Consecuencias

- Todo vive en `styles/aspecto.css`, solo bajo 1024 px y fuera del perfil niño: el computador y el niño se compararon imagen por imagen y no cambian, salvo las tarjetas del primer uso en el computador, que cambian el borde por una sombra. Los colores, en `tokens.css` y `themes.css`.
- Un texto de dos datos se escribe con `htmlEnLineas()`; un aviso los recibe como lista en `detalle`.
- Un renglón nuevo de Inicio usa `.ini-renglones` con `.ini-icono` y su `data-parte`.
