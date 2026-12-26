# ADR 314 - Arriba en Inicio: en grande, lo que puedes gastar

**Estado:** Aceptada. El usuario aprobó el 2026-12-25 el cambio de lugar y dio las ideas de las frases; las frases finales las revisa él antes de publicar.
**Fecha:** 2026-12-25
**Autores:** Esteban (lo notó y dio las ideas de las frases). Claude Opus 5.6 (bocetos e implementación).
**Relación:** en el teléfono **sustituye** qué va en grande (D1) y la casilla dorada (D2) del [308](308-el-total-y-lo-que-puedes-gastar.md); **conserva** su figura (D3), sus colores (D4), la cuenta del dinero ([270](270-inicio-por-niveles-en-el-telefono.md) D1, [302](302-lo-que-falta-cuenta-lo-que-llega-antes.md)) y las opciones y el plan (270 D8). El computador y el perfil niño no cambian.

---

## Contexto

- Con "Tienes en total" en grande, la persona siente que puede gastarse todo eso. El usuario lo dijo así: tiene que quedar totalmente claro qué puede gastar, "ya que para esto está Finko".
- La primera frase propuesta, "Ya descontamos tus pagos", hacía creer que Finko ya los había pagado. Alguien podría dejar de pagar una cuenta por eso.

## Decisión

### D1. En grande, lo que puedes gastar o lo que te falta

Es igual en los tres niveles. Lo decide `portadaDeInicio()`, y `cifraDeInicio()` da el rótulo y el número:

| Situación | En grande | Debajo |
|---|---|---|
| Queda dinero después de los pagos y del fondo | **Puedes gastar** | "Es lo que te queda al descontar los $2.380.000 que debes pagar hasta el 31." Con fondo: ", sin tocar tu fondo" |
| Lo mismo, en Principiante | **Puedes gastar** | "Son $43.500 para cada día." y "Recuerda: debes pagar $45.000 hasta el 31. No te gastes ese dinero." |
| No alcanza, y el fondo se puede usar | **Te faltan** | "Tu fondo alcanza para cubrirlo. Puedes usarlo para no atrasarte y después volver a ahorrarlo." y "Ver opciones" |
| No alcanza, y el fondo cubre una parte | **Te faltan** | "Tu fondo cubre $600.000 y faltarían $592.500." y el mismo consejo |
| No alcanza, sin fondo o con uno en un CDT | **Te faltan** | "Para tus pagos hasta el 31." y "Ver opciones" |
| Hay un plan guardado | **Te faltan** | El plan, con "Cambiar" |
| Alcanza sin que sobre | **En total tienes** | "Lo necesitas todo para tus pagos hasta el 31." Si es por un ingreso: "Te alcanza cuando llegue tu ingreso del 30." |
| No ha anotado sus pagos | **En total tienes** | "Anota tus pagos y te decimos cuánto de esto puedes gastar.": abre el + en Fijos |
| A sus pagos les falta la fecha | **En total tienes** | "Pon la fecha de tus cuotas y te decimos cuánto de esto puedes gastar.": abre ese dato |
| Ya marcó todos sus pagos | **Puedes gastar** | "Ya marcaste todos tus pagos de este mes." |
| Todo lo que tiene es de su fondo | **En total tienes** | "Todo es de tu fondo: déjalo para una emergencia." |

- Nunca se lee "Puedes gastar $0", ni un signo menos junto a "Te faltan".
- "Atrasarte más" solo si ya hay un pago vencido.

### D2. Debajo, el total

- La primera ficha de la figura es "En total tienes", con "Sin descontar tus pagos" o "Incluye lo de tu fondo". Lleva a Mis cuentas. Los bancos y el efectivo suman ese total.
- Si en grande ya va el total, o es la misma cifra, la ficha no sale: la figura empieza en dónde está el dinero.
- "Incluye", no "sumando": el fondo ya está dentro de las cuentas.

### D3. Ninguna frase dice que Finko pagó, descontó o movió dinero

Finko anota y guía: cada frase dice qué hacer o qué significa el número. Es regla para toda la app. Aquí cambiaron además:

- "Ya está descontado de lo que puedes gastar", en la tarjeta de un pago: ahora "Deja este dinero listo para ese día".
- "Te lo recordamos aquí el viernes 25", en las opciones: ahora "Lo verás aquí el viernes 25".

### D4. "Ver opciones" da el mismo consejo

La primera opción es usar el fondo si se puede: "Lo tienes a la mano para no atrasarte. Te quedarían $1.547.500 y después vuelves a ahorrarlo". Antes la portada decía "sin tocar tu fondo". La persona siempre decide.

## Lo que se apartó del dibujo

| En el dibujo | En la app | Por qué |
|---|---|---|
| "Tu fondo cubre $600.000." | Suma "y faltarían $592.500" | Es lo que la persona necesita para decidir |
| Principiante con fondo no estaba | "Son $140.750 para cada día, sin tocar tu fondo." | Sin eso, las cuentas no cuadran a la vista |
| "El 10 de diciembre tenías", al volver | No está | La app no guarda qué día se miró cada saldo; "¿Todavía tienes eso?" sigue en Pendientes |

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Llamarlo "Disponible" | Los bancos usan esa palabra para el saldo sin descontar los pagos: es la misma confusión |
| "Deja $2.380.000 para tus pagos" | No explica de dónde sale el número |
| "Puedes gastar" todo si no ha anotado pagos | Le diría que puede gastarlo sin saber qué debe |
| "Te alcanza justo" en letras, en el lugar de la cifra | La cifra grande dejaría de ser un número |

## Consecuencias

- `casillaDeInicio()`, `htmlCasilla()`, las clases `.ini-caja*` y el token `--fk-ini-casilla` ya no existen: los reemplazan `portadaDeInicio()`, `cifraDeInicio()`, `htmlPortada()`, `.ini-dice*` y `.ini-plan`.
- `dineroDeInicio()` suma `yaPago` y `sinDia`. Los pagos sin día los da `pagosSinDia()`, que también usa Pendientes: una sola cuenta.
- Pagar algo que ya se contaba no cambia "Puedes gastar"; baja el total.
