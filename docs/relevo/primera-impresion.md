# Primera impresión: en qué va, para quien siga

> Una sola pregunta: **qué falta en cada pantalla y cuál es el paso siguiente.** Lo aprobado: [APROBADO](../APROBADO.md), ventana 1.
> Revisado: 2026-12-30.

## Dónde quedó (2026-12-30, 9:40 a. m.)

**En la app:** SW v1190, con "Decir tu nombre" y "Entrar con tu familia".

**En la rama `claude/project-thread-qj7g1a` (PR 309, en borrador), sin publicar.** Trae `main` del 2026-12-30, 9:12 a. m.:

- "Decir dónde está tu dinero", "Decir cuánto hay", "Agregar otro lugar" y "Llegar a Inicio", con el teclado nuevo: de día, sobre el [verde de las lomas](../aprobado/teclado-lomas.jpg), que escogieron Carlos Mario y Astrid; de noche, sobre el azul. "Entrar con tu familia" ya está en la app con el verde de los botones: cambia al publicar esto.
- **Los avisos** ([imagen](../aprobado/avisos-al-centro.jpg), [391](../DECISIONS/391-el-aviso-del-color-del-lugar.md) D8 y D9): dibujo suelto, "Deshacer" como botón azul y el texto al centro. Pasarse de un límite va en ámbar.
- **Probado:** las 9.299 pruebas internas y las 474 del navegador que miran avisos. **Sin correr:** la prueba completa del navegador y los tres niveles; van después del visto.

**Preguntado a Astrid, sin respuesta:**

| Qué | Si dice que sí |
|---|---|
| Publicar los avisos en la app | Van solos: `modules/ui/toast.js`, `styles/aspecto.css`, los textos de cada sección y sus pruebas |
| Cada una de las cuatro funciones | Se publica esa, con la esquina del [sol y la luna](sol-y-luna/README.md) y la [franja de las lomas](para-astrid.md) (sección 4), si le gustan |
| El sol, la luna y la franja, de Carlos Mario | Se programan con la primera función que apruebe. No están en el código |
| El título esmeralda en las demás ventanas que se abren | Regla para todas, cada una en su turno. Hoy solo va en los documentos (PR 303, ADR 398) |
| Las mejoras de "Decir tu nombre", abajo | La 5 ya va en el PR 303; las otras, por programar |

**Siguiente paso exacto:** con su visto a los avisos o a una función, correr todas las pruebas y los tres niveles, subir la versión del SW, publicar solo eso y quitarlo del lienzo. Tino, de último.

**Cuando el PR 303 llegue a `main`:** traerlo a la rama (choca en `styles/saludo.css` y `styles/components/domain.css`: se conserva lo suyo), quitar del lienzo "Leer lo que aceptas" y seguir con los textos cortos que faltan (ADR 400).

**El lienzo** admite 512 archivos y va en 450: varias capturas se juntan en una sola tira. Lo que se quitó y las herramientas para armarlas están en los archivos del proyecto, `lienzo-respaldo-2026-12-30/`.

## Qué falta, por pantalla

| Pantalla | Hoy | Falta |
|---|---|---|
| ¿Cómo te llamas? | completa en la app (ADR 392 y 394), aprobada en claro y oscuro | sus seis hallazgos, abajo |
| ¿Dónde tienes tu dinero? | por publicar: es [el ejemplo](../aprobado/la-referencia.jpg) para toda la app (394 D14) | nada. En Inicio sin cuentas sigue la de antes, hasta su turno |
| Dime cuánto hay | en la app como antes (ADR 390); el estilo nuevo, por publicar | su visto |
| ¿Dónde más tienes? | en la app como antes; el estilo nuevo, por publicar | **Se propuso quitarlo** de esta, porque ya sale en las otras tres. Astrid no ha respondido: no se toca |
| Entra con tu familia | completa en la app (ADR 390 y 394), aprobada en claro y oscuro el 2026-12-30 | que la pruebe con dos teléfonos |
| Las de niños | en la app, como antes | para después: el hijo de Tino con su mamá |

**"Decir tu nombre" salió sola** (SW v1186, v1187 y v1190) y **"Entrar con tu familia"** también (v1190), sin nada de las demás. **Todo lo que dice "por publicar"** está programado en la rama `claude/project-thread-qj7g1a` y espera su visto a la ventana 1.

## Qué espera su visto

- **La ventana 1,** función por función, con sus palabras ([cómo](lienzo-al-dia.md)). Faltan cuatro, y cada cosa de "Qué encontré".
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

- En "Dime cuánto hay", Tino dice "Dime cuánto hay y yo lo anoto" y la casilla pregunta "¿Cuánto tienes ahí?". Propuesta: Tino dice "Yo lo anoto".
- "Agregar otro lugar" y "Otro lugar" son el mismo botón. Propuesta: "Otro lugar" en los dos.
- **La lista de "Otro lugar",** con Astrid: [en qué va](otros-bancos/la-tarjeta-al-frente.md).
- En Inicio sin cuentas, "Toca un lugar y dime cuánto hay" y "¿Dónde tienes tu dinero?". En el turno de Inicio.

## Pasos, en orden

1. **Cada dibujo que llegue** se mide y va al lienzo; con el visto ahí, a la app ([cómo](dibujos-de-tino.md)).
2. Cuando el usuario diga que Primera impresión quedó lista, sigue Inicio.
