# Cómo trabajamos - Finko

> **Cómo se lleva un pedido desde el chat hasta la app.**
> NO contiene: qué se busca y qué ya se decidió ([OBJETIVO](OBJETIVO.md)), qué se está haciendo ahora ([RELEVO](RELEVO.md)), cómo se ve la app ([DISENO](DISENO.md)), las reglas del código ([CLAUDE.md](../CLAUDE.md)) ni los comandos ([README](../README.md)). Techo: 12 KB.
> Revisado: 2026-12-31.

---

## 1. Las cinco páginas que comparten las cuentas

| Página | Qué responde |
|---|---|
| [**OBJETIVO**](OBJETIVO.md) | Qué se busca, para qué sirve cada sección y qué se descartó |
| [**APROBADO**](APROBADO.md) | Qué se aprobó en cada ventana, en qué va y qué sigue |
| **METODO** (esta) | Cómo trabajamos |
| [**DISENO**](DISENO.md) | Cómo se ve, habla y se comporta Finko |
| [**RELEVO**](RELEVO.md) | Qué está haciendo cada cuenta y qué falta |

[`CLAUDE.md`](../CLAUDE.md) las trae en cada sesión. **Mandan estas:** al usuario no se le pide pegar reglas.

---

## 2. Al abrir una sesión

1. Correr **`pnpm run relevo`**: en qué sección vamos, qué hace cada cuenta, [qué te pidió otra](RELEVO.md) y qué se cruza.
2. Leer [OBJETIVO](OBJETIVO.md), la ventana en [APROBADO](APROBADO.md) y esta página. Si la tarea cambia lo que se ve, también [DISENO](DISENO.md) y las [capturas](capturas/README.md).
3. Buscar la pantalla en el [**MAPA**](MAPA.md) y después su ficha en [`contexto/`](contexto/README.md).
4. **No pedirle que repita nada.** Se busca en los PR y en el historial; si falta, se pregunta una vez y se escribe (sección 6).
5. **Si dice "sigamos",** es la sección en la que vamos ([RELEVO](RELEVO.md), 2): primero lo que otra cuenta dejó a medias.

---

## 3. El camino de un cambio

| Paso | Qué se hace | Termina cuando | Detalle |
|---|---|---|---|
| 1. Entender | Qué quiere lograr, qué otra función toca y si hay una idea mejor | el usuario decidió | skill `triaje-tarea` |
| 2. Avisar | Rama, PR en borrador y bloque en el relevo, **antes** de programar | las otras lo ven | [RELEVO](RELEVO.md), sección 1 |
| 3. Diseñar | Solo si cambia lo que se ve: Claude Code muestra tres opciones y monta en el lienzo la que escoja | el usuario escogió | [DISENO](DISENO.md), secciones 7 y 8 |
| 4. Comparar | El diseño contra la app: qué contradice, qué falta, qué no se puede | las diferencias están decididas | el ADR, en "Lo que se apartó del lienzo" |
| 5. Mostrar | En el lienzo, cómo queda | dijo "aprobado" | abajo |
| 6. Programar | Una parte pequeña a la vez | se puede usar | [ARCHITECTURE](ARCHITECTURE.md) |
| 7. Probar | **Todo, ya aprobado:** en los tres niveles, con los casos extremos ([DISENO](DISENO.md), sección 6) y **como cualquier persona:** al azar, con errores absurdos y con discapacidad | las siete compuertas están en verde | [`contexto/niveles.md`](contexto/niveles.md) y [CONTRIBUTING](CONTRIBUTING.md) |
| 8. Publicar | Unir el PR a `main`: eso lo lleva a la app | Vercel terminó bien y salió del lienzo | [OPERACION](OPERACION.md) |
| 9. Cerrar | Documentos al día y bloque del relevo borrado | otra cuenta puede seguir sin preguntar | skill `cerrar-tarea` |

Un arreglo pequeño salta el paso 3; los documentos, también el 7.

**La regla estricta de todo diseño** (2026-12-29; [cómo](relevo/lienzo-al-dia.md)). **Ningún paso se salta ni se adelanta:**

1. **Una sola ventana por sección en el lienzo,** con su número y sin 1.1 ni 1.2. Adentro, cada función con su paso a paso y todos sus casos. Se llena usando la app de verdad: eso no son "las pruebas".
2. **Lo que falla o confunde va al final de su función,** en "Qué encontré", con su propuesta.
3. **Lo que se acuerda se aplica en esa misma pantalla, apenas lo escoge,** y se borra la de la app de hoy (2026-12-31). Sin versiones ni "antes". Desde ahí, toda muestra parte del lienzo.
4. **Mientras se diseña no se hacen las pruebas completas ni se publica,** salvo un error que dañe datos o dinero, o lo que el usuario pida publicar ya.
5. **Revisa con calma en el lienzo y dice cuándo aprueba,** por el número de la sección. **No se le pide el visto, ni con tarjeta** (2026-12-30). Se programa, se prueba todo, se publica y sale del lienzo. Si dice "publica", se aclara si habla del lienzo o de la app.

