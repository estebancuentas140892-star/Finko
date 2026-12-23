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

### El + según la sección y "Apunte rápido"

- **Cuenta:** Esteban, desde el 2026-12-23. Venía de la de Linay, que no dejó código empezado.
- **Va en:** programando el + de Día a día, Fijos, Deudas y Límites. Después, "Apunte rápido" en Inicio.
- **Fuera:** la tarjeta de crédito, el límite sugerido de Ropa y el interés "Al año", hasta que su diseño esté aprobado.
- **Reservado:** ADR 293. Cambia el [288](DECISIONS/288-un-solo-formulario-desde-el-mas.md) D1 (el + abría lo mismo en todas partes).

### Abrir más rápido: juntar los archivos al publicar

- **Cuenta:** Esteban, desde el 2026-12-23. La de Linay lo probó (abrir pasó de 3,4 a 1,1 segundos) y no dejó código. Lo primero, PERF.18, ya está en la app.
- **Va en:** midiendo cuánto tarda hoy en un Android lento simulado.
- **Se espera:** ADR y visto bueno del usuario, porque toca la regla 1 del ADN (sin build step).
- **Reservado:** ADR 294.

### Tus recordatorios en el Calendario (MEJ.6c)

- **Cuenta:** Esteban, desde el 2026-12-18. [PR 118](https://github.com/estebancuentas140892-star/Finko/pull/118), en borrador.
- **Va en:** terminado y probado sobre el archivo de calendario del [ADR 237](DECISIONS/237-recordatorios-en-el-calendario-del-telefono.md): la hoja, el Calendario, el aviso y Por resolver en Inicio (en el computador, su panel de avisos). Este bloque se borra al unir.
- **Fuera:** unir un recordatorio con un pago (los pagos ya van al teléfono desde Ajustes) y los avisos con la app cerrada (MEJ.6b).
- **Se espera:** que Esteban lo revise y diga si se une.
- **Reservado:** ADR 292. SW: el siguiente a `main` al unir.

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
| - | "Apunte rápido", el + de Inicio | aprobado | en la sección 2 |
| - | El + de Día a día, Fijos, Deudas y Límites | dibujado, se está programando | en la sección 2 |

---

## 4. Decidido en el chat y todavía sin ADR

- **2026-12-23, Finko se comporta como la entidad real.** La tarjeta de crédito es un medio de pago: la deuda aparece sola al usarla y baja al pagarla. No se agrega a mano desde Deudas.
- **2026-12-23, el + de Inicio es para lo imprevisto:** gasto, ingreso, transferencia y préstamo. Lo que pide calma (metas, límites, cuentas) va en su sección.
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
