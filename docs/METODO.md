# Cómo trabajamos - Finko

> Este archivo responde **una sola pregunta: cómo se lleva un pedido desde el chat hasta la app.** Es igual para las cuatro cuentas.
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

[`CLAUDE.md`](../CLAUDE.md) se abre solo en cada sesión y trae las cinco. **Al usuario no se le pide pegar reglas en ningún proyecto:** viven acá, y mandan estas.

---

## 2. Al abrir una sesión

1. Correr **`pnpm run relevo`**: en qué sección vamos, qué hace cada cuenta, qué quedó a medias y qué se cruza.
2. Leer [OBJETIVO](OBJETIVO.md), la ventana en [APROBADO](APROBADO.md) y esta página. Si la tarea cambia lo que se ve, también [DISENO](DISENO.md) y las [capturas](capturas/README.md).
3. Buscar la pantalla en el [**MAPA**](MAPA.md): qué tiene y en qué archivo está cada pieza. Después, su ficha en [`contexto/`](contexto/README.md). **No se recorre el código para entender la app.**
4. **No pedirle al usuario que repita nada:** ni qué es Finko, ni cómo trabajamos, ni en qué quedó algo. Si no está escrito, se busca en los PR y en el historial; si falta, se pregunta una vez y se escribe (sección 6).
5. **Si dice "sigamos",** se sigue con la sección en la que vamos ([RELEVO](RELEVO.md), sección 2): primero lo que otra cuenta dejó a medias en ella.

---

## 3. El camino de un cambio

| Paso | Qué se hace | Termina cuando | Detalle |
|---|---|---|---|
| 1. Entender | Qué quiere lograr la persona, qué otra función toca y si hay una idea mejor | el usuario decidió | skill `triaje-tarea` |
| 2. Avisar | Rama, PR en borrador y bloque en el relevo, **antes** de programar | las otras cuentas lo pueden ver | [RELEVO](RELEVO.md), sección 1 |
| 3. Diseñar | Solo si cambia lo que se ve: se escribe el pedido, el usuario lo pega en Claude Design y lo revisa | el usuario aprobó el diseño | [DISENO](DISENO.md), secciones 7 y 8 |
| 4. Comparar | El diseño contra la app: qué contradice, qué dato falta, qué no se puede cumplir | las diferencias están escritas y decididas | el ADR, en "Lo que se apartó del lienzo" |
| 5. Programar | Una parte pequeña a la vez, con las pruebas rápidas de lo que se tocó | se puede usar en la app | [ARCHITECTURE](ARCHITECTURE.md) |
| 6. Mostrar | En el lienzo, cómo quedó. Se corrige hasta que le guste | aprobó el cuadro | abajo |
| 7. Probar | **Todo, una vez aprobado:** en los tres niveles, con los casos extremos ([DISENO](DISENO.md), sección 6) y **como cualquier persona:** al azar, con errores absurdos y con discapacidad | las siete compuertas están en verde | [`contexto/niveles.md`](contexto/niveles.md) y [CONTRIBUTING](CONTRIBUTING.md) |
| 8. Publicar | Unir el PR a `main`: eso lo lleva a la app. El lienzo ya muestra lo aprobado ([cómo](relevo/lienzo-al-dia.md)) | Vercel terminó bien y el lienzo muestra lo mismo | [OPERACION](OPERACION.md) |
| 9. Cerrar | Documentos al día y bloque del relevo borrado | otra cuenta puede seguir sin preguntar | skill `cerrar-tarea` |

Un arreglo pequeño no necesita el paso 3; uno de solo documentos, tampoco el 7.

**La forma de trabajar, con el lienzo** (regla del usuario, 2026-12-29, igual para las cuatro cuentas; [cómo](relevo/lienzo-al-dia.md)):

1. **Al abrir una sección,** **todo su recorrido** va al lienzo, como lo haría cualquiera: qué pasa con cada botón, al deslizar, volver, dejar vacío o escribir mal. Lo que falle, en "Errores".
2. Claude muestra propuestas hasta que el usuario acepte una, **solo cómo se ve: sin pruebas ni publicar.** Aceptar no es aprobar.
3. La aceptada va al lienzo **en ese momento,** en vez de la anterior.
4. El usuario lo revisa ahí y **aprueba por número de cuadro.** Ese es el visto bueno.
5. **Ahí sí** se prueba todo y se publica, sin esperar el resto de la ventana. Lo que se encuentre va a "Errores", con propuesta. Antes solo se arregla lo que dañe datos o dinero, o no deje seguir.
6. Lo aprobado y publicado sale del lienzo.

