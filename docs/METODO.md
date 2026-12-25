# Cómo trabajamos - Finko

> Este archivo responde **una sola pregunta: cómo se lleva un pedido desde el chat hasta la app.** Es igual para las dos cuentas.
> NO contiene: qué se busca y qué ya se decidió ([OBJETIVO](OBJETIVO.md)), qué se está haciendo ahora ([RELEVO](RELEVO.md)), cómo se ve la app ([DISENO](DISENO.md)), las reglas del código ([CLAUDE.md](../CLAUDE.md)) ni los comandos ([README](../README.md)). Techo: 9 KB.
> Revisado: 2026-12-25.

---

## 1. Las cuatro páginas que comparten las dos cuentas

| Página | Qué responde | Cada cuánto cambia |
|---|---|---|
| [**OBJETIVO**](OBJETIVO.md) | Qué se busca, para qué sirve cada sección, qué se aprobó y qué se descartó | cuando el usuario decide algo |
| **METODO** (esta) | Cómo trabajamos | casi nunca |
| [**DISENO**](DISENO.md) | Cómo se ve, habla y se comporta Finko | cuando se aprueba un diseño |
| [**RELEVO**](RELEVO.md) | Qué está haciendo cada cuenta y qué falta | todos los días |

---

## 2. Al abrir una sesión

1. Leer [RELEVO](RELEVO.md) en `main` y los PR abiertos: qué hace la otra cuenta y qué quedó a medias.
2. Leer [OBJETIVO](OBJETIVO.md) y esta página. Si la tarea cambia lo que se ve, también [DISENO](DISENO.md) y las [capturas](capturas/README.md).
3. Leer la ficha de la sección en [`contexto/`](contexto/README.md).
4. **No pedirle al usuario que repita nada:** ni qué es Finko, ni cómo trabajamos, ni en qué quedó algo. Si no está escrito, se busca en los PR y en el historial. Si de verdad falta, se pregunta una vez y se escribe donde dice la sección 6.
5. **Si dice "sigamos",** este es el orden: lo que quedó a medias ([RELEVO](RELEVO.md), sección 2), lo aprobado que falta en la app, el siguiente pedido de Claude Design (sección 3) y la tarjeta más alta de [BOARD](BOARD.md) que no dependa de nada.

---

## 3. El camino de un cambio

| Paso | Qué se hace | Termina cuando | Detalle |
|---|---|---|---|
| 1. Entender | Qué quiere lograr la persona, qué otra función toca y si hay una idea mejor | el usuario decidió | skill `triaje-tarea` |
| 2. Avisar | Rama, PR en borrador y bloque en el relevo, **antes** de programar | la otra cuenta lo puede ver | [RELEVO](RELEVO.md), sección 1 |
| 3. Diseñar | Solo si cambia lo que se ve: se escribe el pedido, el usuario lo pega en Claude Design y lo revisa | el usuario aprobó el diseño | [DISENO](DISENO.md), secciones 7 y 8 |
| 4. Comparar | El diseño contra la app: qué contradice, qué dato falta, qué no se puede cumplir | las diferencias están escritas y decididas | el ADR, en "Lo que se apartó del lienzo" |
| 5. Programar | Una parte pequeña a la vez, cada una completa | se puede usar en la app | [ARCHITECTURE](ARCHITECTURE.md) |
| 6. Probar | Varias veces, en Principiante, Intermedio y Avanzado, y con los casos extremos ([DISENO](DISENO.md), sección 6) | las seis compuertas están en verde | [`contexto/niveles.md`](contexto/niveles.md) y [CONTRIBUTING](CONTRIBUTING.md) |
| 7. Mostrar | Decirle al usuario qué cambió, cómo verlo paso a paso y qué no se alcanzó | dio el visto bueno | [CLAUDE.md](../CLAUDE.md), sección 2 |
| 8. Publicar | Unir el PR a `main`: eso lo lleva a la app | Vercel terminó bien | [OPERACION](OPERACION.md) |
| 9. Cerrar | Documentos al día y bloque del relevo borrado | la otra cuenta puede seguir sin preguntar | skill `cerrar-tarea` |

Un arreglo pequeño no necesita el paso 3, y uno de solo documentación tampoco el 6. Ningún otro se salta.

**El diseño y la app van a la par** (regla del usuario, 2026-12-25):

1. **Una ventana a la vez:** se dibuja, se aprueba, se programa, se prueba y se publica. Mientras Claude Design dibuja una, se programa la anterior. Hasta publicar esa, no se pide otra ni se adelanta su texto.
2. **Un cambio pequeño no espera su ventana:** boceto, copia de prueba y a la app.
3. **Claude Design se entera:** lo que cambió en la app por fuera del lienzo se le pasa en un texto corto, con capturas de la app publicada, antes de pedirle otra ventana.

---

## 4. Quién hace qué

- **El usuario decide:** qué se hace y en qué orden, si un diseño queda aprobado, cambiar algo ya decidido (un ADR), borrar y unir a `main`.
- **Claude hace sin preguntar:** ramas, commits, PR en borrador, pruebas, arreglos de lo que él mismo rompió y documentos.
- **Una duda que no frena:** se sigue con lo recomendado y se dice. Solo se espera respuesta si no se puede deshacer.

**Claude Design dibuja y Claude Code programa** (regla del usuario, 2026-12-24):

