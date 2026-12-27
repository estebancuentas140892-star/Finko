# ADR 347 - La factura se ve como la que imprimen en la caja

**Estado:** Aceptada (2026-12-27, SW v1136). El usuario aprobó la factura en una muestra; "Puedes decir" y el lugar de "¿Qué es?" esperan su visto en el celular.
**Fecha:** 2026-12-27
**Relación:** **cambia** el [326](326-la-factura-se-va-llenando.md) D3 (lo que falta iba abajo, sobre Guardar) y D5, y el [338](338-la-persona-enciende-el-microfono.md) D9 (qué es se cambiaba en la factura). **Conserva** el resto de los dos.

---

## Contexto

Lo que se podía agregar quedaba debajo de la factura, y la persona no veía cómo se iba llenando. El usuario pidió tener todo adentro, con aspecto de factura física, de las que imprimen a calor, y que en el tema claro las divisiones se noten tanto como en el oscuro. Al verla, dijo que preguntar "¿Qué es?" aporta poco si Finko ya lo detecta.

## Decisión

- **D1. Papel térmico, blanco en los dos temas:** picos arriba y abajo, letra de impresora (DM Mono, que ya estaba en `assets/fonts`), TOTAL en grande, líneas punteadas y código de barras. Es la excepción a "una sola letra". Los logos y las categorías conservan su metal. En claro, el fondo baja un tono para que el papel resalte.
- **D2. Todo adentro.** Cada dato tiene su renglón, también el que falta: "Foto, Agregar". Lo que se puede agregar va en línea punteada; lo necesario, lleno.
- **D3. Cómo queda la cuenta va al pie de la factura,** no sobre el botón.
- **D4. La factura dice qué es, pero no lo pregunta.** Si Finko entendió otra cosa, se cambia en "Corregir": "Finko lo tomó como gasto. Es otra cosa". Abre seis cuadros iguales de metal, y el sexto lleva a lo demás.
- **D5. "Puedes decir" enseña que Finko lo ubica solo:** cada frase lleva debajo dónde queda, con el ícono y el color de su cuadro.
- **D6. El corte de Tino lo hace la franja verde del cuadro,** con su filo dorado y su sombra. Tino nunca baja de 150 px, para que no quede solo la cabeza.
- **D7. Si el teléfono es bajito, o hay algo que avisar, se va el código de barras:** es adorno.

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Tiquete liso, o con la parte de arriba en metal de color | el usuario quería la factura física |
| Papel oscuro en el tema oscuro | el papel de verdad es blanco, y así se lee igual en los dos |
| Quitar del todo "¿Qué es?" | si Finko se equivoca con una frase bien oída, no habría cómo arreglarlo |
| Una letra nueva de tiquete | más peso para lo mismo |

## Qué queda por fuera

- Los recibos ya guardados y las facturas de Fijos y Deudas no cambian.
- Al escribir a mano siguen los cinco botones: ahí Finko todavía no sabe qué es. Con el teclado puesto, parte de la factura pide deslizar.
- En 320 por 568 la foto pide deslizar.
- Falta un iPhone y un Android reales.
