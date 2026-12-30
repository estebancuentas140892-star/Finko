# Cómo trabajamos - Finko

> Este archivo responde **una sola pregunta: cómo se lleva un pedido desde el chat hasta la app.**
> NO contiene: qué se busca y qué ya se decidió ([OBJETIVO](OBJETIVO.md)), qué se está haciendo ahora ([RELEVO](RELEVO.md)), cómo se ve la app ([DISENO](DISENO.md)), las reglas del código ([CLAUDE.md](../CLAUDE.md)) ni los comandos ([README](../README.md)). Techo: 12 KB.
> Revisado: 2026-12-30.

---

## 1. Las cinco páginas que comparten las cuentas

| Página | Qué responde | Cada cuánto cambia |
|---|---|---|
| [**OBJETIVO**](OBJETIVO.md) | Qué se busca, para qué sirve cada sección y qué se descartó | cuando el usuario decide algo |
| [**APROBADO**](APROBADO.md) | Qué se aprobó en cada ventana, en qué va y qué sigue | cada vez que aprueba |
| **METODO** (esta) | Cómo trabajamos | casi nunca |
| [**DISENO**](DISENO.md) | Cómo se ve, habla y se comporta Finko | cuando se aprueba un diseño |
| [**RELEVO**](RELEVO.md) | Qué está haciendo cada cuenta y qué falta | todos los días |

[`CLAUDE.md`](../CLAUDE.md) trae las cinco en cada sesión. **Al usuario no se le pide pegar reglas en ningún proyecto:** mandan estas.

---

## 2. Al abrir una sesión

1. Correr **`pnpm run relevo`**: en qué sección vamos, qué hace cada cuenta, [qué te pidió otra](RELEVO.md) y qué se cruza.
2. Leer [OBJETIVO](OBJETIVO.md), la ventana en [APROBADO](APROBADO.md) y esta página. Si la tarea cambia lo que se ve, también [DISENO](DISENO.md) y las [capturas](capturas/README.md).
3. Buscar la pantalla en el [**MAPA**](MAPA.md): qué tiene y en qué archivo está cada pieza. Después, su ficha en [`contexto/`](contexto/README.md).
4. **No pedirle al usuario que repita nada.** Si no está escrito, se busca en los PR y en el historial; si falta, se pregunta una vez y se escribe (sección 6).
5. **Si dice "sigamos",** se sigue con la sección en la que vamos ([RELEVO](RELEVO.md), sección 2): primero lo que otra cuenta dejó a medias en ella.

---

## 3. El camino de un cambio

| Paso | Qué se hace | Termina cuando | Detalle |
|---|---|---|---|
| 1. Entender | Qué quiere lograr la persona, qué otra función toca y si hay una idea mejor | el usuario decidió | skill `triaje-tarea` |
| 2. Avisar | Rama, PR en borrador y bloque en el relevo, **antes** de programar | las otras cuentas lo pueden ver | [RELEVO](RELEVO.md), sección 1 |
| 3. Diseñar | Solo si cambia lo que se ve: se escribe el pedido, el usuario lo pega en Claude Design y lo revisa | el usuario aprobó el diseño | [DISENO](DISENO.md), secciones 7 y 8 |
| 4. Comparar | El diseño contra la app: qué contradice, qué dato falta, qué no se puede cumplir | las diferencias están escritas y decididas | el ADR, en "Lo que se apartó del lienzo" |
| 5. Mostrar | En el lienzo, cómo queda | dijo "aprobado" | abajo |
| 6. Programar | Una parte pequeña a la vez | se puede usar | [ARCHITECTURE](ARCHITECTURE.md) |
| 7. Probar | **Todo, ya aprobado:** en los tres niveles, con los casos extremos ([DISENO](DISENO.md), sección 6) y **como cualquier persona:** al azar, con errores absurdos y con discapacidad | las siete compuertas están en verde | [`contexto/niveles.md`](contexto/niveles.md) y [CONTRIBUTING](CONTRIBUTING.md) |
| 8. Publicar | Unir el PR a `main`: eso lo lleva a la app | Vercel terminó bien y salió del lienzo | [OPERACION](OPERACION.md) |
| 9. Cerrar | Documentos al día y bloque del relevo borrado | otra cuenta puede seguir sin preguntar | skill `cerrar-tarea` |

Un arreglo pequeño no necesita el paso 3; los documentos, tampoco el 7.

**La regla estricta de todo diseño** (del usuario, 2026-12-29, para las cuatro cuentas; [cómo](relevo/lienzo-al-dia.md)). **Ningún paso se salta ni se adelanta:**

