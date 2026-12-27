# Los dibujos de Tino, uno para cada espacio

> **Para qué sirve este archivo:** qué dibujos de Tino sirven como están, cuáles faltan y qué forma tiene el espacio de cada uno. Decidido el 2026-12-27: pueden ser varios y algunos graciosos; no se publican los cortes de solo cabeza. El ejemplo que quedó bien es Tino con la libreta en "¿Dónde tienes tu dinero?".

## 1. La regla

**Tino sale grande, detrás de un cuadro.** El cuadro le tapa las patas, así que no se ve cortado y se le aprecian la cara y lo que tiene en las manos. No va un Tino pequeño al lado de un texto: o tiene su espacio, o no va.

**Lo que hace y lo que lleva en las manos cuentan de qué trata el lugar.** En Movimientos busca con una lupa en una factura; en "¿Dónde tienes tu dinero?" anota en su libreta. Gracioso donde se pueda, para que la gente le coja aprecio; serio donde el tema lo es: deudas, lo vencido, emergencias y salud. El chiste es de Tino, nunca de la persona.

## 2. Los que ya sirven, sin dibujar nada

En la app desde el [ADR 328](../DECISIONS/328-tino-detras-del-cuadro.md): Movimientos, Fondo, Reservas, Inversión, Metas y Análisis (los dos últimos, mientras llega el suyo).

| Pantalla vacía o momento | Dibujo |
|---|---|
| Primera vez, volver después de días | `saluda` |
| ¿Dónde tienes tu dinero?, Día a día | `anota` |
| Movimientos y Buscar | `con-lupa` |
| Fondo | `reserva` |
| Reservas, Inversión, Mis cuentas, Me deben, Calendario | `frasco`, `sembrar`, `cuenta`, `compartir`, `con-calendario`: enteros, porque lo importante está en el piso |
| Fijos y Deudas | `factura`, `separa` (hoy no salen en el teléfono) |
| Meta cumplida | `meta-cumplida` |

## 3. Los que faltan, en orden

| # | Qué hace Tino | Dónde sale | Lienzo | Mientras llega |
|---|---|---|---|---|
| 1 | Asomado, con los brazos sobre el borde. Mira de frente y sonríe | "¿Para qué sirve?", ayudas y Novedades | acostado, 1600 x 900 | `explica` |
| 2 | Asomado, celebra con los brazos arriba y granos de café en el aire | los logros y "Esto lo hiciste muy bien" | acostado, 1600 x 900 | `celebra` |
| 3 | Mira lejos con un catalejo | Metas vacía | 4 a 3, 1600 x 1200 | `anima` |
| 4 | Muestra una gráfica de barras hecha con granos de café | Análisis: vacío y el resumen del mes | cuadrado, 1200 x 1200 | `pensando` |
| 5 | Asomado, piensa entre dos montones de café, uno grande y uno pequeño | cuál deuda pagar primero y repartir el ingreso | acostado, 1600 x 900 | `pensando` |
| 6 | Le toma una foto a un recibo con el celular | el lector de documentos | cuadrado, 1200 x 1200 | `factura` |

**Los graciosos**

| # | Qué hace Tino | Dónde sale | Lienzo | Mientras llega |
|---|---|---|---|---|
| 7 | Con la cabeza metida en su bolso, buscando: se le ven la espalda y las orejas, y vuelan granos | Buscar sin resultados | cuadrado, 1200 x 1200 | `con-lupa` |
| 8 | Enredado en un recibo larguísimo, con cara de "¿y esto?" | cuando Finko no pudo leer la foto | cuadrado, 1200 x 1200 | `pensando` |
| 9 | Recién levantado, despeinado, con una taza de café y saludando | volver después de varios días | 4 a 3, 1600 x 1200 | `saluda` |
| 10 | Se estira la oreja con la mano para oír mejor | hablar para registrar | cuadrado, 1200 x 1200 | nada |
| 11 | Sentado sobre el bolso repleto, tratando de cerrarlo | Límites vacía | 4 a 3, 1600 x 1200 | nada |
| 12 | Lanza un avioncito hecho con el recibo de la deuda | al terminar de pagar una deuda | acostado, 1600 x 900 | `celebra` |

**Las categorías.** Cuadrados, de la cintura para arriba. Saldrían al abrir la categoría o su reserva; ese espacio todavía no existe y se hace con el primer dibujo.

| # | Categoría | Qué hace Tino | Tono |
|---|---|---|---|
| 13 | Cuidado personal | Posa con flequillo recién peinado, con peine y secador | gracioso |
| 14 | Mercado | Carga una bolsa repleta, con un tomate en la cabeza | gracioso |
| 15 | Restaurantes | Con servilleta al cuello, frente a una arepa enorme | gracioso |
| 16 | Café | Abraza una taza más grande que su cara, con los ojos abiertísimos | gracioso |
| 17 | Antojos | Cachetes inflados y cara de "yo no fui" | gracioso |
| 18 | Bus, taxi y apps | Agarrado de la baranda en pleno frenazo | gracioso |
| 19 | Moto | Con un casco que le queda enorme | gracioso |
| 20 | Carro | Al timón, con gafas de sol | gracioso |
| 21 | Salud | Con una curita y un termómetro, tranquilo | serio |
| 22 | Educación | Con birrete torcido y una torre de libros | gracioso |
| 23 | Entretenimiento | Con gafas 3D y crispetas que saltan | gracioso |
| 24 | Ropa | Con un saco tres tallas más grande | gracioso |
| 25 | Hogar | Con plumero, a punto de estornudar | gracioso |
| 26 | Mascotas | Pasea un caracol con correa | gracioso |
| 27 | Familia | Abraza una foto de tres guatines | cálido |
| 28 | Tecnología | Enredado en cables | gracioso |
| 29 | Regalos y cumpleaños | Con el moño en la cabeza y cinta en los dedos | gracioso |

## 4. Cómo dibujarlos

El prompt completo de cada uno: [`prompts-de-tino.md`](prompts-de-tino.md).

1. Como los anteriores: SVG, colores planos, sin fondo. El pelo y la luz los pone `scripts/tino.mjs`.
2. La cara ocupa cerca de la mitad del alto.
3. **Asomados (1, 2, 5 y 12):** el cuerpo termina en una línea recta, que es el borde del cuadro. En el 1 y el 5, solo las manos bajan de esa línea.
4. **Los demás:** de la cintura para arriba, menos el 11, que va completo, con un poco más de cuerpo abajo, que el cuadro tapa.
5. Lo que tiene en las manos va a la altura del pecho, nunca en el piso.