**Una sección a la vez, hasta que quede lista** (2026-12-28). Las cuatro cuentas, la misma, en el orden de [DISENO](DISENO.md), 7. Lo abierto en otra se termina; nada nuevo se abre, salvo un error que daña datos o una cifra de dinero, o un valor legal con fecha. Está lista cuando:

1. Se tocó **todo** lo de su tabla del [MAPA](MAPA.md), en los tres niveles y con los casos extremos.
2. Cada dato que anota se vio cambiar en las demás pantallas (MAPA, sección 10).
3. Quedó en su ficha, y el usuario recibió la lista de lo probado y lo que falló.
4. **El usuario aprobó todo y su página del lienzo quedó vacía.** Ahí se pasa a la siguiente.

**Nada queda desactualizado ni sobrando** (2026-12-28 y 29):

1. **Al cambiar algo,** en ese mismo cambio se corrige todo lo que hable de eso: otras pantallas, ayudas, privacidad y términos, README, documentos, relevo y lienzo. `pnpm run al-dia` dice qué leer.
2. **Lo que ya no se usa se elimina** (2026-12-30): regla, función, estilo, dibujo, texto y prueba. `pnpm run sin-uso` dice qué quedó suelto. Lo que otra pantalla o un dato guardado usa, no.
3. **Lo viejo que se encuentre se le dice sin que pregunte,** con su riesgo y su arreglo, aunque sea de otra tarea. Lo interno se corrige; lo demás espera su visto.

**Todo dato financiero, y cada frase que lo explica, es verídico** (Esteban, 2026-12-30). **Claude lo comprueba en la fuente oficial, aunque lo pida una de las cuatro.** Si no coincide, se dice. Vencido o sin confirmar texto y fecha, no se publica ([cómo](relevo/cobros-de-la-tarjeta.md)).

1. **Cambia rara vez, una o dos al año:** se pone, con su fecha. Si es de un banco (cuota de manejo), se sugiere y la persona confirma.
2. **Cambia seguido, y tocaría vigilarlo:** no se pone. Por API (dólar, interés máximo) o la persona lo escribe.
3. **Los tarifarios se revisan de noviembre a enero.** Esteban aprueba los valores nuevos.

**Ningún cambio vuelve lenta la app** (2026-12-28). Si `rendimiento.test.js` falla, se quita lo que sobra ([OPERACION](OPERACION.md), 4).

---

## 4. Quién hace qué

- **El usuario decide:** qué se hace y en qué orden, si un diseño queda aprobado, cambiar un ADR, borrar y unir a `main` (su visto lo incluye).
- **Claude hace sin preguntar:** ramas, commits, PR en borrador, pruebas, documentos y arreglar lo que rompió.

**Claude Code dibuja y programa** (Esteban, 2026-12-30; antes dibujaba Claude Design):

| Quién | De qué se encarga |
|---|---|
| **Claude Code** | Las opciones, el lienzo, la lógica, el código y las pruebas |
| **El usuario** | Escoge y aprueba. Dibuja a Tino |
| **Claude Design** | Solo cuando el usuario lo pida ([DISENO](DISENO.md), sección 7) |

- **Ninguna pantalla nueva se programa sin que la apruebe en el lienzo.** Mientras tanto se adelanta lo que no se ve.
- **Sin mostrar opciones:** un arreglo que deja la pantalla como fue aprobada.

---

## 5. Cómo se le habla al usuario

Norma completa: [CLAUDE.md](../CLAUDE.md), sección 2.

- Español sencillo, de tú, sin palabras técnicas. Primero el resultado.
- Lo que falló o no se probó, se dice.

**Cómo se le entrega algo**:

1. **Completo.** Antes de darle algo, Claude lo compara con [OBJETIVO](OBJETIVO.md) y [DISENO](DISENO.md) y le suma lo que falte.
2. **Listo para usar.** Un pedido para Claude Design va entero, con sus imágenes, para pegar una vez.
3. **Un paso a la vez.** Se le dice cuál le toca ahora; el siguiente, cuando termine ese.
4. **Solo se le pregunta lo que solo él decide:** escoger un diseño, borrar o cambiar una regla. Siempre con una recomendación. **Lo demás lo decide Claude y lo cuenta,** también los detalles de diseño y las palabras (2026-12-28).
5. **Un diseño se decide viéndolo** (2026-12-28): cómo está en el lienzo y **tres opciones,** con la recomendada marcada, en imágenes sin zoom y una muestra. **Al lado, la tarjeta para escoger,** nunca para aprobar.
6. **Si corrige algo, también en todo lo parecido.**

