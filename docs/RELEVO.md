# Relevo - Finko

> Este archivo responde **una sola pregunta: qué está haciendo cada cuenta y qué se acordó fuera del repositorio.**
> Finko se trabaja desde dos cuentas de Claude, la de Esteban y la de Linay. Ninguna ve los chats de la otra: **lo que no queda acá, la otra no lo sabe.**
> Cómo trabajamos está en [METODO](METODO.md); cómo se diseña, en [DISENO](DISENO.md).
> NO contiene: tareas sin empezar ([BOARD](BOARD.md)), tareas cerradas ([CHANGELOG](CHANGELOG.md)) ni el porqué de una decisión ([DECISIONS](DECISIONS/README.md)). Techo: 9 KB.
> Revisado: 2026-12-23.

---

## 1. Cómo se usa

### Al empezar

1. Leer este archivo en `main` y ver los PR abiertos, también los borradores. Si un PR cambia este archivo, vale lo que diga su rama:
   ```bash
   gh api 'repos/estebancuentas140892-star/Finko/pulls?state=open' --jq '.[] | "\(.number) \(.head.ref) \(.title)"'
   ```
2. **Si la otra cuenta ya tiene ese frente, no se hace.** Se le dice al usuario quién lo tiene y en qué va.
3. Si está libre, escribir su bloque en la sección 2 y abrir **el PR en borrador antes de programar**. Ese PR es el aviso: la otra cuenta lo ve de inmediato, sin esperar a que se una.
4. **Número de ADR:** el siguiente libre entre `main`, este archivo y los títulos de los PR abiertos. Se anota en el bloque y en el título del PR.
5. **Versión del SW:** se toma al unir, no al empezar. Es la siguiente a la que tenga `main` en ese momento.

### Al pedirle algo a Claude Design

1. Escribirlo como dice [DISENO](DISENO.md), sección 7. Guardar el texto completo en [`relevo/`](relevo/) **antes** de pegarlo, y anotarlo en la sección 3.
2. Mover su estado: `por pegar`, `pedido`, `dibujado`, `aprobado`, `en la app`. Solo el usuario aprueba.
3. El lienzo lo edita **una cuenta a la vez**: la que figura en la sección 3.
4. Todo pedido termina igual: "Actualiza la página Contexto con lo que quedó dibujado, lo aprobado y lo que falta".
5. Con el diseño en la app y su ADR escrito, se borran el texto y su fila.

### Al terminar o hacer una pausa

- **Terminado:** se borra el bloque. La historia va al CHANGELOG (skill `cerrar-tarea`).
- **A medias:** se sube todo a la rama y el bloque dice qué ya funciona, qué falta y qué decisión se espera. Lo que no está en GitHub no existe para la otra cuenta.
- **Lo que el usuario decidió en el chat** se anota en la sección 4, con fecha, el mismo día.

### Qué no va acá

El repositorio es **público**. Nada de correos, claves, cifras reales de nadie, chats pegados ni enlaces que traigan `sk=`.

---

## 2. Frentes abiertos

Un bloque por frente, para que dos cuentas puedan escribir a la vez sin chocar.

### Adjuntar la foto o el documento de un gasto, una deuda o una cuenta (MEJ.7)

- **Cuenta:** Esteban, desde el 2026-12-23. Rama `claude/project-thread-v2gfc0`, PR en borrador.
- **Va en:** **en pausa** desde el 2026-12-24, por pedido de Esteban: irá a Claude Design cuando lo que se está cambiando esté concretado. Paso 3, diseñar. Plan: varios documentos por gasto, deuda o cuenta, guardados sin leerlos. El pedido a Claude Design está escrito ([`adjuntos.md`](relevo/adjuntos.md)). Lo que no se ve ya está en la rama: el almacén reconoce los documentos de una deuda o una cuenta (`fichasDe()`) y los borra con ella (`fichasSueltas()`). Falta todo lo que se ve.
- **Base:** el almacén de documentos del lector (`infra/adjuntos.js`, [ADR 232](DECISIONS/232-guardar-documentos-en-el-telefono.md)). No se crea otro.
- **Se espera:** el diseño de adjuntos aprobado. El estilo nuevo quedó aprobado el 2026-12-24 (PR 127); lo que se programe aquí usa solo `var(--fk-*)`, para tomarlo cuando cambien los tokens. Los prompts para Claude Design, también el de adjuntos, se preparan aparte (Esteban, 2026-12-24: Claude Design lleva lo gráfico y Claude Code la lógica y el código). Este frente no cambia el pedido mientras tanto.
- **Reservado:** ADR 296. SW: el siguiente a `main` al unir.

