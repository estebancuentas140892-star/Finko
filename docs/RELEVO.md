# Relevo - Finko

> **Qué está haciendo cada cuenta y qué se acordó fuera del repositorio.**
> Se trabaja desde cuatro cuentas de Claude: Esteban, Astrid, Carlos Mario y Linay. **Lo que no queda acá, las demás no lo saben.**
> Qué se busca está en [OBJETIVO](OBJETIVO.md); cómo trabajamos, en [METODO](METODO.md); cómo se diseña, en [DISENO](DISENO.md).
> NO contiene: tareas sin empezar ([BOARD](BOARD.md)), tareas cerradas ([CHANGELOG](CHANGELOG.md)) ni el porqué de una decisión ([DECISIONS](DECISIONS/README.md)). Techo: 10 KB.
> Revisado: 2026-12-31.

---

## 1. Cómo se usa

### Al empezar

1. Correr `pnpm run relevo`: lee este archivo en `main` y en la rama de cada PR abierto. Con el número de un PR, cómo seguirlo.
2. **Si otra cuenta ya lleva ese mismo diseño, no se hace:** se le avisa al usuario ([METODO](METODO.md), 8).
3. Si está libre, escribir su bloque en la sección 2 y abrir **el PR en borrador antes de programar**. Ese PR es el aviso. El bloque dice:
   - **Rama,** PR, cuenta y última subida, con hora. **Qué diseño lleva,** exacto: "la esquina del tema", no "Primera impresión".
   - **Ya funciona:** lo que está subido y probado.
   - **Siguiente paso:** uno, exacto. **Sin probar** y **lo que se espera,** si hay.
4. **Número de ADR:** el siguiente libre entre `main`, este archivo y los títulos de los PR abiertos. Se anota en el bloque y en el título del PR.
5. **Versión del SW:** se toma al unir: la siguiente a la de `main`.

### Cuando una cuenta necesita algo de otra

Regla del usuario, 2026-12-29. **Nunca se le pide a la persona que lleve el mensaje.** Se deja en su bloque de acá, en `main`; en un comentario de su PR; y en "Cómo van", en el lienzo. **Cada cuenta mira los tres lugares al empezar y antes de publicar.**

### En el lienzo, y si se le pide algo a Claude Design

1. Escribirlo como dice [DISENO](DISENO.md), sección 7. Guardar el texto completo en [`relevo/`](relevo/) **antes** de pegarlo, y anotarlo en la sección 3.
2. Mover su estado: `pedido`, `dibujado`, `aprobado`, `en la app`. Solo el usuario aprueba.
3. **En el lienzo, cada cuenta cambia solo el diseño que lleva,** sin esperar turno ([cómo](relevo/lienzo-al-dia.md)).
4. En cada página, **"Cambios" es del usuario:** se lee y nadie la borra ([cómo](relevo/cambios-en-el-lienzo.md)). Todo pedido termina igual: "Actualiza la página Contexto con lo que quedó dibujado, lo aprobado y lo que falta".
5. Con el diseño en la app y su ADR escrito, se borran el texto y su fila.

### Al terminar o hacer una pausa

- **Terminado:** su apartado sale del lienzo ([cómo](relevo/lienzo-al-dia.md)). Después se borra el bloque. La historia va al CHANGELOG (skill `cerrar-tarea`).
- **A medias:** se sube todo a la rama y el bloque queda al día. Cómo guardar un avance y seguir el de otra: [METODO](METODO.md), sección 8.
- **Lo que el usuario aprobó** ya está en [APROBADO](APROBADO.md): se escribe en el momento, no al final.

### Qué no va acá

El repositorio es **público**. Nada de correos, claves, cifras reales de nadie, chats pegados ni enlaces con `sk=`.

---

## 2. Frentes abiertos

**Vamos en:** Primera impresión. Las cuatro cuentas, hasta que el usuario quede satisfecho ([METODO](METODO.md), 3). Sigue Inicio.

### Cómo va todo (2026-12-31)

| | Qué |
|---|---|
| **Publicado** | "Decir tu nombre" (SW v1198, [407](DECISIONS/407-decir-tu-nombre-en-la-app.md)), el tema oscuro y el fondo de día |
| **Diseñado, espera su turno** | Mis cuentas: tarjetas, cuentas y cobros. El dato para pagar (PR 323). Fijos (PR 150) |
| **Falta que Esteban responda** | si los traslados entre cuentas propias suman para la renta |

