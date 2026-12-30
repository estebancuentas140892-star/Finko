# Relevo - Finko

> Este archivo responde **una sola pregunta: qué está haciendo cada cuenta y qué se acordó fuera del repositorio.**
> Se trabaja desde cuatro cuentas de Claude: Esteban, Astrid, Carlos Mario y Linay. **Lo que no queda acá, las demás no lo saben.**
> Qué se busca está en [OBJETIVO](OBJETIVO.md); cómo trabajamos, en [METODO](METODO.md); cómo se diseña, en [DISENO](DISENO.md).
> NO contiene: tareas sin empezar ([BOARD](BOARD.md)), tareas cerradas ([CHANGELOG](CHANGELOG.md)) ni el porqué de una decisión ([DECISIONS](DECISIONS/README.md)). Techo: 10 KB.
> Revisado: 2026-12-29.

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
- **Lo que el usuario aprobó** ya está en [APROBADO](APROBADO.md): se escribe en el momento, no al final.

### Qué no va acá

El repositorio es **público**. Nada de correos, claves, cifras reales de nadie, chats pegados ni enlaces con `sk=`.

---

## 2. Frentes abiertos

**Vamos en:** Primera impresión. Las cuatro cuentas trabajan en esta hasta que el usuario diga que quedó satisfecho ([METODO](METODO.md), sección 3). Sigue Inicio.

### La pantalla de los lugares (cuenta de Astrid)
- En la app: los lugares (ADR 383), Tino grande o no sale (386), "¿Cómo te llamas?" (388) y "Dime cuánto hay" (PR 276, ADR 390). **Se espera de Astrid** el Tino de "¿Dónde tienes tu dinero?" (ADR 389; [prompt 35](relevo/prompts-de-tino.md)).
- "Entra con tu familia", con 8 números (PR 285, ADR 390): en la app. **Se espera** que Astrid la pruebe con dos teléfonos.
- **Para seguir, se lee** [`primera-impresion.md`](relevo/primera-impresion.md): qué falta en cada pantalla y los pasos.

### Primera impresión, segunda ronda (cuenta de Carlos Mario)
- **En la app desde el PR 253** (SW v1180, ADR 385), con el saludo de Tino (388 D3).
- Su recorrido completo está en el lienzo. Termina cuando esa página quede vacía. **Se espera:** que apruebe del 1 al 9 por su número y qué errores se corrigen, del 1 al 7; el responsable y el correo de los textos legales.

### El nivel en el perfil, publicado (cuenta de Carlos Mario)
- En la app desde el PR 258 (ADR 384), con su visto bueno. **Se espera:** más adelante quiere cambiar este apartado; él dice cuándo y qué.

### El teclado de los valores, publicado (cuenta de Carlos Mario)
- En la app desde el PR 266 (ADR 387).
- **Se espera:** que lo pruebe en su celular y diga si quedó satisfecho. Falta oírlo con un lector de pantalla real.

### Los valores legales de 2027 (cuenta de Astrid)
- En la app: salario y auxilio (PR 242). Tarjeta E.2-2027.
- **Siguiente paso:** la UVT de `LEGAL_POR_ANIO[2027]`, cuando salga la resolución de la DIAN; hacia el 8 de enero, el IPC.

### En pausa, para quien siga
- **Lo que falta en el +** (PR 243, ADR 376): aprobado y programado. **Siguiente paso:** traer `main` (choca en `atencion-hoy.js`), mostrarlo y, aprobado, pasar todas las pruebas y publicarlo.
- **Los otros dos casos de Inicio** (commit `feda4f04`): aprobados y programados. **Siguiente paso:** traerlos cuando Primera impresión quede lista ([APROBADO](APROBADO.md), ventana 2).
- **Adjuntar la foto o el documento** (PR 122, ADR 296): solo está el aviso. **Siguiente paso:** pegar su pedido, después de Mis cuentas.

### Las ventanas de consejos (cuenta de Linay)
- En la app: las siete (ADR 374) y Registrar sin deslizar (ADR 375).
- **Siguiente paso:** lo que obliga a deslizar, con muestra: los filtros de Movimientos.

