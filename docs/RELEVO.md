# Relevo - Finko

> Este archivo responde **una sola pregunta: qué está haciendo cada cuenta y qué se acordó fuera del repositorio.**
> Finko se trabaja desde dos cuentas de Claude, la de Esteban y la de Linay. Ninguna ve los chats de la otra: **lo que no queda acá, la otra no lo sabe.**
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

1. Guardar el texto completo en [`relevo/`](relevo/) **antes** de pegarlo, y anotarlo en la sección 3.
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

### Errores pequeños de la revisión como tres personas

- **Cuenta:** Esteban, desde el 2026-12-23, en el [PR 117](https://github.com/estebancuentas140892-star/Finko/pull/117).
- **Va en:** terminado ([ADR 295](DECISIONS/295-errores-pequenos-de-la-revision.md), SW v1068). Falta que Esteban lo pruebe y lo una.
- **Por decidir:** si se borra el código de "deudas sin actividad", que quedó sin uso (`compromisos/views/alertas.js`, `detectarDeudasDurmiendo()` y sus pruebas).
- **Libres, sin dueño:** los errores de [`BUGS.md`](BUGS.md). El BUG-042 ("pagué la tarjeta de crédito" queda como compra) era del +, y el PR 115 entró sin él.
- **Ojo:** el pedido de la tarjeta de crédito cubre comprar después del corte; al programarlo, cerrar también el BUG-052.

### Documentos fáciles de leer (ORD.2)

- **Cuenta:** Esteban. **Detenido** desde el 2026-12-16 en el [PR 4](https://github.com/estebancuentas140892-star/Finko/pull/4).
- **Se espera:** decidir si se pone al día con `main` o se cierra.

---

## 3. Claude Design

**Lienzo:** ["Finko · Rediseño"](https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp). Sus reglas están en la página "Contexto". **Lo tiene:** la cuenta de Esteban, desde el 2026-12-23.

| Orden | Pedido | Estado | Texto |
|---|---|---|---|
| 1 | Tarjeta de crédito como medio de pago | por pegar | [`tarjeta-de-credito.md`](relevo/tarjeta-de-credito.md) |
| 2 | Correcciones del lienzo | en espera de aprobar la 1 | [`correcciones-del-lienzo.md`](relevo/correcciones-del-lienzo.md) |
| 3 | Ahorro con el aspecto nuevo | sin pedir | se escribe al llegar |

---

## 4. Decidido en el chat y todavía sin ADR

- **2026-12-23, Finko se comporta como la entidad real.** La tarjeta de crédito es un medio de pago: la deuda aparece sola al usarla y baja al pagarla. No se agrega a mano desde Deudas.
- **2026-12-23, de la revisión como tres personas, primero los errores pequeños.** Lo demás (contar hasta el próximo sueldo, Metas y Reservas como el Fondo) se decide después.
- **2026-12-23, todo cambio se prueba en los tres niveles:** Principiante (se le guía con consejos), Intermedio (pagos en dólares y parecidos) y Avanzado (estadísticas, análisis, inversión).
- **2026-12-23, antes de hacer un cambio pedido:** decir qué otra parte de la app toca y, si hay una idea mejor, proponerla. No se aplica tal cual sin pensarlo.

---

## 5. Texto para las instrucciones de cada proyecto

Los hilos que abren el repositorio ya leen esta regla en [`CLAUDE.md`](../CLAUDE.md). El chat principal del proyecto no, así que este texto se pega **igual en los dos proyectos**:

```
Finko se trabaja desde dos cuentas de Claude, la de Esteban y la de Linay, que no ven los chats de la otra. Lo que comparten es docs/RELEVO.md, en el repositorio de Finko.
- Antes de empezar algo, lee ese archivo en main y revisa los PR abiertos, también los borradores. Si la otra cuenta ya lo está haciendo, dímelo y no lo repitas.
- Al empezar, abre el PR en borrador antes de programar, con su bloque en el relevo.
- Guarda en docs/relevo/ todo texto para Claude Design antes de dármelo.
- Al terminar o hacer una pausa, sube todo a GitHub y deja el relevo al día, con lo que decidí en el chat.
- El repositorio es público: nada de datos personales ni financieros.
```