**Una sección a la vez, hasta que quede lista** (regla del usuario, 2026-12-28). Las cuatro cuentas diseñan la misma, en el orden de [DISENO](DISENO.md), sección 7. Lo ya abierto en otra se termina; nada nuevo se abre, salvo un error que daña datos o un valor legal con fecha. Está lista cuando:

1. Se tocó **todo** lo de su tabla del [MAPA](MAPA.md), hasta lo más mínimo: cada botón, campo, ventana y mensaje, en los tres niveles y con los casos extremos.
2. Cada dato que anota se vio cambiar en las demás pantallas (MAPA, sección 10).
3. Lo que hace quedó en su ficha, y el usuario recibió la lista de lo probado y lo que falló.
4. **El usuario aprobó todo y su página del lienzo quedó vacía.** Ahí se pasa a la siguiente.

**Cada apartado tiene lo suyo** (regla del usuario, 2026-12-29). Antes de llevar un color, un ícono o un botón de un lugar a otro, se mira en [OBJETIVO](OBJETIVO.md) para qué sirve ese lugar y si ahí significa lo mismo.

**Al quitar algo, se va también lo que tenía detrás** (regla del usuario, 2026-12-28): su función, estilo, dibujo, texto y prueba, en ese mismo cambio. `pnpm run sin-uso` dice qué quedó suelto. Lo que otra pantalla usa no se borra.

**Ningún cambio vuelve lenta la app** (regla del usuario, 2026-12-28). Si `rendimiento.test.js` falla, primero se quita lo que sobra ([OPERACION](OPERACION.md), sección 4).

---

## 4. Quién hace qué

- **El usuario decide:** qué se hace y en qué orden, si un diseño queda aprobado, cambiar algo ya decidido (un ADR), borrar y unir a `main` (su visto bueno lo incluye).
- **Claude hace sin preguntar:** ramas, commits, PR en borrador, pruebas, arreglos de lo que él mismo rompió y documentos.
- **Una duda que no frena:** se sigue con lo recomendado y se dice.

**Claude Design dibuja y Claude Code programa** (regla del usuario, 2026-12-24):

| Quién | De qué se encarga |
|---|---|
| **Claude Design** | Toda la parte gráfica: pantallas, textos, estilos, íconos, estados, movimientos y la forma de usarlo |
| **Claude Code** | Toda la lógica y el código: datos, cálculos, eventos, guardado y pruebas. También escribe los pedidos para Claude Design |
| **El usuario** | Pega el pedido, lo revisa y lo aprueba. Dibuja a Tino |

- **Claude Code no inventa pantallas.** Si falta un dibujo, escribe el pedido ([DISENO](DISENO.md), sección 7) y adelanta lo que no se ve.
- **Sin pedido:** un arreglo que deja la pantalla como fue aprobada (algo que no cabe, un color que no se lee, una palabra mal escrita).
- Una tarea que cambia la experiencia y la lógica pasa por los dos: primero el dibujo aprobado, después el código.

---

## 5. Cómo se le habla al usuario

La norma completa está en [CLAUDE.md](../CLAUDE.md), sección 2. Lo que más importa:

- Español sencillo, de tú, sin palabras técnicas. Primero el resultado y después el detalle.
- Listas, números y tablas cortas en vez de párrafos largos. También en los documentos.
- Si algo falló, no se probó o quedó por fuera, se dice.

**Cómo se le entrega algo** (regla del usuario, 2026-12-24: explicar todo otra vez es lo que quiere evitar):

