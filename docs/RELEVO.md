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
6. **Si la app cambió por fuera del lienzo,** quien lo publica deja acá el texto que se lo cuenta a Claude Design, con capturas. Se pega antes del siguiente pedido; si es corto, va de primero en él.

### Al terminar o hacer una pausa

- **Terminado:** se borra el bloque. La historia va al CHANGELOG (skill `cerrar-tarea`).
- **A medias:** se sube todo a la rama y el bloque queda al día. Lo que no está en GitHub no existe para la otra cuenta. Cómo guardar un avance y cómo seguir el de la otra: [METODO](METODO.md), sección 8.
- **Lo que el usuario decidió en el chat** se anota en la sección 4, con fecha, el mismo día.

### Qué no va acá

El repositorio es **público**. Nada de correos, claves, cifras reales de nadie, chats pegados ni enlaces que traigan `sk=`.

---

## 2. Frentes abiertos

Un bloque por frente, para que dos cuentas puedan escribir a la vez sin chocar.

### Los prompts para Claude Design (cuenta de Esteban)
- **Rama:** `claude/project-thread-s4jpk7`, PR 136 en borrador (sigue al 131), cuenta de Esteban. Última subida: 2026-12-25, 5:05 p. m.
- **Qué es:** los pedidos de lo que falta por dibujar (sección 3).
- **Se espera:** que confirme las frases de arriba en Inicio; con eso pega el 1h, ya corregido. Y [la lista de frases](relevo/frases-que-confunden.md) que cambian en la app.
- **Siguiente paso:** revisar el lienzo contra la app. No se entrega otra ventana hasta que Fijos esté en la app.
- **Las imágenes** `hoy-*` las tiene Esteban.

---

## 3. Claude Design

**Lienzo:** ["Finko · Rediseño"](https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp). La página "Contexto" es la copia de [DISENO](DISENO.md) que lee Claude Design. **Lo tiene:** la cuenta de Esteban, desde el 2026-12-23.

**El estilo aprobado,** ya en la app: [cómo se ve](relevo/estilo/README.md) y [qué se aprobó](relevo/tres-disenos.md). Nació en ["Finko · Tres diseños"](https://claude.ai/artifact/L6xhgqnbANG678imEM2R1S). **Primero el 1,** que ordena el lienzo como la app ([DISENO](DISENO.md), sección 7).

| Orden | Pedido | Estado | Texto |
|---|---|---|---|
| 1 | El lienzo ordenado como la app, con el estilo y las correcciones | va por partes | [`correcciones-del-lienzo.md`](relevo/correcciones-del-lienzo.md) |
| 1b y 1c | Primera impresión (1) e Inicio (2) | en la app; faltan tres casos (ASP.3) | [1b](relevo/despues-de-inicio.md) y [1c](relevo/una-sola-pagina.md) |
| 1d y 1e | Registrar (3), Día a día (4) y el teclado que hace cuentas | **aprobado, falta en la app** | [1d](relevo/registrar.md) y [1e](relevo/dia-a-dia.md) |
| 1f | Fijos (5), con los logos, los nombres de las casillas y los casos al límite | **aprobado, falta en la app** | [`fijos.md`](relevo/fijos.md) |
| 1g | La parte de arriba de Inicio (2), en verde noche | dibujado; lo cambia el 1h | [`inicio-arriba.md`](relevo/inicio-arriba.md) |
| 1h | La barra de abajo y el Inicio nuevo (2) | corregido; **no pegar** hasta que confirme las frases | [`barra-de-abajo.md`](relevo/barra-de-abajo.md) |
| 1i | Deudas (6), con lo fiado y el almacén | guardado hasta publicar Fijos | [`deudas.md`](relevo/deudas.md) |
| 2 | Tarjeta de crédito como medio de pago | por pegar | [`tarjeta-de-credito.md`](relevo/tarjeta-de-credito.md) |
| 3 | Ahorro (ventanas 8 a 11) | por pegar | [`ahorro.md`](relevo/ahorro.md) |
| 4 | Mis cuentas (13) | por pegar | [`mis-cuentas.md`](relevo/mis-cuentas.md) |
| 5 | Movimientos (14) | por pegar | [`movimientos.md`](relevo/movimientos.md) |
| 6 | Me deben (15) | por pegar | [`me-deben.md`](relevo/me-deben.md) |
| 7 | Calendario (16) | por pegar | [`calendario.md`](relevo/calendario.md) |
| 8 | Análisis, con las estadísticas de Avanzado (17) | por pegar | [`analisis.md`](relevo/analisis.md) |
| 9 | Ajustes (18) | por pegar | [`ajustes.md`](relevo/ajustes.md) |
| 10 | Adjuntar la foto o el documento (MEJ.7) | por pegar | [`adjuntos.md`](relevo/adjuntos.md) |

---

## 4. Decidido en el chat hace poco

- **2026-12-25, un apartado a la vez.** Se termina y se publica antes de abrir otro, y el usuario lo mira en la app: no quiere copia de prueba. Siguen Día a día (va por la mitad), Registrar y Fijos. Cada ventana toma en su turno los sellos, los botones y la franja de Inicio ([ADR 309](DECISIONS/309-inicio-por-grupos.md)).
- **2026-12-25, arriba en Inicio, "Puedes gastar" va en grande** y el total, en la primera casilla ([así se ve](relevo/estilo/arriba-en-inicio.jpg)). Y ninguna frase da a entender que Finko movió dinero ([DISENO](DISENO.md), 3).
- **2026-12-25, la barra y los grupos de Inicio, publicados** ([307](DECISIONS/307-la-barra-con-la-moneda-dorada.md) y 309). El lienzo los copia.
- **2026-12-25, logos y servicios:** un solo aspecto, cada uno en el grupo de lo que presta y los más usados primero, sin Scotiabank ([cómo son](relevo/estilo/README.md)). El aspecto entra con Día a día (PR 148), y los grupos, con Fijos, que quedó aprobada con tres mejoras ([`fijos.md`](relevo/fijos.md)).
- **2026-12-25, a quién se le debe:** Banco, Almacén (crédito), Tienda (fiado) y Otra, más la persona.
- **2026-12-24, solo se programa lo que Claude Design ya terminó.** Lo aprobado en un boceto (las casillas de marcar, el teclado) espera su dibujo.
- **2026-12-23, Finko se comporta como la entidad real.** La tarjeta de crédito es un medio de pago: la deuda aparece sola al usarla y baja al pagarla. No se agrega a mano.
- **2026-12-23, por decidir:** contar hasta el próximo sueldo, y Metas y Reservas como el Fondo ([ADR 295](DECISIONS/295-errores-pequenos-de-la-revision.md)).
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
