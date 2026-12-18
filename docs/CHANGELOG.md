# Changelog - Finko Claude

> Revisado: 2026-12-18.

Formato basado en [Keep a Changelog](https://keepachangelog.com/es/1.0.0/).
Versiones en [Semantic Versioning](https://semver.org/lang/es/).

> Este archivo es la **memoria** del proyecto. Cuando una tarea/fase se cierra, se borra su tarjeta de [`BOARD.md`](BOARD.md) y se agrega aquí.
> Solo conserva el **mes corriente**; los meses anteriores viven en [`docs/changelog/`](changelog/).

---

## Mes corriente (2026-12)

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

### chore(repo): ORD.1, orden del repositorio · 2026-12-16

La app no cambia para quien la usa: se va solo código que ninguna pantalla cargaba. SW v942.
- **Guías para encontrar información:** [`README.md`](README.md) de docs (dónde buscar cada cosa, para personas), [`DECISIONS/README.md`](DECISIONS/README.md) (los 222 ADR con su estado, generado desde la línea `Estado` de cada uno) y [`changelog/README.md`](changelog/README.md) (qué fechas guarda cada archivo, porque `2026-11`, `-a`, `-b` y `-c` no van en orden).
- **Fuera por no usarse:** `netlify.toml` (la app se publica en Vercel y su CSP ya estaba atrasada), `scripts/sweep-em-dash.py` (la limpieza terminó; la compuerta 3 usa `grep`) y los `.gitkeep` de carpetas que ya tienen archivos.
- **Código sin consumidor, fuera:** `dominio/accesos/` (accesos rápidos de Inicio), `ui/bloque-inicio.js` (franja Hoy, Aprende, Tu progreso), `logros/view.js` y la vitrina y el nivel de `logros/logic.js`, `resumen/logic.js` (resumen semanal), más `contarUnidadesSabidas`, `contarSemanasActivas`, `posicionEnRuta`, `contarAvisosDeHoy` y `ACCESOS_INICIO`, que solo usaban ellos. Sus estilos salen de `aprende.css`, `atoms.css`, `config.css`, `domain.css` y `layout.css`, y sus 100 tests con ellos (7044 a 6944). Lo confirma un recorrido de imports desde `ui/bootstrap.js`. `S.config.accesosInicio` y `S.aprende.semanas` siguen en el estado: quitarlos pediría migración.

### feat(fijos): MON.1, gastos fijos en cualquier moneda · 2026-12-16

[ADR 222](DECISIONS/222-gastos-en-cualquier-moneda.md), ficha [gastos](contexto/gastos.md). Reemplaza la tasa escrita a mano de USD.2 (nunca llegó a producción).
- "¿Te lo cobran en otra moneda?" abre una lista con las 13 más usadas y todas las de Frankfurter (`infra/monedas.js`: nombre, símbolo y decimales salen de `Intl`). Al escribir el valor, la tasa del día llega sola: el dólar con la TRM del Banco de la República; el resto, la referencia de Frankfurter. Sin red, la última guardada o la que escribas.
- Las tasas viven en `S.config.cotizaciones` (`infra/cotizaciones.js`): una consulta por moneda cada 12 horas como mucho, con su fecha, su fuente y el aviso de desactualizada (más de 4 días). El cruce por el dólar solo con fechas a 3 días o menos, y se dice. Nunca se guarda una tasa en cero.
- Pagar abre "¿Cuánto te cobraron?" (`ui/cobro-moneda.js`): una tasa por moneda y lo estimado de cada fijo, que se corrige con lo que cobró el banco. El gasto guarda `monto` (lo real), `montoEstimado`, `moneda`, `montoOriginal`, `tasaCambio`, `tasaFecha`, `tasaIndirecta` y `periodo`; repartido entre cuentas, las partes suman exacto.
- Los campos `montoUSD` y `tasaUSD` de USD.1 y USD.2 pasan a `montoOriginal` y `tasaCambio` (con `moneda`, `tasaFecha`, `tasaFuente`, `tasaIndirecta`). Sin migración: no hay datos en producción con los de antes. CSP con `connect-src https://api.frankfurter.dev`; Política de privacidad 4.4 (cambio menor). SW v941.

### feat(config): CEN.1, "Mostrar centavos" · 2026-12-16

- Configuración trae "Mostrar centavos" (`S.config.centavos`, apagado por defecto; en el teléfono, la fila "Centavos"). Apagado, todo sigue redondeado. Encendido, `f()` dice los centavos solo si los hay ("$5.000,60"; lo redondo, "$5.000") y la lectura en palabras dice "con sesenta centavos".
- `miles()` y `desdeMiles()` (`infra/miles.js`) leen y escriben la coma con hasta dos decimales; el teclado de Finko cambia "000" por la coma. `miles()` de un número con decimales ya no junta sus dígitos ("5.001" en vez de "50.006").
- La mesada de los niños sigue en pesos enteros. Sin migración. [ADR 221](DECISIONS/221-mostrar-centavos.md). SW v940.

### feat(fijos): USD.2, la tasa del día en cada cobro en dólares · 2026-12-16

- Crear: "¿Cuánto pagas?" trae "¿Te lo cobran en dólares?"; la pregunta "¿Cuánto te cobran en dólares?" pide el valor y "¿A cómo está el dólar hoy?" (los dos con decimales) y dice la cuenta: "USD 50 × $4.000 = $200.000". "Es en pesos" vuelve. El campo oculto `moneda` (COP o USD) decide qué se valida; en pesos todo sigue igual. Sale de "Más opciones".
- Pagar un fijo en dólares abre "¿A cómo está el dólar hoy?" (`ui/tasa-dolar.js`) antes de la cuenta, con la última tasa puesta y los pesos a la vista. Pagar varios (el lote) pide una sola tasa para todos los fijos en dólares, que se puede cambiar. La tasa se pide solo al registrar un cobro, nunca al abrir la app, y sin internet.
- Cada pago guarda su `montoUSD`, `tasaUSD`, los pesos (`monto`) y el `periodo` que salda (`dolaresDelPago`, `infra/pago-compromiso.js`): un cobro nuevo con otra tasa no recalcula los de antes. La tasa del cobro queda como la que se propone la próxima vez. Reemplaza el ajuste de USD.1 (lo pagado entre el valor en dólares).
- `infra/dolares.js` reúne leer, convertir y escribir dólares y tasas. Sin migración: los fijos en pesos y los pagos de antes no cambian. SW v939.

### feat(fijos): USD.1, gastos fijos que se cobran en dólares · 2026-12-16

- "En dólares" en "Más opciones" del gasto fijo (en el teléfono, "Agrega si quieres", "¿Te lo cobran en dólares?"): el valor en dólares ("15,99") y a cuánto está el dólar. Con los dos, "¿Cuánto pagas?" dice los pesos.
- Al pagarlo, lo que de verdad te cobraron ajusta la tasa (lo pagado entre el valor en dólares) y los pesos del mes siguiente (`tasaDeCobroEnDolares`, `infra/pago-compromiso.js`). Solo con un período pagado de una vez; deshacer el pago no devuelve la tasa anterior.
- La ficha del fijo dice "En dólares: USD 15,99 a $4.000 el dólar". `montoUSD` y `tasaUSD` son opcionales en el fijo; `monto` sigue siendo los pesos y lo demás no cambia. Sin migración.
- Opción "tasa que tú ajustas" de las tres propuestas (las otras: la TRM automática, que pide un servicio externo, y pesos con margen). SW v938.

### feat(gastos): REC.1, Finko sugiere pasar a fijos lo que se repite · 2026-12-16

- En Día a día (teléfono, mes en curso, sin filtro) sale "¿Es un gasto fijo?" con Tino cuando un gasto se repite 3 veces o más con el mismo valor (5 % arriba o abajo) cada quincena (12 a 18 días) o cada mes (26 a 35), y sigue vivo.
- "Agregar a mis fijos" abre el gasto fijo con el valor, cada cuánto y el día del último pago (`porPagar:nuevo-fijo` por el bus); la equis ("No es un gasto fijo") la quita. Las dos guardan la clave en `S.config.recurrentesDescartados`, sin migración.
- `detectarGastosRecurrentes()` (`gastos/logic.js`) deja fuera los pagos de fijos y deudas, las compras con la tarjeta y las categorías internas. En escritorio no sale: `.sugerencia` solo tiene estilo bajo 1024 px. SW v937.

### style(identidad): TIN.1, Tino sin fondo en toda la app · 2026-12-16

- Tino deja su sol crema en todas las secciones y va como en el primer día de Gastos: el dibujo a lo ancho de su caja, más grande con el mismo tamaño pedido. `.tino-sol--libre` deja de existir como variante y se va el encaje a lo ancho (`encajeTinoSol`).
- Límites y Fijos pierden su caja de alto fijo; en Movimientos y Análisis a 320 px con la letra al 130 %, Tino baja a 44 px de ancho para que el botón siga sobre la barra.
- [ADR 220](DECISIONS/220-tino-sin-fondo.md), que cambia el ADR 127 D6 ("Sobre su sol"). SW v936.

### feat(ingresos): ING.1, el salario mínimo pregunta por el auxilio de transporte · 2026-12-16

- Con "Salario mínimo", la casilla "Recibo subsidio de transporte" pasa a ser la pregunta "¿Tu salario incluye el auxilio de transporte?" con "Sí, con auxilio" y "No, solo el salario"; la respuesta pone el monto por período (con el auxilio de 2026, $2.000.000 al mes).
- En el teléfono es una pregunta más del formulario guiado; antes la casilla quedaba fuera de las preguntas y no se veía.
- Al editar, la respuesta sale marcada si el monto guardado es el del salario con o sin auxilio (`conAuxilioDe`); antes la casilla abría siempre vacía. Sin cambio de schema.
- SW v935.

### feat(deudas): DEU.1, lo pagado de una deuda · 2026-12-16

- La hoja de una deuda dice "Llevas pagado $X de $Y en N pagos" con su barra, bajo "Te falta". El total es lo que falta más los abonos (o lo acreditado al crearla, si es mayor); las compras con la tarjeta no cuentan.
- "Cuotas que faltan" sale sola con la cuota y la tasa ("Unas 18 cuotas", "Con tu cuota y tu tasa") cuando no la escribiste; tocarla deja poner la exacta. Con entidad y sin tasa no se estima.
- `avanceDeDeuda()` (`logic/motor-deudas.js`) es la única cuenta: la barra "% pagado" del inventario también la lee y deja de sumar las compras con la tarjeta.
- Ficha [`contexto/deudas.md`](contexto/deudas.md). SW v934.

### feat(captura): GUI.5b, las letras en Gastos fijos · 2026-12-09

- "No está aquí" en "¿Qué empresa es?" escribe el nombre de la empresa o del servicio con las letras de Finko; elegir un logo las quita.
- "Crea tu categoría" escribe su nombre con las letras; sus íconos se deslizan encima del teclado.
- Con las letras, una pregunta alta se desliza entre su cabecera y el teclado; en 320 x 568 con la letra grande, la bandeja empieza abajo con el campo y el teclado enteros.
- El motor de preguntas aprende `data-letras-parte` y el evento `preguntas:letras`.
- [ADR 219](DECISIONS/219-captura-guiada.md) D7. Unitarias 6981/6981, E2E 904/904 (3 pruebas corregidas y repetidas aparte). SW v933.

### feat(captura): GUI.6c, Agregar cuenta entra al mismo progreso · 2026-12-09

- "¿Qué quieres agregar?" y "¿En qué banco está?" llevan la fila de paso del formulario; el formulario sigue contando desde ellos ("3 de 4") y "Anterior" en su primera pregunta vuelve a la hoja con la entidad marcada. Cierra GUI.6.
- "¿No está tu entidad?" abre en el formulario "¿Cómo se llama tu entidad?" con las letras de Finko.
- El motor de preguntas aprende `data-pasos-antes`, `data-pasos-fuera` y el evento `preguntas:antes`.
- [ADR 219](DECISIONS/219-captura-guiada.md) D8. Unitarias 6980/6980, E2E 901/901. SW v932.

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

> Las entradas del 1 al 5 de diciembre viven en [`changelog/2026-12.md`](changelog/2026-12.md) (rotaciones forzadas, AHO.4d, ENT.2, GUI.6c, IND.2a y LEC.4c).
