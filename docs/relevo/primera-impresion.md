# Primera impresión: en qué va, para quien siga

> Una sola pregunta: **qué falta en cada pantalla y cuál es el paso siguiente.** Lo aprobado: [APROBADO](../APROBADO.md), ventana 1.
> Revisado: 2027-01-02.

## Qué falta, por pantalla

| Pantalla | Hoy | Falta |
|---|---|---|
| ¿Cómo te llamas? | completa en la app desde el SW v1197 (ADR 407), aprobada en claro y oscuro | su visto en los cambios que escogió Astrid el 2027-01-02: [cómo](como-te-llamas/README.md), en el lienzo. Después, programarlos |
| Anota dónde está tu dinero (antes, "¿Dónde tienes tu dinero?") | en la app ([ADR 409](../DECISIONS/409-anota-donde-esta-tu-dinero-en-la-app.md)), y es [el ejemplo](../aprobado/la-referencia.jpg) para toda la app | que quede satisfecho. Dibujar y programar la que sale al registrar sin cuentas |
| ¿Dónde tienes tu dinero?, en Inicio | en la app ([ADR 410](../DECISIONS/410-donde-tienes-tu-dinero-en-inicio.md)) | que quede satisfecho |
| ¿Cuánto tienes? | en la app ([ADR 408](../DECISIONS/408-cuanto-tienes-en-la-app.md)) | que quede satisfecho |
| ¿Dónde más tienes? | en la app como antes. El diseño nuevo lo escogió Esteban el 2026-12-31: [cómo](franjas/README.md), en el lienzo | programarla |
| Los demás bancos ("Otro lugar") | en la app como antes. El nuevo lo escogió Esteban el 2027-01-02: [cómo](otros-bancos/README.md), en el lienzo | su visto y programarla |
| Entra con tu familia | completa en la app (ADR 390 y 394), aprobada en claro y oscuro el 2026-12-30 | que la pruebe con dos teléfonos |
| Las de niños | en la app, como antes | para después: el hijo de Tino con su mamá |

**"Decir tu nombre" salió sola** (SW v1186, v1187, v1190 y v1197) y **"Entrar con tu familia"** también (v1190), sin nada de las demás. **Todo lo que dice "por publicar"** está programado en la rama `claude/project-thread-qj7g1a` y espera su visto a la ventana 1.

## Qué espera su visto

- **La ventana 1,** función por función, con sus palabras ([cómo](lienzo-al-dia.md)). Faltan cinco, y cada cosa de "Qué encontré".
- **Lo que se encontró en "Leer lo que aceptas",** sin aplicar. Se recomiendan las tres:
  1. Sin internet, un documento dice "No hay internet" y ofrece "Intentar otra vez".
  2. El documento, con el fondo y el título de "Lo que aceptas".
  3. Los términos dicen que Finko no tiene cuentas ni sincroniza: corregirlos, con un abogado.
- **La X nueva en todas las ventanas** (394 D21). Hoy solo está en los documentos y en "Lo que aceptas".
- **Los colores de las catorce secciones** ([imagen](colores/guia.jpg), [395](../DECISIONS/395-los-colores-no-se-confunden.md) D1), todos a la vez. Listos en [`por-aprobar.patch`](colores/por-aprobar.patch): `git apply --3way`, `node scripts/huellas.js` y probar.
- **El triángulo rojo** en "No se guardó tu dinero" (en el mismo archivo). Hoy va en naranja. Amplía la regla "rojo, solo vencido": con su visto se corrigen DISENO y OBJETIVO.
- **La ruana** ([imagen](../aprobado/primera-impresion-iconos.jpg)) también en la categoría Familia y en "Tu perfil", donde hay una figura provisional.
- **Los logos pequeños del resto de la app:** Bancolombia y Daviplata, de 28 px para abajo (394 D16), en el turno de cada sección.

**Quitar el teclado de letras de Finko** (ADR 393): Astrid prefiere el del celular. Programado y sin publicar, en su turno: [`cambios.patch`](teclado-letras/cambios.patch), hecho sobre `49dbe3165`. Se aplica con `git apply --3way`, se corre `node scripts/huellas.js` y se prueba todo.

**Otros textos que se repiten,** por decidir (Astrid, 2026-12-29: cada pregunta, una vez):

- "Agregar otro lugar" pasa a "Otro lugar", en el lienzo. Falta su visto y programarlo.

**Dos reglas que chocan, para escoger en el turno de Inicio:** Astrid quitó la línea dorada bajo el verde en Privacidad y términos (PR 303, 398 D9), y [DISENO](../DISENO.md) la mantiene en la portada. Se muestran las dos en el lienzo, una al lado de la otra. Mientras tanto, cada una queda como está.

## Pasos, en orden

1. **Cada dibujo que llegue** se mide y va al lienzo; con el visto ahí, a la app ([cómo](dibujos-de-tino.md)).
2. Cuando el usuario diga que Primera impresión quedó lista, sigue Inicio.
3. **Ya en la app,** se borra la [copia temporal](https://claude.ai/artifact/FtMcQieN5Rfk9gdfCTfoPM) de las 237 imágenes que salieron del lienzo el 2026-12-31. Es de la cuenta de Esteban.
