# Relevo - Finko

> Este archivo responde **una sola pregunta: qué está haciendo cada cuenta y qué se acordó fuera del repositorio.**
> Se trabaja desde cuatro cuentas de Claude: Esteban, Astrid, Carlos Mario y Linay. **Lo que no queda acá, las demás no lo saben.**
> Qué se busca está en [OBJETIVO](OBJETIVO.md); cómo trabajamos, en [METODO](METODO.md); cómo se diseña, en [DISENO](DISENO.md).
> NO contiene: tareas sin empezar ([BOARD](BOARD.md)), tareas cerradas ([CHANGELOG](CHANGELOG.md)) ni el porqué de una decisión ([DECISIONS](DECISIONS/README.md)). Techo: 10 KB.
> Revisado: 2026-12-29.

---

## 1. Cómo se usa

### Al empezar

1. Correr `pnpm run relevo`: lee este archivo en `main` y en la rama de cada PR abierto. Con el número de un PR, cómo seguirlo.
2. **Si otra cuenta ya tiene ese frente, no se hace:** se le dice al usuario en qué va.
3. Si está libre, escribir su bloque en la sección 2 y abrir **el PR en borrador antes de programar**. Ese PR es el aviso. El bloque dice:
   - **Rama,** PR, cuenta y última subida, con hora. **Qué es,** en una línea.
   - **Ya funciona:** lo que está subido y probado.
   - **Siguiente paso:** uno, exacto. **Sin probar** y **lo que se espera,** si hay.
4. **Número de ADR:** el siguiente libre entre `main`, este archivo y los títulos de los PR abiertos. Se anota en el bloque y en el título del PR.
5. **Versión del SW:** se toma al unir: la siguiente a la de `main`.

### Cuando una cuenta necesita algo de otra

Regla del usuario, 2026-12-29. **Nunca se le pide a la persona que lleve el mensaje.** Se deja en su bloque de acá, en `main`; en un comentario de su PR; y en "Cómo van", en el lienzo. **Cada cuenta mira los tres lugares al empezar y antes de publicar.**

### Al pedirle algo a Claude Design

1. Escribirlo como dice [DISENO](DISENO.md), sección 7. Guardar el texto completo en [`relevo/`](relevo/) **antes** de pegarlo, y anotarlo en la sección 3.
2. Mover su estado: `por pegar`, `pedido`, `dibujado`, `aprobado`, `en la app`. Solo el usuario aprueba.
3. **Dibujar en el lienzo, una cuenta a la vez:** la que figura en la sección 3. Si otra lo necesita, se lo dice al usuario. **Lo acordado no espera turno:** se aplica en su apartado ([cómo](relevo/lienzo-al-dia.md)).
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

### La pantalla de los lugares (cuenta de Astrid)
- En la app: los lugares (383), Tino grande (386) y "Dime cuánto hay" (390).
- **"Decir tu nombre"** completa (394), en la app: SW v1187. **Falta** probar "Entra con tu familia" con dos teléfonos.
- **Regla estricta para las cuatro cuentas:** [una sola ventana por sección, sin 1.1 ni 1.2](relevo/lienzo-al-dia.md).
- La 4.1 es [el ejemplo](DISENO.md); cada logo, [en sus tamaños](contexto/niveles.md).
- **Se espera** su visto: las otras cinco funciones de la ventana 1, los colores de las secciones (395) y el triángulo en rojo. Sigue: 393.
- **Para seguir, se lee** [`primera-impresion.md`](relevo/primera-impresion.md): qué falta y los pasos.

### Primera impresión, segunda ronda (cuenta de Carlos Mario)
- **En la app** (PR 253, ADR 385), con el saludo de Tino.
- Su recorrido pasa a la ventana 1. **Se espera:** el responsable y el correo de los textos legales.

### El nivel en el perfil, publicado (cuenta de Carlos Mario)
- En la app desde el PR 258 (ADR 384), con su visto bueno. **Se espera:** más adelante quiere cambiar este apartado; él dice cuándo y qué.

### El teclado de los valores, publicado (cuenta de Carlos Mario)
- En la app desde el PR 266 (ADR 387).
- **Se espera:** que lo pruebe en su celular. Falta oírlo con un lector de pantalla.

### Los valores legales de 2027 (cuenta de Astrid)
- En la app: salario y auxilio (PR 242). Tarjeta E.2-2027.
- **Siguiente paso:** la UVT de `LEGAL_POR_ANIO[2027]`, cuando salga la resolución de la DIAN; el 8 de enero, el IPC.

### El manual de marca (cuenta de Carlos Mario)
- Rama `claude/project-thread-e1z3gw`. PR 298. [Listo](marca/README.md). Las puntas en cuadrícula ya son regla ([397](DECISIONS/397-las-puntas-en-cuadricula.md)). **Se espera:** que lo revise.
- **Íconos nuevos en toda la app** (ADR 396): [en qué va](relevo/iconos-una-familia/README.md). [Los 62, aprobados](relevo/iconos-una-familia/juntos.jpg). **Programados, sin publicar.** **Para Astrid:** cambian los fondos suaves de las secciones (395, `--fk-parte-*`). **Se espera** su visto; después, CHANGELOG, capturas y manual al día, y publicar.

