# ADR 259 - Las categorías que Finko reconoce solo, y la natillera es ahorro

**Estado:** Aceptada y aplicada (2026-12-21, SW v1020, schema v61).
**Fecha:** 2026-12-21
**Autores:** pedido de la persona dueña del proyecto ("como Finko elige las categorías por sí solo, miremos cuáles podemos agregar, por ejemplo en fijos transporte escolar"; "en deudas aparece la natillera y la natillera es un ahorro que sale de mí pero queda ahorrado"); Claude Opus 5.5 (revisión e implementación).
**Relación:** **Extiende** el catálogo de Gastos ([ADR 185](185-gastos-movil-cada-lugar-con-una-funcion.md) D3, [ADR 147](147-gusto-o-necesidad-hormiga-sin-adivinar.md) D3), el de gastos fijos ([ADR 167](167-gastos-fijos-categorias-de-colombia.md), [ADR 177](177-el-gasto-fijo-en-cuatro-pasos-con-nombre.md) D2), el de deudas ([ADR 015](015-categorias-de-deuda-dos-dimensiones.md)) y lo que Finko entiende de lo dicho ([ADR 243](243-cuentale-a-finko-en-cada-apartado.md), [ADR 248](248-de-lo-dicho-a-la-factura-en-un-paso.md) D3). **Cambia** la lista de fijos no esenciales del [ADR 014](014-taxonomia-categorias-transversal.md) (suma Donaciones) y saca la natillera de los ejemplos de deuda del ADR 015 y el [ADR 191](191-las-deudas-del-lienzo.md).

---

## Contexto

Finko elige la categoría por lo que se dice o se lee, y de la categoría y la subcategoría saca si un gasto es necesidad o deseo; lo hormiga sale de lo pequeño que se repite. Varios gastos comunes no tenían casa y caían en Otros, donde Finko no sabe qué carácter darles: la recarga del celular, el cigarrillo, los pañales, el SOAT, la pipeta de gas. En fijos faltaban la ruta del colegio, el parqueadero del mes, lo que se le manda a la familia y el diezmo. Y Deudas ponía la natillera de ejemplo, cuando la natillera es un ahorro.

## Decisión

### D1. Tecnología en Día a día

Categoría nueva, en el área Personal, carácter "depende": Recargas y paquetes (necesidad), Arreglos (necesidad), Accesorios y cargadores, Celular o computador, y Apps y compras en línea (deseo).

### D2. Subcategorías que faltaban

Antojos > Cigarrillo o vapeador (deseo, el hormiga más típico). Carro o moto > SOAT y tecnomecánica. Salud > Terapias. Educación > Uniformes, Salidas y actividades. Hogar > Gas de pipeta, Lavandería (depende). Familia > Cosas del bebé. Todas toman el carácter de su categoría salvo donde se dice.

### D3. Cuatro gastos fijos

Transporte escolar (en "Estudio, banco e impuestos"), Parqueadero, Ayuda a la familia y Donaciones (en la familia "Casa y familia", antes "Casa"). Las cuatro piden "A quién le pagas". Donaciones entra a los fijos no esenciales: se da por decisión propia y cuenta en Estilo de vida; las otras tres son esenciales.

### D4. Deudas: Negocio y Jefe o empresa

Con una entidad, **Negocio** (el microcrédito para trabajar, Bancamía o Mundo Mujer). Con una persona, **Jefe o empresa** (el adelanto de sueldo). El ADR 015 curó la lista por propósito y no por mecanismo: las dos son propósito o relación, no productos.

### D5. La natillera es ahorro

Sale de la lista de Deudas y de sus ejemplos ("Familia, amigos, tu jefe, fiado"). Entra a Metas como categoría **Natillera** (del barrio, del trabajo o de la familia), con su plan de aportes y la fecha de entrega. La deuda que ya tiene Natillera la conserva y la sigue viendo al editarla (regla de CAT.1c). Lo dicho "le debo a la natillera" queda como deuda con relación Otro.

### D6. Lo que se dice

`documentos/dictado.js` y `documentos/apartado.js` reconocen las palabras de cada categoría y subcategoría nueva ("recarga", "pañales", "cigarrillo", "la ruta del colegio", "diezmo", "plan exequial" en Seguros, "niñera" en Servicio doméstico, "adelanto de sueldo", "microcrédito"). El mensaje del banco reconoce Ktronix y Mac Center como Tecnología.

### D7. Migración v61

Una categoría propia que se llama como una nueva de su sección (sin distinguir mayúsculas ni tildes) se retira y sus gastos, límites y fijos toman la de Finko, como hizo la v55. `CATEGORIAS_NUEVAS_V61` dice cuáles.

## Alternativas rechazadas

- **Volver a poner "Transporte" en fijos.** El ADR 167 lo retiró porque varía cada semana; la ruta escolar no varía, así que va con su propio nombre.
- **Dejar la natillera en Deudas y explicar.** La persona la vive como ahorro: verla de ejemplo junto al fiado confunde.
- **Natillera como gasto fijo.** Un fijo cuenta en Necesidades y como gasto; el dinero de la natillera vuelve en diciembre.
- **Una categoría "Donaciones" en Día a día.** Lo suelto (la limosna) es raro y cabe en Otros; lo que se repite es el diezmo, que es fijo.

## Consecuencias

- Menos gastos en Otros y más con carácter conocido: el resumen de necesidad o deseo y lo hormiga mejoran sin preguntar.
- La familia "Casa" de fijos pasa a "Casa y familia" con siete categorías.
- Pendiente fuera de alcance: decir "aporté a la natillera" todavía no abre la meta; la hoja de la voz no tiene apartado de ahorro.
