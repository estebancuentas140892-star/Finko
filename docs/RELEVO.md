# Relevo - Finko

> **Qué está haciendo cada cuenta y qué se acordó fuera del repositorio.**
> Se trabaja desde cuatro cuentas de Claude: Esteban, Astrid, Carlos Mario y Linay. **Lo que no queda acá, las demás no lo saben.**
> Qué se busca está en [OBJETIVO](OBJETIVO.md); cómo trabajamos, en [METODO](METODO.md); cómo se diseña, en [DISENO](DISENO.md).
> NO contiene: tareas sin empezar ([BOARD](BOARD.md)), tareas cerradas ([CHANGELOG](CHANGELOG.md)) ni el porqué de una decisión ([DECISIONS](DECISIONS/README.md)). Techo: 10 KB.
> Revisado: 2026-12-30.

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

### Lo que lleva la cuenta de Carlos Mario (2026-12-30, 9:15 a. m.)
Escogido no es aprobado
- **Registrar,** PR 281, rama `claude/registrar-me-llego`. **En pausa,** también Gasté, hasta terminar Primera impresión.
- **Para Astrid, en la ventana 1** ([detalle](relevo/para-astrid.md)): los lugares en cada celular, "Otro lugar" (397), el lienzo por cuadros, la franja clara y [el sol y la luna](relevo/sol-y-luna/README.md).

### La pantalla de los lugares (cuenta de Astrid)
- En la app: los lugares (383), Tino grande (386) y "Dime cuánto hay" (390).
- **"Decir tu nombre"** y **"Entrar con tu familia"** (394), en la app: SW v1190. **Falta** probarla en dos teléfonos.
- **Regla estricta para las cuatro cuentas:** [una sola ventana por sección, sin 1.1 ni 1.2](relevo/lienzo-al-dia.md).
- **Se espera** su visto: las otras cuatro funciones de la ventana 1, los colores (395) y los avisos (391). Rama `claude/project-thread-qj7g1a`.
- Seguir: [`primera-impresion.md`](relevo/primera-impresion.md).

### Lo publicado (cuenta de Carlos Mario)
- Segunda ronda de Primera impresión (385), nivel en el perfil (384) y teclado (387). **Se espera:** responsable y correo de los textos legales, y que pruebe el teclado.

### Los valores legales de 2027 (cuenta de Astrid)
- En la app: salario y auxilio (PR 242). Tarjeta E.2-2027.
- **Siguiente paso:** en `LEGAL_POR_ANIO[2027]`, la fuente de la UVT: Resolución DIAN 000045 del 23-12-2026, leída, $55.673. El 8 de enero, el IPC.

### El manual de marca y los íconos nuevos, publicados (cuenta de Carlos Mario)
- En la app desde el PR 298 (SW v1188, [396](DECISIONS/396-una-sola-familia-de-iconos.md)). **Todo diseño mira antes el [manual](marca/README.md).** **Se espera:** que lo revise.
- **Para Astrid:** cambiaron los fondos suaves de las secciones (395, `--fk-parte-*`).
- **Falta:** las casillas en cuadrícula ([397](DECISIONS/397-las-puntas-en-cuadricula.md)); los avisos de Inicio, en su turno.

### En pausa, para quien siga
- **Lo que falta en el +** (PR 243, ADR 376): aprobado y programado. **Siguiente paso:** traer `main` (choca en `atencion-hoy.js`), mostrarlo y, aprobado, pasar todas las pruebas y publicarlo.
- **Los otros dos casos de Inicio** (commit `feda4f04`): aprobados y programados. **Siguiente paso:** traerlos cuando Primera impresión quede lista ([APROBADO](APROBADO.md), ventana 2).
- **Adjuntar la foto o el documento** (PR 122, ADR 296): solo está el aviso. **Siguiente paso:** dibujarla, después de Mis cuentas.

### Poner al día lo viejo (cuenta de Astrid)
- Rama `claude/project-thread-vyxl18`. **Sigue:** quitar lo que no se usa, por partes, sin los PR abiertos. **Se espera de Astrid:** su visto a privacidad y términos.

### Cómo se distribuye el texto (Astrid)
- [ADR 400](DECISIONS/400-como-se-distribuye-el-texto.md). **Siguiente paso:** aplicarla en la ventana 1 (PR 302) y en "Contexto", en el lienzo.

### Las ventanas de consejos (cuenta de Linay)
- En la app: las siete (ADR 374) y Registrar sin deslizar (ADR 375).
- **Siguiente paso:** lo que obliga a deslizar, con muestra: los filtros de Movimientos.

### Fijos y los bancos para escoger (cuenta de Esteban)
- **En pausa,** PR 150, ADR 312 y 315: Fijos, y los bancos con Mercado Pago.
- **Siguiente paso, en su turno:** ajustarlo a lo del 27, probarlo todo y publicarlo.

### La factura de papel térmico (cuenta de Linay)
- Rama `claude/project-thread-jwwf7v`, ADR 347 y 366 (ver 381). Por probar: hablar (338), Registrar (324), Día a día (327).

