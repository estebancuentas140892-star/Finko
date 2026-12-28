# Relevo - Finko

> Este archivo responde **una sola pregunta: qué está haciendo cada cuenta y qué se acordó fuera del repositorio.**
> Se trabaja desde cuatro cuentas de Claude: Esteban, Astrid, Carlos Mario y Linay. **Lo que no queda acá, las demás no lo saben.**
> Qué se busca está en [OBJETIVO](OBJETIVO.md); cómo trabajamos, en [METODO](METODO.md); cómo se diseña, en [DISENO](DISENO.md).
> NO contiene: tareas sin empezar ([BOARD](BOARD.md)), tareas cerradas ([CHANGELOG](CHANGELOG.md)) ni el porqué de una decisión ([DECISIONS](DECISIONS/README.md)). Techo: 10 KB.
> Revisado: 2026-12-28.

---

## 1. Cómo se usa

### Al empezar

1. Correr `pnpm run relevo`: lee este archivo en `main` y en la rama de cada PR abierto. Con el número de un PR, dice cómo seguirlo.
2. **Si otra cuenta ya tiene ese frente, no se hace:** se le dice al usuario en qué va.
3. Si está libre, escribir su bloque en la sección 2 y abrir **el PR en borrador antes de programar**. Ese PR es el aviso. El bloque dice:
   - **Rama,** PR, cuenta y última subida, con hora. **Qué es,** en una línea.
   - **Ya funciona:** lo que está subido y probado.
   - **Siguiente paso:** uno, exacto. **Sin probar** y **lo que se espera,** si hay.
4. **Número de ADR:** el siguiente libre entre `main`, este archivo y los títulos de los PR abiertos. Se anota en el bloque y en el título del PR.
5. **Versión del SW:** se toma al unir: la siguiente a la de `main`.

### Al pedirle algo a Claude Design

1. Escribirlo como dice [DISENO](DISENO.md), sección 7. Guardar el texto completo en [`relevo/`](relevo/) **antes** de pegarlo, y anotarlo en la sección 3.
2. Mover su estado: `por pegar`, `pedido`, `dibujado`, `aprobado`, `en la app`. Solo el usuario aprueba.
3. **Dibujar en el lienzo, una cuenta a la vez:** la que figura en la sección 3. Si otra lo necesita, se lo dice al usuario. **"Hoy" no espera turno:** la cambia quien publica, solo la de su ventana ([cómo](relevo/lienzo-al-dia.md)).
4. En cada página, **"Cambios" es del usuario:** se lee y nadie la borra ([cómo](relevo/cambios-en-el-lienzo.md)). Todo pedido termina igual: "Actualiza la página Contexto con lo que quedó dibujado, lo aprobado y lo que falta".
5. Con el diseño en la app y su ADR escrito, se borran el texto y su fila.

### Al terminar o hacer una pausa

- **Terminado:** si cambió lo que se ve, su ventana queda al día en el lienzo ([cómo](relevo/lienzo-al-dia.md)). Después se borra el bloque. La historia va al CHANGELOG (skill `cerrar-tarea`).
- **A medias:** se sube todo a la rama y el bloque queda al día. Cómo guardar un avance y seguir el de otra: [METODO](METODO.md), sección 8.
- **Lo que el usuario decidió en el chat** se anota en la sección 4, con fecha, el mismo día.

### Qué no va acá

El repositorio es **público**. Nada de correos, claves, cifras reales de nadie, chats pegados ni enlaces con `sk=`.

---

## 2. Frentes abiertos

**Vamos en:** Primera impresión. Las cuatro cuentas trabajan en esta hasta que el usuario diga que quedó satisfecho ([METODO](METODO.md), sección 3). Sigue Inicio.

### Los valores legales de 2027 (cuenta de Astrid)
- En la app: salario y auxilio, cotejados con su decreto firmado (PR 242). Tarjeta E.2-2027.
- **Siguiente paso:** la UVT de `LEGAL_POR_ANIO[2027]`, cuando salga la resolución de la DIAN; cerca del 8 de enero, el IPC. Va en un PR nuevo.