---

## 3. Claude Design

**Lienzo:** ["Finko · Rediseño"](https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp). La página "Contexto" es la copia de [DISENO](DISENO.md) que lee Claude Design. **Lo tiene:** la cuenta de Esteban, desde el 2026-12-23.

| Orden | Pedido | Estado | Texto |
|---|---|---|---|
| 1 | Tarjeta de crédito como medio de pago | por pegar, sin dibujar | [`tarjeta-de-credito.md`](relevo/tarjeta-de-credito.md) |
| 2 | Correcciones del lienzo | en espera de aprobar la 1 | [`correcciones-del-lienzo.md`](relevo/correcciones-del-lienzo.md) |
| 3 | Ahorro con el aspecto nuevo | sin pedir | se escribe al llegar |
| 4 | Adjuntar la foto o el documento (MEJ.7) | en pausa hasta que se concrete el estilo (sección 4) | [`adjuntos.md`](relevo/adjuntos.md) |

---

## 4. Decidido en el chat y todavía sin ADR

- **2026-12-23, Finko se comporta como la entidad real.** La tarjeta de crédito es un medio de pago: la deuda aparece sola al usarla y baja al pagarla. No se agrega a mano desde Deudas.
- **2026-12-23, de la revisión como tres personas, primero los errores pequeños** ([ADR 295](DECISIONS/295-errores-pequenos-de-la-revision.md)). Lo demás (contar hasta el próximo sueldo, Metas y Reservas como el Fondo) se decide después.
- **2026-12-23, antes de hacer un cambio pedido:** decir qué otra parte de la app toca y, si hay una idea mejor, proponerla. No se aplica tal cual sin pensarlo.
- **2026-12-23, qué espera el usuario de cada nivel.** Principiante: guía, consejos y pistas. Intermedio: cosas como los pagos en dólares. Avanzado: estadísticas, análisis e inversión. **La app de hoy se aparta en dos puntos, y no se cambia hasta que el usuario decida:**
  1. Pagar en otra moneda sale en los tres niveles, también en Principiante.
  2. Inversión y el análisis completo salen desde Intermedio, y Avanzado todavía no tiene análisis propios (NIV.3 y NIV.4, [ADR 230](DECISIONS/230-niveles-de-experiencia.md)).
- **2026-12-24, los pedidos esperan:** la tarjeta de crédito, las correcciones del lienzo y los adjuntos no se pegan hasta que Esteban tenga concretado lo que está cambiando. La exploración de tres estilos para Finko (PR 127) sí sigue: es el paso para concretarlo.

---

## 5. Texto para las instrucciones de cada proyecto

Los hilos que abren el repositorio ya leen esta regla en [`CLAUDE.md`](../CLAUDE.md). El chat principal del proyecto no, así que este texto se pega **igual en los dos proyectos**:

```
Finko se trabaja desde dos cuentas de Claude, la de Esteban y la de Linay, que no ven los chats de la otra. Lo que comparten es docs/RELEVO.md, en el repositorio de Finko.
- Antes de empezar algo, lee ese archivo en main y revisa los PR abiertos, también los borradores. Si la otra cuenta ya lo está haciendo, dímelo y no lo repitas.
- Trabaja como dice docs/METODO.md y diseña como dice docs/DISENO.md. Si te pido una regla nueva, escríbela ahí para que la otra cuenta también la siga.
- Al empezar, abre el PR en borrador antes de programar, con su bloque en el relevo.
- Guarda en docs/relevo/ todo texto para Claude Design antes de dármelo.
- Al terminar o hacer una pausa, sube todo a GitHub y deja el relevo al día, con lo que decidí en el chat.
- Cuando te pida un cambio, no lo hagas tal cual: dime qué otra función de la app afecta y, si tienes una idea mejor, propónmela con su porqué.
- Prueba todo cambio varias veces en los tres niveles: Principiante, Intermedio y Avanzado. Los pasos están en docs/contexto/niveles.md.
- El repositorio es público: nada de datos personales ni financieros.
```
