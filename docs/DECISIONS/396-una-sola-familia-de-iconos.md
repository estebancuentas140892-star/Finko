# ADR 396: Una sola familia de íconos en toda la app

- **Fecha:** 2026-12-29
- **Estado:** Aceptada por Carlos Mario, con los 62 dibujos aprobados (2026-12-29). En la app desde el 2026-12-30 (SW v1188, PR 298), con su visto. Reemplaza la forma de los íconos de los ADR [319](319-los-iconos-propios-y-moto-aparte-de-carro.md), [322](322-el-metal-de-los-bancos-en-los-iconos-propios.md) y [353](353-las-categorias-con-grosor.md). Los colores de cada categoría no cambian.
- **Alcance:** los íconos propios (`p-*`): las categorías de Día a día y de Fijos, y las partes de Más.

## Contexto

En Registrar, Carlos Mario escogió ocho categorías con otra forma ([381](381-llenar-facil-y-la-factura-al-final.md) D29, en el PR 281): figura suelta, sin cuadro ni líneas negras. Con dos familias, la misma categoría se vería distinta al anotarla y al verla en Gastos.

## Decisión

- **D1. Los nuevos reemplazan a los de hoy en toda la app.** Lo escogió frente a dejarlos solo al anotar y frente a conservar los de hoy.
- **D2. La receta es la de Registrar:** una sola figura llena, de un solo metal con brillo en diagonal; los detalles, recortados; canto del mismo color, más oscuro. De noche, el mismo metal más claro. Fuera de lo común, con aire de Colombia si se entiende de una, y claro a 24 px.
- **D3. Se escogen por grupos pequeños,** viéndolos al lado de los ya escogidos. La app cambia cuando estén todos: nunca dos familias a la vez.
- **D4. El color se adapta a cada tema para verse lo mejor posible** (Carlos Mario, 2026-12-30, al ver las nueve categorías en claro y oscuro). El dibujo y la familia de color no cambian: Moto sigue azul y Café sigue café.
  - **De día,** el metal del color. **De noche,** el mismo matiz con más luz y sin apagarlo: en HSL, luz = 40 % + 0,62 por la de día, con tope de 86 %; viveza de la de día por 0,95, entre 49 % y 68 %. Nunca se aclara mezclando blanco, que lo apaga.
  - **Los que faltan** suben otro poco si alguna parte no llega a 3 a 1 sobre la casilla de noche.
  - **Dos vecinos no pueden quedar iguales.** Con la fórmula, Hogar, Familia y Mascotas daban el mismo rosado: cada una lleva su propia viveza (vino claro, rosado vivo y lila apagado). También los cuatro morados: Educación tira a azul, Tecnología se apaga, y Entretenimiento y Ropa llevan su viveza.
  - **Un logo casi negro** pasa a otro color de su marca o a un tono claro, a mano: Bancolombia, amarillo.
  - En la app son colores fijos, no un cálculo en pantalla: ver D7.
- **D5. Todo ícono parte de lo que eso es en Colombia** (Carlos Mario, 2026-12-29, al escoger el morral, las crispetas y la ruana). Antes de dibujarlo se busca con qué se relaciona acá: la ruana para la ropa, la greca para el café.
  - **Primero se entiende.** Si lo de acá no se reconoce de una, o se pierde a 24 px, gana la figura conocida.
  - **No se fuerza ni se vuelve disfraz:** un objeto real de la casa o la calle, no una bandera ni un mapa.
  - Entre las ideas que se le muestran, varias salen de esa búsqueda, y se dice cuál.

- **D6. Un ícono no se hace solo para llamar la atención** (Carlos Mario, 2026-12-29). Tres condiciones; la 3 es la más importante y, si chocan, manda:
  1. **Primero, su relación con Colombia.**
  2. **Una figura totalmente distinta** a la de los demás, para diferenciarlo.
  3. **Se ve muy bien en pequeño:** se mira a 24 px, de día y de noche, antes de mostrarlo. El que no pasa no se muestra.

- **D7. Cómo queda en la app** (2026-12-30).
  - Cada archivo de `assets/svg/iconos/propios/` es **un solo trazo lleno, sin color**. El color vive en `COLORES`, de `scripts/metal-iconos.js`, que calcula sus tonos y escribe dos degradados por ícono en `index.html` y su canto en `styles/iconos.css`. El tema escoge cuál se ve.
  - **También en el buscador:** cada parte lleva el mismo dibujo que en Más; antes eran íconos de línea. "Guardar una copia" también estrena el suyo.
  - **En la barra,** Inicio, Gastos y Ahorro cambian de figura y conservan su metal plateado, y dorado el abierto.
  - "Carro o moto", que solo queda en lo ya anotado, usa el de Carro.
  - **Quedan para su turno,** con los de antes: los sellos de Inicio y las ventanas de Registrar. Los nueve de Registrar llegan con el PR 281.
  - En un celular limitado van sin sombra.
- **D8. El botón se adapta al ícono, no al revés** (2026-12-30). En Más y en Buscar varios dibujos casi se perdían en su botón, del mismo color. El dibujo ya estaba aprobado: el botón se aclaró de día (Mis cuentas, Movimientos, Análisis, Reservas, Metas, Inversión y Ajustes) y se oscureció de noche (Día a día, Fijos, Deudas, Límites, Fondo, Movimientos, Me deben, Calendario y Análisis), sin cambiar de color. Mínimo, 3 a 1. Son los `--fk-parte-*`: cambian igual donde se usen.

## Consecuencias

- Los dibujos que el usuario hizo en Illustrator salen de la app al cambiar. Sus originales no se tocan.
- La cuenta de Linay ya no necesita Antojos, Familia, Otros ni el de Más con la forma anterior.
- El PR 150 (Fijos) usa íconos `p-*`: conserva los nombres y recibe los dibujos nuevos.

## Alternativas rechazadas

- **Los nuevos solo al anotar:** quedan dos familias.
- **Conservar los de hoy:** Registrar tendría que volver al cuadro con líneas negras.
