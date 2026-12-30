# ADR 400: Cómo se distribuye el texto

- **Fecha:** 2026-12-30
- **Estado:** En curso. Falta que el usuario escoja, con [las tres opciones](../relevo/distribucion-del-texto/tres-opciones.jpg) y [otros textos](../relevo/distribucion-del-texto/otros-textos.jpg). Completa "Sin huecos" y "Cada dato en su línea" de [DISENO](../DISENO.md), sección 6.
- **Alcance:** todo texto que la persona lee en Finko, en los tres niveles. Se aplica primero en Primera impresión; cada ventana, en su turno.

## Contexto

El texto guía, y tiene que entenderse de una mirada. Se midió la ventana 1 completa, a 393 px con letra normal y a 320 px con letra al 130 %:

- El aviso "No se guardó tu dinero" va a la izquierda y los demás avisos de esa ventana, centrados.
- Dos ideas comparten renglón: "A tu celular le falta espacio. Libera un / poco e intenta otra vez".
- Un renglón termina en una palabra suelta: "Sin conexión. Revisa tu / internet", "Acepto los términos y el / tratamiento de mis datos".
- "Actualizamos nuestras políticas" tiene cuatro renglones centrados: cada uno empieza en un sitio distinto.

## Decisión propuesta

- **D1. Centrado, lo corto que está solo en su pieza:** título, pregunta, cifra que se escribe, botón y aviso, hasta tres renglones con la letra normal.
- **D2. A la izquierda, lo que se lee o se compara:** cuatro renglones o más, listas, documentos, y toda fila con logo, valor o casilla al lado. En una fila, el valor va a la derecha. La portada sigue como está (ADR 335).
- **D3. En una misma pieza, una sola alineación.** Un título centrado puede ir sobre un texto largo a la izquierda, si son bloques aparte.
- **D4. Una idea por renglón.** Primero qué pasó, en negrilla; después por qué, y después qué hacer. Sin punto final.
- **D5. El renglón se corta donde uno haría la pausa.** Nunca termina en "un", "de", "y", "tu" o "la", ni deja una palabra sola abajo. Si no cabe, primero se acorta la frase.
- **D6. El ícono acompaña al título,** no al bloque completo: a su lado, en el mismo renglón.
- **D7. Con letra grande o en un celular pequeño** la alineación no cambia. Cada idea baja de renglón por su cuenta y queda pareja.

**En el código:** cada idea en su propio bloque; `text-wrap: balance` en lo corto y `text-wrap: pretty` en lo largo. No se ponen saltos a mano dentro de una idea.

## Opciones para el aviso

1. **Centrado, con el triángulo junto al título** (recomendada): así van ya los demás avisos de la ventana, y no ocupa más.
2. **A la izquierda:** se lee como la fila de Nequi y se confunde con ella.
3. **Triángulo arriba:** se nota más, pero ocupa un renglón más y baja lo que sigue.

Las tres se vieron en claro, en oscuro y a 320 px con letra al 130 %.
