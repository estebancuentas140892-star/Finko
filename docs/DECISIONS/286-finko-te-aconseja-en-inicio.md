# ADR 286 - En el teléfono, Inicio da un consejo a la vez

**Estado:** Aceptada y aplicada (2026-12-23, SW v1056).
**Fecha:** 2026-12-23
**Autores:** pedido directo (que Finko guíe y ayude a decidir con los datos de la persona, sin saturar), con el lienzo de Claude Design ("Finko te aconseja"). Claude Opus 5.6 (implementación).
**Relación:** en el teléfono **sustituye** "Un consejo" al final de Inicio del [270](270-inicio-por-niveles-en-el-telefono.md) (D5): el límite que se acerca se ve con su barra en los dos primeros niveles. **Precisa** el [230](230-niveles-de-experiencia.md) (D14): Avanzado solo recibe un consejo cuando algo cambió en su plan. **Conserva** "Novedades" del [149](149-inicio-centro-de-atencion-rapida.md) (D2), "Por resolver" del [284](284-los-avisos-viven-en-inicio.md), el plan de Deudas del [283](283-deudas-dice-por-cual-empezar.md), el criterio de gasto hormiga del [186](186-movimientos-encuentra-y-hormiga-por-frecuencia.md) y el computador como estaba.

---

## Contexto

Finko ya calculaba qué deuda pagar primero, qué gasto pequeño se repite y cuánto queda para el mes, pero cada cosa estaba en su sección. Quien no sabe de finanzas no entra a buscarla.

## Decisión

### D1. Una tarjeta, un consejo

"Finko te aconseja" va debajo de "Por resolver", con borde fino y botón de contorno: lo que hay que pagar sigue mandando. Trae qué hacer, "Ver por qué" y "Ahora no".

### D2. Sale el que más ayuda

Orden fijo, y sale el primero que aplica:

1. Las deudas: ponerse al día con la vencida y la forma de pagar que conviene. Calla cuando la persona ya eligió una forma o si falta un interés.
2. Lo pequeño que se repite en una categoría sin límite. Calla si dijo que era una necesidad.
3. Tres o más servicios de video.
4. Guardar una parte chica (15 % de lo que sobraría, en decenas de mil) para una emergencia. Nunca con un pago vencido.
5. Gastó menos que el mes pasado a la misma fecha, si en total tampoco gastó más.
6. Intermedio: el ritmo, si va por encima del mes pasado, o cuánto queda por día.
7. Falta anotar gastos.

### D3. Las cifras son las de cada sección

Las deudas salen de `planDeDeudas()`, lo que puede gastar de `dineroDeInicio()` y lo pequeño de `gastosHormiga()`. "Ver por qué" muestra esos números y explica la palabra nueva.

### D4. Sin datos no hay cuentas

Del 1 al 7 no se dice a cuánto llegaría el mes. Tampoco si la persona dejó de anotar hace una semana o empezó a mitad de mes: gastar poco y anotar poco se ven igual.

### D5. "Ahora no" es una semana

Se guarda en `config.consejosDejados` y ese día no sale otro. También cuenta responder a uno. La buena noticia se cierra y no vuelve en el mes.

### D6. Por nivel

Principiante lee un título y la explicación. Intermedio, una frase. Avanzado, solo si una deuda vencida cambió el orden de su plan.

### D7. Nada se dice dos veces

Con el consejo de los servicios de video no sale "Pagas N suscripciones" en Novedades, y con el de lo pequeño espera la pregunta "¿necesidad o deseo?" de esos gastos.

## Lo que se apartó del lienzo

- "Con un límite, Finko te avisa antes" pasó a "en Inicio ves cuando te acercas": es lo que la app hace.
- La confirmación de guardar y del límite usa el aviso de siempre con "Deshacer", no una franja nueva.
- "Usaste parte de tu fondo" no se hizo: Finko no sabe si un gasto salió del fondo.

## Alternativas rechazadas

- **Varias tarjetas o un carrusel.** Vuelve a llenar Inicio.
- **Un consejo por sección.** Obliga a recorrerlas, lo que el ADR 284 quitó.
- **Rachas o puntos por seguirlos.** El [ADR 008](008-mecanicas-de-habito.md) ya lo descartó.

## Consecuencias

- Un consejo nuevo es una función en `consejos-cuales.js` y su lugar en `_EN_ORDEN`.
- Guardar para una emergencia por primera vez empieza el fondo con meta de tres meses. No mueve ninguna cuenta.
- El orden y los umbrales son un criterio inicial: se ajustan con el uso.