1. **Completo.** Antes de darle un texto, un diseño o un cambio, Claude lo compara con [OBJETIVO](OBJETIVO.md) y [DISENO](DISENO.md) y le suma lo que falte.
2. **Listo para usar.** Un pedido para Claude Design se entrega entero, para copiar y pegar una sola vez, con las imágenes que necesite.
3. **Un paso a la vez.** Se le dice cuál es el único paso que le toca ahora. El siguiente llega cuando termine ese.
4. **Solo se le pregunta lo que solo él decide:** aprobar un diseño, borrar o cambiar una regla. Siempre con una recomendación. **Lo demás lo decide Claude y lo cuenta,** también los detalles de diseño y las palabras: lo mejor para la app y para quien la usa (regla del usuario, 2026-12-28).
5. **Un diseño se decide viéndolo** (regla del usuario, 2026-12-28): la app de hoy y **tres opciones,** con la recomendada marcada, en imágenes sin zoom y una muestra. **Al lado, la tarjeta para escoger.** **Todo ícono nuevo, antes de ir en una pantalla,** en una página con varias ideas, en grande y a su tamaño, y "Seguir buscando" (Carlos Mario, 2026-12-30).
6. **Si corrige algo, se corrige en todo lo parecido** y se escribe la regla ese mismo día, para que no lo tenga que decir dos veces.

---

## 6. Dónde se escribe una regla nueva

**Lo que cualquiera de las cuatro personas decide en su chat vale para todas las cuentas** (regla del usuario, 2026-12-28: "ser todos en 1"). Si contradice otra regla, vale la última y se le dice.

**Cuando aprueba, escoge o descarta algo, se guarda en ese momento** (2026-12-28).

1. Una viñeta con fecha en su ventana de [APROBADO](APROBADO.md), con su estado y el "Sigue:" al día. Sin visto bueno: "Falta su visto".
2. La imagen que escogió, en `docs/aprobado/`, con datos inventados. La muestra para tocar, en `relevo/`.
3. Commit y `git push`. `pnpm run relevo` ya lo muestra, aunque el PR siga abierto.
4. **Se monta en la app de una vez** (sección 3).
5. Con su visto bueno, un PR de solo documentos se une sin preguntar.

Una regla vive en **un solo lugar**. Los demás la enlazan.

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

Para que cualquier persona lo entienda de un vistazo (ORD.2):

1. Abrir con **"Para qué sirve este archivo"** en 2 a 4 viñetas.
2. Pasos en orden: lista numerada. Elementos sueltos: viñetas. Datos con columnas: tabla.
3. Párrafos de 3 líneas como máximo; lo que pase de ahí se parte en viñetas.
4. Con más de 5 secciones, una lista **"Contenido"** al principio.
5. La historia (qué cambió y cuándo) va al CHANGELOG, nunca al encabezado.

ADR, CHANGELOG y fichas de contexto conservan su plantilla.

---

## 8. Que otra cuenta pueda seguir

Una sesión se queda sin uso **sin avisar**: lo último que subió es todo lo que dejó.

**Mientras se trabaja**

1. Se sube cada parte que ya funciona, y **nunca pasa media hora sin subir**, aunque esté a medias:
   ```bash
   FK_AVANCE=1 git commit -m "wip(sección): qué ya funciona" -m "Sigue: archivo, función y qué falta" && git push
   ```
   Sin el "Sigue:" no deja guardar. No espera las pruebas del navegador (las rápidas de lo que se tocó, sí) ni sirve en `main`; el commit que cierra la tarea las pide todas.
2. El bloque del [RELEVO](RELEVO.md) dice lo que no cabe ahí: lo decidido, lo que se espera y lo que falta probar.
3. **La copia de prueba** de Vercel no se crea sola: gasta el cupo del día. Si el usuario va a mirar algo, en `vercel.json`, dentro de `deploymentEnabled`, se agrega `"<tu rama>": true`. Se quita antes de unir.

**Para seguir lo que dejó otra cuenta**

1. `pnpm run relevo <número del PR>`: en qué iba, sus avances, sus archivos y cómo traerlo. Se sigue desde su "Sigue:", con sus decisiones: **no se rediseña ni se empieza de cero**.
2. Traer su rama a la propia: `git fetch origin <su-rama> && git merge --no-edit FETCH_HEAD`
3. Abrir un PR en borrador que diga "Continúa el #N" y poner la rama nueva en el bloque. Cuando el nuevo se une, se cierra el anterior.
4. **¿Ya paró?** Con más de **24 horas** sin subir nada, está libre: se sigue sin preguntar. Antes, solo si el usuario lo pide o dice que esa cuenta se quedó sin uso. Si espera algo del usuario, se le recuerda.
