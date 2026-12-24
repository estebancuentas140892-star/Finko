# ADR 301 - El estilo nuevo en el teléfono: una letra, tarjetas blancas e Inicio con el dinero arriba

**Estado:** Aceptada y programada en la rama de ASP.2. Rige en la app cuando el usuario apruebe publicarla.
**Fecha:** 2026-12-24
**Autores:** Esteban (aprobó el estilo y pidió programarlo), con los lienzos de Claude Design. Claude Opus 5.6 (implementación).
**Relación:** en el teléfono **cambia** la letra del [127](127-identidad-bosque-y-sol.md); las formas, los botones y la barra del [285](285-el-aspecto-del-telefono.md); los tonos del [272](272-un-color-para-cada-parte.md); el orden de "Por resolver" y el saldo proyectado del [284](284-los-avisos-viven-en-inicio.md) (D5); los textos por nivel del [286](286-finko-te-aconseja-en-inicio.md) (D6), y el lugar de "Te faltan" y Calendario del [287](287-inicio-es-un-cartel.md) (D3). **Conserva** todas las cuentas ([270](270-inicio-por-niveles-en-el-telefono.md), [302](302-lo-que-falta-cuenta-lo-que-llega-antes.md)), el orden y los umbrales de los consejos (286), el computador y el perfil niño.

---

## Contexto

El usuario aprobó el 2026-12-24 un estilo para todo Finko ([qué se aprobó](../relevo/tres-disenos.md), [cómo se ve](../relevo/estilo/README.md)). Claude Design dejó en ese estilo la base común (Sistema Finko) e Inicio. Las demás ventanas esperan su dibujo.

## Decisión

### D1. La base llega a todo el teléfono

- **Una sola letra,** Onest. Los números van con la misma, y la cifra grande no cambia de letra.
- **Tarjetas blancas** con sombra suave, sin borde. Los íconos de Finko van sobre un degradado del color de su sección.
- **Los botones son redondos,** con uno solo lleno por pantalla.
- **La barra de abajo flota,** blanca y redonda.

Las ventanas sin dibujo reciben esta base y conservan su contenido y su orden: no se les inventa una forma.

### D2. La forma sale de un solo lugar

Las esquinas de toda tarjeta o ficha salen de `--fk-forma-pieza`, `--fk-forma-compacta` y `--fk-forma-ficha`. Ninguna lleva su medida escrita aparte. Así, cambiar cómo se acomoda la punta se hace en un solo sitio.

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

## Lo que se apartó del lienzo

| En el lienzo | En la app | Por qué |
|---|---|---|
| El aviso de lo que pasó va dentro de la hoja, arriba de "Por resolver" | Flota sobre la barra de abajo, con ese mismo dibujo, y se cierra a los 8 segundos | Se ve sin importar hasta dónde se deslizó, y no corre el siguiente botón debajo del dedo |
| Los consejos en otro orden | El orden y los umbrales del 286 | Solo cambiaba el texto |
| En Avanzado, solo "Te faltan" | También "Puedes gastar $X después de pagar", cuando no falta | Es la cifra que esa persona busca |
| Un dibujo propio en algunos íconos | Los del catálogo de Finko, y el logo de la empresa si lo hay | Un ícono, un solo dibujo en toda la app |
| Sin salida cuando falta un dato | Conserva "Ahora no" | Quien no quiere llenarlo no puede quedar atrapado |

## Lo que falta

MEDICION_PENDIENTE

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Publicar Inicio nuevo y dejar el resto con la letra y las tarjetas de antes | Se ven dos aplicaciones distintas al cambiar de sección |
| Inventar la forma nueva de las ventanas que no tienen dibujo | El dibujo lo hace Claude Design y lo aprueba el usuario |
| Una segunda letra para las cifras | Dos estilos en la misma línea y otra letra que descargar |

## Consecuencias

- Todo vive en `styles/aspecto.css`, solo bajo 1024 px y fuera del perfil niño. Los colores, en `tokens.css` y `themes.css`.
- Un texto de dos datos se escribe con `htmlEnLineas()`; un aviso los recibe como lista en `detalle`.
- Un renglón nuevo de Inicio usa `.ini-renglones` con `.ini-icono` y su `data-parte`.