---

## 6. Lo importante queda como regla

**Lo que decide cualquiera de las cuatro personas vale para todas las cuentas** (2026-12-28). **Claude lo escribe como regla ese día, sin que se lo pidan** (Esteban, 2026-12-30). Es regla si sirve en otra pantalla o en otro chat; si no, va en APROBADO.

1. **Buscar si ya existe:** se corrige esa, no se suma otra. Corta, con quién y cuándo, donde dice la tabla.
2. **Llevarla a `main` ese día,** sola, en un PR de documentos, que se une sin preguntar: ya la decidió. Una que propone Claude espera su sí. En la rama de un diseño, las demás no la ven. `pnpm run relevo` avisa cuáles faltan.
3. **Si choca con otra,** vale la última que dijo una persona: la vieja se borra y se le dice. Si Claude encuentra dos que chocan y no es claro cuál vale, no escoge: se las muestra con su recomendación.
4. **Si no cabe,** se resume o su detalle va aparte. Nunca se borra una regla para que quepa otra.
5. **Decirle** qué regla quedó y dónde.

**Cuando aprueba, escoge o descarta algo** (cuándo: sección 8):

1. Una viñeta con fecha en su ventana de [APROBADO](APROBADO.md), con su estado y el "Sigue:" al día. Sin visto bueno: "Falta su visto".
2. La imagen que escogió, en `docs/aprobado/`, con datos inventados. La muestra para tocar, en `relevo/`.
3. Commit y `git push`. `pnpm run relevo` ya lo muestra, aunque el PR siga abierto.

Cada regla vive en **un solo lugar**:

| La regla es sobre... | Va en |
|---|---|
| lo que nunca se puede romper | [CLAUDE.md](../CLAUDE.md) |
| qué aprobó en una ventana | [APROBADO](APROBADO.md) |
| qué se busca, para qué sirve una sección o qué se descartó | [OBJETIVO](OBJETIVO.md) |
| cómo trabajamos | esta página |
| cómo se ve, habla o se comporta Finko | [DISENO](DISENO.md) |
| una sola sección | su ficha en [`contexto/`](contexto/README.md) |

El porqué, con lo descartado, va en un [ADR](DECISIONS/README.md).

---

## 7. Cómo se escribe un documento

1. Abrir con **"Para qué sirve este archivo"** en 2 a 4 viñetas.
2. Pasos en orden, numerados; elementos sueltos, viñetas; datos con columnas, tabla.
3. Párrafos de 3 líneas como máximo.
4. Con más de 5 secciones, un **"Contenido"** al principio.
5. La historia (qué cambió y cuándo) va al CHANGELOG, nunca al encabezado.

---

## 8. Que otra cuenta pueda seguir

Una sesión se queda sin uso **sin avisar**. **No se espera al final para guardar** (2026-12-30): se sube cada vez que el usuario escoge o cambia algo, y en cada avance.

**Mientras se trabaja**

1. **Nunca pasa media hora sin subir**:
   ```bash
   FK_AVANCE=1 git commit -m "wip(sección): qué ya funciona" -m "Sigue: archivo, función y qué falta" && git push
   ```
   Sin el "Sigue:" no deja guardar. Pide solo las pruebas de lo que se tocó y no sirve en `main`.
2. En el [RELEVO](RELEVO.md): lo decidido, lo que se espera y lo no probado.
3. **La copia de prueba** de Vercel gasta el cupo del día. Solo si el usuario va a mirar algo, se agrega `"<tu rama>": true` en `deploymentEnabled`, en `vercel.json`, y se quita antes de unir.

**Cada hilo, una sola cosa** (Esteban, 2026-12-31): su título dice cuál. Lo de otro tema va al hilo que lo lleva o a uno nuevo.

**Un hilo abierto es algo pendiente** (2026-12-30). Se deja solo si se trabaja en él o espera una fecha, como el IPC. Lo demás se anota en el RELEVO y se cierra.

**Dos cuentas, en el mismo apartado, sí; en el mismo diseño, no** (2026-12-30). Si las dos llevan lo mismo, se para y **se le avisa al usuario**.

**Para seguir lo que dejó otra cuenta**

1. `pnpm run relevo <número del PR>`: en qué iba, sus avances, sus archivos y cómo traerlo. Se sigue desde su "Sigue:", con sus decisiones: **no se rediseña ni se empieza de cero**.
2. Traer su rama a la propia: `git fetch origin <su-rama> && git merge --no-edit FETCH_HEAD`
3. Abrir un PR en borrador que diga "Continúa el #N" y poner la rama nueva en el bloque. Cuando el nuevo se une, se cierra el anterior.
4. **¿Ya paró?** Con más de **24 horas** sin subir nada, está libre: se sigue sin preguntar. Antes, solo si el usuario lo pide. Si espera algo del usuario, se le recuerda.
