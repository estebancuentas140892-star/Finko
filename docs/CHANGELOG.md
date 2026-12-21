# Changelog - Finko Claude

> Revisado: 2026-12-21.

Formato basado en [Keep a Changelog](https://keepachangelog.com/es/1.0.0/).
Versiones en [Semantic Versioning](https://semver.org/lang/es/).

> Este archivo es la **memoria** del proyecto. Cuando una tarea/fase se cierra, se borra su tarjeta de [`BOARD.md`](BOARD.md) y se agrega aquí.
> Solo conserva el **mes corriente**; los meses anteriores viven en [`docs/changelog/`](changelog/).

---

## Mes corriente (2026-12)

### feat(niveles): Análisis sencillo para Principiante, con consejos · 2026-12-21

[ADR 266](DECISIONS/266-analisis-sencillo-para-principiante.md) (modifica el D7 del ADR 230); ficha [`contexto/niveles.md`](contexto/niveles.md). SW v1030. Pedido directo.

- Tres cifras que cuadran: te entró, salió (también cuotas y fijos pagados; la compra con tarjeta no) y te queda, o "Te faltó" en ámbar. "¿En qué se fue?" reparte lo mismo que suma Salió.
- "Fíjate en esto": hasta tres consejos de su mes (`consejosDelMes()`): salió más de lo que entró, lo que falta pagar no cabe, el ritmo del mes, más que el mes pasado, compras pequeñas, lo que más pesa, la tarjeta, sin ingresos o "Vas bien".
- Intermedio y Avanzado no cambian.

### feat(config): Ajustes, solo lo que sirve · 2026-12-21

[ADR 265](DECISIONS/265-ajustes-solo-lo-que-sirve.md) (retira el 229 D1-D2; extiende el 230); ficha [`contexto/configuracion.md`](contexto/configuracion.md). SW v1028. Pedido directo.

- Salen Apariencia (el tema tiene su botón arriba), "Tamaño de la letra" con su muestra "Tu dinero disponible hoy" y el bloque de atajos. Un `fk_letra` guardado se borra al arrancar.
- Centavos va en Tu perfil y, como Impuestos, solo desde Intermedio: `centavosActivos()` deja todo redondeado en Principiante sin cambiar el dato.
- Respaldo: guardar, restaurar y borrar. El CSV y el informe salen de Ajustes (el informe sigue en Análisis); el código del CSV queda sin botón.
- "Tus categorías" sale solo con alguna propia; Comparte Finko es un botón (sin hoja del sistema, copia el enlace); "Acerca de Finko" dice la versión con su número y trae "Buscar actualización".
- El interruptor de los atajos vive en la lista que abre "?", que se abre siempre.

### feat(documentos): Finko lee el extracto del banco · 2026-12-21

[ADR 264](DECISIONS/264-leer-el-extracto-del-banco.md) (saca HF.4d de NUBE.4 y extiende el 091 P4 a `IngresoPuntual`); ficha [`contexto/documentos.md`](contexto/documentos.md). SW v1027. Pedido directo.

- "Elegir imagen o PDF" reconoce el extracto: lista cada movimiento con su fecha, nombre corto, categoría y valor, y dice si todos cuadran con los saldos del banco.
- Vienen marcadas las compras, los costos y lo que entró; las cuotas, transferencias, ahorro y lo ya anotado (mismo valor, a un día o menos) no. "Agregar" no mueve el saldo de la cuenta y el aviso ofrece Deshacer.
- `filasDeTextoPdf()` conserva la `x` de cada trozo y el PDF con texto se lee hasta 40 páginas.
- Fuera: PDF con contraseña, Excel o CSV del banco, extracto de tarjeta de crédito y ajustar el saldo al del extracto.

### feat(gastos): el negocio, arriba en la factura del gasto · 2026-12-21

[ADR 263](DECISIONS/263-el-negocio-arriba-en-la-factura.md) (extiende el 258); fichas [`contexto/gastos-registro.md`](contexto/gastos-registro.md) y [`contexto/documentos.md`](contexto/documentos.md). SW v1026. Pedido directo.

- `Gasto.compra.negocio`: el recibo y el mensaje del banco lo llenan con el lugar; en el teléfono la nota ya no lo repite. Se corrige en "Datos de la factura" o tocando el nombre.
- Sin nota, el negocio es el nombre del gasto en las listas, los avisos de cuotas, la hormiga, los recurrentes, la categoría por comercio y el CSV.
- Fuera: lo dicho por voz sigue poniendo el lugar en la nota (va junto con quién); los gastos viejos no se tocan.

### refactor(config): Ajustes ya no pregunta cómo recibes tus ingresos · 2026-12-21

[ADR 262](DECISIONS/262-ajustes-sin-como-recibes-tus-ingresos.md) (cambia el 136 D2); ficha [`contexto/configuracion.md`](contexto/configuracion.md). SW v1025. Pedido directo.

- Tu perfil queda con el nombre. La situación laboral ya guardada no se borra al guardar el perfil y Renta la sigue usando.
- Sin situación guardada, el encuadre del veredicto de renta ya no manda a Ajustes: da el consejo genérico.

### feat(apartados): Reservas para lo que no tienes presente y suma mucho · 2026-12-21

[ADR 261](DECISIONS/261-reservas-para-lo-que-no-tienes-presente.md); ficha [`contexto/apartados.md`](contexto/apartados.md). SW v1024. Pedido directo.

- Una sola frase para Reservas en la ayuda, la sección, la casa de Ahorro y la tarjeta viva; ejemplos de aseo personal, ropa y regalos en lugar del SOAT.
- Plantillas: "Productos personales" es "Aseo personal"; entran "Aseo del hogar" y "Ropa y zapatos", y las tres van a la vista.

### fix(orientacion): la ayuda del (?) se desplaza y es más corta · 2026-12-21

[ADR 260](DECISIONS/260-la-ayuda-del-signo-cabe-y-se-lee-rapido.md) (cambia el 215 D2); ficha [`contexto/orientacion.md`](contexto/orientacion.md). SW v1023. Pedido directo.

- La hoja "¿Para qué sirve?" no se podía desplazar: `.modal` corta con `overflow: hidden` y `.para-que__body` no tenía scroll. Ahora el cuerpo se desplaza y no mueve la página de fondo.
- Textos de una o dos frases (140 letras como tope, antes hasta 330), "Bueno saber" de a lo sumo dos, sin "Lo verás también en" y sin las notas en las filas de Ahorro. El banner de escritorio (ADR 016) no cambia.
- Tests: la regla de hoja corta en `orientacion.test.js` (unitario) y un E2E a 320 x 480 que llega al pie de la hoja desplazando (falla sin el arreglo).

### feat(niveles): NIV.2c, Principiante con más ayuda y Avanzado con menos avisos · 2026-12-21

[ADR 230](DECISIONS/230-niveles-de-experiencia.md) D15 y D16; ficha [`contexto/niveles.md`](contexto/niveles.md). SW v1022. Pedido directo: los niveles como una escuela.

- Principiante: "Puedes gastar $X hasta fin de mes" en Inicio (`cuantoPuedesGastar()`, el motor de "Pagar los N" con el último día del mes como hoy). Con pagos mayores que el dinero, dice cuánto falta en vez de una cifra negativa.
- Principiante: en Deudas, qué deuda atender primero en una frase (`deudaPrimero()` traduce la recomendación del motor; dice lo mismo que la revisión de Intermedio).
- Avanzado: sin Gastos fantasma, sin "Finko revisó tus deudas" (queda "¿Cómo salir más rápido?") y sin el aviso "Tus suscripciones". Intermedio no cambia.
- Tests: 7 unitarios nuevos en `niveles-piezas`.

### feat(categorias): CAT.5, las categorías que Finko reconoce solo · 2026-12-21

[ADR 259](DECISIONS/259-las-categorias-que-finko-reconoce.md); ficha [`contexto/categorias.md`](contexto/categorias.md). SW v1021, schema v61.

- Día a día suma Tecnología (recargas = necesidad, apps = deseo) y subcategorías que caían en Otros: cigarrillo, SOAT, terapias, uniformes, pipeta, lavandería, cosas del bebé.
- Fijos suma Transporte escolar, Parqueadero, Ayuda a la familia y Donaciones; Donaciones es no esencial (Estilo de vida).
- Deudas suma Negocio y "Jefe o empresa". La natillera sale de Deudas (la deuda que ya la tiene la conserva) y entra a Metas como ahorro.
- Lo dicho reconoce las palabras nuevas (`_CATEGORIA_POR_PALABRA`, `_SUB_POR_PALABRA`, `_FIJO_POR_PALABRA`, `_RELACION`).
- Migración v61: una propia con el nombre de una nueva se une a la de Finko (`CATEGORIAS_NUEVAS_V61`).
- Tests: 10 unitarios nuevos (`categorias-nuevas`), 8 ajustados; 2 E2E ajustados (textos de deuda).

### feat(gastos): lo que sirve de la factura (hora, pagaste con, factura y NIT) · 2026-12-21

[ADR 258](DECISIONS/258-lo-que-sirve-de-la-factura.md); fichas [`contexto/gastos-registro.md`](contexto/gastos-registro.md) y [`contexto/documentos.md`](contexto/documentos.md). SW v1019. Sin migración: `Gasto.compra` es opcional.

- Solo cuatro datos y solo si existen; IVA, propina y productos siguen en el documento guardado.
- El cambio no se guarda: es `pagaste - monto` (`compraDelGasto()`, `horaDicha()` en `gastos/logic.js`).
- El recibo manda lo seguro en `data-compra-*`; el NIT, solo si cuadra con su dígito de verificación (`_compraDelRecibo()`).
- Al editar en el teléfono, vaciar las casillas borra `compra`; escritorio no la toca. "Repetir" no la copia.
- Tests: 6 unitarios nuevos y 2 ajustados (`gastos`, `gastos-telefono`, `documentos-logic`), 1 E2E nuevo (`gastos-registro`).

### feat(documentos): la cuenta que cambia cada mes deja su valor nuevo · 2026-12-21

[ADR 257](DECISIONS/257-la-cuenta-que-cambia-deja-su-valor-nuevo.md); ficha [`contexto/documentos.md`](contexto/documentos.md). SW v1018. Pagar la luz o el internet desde su factura dejaba el fijo con el valor viejo.

- "Pago de X" de una cuenta de Servicios públicos, Internet y TV o Celular dice "Antes $X, ahora $Y" y, al pagar, el fijo queda con el valor nuevo; un aviso trae "Deshacer".
- El arriendo y las suscripciones siguen igual: un pago distinto ahí suele ser un abono.
- Tests: 3 unitarios nuevos.

### style(documentos): escanear un recibo ya no ofrece pegar un mensaje · 2026-12-21

Ficha [`contexto/documentos.md`](contexto/documentos.md). SW v1017. El inicio del escáner repetía "Pegar un mensaje que te llegó", que ya tiene su entrada en Registrar y en la hoja de contarle a Finko. Ahora solo dice "Tomar foto" y "Elegir imagen o PDF".

- Tests: 1 unitario ajustado (`mensajes-banco.test.js`).

### fix(documentos): un solo formulario, y cambiar un dato cambia solo ese · 2026-12-21

[ADR 256](DECISIONS/256-un-solo-formulario-al-hablar.md); ficha [`contexto/documentos.md`](contexto/documentos.md). SW v1016. Cerrar la factura de lo dicho devolvía la colilla: la persona veía dos formularios.

- La colilla ya no vuelve. Lo que solo ella tenía (lo que dijiste, el aviso, "¿Va en otro lado?", "Decirlo otra vez") va en una franja bajo el título de la factura (`htmlFranjaDicho`, `_ponerFranja`).
- Con un aviso (ya lo anotaste, cuotas sin tarjeta) también se va directo a la factura, con el aviso en la franja.
- Cambiar de apartado desde la franja cierra esa factura y abre la otra. Cerrar la hoja de la voz suelta lo dicho (`_cancelar`): la franja guarda su copia.
- Factura del gasto (D3): cambiar el valor desde ella ya no vuelve a preguntar la categoría ni en qué fue (`corrige` en `gastos/telefono.js`).
- Tests: 1 unitario reescrito (`apartado.test.js`), 3 E2E reescritos y 1 nuevo (`dictado.test.js`, `dictado-apartados.test.js`).

### style(documentos): textos más cortos en la hoja de contarle a Finko · 2026-12-21

Ficha [`contexto/documentos.md`](contexto/documentos.md). SW v1015 (v1014 queda para la rama del ADR 254 bis de otro hilo). La invitación de cada apartado pasa a una frase ("Cuéntale cuánto gastaste, en qué y cuándo."); se va "Finko lo pone en su lugar y arma la colilla para que la revises". También se acortan la guía de pegar un mensaje, la nota del micrófono del teclado y dos avisos de permiso. El ejemplo del recuadro ("Toca Hablar y di, por ejemplo") se queda: se entiende bien.

- Tests: 1 unitario nuevo (la invitación cabe en 55 caracteres), 2 ajustados (`dictado.test.js`).

### feat(documentos): el mensaje de cualquier empresa · 2026-12-21

[ADR 255](DECISIONS/255-el-mensaje-de-cualquier-empresa.md); ficha [`contexto/documentos.md`](contexto/documentos.md). SW v1013. "Un mensaje del banco" no decía que un SMS de Claro o EPM también sirve.

- "Un mensaje que te llegó": de tu banco, Claro, EPM u otra empresa, en Registrar, el escáner y la hoja.
- `interpretarMensaje()` toma la empresa que manda el mensaje (`empresaDicha()`) como el lugar: "EPM te informa ... $187.450" da EPM.
- Tests: 3 unitarios nuevos, 2 ajustados; 2 E2E ajustados.

### feat(formularios): cada casilla dice para qué sirve · 2026-12-20

[ADR 254](DECISIONS/254-cada-casilla-dice-para-que-sirve.md) (cambia el 188 D3); fichas [`contexto/papel.md`](contexto/papel.md) y [`contexto/gastos-fijos.md`](contexto/gastos-fijos.md). SW v1012. Las casillas opcionales decían solo su nombre y "Se cobra solo a" no se entendía.

- `PARA_QUE_SIRVE` y `paraQueSirve()` (`core/constants.js`): una frase por casilla, debajo de su nombre mientras está vacía, en el papel, la factura y las fichas.
- "Débito automático" y "Se cobra solo a" pasan a "Pago automático", con "Activar pago automático" y "¿De qué cuenta se descuenta?". Lo que se cobra solo tiene el mismo interruptor, marcado "Sugerida".
- La fila activada dice "Se descuenta de Nequi"; la ficha apagada, "Desactivado. Actívalo si tu banco lo descuenta solo".
- Tests: 3 unitarios nuevos, 9 ajustados; 2 E2E ajustados.

### feat(documentos): Finko llena y la persona corrige · 2026-12-20

[ADR 253](DECISIONS/253-finko-llena-y-la-persona-corrige.md); ficha [`contexto/documentos.md`](contexto/documentos.md). SW v1011. Lo dicho de un ingreso fijo o una deuda nueva ya no deja casillas para llenar: sale con valores sensatos y la factura abre lista para corregir.

- `diaSinDecir()` (`documentos/apartado.js`): cada quincena es el 15 (y el 30); el sueldo y la pensión de cada mes, el 30; lo demás, hoy. Es la misma función que usa el gasto fijo dicho.
- Ingreso fijo sin tipo: Salario ("Sueldo"); sin cada cuánto: cada mes.
- Deuda con entidad: Libre inversión, cuota = lo que se debe entre las cuotas (12 si no se dijeron), día de hoy. Con persona: "Otro" y "Cuando pueda" si no se dijo cuota ni día.
- Tests: 4 unitarios nuevos y 1 cambiado (`apartado.test.js`), 1 E2E nuevo y 1 cambiado (`dictado-apartados.test.js`).
### feat(compromisos): PAU.1, pausar un gasto fijo sin fechas · 2026-12-20

[ADR 252](DECISIONS/252-pausar-un-fijo-sin-fechas.md) (supera el D9 del 236); ficha [`contexto/gastos-fijos.md`](contexto/gastos-fijos.md). SW v1010. Una suscripción no tiene fechas: el alta las pedía y pausar estaba plegado tras dos campos de fecha.

- El alta ya no ofrece "Primer pago" ni "Último pago". Editar no borra un `fechaFin` guardado (el formulario no trae el campo).
- La ficha: "Pausar" (desde hoy, sin fin) y "Ya no lo pago" (último pago ayer) en un toque; en pausa, "Reanudar" con el próximo pago. Las fechas, en "Programar con fechas".
- "Reanudar" también en la fila del grupo "En pausa"; la fila se apaga sin apagar el botón.
- Lo dicho sin día: "cada quincena" es el 15 y lo demás el día de hoy (`diaSinDecir`), así la factura abre sin preguntar.
- Tests: unitarios en `etapas-fijo-vista` y `apartado`; E2E en `etapas-fijo` y `dictado-apartados`. Salen los dos E2E del último pago en el alta.

### feat(entrada): el teclado de Finko en cada monto · 2026-12-20

[ADR 251](DECISIONS/251-el-teclado-de-finko-en-cada-monto.md); ficha [`contexto/entrada.md`](contexto/entrada.md). SW v1009. La revisión en el teléfono encontró montos fuera del motor de preguntas que abrían el teclado del celular y tapaban la casilla.

- `ui/teclado-flotante.js`: todo `input[data-miles]` sin teclado propio y todo `input[data-teclado-flotante]` abre una bandeja abajo con el mismo teclado, "Ocultar" y "Listo". La hoja se pega encima con la marca del ADR 115 (`data-teclado="finko"`).
- El valor y la tasa de un fijo en otra moneda escriben con coma (`data-teclado-flotante="decimal"`, la tasa con 4 decimales). El modo `decimal` lee los decimales del campo.
- Al cerrar con otro valor, el campo avisa `change`. Notas y referencias siguen con el teclado del teléfono (ADR 219 D4).
- Tests: 9 unitarios (`teclado-flotante.test.js`), 3 E2E (`teclado-flotante.test.js`).

### feat(config): Ajustes más simple, 13 bloques en vez de 19 · 2026-12-20

[ADR 250](DECISIONS/250-ajustes-mas-simple.md); ficha [`contexto/configuracion.md`](contexto/configuracion.md). SW v1008.

- Perfil y nivel, tema, letra y centavos, actualizar, instalar y atajos, y "Acerca de" con los valores al día van juntos: `_unir()` los cose sin tocar sus ids ni su cableado.
- El escritorio usa los mismos cuatro grupos que el teléfono (antes "La app" iba primero).
- "Acerca de" dejaba de ser cierto con la nube ("solo en este dispositivo", "no necesitas una cuenta") y repetía el salario mínimo: queda la versión y una frase cierta.
- El interruptor del tema dice "Tema claro": antes decía "Tema oscuro activo" estando apagado.

### fix(niveles): sin hueco donde estaba Inversión · 2026-12-20

[ADR 230](DECISIONS/230-niveles-de-experiencia.md) D12, ficha [niveles](contexto/niveles.md). En Principiante, las pestañas de Ahorro dejaban vacío el sitio de Inversión.
- El par que pierde una pestaña queda de una columna y crece la mitad (`:has(> .bloque-tabs__tab[hidden])`): Fondo, Reservas y Metas llenan el riel.
- Tests: 1 E2E nuevo (`niveles.test.js`, falla sin el arreglo). SW v1007.

### feat(documentos): DIC.5b, la factura del gasto dicho abre completa · 2026-12-20

[ADR 248](DECISIONS/248-de-lo-dicho-a-la-factura-en-un-paso.md) D3 (cambia el ADR 162 D2 solo en lo dicho), ficha [documentos](contexto/documentos.md). Al probar DIC.5, la factura abría en el precio o preguntando "¿Qué fue?" y necesidad o deseo.
- Finko saca de lo dicho la subcategoría y si fue necesidad o deseo; sin categoría, Otros. La factura abre en "revisar" aunque dudara del valor.
- Si "depende" y no se dijo, Finko supone: restaurante, domicilio, café de cafetería, maquillaje y regalos son deseo; lo demás, necesidad. Se ve en la pastilla del papel y se cambia con un toque.
- Tests: 4 unitarios en `dictado.test.js`, 2 E2E en `dictado.test.js`. SW v1006.

### a11y(transversal): la pantalla no se agranda con los dedos · 2026-12-20

[ADR 249](DECISIONS/249-la-pantalla-no-se-agranda-con-los-dedos.md), ficha [telefonos](contexto/telefonos.md). Personas mayores ampliaban la página sin querer y quedaba cortada.
- `touch-action: pan-x pan-y` en `<html>` quita pellizco y doble toque (Chrome Android, doble toque en iOS); `ui/sin-zoom.js` cancela los gestos de pellizco de Safari.
- El viewport conserva `maximum-scale=5`: iOS lo ignora y bajarlo falla en axe. La lupa del sistema y "Tu letra" siguen.
- Tests: 5 unitarios en `sin-zoom.test.js`. SW v1005.

### feat(documentos): DIC.5, de lo dicho a la factura en un paso · 2026-12-20

[ADR 248](DECISIONS/248-de-lo-dicho-a-la-factura-en-un-paso.md), ficha [documentos](contexto/documentos.md). Al probarlo, la colilla y la factura del formulario se sentían como dos formularios con los mismos datos.
- Lo dicho abre de una vez la factura del apartado (o "Pago de X"); ahí se cambia lo que haga falta y se guarda. Elegir otro apartado también abre su factura.
- La colilla se queda si hay un aviso (ya lo anotaste, cuotas sin tarjeta) y vuelve si la factura se cierra sin guardar, con "Decirlo otra vez" y "¿Va en otro lado?".
- La pregunta de necesidad o deseo del gasto sigue (ADR 162 D2): es un toque dentro de la factura.
- Tests: 2 unitarios ajustados en `apartado.test.js`; E2E nuevos y ajustados en `dictado.test.js` y `dictado-apartados.test.js`. SW v1004.

### fix(documentos): en Android, "Hablar" pide el permiso del micrófono · 2026-12-20

[ADR 242](DECISIONS/242-cuentale-a-finko.md), ficha [documentos](contexto/documentos.md). En Android el aviso seguía saliendo con `microphone=(self)` ya publicado.
- Si la voz responde `not-allowed`, Finko pide el micrófono con `getUserMedia` (Chrome sí muestra esa pregunta), lo suelta y vuelve a escuchar solo, una vez por toque.
- Cada causa con su aviso: permiso negado (dónde activarlo), permiso dado y voz negada igual (cerrar y abrir Finko), sin micrófono, y `start()` que falla ("Toca Hablar otra vez").
- Tests: 3 unitarios en `dictado.test.js`. SW v1003.

### fix(varios): PRU.1, lo que salió al probar en el iPhone lo publicado hoy · 2026-12-20

Prueba en un iPhone emulado de DIC.4, NIV.2, TRM.1, CUO.2 y ETP.2. Fichas [documentos](contexto/documentos.md), [gastos-fijos](contexto/gastos-fijos.md) y [configuracion](contexto/configuracion.md).
- El aviso "Instala Finko en tu celular" (Safari del iPhone, sin instalar) quedaba encima de las hojas y tapaba "Con una entidad" o "Seguir": con una hoja abierta se esconde.
- La factura de EPM o Claro dicha en Gastos ("pagué la factura de EPM") va al gasto fijo nuevo, como el escáner (ADR 245 D3); con ese fijo ya creado sigue siendo su pago.
- El alta de un fijo sin fecha de primer pago aceptaba un último pago antes del primer vencimiento y el fijo nunca vencía: ahora lo dice con la fecha del primero.
- Ajustes abierto mientras llega el dólar del día seguía mostrando el de ayer hasta volver a entrar: evento `indicadores:actualizados`.
- Tests: 2 unitarios y 3 E2E (`aviso-instalar-hoja.test.js`, `etapas-fijo.test.js`, `integraciones.test.js`). SW v1002.

### fix(documentos): "Hablar" ya usa el micrófono · 2026-12-20

[ADR 242](DECISIONS/242-cuentale-a-finko.md), ficha [documentos](contexto/documentos.md). "Hablar" respondía siempre "Tu teléfono no dejó usar el micrófono aquí".
- Causa: `Permissions-Policy` de `vercel.json` traía `microphone=()` desde la auditoría de mayo, cuando Finko no usaba el micrófono; el navegador negaba la API de voz con `not-allowed` sin preguntar.
- Ahora `microphone=(self)`: solo Finko puede pedirlo, ningún sitio incrustado. `SECURITY.md` lo dice.
- Tests: 1 unitario en `dictado.test.js` que lee `vercel.json`. SW v1001: el SW sirve la página guardada con sus cabeceras viejas, y solo al renovarse la pide otra vez con el permiso nuevo.

### feat(gastos): ETP.2, la pausa de cada año y el último pago al crear el fijo · 2026-12-20

[ADR 236](DECISIONS/236-gastos-fijos-por-etapas.md) D8 y D9, ficha [gastos-fijos](contexto/gastos-fijos.md). Lo que ETP.1 dejó pendiente.
- "Repetir cada año en estas fechas" en la ficha: la pausa guarda `cadaAnio` y el motor la lee cada año; puede cruzar el año.
- Reactivar o quitar una pausa de cada año deja sus veces pasadas como pausas de una sola vez, para que nada de años anteriores vuelva a vencer.
- "Último pago" en el alta del fijo ("¿Hasta cuándo lo pagas?"), con la regla de la ficha: no antes del primer pago.
- Tests: 13 unitarios (`etapas-fijo-anual.test.js`) y 2 E2E en `etapas-fijo.test.js`. SW v1000.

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