1. **Una sola ventana por sección en el lienzo,** con su número y sin 1.1 ni 1.2. Adentro, cada función con su paso a paso, y debajo de cada paso, todos los casos. Se llena usando la app de verdad, tocando de todo. Usarla para dibujarla no son "las pruebas".
2. **Lo que falla o confunde va al final de su función,** en "Qué encontré", con su propuesta.
3. **Lo que se acuerda se aplica en esa misma pantalla, apenas lo escoge,** y la anterior desaparece. Sin versiones ni "antes". Desde ahí, toda muestra parte del lienzo.
4. **Mientras se diseña no se hacen las pruebas completas ni se publica,** salvo un error que dañe datos o dinero, o lo que el usuario pida publicar ya.
5. **Revisa con calma en el lienzo y dice cuándo aprueba,** por el número de la sección. **No se le pide el visto, ni con tarjeta** (2026-12-30). Se programa, se prueba todo, se publica y sale del lienzo. Si dice "publica" y no es claro, se le pregunta si habla del lienzo o de la app.

**Una sección a la vez, hasta que quede lista** (2026-12-28). Las cuatro cuentas diseñan la misma, en el orden de [DISENO](DISENO.md), sección 7. Lo ya abierto en otra se termina; nada nuevo se abre, salvo un error que daña datos o un valor legal con fecha. Está lista cuando:

1. Se tocó **todo** lo de su tabla del [MAPA](MAPA.md), en los tres niveles y con los casos extremos.
2. Cada dato que anota se vio cambiar en las demás pantallas (MAPA, sección 10).
3. Lo que hace quedó en su ficha, y el usuario recibió la lista de lo probado y lo que falló.
4. **El usuario aprobó todo y su página del lienzo quedó vacía.** Ahí se pasa a la siguiente.

**Nada queda desactualizado ni sobrando** (2026-12-28 y 29):

1. **Al cambiar algo,** en ese mismo cambio se corrige todo lo que hable de eso: otras pantallas, ayudas, privacidad y términos, README, documentos, relevo y lienzo. `pnpm run al-dia` dice qué leer.
2. **Lo que ya no se usa se elimina** (2026-12-30): regla, función, estilo, dibujo, texto y prueba. `pnpm run sin-uso` dice qué quedó suelto. Lo que otra pantalla o un dato guardado usa, no.
3. **Lo viejo que se encuentre se le dice sin que pregunte,** con su riesgo y su arreglo, aunque sea de otra tarea. Lo interno se corrige; lo demás espera su visto.

**Todo dato que pone Finko es verídico** (Esteban, 2026-12-30): con fuente oficial y fecha. Vencido o sin fuente, no se muestra ([cómo](relevo/cobros-de-la-tarjeta.md)).

1. **Cambia cada año:** si es de ley, se pone. Si es de un banco, como la cuota de manejo, se sugiere y la persona confirma.
2. **Cambia más seguido:** por API (dólar, interés máximo) o lo escribe la persona, según su nivel.
3. **Los tarifarios se revisan en noviembre, diciembre y enero.** Esteban aprueba los valores nuevos antes de publicarlos.

**Ningún cambio vuelve lenta la app** (2026-12-28). Si `rendimiento.test.js` falla, primero se quita lo que sobra ([OPERACION](OPERACION.md), sección 4).

---

## 4. Quién hace qué

- **El usuario decide:** qué se hace y en qué orden, si un diseño queda aprobado, cambiar algo ya decidido (un ADR), borrar y unir a `main` (su visto bueno lo incluye).
- **Claude hace sin preguntar:** ramas, commits, PR en borrador, pruebas, arreglos de lo que él mismo rompió y documentos.

**Claude Design dibuja y Claude Code programa** (2026-12-24):

| Quién | De qué se encarga |
|---|---|
| **Claude Design** | Toda la parte gráfica: pantallas, textos, estilos, íconos, estados, movimientos y la forma de usarlo |
| **Claude Code** | Toda la lógica y el código: datos, cálculos, eventos, guardado y pruebas. También escribe los pedidos para Claude Design |
| **El usuario** | Pega el pedido, lo revisa y lo aprueba. Dibuja a Tino |

- **Claude Code no inventa pantallas.** Si falta un dibujo, escribe el pedido ([DISENO](DISENO.md), sección 7) y adelanta lo que no se ve.
- **Sin pedido:** un arreglo que deja la pantalla como fue aprobada (no cabe, no se lee o está mal escrito).

---

## 5. Cómo se le habla al usuario

Norma completa: [CLAUDE.md](../CLAUDE.md), sección 2.

- Español sencillo, de tú, sin palabras técnicas. Primero el resultado y después el detalle.
- Lo que falló o no se probó, se dice.

**Cómo se le entrega algo**:

