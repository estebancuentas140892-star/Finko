# El formulario fácil y la factura al final: cómo se programa

> Revisado: 2026-12-29. **Estado: aprobado llenar fácil y la factura al final. El + va por pasos: qué, cómo y formulario. Los cuadros, en color profundo. Todo aprobado. En la app ya están cómo empieza el + y Gasté completo; siguen los otros cuatro.** Qué se decidió y por qué: [ADR 381](../../DECISIONS/381-llenar-facil-y-la-factura-al-final.md).

> **Ojo, 2026-12-31:** Gasté cambió. Las tres preguntas con casillas arriba, que siguen en la app, las reemplaza una conversación con Tino: [lo escogido, paso a paso](https://github.com/estebancuentas140892-star/Finko/blob/claude/registrar-me-llego/docs/relevo/factura-al-final/para-seguir/README.md), PR 281. De esta página siguen valiendo la factura, el sello y las demás puertas.

## Para qué sirve este archivo

- Quien programe esto empieza por acá, desde cualquier cuenta.
- **La muestra es [`muestra.html`](muestra.html):** se abre en el navegador y se toca. No usa datos de nadie.
- Al quedar todo en la app, se borra esta carpeta.

## Cuándo

1. **Ya, por partes** (Astrid, 2026-12-28: lo aprobado se monta de una vez). Primero cómo empieza; después **Gasté completo**, de las tres preguntas a la factura sellada; al final, los otros cuatro.
2. El [PR 243](https://github.com/estebancuentas140892-star/Finko/pull/243) cambia `mano.js`, `mano-datos.js`, `mano-vista.js` y `mano-guardar.js`: se une después, sobre esto.

## En qué orden

Cada parte se prueba en los tres niveles antes de seguir. Se publica cada una apenas sirve sola.

| Parte | Qué se hace | Dónde |
|---|---|---|
| 1. La factura sellada **(en la app)** | El papel ya lleno, el sello y sus tres movimientos: imprimir, enrollar y desenrollar | `ui/factura-sellada.js`, `styles/factura-sellada.css` |
| 1b. Cómo empieza el + **(en la app)** | En Inicio, qué se anota. En Día a día, directo a cómo. Hablar y Leer documento, sin dorado, también en Inicio vacío. Falta en las otras secciones: va con la parte 5 | `ui/entrada.js`, `styles/entrada.css`, `_pintarEntrada()` en `ui/mano.js` |
| 2. Las tres preguntas **(Gasté, en la app)** | Faltan Me llegó, Presté, Retiré y Transferí | `ui/tres-preguntas.js`, `styles/tres-preguntas.css`, `ui/apunte.js`, `_cuerpoDelApunte()` en `ui/mano.js`, `styles/apunte.css` |
| 2b. Hablar | Los ejemplos con la frase por partes, y qué falta mientras oye | `htmlOyendo()` en `ui/apunte.js`, `ui/voz.js` |
| 3. Aprobar **(Gasté, en la app)** | Guardar, y en vez del aviso "Quedó en ...", la factura con Ver dónde quedó, Deshacer y Anotar otro | `_terminar()` en `ui/mano.js`, `ui/quedo-en.js` |
| 4. Volver a abrirla **(gastos del día a día, en la app)** | Al tocar un renglón en Día a día y Movimientos. También lo anotado antes | `ui/recibo-gasto.js`, `_htmlRecibo()` |
| 5. Las demás puertas | El + de las otras secciones, y lo que llega por voz, foto o mensaje | `ui/anotar.js`, `ui/anotar-vista.js`, `ui/mano.js` |
| 6. Quitar lo que sobra | El resaltador y los campos dentro del papel, con sus pruebas | `pnpm run sin-uso` |

## Qué pregunta cada sección

*Propuesta. Cada formulario se dibuja y se aprueba en el turno de su sección. La muestra trae Día a día y Fijos.*

| Sección | Sus preguntas |
|---|---|
| Día a día | cuánto fue, en qué, con qué pagaste |
| Fijos | cuánto es, qué pago es, qué día se paga |
| Deudas | cuánto debes, a quién, qué cuota y qué día |
| Límites | en qué categoría, cuánto es lo máximo al mes |
| Fondo | cuánto, guardar o sacar, de qué cuenta |
| Reservas | para qué es, cuánto necesitas, para cuándo |
| Metas | qué quieres lograr, cuánto cuesta, para cuándo |
| Inversión | cuánto, dónde está, cuándo vence |
| Me deben | cuánto prestaste, a quién, de qué cuenta salió |
| Mis cuentas | el de Inicio, con la transferencia escogida, como hoy |

## En qué va, para seguir desde otra cuenta

Al 2026-12-29. **En la app: cómo empieza el +, con los Tinos de Gasté y Retiré, y Gasté completo.** Sigue Me llegó. La muestra es un solo archivo y se corrige ahí mismo.

| Tema | Estado | Se ve en |
|---|---|---|
| La factura, sin íconos y con cada dato en su casilla | corregida como la pidió Astrid | [imagen](imagenes/aprobado-factura-sin-iconos.webp) |
| Volver a la izquierda, cerrar a la derecha | aprobado | [imagen](imagenes/aprobado-volver-y-cerrar.webp) |
| Tino grande y en proporción, o no sale | aprobado | [imagen](imagenes/aprobado-tino-grande-o-no-sale.webp) |
| El color de cada sección (abajo) | aprobado | la muestra |
| Me llegó, Retiré y Transferí, con dibujo y frase | aprobado, desde la cuenta de Carlos Mario | [imagen](imagenes/aprobado-dibujo-y-frase.webp) |
| Tino de Gasté | aprobado (2026-12-28), en la app | [cómo queda](../../aprobado/tino-gaste.jpg), [dibujo](../tino/tino-gaste.svg) |
| Volver y cerrar, con la forma de la caneca | aprobado por Astrid el 2026-12-29 (ADR 381 D21), en la app | [imagen](../../aprobado/registrar-volver.jpg) |
| La frase de cada forma | **por ver**: "Cuéntame tu gasto" en vez de "¿Cómo lo anotas?", y una para cada una. "¿En qué te lo gastaste?" repite la pregunta que sigue en A mano | la muestra |
| Tino de Me llegó | **se vuelve a dibujar** (2026-12-28): cambió el personaje. En la muestra, el primero | [cómo queda](imagenes/tino-llego.webp), [dibujo](../tino/tino-llego.svg) |
| Tino de Retiré | aprobado (2026-12-28), en la app | [prueba en su ventana](imagenes/tino-retire-nuevo.webp) |
| Tino de Presté y de Transferí | Astrid tiene los bocetos y sus prompts: faltan los dibujos | [dibujos](../dibujos-de-tino.md) |
| Tino de Carro, con la cabrilla completa | espera el dibujo de Astrid | [cómo queda](imagenes/tino-carro-a-la-derecha.webp), [dibujo de hoy](../tino/tino-carro.svg), [prompt 20](../prompts-de-tino.md) |

**Los colores:** Gasté, café de Día a día. Presté, violeta de Me deben. Me llegó, Retiré y Transferí, azul de Mis cuentas. Un pago fijo, el de Fijos. "Apunte rápido", verde.

**Después de eso:** poner en la muestra los Tinos que faltan, a medida que lleguen. **Sin probar:** un celular real.

**Pasar un Tino a la app,** paso a paso: [`dibujos-de-tino.md`](../dibujos-de-tino.md), sección 7.

## Si otra cuenta continúa

Astrid pidió el 2026-12-29 dejar esto listo para que siga la cuenta de Carlos Mario. **No hay nada a medias:** todo está en `main`, y de Me llegó no se ha programado nada.

**Lo que falta**

1. **El visto de Astrid a Gasté,** anotando un gasto en su celular. No frena lo demás: si corrige algo, se corrige también en los otros.
2. **Los cuatro que siguen,** uno a la vez y publicado antes del siguiente: Me llegó, Presté, Retiré y Transferí. Mientras tanto usan el formulario anterior.
3. **Los Tinos,** abajo.

**Cada formulario, paso a paso**

1. Mirar cómo queda en [`muestra.html`](muestra.html), que ya trae los cinco con sus preguntas.
2. **Las preguntas:** `_enPreguntas()`, en `ui/mano.js`, hoy solo deja pasar `gasto`. `ui/tres-preguntas.js` tiene los textos y las listas de Gasté escritos fijos: se reciben según el tipo.
3. **La factura:** `abrirFactura()`, en `ui/factura-sellada.js`, solo lee `S.gastos`. Tiene que leer también lo que guarda ese tipo.
4. **Al aprobar:** `_terminar()`, en `ui/mano.js`, abre la factura en vez del aviso "Quedó en ...".
5. **Volver a abrirla** desde Movimientos y desde su sección. Hoy `ui/recibo-gasto.js` solo la abre para los gastos del día a día.
6. **Probar** con las ayudas de `tests/e2e/helpers/registrar.js`, en los tres niveles, y que Deshacer deje las cuentas como estaban.
7. Al terminar los cuatro, quitar el formulario anterior (parte 6).

| Formulario | Sus tres preguntas |
|---|---|
| Me llegó | ¿Cuánto te llegó? ¿De qué fue? ¿A dónde llegó? |
| Presté | ¿Cuánto prestaste? ¿A quién? ¿De dónde salió? |
| Retiré | ¿Cuánto sacaste? ¿De dónde lo sacaste? La tercera ya viene puesta: "Ahora está en" Efectivo |
| Transferí | ¿Cuánto pasaste? ¿De dónde salió? ¿A dónde llegó? |

**Los Tinos que faltan.** Los dibuja Astrid, uno a la vez. El texto para pedirlos está en [`prompts-de-tino.md`](../prompts-de-tino.md), y cómo se miden y se ponen, en [`dibujos-de-tino.md`](../dibujos-de-tino.md).

| Ventana | Qué falta | Boceto | Prompt |
|---|---|---|---|
| ¿Qué quieres anotar? | el carriel hacia atrás. El mismo dibujo sale en Novedades, en las secciones vacías y en la hoja que confirma: se cambia en todas | [boceto](../tino/boceto-que.webp) | 38 |
| Me llegó | el dibujo nuevo | [boceto](../tino/boceto-llego.webp) | 31 |
| Presté | el visto de la escena y el dibujo | [boceto](../tino/boceto-preste.webp) | 32 |
| Transferí | el visto de la escena y el dibujo | [boceto](../tino/boceto-transferi.webp) | 34 |

**Un formulario no espera a su Tino:** mientras llega, sale el de la libreta.

**Para pegar en la otra cuenta**

```text
Continúa con Registrar, lo que venía haciendo la cuenta de Astrid. Corre pnpm run relevo y lee docs/relevo/factura-al-final/README.md, la parte "Si otra cuenta continúa": ahí está qué quedó listo, qué falta y cómo se hace. No rediseñes nada: el diseño ya está aprobado (ADR 381) y se ve en muestra.html.

Ya está en la app: cómo empieza el +, y Gasté completo, con sus tres preguntas y la factura con el sello.

Sigue Me llegó, con el mismo recorrido de Gasté: ¿cuánto te llegó?, ¿de qué fue?, ¿a dónde llegó?, y al aprobar sale su factura con el sello. Pruébalo en los tres niveles, publícalo y muéstrame cómo quedó. Después, uno a la vez: Presté, Retiré y Transferí.

Antes de programar, abre el PR en borrador y anota en el relevo que lo tiene esta cuenta. Los dibujos de Tino los hace Astrid: no los esperes ni los dibujes.
```

## En el lienzo

Desde el 2026-12-28, "Finko · Rediseño" tiene la página **"3 Registrar"** (`registrar`), con lo aprobado. La parte 1 ya son imágenes de la app (2026-12-29); las demás, de la muestra.

- **Ojo:** rehacerlo vuelve a poner la muestra en la parte 1 (`que-*`, `como-*` y `t*-que-*`): esas no se suben. Al cambiar `muestra.html`, se rehace con `node docs/relevo/factura-al-final/lienzo.cjs <carpeta>` y se une a su índice. Las notas "Cambios" no se tocan.
- **Cuidado:** `pnpm run lienzo` borra los tableros de la página que arma. Al dibujar cómo es hoy Registrar, conservar los `R-*.dc.html` mientras no esté publicado.
- **Al día el 2026-12-29:** las partes 2, 5, 6 y "Tócalo" llevan la barra con el nombre, y volver y cerrar con la forma de la caneca, también en las preguntas y en la factura. "Contexto" ya trae lo nuevo del ADR 381. El teclado de la muestra es el sencillo; el que hace cuentas ([387](../../DECISIONS/387-el-teclado-hace-cuentas.md)) ya está en la app.
- Faltan los Tinos de Me llegó, Presté, Transferí y Carro. En la imagen de Carro, el tablero quedó descartado: solo va la cabrilla completa.

## Lo que la muestra no trae

| Qué | Dónde va |
|---|---|
| Las cuotas, al pagar con tarjeta | un botón junto a la fecha y la foto, solo con tarjeta |
| Otra moneda | igual, desde Intermedio, o si ya la usa ([ADR 230](../../DECISIONS/230-niveles-de-experiencia.md) D17) |
| "Fue para alguien más", en una transferencia | igual |
| "Esto parece un pago fijo" y los avisos de dinero | en la pregunta que se está respondiendo |
| Si se presta o le prestan | dos botones en "¿A quién?" |
| Los montos ocultos | la factura también los oculta |

## Lo que hay que cuidar

- Guardar pasa por las mismas funciones de hoy (`guardarLoDeMano()`), y Deshacer usa lo que ellas devuelven.
- Lo que se deja a medias se sigue guardando como borrador.
- Las pruebas que hoy buscan la factura al llenar: `apunte`, `mano` y `boton-central` (navegador) y `factura-viva` (rápidas).
- Un préstamo que se recibe ya no sale en Inicio: va en Deudas, o hablando.
- Los ejemplos de Hablar los entiende la app de hoy (`entender()`). En la muestra, oír y leer son de mentira. Falta verla en un iPhone y un Android reales.
