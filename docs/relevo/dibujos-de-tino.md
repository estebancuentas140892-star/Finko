# Los dibujos de Tino, uno para cada espacio

> **Para qué sirve este archivo:** qué dibujos de Tino sirven como están, cuáles faltan y qué forma tiene el espacio de cada uno. Decidido el 2026-12-27: pueden ser varios y algunos graciosos; no se publican los cortes de solo cabeza. El ejemplo que quedó bien es Tino con la libreta en "¿Dónde tienes tu dinero?".

## 1. La regla

**Tino sale grande, detrás de un cuadro.** El cuadro le tapa las patas, así que no se ve cortado y se le aprecian la cara y lo que tiene en las manos. No va un Tino pequeño al lado de un texto: o tiene su espacio, o no va.

**Lo que hace y lo que lleva en las manos cuentan de qué trata el lugar.** En Movimientos busca con una lupa en una factura; en "¿Dónde tienes tu dinero?" anota en su libreta. Gracioso donde se pueda, para que la gente le coja aprecio; serio donde el tema lo es: deudas, lo vencido, emergencias y salud. El chiste es de Tino, nunca de la persona.

**Cada ventana tiene su Tino, hecho para ese espacio** (regla de Astrid, 2026-12-28). Al trabajar una ventana, y una a la vez:

1. Claude mira el espacio que queda y revisa esta lista, para no pedir dos veces el mismo dibujo.
2. **Hace un boceto, y nunca dibuja a Tino** (regla de Astrid, 2026-12-28). El boceto es solo la silueta punteada sobre su espacio, con notas numeradas, [como este](tino/guia-gaste.webp). Sale con `node docs/relevo/tino/guia.cjs <pose> <salida.png>`. Se revisa que nada tape un texto ni quede apretado bajo el hocico, y que Tino conserve el tamaño y el lugar de Gasté.
3. Escribe **un prompt para ese boceto,** listo para copiar, en [`prompts-de-tino.md`](prompts-de-tino.md). Astrid le pasa a la herramienta el SVG de Tino, el boceto y el prompt. Por eso el prompt dice para qué es cada uno: el SVG, para el personaje; el boceto, solo para la pose, el tamaño y el lugar, sin copiar sus líneas, números, colores ni textos.
4. En la muestra, el espacio va con una silueta punteada. En la app no: espera el dibujo.
5. Llega el SVG, Claude lo pone y lo prueba en todos los tamaños.

**La pose decide el lugar.** Brazos: se apoyan sobre el borde. Cortado en la cintura: detrás del borde, a ras. Entero: de pie en la línea. Con un objeto a un lado: en la esquina. Nunca se ve cortado en el aire ni tapa un texto.

**Nunca está por estar** (regla de Astrid, 2026-12-28). En cada ventana tiene una razón que se dice en una línea: muestra, pregunta, escucha o señala algo de ahí. Si no la hay, no va. Un dibujo prestado que no cuenta de qué trata el lugar, tampoco ([339](../DECISIONS/339-un-tino-para-cada-categoria.md) D2).

| Ventana de Registrar | Para qué está |
|---|---|
| ¿Qué quieres anotar? | Te hace la pregunta, y sus manos llevan la vista a las casillas |
| Gasté, ¿cómo lo anotas? | Muestra el recibo de lo que compró y señala dónde anotarlo |
| Me llegó, Presté, Retiré y Transferí | Toma nota de lo que le vas a contar, hasta que llegue el dibujo de cada una |
| Hablar | Se estira la oreja: te está escuchando |
| Las preguntas, los errores y la factura | No va: ahí se escribe o se lee, y en la factura habla el sello |

**Primero la información.** Ninguna casilla se baja, se encoge ni deja un vacío para acomodar a Tino (regla de Astrid, 2026-12-28): él se adapta al espacio que queda. Una mano puede caer entre dos casillas, sin tocar su ícono ni su texto.

**Grande o no sale.** Tino nunca se encoge para caber (regla de Astrid, 2026-12-28). La medida es "¿Qué quieres anotar?" en 393 x 787: mide el 80 % del ancho, no tapa texto y deja las casillas en su lugar.

- Si el alto que le queda es menos del 55 % del ancho de la pantalla, no sale. Las casillas crecen y la parte verde se acorta: nada queda vacío.
- En la muestra, con 393 px de ancho, sale desde este alto: "¿Cómo lo anotas?", 500; "¿Qué quieres anotar?", 590; Hablar, 790.

**Lo que lleva o en lo que se apoya termina en algo real:** la ventana o el borde del celular (regla de Astrid, 2026-12-28). La cabrilla se une a la derecha de la pantalla, como si el celular fuera el carro.

## 2. Los que ya sirven, sin dibujar nada

En la app desde el [ADR 328](../DECISIONS/328-tino-detras-del-cuadro.md): Movimientos, Fondo, Reservas, Inversión, Metas y Análisis.