1. **Completo.** Antes de darle algo, Claude lo compara con [OBJETIVO](OBJETIVO.md) y [DISENO](DISENO.md) y le suma lo que falte.
2. **Listo para usar.** Un pedido para Claude Design se entrega entero, para copiar y pegar una sola vez, con las imágenes que necesite.
3. **Un paso a la vez.** Se le dice cuál le toca ahora; el siguiente, cuando termine ese.
4. **Solo se le pregunta lo que solo él decide:** aprobar un diseño, borrar o cambiar una regla. Siempre con una recomendación. **Lo demás lo decide Claude y lo cuenta,** también los detalles de diseño y las palabras (2026-12-28).
5. **Un diseño se decide viéndolo** (2026-12-28): cómo está en el lienzo y **tres opciones,** con la recomendada marcada, en imágenes sin zoom y una muestra. **Al lado, la tarjeta para escoger,** nunca para aprobar.
6. **Si corrige algo, se corrige en todo lo parecido** y se escribe la regla ese mismo día.

---

## 6. Dónde se escribe una regla nueva

**Lo que cualquiera de las cuatro personas decide en su chat vale para todas las cuentas** (regla del usuario, 2026-12-28: "ser todos en 1"). Si contradice otra regla, vale la última y se le dice.

**Cuando aprueba, escoge o descarta algo** (cuándo: sección 8):

1. Una viñeta con fecha en su ventana de [APROBADO](APROBADO.md), con su estado y el "Sigue:" al día. Sin visto bueno: "Falta su visto".
2. La imagen que escogió, en `docs/aprobado/`, con datos inventados. La muestra para tocar, en `relevo/`.
3. Commit y `git push`. `pnpm run relevo` ya lo muestra, aunque el PR siga abierto.
4. Con su visto bueno, un PR de solo documentos se une sin preguntar.

Cada regla vive en **un solo lugar**.

| La regla es sobre... | Va en |
|---|---|
| lo que nunca se puede romper | [CLAUDE.md](../CLAUDE.md) |
| qué aprobó en una ventana | [APROBADO](APROBADO.md) |
| qué se busca, para qué sirve una sección o qué se descartó | [OBJETIVO](OBJETIVO.md) |
| cómo trabajamos | esta página |
| cómo se ve, habla o se comporta Finko | [DISENO](DISENO.md) |
| una sola sección | su ficha en [`contexto/`](contexto/README.md) |

El porqué de una decisión con alternativas descartadas va en un [ADR](DECISIONS/README.md).

---

## 7. Cómo se escribe un documento

Para entenderlo de un vistazo (ORD.2):

1. Abrir con **"Para qué sirve este archivo"** en 2 a 4 viñetas.
2. Pasos en orden: lista numerada. Elementos sueltos: viñetas. Datos con columnas: tabla.
3. Párrafos de 3 líneas como máximo; lo que pase de ahí se parte en viñetas.
4. Con más de 5 secciones, una lista **"Contenido"** al principio.
5. La historia (qué cambió y cuándo) va al CHANGELOG, nunca al encabezado.

---

## 8. Que otra cuenta pueda seguir

Una sesión se queda sin uso **sin avisar**. **No se espera al final para guardar** (2026-12-30): cada vez que el usuario escoge o cambia algo, y en cada avance, se sube, con el relevo al día.

**Mientras se trabaja**

1. Aunque esté a medias, **nunca pasa media hora sin subir**:
   ```bash
   FK_AVANCE=1 git commit -m "wip(sección): qué ya funciona" -m "Sigue: archivo, función y qué falta" && git push
   ```
   Sin el "Sigue:" no deja guardar. Pide solo las pruebas rápidas de lo que se tocó y no sirve en `main`: el que cierra las pide todas.
2. En el [RELEVO](RELEVO.md): lo decidido, lo que se espera y lo no probado.
3. **La copia de prueba** de Vercel no se crea sola: gasta el cupo del día. Si el usuario va a mirar algo, se agrega `"<tu rama>": true` en `deploymentEnabled`, en `vercel.json`, y se quita antes de unir.

**Un hilo abierto es algo pendiente** (2026-12-30). Solo queda abierto si se está trabajando en él o si espera una fecha, como el IPC. Lo demás se anota en el RELEVO y se cierra.

**Dos cuentas, en el mismo apartado, sí; en el mismo diseño, no** (2026-12-30). Una puede llevar el saludo y otra la esquina del tema. Si las dos llevan lo mismo, se para y **se le avisa al usuario** antes de seguir.

**Para seguir lo que dejó otra cuenta**

1. `pnpm run relevo <número del PR>`: en qué iba, sus avances, sus archivos y cómo traerlo. Se sigue desde su "Sigue:", con sus decisiones: **no se rediseña ni se empieza de cero**.
2. Traer su rama a la propia: `git fetch origin <su-rama> && git merge --no-edit FETCH_HEAD`
3. Abrir un PR en borrador que diga "Continúa el #N" y poner la rama nueva en el bloque. Cuando el nuevo se une, se cierra el anterior.
4. **¿Ya paró?** Con más de **24 horas** sin subir nada, está libre: se sigue sin preguntar. Antes, solo si el usuario lo pide o dice que esa cuenta se quedó sin uso. Si espera algo del usuario, se le recuerda.
