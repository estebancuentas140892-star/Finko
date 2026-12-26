# ADR 289 - En el teléfono, una sección no repite lo que hace el +

**Estado:** Aceptada y aplicada (2026-12-23, SW v1058). El [292](292-el-mas-segun-la-seccion.md) sustituye la tabla de D3.
**Fecha:** 2026-12-23
**Autores:** pedido directo (el botón central es el centro de todo), con el lienzo de Claude Design. Claude Opus 5.6 (implementación).
**Relación:** completa el [288](288-un-solo-formulario-desde-el-mas.md), que dejó los "Agregar" mientras se confirmaba el reemplazo. En el teléfono **retira** "Nueva meta" y "Nueva reserva" del [212](212-ahorro-del-lienzo.md) (D3 y D10), "Registrar un préstamo" bajo la lista del [135](135-mis-cuentas-y-me-deben-en-el-telefono.md), "Agregar un pago fijo" del [277](277-fijos-se-pagan-contandolo.md) y "De una vez" en Tu ingreso. El computador no cambia.

---

## Contexto

Cada sección cerraba su lista con un "Agregar" que hacía lo mismo que el +, a pocos centímetros de él, con otro formulario.

## Decisión

### D1. Sale el botón que el + ya cubre

Fijos, Metas, Reservas, Inversión, Me deben y los ingresos de una vez. Cubrir es que todo lo que pedía el formulario anterior se pueda poner desde el + o corregir después en la ficha.

### D2. Una sección vacía sí lleva botón, y abre el mismo +

Metas, Reservas, Inversión y Me deben. Ahí el botón enseña por dónde empezar. Lo de la sección va primero.

### D3. Lo que el + no cubre se queda

| Botón | Lo que falta en el + |
|---|---|
| "Agregar una deuda" | El cupo de una tarjeta, los datos para pagar y el pago automático |
| "Nuevo" de Límites | Poner el tope a solo una parte de una categoría |
| "Agregar cuenta" | La tarjeta de crédito con su cupo |
| "Ingreso fijo" | Un ingreso que se repite y todavía no llegó |
| "Empezar mi fondo" | Elegir para cuántos meses |

Cada uno sale cuando el + lo haga (tarjeta MANO.2).

### D4. Actuar sobre algo que ya existe no es agregar

Aportar, pagar, abonar y "Ponle límite" a una categoría siguen donde están.

## Alternativas rechazadas

- **Quitarlos todos ya.** Se perdería, por ejemplo, el cupo de una tarjeta.
- **Dejarlos y que abran el +.** Son dos botones iguales en la misma pantalla.

## Consecuencias

- Una sección nueva no lleva "Agregar" en el teléfono, salvo en su vacío.
