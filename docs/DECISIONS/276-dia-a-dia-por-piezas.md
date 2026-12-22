# ADR 276 - Día a día por piezas, y el gasto como un recibo que se toca

**Estado:** Aceptada y aplicada (2026-12-22, SW v1045).
**Fecha:** 2026-12-22
**Autores:** el lienzo de Claude Design (sección Día a día), dentro del pedido de llevar ese lienzo a la app. Claude Opus 5.6 (implementación).
**Relación:** solo en el teléfono, **sustituye** la tarjeta grande, la tarjeta compacta y las filas de Día a día ([182](182-gastos-cada-cosa-con-su-forma-y-su-color.md), [183](183-gastos-que-cuadran.md)), su vacío con tejas (182 D3), su resumen de seis meses ([192](192-los-resumenes-del-lienzo.md)) y la ficha del gasto en papel. **Cambia** el rojo del límite pasado por ámbar. **Conserva** qué es del día a día (sin fijos ni deudas), las sugerencias, los límites, el ojo por pestaña y el computador como estaba. Usa los colores del [272](272-un-color-para-cada-parte.md) y las fichas del [275](275-una-sola-pantalla-para-anotar.md).

---

## Contexto

La pantalla abría con una tarjeta de color, una comparación con el mes anterior y una lista larga de filas iguales. No respondía de un vistazo en qué se iba el dinero, y corregir un gasto pedía abrir el formulario completo.

## Decisión

### D1. El tamaño dice cuánto

"En qué se va" son piezas: la que más se llevó es la más grande. Van hasta seis (cinco categorías y "Otras N"); una categoría con poco peso no gana pieza propia. El acomodo sale de las proporciones (`acomodo()`), y cada pieza tiene un alto mínimo para que el dedo y el texto quepan. Tocarla abre sus gastos del mes.

### D2. Cada nivel ve lo suyo

Principiante: las piezas y una frase en la más grande. Intermedio: cuánto queda del límite. Avanzado: porcentajes, promedio diario y un estimado del mes, que se dice como estimado.

### D3. Semana abierta, las demás plegadas

Esta semana se ve día por día, con la hoja del calendario; las anteriores son una línea que se abre. Un día largo muestra seis gastos y "Ver N más". Un gasto con fecha posterior a hoy también se ve.

### D4. El gasto es un recibo que se corrige tocando

"Tu gasto" muestra valor, nombre y fichas: cuenta, cuotas, día, categoría y factura. Cada una se cambia sola y se guarda al instante, por la misma función que el formulario (`corregirGasto()`), que revisa el saldo, el cupo y el 4x1000. "Ver todos los datos" abre el formulario completo, menos en Principiante.

### D5. Borrar no pregunta: se deshace

El aviso dice cuánto vuelve a la cuenta y ofrece "Deshacer". Un gasto pagado con varias cuentas sigue preguntando, porque borra varios movimientos.

### D6. Sin gastos se ve qué va a haber

Los contornos de las piezas, una frase y un botón. Un mes pasado vacío ofrece volver.

### D7. El rojo queda para lo vencido

Un límite pasado va en ámbar con el ícono de aviso y las palabras "Pasó su límite", en Día a día, Límites e Inicio. En las pestañas de Gastos el número pasa a un ícono de aviso, rojo o ámbar; el lector de pantalla oye cuántos. La pestaña activa de la barra de abajo va en verde en todas las secciones: en Gastos era roja y parecía una alerta.

### D8. Con el ojo cerrado el tamaño también se calla

Las piezas quedan iguales, sin porcentajes ni barras: la proporción también es un dato.

## Alternativas rechazadas

| Alternativa | Por qué no |
|---|---|
| Un color por categoría | Repite los colores de las partes de Finko y obliga a aprender una leyenda |
| Conservar la comparación con el mes anterior arriba | A mitad de mes compara un mes incompleto con uno entero; el mes anterior sigue a un toque |
| Listar los productos de la factura en el recibo | Finko guarda la foto, no los renglones: no se muestra lo que no está |
| Confirmar antes de borrar | Interrumpe siempre para evitar un error que se deshace con un toque |

## Cómo se verifica

`tests/unit/dia-a-dia.test.js` y `recibo-gasto.test.js`; `tests/e2e/dia-a-dia.test.js` toca las piezas, corrige, borra, deshace, pone una factura, cambia de mes y mide 320, 360 y 430 px.
