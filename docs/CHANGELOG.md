# Changelog - Finko Claude

> Revisado: 2026-12-20.

Formato basado en [Keep a Changelog](https://keepachangelog.com/es/1.0.0/).
Versiones en [Semantic Versioning](https://semver.org/lang/es/).

> Este archivo es la **memoria** del proyecto. Cuando una tarea/fase se cierra, se borra su tarjeta de [`BOARD.md`](BOARD.md) y se agrega aquí.
> Solo conserva el **mes corriente**; los meses anteriores viven en [`docs/changelog/`](changelog/).

---

## Mes corriente (2026-12)

### feat(deudas): CUO.2, la cuota baja cuando terminas una compra · 2026-12-20

[ADR 247](DECISIONS/247-la-cuota-baja-cuando-terminas-una-compra.md), ficha [deudas](contexto/deudas.md). Cierra el pendiente del ADR 244: la cuota de la tarjeta subía con cada compra a cuotas y nunca bajaba.
- Al abrir (y al cambiar de mes con la app abierta), la parte de la compra pagada sale de `cuotaMensual` y el gasto guarda `cuotaTerminada`; con la marca, borrarla o editarla no resta dos veces.
- La primera vez (`config.cuotasAlDiaDesde`) solo baja lo que terminó desde el mes anterior: lo viejo pudo bajarse a mano.
- Aviso `cuota-terminada` en Novedades de Inicio por una semana, con lo que bajó y la cuota nueva.
- Tests: 14 unitarios y 2 E2E (`cuota-terminada.test.js` en los dos). SW v999.

### feat(niveles): NIV.2b, cada nivel con lo suyo · 2026-12-20

[ADR 230](DECISIONS/230-niveles-de-experiencia.md) D13 y D14, ficha [niveles](contexto/niveles.md). Pedido directo: que cada nivel vea lo que le sirve, y que a Avanzado no le repitan consejos.
- Principiante: sin el simulador de estrategias de Deudas ni su entrada; la leyenda de Gastos, la comparación con el mes anterior y el avance de una deuda en pesos.
- Avanzado: sin felicitaciones ni sugerencias en Límites, sin "lo recomendado es el 20 %" en Ahorro, sin el aviso del costo del avance, sin el aviso "Tus avances" en Inicio y sin la razón al pie de la tarjeta de reparto. Los hechos siguen para todos.
- Intermedio no cambia. Ajustes dice qué cambia en cada nivel.
- Tests: 3 unitarios nuevos (`niveles-piezas.test.js`). SW v998.

### fix(integraciones): TRM.1, el dólar de hoy es la TRM vigente · 2026-12-20

[ADR 246](DECISIONS/246-trm-vigente-de-la-superfinanciera.md), ficha [configuracion](contexto/configuracion.md). El domingo mostraba $3.459,43 (TRM del viernes 18) y la vigente era $3.445,69 (19 al 21 de dic): Frankfurter no trae la TRM del fin de semana.
- El dólar sale primero de datos.gov.co (`32sa-8pi3`, Superfinanciera), la fila con vigencia hasta hoy; Frankfurter queda de respaldo.
- La cotización guarda `hasta`: con vigencia que cubre hoy no se pide otra vez, y se lee "TRM del 19 de dic al 21 de dic".
- Tests: 7 unitarios (`trm-vigente.test.js`). SW v997.

### feat(niveles): NIV.2a, Principiante no ve Inversión · 2026-12-20

[ADR 230](DECISIONS/230-niveles-de-experiencia.md) D12, ficha [niveles](contexto/niveles.md). Pedido directo: quien elige Principiante seguía viendo Inversión.
- Pieza `ahorro-inversion` (Intermedio y Avanzado): fuera del sidebar, la pestaña de Ahorro, la hoja "¿Para qué sirve?" de Ahorro ("tres lugares") y los accesos a Inversión del asistente de distribución.
- Con una inversión ya anotada, Principiante la sigue viendo; `#inversion` y la lección de Aprende siguen abriendo (nada se bloquea, D2).
- `seOfreceLugar()` en `infra/nivel.js` y `data-pieza` sincronizado por `ui/piezas.js` en cada render y al cambiar de nivel.
- Tests: 7 unitarios (`niveles-piezas.test.js`). SW v996.
### feat(documentos): DIC.4, cada apartado con su forma · 2026-12-20

[ADR 245](DECISIONS/245-cada-apartado-con-su-forma.md), ficha [documentos](contexto/documentos.md). La hoja de la voz era igual en todas las secciones y el escáner ponía siempre "Registrar como gasto" primero.
- **Tres formas de contarlo:** "Hablar", "Escanear un recibo" y "Pegar un mensaje" (el del banco, que no estaba en esta hoja); "Escribir a mano" al final. "Revisar" sale: "Listo" aparece solo con texto escrito, porque la voz ya lee sola al terminar. El recuadro trae el ejemplo de cada sección.
- **Deudas pregunta primero** "¿Con quién es la deuda?" (entidad o persona) y Por pagar "¿Qué vas a agregar?"; lo dicho después ya es de ese tipo y "Escribir a mano" abre ese formulario.
- **El escáner pone primero lo de la sección:** en Fijos, y en Gastos con una cuenta de servicios o de una empresa como EPM o Claro, el gasto fijo (su pago o crearlo) va antes que "Registrar como gasto"; en Deudas, el abono.
- La fecha de la cuenta de Claro no cambia: el 1 es la fecha de factura; el fijo toma el 15 (pago oportuno) y el pago, la fecha de hoy (D4).
- Tests: 9 unitarios nuevos (`apartado.test.js`, `dictado.test.js`). SW v995.

### feat(documentos): DIC.3, Cuéntale a Finko en cada apartado · 2026-12-20

[ADR 243](DECISIONS/243-cuentale-a-finko-en-cada-apartado.md), ficha [documentos](contexto/documentos.md). Lo dicho solo terminaba en un gasto o un ingreso, y Fijos, Deudas e Ingresos no tenían la voz.
- **Finko decide el apartado** (`apartadoDelDictado()`, reglas en el teléfono): gasto, pago de un fijo que existe, abono, gasto fijo nuevo, deuda nueva (entidad o persona, cuota, día, cuotas), ingreso o ingreso fijo. La colilla dice dónde lo puso y "¿Va en otro lado?" ofrece los demás sin volver a dictar.
- **Termina en la factura de siempre:** el botón abre el formulario lleno; en el teléfono, en la primera pregunta sin respuesta o, con todo, en la factura (`data-preguntas-inicio="pendiente"`).
- **La voz es la puerta** de "Agregar" en Por pagar (y del central en Fijos y Deudas), con la pista de la pestaña; en Ingresos, "Cuéntaselo a Finko". "Escribir a mano" hace lo de antes.
- **El escáner** suma "Crear un gasto fijo con esto" (EPM queda en Servicios públicos, con el día del vencimiento).
- **La empresa que cobra** (D5, pedido aparte): "pagué la de Claro" va al pago del fijo que tiene Claro aunque se llame "Internet"; sin fijo, la colilla dice "Empresa: Claro" y el fijo nuevo abre con Claro elegido. La cuenta escaneada de COMCEL es Claro y ofrece "Es el pago de Internet (Claro)". "Claro que sí" no cuenta.
- Lo comprado a cuotas con tarjeta (nombrada, o la que hay) sigue en el gasto del ADR 244, no en una deuda nueva; sin tarjeta o con Sistecrédito, deuda "Compra a cuotas".
- Tests: 57 unitarios nuevos (`apartado.test.js`), 1 E2E nuevo (`dictado-apartados.test.js`); E2E que abrían Por pagar a mano pasan por "Escribir a mano". SW v994.

### fix(documentos): "Terminar" suelta el micrófono · 2026-12-20

[ADR 242](DECISIONS/242-cuentale-a-finko.md) D2, ficha [documentos](contexto/documentos.md). En el teléfono, "Terminar" llamaba `stop()` y esperaba `onend`; algunos navegadores no lo mandan y la escucha seguía con el botón en "Terminar".
- "Terminar" ya no espera al navegador: suelta el micrófono con `abort()` y lee lo que está en el recuadro. Un `onend` tardío no pinta nada encima.
- Tests: 2 unitarios (`dictado.test.js`). SW v993.

### feat(compromisos): CUO.1, compras a cuotas dichas a Finko y a la vista en la tarjeta · 2026-12-20

[ADR 244](DECISIONS/244-compras-a-cuotas-dichas-y-a-la-vista.md), fichas [deudas](contexto/deudas.md) y [documentos](contexto/documentos.md). Pagar a cuotas con la tarjeta ya existía (MC.16d); faltaban la voz y el "cuánto me falta".
- "Compré un televisor de 2 millones a 12 cuotas con la Visa": la colilla dice "Con" y "Cuotas", y el gasto abre con la tarjeta y las 12 cuotas marcadas. La tarjeta se elige solo si se nombró o si es la única; nunca por el lugar.
- La hoja de la tarjeta lista sus compras a cuotas: en qué cuota va, cuánto falta (sin intereses) y en qué mes termina. Solo lectura: la tarjeta sigue siendo una deuda (ADR 051 D2).
- `CUOTAS_COMPRA` suma 36 cuotas. `CSS.escape` de un número no lo encuentra happy-dom: el radio de las cuotas se busca por `value`.
- Tests: 17 unitarios (`compras-a-cuotas.test.js`). SW v992.

### feat(documentos): DIC.1b, la voz es la puerta del gasto nuevo · 2026-12-19

[ADR 242](DECISIONS/242-cuentale-a-finko.md) D4, ficha [documentos](contexto/documentos.md). En el teléfono, el botón central de Gastos abría el formulario a mano y "Cuéntale a Finko" no se veía.
- "Registrar gasto" (y el botón central en Gastos) y la teja "Gasto" de Registrar abren "dictar" (`gasto-elegir-forma`); debajo, "Escanear un recibo" y el enlace "Escribir a mano".
- Registrar pierde la fila "Cuéntale a Finko". Los accesos con un dato ya puesto (categoría, fecha, lo escaneado) siguen yendo al formulario.
- SW v990.

### perf(sw): PERF.17, una versión nueva baja solo lo que cambió · 2026-12-19

Ficha [transversal](contexto/transversal.md) (aviso de actualización), cifras en [`BASELINE.md`](../scripts/perf/BASELINE.md).
- **Antes:** cada versión nueva bajaba los 333 archivos del precache (8,5 MB) con `cache: 'reload'`, aunque cambiaran dos. Con varias versiones al día, el teléfono los bajaba varias veces.
- **Ahora:** `cache: 'no-cache'` pregunta igual al origen (nunca sirve una copia vieja), con la copia que ya tiene: medido al subir `CACHE_NAME` sin cambiar nada, 332 de 333 vuelven como 304 sin cuerpo; el archivo tocado vuelve 200.
- **Medido y descartado:** abrir el caché de la versión una vez en `fetch` (sin diferencia fuera del ruido) y sacar el sprite de íconos del HTML (2/3 del archivo, ~8 % del arranque a 4x, pero `<use>` externo tiene fallos conocidos en Safari con degradados).
- Tests: 1 unitario (`sw-precache.test.js`). SW v989.

### docs(documentos): IA pequeña sin internet, probada y descartada · 2026-12-19

[ADR 241](DECISIONS/241-leer-recibos-con-ia-abierta.md), sección nueva. Seis modelos abiertos que corren en el navegador (Florence-2, SmolVLM 256M y 500M, Granite Docling, LFM2.5-VL 450M, Qwen3.5 0,8B) sobre cuatro fotos reales: los que caben en el teléfono no aciertan ningún total; Qwen3.5 0,8B lee lo impreso pero pesa 700 MB y tarda minutos por foto en un iPhone. No se suma: sin internet sigue Tesseract. Sin cambios de código.

### feat(documentos): el consejo de cada opción del escáner · 2026-12-19

Ficha [documentos](contexto/documentos.md).
- **Inicio corto:** "¿Qué quieres que Finko lea?" y las tres opciones. Sale la frase "Finko lo lee aquí, en tu teléfono: no sale a ninguna parte", que dejó de ser cierta con la IA (LEC.8), y el consejo largo de la foto.
- **Un consejo por opción** (`CONSEJOS_ANTES`, `htmlAntesDeElegir()`): al tocar "Tomar foto" sale "Toma la foto lo más legible posible" con su botón "Abrir la cámara"; al tocar "Elegir imagen o PDF", que el PDF original se lee exacto y una foto de WhatsApp llega con menos calidad. "Pegar un mensaje del banco" pide el mensaje completo. Cada uno distinto.
- La cámara y los archivos se abren con el toque del botón del consejo (`escanear-abrir-entrada`), como exige el iPhone.
- Tests: 1 unitario más, 1 E2E ampliado. SW v988.

### feat(documentos): DIC.1, Cuéntale a Finko · 2026-12-19

[ADR 242](DECISIONS/242-cuentale-a-finko.md), ficha [documentos](contexto/documentos.md). "Cuéntale a Finko" en Registrar: la persona dice el gasto (con "Hablar" o el micrófono del teclado) y Finko arma la colilla para revisar.
- **Reglas, no IA:** `documentos/dictado.js` entiende montos dichos con palabras ("ciento veinte mil", "80 lucas", "un millón y medio"), fechas relativas ("anoche", "el lunes", nunca futuras), el lugar tras "en" y la categoría por palabras ("supermercado" es Mercado).
- **iPhone:** "Hablar" usa la API del navegador si responde; si no, la hoja manda al micrófono del teclado, que siempre funciona.
- Tests: 59 unitarios, 5 E2E. SW v987.

### test(documentos): LEC.6b, el corpus de facturas reales y lo que destapó · 2026-12-19

Ficha [documentos](contexto/documentos.md). 16 papeles reales (4 de la carpeta de pruebas y 12 de la web: tiquetes POS de D1, Éxito y Moto Atlantic, talonarios y recibos de caja a mano, una cuenta de cobro, facturas POS y electrónicas impresas) más 8 versiones malas (comprimida como por WhatsApp y girada), leídos con los dos lectores.
- **Resultado:** con IA, 21 de 21 totales y 16 de 17 fechas tras los arreglos (antes 18 de 20); la que falla está tapada por el esfero. Con Tesseract, 7 de 24 totales: pierde la línea grande y suelta del total ("$ 78.000" bajo "TOTAL A PAGAR:") y las columnas de un tiquete angosto.
- **Montos a mano** (`lector-pesos.js`): el apóstrofo de los millones ("1'000.000") y las rayas o signos que cierran la casilla ("$500.000-----", "80.060=").
- **Reglas** (`logic.js`): la fecha en casillas con "Día Mes Año" debajo; la "Fecha:" que sigue a la resolución de la DIAN pierde contra la de la compra; "Total imp." no es el total.
- **IA** (`leer-recibo.js`, falta desplegar): sin rayas de relleno ni casillas vacías (en un recibo de caja menor copiaba la raya hasta el tope de tokens), el rótulo en la línea de su casilla, cada número carácter por carácter sin tomar dígitos de otro (el NIT de la notaría) y el apóstrofo de los millones; la función quita las líneas de solo rayas y la tercera copia seguida.
- **Corpus:** `tests/unit/datos/lector-corpus.json` (28 textos, datos de personas cambiados por datos de prueba) y `documentos-corpus.test.js`. Un caso de Tesseract entra solo si hoy acierta: es un piso.
- Tests: 34 unitarios. SW v986.

### fix(documentos): el NIT de arriba que copia el del pie · 2026-12-19

Ficha [documentos](contexto/documentos.md). La IA transcribió "NIT: 19376915-2" arriba con los dígitos del NIT del programa al pie ("Fulano, NIT 19376915-7"); en el papel dice 13894355-2. `_nitDelLugar()`: si el NIT del lugar repite el número de un NIT más abajo, sale con "Revisa" aunque su dígito cuadre, para corregirlo en la colilla.
- Tests: 1 unitario. SW v985.

### feat(documentos): lo leído como colilla y cada dato se cambia · 2026-12-19

Ficha [documentos](contexto/documentos.md).
- **La colilla** (`.escaner__colilla`): el total arriba, grande, con la línea punteada, y debajo cada dato en su fila, como el recibo del formulario de gasto.
- **Cambiar un dato:** el lápiz cubre la fila; un toque abre su casilla con lo leído (monto con teclado numérico, fecha con calendario). "Listo" o Enter lo guarda, "Cancelar" o Escape lo deja. Vacío borra el dato; un monto o una fecha que no se entienden piden revisar.
- **Lo escrito manda** (`cambiarDato()` en `logic.js`): confianza alta, sin "Revisa", y la propuesta del gasto se vuelve a armar; en un mensaje del banco cambian el monto, la fecha y la nota. Cerrar la hoja después no pregunta "¿Salir sin guardar?".
- Se cambian: total, lugar o empresa, fecha, NIT, factura, subtotal, propina, entregado, cambio, pague hasta, referencia y los datos de un comprobante. El IVA, el medio de pago y la moneda no.
- Tests: 6 unitarios, 1 E2E. SW v984.

### fix(documentos): el talonario de papelería no tiene lugar · 2026-12-19

Ficha [documentos](contexto/documentos.md). Una línea hecha solo de palabras de talonario genérico ("FORMA", "MULTIUSOS", "CUENTA DE COBRO", "REMISIÓN", "PEDIDO", `_deTalonarioGenerico()`) no es el nombre del lugar. Si no hay otro, el lugar queda vacío para escribirlo.
- Tests: 1 unitario. SW v983.

### fix(documentos): el talonario con el número abajo y la marca del logo · 2026-12-19

Ficha [documentos](contexto/documentos.md).
- **El número** solo en la línea de abajo de "FACTURA DE VENTA" ("3777") se toma, con "Revisa".
- **La marca del logo:** una sola palabra en la primera línea ("QUIRUEQUIPOS_BD") manda sobre el nombre del dueño junto al NIT. El guion bajo pasa a espacio.
- **La IA** (`supabase/funciones/leer-recibo.js`): copia todos los bloques, también los pequeños y las columnas al lado del logo (dueño, NIT, régimen). Rige al desplegar la función.
- Tests: 1 unitario. SW v982.

### fix(documentos): el NIT del lugar y no el del programa · 2026-12-19

Ficha [documentos](contexto/documentos.md). Una factura trae el NIT del lugar arriba y el de quien hizo el programa al pie ("Facturación por computador ... Fulano, NIT ...").
- **El pie empieza** en la línea del programa (también "SISTEMA X v. 11" y "computad..." mal leído) o en la resolución de la DIAN después del total. Su NIT no se toma.
- **El rótulo dañado arriba** ("N1T.", "MIT."): antes del total se lee igual. Sin NIT legible arriba, no hay NIT.
- Tests: 1 unitario. SW v981.

### fix(documentos): el nombre propio del lugar · 2026-12-19

Ficha [documentos](contexto/documentos.md). Si la línea con palabra de tipo solo dice qué es el lugar ("Restaurante - Pescadería", `_soloTipoDeLugar()`) y justo encima hay un nombre corto sin palabra de tipo ("Cañaflecha"), gana el nombre. "NOTARÍA DÉCIMA" sigue ganando al nombre del dueño: DÉCIMA no es una palabra de tipo.
- Tests: 1 unitario. SW v980.

### fix(documentos): la fecha en las casillas DIA MES AÑO · 2026-12-19

Ficha [documentos](contexto/documentos.md). En un talonario la fecha va a mano en casillas bajo "DIA MES AÑO" ("02 08 23"): `_fechaEnCasillas()` la lee en la misma línea o en la de abajo, con año de 2 o 4 cifras, y también en orden AÑO MES DIA. Cuenta como fecha con rótulo. Una fecha imposible (31 de febrero) se descarta.
- Tests: 1 unitario. SW v979.

### fix(documentos): la notaría en el celular y copiar el texto leído · 2026-12-19

Ficha [documentos](contexto/documentos.md). El celular leyó "TOTAL 13,800" y "ENTREGADO 17,000" en un tiquete de 10.800 pagado con 12.000.
- **La base exenta** (`_totalConLaBaseExenta()`): sin IVA, la base exenta es el total. Si el total leído está a un dígito de ella, manda la base con "Revisa" y lo leído queda de alternativa.
- **Dos entregados distintos sin cambio impreso** ("Efectivo: 12,000" y "ENTREGADO: 17,000"): el menor que alcanza para el total, con "Revisa"; el cambio sale de la resta.
- **"Copiar el texto"** bajo el texto leído, en el resultado y en el documento guardado (`BOTON_COPIAR_TEXTO`, `infra/portapapeles.js`).
- Tests: 3 unitarios. SW v978.

### feat(nube): la IA lee sin cuenta y cualquiera crea su cuenta · 2026-12-19

[ADR 241](DECISIONS/241-leer-recibos-con-ia-abierta.md) y [ADR 096](DECISIONS/096-finko-en-la-nube-con-supabase.md), resoluciones del día. Fichas [nube](contexto/nube.md) y [documentos](contexto/documentos.md).
- **La IA sin registrarse:** sin cuenta, Finko crea y renueva sola una sesión anónima de Supabase solo para el lector (`fk_nube_lector`); no aparece en Ajustes ni sincroniza. `supabase/004` le niega la tabla `registros`.
- **Registro abierto:** el correo crea la cuenta si no existe; los textos de "solo invitados" cambian.
- **E2E:** Playwright resuelve el host de Supabase a 127.0.0.1, como Frankfurter: ningún test crea usuarios ni lee con IA de verdad.
- **Política de privacidad 4.6:** la foto sale con internet; re-aceptación pendiente de LEG.
- Falta en el panel: sesiones anónimas, registro, `004` y SMTP con Brevo. Tests: 4 unitarios nuevos, 2 E2E ajustados. SW v977.

### fix(documentos): lo impreso de un talonario escrito a mano · 2026-12-19

Ficha [documentos](contexto/documentos.md). Con una factura de restaurante con los montos a mano:
- **El número** del talonario ("FACTURA DE VENTA" y en la línea de abajo "No. 0309") se toma, con "Revisa".
- **El lugar:** entre varias líneas que dicen qué es el lugar, gana la que empieza con esa palabra ("Restaurante - Pescadería" y no "AÑA ; Pizzería", que trae un pedazo del logo). Sin comas ni comillas sueltas al final.
- **Lo escrito a mano** sigue sin leerse sin internet: se probó PaddleOCR y tampoco leyó el total; con internet lo lee la IA (LEC.8).
- Tests: 1 unitario. SW v976.

### feat(documentos): LEC.8, el aviso del lector propio · 2026-12-19

[ADR 241](DECISIONS/241-leer-recibos-con-ia-abierta.md) D1. Todo lo que lee Tesseract (foto o PDF escaneado) avisa que lo leyó el lector propio, aún en prueba, también sin sesión; con el motivo delante si no hubo internet o la IA no respondió. SW v975.

### feat(documentos): leer la foto por trozos y enderezada · 2026-12-19

Ficha [documentos](contexto/documentos.md). Medido con la foto de la notaría y 5 variantes (más chica, más grande, girada 2 grados a cada lado, recortada), contra el texto real del tiquete.
- **Por trozos** (`trozosParaLeer()`, `_ocrPorTrozos()`): un tiquete largo se lee en pedazos de unas 28 letras de alto, cortados en la fila más limpia. Leído entero, el QR, el CUFE y el esfero le desordenaban las líneas al lector y perdía el encabezado desteñido. Letras correctas: de 70 % a 83 % en promedio; el total bien en 5 de 6 (antes 2) y el lugar en 5 de 6 (antes 0). Mismo tiempo.
- **Sin mejora clara, no se aplicaron:** el canal verde en vez del gris, agrandar más la letra, umbral fijo, enderezar por perfil de filas y los modos de página 3 y 6. Sus diferencias caben en el ruido de una sola foto.
- **Lo que el texto nuevo destapó** (`logic.js`, `lector-pesos.js`): "NIT," con coma; el lugar con palabra de tipo ("NOTARÍA") gana al nombre del dueño antes del NIT; "Resnonsable de IVA - Act.Ec. 6710" no es un IVA; una fecha sin rótulo a más de un año es un año mal leído; lo entregado a un dígito del total más el cambio se corrige.
- **Cada trozo se endereza** (`inclinacion()`, `_enderezado()`): su inclinación se mide por proyección de filas en el centro del trozo, porque un papel doblado no tiene una sola. Con la foto girada 2 grados el lugar sale bien (antes no); en las 6 versiones, NOTARÍA DÉCIMA.
- **La fecha del tiquete** aunque la letra grande y el esfero la dañen ("ZOZ26/ 12/71. 11:55"): junto a su hora, el año es el de hoy si no sale limpio y un día imposible con 7 se prueba con 1. Siempre con "Revisa". 5 de 6 versiones con fecha (antes 3).
- **Lo entregado:** sin una resta que cuadre, "ENTREGADO" manda sobre "Efectivo".
- **Consejo antes de la foto** (`CONSEJO_FOTO`): derecho, con luz, llenando la foto, y mejor la original que la reenviada por WhatsApp.
- Tests: 7 unitarios. SW v974.

### feat(documentos): LEC.8, leer recibos con IA abierta cuando hay internet · 2026-12-19

[ADR 241](DECISIONS/241-leer-recibos-con-ia-abierta.md) (supera el D1 del 228 para fotos), ficha [documentos](contexto/documentos.md).
- **Cuándo:** solo foto, con internet y sesión de Finko. Sin eso, si falla o si tarda más de 25 s, lee Tesseract. Un PDF no sale del teléfono.
- **Aviso:** sin internet o si la IA falla, la hoja dice que leyó el lector del teléfono y que puede tener más errores. Sin sesión no se avisa (cuentas por invitación).
- **Modelo:** Qwen3.8-27B (abierto) en el plan gratuito de Groq, sin tarjeta: unos 60 recibos al día. Al pasar el cupo lee Tesseract. Devuelve texto, no campos: `logic.js` sigue siendo el único que interpreta.
- **Clave:** secreto de la Edge Function `leer-recibo` (`supabase/funciones/`). La función exige un token de sesión válido para que nadie más gaste el cupo.
- **Inactiva hasta publicar la función:** sin ella la llamada falla y lee Tesseract, como antes. SW v973.

### fix(documentos): la notaría en el PC y en el celular · 2026-12-19

Ficha [documentos](contexto/documentos.md). La misma factura daba otra cosa en el PC: ahí se escaneó la foto comprimida que llega por WhatsApp, no la original de la cámara, y el lector saca otro texto.
- **IVA:** "sxento iva" ya cuenta como exento, y un impuesto que iguala el total se descarta.
- **Moneda:** un "€" suelto (una C mal leída) no vuelve euros el recibo; hacen falta dos o la palabra.
- **Lo entregado:** con dos líneas (Efectivo y ENTREGADO) vale la que menos el cambio da el total. "CAMBID" es CAMBIO y "10, 800" es 10.800.
- **Lugar:** la palabra del tipo de lugar a la que le falta o le sobra una letra se devuelve ("OTARÍA" es NOTARÍA), con una lista de 26 palabras.
- **Fecha:** "2026/12/71 11:53" (el esfero vuelve 7 el 1) se lee como el 11, con "Revisa".
- Tests: 7 unitarios con el texto que leyeron el celular y el PC. SW v972.

### feat(informes): el PDF del informe con forma de extracto · 2026-12-18

[ADR 240](DECISIONS/240-el-pdf-del-informe-con-forma-de-extracto.md) (supera el D4 del 233), fichas [informes](contexto/informes.md) y [movimientos](contexto/movimientos.md). Pedido de Esteban: "que Finko tenga su propia versión de extractos" y "que se vea como un extracto hecho por un profesional"; aprobó la propuesta "Extracto de Finko".
- **Un solo PDF:** el de "Tu informe" se rediseña como extracto. Hoja 1: titular, "Empezaste con + Te entró - Te salió = Terminaste con" ("Hoy tienes" si el periodo pasa de hoy), curva del saldo total con su punto más bajo, cuatro indicadores, en qué se fue tu dinero (el 4x1000 aparte), tus cuentas y lo que viene. Después, los movimientos con Entró, Salió y Saldo total corrido, "Pasa a / Viene de la página N", tus deudas, "Cómo leer este informe" y el aviso.
- **Datos:** `informes/extracto.js` (puro, regla del ADR 143); `datosDelInforme` los entrega en `extracto`.
- **Generador:** `infra/pdf.js` gana rectángulos redondeados, línea punteada, polilínea con área y círculos. El logo va sobre la baldosa crema.
- **Movimientos:** cada divisor de mes suma "Informe en PDF" (`informe-pdf-mes`): el mes entero y todas las cuentas, sin mirar los filtros.
- Tests: `informes-extracto.test.js` (22), `informes.test.js` ajustado al diseño nuevo, `e2e/extracto.test.js` (3). SW v969.
- Falta probar la descarga en un iPhone real con la app instalada.

### feat(documentos): LEC.7, lo entregado y el cambio · 2026-12-18

[ADR 228](DECISIONS/228-lector-de-documentos-en-el-telefono.md) D11, fichas [documentos](contexto/documentos.md) y [mis-cuentas](contexto/mis-cuentas.md). Esteban eligió "gasto y cambio a donde elijas".
- **El lector** devuelve `entregado` y `cambio` como campos, solo en una compra, con los mismos rótulos que ya confirman el total con el efectivo (`_ROTULO_ENTREGADO`, `_ROTULO_CAMBIO`). Los dos impresos se confirman con el total; si no cuadran, "Revisa". Con uno solo, el otro sale del total.
- **La hoja** muestra "Entregaste" y "Cambio" y, con cambio y otra cuenta, la casilla "El cambio quedó en otra cuenta", desmarcada.
- **Marcada:** el gasto va por el total como siempre; al cerrar su hoja con un gasto nuevo, se abre "Transferir entre cuentas" con el cambio, la cuenta del gasto de origen, la nota "Cambio de <lugar>" y, con 3+ cuentas, el destino sin elegir. Si se cancela el gasto, no se ofrece nada.
- `abrir-transferencia` lee `data-monto`, `data-origen-id`, `data-nota` y `data-intro`; sin ellos, la hoja abre como antes.
- Tests: 11 unitarios en `documentos-cambio.test.js` y 1 E2E en `escaner.test.js`; el recibo de prueba de `documentos-logic` y `documentos-view` ya traía efectivo y cambio, y ahora los muestra. SW v968 (sobre el arreglo de la notaría, v967).

### fix(documentos): LEC, la factura de la notaría en foto · 2026-12-18

Ficha [documentos](contexto/documentos.md). Con la foto real de un tiquete de notaría, Finko propuso $109.800 (eran $10.800), "* Factur L E" como lugar, sin fecha y el NIT de quien hizo el programa de facturación.
- **El fondo moteado de la orilla** (la mesa que el recorte dejó) no se borraba: sus manchas son chicas para `trazosQueEstorban()`, fijaban el negro de cada franja y la tinta desteñida del encabezado quedaba gris. `fondoEnLaOrilla()` lo blanquea por franjas de dos letras de alto y vuelve a estirar.
- **El efectivo confirma o corrige el total:** lo entregado menos el cambio; si otra línea del recibo trae ese valor y el total leído no cuadra, manda esa cuenta con "Revisa" y lo leído queda de alternativa.
- **NIT:** no cuenta el del pie del programa ("Facturación por computador ..."). **Lugar:** no se toma una línea de "Factura" ni una de letras sueltas. **Fecha:** la que va con su hora gana sobre otras sin rótulo.
- Tests: 8 unitarios (la notaría como la leyó el lector en escritorio y en el teléfono, con nombres cambiados). Medido con esa foto; la del teléfono a resolución completa no se pudo repetir acá. SW v967.

### feat(config): MEJ.6, recordatorios en el calendario del teléfono · 2026-12-18

[ADR 237](DECISIONS/237-recordatorios-en-el-calendario-del-telefono.md), ficha [configuracion](contexto/configuracion.md). Pedido de Linay: recordatorios de pagos en el celular, también en iPhone.
- **"Llevar a mi calendario"** en Ajustes, Recordatorios, con o sin permiso de notificaciones: un `.ics` con un evento por vencimiento de los fijos y deudas del próximo año, hora y alarma elegidas (un día antes por defecto). Es el único aviso que suena con Finko cerrada.
- **Las fechas son las del Calendario** (`vencimientosDesde()`), sin `RRULE`. Fuera: deudas saldadas y fijos diarios.
- **Sin valor con el ojo o el candado** (como la notificación, ADR 144 D1).
- **iPhone:** el archivo sale por Compartir (Calendario o Archivos); en el resto se descarga. Sin notificaciones, Ajustes deja de decir "push" y en iPhone explica que hace falta agregarla a la pantalla de inicio.
- Tests: 17 unitarios y 2 E2E. Sin verificar en un iPhone ni un Android reales. SW v964.

### feat(gastos): ETP.1, gastos fijos por etapas · 2026-12-18

[ADR 236](DECISIONS/236-gastos-fijos-por-etapas.md), ficha [gastos-fijos](contexto/gastos-fijos.md). Pedido directo: el transporte escolar de enero a junio, Netflix un mes sin pagar, pausar y reactivar sin borrar el fijo.
- **Dos campos opcionales en el fijo, sin migración:** `fechaFin` y `pausas` (`hasta` null es "hasta que lo reactives"). El motor (`ocurrenciasEnMes`) los filtra junto al primer pago: el Calendario, lo vencido, los avisos y la distribución dejan de ver esos días sin cambios propios.
- **"Pausar o terminar" en la ficha del fijo:**
  - "Saltar el pago del X": una pausa de un día, el del próximo vencimiento.
  - "Reactivar ahora": la pausa de hoy termina ayer.
  - Plegado: pausar por fechas y "Último pago"; terminado, "Volver a pagarlo".
  - Las pausas programadas se listan con "Quitar", y cada cambio trae "Deshacer".
- **Por pagar:** el fijo en pausa o terminado va al grupo "En pausa", sin círculo, y no suma a lo que falta. Lo vencido antes de la pausa se sigue debiendo. `calcularCompromisoMensual` da 0 ese mes (suscripciones, Análisis, plan de deudas).
- **La X de la hoja** queda encima del papel al desplazar la ficha (como en la ficha de la meta).
- Tests: 23 unitarios (`etapas-fijo`, `etapas-fijo-vista`) y 2 E2E (`etapas-fijo`); `a11y-gastos` revisa la sección desplegada. SW v965 (v964 queda para PR 14).

### fix(tesoreria): MES.1, cada mes empieza limpio · 2026-12-18

[ADR 235](DECISIONS/235-cada-mes-empieza-limpio.md), ficha [mis-cuentas](contexto/mis-cuentas.md). En diciembre seguían a la vista los ingresos de noviembre.
- **"Tu ingreso" va por mes:** los ingresos de una vez de meses anteriores salen de Mis cuentas y quedan a un toque, "Ver meses anteriores en Movimientos", en los dos anchos. Lo fechado en un mes futuro se queda. Acota el ADR 098 D7.
- **El reloj del bloque Gastos ya no se queda en el mes viejo** (`infra/mes-bloque.js`): con la app abierta de un mes a otro, vuelve solo al mes corriente.
- **Al volver a la app en otro mes, se repinta todo** (`vigilarCambioDeMes`, sobre `visibilitychange` y `pageshow`), sin temporizador.
- Tests: 10 unitarios nuevos; se ajustaron 4 que daban por hecho una lista con todos los meses. SW v964.

### fix(tesoreria): OJO.2, el ojo de Mis cuentas tapa en el teléfono · 2026-12-18

[ADR 166](DECISIONS/166-un-ojo-por-seccion.md), ficha [mis-cuentas](contexto/mis-cuentas.md). Reportado desde un iPhone: el ojo se encendía y los saldos seguían a la vista.
- **Causa:** bajo 1024 px el ojo es el del encabezado (`bloque-saldo-visibilidad`), que guarda y llama a `renderAll()`. Mis cuentas no estaba en los renders registrados, así que la sección no se repintaba. Pasaba en cualquier teléfono, no solo iPhone; en escritorio el ojo del hero tiene su propia acción y funcionaba.
- **También tapa** "Reparte tus $X", el monto de cada grupo y la tarjeta del 4x1000 (lo que costó y los gastos que lo causan), que quedaban sin máscara aun con la sección repintada.
- Revisadas las demás secciones con ojo en el teléfono: repintan bien.
- Tests: 2 unitarios y 1 E2E a 393 px que falla sin el arreglo. SW v964.

### fix(documentos): MEJ.4b, el comercio de cualquier banco y la cuenta del banco que escribe · 2026-12-18

[ADR 231](DECISIONS/231-los-pagos-que-avisa-tu-banco.md) (nota "Con el primer mensaje real"), ficha [documentos](contexto/documentos.md). El primer mensaje real de Esteban (Banco de Bogotá, "...en AMAZON COM BOGOTA ¿Dudas? Llama a la Servilinea") dejaba "Lugar: No lo encontré" y el gasto salía de la cuenta con más saldo. Esteban pidió que sirva para todos los bancos.
- **Dónde termina el comercio:** `normalizarRotulo()` quita "¿?", así que el cierre se reconoce por sus palabras ("Dudas", "Inquietudes", "Info", "Llama", "fue aprobada", "ha sido"). Un candidato sin letras ("en 1234", la tarjeta) no cuenta y se busca en todo el mensaje ("compra en el comercio X por $...").
- **`_comercio()`** quita la pasarela antes del asterisco (PAYU, dLocal, Mercado Pago, PayPal, Wompi...), la ciudad que el datáfono pega al final (solo si queda un nombre) y le devuelve el punto a ".COM".
- **`cuentaDelMensaje()`:** la única cuenta activa del banco que escribe va en `data-cuenta-id` al gasto y al ingreso. Con dos cuentas de ese banco o con tarjeta de crédito, la elige la persona.
- Tests: 14 unitarios nuevos en `mensajes-banco.test.js` (el mensaje real, ocho plantillas de otros bancos, la ciudad sola, la cuenta y los dos formularios). En happy-dom `:checked` lee el atributo: las pruebas miran la propiedad. SW v964 (v962 en la rama; LEC.6a ya usaba v963).

### feat(informes): MEJ.5, tu informe en PDF y en Excel · 2026-12-18

[ADR 233](DECISIONS/233-informes-en-excel-y-pdf.md), ficha [informes](contexto/informes.md) (nueva). Etapa 5 de la nueva etapa de mejoras, punto 11 del pedido. Esteban aprobó "generador propio, sin librerías"; jsPDF queda como plan B y no hizo falta.
- **Dos puertas, una hoja:** la tarjeta "Tu informe" al final de Análisis (fuera de `#panel-analisis`, así se ve en los tres niveles) y "Descargar un informe", primera fila de "Más opciones" en Ajustes. La hoja pide periodo (cinco opciones, con "Elegir las fechas") y formato, y dice cuántos movimientos trae. No pide el PIN ni se abre en el perfil del niño.
- **El PDF va elegido de entrada** porque cualquier teléfono lo abre: carta, Helvetica en WinAnsi (lo que no existe se cambia: una flecha por ">", un emoji se quita), el isotipo arriba si el canvas lo puede pintar, tablas que siguen en otra página con sus encabezados y el aviso con "Página X de Y" en cada página.
- **El Excel** es un ZIP sin comprimir hecho a mano: seis hojas con encabezado fijo, filtros, fechas de Excel, pesos con formato y totales que son fórmulas con su valor ya calculado; el resumen lee los totales de las otras hojas.
- **Los saldos al inicio y al final** salen del saldo de hoy menos lo que pasó después (ADR 143 D1) y dicen "aproximado" si el periodo empieza antes del 2026-11-15.
- `filaParaExcel()` sale de `filasDelMesParaExcel()` para que el CSV del mes y el informe digan lo mismo; `descargarArchivo()` sale de `descargarCSV()`.
- Tests: 30 unitarios (`informes.test.js`: ZIP, libro, PDF y su tabla de referencias, periodos, saldos, deudas, la hoja y las dos descargas) y 9 E2E (PDF con logo, Excel, fechas, Ajustes y anchos de 320 a 430 px con letra al 130 %). `config.test.js` suma la fila. SW v961.

### feat(documentos): LEC.6a, leer documentos reales · 2026-12-18

[ADR 234](DECISIONS/234-leer-documentos-reales.md), ficha [documentos](contexto/documentos.md). Los primeros documentos reales de Esteban: una foto de notaría ilegible y dos cuentas en PDF que salían como contrato.
- **La foto se limpia antes de leer** (`imagen.js`, puro): recorte al papel, tinta por umbral local, se borran trazos, manchas y el fondo del borde, se aplana la luz y se agranda la letra chica. Un tiquete angosto se lee como una columna (PSM 4).
- **Cualquier cuenta, sin reglas por empresa:** el código de barras de pago (GS1-128) da total, fecha límite y referencia; sin él bastan dos clases de rótulos (pagar hasta, referencia, periodo, servicio). El total es el mayor "total a pagar" y un rótulo al final de su línea toma el valor de abajo.
- **Se muestra** el nombre conocido ("COMCEL S.A." es Claro) y la referencia corta que pide el banco, sin NIT ni líneas de consumo. Ninguna fecha límite adivinada; no se propone la de expedición.
- **Fechas** (`lector-pesos.js`, compartido con MEJ.4): se lee "Dic 15/26"; no cuentan las de la resolución DIAN, las de un periodo ni los meses de un histórico ("NOV/25 MAY/26").
- Tests: 25 unitarios y 2 E2E (una foto difícil sintética, una cuenta en PDF). Medido con 3 documentos reales que no entran al repo; la precisión sigue sin validar. SW v963.

### feat(documentos): LEC.5b, el documento unido al movimiento · 2026-12-18

[ADR 232](DECISIONS/232-guardar-documentos-en-el-telefono.md) D6 (Esteban eligió la casilla marcada por defecto), fichas [documentos](contexto/documentos.md), [gastos-registro](contexto/gastos-registro.md) y [calendario](contexto/calendario.md). Cierra la Etapa 5.
- **"Guardar también el documento en tu teléfono"**, marcada, sobre los botones que registran (gasto, abono a una deuda y pago de un fijo). Desmarcada, todo sigue como en LEC.4.
- **El id viaja en el botón:** al tocarlo, la hoja le pone `data-adjunto-id` antes de que `registrar-abrir` la cierre, y guarda el documento mientras el formulario abre. El gasto nuevo, cada parte del abono y cada gasto del pago del fijo guardan `adjuntoId` (sin migración: es opcional). Si no se pudo guardar, un aviso lo dice y el registro sigue (el gasto dirá que el documento no está).
- **Unir** espera a que el gasto exista (`state:change` de `gastos`): sin confirmar el formulario no hay gasto y el documento queda guardado solo, en "Tus documentos". Unido, su ficha suma la fila "Registrado" ("Mercado, $33.100").
- **"Ver el documento"** en la ficha del gasto del teléfono y en la hoja del detalle (también desde Movimientos) abre la hoja del escáner en ese documento. Si ya no está en este teléfono, lo dice.
- **Borrar el gasto** deja el documento suelto: se borra la próxima vez que se abre la hoja, no en el acto, para que "Deshacer" no lo pierda. Borrar el documento avisa que el gasto se queda sin él.
- Tests: 11 unitarios nuevos (el `adjuntoId` en el gasto, el abono y el fijo; "Ver el documento"; la casilla y "Registrado"; `fichasSueltas` y `vincularAdjunto`) y 2 E2E (registrar con la casilla, verlo desde Movimientos y deshacer; cancelar el gasto y registrar sin la casilla). E2E 969/971: la falla de `movil-mv2` es la de siempre; "sin crédito automático, Distribuir sigue acreditando el cobro" (`distribucion-credito-automatico`) falló con la suite entera y pasa 9 de 9 sola (lee el estado sin esperar el guardado de 200 ms). Con `main` (MEJ.4): unitarias 7306/7306 y E2E 978/979, solo falla `movil-mv2`. SW v960 (`main` iba en v959).

### feat(documentos): MEJ.4, los pagos que avisa tu banco · 2026-12-18

[ADR 231](DECISIONS/231-los-pagos-que-avisa-tu-banco.md) (saca "compartir texto" de NUBE.4, ADR 138 D2), ficha [documentos](contexto/documentos.md). Etapa 4 de la nueva etapa de mejoras: Esteban pidió "una IA gratuita" que viera los mensajes del banco, "de la forma que sea más fácil para el usuario". Una página web no puede leer SMS ni notificaciones, así que la persona pega o comparte el mensaje.
- **"Un mensaje del banco"** en Registrar y "Pegar un mensaje del banco" en la hoja del lector abren un campo para pegar; "Pegar lo que copiaste" aparece solo si el navegador deja leer el portapapeles. El texto no se guarda.
- **Reglas, no IA** (`documentos/mensajes.js`, puro): el verbo dice si el dinero salió o entró ("Recibiste" se mira primero), el monto con `$`, COP o USD, el comercio tras "en" o "a", fecha y hora, el medio (tarjeta, PSE, Bre-B, Nequi, Daviplata) y "rechazada" o "no aprobada", que no ofrece registrar.
- **La hoja** dice qué leyó y ofrece lo de siempre (gasto, abono, pago del fijo); si entró dinero, "Anotar como ingreso", que abre "Ingreso puntual" con monto, fecha y "De X". La categoría sale del último gasto con ese comercio o de una lista corta. Si ya hay un gasto igual ese día o el anterior, lo avisa y deja seguir.
- **"Compartir con Finko"** (Android, app instalada): `share_target` por GET con `fk_titulo`, `fk_texto` y `fk_url`. Se toma y se borra de la dirección como `?accion=` (ADR 144 D4) y espera los mismos gates.
- Tests: 30 unitarios (`mensajes-banco.test.js`: plantillas de bancos, rechazos, ingreso, duplicado, vista, camino entero y el share target) y 8 E2E (pegar y guardar, compartir por la dirección, mensaje sin pago y anchos de 320 a 430 px con letra al 130 %). `registrar-destinos` suma la fila. E2E 975/976. SW v959.

### feat(documentos): LEC.5a, guardar documentos en el teléfono · 2026-12-18

[ADR 232](DECISIONS/232-guardar-documentos-en-el-telefono.md) (desarrolla el D10 del 228), ficha [documentos](contexto/documentos.md). Primera rebanada de la Etapa 5; la segunda une el documento al movimiento.
- **"Guardar el documento"** en el resultado: principal cuando no hay nada que registrar (un contrato o pagaré, un documento sin total); "Solo guardar el documento" junto a registrar. Nunca toca `fk_v1`.
- **El almacén** es `infra/adjuntos.js`: IndexedDB `fk_adjuntos`, fichas (lo que se lista) y archivos aparte, escritos en una sola transacción. La foto va en JPEG de hasta 1600 px (si no aligera, queda la original) y el PDF tal cual, hasta 5 MB. De lo leído quedan el tipo y, sin dudas, el título, la fecha y el total; de un contrato, solo el texto.
- **"Tus documentos (N)"** en el inicio de la hoja: la lista y cada documento con su vista (`data:`, la CSP no cambia), sus datos, el texto, "Descargar" (enlace `blob:`) y "Borrar el documento" con confirmación.
- **"Borrar todos mis datos"** (Ajustes y "Olvidé mi PIN") espera a borrar la base antes de recargar. Los documentos no van al respaldo ni a la nube (ADR 232 D5).
- **ARCHITECTURE** vuelve bajo su techo (LEC.4 lo pasó por 96 bytes): el resumen repetido del ADN, ya desactualizado en la regla 12, cede al enlace a `CLAUDE.md`.
- Tests: 27 unitarios nuevos (`adjuntos.test.js`, la vista y el motor) y un E2E (guardar, listar, ver, descargar igual al original y borrar); la foto con la CSP de producción se guarda en JPEG y se descarga; la prueba de anchos suma la lista y el documento; "Borrar todos mis datos" comprueba que la base desaparece. E2E 967/969 (la falla de `movil-mv2` es la de siempre; el intermitente de `ahorro-inversion` falla igual en `main`, 1 de 16). SW v960.

### feat(documentos): LEC.4c, pagar un gasto fijo desde un recibo · 2026-12-18

[ADR 228](DECISIONS/228-lector-de-documentos-en-el-telefono.md) D9, fichas [documentos](contexto/documentos.md) y [calendario](contexto/calendario.md). Cierra la Etapa 4. Esteban eligió pagar con el valor del recibo (la otra opción era el valor guardado del fijo).
- **"Es el pago de un gasto fijo"** en el resultado, si hay alguno por pagar este mes (`destinosPagoFijo()`: en pesos, con algo que vence en el mes y sin el mes completo). "¿Qué gasto fijo pagaste con $X?" lista cada uno con su valor de siempre.
- **"Pago de X"** es la confirmación que el pago de un fijo no tenía: el valor del recibo en un campo que se corrige ("Revisa" si el total es dudoso), la fecha del pago y "Pagar $X". De ahí, `registrar-abrir` a "Marcar pagado": con varias cuentas, la hoja de la cuenta; con una, registra.
- **El fijo no cambia:** el pago lleva el valor del recibo y su fecha si es de este mes y no futura (si no, hoy); el valor guardado del fijo sigue igual. Los fijos en otra moneda no se ofrecen.
- Tests: 10 unitarios nuevos (la lista de fijos, los estados de la hoja y el camino entero con el valor corregido) y un E2E; la prueba de anchos (320 a 430 px) suma "Pago de X". E2E 950/952. SW v958 (main ya iba en v957 con MEJ.3).

### feat(config): MEJ.3, tu letra y tus categorías · 2026-12-17

[ADR 229](DECISIONS/229-tu-letra-y-tus-categorias.md) (completa el ADR 058), fichas [configuracion](contexto/configuracion.md) y [categorias](contexto/categorias.md). Etapa 3 de la nueva etapa de mejoras (puntos 12 y 13 del pedido).
- **Tamaño de la letra** (Ajustes, La app): Pequeño, Normal, Grande y Muy grande, con una muestra. Se guarda en `fk_letra` (como el tema, solo en este teléfono) y se aplica en `initShell()` antes de pintar. Multiplica la letra del sistema, pero crecer tiene tope de 20,8 px en la raíz: si el teléfono ya va al 130 %, Muy grande no la sube más y nada se sale.
- **Campos a 16 px como mínimo** en el teléfono (`max(16px, var(--fk-text-base))`): con Pequeño, iOS no hace zoom al tocar un campo. Las iniciales de banco en las tarjetas pasan de 15px fijos a `--fk-text-sm`.
- **Tus categorías** (Ajustes, Tus datos): lista de las tuyas con sus usos, "Nueva categoría" (nombre, sección e ícono) y una ficha para renombrar, cambiar el ícono, archivar o borrar. Renombrar lleva sus gastos, fijos y límite al nombre nuevo; la nube sube cada registro tocado sola.
- **Archivar** deja de ofrecerla en los formularios (también en el teléfono) sin tocar los registros; si editas uno que ya la tiene, sigue ahí. **Borrar** con usos pide a cuál pasarlos (nativas de la sección y tus otras activas); si el destino ya tenía límite, se queda ese. Todo con Deshacer.
- Las nativas no se renombran ni se esconden (alternativa rechazada en el ADR). El validador se muda a `infra/categorias-propias.js`, compartido por Gastos y Ajustes, con los mismos mensajes.
- Tests: 25 unitarios y 12 E2E (`letra-y-categorias.test.js`); `movil-mv2` sube el alto máximo de Ajustes en el teléfono de 1.500 a 1.600 px por las dos filas nuevas. SW v957.

### feat(niveles): NIV.1, niveles de experiencia y Análisis en Principiante · 2026-12-17

[ADR 230](DECISIONS/230-niveles-de-experiencia.md) (acota el ADR 003 en Avanzado, reabre la nota 1 del D3 del ADR 024), ficha nueva [niveles](contexto/niveles.md). Pedido directo de Esteban; aprobó la propuesta "Finko: niveles de experiencia" con sus cinco recomendaciones en una tarjeta.
- **Una tabla, un dato, un evento:** `infra/nivel.js` (`_PIEZAS` + `ve()`), `config.nivel` sin bump de schema (ausente = Intermedio, que es Finko de antes) y `nivel:cambio`. Una pieza fuera de la tabla se ve en todos los niveles.
- **Elegir:** paso nuevo del onboarding entre los documentos y la primera cuenta ("¿Cómo quieres usar Finko?"); sin elegir queda Principiante. En Ajustes, "Cómo ves Finko" (teléfono: "Tú y tu familia"; escritorio: "Tu cuenta"), lejos del grupo que edita MEJ.3.
- **Análisis en Principiante:** "tu mes en tres respuestas" (cuánto te entró, cuánto gastaste, en qué se fue), en pesos y sin porcentajes, igual en teléfono y escritorio. "Te quedan" solo con ingresos anotados. "Ver el análisis completo" abre el de siempre con una franja para volver; vale mientras sigas en Análisis.
- **Quien ya usaba Finko** sigue en Intermedio y Novedades (953, "Finko a tu medida") le cuenta que puede elegir. Avanzado ve por ahora lo de Intermedio y Ajustes lo dice.
- Tests: 25 unitarios (`niveles.test.js`) y 4 E2E (`niveles.test.js`); `smoke` y `primera-cuenta-e-ingresos` tocan el paso del nivel; `tino-bienvenida` suma la clave 953. SW v953.

### feat(documentos): LEC.4b, abonar a una deuda desde un recibo · 2026-12-17

[ADR 228](DECISIONS/228-lector-de-documentos-en-el-telefono.md) D9, ficha [documentos](contexto/documentos.md). Segunda parte de la Etapa 4.
- **"Es un abono a una deuda"** en el resultado, si hay alguna con saldo: "¿A qué deuda abonas $X?" con las deudas de `destinosAbono()` (la lista de la hoja Registrar) y "Volver" al resultado.
- **El abono** abre por `registrar-abrir` con el monto, la fecha y la nota del recibo (`renderFormAbono(deuda, recibo)`); el monto dice "El valor del recibo". Se guarda solo con "Abonar". Sin recibo, la cuota y hoy, como siempre.
- **Pago de un gasto fijo:** queda para LEC.4c. Hoy pagar un fijo usa su valor guardado y, con una sola cuenta, no pide confirmación; Esteban decide si el recibo paga con su propio valor.
- Tests: 4 unitarios nuevos (el abono con recibo, el selector de deudas y el camino entero) y un E2E. E2E 950/951. SW v954.

### feat(documentos): LEC.4a, registrar como gasto desde un recibo · 2026-12-17

[ADR 228](DECISIONS/228-lector-de-documentos-en-el-telefono.md) D9, fichas [documentos](contexto/documentos.md) y [gastos-registro](contexto/gastos-registro.md). Primera parte de la Etapa 4.
- **"Registrar como gasto"** en el resultado del escáner, con "nada se guarda hasta que confirmes". Viaja por `registrar-abrir` a `nuevo-gasto`: cierra el escáner y abre el gasto, sin que `documentos/` importe `gastos/`.
- **Qué se llena (`propuestaDeGasto`):** el total, la fecha (no una futura ni una dudosa), el lugar como nota (en una transferencia, el concepto o "Para...") y la categoría solo si el nombre del lugar la dice (droguería, supermercado, estación de servicio, restaurante, empresa de servicios). Sin total, en un contrato o en otra moneda no hay botón.
- **En el teléfono:** con el total confirmado y la categoría puesta, abre el papel listo para "Guardar gasto"; si el total pide revisar o falta la categoría, empieza por el monto ya escrito y sigue el camino de siempre.
- **En escritorio:** la fecha leída marca "Otra fecha". `_marcarFechaGasto()` reemplaza las mismas líneas de `_editarGasto()`.
- Tests: 14 unitarios nuevos (`propuestaDeGasto`, el gasto en el teléfono y `documentos-registrar-gasto.test.js` de punta a punta) y un E2E del PDF al gasto guardado. E2E 948/950. SW v953 (v952 es de MEJ.3).

### feat(documentos): LEC.3, el lector entiende el recibo · 2026-12-17

[ADR 228](DECISIONS/228-lector-de-documentos-en-el-telefono.md) D9, ficha [documentos](contexto/documentos.md). Etapa 3 del pedido de Esteban.
- **Qué encuentra:** total con hasta tres alternativas, subtotal, IVA o impoconsumo, propina, productos, fecha, hora, vencimiento, lugar, NIT, número de factura, referencia, medio de pago, moneda y CUFE. En una transferencia: para quién, desde, hacia, banco y concepto. En un contrato o pagaré solo el texto: no se interpretan cláusulas.
- **El total:** gana el rótulo más fuerte (TOTAL A PAGAR antes que TOTAL, y este antes que VALOR); subtotal, impuestos, cambio, efectivo, propina, saldo y precio por galón no compiten. Sube a confianza alta solo si cuadra con algo: subtotal más impuestos (y propina), la suma de los productos, el QR o el texto exacto de un PDF. Sin rótulo, propone el mayor monto con "Revisa".
- **No confunde con dinero** teléfonos, NIT, códigos ni años. El NIT pide revisar si su dígito no cuadra con el cálculo de la DIAN.
- **Nada se inventa:** lo que no aparece dice "No lo encontré"; una fecha futura o una moneda extranjera piden revisar. Nada se registra: eso es LEC.4.
- **`infra/lector-pesos.js`:** montos en formato colombiano y gringo (con la O por 0 y la l por 1 del OCR), fechas en números o con el mes en letras, horas y NIT. Puro y compartido: lo reusa MEJ.4.
- **Hoja:** el total arriba, los datos en filas, productos y texto plegados. `logic.js` llega con el motor, no al arrancar.
- Tests: 51 unitarios nuevos (`lector-pesos`, `documentos-logic` y la vista) y `escaner.test.js` comprueba total, lugar, fecha y productos con el PDF y con la foto. Las reglas se ajustaron con 7 recibos sintéticos leídos por el motor real; la precisión con recibos reales sigue sin validar (LEC.6). SW v951.

### feat(documentos): LEC.2, el lector de recibos en el teléfono, motor y hoja del escáner · 2026-12-17

[ADR 228](DECISIONS/228-lector-de-documentos-en-el-telefono.md), ficha nueva [documentos](contexto/documentos.md). Pedido directo de Esteban: escanear recibos y facturas con herramientas gratuitas, sin nube y sin registrar nada sin confirmación. LEC.1 fue la auditoría (informe con la arquitectura, sin cambios de código).
- **Entrada:** "Escanear un recibo" al final de la hoja Registrar, en su propia lista: la lógica de tejas de 0, 1 o varios destinos no cambia, pero la lista de etiquetas que ve la persona suma una fila (`registrar-destinos.test.js` actualizado).
- **Lectura:** foto o PDF. Un PDF con texto se lee con PDF.js sin OCR (exacto y rápido); uno escaneado o una foto pasa por la mejora de imagen con canvas y Tesseract en un worker. El QR de la factura electrónica se busca aparte. Esta rebanada muestra el texto leído; los campos llegan en LEC.3.
- **Sin frenar el arranque:** el motor se importa al abrir la hoja y las librerías (unos 3,6 MB la primera foto) al leer. No están en el precache: el service worker las guarda en `fk-lector-1`, que sobrevive a los cambios de versión.
- **CSP:** `script-src` suma `'wasm-unsafe-eval'`; sin ella Chromium no compila el WebAssembly del lector. `eval()` sigue bloqueado.
- **Trampa de las pruebas:** Vite reescribe `new URL('literal', import.meta.url)` y perdía la carpeta `vendor/`; `motor.js` pasa la base por una variable (`_AQUI`).
- **Legal:** licencias de terceros 1.5 (las cuatro librerías, Apache 2.0) y política de privacidad 4.6 (el documento se lee en el dispositivo), cambios menores.
- Tests: 39 unitarios nuevos en 4 archivos (imagen, motor, vista y huella de `vendor/`) y 10 E2E (`escaner.test.js`: abrir, PDF sin OCR, formato rechazado, foto con la CSP de producción, el lector sin conexión y la hoja a 320, 360, 375, 393 y 430 px). E2E 936/938: falla el deslizar de `movil-mv2.test.js`, igual que en `main`, y uno de `smoke.test.js` pasó al reintento. Precisión con recibos reales: sin validar. SW v950 (v949 queda para MEJ.2, en otra rama).

### feat(tesoreria): MEJ.2, primera cuenta e ingresos · 2026-12-17

[ADR 227](DECISIONS/227-primera-cuenta-e-ingresos.md) (acota el ADR 080 D2), fichas [mis-cuentas](contexto/mis-cuentas.md) e [inicio](contexto/inicio.md). Etapa 2 de la nueva etapa de mejoras; Esteban aprobó que el "+" ofrezca ingresos.
- **El "+" de Mis cuentas** (teléfono) suma "Dinero que entra": "Un ingreso" y "Un ingreso que se repite" abren los formularios de siempre. Sin cuentas no aparece. El botón se llama "Agregar una cuenta o un ingreso"; la barra de escritorio se nombra con su texto (`data-barra`), no con ese `aria-label`.
- **Primera cuenta al empezar:** tras los documentos, y sin cuentas, Tino pregunta dónde manejas tu dinero; "Lo hago después" queda pegado al pie. `cuenta:crear` acepta `{ tipo, nomina }`. Con "Cuenta de nómina", al guardarla se ofrece el salario y el ingreso fijo abre en "¿Cuánto recibes?" con tipo, nombre y cuenta puestos.
- **Tipos de ingreso:** `GRUPOS_INGRESO` con fijos, variables y adicionales; los 12 nombres de antes sin cambios (sin migración) y 5 nuevos. happy-dom no lee `select.value` dentro de `<optgroup>`: los unitarios miran el atributo y el E2E el valor real.
- **Ingreso repetido:** al guardar uno de una vez parecido (mismo tipo, a un 15 %) a un fijo que no ha llegado ese mes, pregunta "¿Es tu Salario de diciembre?"; con "Sí" lo une por `ingresoId` y Finko no lo vuelve a pedir.
- **Archivar cuenta:** sale del total y de los formularios, sus movimientos quedan, su cuota de manejo se apaga con ella. Deshacer en el aviso; "Cuentas archivadas" al pie de la lista las reactiva sin duplicar la exención del 4x1000. La confirmación nombra los ingresos y débitos que siguen unidos; no se mueven solos.
- Tests: 26 unitarios nuevos y 13 E2E (`primera-cuenta-e-ingresos.test.js`); se ajustan `smoke` (el paso nuevo del onboarding), `captura-guiada` (17 tejas), `detalle-fila` y `tesoreria` (la acción de archivar). SW v949.

### feat(config): MEJ.1, proteger tus datos y arrancar bien · 2026-12-17

[ADR 226](DECISIONS/226-proteger-y-arrancar-bien.md), fichas [configuracion](contexto/configuracion.md), [mis-cuentas](contexto/mis-cuentas.md) e [inicio](contexto/inicio.md). Etapa 1 de la nueva etapa de mejoras que pidió Esteban (auditoría y plan por etapas aprobados en una tarjeta de decisión).
- **Error corregido al probar de punta a punta:** borrar todo podía no borrar. Una tarea en segundo plano (el dólar del día, `guardarCotizacion`) llamaba a `save()` en los 800 ms previos a la recarga, el `pagehide` lo escribía y Finko volvía con todo. `borrarTodo()` y `restaurarBlob()` ahora sellan el guardado hasta la recarga; `loadData()` lo reabre.
- **Borrar todo:** la hoja cuenta lo que se va (`config/borrado.js`), el botón espera ELIMINAR, la casilla "Descargar un respaldo antes de borrar" viene marcada (si la descarga falla no se borra nada) y después el PIN. Con nube, dice que la copia de allá no se borra. `confirmar()` gana la opción `casilla`.
- **4x1000:** "¿Esta cuenta está exenta del 4x1000 (GMF)?" con "Sí, está exenta" y "No está exenta"; "marcada" sale de todos los textos. Dato y cálculo iguales.
- **Abrir en Inicio:** tras 30 minutos o más en segundo plano, Inicio arriba (solo teléfono, no con una hoja abierta ni escribiendo); tras el onboarding, sin foco y en 0. No se reprodujo un corrimiento al abrir en Chromium: si sigue en un teléfono real, hace falta modelo y pasos.
- **Comparte Finko** (`ui/compartir-finko.js`): la hoja del sistema o, sin ella, WhatsApp, Telegram, correo y copiar enlace. Comparte el enlace del origen y una frase fija, nunca datos tuyos. Ícono `i-compartir` en la biblioteca.
- "Archivar cuenta", previsto en esta etapa, pasa a MEJ.2 (necesita lista de archivadas y reactivar). Tests: 37 unitarios nuevos y 4 E2E (`proteger-y-compartir.test.js`). SW v948.

### feat(indicadores): IND.2b, la tasa de usura llega sola y la inflación sin API se descarta · 2026-12-17

[ADR 225](DECISIONS/225-inflacion-y-usura-al-dia.md) D6, fichas [configuracion](contexto/configuracion.md) y [deudas](contexto/deudas.md). El usuario pidió que lo que cambia lo mantengan las fuentes, no una carga a mano.
- **Fuente verificada:** datos.gov.co, conjunto TIBC de la Superintendencia Financiera (`pare-7x5i`): JSON, sin clave, CORS abierto, mensual. `leerUsuraDeTibc()` toma la fila de consumo y ordinario y da 1,5 veces el IBC en centésimas de punto (19,51 % da 29,27 %, no 29,26 %).
- **Fuente `datos`** en `fuentes.js` (8 s de espera, 10 pedidos por sesión), `connect-src` de `vercel.json` y el texto del interruptor de Ajustes. Política de privacidad 4.5 nueva (cambio menor).
- **Regla nueva del usuario (regla 12 de `CLAUDE.md`, ADR 225 D5):** primero se busca una API; un dato anual sin API va a mano en `constants.js`, uno más frecuente sin API no se implementa.
- **Inflación sin respaldo a mano:** datos.gov.co no tiene el IPC del país y los dos servicios del Banco de la República no se pudieron verificar (uno en mantenimiento, el otro sin certificado intermedio). `inflacionHoy()` devuelve solo la de la fuente (a lo sumo dos meses atrás) o `null`: sin ella no hay fila en Ajustes e Inversiones dice solo "Tu dinero crece X% al año.". `IPC_OBSERVADO_POR_ANIO`, `ipcObservadoVigente()` e `INFLACION_OBJETIVO` se borran de `constants.js` con sus 4 tests (confirmado por el usuario).
- Tests unitarios nuevos con la respuesta real del 2026-12-17, la nota de Inversiones con y sin inflación, y 1 E2E; los E2E mapean `www.datos.gov.co` a 127.0.0.1. SW v947.

### feat(indicadores): IND.2a, inflación y tasa de usura al día, la base sin la fuente · 2026-12-17

[ADR 225](DECISIONS/225-inflacion-y-usura-al-dia.md) (decide el 224 D4 y supera el 004), fichas [configuracion](contexto/configuracion.md), [deudas](contexto/deudas.md) e [inversion](contexto/inversion.md). El usuario aprobó reabrir el ADR 004: la usura vuelve con la cifra oficial tomada sola de la fuente y, si la fuente falla, sin aviso.
- **Por qué "a":** la sesión no tenía red hacia `www.datos.gov.co` ni el Banco de la República, así que no se pudo ver la respuesta real ni su CORS. Los adaptadores (`ADAPTADORES` en `infra/indicadores.js`) quedan en `null` y no sale ningún pedido nuevo. IND.2b los escribe (ADR 225 D6).
- **Inflación:** `inflacionHoy()` da la más reciente entre la de la fuente (`S.config.indicadores.inflacion`) y el cierre de diciembre de `constants.js`; Inversiones la lee al pintar, no al cargar el módulo.
- **Usura sin respaldo:** `usuraHoy()` solo devuelve una certificación vigente hoy; vencida o ausente, `null`. Sin ella no hay fila en Ajustes ni aviso.
- **Deuda con entidad:** `avisoTasaAlta()` recibe `usura` y avisa si la tasa la supera; el aviso ámbar se pinta también al abrir una deuda guardada.
- Regla 12 de `CLAUDE.md` y `OPERACION.md` sección 2: alta frecuencia solo con fuente que se consulte sola, nunca tabla a mano.
- 23 tests unitarios nuevos (`indicadores.test.js`, `compromisos.test.js`, `config.test.js`) y 2 E2E (`integraciones.test.js`). Sin migración. SW v945.

### feat(indicadores): IND.1, valores al día (dólar y salario mínimo) · 2026-12-17

[ADR 224](DECISIONS/224-valores-al-dia.md), fichas [configuracion](contexto/configuracion.md) y [mis-cuentas](contexto/mis-cuentas.md). El usuario pidió que lo que cambia con el tiempo se mantenga solo.
- **Dólar de hoy:** `infra/indicadores.js` (`actualizarIndicadores()` al abrir y al volver la conexión) pide la TRM del Banco de la República una vez al día, aunque no haya fijos en dólares, por `cotizaciones.js` y la puerta única (`fuentes.js`). `dolarHoy()` la lee.
- **Ajustes, "Valores al día"** (antes "Tasas de cambio"): el dólar de hoy con su fecha, el salario mínimo del año y el interruptor "Consultar estos valores en internet". En el teléfono, la fila dice el dólar o "Consultas apagadas". Política de privacidad 4.4, cambio menor.
- **Salario mínimo al día:** al abrir, un ingreso "Salario mínimo" con el monto exacto de un año anterior pasa al del año vigente (con o sin auxilio, por frecuencia) y lo avisa; el escrito a mano no se toca (`salarioMinimoAlDia`).
- Pendiente (ADR 224 D4): inflación y tasa de usura automáticas, que reabren el ADR 004; falta verificar la fuente.
- 10 tests unitarios nuevos (`indicadores.test.js`, `salario-al-dia.test.js`) y 1 E2E; `config.test.js` y `integraciones.test.js` cambian por diseño (el panel tiene dos `.config-info`; la sección se llama "Valores al día"). Los E2E no salen a Frankfurter (`--host-resolver-rules`). Sin migración. SW v944.

### feat(integraciones): INT.1, INT.2 y REC.2, una sola puerta a internet y recurrencias por concepto · 2026-12-17

[ADR 223](DECISIONS/223-integraciones-por-una-sola-puerta.md), fichas [gastos](contexto/gastos.md), [gastos-registro](contexto/gastos-registro.md) y [configuracion](contexto/configuracion.md). Primera etapa del informe de integraciones gratuitas (todo categoría A, costo cero).
- **INT.1:** `infra/fuentes.js` es la única puerta a datos externos. Registro `FUENTES` (hoy solo `tasas`, Frankfurter) con tiempo límite de 6 s, tope de 60 pedidos por sesión y pausa de 30 min tras 3 fallos seguidos; un 4xx no cuenta como fallo. Pedidos iguales en curso se comparten. Los contadores viven en memoria: no se guardan ni viajan con la nube. `infra/cotizaciones.js` deja su propio `fetch`.
- **INT.1:** Ajustes, "Tus datos", trae "Tasas de cambio" con "Consultar la tasa del día en internet" (`S.config.serviciosExternos`, encendido por defecto). Apagado, nada sale a la red y se usa lo guardado o lo escrito. Política de privacidad 4.4 y 5 (cambio menor).
- **INT.2:** `S.config.cotizaciones.historial` guarda las tasas de referencia que llegan, una por fecha y las últimas 90 por moneda (no las escritas a mano). `cotizacionEnFecha()` da la de un día pasado sin red; "Ya lo había pagado" de un fijo en otra moneda la usa para el vencimiento que salda. Una tasa de referencia que ya es la de hoy no se vuelve a pedir.
- **REC.2:** `detectarGastosRecurrentes()` reconoce el concepto (descripción o nota, sin tildes, números ni signos): dos conceptos distintos del mismo valor son dos sugerencias, y con el mismo concepto cada mes el valor puede variar 20 % ("Pagas unos $88.300 en Energía EPM cada mes"). No sugiere lo que ya es un fijo activo (`opciones.fijos`). La sugerencia nombra el concepto si lo hay.
- 28 tests unitarios nuevos (6944 a 6972) y 5 E2E (`integraciones.test.js`); `monedas.test.js` cambia dos expectativas por diseño (la regla de 12 horas con una tasa de ayer; el primer caso de REC.1 con `concepto` y `varia`). Sin migración. SW v943.

> Las entradas del 1 al 9 de diciembre, y las del 16, viven en [`changelog/2026-12.md`](changelog/2026-12.md) (rotaciones forzadas, AHO.4d, ENT.2, GUI.6c, IND.2a, LEC.4c, MEJ.5, OJO.2, el corpus del lector y PERF.17).
