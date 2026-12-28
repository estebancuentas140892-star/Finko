# ADR 363: Un lugar a la vez, y volver en plata

- **Fecha:** 2026-12-27
- **Estado:** Vigente (D4 lo cambia el [ADR 367](367-volver-y-cerrar.md)). Ajusta el [ADR 271](271-primer-uso-nombre-y-donde-esta-tu-dinero.md) (el lugar abierto) y el [ADR 355](355-los-cuadros-de-los-bancos-parejos.md).
- **Alcance:** "¿Dónde tienes tu dinero?" en la primera vez y al abrirla desde Inicio, en los tres niveles.

## Contexto

Quien toca "Otro lugar" y después "Otro" ya vio los bancos y el suyo no estaba. Aun así, debajo de lo que tenía que escribir volvían a salir los seis cuadros. No cabía todo, el título se cortaba y la caja oscura con líneas doradas no se parecía al resto. La flecha de volver era un texto plano.

## Decisión

- **D1. Con un lugar abierto se ve solo ese lugar,** sea "Otro" o un banco: su nombre sobre el metal de su logo y, encajados debajo, los datos que se escriben. Tino sigue arriba, y se quita al escribir.
- **D2. "Agregar otro lugar" vuelve a mostrar los demás,** con lo ya escrito en una lista que se toca para corregir. Si falta el nombre o el valor, lo pide ahí mismo. "Quitar" también devuelve a los bancos y no toca los otros lugares.
- **D3. "Lo hago después" sale solo cuando no hay nada escrito.** Con un lugar listo, lo que sigue es "Ver mi dinero"; la flecha conserva lo escrito.
- **D4. Volver va en plata y con relieve,** porque deja todo como está ([ADR 350](350-piezas-de-color-y-botones-que-se-aprietan.md)).

## Alternativas rechazadas

- **Quitar los bancos solo en "Otro":** la misma pantalla se comportaría de dos maneras, y con un banco el teclado seguía tapando los cuadros.
- **Guardar y volver siempre a la lista:** un paso de más para quien tiene un solo lugar.

## Consecuencias

- Con el teclado abierto, "Agregar otro lugar" espera a que baje.
- En pantallas de 568 de alto, con el teclado abierto, la flecha de volver queda arriba y se llega a ella deslizando.