### El lienzo, igual a la app (cuenta de Carlos Mario)
- **Rama:** `claude/project-thread-9fkvli`, PR 249. 2026-12-28, 3:50 p. m.
- **Ya está:** el lienzo con solo Primera impresión, como está hoy, y diez sugerencias ([cómo](relevo/lienzo-al-dia.md)). Seis salen del PR 246 (Astrid).
- **Se espera:** que el usuario escoja las sugerencias 7 a 10 y diga si se unen el 246 y el 249.
- **Siguiente paso:** al unir el 246, pasar sus seis a "Hoy".

### Los otros dos casos de Inicio (cuenta de Astrid)
- "¿Todavía tienes eso?" y "¿Gastaste algo hoy?" (ASP.3) ya están programados: se traen del commit `feda4f04` cuando toque Inicio.

### Las ventanas de consejos (cuenta de Linay)
- En la app: las siete (ADR 374) y Registrar sin deslizar (ADR 375).
- **Siguiente paso:** lo que obliga a deslizar, una ventana a la vez y con muestra: los filtros de Movimientos.

### Fijos y los bancos para escoger (cuenta de Esteban)
- **Rama:** `claude/project-thread-lug3ai`, ADR 312 y 315. 2026-12-25, 9:30 p. m.
- **Ya funciona, sin subir:** Fijos, y los bancos con Mercado Pago
- **Siguiente paso:** pasar todas las pruebas de Fijos y publicarlo; después, los bancos

### La factura de papel térmico (cuenta de Linay)
- Rama `claude/project-thread-jwwf7v`, ADR 347 y 366: el papel se queda, llenar sobre él lo cambia el 381. Por probar, ya en la app: hablar (338), Registrar (324), Día a día (327).

### Llenar fácil y la factura al final (cuenta de Astrid)
- **Rama:** `claude/project-thread-8t1vrg`, PR 250, ADR 381. 2026-12-28, 4:35 p. m.
- **Aprobado por Astrid:** se responden tres preguntas y la factura sale al aprobar, con sello. **Reemplaza llenar sobre el papel** (347 D2 y 366, de la cuenta de Linay): eso ya no se mejora.
- **Se espera:** que escoja el aspecto de los cuadros: 1, 2 o 3 (ADR 381, D15). El + va por pasos: qué, cómo y formulario.
- **Siguiente paso:** la parte 1 del [plan](relevo/factura-al-final/README.md), en el turno de Registrar y con el PR 243 en `main`.

### Tino en cada espacio (cuenta de Linay)
- 18 dibujos en la app ([339](DECISIONS/339-un-tino-para-cada-categoria.md)). Rama `claude/project-thread-51zl17`.
- **Se espera:** [los otros 11](relevo/dibujos-de-tino.md).

### Los íconos propios (cuenta de Linay)
- En la app (ADR 353). Rama: `claude/project-thread-dy57rf`. [Plan](relevo/iconos-propios.md). En curso: colores (ADR 365).
- **Se espera:** Antojos, Familia, Otros y el de Más. **Para el PR 150:** ver ese plan.

### Los prompts para Claude Design (cuenta de Esteban)
- **Rama:** `claude/project-thread-s4jpk7`. Lo que siga va en un PR nuevo.
- **Ya está:** los diez, las imágenes de la app en los tres niveles y el estilo aprobado.
- **En pausa:** el 1 ya no se pega. Los demás se ajustan cuando le toque a su ventana.
- **Las imágenes** las tiene Esteban, no el repositorio. Una por ventana; al publicarla, se rehace la suya.

---

## 3. Claude Design

**Lienzo:** ["Finko · Rediseño"](https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp). La página "Contexto" es la copia de [DISENO](DISENO.md) que lee Claude Design. **Lo tiene:** la cuenta de Carlos Mario, desde el 2026-12-28 (antes, la de Esteban).