### En pausa, para quien siga
- **Lo que falta en el +** (PR 243, ADR 376): aprobado y programado. **Siguiente paso:** traer `main` (choca en `atencion-hoy.js`), mostrarlo y, aprobado, pasar todas las pruebas y publicarlo.
- **Los otros dos casos de Inicio** (commit `feda4f04`): aprobados y programados. **Siguiente paso:** traerlos cuando Primera impresión quede lista ([APROBADO](APROBADO.md), ventana 2).
- **Adjuntar la foto o el documento** (PR 122, ADR 296): solo está el aviso. **Siguiente paso:** pegar su pedido, después de Mis cuentas.

### Poner al día lo viejo (cuenta de Astrid)
- Rama `claude/project-thread-vyxl18`. **Sigue:** quitar lo que no se usa, por partes, sin los PR abiertos. **Se espera de Astrid:** su visto a privacidad y términos.

### Las ventanas de consejos (cuenta de Linay)
- En la app: las siete (ADR 374) y Registrar sin deslizar (ADR 375).
- **Siguiente paso:** lo que obliga a deslizar, con muestra: los filtros de Movimientos.

### Fijos y los bancos para escoger (cuenta de Esteban)
- **Rama:** `claude/project-thread-lug3ai`, ADR 312 y 315. 2026-12-25, 9:30 p. m.
- **Ya funciona, sin subir:** Fijos, y los bancos con Mercado Pago
- **Siguiente paso:** pasar todas las pruebas de Fijos y publicarlo; después, los bancos

### La factura de papel térmico (cuenta de Linay)
- Rama `claude/project-thread-jwwf7v`, ADR 347 y 366 (ver 381). Por probar, ya en la app: hablar (338), Registrar (324), Día a día (327).

### Registrar, por partes (cuenta de Astrid)
- Rama cerrada, todo en `main`. Sigue en `claude/project-thread-qj7g1a`. ADR 381, [plan](relevo/factura-al-final/README.md).
- **En la app** (SW v1179): cómo empieza el +, con Tino en Gasté y Retiré, y Gasté completo, con su factura.
- **La cuenta de Carlos Mario** sigue los otros cuatro (PR 281, rama `claude/registrar-me-llego`). La barra hundida ([cómo](relevo/factura-al-final/barra-sin-linea.md)) está en el lienzo. **Falta** su visto por número.
- **Tino:** [cómo trabajamos y en qué va cada uno](relevo/dibujos-de-tino.md). **Se espera de Astrid:** que pruebe Gasté, el dibujo de "¿Qué quieres anotar?" y el de Me llegó, y el visto de las escenas de Presté y Transferí, ya sin chiste, y de la frase "Cuéntame tu gasto".

### Tino en las categorías (cuenta de Linay)
- 18 dibujos en la app ([339](DECISIONS/339-un-tino-para-cada-categoria.md)). Rama `claude/project-thread-51zl17`.
- **Se espera:** [los otros 11](relevo/dibujos-de-tino.md), de Carro en adelante.

### Los íconos propios (cuenta de Linay)
- En la app (ADR 353). Rama: `claude/project-thread-dy57rf`. [Plan](relevo/iconos-propios.md). En curso: colores (ADR 365).
- **Cambió el 2026-12-29:** los reemplaza el ADR 396. Ya no se dibujan más así.

### Los prompts para Claude Design (cuenta de Esteban)
- **En pausa:** los diez están escritos y se ajustan cuando le toque a su ventana. Las imágenes las tiene Esteban, no el repositorio.

---

## 3. Claude Design

**Lienzo:** ["Finko · Rediseño"](https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp). La página "Contexto" es la copia de [DISENO](DISENO.md) que lee Claude Design. **Lo tiene:** la cuenta de Carlos Mario, desde el 2026-12-28.

**El estilo aprobado el 2026-12-24** nació en ["Finko · Tres diseños"](https://claude.ai/artifact/L6xhgqnbANG678imEM2R1S), que queda de referencia. Qué se aprobó: [`tres-disenos.md`](relevo/tres-disenos.md). Cómo se ve: [`estilo/`](relevo/estilo/README.md). **Desde el 2026-12-28 cada ventana se vuelve a crear en su turno:** los pedidos de abajo esperan a que llegue la suya.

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

## 4. Decidido en el chat

Lo que el usuario aprobó, por ventana: [APROBADO](APROBADO.md). Lo que cambia cómo trabajamos: [METODO](METODO.md).

- **2026-12-25, un apartado a la vez.** Se publica antes de abrir el siguiente. No quiere copia de prueba: lo mira en el lienzo.
- **2026-12-25, diseñar y programar van a la par.** Si la app queda distinta, el lienzo se corrige.