### Lo que lleva la cuenta de Carlos Mario (2026-12-30)
- **Registrar,** PR 281, rama `claude/registrar-me-llego`. **En pausa,** también Gasté, hasta terminar Primera impresión.
- **Teclas nuevas en toda la app,** PR 308 ([cómo](relevo/dime-cuanto-hay/README.md), Esteban). Cambió Borrar y %.
- **Para Astrid, en la ventana 1** ([detalle](relevo/para-astrid.md)): los lugares en cada celular, "Otro lugar" (397), el lienzo por cuadros y la franja clara.

### Publicar "¿Cuánto tienes?" (cuenta de Esteban, 2026-12-31, 9:45 p. m.)
- Rama `claude/project-thread-72r1uv`, ADR 408. Aprobada en claro y oscuro. Solo esa ventana, con teclas y sin ellas. **Siguiente paso:** `styles/valor.css` y `htmlPasoLugares`. Las teclas del resto de la app siguen en el PR 308.

### La pantalla de los lugares (cuenta de Astrid)
- **"Entrar con tu familia"** (394), en la app. **Falta** probarla en dos teléfonos.
- **Al traer `main`,** quedan su `nombre.css`, `saludo.css` y Tino. Cambian el valor y la lista: [franjas](relevo/franjas/README.md) y [con teclas](relevo/dime-cuanto-hay/README.md).
- **Se espera** su visto: la ventana 1, los colores (395) y los avisos (391). Rama `claude/project-thread-qj7g1a`.
- Seguir: [`primera-impresion.md`](relevo/primera-impresion.md).
- **Tino** (PR 335): [ponerlo](relevo/dibujos-de-tino.md). **[Terminados](relevo/tino/finales/), con la nariz nueva;** falta PR 281.

### Lo publicado (cuenta de Carlos Mario)
- Segunda ronda de Primera impresión (385), nivel en el perfil (384) y teclado (387). **Se espera:** responsable y correo de los textos legales.

### Los valores legales de 2027 (cuenta de Astrid)
- En la app: salario y auxilio (PR 242).
- **Siguiente paso:** en `LEGAL_POR_ANIO[2027]`, la fuente de la UVT: Resolución DIAN 000045 del 23-12-2026, $55.673. El 8 de enero, el IPC.

### El manual de marca y los íconos nuevos, publicados (cuenta de Carlos Mario)
- En la app desde el PR 298 (SW v1188, [396](DECISIONS/396-una-sola-familia-de-iconos.md)). **Todo diseño mira antes el [manual](marca/README.md).** **Se espera:** que lo revise.
- **Para Astrid:** cambiaron los fondos suaves de las secciones (395, `--fk-parte-*`).
- **Falta:** las casillas en cuadrícula ([397](DECISIONS/397-las-puntas-en-cuadricula.md)); los avisos de Inicio, en su turno.

### En pausa, para quien siga
- **Lo que falta en el +** (PR 243, ADR 376): aprobado y programado. **Siguiente paso:** traer `main` (choca en `atencion-hoy.js`), mostrarlo y, aprobado, pasar todas las pruebas y publicarlo.
- **Los otros dos casos de Inicio** (commit `feda4f04`): aprobados y programados. **Siguiente paso:** traerlos cuando Primera impresión quede lista ([APROBADO](APROBADO.md), ventana 2).
- **Adjuntar la foto o el documento** (PR 122, ADR 296, [pedido](relevo/adjuntos.md)): solo está el aviso. **Siguiente paso:** dibujarla, después de Mis cuentas.

### Poner al día lo viejo (cuenta de Astrid)
- Rama `claude/project-thread-vyxl18`. **Sigue:** quitar lo que no se usa, por partes, sin los PR abiertos. Seis hojas ya salieron. **Se espera:** su visto a privacidad y términos.

### Cómo se distribuye el texto (Astrid)
- [ADR 400](DECISIONS/400-como-se-distribuye-el-texto.md). **Siguiente paso:** aplicarla en la ventana 1 (PR 302) y en "Contexto", en el lienzo.