**El estilo aprobado el 2026-12-24** nació en ["Finko · Tres diseños"](https://claude.ai/artifact/L6xhgqnbANG678imEM2R1S), que queda de referencia. Qué se aprobó: [`tres-disenos.md`](relevo/tres-disenos.md). Cómo se ve: [`estilo/`](relevo/estilo/README.md). Todo se dibuja con él en "Finko · Rediseño". **Desde el 2026-12-28 cada ventana se vuelve a crear en su turno:** los pedidos de abajo esperan a que llegue la suya.

| Orden | Pedido | Estado | Texto |
|---|---|---|---|
| 1 | El lienzo ordenado como la app | no se pega: lo reemplazó el lienzo nuevo | [`correcciones-del-lienzo.md`](relevo/correcciones-del-lienzo.md) |
| 1b | Fijos en dos cuadros (cuenta de Linay) | pedido el 2026-12-27 | [`fijos-correcciones.md`](relevo/fijos-correcciones.md) |
| 2 | Tarjeta de crédito como medio de pago | por pegar, en su turno | [`tarjeta-de-credito.md`](relevo/tarjeta-de-credito.md) |
| 3 | Ahorro (ventanas 8 a 11) | por pegar, en su turno | [`ahorro.md`](relevo/ahorro.md) |
| 4 | Mis cuentas (13) | por pegar, después del 2 | [`mis-cuentas.md`](relevo/mis-cuentas.md) |
| 5 | Movimientos (14) | por pegar, después del 2 | [`movimientos.md`](relevo/movimientos.md) |
| 6 | Me deben (15) | por pegar, en su turno | [`me-deben.md`](relevo/me-deben.md) |
| 7 | Calendario (16) | por pegar, en su turno | [`calendario.md`](relevo/calendario.md) |
| 8 | Análisis, con las estadísticas de Avanzado (17) | por pegar, en su turno | [`analisis.md`](relevo/analisis.md) |
| 9 | Ajustes (18) | por pegar, en su turno | [`ajustes.md`](relevo/ajustes.md) |
| 10 | Adjuntar la foto o el documento (MEJ.7) | por pegar, después del 4 | [`adjuntos.md`](relevo/adjuntos.md) |

---

## 4. Decidido en el chat hace poco

- **2026-12-28, todo diseño se muestra con la app de hoy y tres opciones, en imágenes que se lean sin zoom** ([METODO](METODO.md), sección 5). **Y todo se usa con una sola mano** ([DISENO](DISENO.md), sección 6).
- **2026-12-28, el lienzo muestra la app como está hoy,** una ventana a la vez, y las sugerencias van aparte, con hoy y el cambio. Quien implementa un diseño lo actualiza ahí ([cómo](relevo/lienzo-al-dia.md)). Se prueba como quien menos sabe usar un celular.
- **2026-12-28, seis reglas para las cuatro cuentas** ([METODO](METODO.md), secciones 3, 5, 6 y 8): una sección a la vez, lo que se quita se va completo, lo que alguien decide vale para todos, cualquiera sigue lo de otra, Claude decide los detalles y todo texto se entiende en su nivel, y el [mapa](MAPA.md) en vez de recorrer el código. Nada se pega en los proyectos: Claude las lee de acá.
- **2026-12-27, cada cuenta y tarjeta, con los colores de su banco** ([ADR 372](DECISIONS/372-tarjetas-con-el-aspecto-de-su-banco.md)). Falta su visto.
- **2026-12-27, una compra a cuotas va en Deudas,** nunca en Fijos. **Los cuadros van al borde de la portada; barra, de metal.** [Lo demás que escogió](relevo/fijos-correcciones.md).
- **2026-12-25, un apartado a la vez.** Se publica antes de abrir el siguiente, y el usuario lo mira en la app: no quiere copia de prueba.
- **2026-12-25, lo que se diseña y lo que se programa van a la par.** Lo aprobado en un dibujo se prueba y se publica, una ventana a la vez. Si la app queda distinta al dibujo, Claude Design se entera antes de seguir.
- **2026-12-24, solo se programa lo que Claude Design ya terminó.** Lo aprobado en un boceto (las casillas de marcar, los logos en cuadrícula, el teclado con cuentas) espera a que su ventana quede dibujada.
- **2026-12-23, de la revisión como tres personas, primero los errores pequeños** ([ADR 295](DECISIONS/295-errores-pequenos-de-la-revision.md)). Lo demás (contar hasta el próximo sueldo, Metas y Reservas como el Fondo) se decide después.
- **2026-12-23, qué espera el usuario de cada nivel.** Principiante: guía, consejos y pistas. Intermedio: cosas como los pagos en dólares. Avanzado: estadísticas, análisis e inversión. La app se apartaba en dos puntos, y el usuario decidió:
  1. Pagar en otra moneda sale desde Intermedio; en Principiante, solo a quien ya la usa.
  2. Avanzado tendrá sus estadísticas detalladas (NIV.3 y NIV.4), sin quitarle nada a Intermedio, que conserva inversión y el análisis completo. La lista y guardar cada mes desde ya: aprobadas el 2026-12-24.
