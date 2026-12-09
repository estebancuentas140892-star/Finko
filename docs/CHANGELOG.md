# Changelog - Finko Claude

> Revisado: 2026-12-09.

Formato basado en [Keep a Changelog](https://keepachangelog.com/es/1.0.0/).
Versiones en [Semantic Versioning](https://semver.org/lang/es/).

> Este archivo es la **memoria** del proyecto. Cuando una tarea/fase se cierra, se borra su tarjeta de [`BOARD.md`](BOARD.md) y se agrega aquí.
> Solo conserva el **mes corriente**; los meses anteriores viven en [`docs/changelog/`](changelog/).

---

## Mes corriente (2026-12)

### feat(captura): GUI.6a, el ingreso fijo con su papel · 2026-12-09

- En el teléfono, el ingreso fijo se arma en su papel: qué es, "Recibes $X cada mes" y "Llega", con una pregunta a la vez abajo (el tipo en tejas, el nombre con las letras de Finko, cuánto y cada cuánto en fichas).
- El día de pago y la cuenta donde llega quedan en "Agrega si quieres"; editar abre el papel completo. Los campos y el `FormData` son los mismos.
- [ADR 219](DECISIONS/219-captura-guiada.md) D8. Unitarias 6976/6976, E2E 896/896. SW v931.

### feat(captura): GUI.6b, editar una reserva con la tarjeta viva · 2026-12-09

- En el teléfono, "Editar la reserva" abre la tarjeta viva de la reserva nueva con todo puesto y empieza en la tarjeta completa: se toca un dato para cambiarlo y se guarda con "Actualizar reserva".
- La plantilla queda marcada si el nombre es una (aunque sea de las otras catorce); si no, "Escribir otro". Lo apartado y la recurrencia no se tocan, y el camino de aportes lo descuenta.
- En la tarjeta completa de las tarjetas vivas, "Toca un dato para cambiarlo" ya no sale dos veces.
- [ADR 219](DECISIONS/219-captura-guiada.md) D8. Unitarias 6971/6971, E2E 892/894 (2 saltadas). SW v930.

### feat(captura): GUI.7, "¿Qué significa?" con Tino junto a la pregunta · 2026-12-06

- En el papel, los términos financieros llevan una ⓘ al final de la pregunta: la tasa y las cuotas que faltan de una deuda, el 4x1000 y la cuota de manejo de una cuenta, la tasa y el plazo de una inversión.
- La ⓘ abre una mini-hoja con Tino y el texto de la ayuda que ya existía; "Entendido" la cierra y sigues donde ibas, con lo escrito.
- La tasa de la deuda ya tenía su ⓘ en el texto de ayuda: en el papel queda solo la de la pregunta.
- [ADR 219](DECISIONS/219-captura-guiada.md) D9. Unitarias 6969/6969, E2E 889/891 (2 saltadas); los 2 rojos (la ⓘ tapada por la ayuda que entra, en la tarjeta viva) se arreglaron y sus 13 archivos repitieron 169/169. SW v929.

### feat(captura): GUI.5a, el teclado de letras en Metas, Reservas e Inversiones · 2026-12-06

- "¿Qué quieres lograr?" de una meta nueva abre las letras de Finko en vez del teclado del teléfono.
- "¿Cómo se llama ese pago?" de una reserva sugiere las plantillas con su ícono: tocar "Matrícula escolar" la elige como su teja y el formulario sigue a "¿Cuánto necesitas reunir?".
- "¿Cómo la llamas?" de una inversión sugiere los bancos y las plataformas de la lista, las de Mis cuentas primero; por la última palabra, "CDT Banc" deja "CDT Bancolombia".
- Bajo 760 px de alto, mayúscula, borrar, "123", espacio y "Siguiente" se tocan en 44 aunque la fila mida 40; a 320 px con la letra al 130 %, "Siguiente" ya no se corta.
- [ADR 219](DECISIONS/219-captura-guiada.md) D5 y D7. Unitarias 6966/6966, E2E 888/890 (2 saltadas). SW v928.

### feat(captura): GUI.4, las sugerencias de Finko sobre el teclado de letras · 2026-12-06

- Encima de las letras, hasta tres chips con lo que ya está en el dispositivo (`modules/infra/sugerencias-nombres.js`): las personas de Deudas y Me deben ("Juan Diego ya está en Finko") en "¿A quién le debes?" y "¿A quién le prestaste?", y las entidades de la lista, las de Mis cuentas primero, en "¿Cuál entidad?" ("Davivienda en la lista").
- Se comparan sin tildes ni mayúsculas; lo que empieza así va primero; si nada empieza así, la última palabra. Tocar uno completa el texto y espera "Siguiente"; una entidad que tiene teja se elige con ella y el formulario sigue. Nunca corrigen solas.
- Cada dominio deja sus fuentes en el campo (`data-sugiere`); la fila de 32 px ya estaba reservada, así que el bloque sigue en 232.
- Las iniciales de una persona (el chip y la ficha de "Ya le has prestado a") ganan contraste en claro y en oscuro.
- [ADR 219](DECISIONS/219-captura-guiada.md) D6. Unitarias 6966/6966, E2E 886/888 (2 saltadas). SW v927.

### feat(captura): GUI.3, el teclado de letras de Finko en los nombres de Deudas y Me deben · 2026-12-06

- "¿A quién le debes?", "¿Cuál entidad?" (con "Otra") y "¿A quién le prestaste?" abren un QWERTY en español dentro de la bandeja (`modules/ui/teclado-letras.js`): cuatro filas en 20 medias columnas con la ñ en su lugar, mayúscula por palabra (doble toque la fija), tecla de tilde, capas "123" y "#+=", variantes al mantener una vocal, la letra que se agranda al tocar y "Siguiente" al final de la cuarta fila. Mide lo del lienzo: letras de 44 x 25 a 36 desde 760 de alto (40 debajo) y 232 con la fila de sugerencias, que GUI.4 llena.
- El campo sigue en el papel con `inputmode="none"`: el foco no se pierde y un teclado físico escribe. El ícono del teclado del teléfono deja las letras y queda la barra con la pregunta y "Siguiente" ancho; "Ocultar" recoge la bandeja como el de números.
- Bajo 390 px de ancho "Siguiente" va sin flecha para caber en sus 2,5 letras; la dirección del dinero en la bandeja gana contraste (4,5:1 justo en oscuro).
- [ADR 219](DECISIONS/219-captura-guiada.md) D4 y D5. Unitarias 6948/6948, E2E 881/883 (2 saltadas). SW v926.

### feat(captura): GUI.1 y GUI.2, la bandeja dice dónde estás y "Siguiente" vive dentro del teclado · 2026-12-06

[ADR 219](DECISIONS/219-captura-guiada.md) D1 a D3. Ficha: [`contexto/entrada.md`](contexto/entrada.md). SW v925. Primeras dos rebanadas del lienzo "Finko · Captura guiada" (sus etapas CAP.0 a CAP.8 son aquí GUI.0 a GUI.8: "CAP.1" ya existía). Van juntas: la fila del paso solo cabe con el pie que GUI.2 quita (el abono dejaba de caber entero a 393 x 873).

- **En el papel y la tarjeta viva**, sobre la pregunta: "Anterior", "N de M" y sus segmentos. Cuentan las preguntas obligatorias que aplican: con "Otra" entidad la deuda pasa de 5 a 6. La puerta "¿Con quién es?" no cuenta (`data-sin-paso`).
- **Lo opcional** dice "Opcional · vuelve al resumen"; **una corrección**, "Corrigiendo · vuelve al resumen"; **el papel completo**, "Todo listo" con su título y "Toca un dato para cambiarlo." sobre el botón de guardar.
- **"Siguiente" entre preguntas**; "Listo" solo al volver al papel completo. Antes el papel decía "Listo" en cada paso (revisa ADR 208 D1 y D7).
- La pregunta nueva entra desde la derecha y, con "Anterior", desde la izquierda; el control, con un fundido.
- **GUI.2: "Siguiente" es la cuarta columna del teclado de números**, a todo el alto (flecha arriba, verbo abajo, 13 px), y el pie aparte se va: el papel gana su alto. Las teclas siguen de 52 de alto; a 393 miden unos 82 de ancho. Sin escribir se ve gris y responde (dice qué falta). Con el teclado del teléfono, las teclas se van y la acción queda como botón ancho.
- **Guardar no es una tecla**: con `data-seguir-guarda` ("Aportar $100.000") el teclado queda de tres columnas y el botón ancho sigue en el pie.
- **Monto · Revisar** lleva "Siguiente" (antes "Continuar") en su teclado y **la mini-hoja de un monto suelto**, "Listo". Nuevo gasto no cambia (ADR 156).
- `teclado-finko.js`: `htmlTecladoFinko({ accion })` y `ubicarAccion(boton, kp, pie)`, que mueve el mismo botón; `.kp--vacio` cuando no hay cifra.
- **Pruebas**: `preguntas.test.js` (la fila, el segmento que entra y sale, "Un dato", "Todo listo", "Corrigiendo", los rótulos, la entrada, la cuarta columna y su vuelta al pie); `teclado-finko.test.js` (la acción en la rejilla, `ubicarAccion`, el teclado vacío); `captura-guiada.test.js` (E2E de la deuda con "Otra" de punta a punta; la columna a todo el alto, gris y ancha, en claro y oscuro; guardar en el pie; Monto · Revisar y la mini-hoja; axe y zonas de 44). `formularios-deuda.test.js` y `movil-mv2.test.js` buscan "Siguiente"; `bandeja-unica.test.js`, la acción en el teclado.

### feat(captura): ENT.5, el teclado del teléfono por propósito y saltar a mes y año en el calendario · 2026-12-06

[ADR 218](DECISIONS/218-un-teclado-para-cada-dato.md) D9 y D10, aplicada entera. Fichas: [`contexto/entrada.md`](contexto/entrada.md). SW v924. Última rebanada del lienzo "Finko · Un teclado para cada dato".

- **Cada texto con su teclado**: nombres de personas y de cosas con mayúscula en cada palabra y "siguiente"; notas con mayúscula al empezar y "listo"; el buscador de bancos con "buscar"; el número de cuenta con el teclado numérico; la llave de Bre-B con el teclado de su tipo (celular, el de marcar). La referencia de un pago queda en texto: hay contratos con letras.
- **Saltar a mes y año**: tocar el nombre del mes muestra los doce; las flechas cambian de año y elegir un mes vuelve a sus días, con el mismo alto. Vale en todos los calendarios de Finko.
- **Lo que ya pasó se apaga** en la fecha de una meta nueva, una reserva nueva y el pago único de una deuda.
- **Pruebas**: `texto-y-calendario.test.js` (unitarias de los propósitos, la llave y el calendario); `texto-y-fechas.test.js` (E2E de la meta: sus textos, ayer apagado, los doce meses en el mismo alto y una fecha a un año, axe).

### feat(captura): ENT.4, las comisiones y la tasa del avance en una mini-hoja con el teclado de Finko · 2026-12-06

[ADR 218](DECISIONS/218-un-teclado-para-cada-dato.md) D8. Fichas: [`contexto/entrada.md`](contexto/entrada.md). SW v923. Cuarta rebanada del lienzo "Finko · Un teclado para cada dato": los montos sueltos de "Revisar" abrían el teclado del teléfono.

- **Una fila con su valor** en "Revisar": "Comisión $8.900" en el retiro y el avance, "Tasa 25,5 % E.A." en el avance. Tocarla abre una mini-hoja con la pregunta, el campo, la misma bandeja y "Listo"; Enter también vuelve al recibo.
- **La tasa del avance** con el teclado de porcentaje y el aviso de 0,28 % E.A.
- El fondo, el compromiso y el ingreso aproximado ya usaban el teclado de Finko (AHO.4).
- **Pruebas**: `montos-sueltos.test.js` (2 E2E: el retiro y el avance, guardados como siempre, axe); `avance.test.js` y `retiro.test.js` con el camino nuevo.

### feat(captura): ENT.3, el teclado de cantidad para las cuotas y el plazo, con su unidad y su rango · 2026-12-06

[ADR 218](DECISIONS/218-un-teclado-para-cada-dato.md) D7. Fichas: [`contexto/entrada.md`](contexto/entrada.md). SW v922. Tercera rebanada del lienzo "Finko · Un teclado para cada dato": las cuotas y el plazo abrían el teclado numérico del teléfono.

- **Sin coma y sin "000"** en "¿Cuántas cuotas te faltan?" y el plazo de la inversión, con la unidad pegada a la cifra ("1 cuota", "12 cuotas", "6 meses") y la lectura ("Doce cuotas", "Veintiuna cuotas"). El campo guarda el número de siempre.
- **El rango sale del campo**: 700 cuotas no sigue; el renglón va en ámbar con "600 cuotas es lo máximo." y lo escrito se queda. Escribir otra vez quita el aviso.
- **"Sin plazo fijo · 0"** en el plazo de la inversión, desde su ayuda. Los meses del fondo ya eran fichas (AHO.4).
- **Pruebas**: unitarias de `cantidadEnPalabras` y la barra; `teclado-cantidad.test.js` (3 E2E: unidad y lectura, el tope de 600, la ficha del plazo, axe).

### feat(captura): ENT.2, el teclado de porcentaje para las tasas, con su unidad y el aviso de la tasa baja · 2026-12-06

[ADR 218](DECISIONS/218-un-teclado-para-cada-dato.md) D5 y D6. Fichas: [`contexto/entrada.md`](contexto/entrada.md). SW v921. Segunda rebanada del lienzo "Finko · Un teclado para cada dato": las tasas abrían el teclado decimal del teléfono.

- **La coma en el lugar de "000"** en la tasa de una deuda con entidad, "Te cobra interés" de una persona, el interés de Me deben y la tasa de la inversión. El "%" y la unidad ("% E.A.", "% al mes") aparecen con la primera tecla y la lectura dice "por ciento efectivo anual"; el interés mensual de una deuda suma su equivalencia anual.
- **Se ve con coma, se guarda con punto**: el formulario entrega "28.5" en el evento `formdata`; validar y normalizar no cambian. La coma se apaga al escribirla y los números con los decimales llenos (2 en deudas, 1 en Me deben).
- **0,28 % E.A. en una entidad** pone el renglón en ámbar con "Usar 28 %" o "Dejar 0,28 %"; nunca corrige solo.
- La inversión queda en E.A. con 2 decimales (su tarjeta ya decía "10,2 % EA") y su ficha "Es variable · 0 %".
- **Pruebas**: unitarias de la lectura, los decimales, las teclas apagadas, `FormData` y `avisoTasaBaja`; `teclado-porcentaje.test.js` (3 E2E: guardada como 0.285, el aviso con sus dos botones, Me deben con un decimal, axe). `inversiones.test.js` espera el modo nuevo.

### feat(captura): ENT.1, una sola bandeja para el teclado de Finko, con "Ocultar" y la barra recogida · 2026-12-06

[ADR 218](DECISIONS/218-un-teclado-para-cada-dato.md) D1 a D4. Fichas: [`contexto/entrada.md`](contexto/entrada.md). SW v920. Pedido directo con el lienzo "Finko · Un teclado para cada dato"; primera de sus cinco rebanadas. El teclado de Finko se veía de cuatro maneras y no había cómo esconderlo para mirar el papel.

- **La misma bandeja en todas partes**: el papel, Monto · Revisar (la pregunta baja a la bandeja con las fichas y "Continuar"; arriba quedan la cifra y su lectura), las preguntas sin papel y el Límite. Teclas de 52, 48 bajo 380 de ancho, 46 bajo 760 de alto y 44 bajo 600; el número crece como mucho 15 % con la letra del sistema. El Límite pierde sus 52 a 56 propios.
- **El ícono del teclado del teléfono, siempre**, con "Ocultar" al lado, los dos de 44 px junto a la pregunta. Se va el enlace de texto; el Límite gana la salida. Nuevo gasto sigue sin ella (ADR 156 D4).
- **Recoger sin confirmar**: "Ocultar" o deslizar la bandeja hacia abajo deja una barra con la pregunta, lo escrito y "Seguir"; tocarla abre con lo escrito intacto. No borra, no valida ni avanza; el papel vuelve a medir y deja la tira. Sobre la bandeja con teclado, el gesto ya no cierra la hoja. Cada pregunta abre con la bandeja abierta.
- **Mantener "borrar"** 550 ms vacía la cifra; el toque que sigue no borra de nuevo.
- **Pruebas**: `teclado-finko.test.js` (8 nuevas) y `bandeja-unica.test.js` (8 E2E: escala a 393 y 360, axe y zonas de 44 abierta y recogida, el gesto, el borrar mantenido, Monto · Revisar e Ingreso fijo); `gastos-pestanas.test.js` busca el ícono en el Límite y `telefonos.test.js` mide sus teclas en 52 a 932 de alto. Falta el teléfono real.

### feat(ahorro): GUA.1, ¿Dónde lo guardas? con saldo o separado y el espacio de cada entidad · 2026-12-06

[ADR 217](DECISIONS/217-donde-lo-guardas-por-entidad.md), enmienda el [ADR 174](DECISIONS/174-donde-lo-guardas.md) D2 y D3. Fichas: [`contexto/ahorro.md`](contexto/ahorro.md). SW v919. Pedido directo con el lienzo "Finko · ¿Dónde lo guardas?: espacios de ahorro por entidad". "Bolsillo" era palabra de Nequi: ahora cada entidad habla con sus nombres y Finko sabe si el dinero está en el saldo o aparte.

- **Una pregunta por pantalla** en el teléfono: la cuenta (ninguna elegida, "Ahora no"), "¿Dónde tienes ese dinero?" en dos tejas con su dibujo, "¿En qué espacio de Nequi?" con la lista de la entidad y "No lo veo aquí", y "¿Qué nombre le pusiste a tu Bolsillo?" con "Omitir". Arriba, la línea "Guardado en" crece paso a paso y lo de antes se toca para volver.
- **El catálogo por entidad** (`ESPACIOS_AHORRO`): Nequi (Bolsillo, Bolsillo Interesante, Meta, Colchón), Bancolombia, Nu (Cajita), Daviplata, Popular, AV Villas y Scotiabank Colpatria. Nu no pregunta el espacio; sin catálogo confirmado se escribe; Efectivo no tiene pasos; nunca opciones de otra entidad.
- **Se dice el tipo**: "Nequi · Bolsillo «Viaje a Cartagena»" y "En tu app lo verás aparte, en tu Bolsillo." en el resumen, la ficha y "Guardado aquí" de la cuenta. Cambiar a otra entidad quita solo su espacio y lo avisa.
- **El dato** suma `lugar` y `espacio`; el de AH.9 se lee sin migrar (con nombre, separado). El motor de preguntas gana `data-sigue-a`, `data-opcional-elige`, `data-saltar` en un opcional y `[data-papel-sub]`.
- **Pruebas**: `guardado-en.test.js` (unitaria y E2E reescritas: el flujo de Nequi, Nu, Davivienda, Efectivo, el cambio de entidad, "Quitar", escritorio, y axe con zonas de 44 px a 320 y 393 px en los dos temas, con la letra al 115 %); el motor en `preguntas.test.js`. El escritorio muestra los pasos juntos.

### feat(inversiones): AHO.4h, registrar una inversión con la tarjeta viva · 2026-12-06

[ADR 216](DECISIONS/216-formularios-de-ahorro-con-la-tarjeta-viva.md) D15. Fichas: [`contexto/inversion.md`](contexto/inversion.md). SW v918. Bajo 1024px, registrar y editar una inversión dejan las preguntas sin vista previa: lo que pusiste y lo que pone el tiempo, en la misma barra. Con AHO.4h, AHO.4 queda aplicada entera.

- **Las cinco clases en tejas** (CDT, Fondo, Acciones, Cripto, Otro) con su ícono de Finko y una línea que las distingue; elegir avanza al nombre, que se escribe en la tarjeta, y a la cifra, con el teclado de Finko.
- **"¿De dónde salió el dinero?"**: cada cuenta con lo que le quedaría ("Te quedan $2.460.000"); la que no alcanza, en ámbar y sin elegirse ("No alcanza · tiene $1.230.000"); "Ya la tenía", punteada, no mueve tus cuentas y va primero si la fecha de inicio es de hace más de 30 días.
- **La tasa y el plazo desde "Agrega si quieres"**: la tasa con un teclado de coma decimal ("10,2 % EA"), el plazo con uno de meses; la barra suma lo del tiempo rayado y la línea dice "+$474.300 · Al vencer tendrás $5.474.300". Sin tasa o sin plazo, la tarjeta dice "Sin tasa, no se proyecta".
- **Lista**: "Al vencer, el 6 de dic de 2027" con lo que tendrás en grande, "Es un cálculo con tu tasa, no una promesa." y la tasa, el plazo y el origen en fichas. Al editar, el origen se lee y no se toca.
- **El aviso** dice "Guardaste CDT Bancolombia" y cómo queda la cuenta, con "Deshacer". El ojo tapa los saldos de las cuentas, no la cifra que escribes.
- **Pruebas**: `ahorro-inversion-nueva.test.js` (nueva); a 320 px con la letra al 130 % y en axe con zonas de 44 px en los dos temas; unitarias de la tarjeta, el origen, el aviso, la tasa con coma y los teclados de número. El escritorio sigue con su formulario.

### feat(apartados): AHO.4g, aportar a una reserva y "Ya la usé" con la tarjeta viva · 2026-12-06

[ADR 216](DECISIONS/216-formularios-de-ahorro-con-la-tarjeta-viva.md) D11. Fichas: [`contexto/apartados.md`](contexto/apartados.md). SW v917. Bajo 1024px, aportar a una reserva deja la hoja de ADR 133 D4 y "Ya la usé" deja la confirmación: entrar y salir se ven distintos.

- **Aportar es el patrón del aporte a una meta**: la tarjeta verde con la teja de la reserva, "Aportas", "SOAT · para el 15 de marzo" y la cifra; la barra con lo que llevas lleno, lo que suma el aporte rayado y la rayita de hoy; una línea: "Te pones al día · después te faltan $X", "Sigues un aporte atrás" o "Con esto la reúnes completa".
- **Un toque**: "Te toca" (lo de este período) viene puesto, "Lo que falta" la completa y "Sale de" ya está elegido (donde la guardas); si no alcanza, "Elegir otra cuenta". El aviso dice cuánto llevas, con "Deshacer".
- **"Ya la usé" es una hoja corta en tinta y coral**: "Sale de la reserva", "−$520.000", la barra vacía y punteada ("Tenías $520.000" · "Queda en $0"), "Empieza otra vez para el 15 de marzo de 2028: se repite cada año." y "Queda como gasto en Otros y no toca tus cuentas."; "Sí, ya la usé" y "Cancelar". El aviso trae "Deshacer" (borra el gasto y devuelve la reserva).
- **El ojo** tapa los pesos que ya existen (lo que llevas, lo que sale), no la cifra que escribes.
- **Pruebas**: `ahorro-reserva-aportar.test.js` (nueva); MV2.30 aporta con el teclado de Finko; a 320 px con la letra al 130 % y en axe con zonas de 44 px en los dos temas. El escritorio sigue con su formulario y su confirmación.

### feat(apartados): AHO.4f, reserva nueva con la tarjeta viva y los íconos de Finko · 2026-12-06

[ADR 216](DECISIONS/216-formularios-de-ahorro-con-la-tarjeta-viva.md) D10. Fichas: [`contexto/apartados.md`](contexto/apartados.md). SW v916. Bajo 1024px, "Nueva reserva" deja el formulario de preguntas de ADR 133 D7 y es la tarjeta viva de reservas.

- **Las plantillas en tejas con íconos de Finko**: seis a la vista (SOAT, Impuestos, Impuesto predial, Útiles y uniformes, Regalos, Navidad), "14 más" (abre las demás) y "Escribir otro" (el nombre se escribe en la tarjeta). Tocar una pone el nombre y el ícono y sigue. La teja de la tarjeta se toca para elegir otro pago.
- **El dato del ícono cambia de forma**: `PLANTILLAS_APARTADO` guarda el nombre de un ícono de Finko (`c-carro`, `i-star`), no un emoji, también en escritorio; los emoji ya guardados se siguen leyendo. "Escribir otro" guarda `i-apartados`.
- **La tarjeta**: "Un pago que ya sabes que llega" hasta que hay nombre; "Necesitas" con la cifra mientras se escribe cuánto (sin fichas); con el día, el camino: "4 aportes de $130.000 · uno al mes". "Cada mes" sale de tu cobro y se toca en la tarjeta para cambiarlo.
- **Completa, la tarjeta es el resumen**: las fichas de la cifra, la fecha y "Cada mes"; "Agrega si quieres" con dónde lo guardas y la nota; "Crear reserva". El aviso: "Creaste la reserva SOAT" · "Tu primer aporte: $130.000 el 5 de enero", con "Deshacer".
- **El motor**: el evento `preguntas:medir` vuelve a medir si la tarjeta cabe (lo usa "14 más"); la teja ancha de `ui/tejas.js` también en las plantillas ("Mantenimiento del vehículo" toma la fila).
- **Pruebas**: `ahorro-reserva-nueva.test.js` (reemplaza MV2.30 de `movil-mv2.test.js`); a 320 px con la letra al 130 % y en axe con zonas de 44 px en los dos temas. Editar una reserva y el escritorio siguen con su formulario.

### feat(ahorro): AHO.4e, aportar al fondo y tu compromiso con la tarjeta viva · 2026-12-05

[ADR 216](DECISIONS/216-formularios-de-ahorro-con-la-tarjeta-viva.md) D8 y D14. Fichas: [`contexto/ahorro.md`](contexto/ahorro.md). SW v915. Bajo 1024px, aportar al fondo deja la libreta verde de AHO.1f y tu compromiso deja el formulario de siempre: los dos son la tarjeta viva del fondo.

- **Aportar al fondo**: "Apartas" con la pastilla "Sigue en tus cuentas" (reemplaza "No sale de tus cuentas" y sus dos frases), los meses de tu meta con lo que tenías lleno y lo que entra rayado, y lo que ganas en una línea: "Cubres hasta el 16 de enero · 5 días más". Con compromiso, otra línea: lo cumples, le falta o ya lo habías cumplido.
- **Un toque aporta**: viene con lo que falta del compromiso (o el sugerido) y el botón dice la cifra ("Aportar $300.000"); sin cifra queda apagado. El aviso: "Apartaste $300.000 para el fondo" · "Cubres hasta el 16 de enero · sigue en tus cuentas".
- **La fecha y la nota en una fila**: "Hoy, sábado 5 de diciembre" se toca para el calendario (con "Hoy"); "+ Nota" abre la nota. Bajo 340 px, "Hoy, 5 de diciembre" y la nota sin su palabra. Las dos quedan como renglones en la tarjeta completa.
- **Tu compromiso**: una pregunta, cuánto apartas cada quincena (tu frecuencia de cobro), con "Sugerido" y "Sin compromiso"; la tarjeta dice "Cada quincena apartas", lo que llevas y el camino: "Llegas a tus 3 meses hacia finales de mayo de 2027 · en 11 quincenas". En $0, "Quitar compromiso" y "Sin compromiso: Finko no te recuerda apartar.". Sin ingresos, "Afinar con tu ingreso" pregunta cuánto recibes (no se guarda).
- **El botón con la cifra baja de renglón** en la tarjeta viva: a 320 px con la letra grande, "Aportar $2.400.000.000" no se corta.
- **Sale la libreta de AHO.1f**: `papelAporteFondo()`, su CSS y el color "verde" del papel.
- **Pruebas**: `ahorro-aportar-fondo.test.js` reescrita (aportar, la fecha, la nota y el compromiso); a 320 px con la letra al 130 % y en axe con zonas de 44 px en los dos temas. El escritorio no cambia.

### feat(ahorro): AHO.4d, activar y ajustar el fondo con la tarjeta viva · 2026-12-05

[ADR 216](DECISIONS/216-formularios-de-ahorro-con-la-tarjeta-viva.md) D6, D7, D13 y D14. Fichas: [`contexto/ahorro.md`](contexto/ahorro.md). SW v914. Bajo 1024px, activar y ajustar el fondo dejan el formulario de siempre: el fondo se mide en tiempo y la tarjeta dibuja los meses que quieres cubrir.

- **Los meses**: doce botones, del 1 al 12, con el 3 puesto; tocar elige y sigue. Los puntos del 3 y el 6 son la recomendación y la línea de abajo dice por qué. La tarjeta dice "3 meses", su objetivo con tus gastos fijos y lo que suman al mes.
- **Lo que tienes**: con el teclado de Finko y la ficha "Nada todavía"; la tarjeta llena los meses mientras escribes ("Te cubre 1 mes y 9 días de 3") y dice hasta qué día cubres tus gastos fijos. "Listo" sin cifra también vale $0.
- **La tarjeta completa es el resumen**: "Te cubre", con sus dos datos que se tocan, "Dónde lo guardas" en "Agrega si quieres" y "Activar fondo". El aviso dice cuánto te cubre.
- **Ajustar** abre completo: el monto es "Al empezar", tus aportes se cuentan aparte ("Más tus aportes: ... Se cuentan aparte y no cambian aquí.") y "Desactivar fondo" queda debajo del botón, separado y con lo que pasa.
- **Sin gastos fijos**, los meses se dibujan sin pesos y la tarjeta lo dice.
- **El motor** (`ui/preguntas.js`): una ficha con `"cero": true` vale $0 y `data-tras-pie` va debajo del botón de guardar.
- **El CHANGELOG rota**: las entradas del 1 de diciembre pasaron a `changelog/2026-12.md`.
- **Pruebas**: `ahorro-fondo-activar.test.js` nueva; el fondo a 320 px con la letra al 130 % (los meses en cuatro por fila) y en axe con zonas de 44 px en los dos temas. El escritorio no cambia.

### feat(ahorro): AHO.4c, la ficha de la meta y cambiar solo la fecha · 2026-12-05

[ADR 216](DECISIONS/216-formularios-de-ahorro-con-la-tarjeta-viva.md) D2, D4, D9, D13 y D14. Fichas: [`contexto/metas.md`](contexto/metas.md). SW v913. Bajo 1024px, la ficha de una meta deja la libreta y es su tarjeta viva en grande.

- **La tarjeta**: la figura con lo reunido, "Reuniste" con la cifra, "80 % de $2.500.000" y el plan en una línea ("Te faltan $500.000 · 5 aportes de $100.000, uno por quincena").
- **Los datos son renglones que se tocan**: Necesitas, Para el, Es para, Guardado en y la nota abren el editar en su pregunta; lo que falta va con "+". "Tus aportes" dice el día, de dónde salió y cómo quedó la meta, y "Aportar $X" queda fijo abajo.
- **Cambiar solo la fecha**: "Para el" abre en la misma hoja solo el calendario. La tarjeta compara "Antes" (tachado) y "Ahora", el botón dice "Cambiar al 30 de enero" y un día que ya pasó no vale. Al volver, el aviso trae "Deshacer".
- **La lograda**: Tino, la tarjeta en verde y "La lograste el ...", sin "Aportar".
- **Pruebas**: `ahorro-ficha-meta.test.js` nueva; la ficha y el calendario a 320 px con la letra al 130 % y en axe con zonas de 44 px en los dos temas. El escritorio no cambia.

### feat(ahorro): AHO.4b, nueva meta y editar con la tarjeta viva · 2026-12-05

[ADR 216](DECISIONS/216-formularios-de-ahorro-con-la-tarjeta-viva.md) D1 a D4, D9, D12 a D14. Fichas: [`contexto/metas.md`](contexto/metas.md), [`contexto/captura.md`](contexto/captura.md). SW v912. Bajo 1024px, crear y editar una meta deja la libreta y se arma en la tarjeta viva.

- **El nombre se escribe en la tarjeta**, grande, y baja de renglón si es largo. "¿Qué es?" con las siluetas en tejas le da su forma a la figura (antes, un cuadro punteado); "Otra" pide su ícono y "Prefiero no elegir" deja "Sin categoría".
- **"Necesitas"**: la cifra grande con su lectura en palabras mientras escribes cuánto, y con la fecha, el camino: un punto por aporte hasta la bandera y "6 aportes de $533.334 · uno por quincena · en 85 días". Sin fecha, la meta queda abierta; con la fecha pasada, la línea va en rojo y no hay plan.
- **La tarjeta completa** dice qué es, cuánto y cuándo en fichas que abren su pregunta; abajo, "Toca un dato de tu meta para cambiarlo", "Agrega si quieres" y "Empezar mi meta" (al editar, "Guardar cambios"). Desde la libreta, cada renglón abre la tarjeta en su pregunta.
- **El aviso** dice "Guardaste «Computador para estudiar»" con tu primer aporte y trae "Deshacer", que borra la meta nueva o devuelve la editada como estaba.
- **El motor de preguntas**: `textarea[data-enter-sigue]` (una línea que baja y Enter sigue); en la tarjeta viva la pregunta se queda abajo y "Agrega si quieres" puede ir en la bandeja. Los días del calendario miden 44 px aunque la pantalla sea baja.
- **Pruebas**: `ahorro-nueva-meta.test.js` reescrita (crear con Enter, "Otra", editar desde la libreta y deshacer), la meta nueva a 320 px con la letra al 130 % y en axe con zonas de 44 px en los dos temas. El escritorio no cambia.

### feat(ahorro): AHO.4a, aportar a una meta con la tarjeta viva · 2026-12-05

[ADR 216](DECISIONS/216-formularios-de-ahorro-con-la-tarjeta-viva.md) D1 a D5, D9, D12 a D14. Fichas: [`contexto/metas.md`](contexto/metas.md), [`contexto/captura.md`](contexto/captura.md). SW v911. Primera rebanada del lienzo "Finko · Formularios de Ahorro": bajo 1024px el papel deja Ahorro y la vista previa es una tarjeta viva.

- **La tarjeta viva** (`ui/tarjeta-viva.js`): el tono profundo de la lente, igual en claro y en oscuro; la figura de la meta con lo que llevas lleno y lo que suma rayado; "Aportas" con la cifra grande, que se achica por su largo y nunca se parte; una línea de consecuencia ("80 % → 90 %" y "Después te faltan $245.000"). Si no cabe, se compacta y después se recoge en su tira.
- **Un toque para aportar**: la cuota viene puesta y "Sale de" (en la bandeja, con lo que le queda a la cuenta) ya elegida, así que el botón dice "Aportar $X" y aporta. Sin cifra se ve apagado y, tocado, dice lo que falta en ámbar sobre el teclado. Si la cuenta no alcanza, "Sale de" pasa a ámbar y el botón dice "Elegir otra cuenta".
- **El aviso trae "Deshacer"**: "Aportaste $245.000 a Viaje" y "Llevas el 90 % · te faltan $245.000"; "Deshacer" devuelve la meta, la cuenta y el registro del aporte. Si el aporte logra la meta, la hoja se vuelve la celebración con Tino, "Listo" y "Ver la meta", y el aviso de celebraciones no la repite.
- **El motor de preguntas** gana el botón que se rotula solo, el evento cancelable `preguntas:seguir` y la copia de la teja con ids propios para la tira. Con el ojo cerrado se esconden los pesos que ya existen, no el avance ni la cifra que escribes.
- **Pruebas**: `ahorro-tarjeta-viva.test.js` (320 x 640 con la letra al 130 % y una cifra de diez dígitos; axe y zonas de 44 px en los dos temas) y `ahorro-aportar-meta.test.js` reescrita. El escritorio no cambia.

### feat(orientacion): ORI.2a, seis dibujos de Tino en su lugar · 2026-12-05

[ADR 215](DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md) D7. Ficha: [`contexto/identidad.md`](contexto/identidad.md). SW v910. Llegan seis de los once SVG que dibuja Esteban; los otros cinco quedan en ORI.2b.

- **Las poses**: Día a día `anota` (en el teléfono y en el vacío de escritorio, el que pedía el [ADR 161](DECISIONS/161-dia-a-dia-tino-anota-sin-flecha.md) D1), Deudas `separa`, Fijos `factura`, Límites `ataja`, Reservas `frasco` y Mis cuentas `cuenta`. Salen de `POSE_TINO_INTERINA`; siguen como interinas `fantasma`, `sorpresa`, `sorpresa-cabeza`, `catalejo` y `grafica`.
- **Los archivos entran como los quince originales**, sin cambiar un trazo: solo sale el envoltorio de Illustrator (`<metadata>`, `id` y `data-name` de la capa). `tino-factura.svg` traía la mesa de trabajo más grande que el dibujo (el dibujo ocupaba el 21 %): su `viewBox` se ajustó a la caja del dibujo para que no salga diminuto en el sol.
- **Reservas es `frasco`, no `frascos`**: Esteban dibujó un frasco y así nombró el archivo; la clave de la pose sigue al archivo.
- **Lo demás no cambia**: cada lugar ya pedía su pose por nombre; tamaños y textos quedan iguales. `ataja` y `separa` son más anchos que altos y caen en el encaje de dibujo ancho. Visto a 393 px, a 360 px con la letra al 115 % y a 320 px al 130 %: nada se corta ni se sale de su celda.

### feat(orientacion): ORI.1g, el error de saldo, las poses y el riel · 2026-12-04

[ADR 215](DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md) D5 a D7. Fichas: [`contexto/orientacion.md`](contexto/orientacion.md), [`contexto/telefonos.md`](contexto/telefonos.md), [`contexto/papel.md`](contexto/papel.md). SW v909. Con esta rebanada ORI.1 queda aplicada entera; los dibujos nuevos de Tino pasan a ORI.2.

- **El error de saldo del gasto**: mientras la cuenta no alcance y nada complete lo que falta, el primario es "Elegir otra cuenta" (abre la hoja de "Sale de") y "Guardar gasto" queda al lado, apagado. Al elegir con qué completar, el primario vuelve a "Guardar gasto". A 320 px con la letra al 130 % los dos se apilan.
- **Las poses**: Día a día pide `anota`, Deudas `separa` (la lupa vuelve a ser solo de buscar), Fijos `factura` y Límites `ataja` (el paraguas queda en el Fondo). Mientras llegan los SVG, `explica` y `con-calendario` hacen de interinas. Tino de Fijos pasa de 112 a 104 px y cede a 64 con la letra al 115 % y a 48 al 130 %.
- **Las pestañas de Gastos y Ahorro son un riel de una fila** (antes, 2 x 2 si no cabían, TEL.1b): si no caben, se deslizan; `shell.js` (`ajustarRieles`) deja la activa a la vista al entrar, al cambiar de ancho y cuando llega la fuente o cambia la letra (un `ResizeObserver` por pestaña), y el borde derecho se desvanece mientras quede algo por ver (`data-sigue`).
- **Deudas y Fijos vacíos con la letra grande**: en Deudas, Tino va al lado del título a 320 px al 115 % y a 360 px al 130 %; a 320 px al 130 % quedan el título y las dos tarjetas, sin la frase ni los ejemplos. En Fijos, a 320 px al 130 %, el título y los chips. "Agregar" y el primer chip quedan sobre la barra en todos los anchos de 320 a 430 px con la letra al 100, 115 y 130 % (pase de medidas de los trece vacíos).
- Escritorio no cambia.
- Pruebas: E2E de `orientacion` (+6: las poses, el riel a 320 y 360 con la letra grande, Deudas y Fijos en tres tamaños); se ajustan `gastos-registro` (los dos botones), `telefonos` (una fila; el riel no cuenta como texto fuera), `hub-ahorros` (el riel en Inversión) y las unitarias de `presupuesto` y `gastos-telefono`.

### feat(orientacion): ORI.1f, Inicio no celebra antes de tiempo · 2026-12-04

[ADR 215](DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md) D5. Ficha: [`contexto/inicio.md`](contexto/inicio.md). SW v908.

- **La guía sin cuentas** dice "0 de 3" con su barra; Tino saluda a 56 px (antes 44). Los pasos se acortan: "Efectivo, bancos y billeteras.", "Con el botón + de abajo: cuánto y en qué." y el tercero pasa a "Anota lo que pagas cada mes" con "Fijos y deudas: Inicio te avisa antes de que venzan." Donde la guía mide menos de 16em (320 px con la letra al 130 %), los pasos 2 y 3 van en una línea cada uno.
- **"Tus primeros pasos"** (`ui/primeros-pasos.js`, nuevo): con la primera cuenta la guía no se va. Dice "1 de 3" o "2 de 3", los pasos hechos en una línea ("Agregaste Nequi"), el siguiente abierto en su caja con Tino (anima) y lo que falta con su ruta ("Gastos › Fijos y Deudas"). El paso abierto registra el gasto o lleva a Fijos. Con los tres hechos se va; el cierre ("3 de 3", "Completaste tus primeros pasos", Tino con su grano de café y "Listo") sale una sola vez y solo a quien vio la guía abierta.
- **La hamaca es un premio**: sale solo con un fijo o una deuda activa, todo al día y la guía completa; mientras sale el cierre, tampoco. Sin fijos ni deudas, "Atención hoy" dice en una línea "Aquí te avisaremos qué pagar hoy y esta semana, cuando anotes tus fijos y deudas.", sin Tino.
- Escritorio no cambia: la tarjeta queda oculta desde 1024 px.
- Pruebas: unitarias de `primeros-pasos` (+16); E2E de `orientacion` (+13: el hero en 0 de 3, la tarjeta en 1 y 2 de 3, el cierre una vez, la hamaca solo con pagos, escritorio, 360 y 320 con la letra grande, axe y 44 px en los dos temas); se ajustan las semillas de Inicio que esperaban la hamaca sin gastos.

### feat(orientacion): ORI.1e, las pantallas de consulta en el teléfono · 2026-12-04

[ADR 215](DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md) D1, D6 y D7. Ficha: [`contexto/orientacion.md`](contexto/orientacion.md). SW v907.

- **La hoja Más sin datos**: cada destino dice para qué sirve ("Tus pagos e ingresos con fecha", "Todo lo que mueve tu dinero, por fecha", "Qué pasa con tu dinero y por qué", "Dónde está tu dinero y de dónde viene", "Dinero que prestaste y te van a devolver") y cada grupo su regla: Consultar "se llena solo", Tu dinero "aquí anotas". Con datos vuelve la línea de estado. La línea toma dos renglones antes que cortarse; la hoja mide 439 px a 360 (techo 444).
- **Movimientos vacío** en el teléfono: "Aquí queda todo lo que registras", qué lo llena y "Registrar un movimiento" a todo el ancho; sin cuentas, el puente "Primero agrega dónde tienes tu dinero: Más › Mis cuentas". Escritorio sigue con "Todavía no hay movimientos"; la vista se repinta al cruzar 1024 px.
- **Calendario sin nada con fecha**: "Se llena solo con tus fijos, cuotas, ingresos y el plan de tus metas." y la rejilla se pliega a la semana de hoy, sin flechas, con "El mes completo aparece cuando haya algo con fecha."
- **Análisis**: sin gastos nunca, Tino lee una hoja de barras (pose `grafica`, interina `pensando`) y la línea dice "Se arma solo con tus gastos"; el día sin gastos cambia a Tino dormido por `pensando` de 56 px a la izquierda.
- **Letra grande**: a 320 px con la letra al 130 %, Movimientos y Análisis dejan a Tino en 64 px (consulta de contenedor `consulta` en em) y la acción de las tres pantallas queda sobre la barra.
- Pruebas: E2E de `orientacion` (+18: Más con y sin datos, Movimientos sin cuentas, con una y al cruzar 1024, la semana del Calendario, Análisis, la acción sobre la barra a 393, 360 y 320 con la letra al 115 y 130 %, axe y 44 px en los dos temas); se ajustan `menu-mas`, `agenda-telefono`, `analisis-lienzo`, `analisis-periodo`, `movil-mv2`, `movimientos-filtros` y `hub-ahorros`.

### feat(orientacion): ORI.1d, los puentes de Gastos en el teléfono · 2026-12-04

[ADR 215](DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md) D3 y D4. Ficha: [`contexto/orientacion.md`](contexto/orientacion.md). SW v906.

- **Fijos y Deudas**: Fijos vacía lleva al pie "¿Es la cuota de un crédito? Va en Gastos › Deudas". En el formulario del fijo, al final de "¿Qué pagas?", "¿Es la cuota de un crédito?" cierra el fijo y abre la deuda con una entidad con lo que escribiste como cuota. Deudas vacía cambia la calma por "¿Alguien te debe a ti? Eso va en Más › Me deben"; en pantallas bajas Tino cede 18 px más y el puente queda sobre la barra desde 360 x 640.
- **La deuda con una persona** dice arriba "Tú le debes a esta persona" y, en la pregunta del nombre, "¿Es al revés y te debe a ti?" abre el préstamo de Me deben con el nombre ya escrito; el préstamo dice "Esta persona te debe". El motor de preguntas en papel deja ver las dos piezas (`captura.css`).
- **Límites**: sin gastos, el puente "Un límite se mide con lo que anotas en Gastos › Día a día"; con gastos y sin topes, Tino pequeño y solo el título, porque "La que más usas" ya dice por dónde empezar. Día a día y Límites llevan "Ver para qué sirve" la primera vez.
- **"Por pagar" sale de lo que ve el teléfono**: los textos solo del teléfono nombran la ruta ("Gastos › Fijos", "Gastos › Deudas": la pista de Día a día, Calendario, Análisis, Movimientos y Registrar); los que comparten los dos anchos dicen "tus fijos" o "tus deudas" (Límites, Fondo, el plan del ingreso, los logros y Aprende). Escritorio sigue con "Por pagar", el nombre de su barra.
- Pruebas: E2E de `orientacion` (+11: los cinco puentes, la dirección del dinero, Límites con y sin gastos, axe y 44 px en los dos temas, escritorio); se ajustan las de Deudas vacía, la pista de Día a día, Límites, Calendario, el plan del ingreso, los logros y Registrar.

### feat(orientacion): ORI.1c, Mis cuentas y Me deben en el teléfono · 2026-12-04

[ADR 215](DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md) D1, D4 y D6. Ficha: [`contexto/orientacion.md`](contexto/orientacion.md). SW v905.

- **Mis cuentas vacía**: salen el banner y el total en $0. Tino al lado de "Empieza por dónde tienes tu dinero" y los cuatro tipos de "Agregar" suben a la primera pantalla en tejas de 2 x 2, cada una con su etiqueta "Tuyo" o "Prestado"; la tarjeta dice que también aparece en Deudas. Tocar una abre la hoja ya en ese tipo, como antes. A 320 px con la letra al 130 % cada teja queda en su dibujo y su nombre corto ("Ahorros", "Corriente") y la línea pasa a la hoja: los cuatro tipos terminan en 467 px, sobre la barra (580).
- **El vacío corto sin botón**: `htmlVacioCorto()` acepta `primaria: null` (la acción va en el pie) y `suelto` (sin tarjeta). El suelto deja a Tino en 48 a 320 px con la letra al 130 %.
- **Me deben vacía**: sale la pregunta del banner. El vale del ADR 210, más chico y al centro, con Tino pequeño (compartir) que lo entrega; el título y la línea al centro.
- **Escritorio no cambia**: Mis cuentas elige su vacío al pintar y se repinta al cruzar 1024 px. Pose nueva con interina: cuenta (explica; saluda sale de Mis cuentas).
- Pruebas: unitarias de `orientacion` y `mis-cuentas-papel` (+2); E2E de `orientacion` (+10: axe y 44 px en los dos temas, los cuatro tipos y el botón de Me deben sin desplazar a 393 y 360 con la letra al 115 % y a 320 con el 130 %, el cruce de 1024 px y escritorio); se ajustan las de Mis cuentas y Me deben vacías.

### feat(orientacion): ORI.1b, los vacíos de Ahorro en el teléfono · 2026-12-04

[ADR 215](DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md) D1, D4 y D6. Ficha: [`contexto/orientacion.md`](contexto/orientacion.md). SW v904.

- **El vacío corto** (`htmlVacioCorto()`): Tino al lado del título, una línea con un ejemplo y la acción; puentes y "Ver para qué sirve" al pie. Con él en la sección, el banner del ADR 016 no se pinta en el teléfono: su texto está en la hoja.
- **Primera visita y vuelta**: la primera vez trae la línea, Tino grande y "Ver para qué sirve", y anota el lugar en `seccionesVistas`; al volver queda el título, Tino pequeño y la acción más arriba.
- **Fondo**: "Tu colchón para imprevistos", los niveles en una barra de tres tramos apagada, la nota de que no descuenta saldo y, sin fijos, el puente "Anótalos en Gastos › Fijos" (antes "Ir a Por pagar"). Al 115 % el botón termina en 424 px (antes, bajo la barra).
- **Reservas, Metas e Inversión**: "Separa hoy lo que pagarás después" con el puente a Límites; "Ponle fecha a lo que quieres lograr" con el puente a Reservas en lugar del aviso de 13 px; "Haz crecer lo que no vas a necesitar pronto" con "Ir a mi fondo" y registrar como secundario, y la razón en la línea mientras el fondo no esté completo.
- **Tino según el ancho en em** (consulta de contenedor): 104, 64, 48 o sale la primera vez; 56, 48 o sale al volver. Poses nuevas con interina: frascos (explica) y catalejo (anima).
- Pruebas: `orientacion.test.js` unitaria (+4) y E2E (+8: axe y 44 px en los dos temas, la acción sin desplazar a 393 y 360 con la letra al 115 %); se ajustan las de Reservas, Metas e Inversión vacías.

### feat(orientacion): ORI.1a, el (?) y la hoja "¿Para qué sirve?" en el teléfono · 2026-12-04

[ADR 215](DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md) D2 a D4, lienzo "Finko · Orientación, vacíos y Tino (móvil)". Ficha nueva: [`contexto/orientacion.md`](contexto/orientacion.md). SW v903.

- **El (?)**: en el encabezado de Gastos, Ahorro, Movimientos, Calendario, Me deben, Mis cuentas y Análisis, antes del ojo, solo bajo 1024px. En Gastos y Ahorro explica la pestaña activa. Queda con datos: Tino se va, la explicación no.
- **La hoja**: el texto del ADR 016 tal cual (Fijos, Deudas y Movimientos estrenan uno), "Bueno saber", "Lo verás también en" y las filas que llevan al lugar correcto: en Ahorro los cuatro lugares con "estás aquí", en Gastos "No va aquí". Tocar una fila cierra la hoja y navega.
- **Encabezados**: los de Más pasan a columnas explícitas (título, (?), ojo, +), con la línea de la sección a todo el ancho. Con la letra grande en un teléfono angosto cede la teja, que es decorativa: el nombre no se parte y el ojo sigue de 44 (consulta de contenedor en em).
- **Piezas para las rebanadas que siguen**: `htmlPuente()` (la fila punteada con la ruta de la barra) y la primera visita en `config.seccionesVistas`, con lectura defensiva y sin subir el esquema.
- Pruebas: `orientacion.test.js` unitaria (17) y E2E (7, axe y zonas de 44 px en los dos temas).

### feat(ahorro): AHO.3, el compromiso del fondo avisa en Inicio · 2026-12-04

[ADR 214](DECISIONS/214-compromiso-del-fondo-en-inicio.md) (cierra la consecuencia del 213). Fichas: [`contexto/ahorro.md`](contexto/ahorro.md) e [`inicio.md`](contexto/inicio.md). SW v902.

- **Motor**: aviso `fondo-compromiso` (`avisoCompromisoFondo()`): fondo activo, compromiso y período sin cumplir, desde 7 días antes del cierre; trae lo que falta. Severidad media, sin interruptor propio.
- **Teléfono**: el día del cierre, "Tu compromiso de esta quincena · Cierra hoy" en Atención hoy, y tocarla abre "Aportar al fondo"; antes, "Compromiso del fondo" en Esta semana, sin signo, como una reserva.
- **Escritorio**: entre lo próximo de "Lo que tienes que pagar"; lo de hoy dice "hoy", no "en 0 días".
- Pruebas: `fondo-compromiso-inicio.test.js` (14).

### feat(ahorro): AHO.2, Ahorro sin Todo y con la cabecera de Gastos · 2026-12-04

[ADR 213](DECISIONS/213-ahorro-sin-todo-como-gastos.md) (revisa el 212 D1 y D2). Ficha: [`contexto/ahorro.md`](contexto/ahorro.md). SW v901.

- **Sin Todo**: Ahorro tiene cuatro lentes (Fondo, Reservas, Metas, Inversión). La entrada "Ahorro" abre el fondo y `#ahorro` redirige ahí, con la pestaña Fondo marcada. Sale `ui/ahorro-todo.js`. Lo que Todo avisaba de las reservas ya lo dice Inicio.
- **La cabecera es la de Gastos**: el nombre arriba (teja, "Ahorro" y el ojo) y debajo las cuatro pestañas en dos pares que se envuelven en 2 x 2 si no caben; ya no se deslizan ni llevan la línea de para qué. Las reglas de estilo de Gastos se comparten (`:is(.bloque-gastos, .bloque-ahorro)`).
- **Router**: con un hash redirigido, la navegación se marca con el destino, no con el hash viejo.
- Pruebas: `bloque-ahorro.test.js`, `router.test.js`, `hub-ahorros` y `movil-mv2` al ADR 213; sale `ahorro-todo.test.js`.

### feat(ahorro): AHO.1g, Fondo, Reservas e Inversión del lienzo · 2026-12-03

[ADR 212](DECISIONS/212-ahorro-del-lienzo.md) D10 y D11. Ficha: [`contexto/ahorro.md`](contexto/ahorro.md), [`contexto/apartados.md`](contexto/apartados.md) y [`contexto/inversion.md`](contexto/inversion.md). SW v900.

- **Fondo**: "Tienes" y "Te faltan" en dos tarjetas; los aportes en una tarjeta, sin teja y con el día, tres a la vista y "Ver los N aportes".
- **Reservas**: "faltan $X" en la pastilla, la pista de la rayita al pie y "Nueva reserva" al final.
- **Inversión**: "Pusiste a crecer" con "+$X al vencer"; "Tu etapa" con lo que pusiste y lo que pone el tiempo en una barra; el aviso del fondo con cuánto lleva; las filas con la cifra a la derecha y "10,2% EA · vence el 3 de jun de 2027".
- **Nada cortado** (D11): capturas a 320 px con la letra al 130 % y a 430 px. **Cierra AHO.1: el lienzo "Finko · Ahorro" queda aplicado entero.**
- Pruebas: `ahorro.test.js`, `apartados.test.js`, `inversiones.test.js` y `movil-mv2` al día con el lienzo.

### feat(ahorro): AHO.1f, aportar al fondo en papel · 2026-12-03

[ADR 212](DECISIONS/212-ahorro-del-lienzo.md) D9. Ficha: [`contexto/ahorro.md`](contexto/ahorro.md). SW v899.

- **"Aportar al fondo" en su libreta verde**: el sello "FONDO", "Hoy te cubre 1 mes de 3" y "Apartas" con el teclado de Finko y las fichas "Tu compromiso" y "Lo que falta". Viene con lo que te falta del compromiso.
- **Los días que ganas**: "Después cubres tus gastos fijos hasta el Sábado 16 de enero", "Antes, hasta el 11 de enero: 5 días más" y la barra partida en los meses de la meta, con lo que sumas rayado.
- **El compromiso con este aporte** ("Con esto lo cumples"), "No sale de tus cuentas" y la fecha ("Hoy, jueves 3 de diciembre"), que se toca para cambiarla. El botón dice la cifra: "Aportar $300.000".
- Pruebas: `ahorro.test.js` (`papelAporteFondo` y el formulario en papel) y el E2E nuevo `ahorro-aportar-fondo`.

### feat(metas): AHO.1e, aportar a una meta en papel · 2026-12-03

[ADR 212](DECISIONS/212-ahorro-del-lienzo.md) D8. Ficha: [`contexto/metas.md`](contexto/metas.md). SW v898.

- **"Aportar a una meta" en su libreta**: el sello "APORTE", la meta con su silueta y "Llevas $2.010.000 de $2.500.000", y "Aportas" con el teclado de Finko y las fichas "Tu cuota" y "Lo que falta". Viene con tu cuota.
- **El antes y el después**: "Después llevas $2.255.000 de $2.500.000 · 90%", la barra con lo que tenías y lo que sumas (rayado) y "Antes 80% / Después 90%"; con el papel completo, "Después te faltan $245.000" o "Con este aporte logras tu meta".
- **"Sale de" al final**, con lo que le queda y "es donde la guardas, bolsillo Viaje"; se toca para cambiar la cuenta. El botón dice la cifra: "Aportar $245.000".
- Pruebas: `metas.test.js` (el formulario en papel y `papelAporteMeta`) y el E2E nuevo `ahorro-aportar-meta`.

### feat(metas): AHO.1d, nueva meta en papel y teclado · 2026-12-03

[ADR 212](DECISIONS/212-ahorro-del-lienzo.md) D7. Ficha: [`contexto/metas.md`](contexto/metas.md). SW v897.

- **La libreta se arma con lo que respondes**: el nombre se escribe en el papel; "¿Qué es?" con las siluetas en tejas (Viajes, Vivienda, Vehículo... y "Otra: eliges su ícono") y "Prefiero no elegir"; la teja punteada toma su forma.
- **"¿Cuánto necesitas reunir?"** con el teclado de Finko: "Necesitas" grande con la cifra en palabras; **"¿Para cuándo la quieres?"** con el calendario y "Sin fecha": la fecha grande, "En 209 días" y el plan ("14 aportes de $200.000, uno por quincena").
- **Con todo respondido**, el héroe con la silueta de 96 ("Viajes · empieza en $0"), los renglones que se tocan, el plan, "Agrega si quieres" (Dónde lo guardas, Sé más específico, Nota, cada uno con su línea de debajo) y "Guardar meta".
- **Desde la libreta**, cada renglón abre el formulario en su pregunta. El motor gana `data-papel-mas` y `data-papel-mas-sub`; el calendario de Finko quita lo elegido con ''.
- Pruebas: `metas.test.js` (el formulario en papel, `papelNuevaMeta` y los pasos de la libreta), `preguntas.test.js` y el E2E nuevo `ahorro-nueva-meta`.

### feat(metas): AHO.1c, la libreta de una meta y la meta lograda · 2026-12-03

[ADR 212](DECISIONS/212-ahorro-del-lienzo.md) D5 y D6. Ficha: [`contexto/metas.md`](contexto/metas.md). SW v896.

- **La libreta**: el papel con lomo morado y sello "META"; la silueta de 96 con "Reuniste" y el porcentaje; renglones que se tocan para cambiarlos (Necesitas, Para el, Guardado en, Es para) y el plan, que no; lo que falta en "Agrega si quieres".
- **Tus aportes**: la perforación y cada aporte con su día, de dónde salió ("Distribuir, desde Bancolombia") y el saldo que dejó; al final "Antes", lo que ya tenías al empezar a anotar.
- **La lograda**: Tino "Lograste tu meta", la silueta llena en verde, el sello "LOGRADA" con su fecha y "Necesitabas" en verde; sin "Aportar".
- Pruebas: `metas.test.js` (la libreta, "Agrega si quieres", los aportes con saldo, la lograda, el ojo y `libretaMeta`), `movil-mv2`, `smoke` y `guardado-en`.

### feat(metas): AHO.1b, Metas y Metas vacía del lienzo · 2026-12-03

[ADR 212](DECISIONS/212-ahorro-del-lienzo.md) D3 y D4. Ficha: [`contexto/metas.md`](contexto/metas.md). SW v895.

- **La siguiente meta en grande**: la de plazo más cercano abre "Con plazo" con su silueta de 92 sobre la tabla, el porcentaje, "En 27 días", "Te faltan", lo reunido de cuánto, "Para el miércoles 30 de dic", el plan ("2 aportes de $245.000, uno por quincena") y "Aportar $245.000".
- **Las demás en fila**, sin barra: la silueta de 56, "30% · $1.140.000 de $3.800.000" y "30 de abr · 10 aportes de $266.000"; sin plazo, "Ponle fecha"; cumplidas, "Lograda el 30 de nov" con lo reunido a la derecha. "Nueva meta" al final; sale la pista.
- **La tarjeta morada** con la barra blanca y "25% de $31.300.000 · te faltan $23.400.000"; el aviso del fondo con "1 mes de 3" en negrita.
- **Metas vacía**: Tino en su sol, "¿Para qué quieres ahorrar?", "Crear mi primera meta" y el aviso de Reservas con su enlace.
- Pruebas: `metas.test.js` (la grande, las filas, el vacío, `cuandoMeta`), `smoke` y `movil-mv2` al ADR 212.

### feat(ahorro): AHO.1a, la cabecera del bloque y Todo · 2026-12-03

[ADR 212](DECISIONS/212-ahorro-del-lienzo.md) D1 y D2, del lienzo "Finko · Ahorro" (pedido directo); revisa el ADR 125. Ficha: [`contexto/ahorro.md`](contexto/ahorro.md). SW v894.

- **Una cabecera para el bloque**: teja, "Ahorro" y el ojo de la lente en las cinco; el riel `Todo | Fondo | Reservas | Metas | Inversión` con la vigente en píldora y su rayita, y bajo el riel para qué sirve la lente. A 320 px el riel se desliza, con la vigente entera y un desvanecido del lado que tiene más.
- **Todo (`#ahorro`)**, que abre la entrada "Ahorro": "Tienes guardado" en el bosque con las cuatro píldoras; el estante de metas con su silueta y "Casi"; "Pide tu atención" (la reserva que vence, la lista para usar y el compromiso del fondo, cada una con su botón); y los tres últimos aportes con "Ver todos" hacia Movimientos.
- Pruebas: `ahorro-todo.test.js` (11) y `bloque-ahorro.test.js` con Todo; `router.test.js`, `hub-ahorros` y `movil-mv2` al ADR 212.

### feat(analisis): CYA.2c, Tu situación del lienzo · 2026-12-03

[ADR 211](DECISIONS/211-calendario-y-analisis-en-el-telefono.md) D16; cierra CYA.2 y el lienzo "Finko · Calendario y Análisis", aplicado entero. Ficha: [`contexto/analisis.md`](contexto/analisis.md). SW v893.

- **La salud en una escala por tramos** (crítica, ajustada, buena y excelente, a su medida) con su marca en el puntaje, "De crítica a excelente" y "A 1 punto de Buena". Tonos propios en los dos temas (`--fk-escala-*`).
- **"De dónde sale el 59" en la tarjeta**: los cuatro factores en dos columnas con cifra, barra y lo que miden; el más bajo, en ámbar. Sale la hoja de los factores.
- **"Lo que realmente tienes"**: "Tienes" y "Debes" en barras de la misma escala y "Tus deudas pesan el 30% de lo que tienes."; las filas dicen todos los nombres, con la cifra en el renglón del título (ya no se corta la lista de deudas).
- **Accesibilidad medida**: `a11y-calendario-analisis.test.js` pasa axe (WCAG 2.2 AA) y mide zonas de 44 px tocando en el Calendario, el taco, Tus gastos, la hoja del periodo, el año, una categoría y Tu situación, en los dos temas.
- Pruebas: `analisis-lienzo.test.js` suma 3 (19); `analisis-telefono` y `movil-mv2` sin la hoja de los factores; `a11y-calendario-analisis.test.js` (4). Unitarias 6676/6676, E2E 717/717 (2 saltadas) con `--workers=2`.

### feat(analisis): CYA.2b, el detalle de una categoría del lienzo · 2026-12-03

[ADR 211](DECISIONS/211-calendario-y-analisis-en-el-telefono.md) D15. Ficha: [`contexto/analisis.md`](contexto/analisis.md). SW v892.

- **La cabeza** dice "11% de tus gastos de noviembre, en 14 gastos" y la cifra se encoge con el ancho; **el límite** lleva su cifra en negrita y la barra del color de Gastos (ámbar si se pasa).
- **"En qué se va"**: cada subcategoría con su teja, su cifra, su barra y su parte; "Sin detalle", en gris, dice que junta "Otra cosa" y lo anotado antes de las subcategorías. Salen la barra apilada y su frase.
- **"Cómo ha cambiado"** dice de qué meses sale el promedio ("Tu promedio de junio a octubre"; con uno solo, "Lo de octubre", nunca "los 1 meses"); a 320 px con la letra al 130 % las cifras parten en dos renglones antes que pisarse.
- **"Tus gastos más grandes"**: la ficha con el día en mayúsculas y "Viernes 13, con Nequi" o "en efectivo" (la regla de Tesorería); en el año, con el mes.
- Pruebas: `analisis-lienzo.test.js` suma 5 (16). Unitarias 6673/6673, E2E 713/713 (2 saltadas) con `--workers=2`.

### feat(analisis): CYA.2a, Tus gastos del lienzo en el teléfono · 2026-12-03

[ADR 211](DECISIONS/211-calendario-y-analisis-en-el-telefono.md) D10 a D14, del lienzo "Finko · Calendario y Análisis". Ficha: [`contexto/analisis.md`](contexto/analisis.md). SW v891.

- **El periodo en una fila**: "Mes" abre la hoja "¿Qué quieres mirar?" con las cuatro preguntas y la pastilla "‹ Noviembre ›" recorre; salen las cuatro pastillas y la del encabezado. La cabecera dice "Qué pasa con tu dinero y por qué".
- **El total en el bosque y gráficas que se consultan**: tocar, arrastrar o las flechas eligen un día o un mes y la caja dice qué pasó ("Llevabas $1.400.000; octubre al día 15: $1.500.000"); en la semana y el año, "Ver noviembre". La leyenda nombra los dos meses con su cifra y el mes en curso del año va rayado.
- **"Otras 8 categorías"** con sus nombres se despliega en su sitio (sale "Ver menos"). **El día** dice "en 3 gastos" y cada gasto trae lo anotado, su categoría y la cuenta.
- **El primer mes no compara** ("3 gastos desde el miércoles 2" y el aviso de cuándo podrá); un periodo sin gastos va en su tarjeta; sin ningún gasto, Tino y "Mientras tanto, mira tu situación de hoy".
- **A 320 px con la letra al 130 %** la cifra del total se encoge con la tarjeta y la cifra de una fila baja de renglón antes que pisar el nombre.
- Pruebas: `analisis-lienzo.test.js` (11); `analisis-periodo` y `analisis-categoria` a la fila nueva; E2E `movil-mv2` con la hoja del periodo y la consulta de la gráfica. Unitarias 6668/6668, E2E 713/713 (2 saltadas) con `--workers=2`.

### feat(agenda): CYA.1, el Calendario del teléfono en el lienzo · 2026-12-03

[ADR 211](DECISIONS/211-calendario-y-analisis-en-el-telefono.md) D1 a D9, pedido directo con el lienzo "Finko · Calendario y Análisis". Ficha: [`contexto/calendario.md`](contexto/calendario.md). SW v890.

- **La banda del mes** en el bosque: "Te queda en diciembre", el ojo, "Entra" y "Sale" con sus íconos nuevos y lo próximo con la fecha entera; la sección vuelve a decir "Tus pagos e ingresos con fecha".
- **El mes con marcas** (entra, sale, pagado y meta, hasta tres y "+N"), el día que el lector oye entero ("Miércoles 2: dos pagos, dos vencidos") y la leyenda de lo que aparece.
- **La agenda**: "Vencido" con "Pagar los N" (el lote de Por pagar), lo que viene por día partido por tu ingreso ("Antes de tu ingreso", "Desde tu ingreso del 15") y "Ya pagaste N" plegado. Otro mes: "Volver a hoy"; enero desde el día 1; noviembre con lo que quedó vencido.
- **El día es una hoja de taco**: el número grande, "Hoy" o "Ayer", Entra, Sale y Falta pagar, cada cosa con su estado y los saltos al día anterior y siguiente con algo. Un día vacío lleva a lo siguiente con fecha.
- **Sin nada con fecha**, Tino con su calendario y "Agregar un pago fijo"; un mes sin nada, "está despejado". Sale `htmlListasMes()` y su CSS.
- Pruebas: `agenda-telefono.test.js` (18), `agenda` y `gastos-cifras-vencimientos` al calendario nuevo; E2E `movil-mv2` con el bloque CYA.1. Unitarias 6657/6657, E2E 712/712 (2 saltadas) con `--workers=2`.

> Las entradas del 1 y el 2 de diciembre viven en [`changelog/2026-12.md`](changelog/2026-12.md) (rotaciones forzadas, AHO.4d y ENT.2).
