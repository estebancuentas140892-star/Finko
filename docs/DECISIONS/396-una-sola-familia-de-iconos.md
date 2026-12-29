# ADR 396: Una sola familia de íconos en toda la app

- **Fecha:** 2026-12-29
- **Estado:** Aceptada por Carlos Mario. Falta aprobar los dibujos y programarla. Al llegar a la app reemplaza la forma de los íconos de los ADR [319](319-los-iconos-propios-y-moto-aparte-de-carro.md), [322](322-el-metal-de-los-bancos-en-los-iconos-propios.md) y [353](353-las-categorias-con-grosor.md). Los colores de cada categoría no cambian.
- **Alcance:** los íconos propios (`p-*`): las categorías de Día a día y de Fijos, y las partes de Más.

## Contexto

En Registrar, Carlos Mario escogió ocho categorías con otra forma ([381](381-llenar-facil-y-la-factura-al-final.md) D29, en el PR 281): figura suelta, sin cuadro ni líneas negras. Con dos familias, la misma categoría se vería distinta al anotarla y al verla en Gastos.

## Decisión

- **D1. Los nuevos reemplazan a los de hoy en toda la app.** Lo escogió frente a dejarlos solo al anotar y frente a conservar los de hoy.
- **D2. La receta es la de Registrar:** una sola figura llena, de un solo metal con brillo en diagonal; los detalles, recortados; canto del mismo color, más oscuro. De noche, el mismo metal más claro. Fuera de lo común, con aire de Colombia si se entiende de una, y claro a 24 px.
- **D3. Se escogen por grupos pequeños,** viéndolos al lado de los ya escogidos. La app cambia cuando estén todos: nunca dos familias a la vez.

## Consecuencias

- Los dibujos que el usuario hizo en Illustrator salen de la app al cambiar. Sus originales no se tocan.
- La cuenta de Linay ya no necesita Antojos, Familia, Otros ni el de Más con la forma anterior.
- El PR 150 (Fijos) usa íconos `p-*`: conserva los nombres y recibe los dibujos nuevos.

## Alternativas rechazadas

- **Los nuevos solo al anotar:** quedan dos familias.
- **Conservar los de hoy:** Registrar tendría que volver al cuadro con líneas negras.
