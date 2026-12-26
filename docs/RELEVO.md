# Relevo - Finko

> Este archivo responde **una sola pregunta: qué está haciendo cada cuenta y qué se acordó fuera del repositorio.**
> Finko se trabaja desde dos cuentas de Claude, la de Esteban y la de Linay. Ninguna ve los chats de la otra: **lo que no queda acá, la otra no lo sabe.**
> Qué se busca está en [OBJETIVO](OBJETIVO.md); cómo trabajamos, en [METODO](METODO.md); cómo se diseña, en [DISENO](DISENO.md).
> NO contiene: tareas sin empezar ([BOARD](BOARD.md)), tareas cerradas ([CHANGELOG](CHANGELOG.md)) ni el porqué de una decisión ([DECISIONS](DECISIONS/README.md)). Techo: 10 KB.
> Revisado: 2026-12-25.

---

## 1. Cómo se usa

### Al empezar

1. Leer este archivo en `main` y ver los PR abiertos, también los borradores. Si un PR cambia este archivo, vale lo que diga su rama:
   ```bash
   gh api 'repos/estebancuentas140892-star/Finko/pulls?state=open' --jq '.[] | "\(.number) \(.head.ref) \(.title)"'
   ```
2. **Si la otra cuenta ya tiene ese frente, no se hace:** se le dice al usuario en qué va.
3. Si está libre, escribir su bloque en la sección 2 y abrir **el PR en borrador antes de programar**. Ese PR es el aviso. El bloque dice:
   - **Rama,** PR, cuenta y última subida, con hora. **Qué es,** en una línea.
   - **Ya funciona:** lo que está subido y probado.
   - **Siguiente paso:** uno, exacto. **Sin probar** y **lo que se espera,** si hay.
4. **Número de ADR:** el siguiente libre entre `main`, este archivo y los títulos de los PR abiertos. Se anota en el bloque y en el título del PR.
5. **Versión del SW:** se toma al unir: la siguiente a la de `main`.

### Al pedirle algo a Claude Design

1. Escribirlo como dice [DISENO](DISENO.md), sección 7. Guardar el texto completo en [`relevo/`](relevo/) **antes** de pegarlo, y anotarlo en la sección 3.
2. Mover su estado: `por pegar`, `pedido`, `dibujado`, `aprobado`, `en la app`. Solo el usuario aprueba.
3. El lienzo lo edita **una cuenta a la vez**: la que figura en la sección 3. Si la otra lo necesita, se lo dice al usuario; cuando él lo pase, se cambia ahí.
4. En cada página, **"Cambios" es del usuario:** se lee y nadie la borra ([cómo](relevo/cambios-en-el-lienzo.md)). Todo pedido termina igual: "Actualiza la página Contexto con lo que quedó dibujado, lo aprobado y lo que falta".
5. Con el diseño en la app y su ADR escrito, se borran el texto y su fila.

### Al terminar o hacer una pausa

- **Terminado:** se borra el bloque. La historia va al CHANGELOG (skill `cerrar-tarea`).
- **A medias:** se sube todo a la rama y el bloque queda al día. Cómo guardar un avance y seguir el de la otra: [METODO](METODO.md), sección 8.
- **Lo que el usuario decidió en el chat** se anota en la sección 4, con fecha, el mismo día.

### Qué no va acá

El repositorio es **público**. Nada de correos, claves, cifras reales de nadie, chats pegados ni enlaces con `sk=`.

---

## 2. Frentes abiertos

### Fijos y los bancos para escoger (cuenta de Esteban)
- **Rama:** `claude/project-thread-lug3ai`, ADR 312 y 315. 2026-12-25, 9:30 p. m.
- **Ya funciona, sin subir:** Fijos, y los bancos con Mercado Pago
- **Siguiente paso:** pasar todas las pruebas de Fijos y publicarlo; después, los bancos

### Día a día en dos cuadros (cuenta de Linay)
- [El pedido](relevo/dia-a-dia-en-dos-cuadros.md): dibujado y revisado, por aprobar. Va antes de Deudas. [Revisión del 1j](relevo/revision-igual-a-la-app.md).
- Ya en la app: las 2 primeras de `frases-que-confunden.md`.