### Registrar, por partes (cuenta de Astrid)
- Sigue en `claude/project-thread-qj7g1a`. ADR 381, [plan](relevo/factura-al-final/README.md).
- **En la app** (SW v1179): cómo empieza el +, con Tino en Gasté y Retiré, y Gasté completo, con su factura.
- **La cuenta de Carlos Mario** sigue los otros cuatro (PR 281, rama `claude/registrar-me-llego`). La barra hundida ([cómo](relevo/factura-al-final/barra-sin-linea.md)) está en el lienzo. **Falta** su visto por número.
- **Tino:** [cómo trabajamos y en qué va cada uno](relevo/dibujos-de-tino.md). **Se espera de Astrid:** que pruebe Gasté, el dibujo de "¿Qué quieres anotar?" y el de Me llegó, y el visto de las escenas de Presté y Transferí, ya sin chiste, y de la frase "Cuéntame tu gasto".

### Tino en las categorías (cuenta de Linay)
- 18 dibujos en la app ([339](DECISIONS/339-un-tino-para-cada-categoria.md)). Rama `claude/project-thread-51zl17`.
- **Se espera:** [los otros 11](relevo/dibujos-de-tino.md), de Carro en adelante.

### El 4x1000 y la renta en 2027 (cuenta de Esteban)
- En la app: entre cuentas propias no se paga (ADR 403), y declara quien reciba 1.040 UVT desde 2027 (ADR 404).
- **Se espera** su respuesta: que esos traslados no sumen como consignación.

### Los cobros de la tarjeta (cuenta de Esteban)
- [Detalle](relevo/cobros-de-la-tarjeta.md), sin programar. Textos aprobados; los valores, no. **Sigue:** el diseño, después de Primera impresión.
- **El aspecto de Mis cuentas,** PR 328, rama `claude/project-thread-rw8g45`, última subida 2026-12-30, 5:45 p. m. **En pausa.** Es solo muestra, sin programar.
  - **Escogido, sin aprobar:** [tarjeta mate y billetera](relevo/tarjetas-ideas/README.md), [ahorros y corriente](relevo/tarjetas-ideas/ahorros-y-corriente.md), y el texto de [los avances](relevo/tarjetas-ideas/avances.md).
  - **Escrito, sin dibujar:** las preguntas al crear la cuenta y qué cambia con el sobregiro. **Error de hoy:** BUG-071.
  - **Siguiente paso:** montarlo en el lienzo, ventana 13, con el PR 322; después, dibujar esas preguntas.

---

## 3. Claude Design

**Lienzo:** ["Finko · Rediseño"](https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp). La página "Contexto" es la copia de [DISENO](DISENO.md) que lee Claude Design. Qué cuenta lleva cada página: su nota "Cómo van".

**El estilo aprobado el 2026-12-24** nació en ["Finko · Tres diseños"](https://claude.ai/artifact/L6xhgqnbANG678imEM2R1S), que queda de referencia. Qué se aprobó: [`tres-disenos.md`](relevo/tres-disenos.md). Cómo se ve: [`estilo/`](relevo/estilo/README.md). **Desde el 2026-12-28 cada ventana se vuelve a crear en su turno:** la dibuja Claude Code (2026-12-30), y el texto de abajo le dice qué debe llevar. No se pega.

| Orden | Ventana | Estado | Texto |
|---|---|---|---|
| 1b | Fijos en dos cuadros (cuenta de Linay) | pedido el 2026-12-27 | [`fijos-correcciones.md`](relevo/fijos-correcciones.md) |
| 2 | Tarjeta de crédito como medio de pago | en su turno | [`tarjeta-de-credito.md`](relevo/tarjeta-de-credito.md) |
| 3 | Ahorro (ventanas 8 a 11) | en su turno | [`ahorro.md`](relevo/ahorro.md) |
| 4 | Mis cuentas (13) | después del 2 | [`mis-cuentas.md`](relevo/mis-cuentas.md) |
| 5 | Movimientos (14) | después del 2 | [`movimientos.md`](relevo/movimientos.md) |
| 6 | Me deben (15) | en su turno | [`me-deben.md`](relevo/me-deben.md) |
| 7 | Calendario (16) | en su turno | [`calendario.md`](relevo/calendario.md) |
| 8 | Análisis, con las estadísticas de Avanzado (17) | en su turno | [`analisis.md`](relevo/analisis.md) |
| 9 | Ajustes (18) | en su turno | [`ajustes.md`](relevo/ajustes.md) |
| 10 | Adjuntar la foto o el documento (MEJ.7) | después del 4 | [`adjuntos.md`](relevo/adjuntos.md) |

---

## 4. Decidido en el chat

Lo que el usuario aprobó, por ventana: [APROBADO](APROBADO.md). Lo que cambia cómo trabajamos: [METODO](METODO.md).

- **2026-12-25.** Se publica antes de abrir el siguiente. No quiere copia de prueba: lo mira en el lienzo.
- **2026-12-25.** Si la app queda distinta, el lienzo se corrige.
