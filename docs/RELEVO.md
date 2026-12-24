# Relevo - Finko

> Este archivo responde **una sola pregunta: qué está haciendo cada cuenta y qué se acordó fuera del repositorio.**
> Finko se trabaja desde dos cuentas de Claude, la de Esteban y la de Linay. Ninguna ve los chats de la otra: **lo que no queda acá, la otra no lo sabe.**
> Qué se busca está en [OBJETIVO](OBJETIVO.md); cómo trabajamos, en [METODO](METODO.md); cómo se diseña, en [DISENO](DISENO.md).
> NO contiene: tareas sin empezar ([BOARD](BOARD.md)), tareas cerradas ([CHANGELOG](CHANGELOG.md)) ni el porqué de una decisión ([DECISIONS](DECISIONS/README.md)). Techo: 10 KB.
> Revisado: 2026-12-24.

---

## 1. Cómo se usa

### Al empezar

1. Leer este archivo en `main` y ver los PR abiertos, también los borradores. Si un PR cambia este archivo, vale lo que diga su rama:
   ```bash
   gh api 'repos/estebancuentas140892-star/Finko/pulls?state=open' --jq '.[] | "\(.number) \(.head.ref) \(.title)"'
   ```
2. **Si la otra cuenta ya tiene ese frente, no se hace.** Se le dice al usuario quién lo tiene y en qué va.
3. Si está libre, escribir su bloque en la sección 2 y abrir **el PR en borrador antes de programar**. Ese PR es el aviso: la otra cuenta lo ve de inmediato, sin esperar a que se una. El bloque dice siempre lo mismo:
   - **Rama,** PR, cuenta y última subida, con hora. **Qué es,** en una línea.
   - **Ya funciona:** lo que está subido y probado.
   - **Siguiente paso:** uno, exacto, con archivo y función.
   - **Sin probar** y **decisión que se espera,** si hay.
4. **Número de ADR:** el siguiente libre entre `main`, este archivo y los títulos de los PR abiertos. Se anota en el bloque y en el título del PR.
5. **Versión del SW:** se toma al unir, no al empezar. Es la siguiente a la que tenga `main` en ese momento.

### Al pedirle algo a Claude Design

1. Escribirlo como dice [DISENO](DISENO.md), sección 7. Guardar el texto completo en [`relevo/`](relevo/) **antes** de pegarlo, y anotarlo en la sección 3.
2. Mover su estado: `por pegar`, `pedido`, `dibujado`, `aprobado`, `en la app`. Solo el usuario aprueba.
3. El lienzo lo edita **una cuenta a la vez**: la que figura en la sección 3. Si la otra lo necesita, se lo dice al usuario; cuando él lo pase, se cambia el nombre ahí.
4. Todo pedido termina igual: "Actualiza la página Contexto con lo que quedó dibujado, lo aprobado y lo que falta".
5. Con el diseño en la app y su ADR escrito, se borran el texto y su fila.

### Al terminar o hacer una pausa

- **Terminado:** se borra el bloque. La historia va al CHANGELOG (skill `cerrar-tarea`).
- **A medias:** se sube todo a la rama y el bloque queda al día. Lo que no está en GitHub no existe para la otra cuenta. Cómo guardar un avance y cómo seguir el de la otra: [METODO](METODO.md), sección 8.
- **Lo que el usuario decidió en el chat** se anota en la sección 4, con fecha, el mismo día.

### Qué no va acá

El repositorio es **público**. Nada de correos, claves, cifras reales de nadie, chats pegados ni enlaces que traigan `sk=`.

---

## 2. Frentes abiertos

Un bloque por frente, para que dos cuentas puedan escribir a la vez sin chocar.