| Quién | De qué se encarga |
|---|---|
| **Claude Design** | Pantallas, textos, estilos, íconos, estados, movimientos y la forma de usarlo |
| **Claude Code** | Toda la lógica y el código: datos, cálculos, eventos, guardado y pruebas. También escribe los pedidos para Claude Design |
| **El usuario** | Pega el pedido, lo revisa y lo aprueba. Dibuja a Tino |

- **Claude Code no inventa pantallas.** Si falta un dibujo, escribe el pedido ([DISENO](DISENO.md), sección 7) y adelanta lo que no se ve.
- **Sin pedido:** un arreglo que deja la pantalla como fue aprobada (algo que no cabe, un color que no se lee, una palabra mal escrita).

---

## 5. Cómo se le habla al usuario

La norma completa está en [CLAUDE.md](../CLAUDE.md), sección 2. Lo que más importa:

- Español sencillo, de tú, sin palabras técnicas. Primero el resultado y después el detalle.
- Listas, números y tablas cortas en vez de párrafos largos. También en los documentos.

**Cómo se le entrega algo**:

1. **Completo.** Antes de darle un texto, un diseño o un cambio, Claude lo compara con [OBJETIVO](OBJETIVO.md) y [DISENO](DISENO.md) y le suma lo que falte. Él no tiene que decir "agrégale esto".
2. **Listo para usar.** Un pedido para Claude Design se entrega entero, para copiar y pegar una sola vez, con las imágenes que necesite.
3. **Un paso a la vez.** Se le dice cuál es el único paso que le toca ahora. El siguiente llega cuando termine ese.
4. **Solo se le pregunta lo que solo él decide:** aprobar un diseño, publicar, borrar o cambiar una regla. Siempre con una recomendación. Lo demás lo decide Claude y lo cuenta.
5. **Si corrige algo, se corrige en todo lo parecido** y se escribe la regla ese mismo día, para que no lo tenga que decir dos veces.

---

## 6. Dónde se escribe una regla nueva

Una regla vive en **un solo lugar**. Los demás la enlazan.

| La regla es sobre... | Va en |
|---|---|
| lo que nunca se puede romper | [CLAUDE.md](../CLAUDE.md) |
| qué se busca, para qué sirve una sección o qué se descartó | [OBJETIVO](OBJETIVO.md) |
| cómo trabajamos | esta página |
| cómo se ve, habla o se comporta Finko | [DISENO](DISENO.md) |
| una sola sección | su ficha en [`contexto/`](contexto/README.md) |
| algo que el usuario decidió hoy y todavía no tiene lugar | [RELEVO](RELEVO.md), sección 4 |

El porqué de una decisión con alternativas descartadas va en un [ADR](DECISIONS/README.md).

---

## 7. Cómo se escribe un documento

Para que cualquier persona lo entienda de un vistazo (ORD.2):

1. Abrir con **"Para qué sirve este archivo"** en 2 a 4 viñetas.
2. Pasos en orden: lista numerada. Elementos sueltos: viñetas. Datos con columnas: tabla.
3. Párrafos de 3 líneas como máximo; lo que pase de ahí se parte en viñetas.
4. Con más de 5 secciones, una lista **"Contenido"** al principio.
5. La historia (qué cambió y cuándo) va al CHANGELOG, nunca al encabezado.

ADR, CHANGELOG y fichas de contexto conservan su plantilla.

---

## 8. Que la otra cuenta pueda seguir

Una sesión se puede quedar sin uso a mitad de una tarea. **Lo que no está en GitHub se pierde.**

**Mientras se trabaja**

1. Cada parte que ya funciona se sube, aunque la tarea no haya terminado:
   ```bash
   FK_AVANCE=1 git commit -m "wip(sección): qué ya funciona" && git push
   ```
   Se guarda sin esperar las pruebas del navegador (las rápidas de lo que se tocó, sí). No sirve en `main`, y el commit que cierra la tarea las pide todas. En una copia nueva, antes: `pnpm run hooks:on`.
2. En el mismo momento, el bloque del [RELEVO](RELEVO.md) dice **el siguiente paso exacto**, con archivo y función, y la fecha con la hora.
3. **La copia de prueba,** el enlace de Vercel para ver un cambio, no se crea sola: gastaba el cupo del día para publicar. Si el usuario va a mirar algo, en `vercel.json`, dentro de `deploymentEnabled`, se agrega `"<tu rama>": true` y se sube. Se quita cuando ya lo miró, siempre antes de unir (regla del usuario, 2026-12-24).

**Para seguir lo que dejó la otra cuenta**

1. Leer su bloque y su PR. Se sigue desde su siguiente paso, con sus decisiones: **no se rediseña ni se empieza de cero**.
2. Traer su rama a la propia y subirla:
   ```bash
   git fetch origin <su-rama> && git merge --no-edit FETCH_HEAD
   ```
3. Abrir un PR en borrador que diga "Continúa el #N" y poner la rama nueva en el bloque. El PR anterior lo cierra el usuario, o Claude si él lo pide.
4. **¿Ya paró?** Se toma si el usuario lo pide o dice que esa cuenta se quedó sin uso. Si solo parece quieta, se le pregunta a él. Lo que no alcanzó a subir se perdió: se sigue desde lo último de su rama.