### Los íconos propios (cuenta de Linay)
- [Lo escogido y lo que falta](relevo/iconos-propios.md).
- **Rama:** `claude/project-thread-dy57rf`, ADR 318. 2026-12-26, 4:40 p. m. **La barra de abajo** con los íconos llenos: plata, y dorado con luz. Cambia el ADR 307 (D2 y D3).
- **Ojo:** toca `styles/aspecto.css` (sección 4), `tokens.css` y los `barra-*` de `index.html`. No toca las listas del PR 150.
- **Siguiente paso:** programarla y publicarla. Las categorías, después.

### Los prompts para Claude Design (cuenta de Esteban)
- **Rama:** `claude/project-thread-s4jpk7`, cuenta de Esteban. El PR 131 se unió el 2026-12-24, 2:10 p. m.; lo que siga va en uno nuevo.
- **Qué es:** los pedidos de todo lo que falta por dibujar, en orden (sección 3). Solo documentos: la app no cambia.
- **Ya está:** los diez, las imágenes de la app de hoy en los tres niveles y el estilo aprobado, que venía del PR 127.
- **En el lienzo:** Sistema Finko, "Contexto" e Inicio ya están en el estilo aprobado. Falta ordenarlo y seguir con las demás ventanas.
- **Se espera:** que el usuario pegue el 1, con `hoy-1` a `hoy-7` y `hoy-12`, en el mismo chat donde trabaja con Claude Design.
- **Siguiente paso:** cuando Claude Design termine la parte 1, revisar Inicio en la plantilla de cuatro filas contra la app. Cada ventana aprobada se programa en su propio frente.
- **Las imágenes** no están en el repositorio: las tiene Esteban. Una por ventana, con datos inventados; al publicarla, se rehace la suya y se borra la anterior.

---

## 3. Claude Design

**Lienzo:** ["Finko · Rediseño"](https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp). La página "Contexto" es la copia de [DISENO](DISENO.md) que lee Claude Design. **Lo tiene:** la cuenta de Esteban, desde el 2026-12-23.

