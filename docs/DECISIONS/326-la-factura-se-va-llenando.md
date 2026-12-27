# ADR 326 - La factura se va llenando

**Estado:** Aceptada y en la app (2026-12-27, SW v1109). El usuario la aprobó sobre una muestra hecha con la app.
**Fecha:** 2026-12-27
**Relación:** **cambia** el [324](324-registrar-y-la-primera-vez-como-inicio.md) D3 y D5 (los campos y la categoría junto al nombre), el papel del [275](275-una-sola-pantalla-para-anotar.md) y el [258](258-lo-que-sirve-de-la-factura.md) en qué se ve de lo leído. **Conserva** el [298](298-el-mas-solo-registra.md).

---

## Contexto

Al anotar por voz o por foto salía un papel con el nombre y el valor, y debajo, sueltos, los demás datos en fichas. A mano había campos, sin papel. El usuario: "la idea de la factura es simular una factura física o electrónica, entonces a medida que vas dando datos estos se van agregando a la factura y no se quedan en la parte inferior".

## Decisión

- **D1. La factura es el formulario.** Una sola pieza (`ui/factura-viva.js`) al escribir a mano, hablar, pegar un mensaje o leer una foto. Arriba, el nombre y el valor; debajo, un renglón por dato.
- **D2. Cada dato está una sola vez:** en su renglón o, si falta, en un botón. Al llenarlo, el botón se va y el renglón entra resaltado un momento. Lo que Finko ya sabe (hoy, la cuenta de siempre) entra desde el principio.
- **D3. Lo que falta va abajo, sobre Guardar,** al alcance del pulgar. En verde lo necesario; en línea punteada lo que se puede agregar.
- **D4. Se corrige tocando el renglón.** Los que se tocan llevan una flecha, y el nombre y el valor, un lápiz. Lo que solo se leyó del papel (número, NIT, impuestos) va aparte y sin flecha, desde Intermedio: a quien empieza no le ayuda a decidir, y está en la foto.
- **D5. El código de barras sale al completarse:** es la señal de que no falta nada.
- **D6. La categoría se ve en los tres niveles** también en lo que llega por voz o foto, como ya pasaba al escribir.

## Qué queda por fuera

- **Pagos fijos** la recibe con su rediseño. Deudas, Límites, Ahorro y Me deben, en su turno.
- Los recibos ya guardados no cambian.

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Los renglones vacíos dentro del papel, como un formulario impreso | se ve largo y como tarea por hacer |
| Los botones de lo que falta dentro del papel | quedan lejos del pulgar y dejan de parecer factura |
| Mostrar todo lo leído a todos | es relleno para quien empieza |

## Verificación

- `tests/unit/factura-viva.test.js`; `tests/e2e/apunte.test.js`, `anotar.test.js` y `con-cual-tarjeta.test.js`, en los tres niveles, de 320 a 430 px, claro, oscuro y accesibilidad.
- En 320 px con la letra al 130 %, la factura vacía no cabe entera: se desliza.
- Falta un iPhone y un Android reales.