### Fijos y los bancos para escoger (cuenta de Esteban)
- **Rama:** `claude/project-thread-lug3ai`, ADR 312 y 315. 2026-12-25, 9:30 p. m.
- **Ya funciona, sin subir:** Fijos, y los bancos con Mercado Pago
- **Siguiente paso:** pasar todas las pruebas de Fijos y publicarlo; después, los bancos

### La factura de papel térmico (cuenta de Linay)
- Rama `claude/project-thread-jwwf7v`, ADR 347 y 366 (ver 381). Por probar, ya en la app: hablar (338), Registrar (324), Día a día (327).

### Registrar, por partes (cuentas de Astrid y Carlos Mario)
- ADR 381, [plan](relevo/factura-al-final/README.md). **En la app** (SW v1179): cómo empieza el +, con Tino en Gasté y Retiré, y Gasté completo, con su factura. El PR 243 debe traer `main`.
- **Faltan** Recibí (era Me llegó), Presté, Retiré y Transferí, de a uno ([cómo](relevo/factura-al-final/README.md#si-otra-cuenta-continúa)). PR 281: un chat, en Recibí y Gasté ([imagen](aprobado/registrar-conversacion.jpg)). **Para seguir, se lee [`para-seguir/`](relevo/factura-al-final/para-seguir/README.md)** (2026-12-29): lo escogido con su imagen, lo que espera respuesta, lo que falta en orden y cómo dibujar más. **Lo lleva la cuenta de Carlos Mario** (2026-12-29, 11:10 p. m.). **En pausa** (Carlos Mario, 2026-12-30): sigue cuando termine Primera impresión. **Siguiente paso:** que revise "Anotar un gasto" en el lienzo (381 D49 a D55); lo que corrija se cambia ahí, y sin su visto no se programa. Al unir: la X no se toca, se conservan las dos reglas al final de `botones-y-ventanas.css`, y el PR 301 reserva el SW v1187. **Al traer `main`** (choca en 11 archivos) mandan sus reglas: el cuidado en naranja o ámbar (ADR 395) y una sola línea de Íconos, la del PR 298. Ese PR ya está en la app (SW v1188): los nueve dibujos de Registrar pasan a su formato (una figura por ícono en `assets/svg/iconos/propios/` y su color en `COLORES` de `scripts/metal-iconos.js`). **Para la cuenta de Astrid (PR 295):** Carlos Mario pidió "¿Dónde tienes tu dinero?" con casillas claras (381 D35); aceptada completa ([imagen](aprobado/primera-impresion-donde.jpg)): falta su visto en el lienzo y montarla sobre esa rama.
- **Tino:** [cómo trabajamos y en qué va cada uno](relevo/dibujos-de-tino.md). **Se espera de Astrid:** que pruebe Gasté, el dibujo de "¿Qué quieres anotar?" y el de Me llegó, y el visto de las escenas de Presté y Transferí, ya sin chiste.

### Tino en las categorías (cuenta de Linay)
- 18 dibujos en la app ([339](DECISIONS/339-un-tino-para-cada-categoria.md)). Rama `claude/project-thread-51zl17`.
- **Se espera:** [los otros 11](relevo/dibujos-de-tino.md), de Carro en adelante.

### Los íconos propios (cuenta de Linay)
- En la app (ADR 353). Rama: `claude/project-thread-dy57rf`. [Plan](relevo/iconos-propios.md). En curso: colores (ADR 365).
- **Se espera:** Antojos, Familia, Otros y el de Más. **Para el PR 150:** ver ese plan.

### Los prompts para Claude Design (cuenta de Esteban)
- **Rama:** `claude/project-thread-s4jpk7`. Lo que siga va en un PR nuevo.
- **Ya está:** los diez, las imágenes de la app en los tres niveles y el estilo aprobado.
- **En pausa:** se ajustan cuando le toque a su ventana.
- **Las imágenes** las tiene Esteban, no el repositorio. Una por ventana; al publicarla, se rehace la suya.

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

- **2026-12-29, la forma de trabajar con el lienzo:** se monta ahí, él aprueba por número de cuadro, se prueba y se publica ([METODO](METODO.md), 3).
- **2026-12-25, un apartado a la vez.** Se publica antes de abrir el siguiente, y el usuario lo mira en la app: no quiere copia de prueba.
- **2026-12-25, diseñar y programar van a la par.** Lo aprobado en una muestra se prueba y se publica, una ventana a la vez. Si la app queda distinta, el lienzo se corrige.