### El estilo nuevo, en la app (ASP.2, ADR 301)
- **Rama:** `claude/project-thread-lug3ai`, [PR 134](https://github.com/estebancuentas140892-star/Finko/pull/134) en borrador, cuenta de Esteban. Última subida: 2026-12-24, 6:15 p. m.
- **Qué es:** programar en el teléfono el [estilo aprobado](relevo/estilo/README.md): la base común (Sistema Finko) e Inicio, como quedaron dibujados en "Finko · Rediseño". Las demás ventanas esperan su dibujo: reciben la base, no una forma nueva.
- **Ya funciona:** la base en todo el teléfono, en claro y oscuro, e Inicio completo en los tres niveles, con cada dato en su línea, también en los avisos de pagar y guardar. Pruebas rápidas en verde.
- **Siguiente paso:** pasar y poner al día las pruebas del navegador (`pnpm run test:e2e`), medir la velocidad (`scripts/perf/fluidez.js`) y escribir el ADR 301.
- **No se une hasta que Esteban lo vea:** los dos estilos no se mezclan en la app publicada.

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

- **2026-12-24, un solo lienzo, ordenado como la app.** Cada ventana lleva las mismas cuatro filas (hoy, claro, oscuro y tamaños), con los tres niveles. Nada de una fila interminable de diseños. Lo que cambia en una se corrige en las demás, y de cada pantalla queda una sola imagen vigente. Ya es regla en [DISENO](DISENO.md), sección 7.
- **2026-12-24, tres lugares, tres oficios.** Inicio alerta, cada sección guarda su historial y ahí se paga, y el + llena un registro nuevo. Ya es regla en [DISENO](DISENO.md), sección 4, y [ADR 298](DECISIONS/298-el-mas-solo-registra.md). Vale para todo lo que se dibuje o programe desde hoy.
- **2026-12-24, Claude Design dibuja y Claude Code programa.** Ya es regla en [METODO](METODO.md), sección 4.
- **2026-12-23, Finko se comporta como la entidad real.** La tarjeta de crédito es un medio de pago: la deuda aparece sola al usarla y baja al pagarla. No se agrega a mano desde Deudas.
- **2026-12-23, de la revisión como tres personas, primero los errores pequeños** ([ADR 295](DECISIONS/295-errores-pequenos-de-la-revision.md)). Lo demás (contar hasta el próximo sueldo, Metas y Reservas como el Fondo) se decide después.
- **2026-12-23, antes de hacer un cambio pedido:** decir qué otra parte de la app toca y, si hay una idea mejor, proponerla. No se aplica tal cual sin pensarlo.
- **2026-12-24, estilo nuevo aprobado para todo Finko.** También cambia Inicio: "Te faltan" sube a la portada, Calendario es un renglón de "Por resolver" y Novedades sale solo si hay algo que sirva hoy. La app sigue igual hasta programarlo. Detalle: [`tres-disenos.md`](relevo/tres-disenos.md).
- **2026-12-24, para qué sirve cada sección.** Inicio es solo alertas, avisos y un vistazo rápido de dónde actuar. En [OBJETIVO](OBJETIVO.md), sección 3, lo que está en cursiva es propuesta: se vuelve regla cuando el usuario lo confirme.
- **2026-12-23, qué espera el usuario de cada nivel.** Principiante: guía, consejos y pistas. Intermedio: cosas como los pagos en dólares. Avanzado: estadísticas, análisis e inversión. La app se apartaba en dos puntos, y el usuario decidió:
  1. Pagar en otra moneda sale desde Intermedio; en Principiante, solo a quien ya la usa.
  2. Avanzado tendrá sus estadísticas detalladas (NIV.3 y NIV.4), sin quitarle nada a Intermedio, que conserva inversión y el análisis completo. La lista y guardar cada mes desde ya: aprobadas el 2026-12-24.

---

## 5. Texto para las instrucciones de cada proyecto

Los hilos que abren el repositorio ya leen esta regla en [`CLAUDE.md`](../CLAUDE.md). El chat principal del proyecto no, así que este texto se pega **igual en los dos proyectos**:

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