### Las ventanas de consejos (cuenta de Linay)
- En la app: las siete (374) y Registrar sin deslizar (375).
- **Siguiente paso:** lo que obliga a deslizar, con muestra: los filtros de Movimientos.

### Fijos, los bancos y el dato para pagar (cuenta de Esteban)
- **El dato para pagar,** PR 323: llave, referencia o contrato en Fijos y Deudas. **En pausa,** en el lienzo.
- **En pausa,** PR 150, ADR 312 y 315: Fijos, y los bancos con Mercado Pago.
- **Sigue, en su turno:** ajustarlo a lo del 27, probarlo todo y publicarlo.

### La factura de papel térmico (cuenta de Linay)
- Rama `claude/project-thread-jwwf7v`, ADR 347 y 366 (ver 381). Por probar: hablar (338), Registrar (324), Día a día (327).

### Registrar, por partes (cuenta de Astrid)
- Sigue en `claude/project-thread-qj7g1a`. ADR 381, [plan](relevo/factura-al-final/README.md).
- **En la app**: cómo empieza el +, con Tino en Gasté y Retiré, y el Gasté viejo, que reemplaza la conversación del PR 281 (Esteban, 2026-12-31).
- **La cuenta de Carlos Mario** sigue los otros cuatro (PR 281, rama `claude/registrar-me-llego`). La barra hundida ([cómo](relevo/factura-al-final/barra-sin-linea.md)) está en el lienzo. **Falta** su visto por número.
- **Tino:** [cómo trabajamos y en qué va cada uno](relevo/dibujos-de-tino.md). **Se espera de Astrid:** el dibujo de "¿Qué quieres anotar?" y el de Me llegó, y el visto de las escenas de Presté y Transferí.

### Tino en las categorías (cuenta de Linay)
- 18 dibujos en la app ([339](DECISIONS/339-un-tino-para-cada-categoria.md)). Rama `claude/project-thread-51zl17`.
- **Se espera:** [los otros 11](relevo/dibujos-de-tino.md), de Carro en adelante.

### Los temas de toda la app (cuenta de Esteban)
- **Fondo de día,** en la app ([406](DECISIONS/406-el-fondo-de-dia.md), SW v1196). **Al traer `main`,** se queda su `styles/claro.css`.
- Oscuro, en la app ([405](DECISIONS/405-el-tema-oscuro-azul-y-piedra.md)). **Astrid (PR 309) y Carlos Mario (PR 308 y 281):** [qué toma cada PR](relevo/tema-oscuro/README.md).

### Mis cuentas (cuenta de Esteban)
- **En pausa** hasta terminar Primera impresión. Dibujada completa: ocho cuadros en el lienzo, "Otras ventanas". Sin programar. **Para seguir:** [qué se escogió y qué falta](relevo/mis-cuentas-orden/README.md). **Error de hoy:** BUG-071.
- **Para Astrid, PR 303:** Privacidad no nombra las llaves de Bre-B, que ya van a la nube.
- **La renta:** pasar dinero entre cuentas propias no suma como consignación (ADR 404, D4). **Se espera** si está de acuerdo.

---

## 3. Claude Design

**Lienzo:** ["Finko · Rediseño"](https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp). La página "Contexto" es la copia de [DISENO](DISENO.md) que lee Claude Design. Qué cuenta lleva cada página: su nota "Cómo van".

**El estilo aprobado el 2026-12-24** nació en ["Finko · Tres diseños"](https://claude.ai/artifact/L6xhgqnbANG678imEM2R1S), que queda de referencia. Qué se aprobó: [`tres-disenos.md`](relevo/tres-disenos.md). Cómo se ve: [`estilo/`](relevo/estilo/README.md). **Desde el 2026-12-28 cada ventana se vuelve a crear en su turno:** la dibuja Claude Code (2026-12-30).

El pedido de cada ventana está en su "Sigue:", en [APROBADO](APROBADO.md).

---

## 4. Decidido en el chat

Lo que el usuario aprobó, por ventana: [APROBADO](APROBADO.md). Lo que cambia cómo trabajamos: [METODO](METODO.md).

- **2026-12-25.** Se publica antes de abrir el siguiente. No quiere copia de prueba: lo mira en el lienzo.
- **2026-12-25.** Si la app queda distinta, el lienzo se corrige.