| Pantalla vacía o momento | Dibujo |
|---|---|
| Primera vez | `saluda` |
| ¿Dónde tienes tu dinero?, Día a día | `anota` |
| Movimientos | `con-lupa` |
| Fondo | `reserva` |
| Reservas, Inversión, Mis cuentas, Me deben, Calendario | `frasco`, `sembrar`, `cuenta`, `compartir`, `con-calendario`: enteros, porque lo importante está en el piso |
| Fijos y Deudas | `factura`, `separa` (hoy no salen en el teléfono) |
| Meta cumplida | `meta-cumplida` |
| "¿Para qué sirve?", ayudas y Novedades (llegó el 2026-12-27) | `asomado` |
| Los logros, "Esto lo hiciste muy bien" y "Ya estás al día" (llegó el 2026-12-27) | `festeja` |
| Metas (llegó el 2026-12-27) | `catalejo` |
| Análisis: vacío y el resumen del mes (llegó el 2026-12-27) | `grafica` |
| Buscar sin resultados (llegó el 2026-12-27) | `carriel` |
| El lector, y cuando no se pudo leer (llegaron el 2026-12-27) | `foto` y `enredado` |
| Hablar para registrar (llegó el 2026-12-27) | `oreja` |
| Límites vacía (llegó el 2026-12-27) | `cierra` |
| Al terminar de pagar una deuda (llegó el 2026-12-27) | `avion` |
| Mercado, Restaurantes, Café, Antojos, Cuidado personal y Bus (llegaron el 2026-12-27) | `mercado`, `restaurante`, `cafe`, `antojo`, `melena`, `bus` |
| Volver después de días (llegó el 2026-12-27; falta su ventana) | `despertando` |
| Qué deuda pagar primero (llegó el 2026-12-27); falta ponerlo al repartir el ingreso | `piensa` |

## 3. Los que faltan, en orden

**Las categorías.** Cuadrados, de la cintura para arriba. Salen al tocar la categoría en Día a día.

| # | Categoría | Qué hace Tino | Tono |
|---|---|---|---|
| 19 | Moto | Con un casco que le queda enorme | gracioso |
| 20 | Carro. [Dibujado](tino/tino-carro.svg); falta completar la cabrilla. Va pegado a la derecha y el borde del celular tapa parte del aro, como si fuera el carro (lo escogió Astrid, sin tablero) | Al timón, con gafas de sol | gracioso |
| 21 | Salud | Con una curita y un termómetro, tranquilo | serio |
| 22 | Educación | Con birrete torcido y una torre de libros | gracioso |
| 23 | Entretenimiento | Con gafas 3D y crispetas que saltan | gracioso |
| 24 | Ropa | Con un saco tres tallas más grande | gracioso |
| 25 | Hogar | Con plumero, a punto de estornudar | gracioso |
| 26 | Mascotas | Pasea un caracol con correa | gracioso |
| 27 | Familia | Abraza una foto de tres guatines | cálido |
| 28 | Tecnología | Enredado en cables | gracioso |
| 29 | Regalos y cumpleaños | Con el moño en la cabeza y cinta en los dedos | gracioso |

**Las ventanas de Registrar.** Aparte de las categorías.

| Ventana | Qué hace Tino | Estado |
|---|---|---|
| Gasté, "¿Cómo lo anotas?" | Detrás del borde, mira hacia los botones. Con una mano muestra el recibo de lo que compró; el otro brazo cuelga por delante, justo en el centro, y la mano cae entre Hablar y Leer documento | dibujado por Astrid el 2026-12-28 y puesto en la [muestra](factura-al-final/README.md): [SVG](tino/tino-gaste.svg) |
| Me llegó | Abre el carriel, al frente y apoyado en el borde, y le caen tres monedas adentro. La cabeza, un poco levantada, para que haya aire (escogido por Astrid, 2026-12-28; la palma se descartó) | [boceto](tino/boceto-llego.webp) y [prompt 31](prompts-de-tino.md) entregados el 2026-12-28. Mientras tanto, `anota` |
| Presté | Estira la mano y le ofrece tres monedas a quien le presta, a la derecha | [boceto](tino/boceto-preste.webp) y [prompt 32](prompts-de-tino.md) entregados el 2026-12-28 |
| Retiré | Idea: saca un billete del borde mismo, como de la ranura del cajero. Así no hay que dibujar un cajero, que le quitaría espacio | sin aprobar |
| Transferí | Idea: pasa una moneda de una mano a la otra, sobre el borde | sin aprobar |

## 4. Cómo dibujarlos

El prompt completo de cada uno: [`prompts-de-tino.md`](prompts-de-tino.md).

1. Como los anteriores: SVG, colores planos, sin fondo. El pelo y la luz los pone `scripts/tino.mjs`. Las líneas, café muy oscuro #42180F, nunca negras.
2. La cara ocupa cerca de la mitad del alto.
3. De la cintura para arriba. El cuerpo termina en una línea recta: el borde de la hoja.
4. Que nada quede cortado arriba ni a los lados. Si algo sigue (una baranda), recto y del mismo ancho: la app lo alarga.
5. Lo que tiene en las manos va a la altura del pecho, nunca en el piso.
