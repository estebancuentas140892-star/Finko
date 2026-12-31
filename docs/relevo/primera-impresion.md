# Primera impresión: en qué va, para quien siga

> Una sola pregunta: **qué falta en cada pantalla y cuál es el paso siguiente.** Lo aprobado: [APROBADO](../APROBADO.md), ventana 1.
> Revisado: 2026-12-31.

## Qué falta, por pantalla

| Pantalla | Hoy | Falta |
|---|---|---|
| ¿Cómo te llamas? | completa en la app (ADR 392 y 394), aprobada en claro y oscuro. **Cambia a [franjas](franjas/README.md)** (Esteban, 2026-12-31), en el lienzo | programar las franjas y sus seis hallazgos, abajo |
| ¿Dónde tienes tu dinero? | por publicar: es [el ejemplo](../aprobado/la-referencia.jpg) para toda la app (394 D14) | nada. En Inicio sin cuentas sigue la de antes, hasta su turno |
| ¿Cuánto tienes? | en la app como antes (ADR 390). Cambia [con teclas](dime-cuanto-hay/README.md) y [sin ellas](franjas/README.md) (Esteban, 2026-12-31), en el lienzo | programar las dos |
| ¿Dónde más tienes? | en la app como antes; el estilo nuevo, por publicar, en [franjas](franjas/README.md) | **Se propuso quitarlo** de esta, porque ya sale en las otras tres. Astrid no ha respondido: no se toca |
| Entra con tu familia | completa en la app (ADR 390 y 394), aprobada en claro y oscuro el 2026-12-30 | que la pruebe con dos teléfonos |
| Las de niños | en la app, como antes | para después: el hijo de Tino con su mamá |

**"Decir tu nombre" salió sola** (SW v1186, v1187 y v1190) y **"Entrar con tu familia"** también (v1190), sin nada de las demás. **Todo lo que dice "por publicar"** está programado en la rama `claude/project-thread-qj7g1a` y espera su visto a la ventana 1.

## Qué espera su visto

- **La ventana 1,** función por función, con sus palabras ([cómo](lienzo-al-dia.md)). Faltan cinco, y cada cosa de "Qué encontré".
- **Lo que se encontró en "Decir tu nombre",** sin aplicar porque cambia lo que Astrid vio. Se recomiendan todas:
  1. La letra crece con la letra grande del celular, y Tino le da espacio. Hoy casi no crece.
  2. Si pega un mensaje del banco como nombre, se nota y se pide solo el nombre.
  3. Sin internet la primera vez, Tino sale como imagen rota: cargarlo antes, o dejar el paisaje solo.
  4. Sin internet, un documento dice "No hay internet" y ofrece "Intentar otra vez".
  5. El documento, con el fondo y el título de "Lo que aceptas".
  6. Los términos dicen que Finko no tiene cuentas ni sincroniza: corregirlos, con un abogado.
- **La X nueva en todas las ventanas** (394 D21). Hoy solo está en los documentos y en "Lo que aceptas".
- **Los colores de las catorce secciones** ([imagen](colores/guia.jpg), [395](../DECISIONS/395-los-colores-no-se-confunden.md) D1), todos a la vez. Listos en [`por-aprobar.patch`](colores/por-aprobar.patch): `git apply --3way`, `node scripts/huellas.js` y probar.
- **El triángulo rojo** en "No se guardó tu dinero" (en el mismo archivo). Hoy va en naranja. Amplía la regla "rojo, solo vencido": con su visto se corrigen DISENO y OBJETIVO.
- **La ruana** ([imagen](../aprobado/primera-impresion-iconos.jpg)) también en la categoría Familia y en "Tu perfil", donde hay una figura provisional.
- **Los logos pequeños del resto de la app:** Bancolombia y Daviplata, de 28 px para abajo (394 D16), en el turno de cada sección.

**Quitar el teclado de letras de Finko** (ADR 393): Astrid prefiere el del celular. Programado y sin publicar, en su turno: [`cambios.patch`](teclado-letras/cambios.patch), hecho sobre `49dbe3165`. Se aplica con `git apply --3way`, se corre `node scripts/huellas.js` y se prueba todo.

**Otros textos que se repiten,** por decidir (Astrid, 2026-12-29: cada pregunta, una vez):

- "Agregar otro lugar" y "Otro lugar" son el mismo botón. Propuesta: "Otro lugar" en los dos.
- En Inicio sin cuentas, "Toca un lugar y dime cuánto hay" y "¿Dónde tienes tu dinero?". En el turno de Inicio.

**Dos reglas que chocan, para escoger en el turno de Inicio:** Astrid quitó la línea dorada bajo el verde en Privacidad y términos (PR 303, 398 D9), y [DISENO](../DISENO.md) la mantiene en la portada. Se muestran las dos en el lienzo, una al lado de la otra. Mientras tanto, cada una queda como está.

## Pasos, en orden

1. **Cada dibujo que llegue** se mide y va al lienzo; con el visto ahí, a la app ([cómo](dibujos-de-tino.md)).
2. Cuando el usuario diga que Primera impresión quedó lista, sigue Inicio.
3. **Ya en la app,** se borra la [copia temporal](https://claude.ai/artifact/FtMcQieN5Rfk9gdfCTfoPM) de las 237 imágenes que salieron del lienzo el 2026-12-31. Es de la cuenta de Esteban.