**El estilo aprobado el 2026-12-24** nació en ["Finko · Tres diseños"](https://claude.ai/artifact/L6xhgqnbANG678imEM2R1S), que queda de referencia. Qué se aprobó: [`tres-disenos.md`](relevo/tres-disenos.md). Cómo se ve: [`estilo/`](relevo/estilo/README.md). Todo se dibuja con él en "Finko · Rediseño". **Primero el 1,** que ordena el lienzo como la app ([DISENO](DISENO.md), sección 7).

| Orden | Pedido | Estado | Texto |
|---|---|---|---|
| 1 | El lienzo ordenado como la app, con el estilo y las correcciones | entregado el 2026-12-24, por pegar | [`correcciones-del-lienzo.md`](relevo/correcciones-del-lienzo.md) |
| 2 | Tarjeta de crédito como medio de pago | por pegar, después del 1 | [`tarjeta-de-credito.md`](relevo/tarjeta-de-credito.md) |
| 3 | Ahorro (ventanas 8 a 11) | por pegar, después del 1 | [`ahorro.md`](relevo/ahorro.md) |
| 4 | Mis cuentas (13) | por pegar, después del 2 | [`mis-cuentas.md`](relevo/mis-cuentas.md) |
| 5 | Movimientos (14) | por pegar, después del 2 | [`movimientos.md`](relevo/movimientos.md) |
| 6 | Me deben (15) | por pegar, después del 1 | [`me-deben.md`](relevo/me-deben.md) |
| 7 | Calendario (16) | por pegar, después del 1 | [`calendario.md`](relevo/calendario.md) |
| 8 | Análisis, con las estadísticas de Avanzado (17) | por pegar, después del 1 | [`analisis.md`](relevo/analisis.md) |
| 9 | Ajustes (18) | por pegar, después del 1 | [`ajustes.md`](relevo/ajustes.md) |
| 10 | Adjuntar la foto o el documento (MEJ.7) | por pegar, después del 4 | [`adjuntos.md`](relevo/adjuntos.md) |

---

## 4. Decidido en el chat hace poco

- **2026-12-26, Moto y Carro son dos categorías,** Moto primero ([plan](relevo/iconos-propios.md)).
- **2026-12-25, un apartado a la vez.** Se publica antes de abrir el siguiente, y el usuario lo mira en la app: no quiere copia de prueba. Cada ventana toma en su turno los sellos, botones y franja de Inicio ([ADR 309](DECISIONS/309-inicio-por-grupos.md)).
- **2026-12-25, lo que se diseña y lo que se programa van a la par.** Lo aprobado en un dibujo se prueba y se publica, una ventana a la vez. Si la app queda distinta al dibujo, Claude Design se entera antes de seguir.
- **2026-12-25, la parte de arriba de Inicio y la barra de abajo quedaron aprobadas en la app** ([ADR 304](DECISIONS/304-la-portada-de-inicio-verde-noche.md) y [307](DECISIONS/307-la-barra-con-la-moneda-dorada.md)). El lienzo las copia, no al revés. Con ella salieron los bancos con su color y "Otro lugar".
- **2026-12-24, solo se programa lo que Claude Design ya terminó.** Lo aprobado en un boceto (las casillas de marcar, los logos en cuadrícula, el teclado con cuentas) espera a que su ventana quede dibujada.
- **2026-12-23, Finko se comporta como la entidad real.** La tarjeta de crédito es un medio de pago: la deuda aparece sola al usarla y baja al pagarla. No se agrega a mano desde Deudas.
- **2026-12-23, de la revisión como tres personas, primero los errores pequeños** ([ADR 295](DECISIONS/295-errores-pequenos-de-la-revision.md)). Lo demás (contar hasta el próximo sueldo, Metas y Reservas como el Fondo) se decide después.
- **2026-12-24, para qué sirve cada sección.** En [OBJETIVO](OBJETIVO.md), sección 3, lo que está en cursiva es propuesta: se vuelve regla cuando el usuario lo confirme.
- **2026-12-23, qué espera el usuario de cada nivel.** Principiante: guía, consejos y pistas. Intermedio: cosas como los pagos en dólares. Avanzado: estadísticas, análisis e inversión. La app se apartaba en dos puntos, y el usuario decidió:
  1. Pagar en otra moneda sale desde Intermedio; en Principiante, solo a quien ya la usa.
  2. Avanzado tendrá sus estadísticas detalladas (NIV.3 y NIV.4), sin quitarle nada a Intermedio, que conserva inversión y el análisis completo. La lista y guardar cada mes desde ya: aprobadas el 2026-12-24.

---

## 5. Texto para las instrucciones de cada proyecto

Los hilos que abren el repositorio ya leen esta regla en [`CLAUDE.md`](../CLAUDE.md). El chat principal no: este texto se pega **igual en los dos proyectos**:

```
Finko se trabaja desde dos cuentas de Claude, la de Esteban y la de Linay, que no ven los chats de la otra. Lo que comparten es docs/RELEVO.md, en el repositorio de Finko.
- Antes de empezar algo, lee ese archivo en main y revisa los PR abiertos, también los borradores. Si la otra cuenta ya lo está haciendo, dímelo y no lo repitas.
- Antes de responderme, lee docs/OBJETIVO.md: qué busco, para qué sirve cada sección, qué aprobé y qué descarté. No me pidas que lo repita.
- Trabaja como dice docs/METODO.md y diseña como dice docs/DISENO.md. Si te pido una regla nueva, escríbela ahí para que la otra cuenta también la siga.
- Entrégame todo completo y un paso a la vez: revisa tú lo que falte antes de dármelo. Pregúntame solo lo que solo yo puedo decidir, con tu recomendación.
- Al empezar, abre el PR en borrador antes de programar, con su bloque en el relevo.
- Guarda en docs/relevo/ todo texto para Claude Design antes de dármelo.
- Al terminar o hacer una pausa, sube todo a GitHub y deja el relevo al día, con lo que decidí en el chat.
- Cuando te pida un cambio, no lo hagas tal cual: dime qué otra función de la app afecta y, si tienes una idea mejor, propónmela con su porqué.
- Prueba todo cambio varias veces en los tres niveles: Principiante, Intermedio y Avanzado. Los pasos están en docs/contexto/niveles.md.
- El repositorio es público: nada de datos personales ni financieros.
```
