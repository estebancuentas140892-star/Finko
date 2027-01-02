# Índice de decisiones (ADR)

> Generado desde la primera línea y el campo **Estado** de cada ADR. Revisado: 2026-12-25.
> Para buscar por tema: `git grep -il "<tema>" docs/DECISIONS/`.

Un ADR explica **por qué** se decidió algo y qué alternativas se descartaron. No se reescribe: si una decisión cambia, se escribe uno nuevo que la supera y este índice cambia su estado.

**Estado** resume la línea `Estado` del archivo: *Vigente* (aceptada, aunque un ADR posterior pueda ajustar parte), *Superada*, *Revertida* o *Propuesta o parcial* (propuesta con partes ya aplicadas). Ante la duda, manda lo que dice el archivo.

| N.º | Decisión | Estado |
|---|---|---|
| 001 | [Sin build step en runtime](001-no-build-step.md) | Vigente (el 294 junta los archivos al publicar) |
| 002 | [Abono de deudas con selector de cuenta](002-abono-deudas.md) | Vigente (D3 cambiado por el 283: el interés no baja la deuda) |
| 003 | [Tono de voz neutral y profesional (refinamiento de la regla 11)](003-tono-neutral-profesional.md) | Vigente |
| 004 | [Eliminar la tasa de usura (refinamiento de la regla 12)](004-eliminar-tasa-usura.md) | Superada |
| 005 | [No desglozar IVA ni propina en el registro de gastos](005-no-desglose-iva-servicio.md) | Vigente |
| 006 | [Recomendación de estrategia de deudas basada en simulación](006-recomendacion-deudas-por-simulacion.md) | Vigente |
| 007 | [Apartados: dominio nuevo para gastos previsibles](007-dominio-apartados.md) | Vigente |
| 008 | [Mecánicas de hábito: resumen semanal sí, racha con castigo no](008-mecanicas-de-habito.md) | Vigente |
| 009 | [Múltiples tipos de ahorro: vista consolidada, no schema nuevo](009-consolidado-de-ahorro.md) | Vigente |
| 010 | [Simplificación de Análisis: jerarquía y colapsables](010-simplificacion-analisis.md) | Vigente |
| 011 | [Unificación del simulador de deudas](011-unificacion-simulador-deudas.md) | Vigente |
| 012 | [Auto-distribución de ingresos ("Distribuir mi ingreso")](012-auto-distribucion-ingresos.md) | Vigente |
| 013 | [Distribución "Automático inteligente" (a la medida de los datos)](013-distribucion-automatica-inteligente.md) | Vigente |
| 014 | [Taxonomía de categorías transversal (identidad por sección + categoría por contexto)](014-taxonomia-categorias-transversal.md) | Vigente |
| 015 | [Categorías de deuda: dos dimensiones (quién y qué)](015-categorias-de-deuda-dos-dimensiones.md) | Vigente |
| 016 | [Banner de propósito de sección (patrón "¿para qué sirve esto?")](016-banner-proposito-de-seccion.md) | Vigente |
| 017 | [Límites de gasto como centro de control de los 3 grupos financieros](017-limites-centro-de-control.md) | Vigente |
| 018 | ["Distribuir mi ingreso" como asistente guiado de 3 pasos](018-asistente-distribuir-ingreso.md) | Propuesta o parcial |
| 019 | [Límites de gasto con tratamiento asimétrico por rol](019-limites-por-rol.md) | Vigente |
| 020 | [El fondo de emergencia es un marcador de liquidez, no una caja con cuenta](020-fondo-marcador-de-liquidez.md) | Vigente |
| 021 | [Recordatorios de aporte: un evento de "día de ingreso" que lleva al asistente](021-recordatorio-dia-de-ingreso.md) | Vigente |
| 022 | [Vitrina de logros: card en Ajustes, no sección propia](022-vitrina-de-logros-en-ajustes.md) | Superada |
| 023 | [Lenguaje de iconografía propio (duotono + punto de valor)](023-lenguaje-de-iconografia-propio.md) | Vigente (en el teléfono, los apartados llevan su sello en Inicio: 309; las categorías, dibujos llenos: 319) |
| 024 | [Reorganización de la navegación móvil: botón "Registrar" central y hub "Ahorros"](024-reorganizacion-navegacion-movil.md) | Superada |
| 025 | [Logotipos oficiales de marca y tejas unificadas](025-logotipos-de-marca-y-tejas.md) | Vigente (en el teléfono, el 311 cambia D5) |
| 026 | [Biblioteca oficial de recursos gráficos (assets/svg/ como fuente de verdad)](026-biblioteca-de-recursos-graficos.md) | Vigente |
| 027 | [Logos de marca a color como excepción al monocromo (`data-fullcolor`)](027-logos-de-marca-a-color-excepcion-monocromo.md) | Vigente |
| 028 | [Inicio como centro de control financiero (arquitectura de información)](028-inicio-centro-de-control.md) | Vigente |
| 029 | [Catálogo de marcas por categoría (seleccionar en vez de escribir)](029-catalogo-de-marcas-por-categoria.md) | Vigente |
| 030 | [Persistencia: diferir la reescritura, salvaguarda de cuota, IndexedDB como dirección futura](030-persistencia-diferir-rewrite-salvaguarda-cuota.md) | Vigente |
| 031 | [Identidad de color por sección (dos capas: identidad + semántica)](031-identidad-de-color-por-seccion.md) | Vigente |
| 032 | [Logros v2: niveles progresivos, niveles de usuario y regla anti-gaming](032-logros-v2-niveles-y-habitos.md) | Vigente |
| 033 | [Dirección Visual premium (superficie, riqueza visual y movimiento)](033-direccion-visual-premium.md) | Propuesta o parcial |
| 034 | [Inicio v2: revisión del ADR 028 (dashboard como pantalla de decisión)](034-inicio-v2.md) | Vigente (en el teléfono, el detalle por cuenta del D4 sale con el 304) |
| 035 | [Mis cuentas v2 (rediseño de la pantalla de Tesorería)](035-mis-cuentas-v2.md) | Vigente |
| 036 | [Deudas v2 (rediseño visual de la sección Deudas)](036-deudas-v2-visual.md) | Vigente |
| 037 | [Calendario v2 (rediseño visual de la sección Calendario)](037-calendario-v2-visual.md) | Vigente |
| 038 | [Análisis v2 (rediseño visual del panel de Análisis)](038-analisis-v2-visual.md) | Vigente |
| 039 | [Gastos v2 (rediseño visual de la sección Gastos)](039-gastos-v2-visual.md) | Vigente |
| 040 | [Navegación v2: menú "Más" agrupado como sheet, marca en el sidebar y pastilla "Registrar"](040-navegacion-v2-visual.md) | Vigente |
| 041 | [Motor de vencimientos y aportes recomendados + Distribución v2](041-motor-vencimientos-y-distribucion-v2.md) | Vigente |
| 042 | [Formularios v2 (lenguaje de captura compartido)](042-formularios-v2-visual.md) | Vigente |
| 043 | [Sincronización multidispositivo y cuentas de usuario](043-sincronizacion-multidispositivo-y-cuentas.md) | Superada |
| 044 | [Motor único de sugerencia por categoría](044-motor-unico-de-sugerencia-por-categoria.md) | Vigente |
| 045 | [Base de cálculo del dinero disponible para límites](045-base-de-calculo-del-disponible-para-limites.md) | Vigente |
| 046 | [Análisis interpreta: criterio de permanencia y lenguaje](046-analisis-interpreta-criterio-y-lenguaje.md) | Vigente |
| 047 | [Me deben v2: intereses acumulados, historial de abonos y confianza](047-me-deben-v2-intereses-e-historial.md) | Vigente |
| 048 | [Metas v2: subcategorías inteligentes y plan de aportes generado](048-metas-v2-subcategorias-y-plan-de-aportes.md) | Vigente |
| 049 | [Fondo de emergencia v2: aporte por distribución y rediseño educativo](049-fondo-de-emergencia-v2.md) | Vigente |
| 050 | [Perfil fiscal: ubicación bajo demanda y framing de la obligación de declarar](050-perfil-fiscal-ubicacion-y-framing.md) | Vigente |
| 051 | [Tarjeta de crédito como producto integrado (cuentas y deudas)](051-tarjeta-de-credito-producto-integrado.md) | Vigente |
| 052 | [Pagos y créditos automáticos (débito automático simulado)](052-pagos-automaticos.md) | Vigente |
| 053 | [Invariante de patrimonio: cuándo un monto puede sumarse a activos](053-invariante-de-patrimonio.md) | Vigente |
| 054 | [El acento de marca no mide magnitudes de gasto](054-el-acento-no-mide-gasto.md) | Vigente |
| 055 | [El cuerpo de los colapsables de Análisis entra al lenguaje v2](055-cuerpo-de-los-colapsables-de-analisis.md) | Vigente |
| 056 | [Ahorro es una pantalla, no un encabezado repetido](056-la-casa-de-ahorro.md) | Vigente |
| 057 | [Inicio en escritorio: el reparto se decide por ancho, no por dispositivo](057-inicio-en-escritorio.md) | Vigente |
| 058 | [Categorías personalizadas globales: la sección es un campo, no una colección](058-categorias-personalizadas-globales.md) | Vigente |
| 059 | [Interfaz de escritorio: el chrome se decide para el escritorio](059-interfaz-de-escritorio.md) | Vigente |
| 060 | [ADN 10 permite una lectura pura cross-domain; prohíbe importar el index.js de otro dominio](060-lectura-cross-domain-de-solo-lectura.md) | Vigente |
| 061 | [La educación va delante de repartir, pero no cobra un paso](061-educacion-antes-de-repartir.md) | Vigente |
| 062 | [El toast con consecuencia se generaliza a Abono y Aporte](062-toast-de-consecuencia-en-abono-y-aporte.md) | Vigente |
| 063 | [El candado de acceso es una pantalla de privacidad, no cifrado](063-candado-de-acceso-local.md) | Vigente |
| 064 | [La estructura de dos niveles se decide una sola vez](064-estructura-de-dos-niveles.md) | Vigente |
| 065 | [Ahorro en la barra inferior, Calendario en "Más"](065-ahorro-en-la-barra-inferior.md) | Vigente |
| 066 | [Motor único de avisos: sin push, sin fondo, un solo recolector](066-motor-unico-de-avisos.md) | Vigente |
| 067 | [La biometria si es viable en PWA y aun asi no entra](067-biometria-descartada-como-desbloqueo.md) | Vigente |
| 068 | [PERF.5 sale del tablero: la migración a IndexedDB se acota y sus disparadores se vuelven verificables](068-perf5-sale-del-tablero-disparadores-verificables.md) | Vigente |
| 069 | [El bloque Gastos en la barra móvil](069-bloque-gastos-en-la-barra-movil.md) | Vigente |
| 070 | [Inicio como centro de atención en escritorio](070-inicio-centro-de-atencion-en-escritorio.md) | Vigente |
| 071 | [Calendario como mapa del mes en escritorio](071-calendario-como-mapa-del-mes-en-escritorio.md) | Vigente |
| 072 | [Gastos en escritorio: cabecera de banda y fila que dice de dónde salió el dinero](072-gastos-cabecera-de-banda-y-fila-con-cuenta.md) | Vigente |
| 073 | [Deudas en escritorio: el inventario manda y la herramienta se queda a la vista](073-deudas-inventario-con-su-herramienta-al-lado.md) | Vigente |
| 074 | [Me deben adopta la anatomía que Finko ya escribió para Deudas](074-me-deben-adopta-la-anatomia-de-deudas.md) | Vigente |
| 075 | [Mis cuentas: sus dos trabajos, uno en cada columna](075-mis-cuentas-dos-trabajos-a-la-vista.md) | Vigente |
| 076 | [Movimientos: un libro mayor con sus filtros al lado](076-movimientos-libro-mayor-con-sus-filtros-al-lado.md) | Vigente |
| 077 | [Límites de gasto: los tres grupos a la vista, sin romper la contención](077-limites-de-gasto-tres-grupos-a-la-vista.md) | Vigente |
| 078 | [Análisis en dos filas de dos, y una sparkline que no se deforma](078-analisis-en-dos-filas-de-dos.md) | Vigente |
| 079 | [El armazón de escritorio: una identidad, un primario, una navegación fija](079-armazon-de-escritorio-una-identidad-un-primario-una-navegacion.md) | Vigente |
| 080 | [Mis cuentas: un primario, lo informativo al pie y la salida prefiltrada](080-mis-cuentas-un-primario-y-lo-informativo-al-pie.md) | Vigente |
| 081 | [Calendario: la forma del mes, entradas incluidas](081-calendario-la-forma-del-mes-entradas-incluidas.md) | Vigente |
| 082 | [Metas: cabeza, orden y un final que pesa poco](082-metas-cabeza-orden-y-un-final-que-pesa-poco.md) | Vigente |
| 083 | [Reservas: el orden que el dominio ya tenía escrito](083-reservas-el-orden-que-el-dominio-ya-tenia-escrito.md) | Vigente |
| 084 | [Fondo: el compromiso del período, en la primera pantalla](084-fondo-el-compromiso-del-periodo-en-la-primera-pantalla.md) | Vigente |
| 085 | [Límites: la lente contiene límites](085-limites-la-lente-contiene-limites.md) | Vigente |
| 086 | [Inversión: la etapa se nombra y el consejo es el botón](086-inversion-la-etapa-se-nombra-y-el-consejo-es-el-boton.md) | Vigente |
| 087 | [Inicio en móvil también avisa, y no resume](087-inicio-en-movil-tambien-avisa-y-no-resume.md) | Vigente |
| 088 | [Me deben: urgencia de cobro en la lista, dirección con forma en Inicio](088-me-deben-urgencia-de-cobro-y-direccion-con-forma.md) | Vigente |
| 089 | [Movimientos: la quinta fuente, el rango plegado y dos puertas nuevas](089-movimientos-la-quinta-fuente-y-cuatro-puertas.md) | Vigente |
| 090 | [Análisis: la salida prefiltrada, y los cinco veredictos de la ficha](090-analisis-cada-bloque-declara-su-alcance.md) | Vigente |
| 091 | [Un hecho financiero se informa una sola vez: triaje de la iniciativa HF](091-un-hecho-financiero-se-informa-una-vez.md) | Propuesta o parcial |
| 092 | [Aprende y aplícalo: la capa de aprendizaje del adulto](092-aprende-y-aplicalo-la-capa-de-aprendizaje.md) | Propuesta o parcial |
| 093 | [Perfiles en el mismo dispositivo y el modo niño](093-perfiles-en-el-dispositivo-y-modo-nino.md) | Propuesta o parcial |
| 094 | [Tino, el guatín: el personaje del perfil niño](094-tino-el-guatin.md) | Vigente |
| 095 | [Tino en el sprite: peso, colores por rol y tema oscuro](095-tino-en-el-sprite.md) | Vigente |
| 096 | [Finko en la nube con Supabase: cuentas, sincronización y familia](096-finko-en-la-nube-con-supabase.md) | Vigente |
| 097 | [Una versión nueva se anuncia con un botón, no recarga sola](097-version-nueva-con-boton.md) | Vigente |
| 098 | [Finko móvil 2, primera entrega: volver con memoria, filas de una línea y la primera pantalla para lo que importa](098-finko-movil-2-primera-entrega.md) | Vigente |
| 099 | [Inicio móvil, segunda vuelta: lo de hoy en una lista que cuadra, lo de la semana debajo y el perfil en el avatar](099-inicio-movil-hoy-en-una-lista.md) | Vigente |
| 100 | [El niño empieza solo: Finko pregunta quién lo va a usar](100-el-nino-empieza-solo.md) | Vigente |
| 101 | [Finko del adulto ayuda a decidir; no enseña con lecciones](101-finko-del-adulto-decide-no-ensena.md) | Vigente |
| 102 | [Las fechas dicen el año solo si no es el de hoy](102-fechas-con-el-ano-solo-si-no-es-el-de-hoy.md) | Vigente |
| 103 | [El isotipo de Finko](103-el-isotipo-de-finko.md) | Vigente |
| 104 | [Una sola barra para ir de lado](104-una-sola-barra-para-ir-de-lado.md) | Vigente |
| 105 | [Movimientos: los filtros en una fila](105-movimientos-los-filtros-en-una-fila.md) | Vigente |
| 106 | [Un encabezado, tres niveles](106-un-encabezado-tres-niveles.md) | Vigente (el ojo de Inicio, al lado de la cifra con el 304) |
| 107 | [El peso de cada cosa: botones, avisos y vacíos](107-el-peso-de-cada-cosa.md) | Vigente |
| 108 | ["Más" dice cómo está cada destino](108-mas-dice-como-esta-cada-destino.md) | Superada por el [ADR 273](273-ubicarse-mas-y-buscar.md) |
| 109 | [Mis cuentas en filas con hoja](109-mis-cuentas-en-filas-con-hoja.md) | Vigente |
| 110 | [Distribuir sin salir de donde estás](110-distribuir-sin-salir-de-donde-estas.md) | Vigente |
| 111 | [Calendario: el mes entero en el teléfono](111-calendario-el-mes-entero-en-el-telefono.md) | Vigente |
| 112 | [Ajustes como índice en el teléfono](112-ajustes-como-indice-en-el-telefono.md) | Vigente |
| 113 | [Las lentes quedan a la vista](113-las-lentes-quedan-a-la-vista.md) | Vigente |
| 114 | [El isotipo flota donde se puede](114-el-isotipo-flota-donde-se-puede.md) | Vigente |
| 115 | [El pie se apoya sobre el teclado](115-el-pie-se-apoya-sobre-el-teclado.md) | Vigente |
| 116 | [Lo que faltaba del canvas, primera tanda](116-lo-que-faltaba-del-canvas-primera-tanda.md) | Vigente |
| 117 | [Por pagar por urgencia y en filas](117-por-pagar-por-urgencia-y-en-filas.md) | Vigente |
| 118 | [El día en hoja y las hojas se cierran de tres formas](118-el-dia-en-hoja-y-las-hojas-se-cierran-de-tres-formas.md) | Vigente |
| 119 | [El plan de salida en hoja y el detalle del gasto](119-plan-de-salida-en-hoja-y-el-detalle-del-gasto.md) | Vigente |
| 120 | [Separador de miles en todos los campos de dinero](120-separador-de-miles-en-todos-los-campos-de-dinero.md) | Vigente |
| 121 | [Buscar, la nube en el avatar y las pruebas del canvas](121-buscar-la-nube-en-el-avatar-y-las-pruebas-del-canvas.md) | Vigente |
| 122 | [Lo que faltaba del canvas, segunda pasada](122-lo-que-faltaba-del-canvas-segunda-pasada.md) | Vigente |
| 123 | [La hoja de formulario completa](123-la-hoja-de-formulario-completa.md) | Vigente |
| 124 | [El niño en el teléfono](124-el-nino-en-el-telefono.md) | Vigente |
| 125 | [Ahorro abre en el fondo: se retira la casa](125-ahorro-abre-en-el-fondo.md) | Vigente |
| 126 | [Inicio del adulto en el teléfono](126-inicio-del-adulto-en-el-telefono.md) | Vigente (la fila de arriba y las cuentas, en el 304) |
| 127 | [Identidad v3 "Bosque y sol" y Tino en la app del adulto](127-identidad-bosque-y-sol.md) | Vigente (en el teléfono, la letra es la del 301) |
| 128 | [Los frascos se llenan con el café de Tino](128-los-frascos-se-llenan-de-cafe.md) | Vigente |
| 129 | [Tino, las poses de la ronda 2 en la app del adulto](129-tino-ronda-2-en-el-adulto.md) | Vigente |
| 130 | [Tino en la bienvenida del adulto y en las novedades](130-tino-en-la-bienvenida-y-las-novedades.md) | Vigente |
| 131 | [Frascos sin líquido: Ahorrar se llena, Gastar y Compartir se vacían](131-frascos-sin-liquido.md) | Vigente |
| 132 | [Gastos del adulto en el teléfono](132-gastos-del-adulto-en-el-telefono.md) | Vigente |
| 133 | [Ahorro del adulto en el teléfono](133-ahorro-del-adulto-en-el-telefono.md) | Vigente |
| 134 | [Consultar del adulto en el teléfono: la hoja Más, Calendario, Movimientos y Análisis](134-consultar-del-adulto-en-el-telefono.md) | Vigente |
| 135 | [Mis cuentas, Distribuir y Me deben del adulto en el teléfono](135-mis-cuentas-y-me-deben-en-el-telefono.md) | Vigente |
| 136 | [Ajustes del adulto en el teléfono](136-ajustes-del-adulto-en-el-telefono.md) | Vigente |
| 137 | [Revisión del 13 de noviembre, tanda 1](137-revision-del-13-de-noviembre-tanda-1.md) | Vigente |
| 138 | [La poda del tablero del 13 de noviembre](138-la-poda-del-tablero-del-13-de-noviembre.md) | Vigente |
| 139 | [La naturaleza de un gasto: nada se cuenta dos veces](139-la-naturaleza-de-un-gasto.md) | Vigente |
| 140 | [Por pagar dice cuánto te falta pagar este mes](140-por-pagar-dice-cuanto-te-falta-este-mes.md) | Vigente |
| 141 | [El gasto fijo empieza por el monto, y el campo que escribes queda a la vista](141-el-gasto-fijo-empieza-por-el-monto.md) | Vigente |
| 142 | [Formularios por tarea](142-formularios-por-tarea.md) | Vigente |
| 143 | [Todo cambio de saldo deja registro](143-todo-cambio-de-saldo-deja-registro.md) | Vigente |
| 144 | [Lo que Finko muestra fuera de la app](144-lo-que-finko-muestra-fuera-de-la-app.md) | Vigente |
| 145 | [Los aportes a metas y reservas tienen fecha, y "Ya lo usé" deja su gasto](145-los-aportes-de-metas-y-reservas-tienen-fecha.md) | Vigente |
| 146 | [Finko reconoce el tipo de gasto: hormiga, fantasma y vampiro sin preguntarlos](146-finko-reconoce-el-tipo-de-gasto.md) | Vigente |
| 147 | [Gusto o necesidad: Finko reconoce lo hormiga sin adivinar por el monto](147-gusto-o-necesidad-hormiga-sin-adivinar.md) | Vigente |
| 148 | [El botón central registra según la sección](148-el-boton-central-registra-segun-la-seccion.md) | Vigente |
| 149 | [Inicio, centro de atención rápida: lo de hoy, lo de la semana, lo que falta completar y lo nuevo](149-inicio-centro-de-atencion-rapida.md) | Vigente |
| 150 | [Estados de pago y logos en Inicio, y la hoja para elegir la cuenta del pago](150-estados-de-pago-y-logos-en-inicio.md) | Vigente |
| 151 | [El estado de una obligación se decide una vez](151-el-estado-de-una-obligacion-se-decide-una-vez.md) | Vigente |
| 152 | [Inicio, rediseño: el saldo al centro, "Atención hoy" resumida y el pago en hojas](152-inicio-rediseno-saldo-al-centro-y-pago-en-hojas.md) | Vigente |
| 153 | [Inicio: el desplegable de cuentas se cierra solo y el pago queda en manos del usuario](153-inicio-control-del-pago-y-desplegable-de-cuentas.md) | Vigente (D2 y D3 sustituidos por el 304; el pago sigue) |
| 154 | [Deshacer un movimiento: quitarlo como si nunca se hubiera registrado](154-deshacer-un-movimiento.md) | Vigente |
| 155 | [Inicio: Tino descansa en su hamaca cuando todo está al día](155-inicio-tino-descansa-en-la-hamaca.md) | Superado por el 284 |
| 156 | [Registrar gasto en el teléfono: la hoja del tablero integral y lo que la hacía fallar](156-registrar-gasto-en-el-telefono-tablero-integral.md) | Vigente |
| 157 | [Gastos: encabezados sin botón de registro y la lista del mes](157-gastos-encabezados-sin-registro-y-lista-del-mes.md) | Vigente |
| 158 | [El recibo de "Registrar gasto" es un comprobante](158-el-recibo-de-gasto-es-un-comprobante.md) | Vigente |
| 160 | [Inicio móvil: una portada con Tino y los bloques accionables](160-inicio-mobile-una-portada-con-tino.md) | Revertida |
| 161 | [Día a día: Tino anota, el vacío deja la flecha y ningún gasto deja la cuenta bajo $0](161-dia-a-dia-tino-anota-sin-flecha.md) | Vigente |
| 162 | ["¿En qué fue?" es un paso y cada gasto dice si fue necesidad o deseo](162-en-que-fue-y-necesidad-o-deseo-en-cada-gasto.md) | Vigente |
| 163 | [Ninguna cuenta queda por debajo de $0](163-ninguna-cuenta-por-debajo-de-cero.md) | Vigente |
| 164 | [El límite de una categoría puede ir por subcategoría](164-limite-por-subcategoria.md) | Vigente |
| 165 | [El 4x1000 según la cuenta, como lo cobra el banco](165-el-4x1000-segun-la-cuenta.md) | Vigente |
| 166 | [Un ojo por sección](166-un-ojo-por-seccion.md) | Vigente |
| 167 | [Gastos fijos: el monto de Día a día, las categorías de Colombia y "Otros" sin adornos](167-gastos-fijos-categorias-de-colombia.md) | Vigente |
| 168 | [Lo importante de cada sección sin desplazar](168-lo-importante-sin-desplazar.md) | Vigente |
| 169 | [Un avance no es un gasto: la tarjeta presta y la cuenta recibe](169-un-avance-no-es-un-gasto.md) | Vigente |
| 170 | [Tus llaves a un toque: copiar, los tipos de Bre-B y varias por cuenta](170-tus-llaves-a-un-toque.md) | Vigente |
| 171 | [Transferir y retirar: lo que importa es a dónde fue el dinero](171-transferir-y-retirar-a-donde-fue-el-dinero.md) | Vigente |
| 172 | [Las marcas que faltaban: operadores móviles, software, juegos, ViX y dónde se invierte](172-las-marcas-que-faltaban.md) | Vigente |
| 173 | [Videojuegos en Entretenimiento; Celular sigue solo como gasto fijo](173-videojuegos-en-entretenimiento.md) | Vigente |
| 174 | [¿Dónde lo guardas?: metas, reservas y fondo dicen en qué bolsillo están](174-donde-lo-guardas.md) | Vigente |
| 175 | [¿A dónde se paga?: el dato para pagar vive en el pago](175-a-donde-se-paga.md) | Vigente |
| 176 | [Análisis en dos lentes: tus gastos y tu situación](176-analisis-en-dos-lentes.md) | Vigente |
| 177 | [El gasto fijo en cuatro pasos con nombre](177-el-gasto-fijo-en-cuatro-pasos-con-nombre.md) | Vigente |
| 178 | [Elegir es seguir en el gasto fijo](178-elegir-es-seguir-en-el-gasto-fijo.md) | Vigente |
| 179 | [Gastos en cuatro pestañas: Día a día, Fijos, Deudas y Límites](179-gastos-en-cuatro-pestanas.md) | Vigente |
| 180 | [La pantalla final de registro es una factura](180-la-pantalla-final-de-registro-es-una-factura.md) | Vigente |
| 181 | [Inicio en el teléfono: bancos y efectivo, la hamaca que cabe, la luna quieta y la junta sin raya](181-inicio-bancos-y-efectivo-y-la-hamaca-que-cabe.md) | Vigente (D1 sustituido por el 304) |
| 182 | [Gastos en el teléfono: cada cosa con su forma y su color](182-gastos-cada-cosa-con-su-forma-y-su-color.md) | Vigente |
| 183 | [Gastos que cuadran: navegación, resúmenes, vencimientos, tarjetas y límites](183-gastos-que-cuadran.md) | Vigente |
| 184 | [Inicio en el teléfono: dos fichas en la banda y "Atención hoy" en filas](184-inicio-dos-fichas-en-la-banda-y-atencion-hoy-en-filas.md) | Vigente (D1 sustituido por el 304) |
| 185 | [Gastos en el teléfono: cada lugar con una sola función](185-gastos-movil-cada-lugar-con-una-funcion.md) | Vigente (Moto y Carro, separadas: 319) |
| 186 | [Movimientos encuentra, hormiga es lo que se repite y lo importante cabe en cualquier teléfono](186-movimientos-encuentra-y-hormiga-por-frecuencia.md) | Vigente |
| 187 | [Cada pestaña con su cifra y cada vencimiento con su pago](187-cada-pestana-con-su-cifra-y-cada-vencimiento-con-su-pago.md) | Vigente |
| 188 | [Gastos: la especificación integral](188-gastos-especificacion-integral.md) | Vigente |
| 189 | [Revisión técnica de Gastos y el motor de deudas](189-revision-tecnica-de-gastos-y-motor-de-deudas.md) | Vigente |
| 190 | [El plan de deudas del lienzo](190-el-plan-de-deudas-del-lienzo.md) | Vigente |
| 191 | [Las deudas del lienzo](191-las-deudas-del-lienzo.md) | Vigente |
| 192 | [Los resúmenes del lienzo](192-los-resumenes-del-lienzo.md) | Vigente |
| 193 | [El gasto del lienzo](193-el-gasto-del-lienzo.md) | Vigente |
| 194 | [El historial del lienzo](194-el-historial-del-lienzo.md) | Vigente |
| 195 | [Los fijos del lienzo](195-los-fijos-del-lienzo.md) | Vigente |
| 196 | [Los límites del lienzo](196-los-limites-del-lienzo.md) | Vigente |
| 197 | [Las opciones en una línea](197-las-opciones-en-una-linea.md) | Vigente |
| 198 | [Gastos accesible](198-gastos-accesibles.md) | Vigente |
| 199 | [Inicio, Gastos y Movimientos en todos los teléfonos](199-inicio-gastos-y-movimientos-en-todos-los-telefonos.md) | Vigente (el mínimo de las cifras del D9, en el 306) |
| 200 | [Movimientos: buscar y filtrar sin perder la lista](200-movimientos-buscar-y-filtrar.md) | Vigente |
| 201 | [Inicio: el desplegable de bancos no corre la banda](201-inicio-el-desplegable-de-bancos-no-corre-la-banda.md) | Superada (el 304 retira el desplegable) |
| 202 | [Cada dato en su sitio (Inicio y Gastos en el teléfono)](202-cada-dato-en-su-sitio.md) | Vigente |
| 203 | [Lo esencial en la fila, el resto en la factura (Inicio y Gastos en el teléfono)](203-lo-esencial-en-la-fila-el-resto-en-la-factura.md) | Vigente |
| 204 | [Movimientos con la fila de Día a día (teléfono)](204-movimientos-con-la-fila-de-dia-a-dia.md) | Vigente |
| 205 | [Día a día sin filtro y el ojo junto a la lupa (teléfono)](205-dia-a-dia-sin-filtro-y-el-ojo-junto-a-la-lupa.md) | Vigente |
| 206 | [Lo de hoy en tarjetas (Día a día, teléfono)](206-lo-de-hoy-en-tarjetas.md) | Revertida |
| 207 | [Los formularios de deuda](207-los-formularios-de-deuda.md) | Vigente |
| 208 | [Papel y teclado: los formularios de deuda](208-papel-y-teclado.md) | Vigente |
| 209 | [Un papel para cada operación de Gastos](209-un-papel-para-cada-operacion.md) | Vigente |
| 210 | [Mis cuentas y Me deben en papel](210-mis-cuentas-y-me-deben-en-papel.md) | Vigente |
| 211 | [Calendario y Análisis en el teléfono](211-calendario-y-analisis-en-el-telefono.md) | Vigente |
| 212 | [Ahorro del lienzo: Todo, la libreta y aportar en papel](212-ahorro-del-lienzo.md) | Vigente |
| 213 | [Ahorro sin Todo, con la cabecera de Gastos](213-ahorro-sin-todo-como-gastos.md) | Vigente |
| 214 | [El compromiso del fondo avisa en Inicio](214-compromiso-del-fondo-en-inicio.md) | Vigente |
| 215 | [Orientación, vacíos y Tino en el teléfono](215-orientacion-vacios-y-tino-en-el-telefono.md) | Vigente (en el teléfono, el 321 cambia el D6: las pestañas de Ahorro quedan dos y dos con la letra grande) |
| 216 | [Los formularios de Ahorro con la tarjeta viva](216-formularios-de-ahorro-con-la-tarjeta-viva.md) | Vigente |
| 217 | [¿Dónde lo guardas?: saldo o separado, y el espacio de cada entidad](217-donde-lo-guardas-por-entidad.md) | Vigente |
| 218 | [Un teclado para cada dato: una sola bandeja y el control según el dato](218-un-teclado-para-cada-dato.md) | Vigente |
| 219 | [Captura guiada: siempre hay un control abierto y una sola manera de avanzar](219-captura-guiada.md) | Vigente |
| 220 | [Tino sin fondo en toda la app](220-tino-sin-fondo.md) | Vigente |
| 221 | [Mostrar centavos, una opción de Configuración](221-mostrar-centavos.md) | Vigente |
| 222 | [Gastos fijos en cualquier moneda, con la tasa del día](222-gastos-en-cualquier-moneda.md) | Vigente (fuente del dólar cambiada por el 246) |
| 223 | [Integraciones gratuitas: una sola puerta a internet y lo demás dentro de Finko](223-integraciones-por-una-sola-puerta.md) | Vigente |
| 224 | [Valores al día: lo que cambia con el tiempo, sin escribirlo](224-valores-al-dia.md) | Vigente |
| 225 | [Inflación y tasa de usura al día (reabre el ADR 004)](225-inflacion-y-usura-al-dia.md) | Propuesta o parcial |
| 226 | [Proteger tus datos y arrancar bien (Etapa 1 de la nueva etapa de mejoras)](226-proteger-y-arrancar-bien.md) | Vigente |
| 227 | [Primera cuenta e ingresos (Etapa 2 de la nueva etapa de mejoras)](227-primera-cuenta-e-ingresos.md) | Vigente |
| 228 | [Lector de documentos en el teléfono, gratuito y sin nube](228-lector-de-documentos-en-el-telefono.md) | Propuesta o parcial |
| 229 | [Tu letra y tus categorías (Etapa 3 de la nueva etapa de mejoras)](229-tu-letra-y-tus-categorias.md) | Vigente |
| 230 | [Niveles de experiencia: Principiante, Intermedio y Avanzado](230-niveles-de-experiencia.md) | Propuesta o parcial |
| 231 | [Los pagos que avisa tu banco (Etapa 4 de la nueva etapa de mejoras)](231-los-pagos-que-avisa-tu-banco.md) | Vigente |
| 232 | [Guardar documentos en el teléfono](232-guardar-documentos-en-el-telefono.md) | Vigente |
| 233 | [Informes en Excel y PDF hechos por Finko (Etapa 5 de la nueva etapa de mejoras)](233-informes-en-excel-y-pdf.md) | Vigente (D4 superada por el 240) |
| 234 | [Leer documentos reales: limpiar la foto y entender cualquier cuenta](234-leer-documentos-reales.md) | Vigente |
| 235 | [Cada mes empieza limpio: los ingresos de una vez y el reloj del mes](235-cada-mes-empieza-limpio.md) | Vigente |
| 236 | [Gastos fijos por etapas: pausar, reactivar y un último pago](236-gastos-fijos-por-etapas.md) | Vigente |
| 237 | [Recordatorios en el calendario del teléfono (MEJ.6)](237-recordatorios-en-el-calendario-del-telefono.md) | Vigente |
| 240 | [El PDF del informe con forma de extracto](240-el-pdf-del-informe-con-forma-de-extracto.md) | Vigente |
| 242 | [Cuéntale a Finko: anotar un gasto diciéndolo](242-cuentale-a-finko.md) | Vigente |
| 243 | [Cuéntale a Finko en cada apartado](243-cuentale-a-finko-en-cada-apartado.md) | Vigente |
| 244 | [Compras a cuotas: dichas a Finko y a la vista en la tarjeta](244-compras-a-cuotas-dichas-y-a-la-vista.md) | Vigente |
| 245 | [Cada apartado con su forma de contarle a Finko](245-cada-apartado-con-su-forma.md) | Vigente |
| 246 | [El dólar de hoy es la TRM vigente de la Superfinanciera](246-trm-vigente-de-la-superfinanciera.md) | Vigente |
| 248 | [De lo dicho a la factura en un paso](248-de-lo-dicho-a-la-factura-en-un-paso.md) | Vigente (D3 cambia el 162 D2 en lo dicho) |
| 249 | [La pantalla no se agranda con los dedos](249-la-pantalla-no-se-agranda-con-los-dedos.md) | Vigente |
| 251 | [El teclado de Finko en cada monto: la bandeja flotante](251-el-teclado-de-finko-en-cada-monto.md) | Vigente |
| 253 | [Finko llena y la persona corrige: lo que no se dijo sale con un valor sensato](253-finko-llena-y-la-persona-corrige.md) | Vigente (supera el 243 D2 en el ingreso fijo y la deuda dichos) |
| 256 | [Un solo formulario: la colilla no vuelve y cambiar un dato de la factura cambia solo ese](256-un-solo-formulario-al-hablar.md) | Vigente (supera el 248 D2) |
| 257 | [La cuenta que cambia cada mes deja su valor nuevo en el fijo](257-la-cuenta-que-cambia-deja-su-valor-nuevo.md) | Vigente (cambia el 228 D9 en las cuentas de servicios) |
| 258 | [Lo que sirve de la factura, y nada más: hora, pagaste con, factura y NIT](258-lo-que-sirve-de-la-factura.md) | Vigente |
| 259 | [Las categorías que Finko reconoce solo, y la natillera es ahorro](259-las-categorias-que-finko-reconoce.md) | Vigente (cambia la lista de fijos no esenciales del 014) |
| 260 | [La ayuda del (?) cabe en la pantalla y se lee de un vistazo](260-la-ayuda-del-signo-cabe-y-se-lee-rapido.md) | Vigente (cambia el 215 D2) |
| 261 | [Reservas es para lo que no tienes presente y suma mucho](261-reservas-para-lo-que-no-tienes-presente.md) | Vigente (precisa el propósito de Reservas) |
| 262 | [Ajustes sin cómo recibes tus ingresos](262-ajustes-sin-como-recibes-tus-ingresos.md) | Vigente (cambia el 136 D2) |
| 263 | [El negocio, arriba en la factura del gasto](263-el-negocio-arriba-en-la-factura.md) | Vigente (extiende el 258 y revierte su alternativa "lugar aparte de la nota") |
| 264 | [Leer el extracto del banco](264-leer-el-extracto-del-banco.md) | Vigente (saca HF.4d de NUBE.4; extiende el 091 P4 a `IngresoPuntual`) |
| 265 | [Ajustes, solo lo que sirve](265-ajustes-solo-lo-que-sirve.md) | Vigente (retira el 229 D1-D2; cambia el 250, 226 D4, 136 D3 y 112 D4; extiende el 230) |
| 266 | [Análisis sencillo para Principiante](266-analisis-sencillo-para-principiante.md) | Vigente (cambia el 230 D7) |
| 267 | [Ajustes con el diseño nuevo](267-ajustes-con-el-diseno-nuevo.md) | Vigente |
| 268 | [Regreso sin regaño: ponerse al día en un minuto](268-regreso-sin-regano.md) | Vigente (amplía el 127 D6) |
| 269 | [Tu semana con Tino: un motivo para volver cada lunes](269-tu-semana-con-tino.md) | Vigente (modifica el 087 D1; su tarjeta va en Consejos, 309) |
| 270 | [Inicio por niveles en el teléfono: una cifra, una lista y dónde está tu dinero](270-inicio-por-niveles-en-el-telefono.md) | Vigente (D2 cambia con el 308; la lista y su cierre, D3 y D5, cambian con el 284; en el teléfono sustituye partes del 034, 099, 126, 152, 155, 181, 184, 202 y 203; corrige el 230 D15; el lugar de las cuentas, D4, en el 304) |
| 271 | [Primer uso: tu nombre y dónde está tu dinero](271-primer-uso-nombre-y-donde-esta-tu-dinero.md) | Vigente (sustituye el 227 D3, el 100 D1 a D3 y partes del 230 D4 y el 215 D5) |
| 272 | [Un color para cada parte de Finko](272-un-color-para-cada-parte.md) | Vigente (amplía el 270 D7; convive con el 031; los tonos del teléfono, en el 301) |
| 273 | [Ubicarse: Más en tres grupos y buscar en todo Finko](273-ubicarse-mas-y-buscar.md) | Vigente (en el teléfono sustituye el 069 D6, el 108 y partes del 098, 106 y 188; su D5 lo sustituye el 274; las figuras de Más, en el 320) |
| 274 | [Guardar una copia y recuperarla en otro celular](274-guardar-una-copia-y-recuperarla.md) | Vigente (sustituye el 273 D5; en el teléfono cambia el 043 D2.3) |
| 275 | [Una sola pantalla para anotar: "¿Qué anotamos?"](275-una-sola-pantalla-para-anotar.md) | Vigente (en el teléfono sustituye las tejas del 040 y la hoja de voz del gasto y el ingreso de los 242, 248 y 256) |
| 276 | [Día a día por piezas, y el gasto como un recibo que se toca](276-dia-a-dia-por-piezas.md) | Vigente (en el teléfono sustituye el 182 D3 y partes del 183 y el 192; el límite pasado pasa a ámbar; el acomodo, la semana y las frases, en el 310; el color por categoría, en el 319; en dos cuadros, 317) |
| 277 | [Fijos: cuánto falta este mes, y pagar contándolo](277-fijos-se-pagan-contandolo.md) | Vigente (en el teléfono sustituye el resumen, las filas y la ficha de Fijos del 182 y el 183; amplía el 275) |
| 278 | [Una factura con varios servicios se reparte o se guarda como un solo pago](278-una-factura-con-varios-servicios.md) | Vigente (amplía el 275 y el 277) |
| 279 | [Un gasto pasa a Fijos, o un fijo a Día a día, sin mover el dinero](279-fijo-o-del-dia-a-dia.md) | Vigente (amplía el 276 y el 277) |
| 280 | [Lo que cobran en otra moneda se cuenta en pesos, y al final vale lo que cobró el banco](280-lo-que-cobran-en-dolares.md) | Vigente (en el teléfono amplía el 222, 275, 276, 277 y 279) |
| 281 | [El logo de la empresa acompaña su nombre en las pantallas del teléfono](281-el-logo-de-la-empresa.md) | Vigente (amplía el 025, 276 y 277; ajusta el 151 D6) |
| 282 | [En el teléfono, contar algo es del botón Registrar](282-registrar-es-la-puerta-para-contar.md) | Vigente (ajusta el 277, 243 D3 y 227 D1) |
| 283 | [Deudas: qué pagar este mes, por cuál empezar y cuánto baja cada pago](283-deudas-dice-por-cual-empezar.md) | Vigente (en el teléfono sustituye las deudas del 182, 189, 190, 191, 202, 203, 209 y 215 D3; cambia el 002 D3) |
| 284 | [En el teléfono, lo que hay que resolver está en Inicio](284-los-avisos-viven-en-inicio.md) | Vigente (en el teléfono sustituye partes del 099, 149, 150, 184, 188, 270, 276, 279 y 283; retira la hamaca del 155; la lista única pasa a tres grupos en el 309) |
| 285 | [En el teléfono, cada sección abre con una portada de su color](285-el-aspecto-del-telefono.md) | Vigente (cambia el aspecto del 270, 271, 273 y 275 en adelante; las formas, los botones y la barra, en el 301; la portada, en el 321) |
| 286 | [En el teléfono, Inicio da un consejo a la vez](286-finko-te-aconseja-en-inicio.md) | Vigente (sustituye partes del 270; los textos por nivel, en el 301; dónde y cómo se ve, en el 309) |
| 287 | [En el teléfono, Inicio es un cartel de lo importante](287-inicio-es-un-cartel.md) | Vigente (sustituye partes del 270 y 284; "Te faltan", en el 308; "Ten cuidado" y Novedades, en el 309) |
| 288 | [En el teléfono, el + abre todos los formularios y son uno solo](288-un-solo-formulario-desde-el-mas.md) | Vigente (en el teléfono supera el 148 y sustituye partes del 275; D1 cambiado por el 293 y D4, salvo el fondo, por el 298) |
| 289 | [En el teléfono, una sección no repite lo que hace el +](289-la-seccion-no-repite-el-mas.md) | Vigente (completa el 288; retira botones del 135, 212 y 277) |
| 290 | [En el teléfono, Límites dice cuánto queda y qué no tiene límite](290-limites-dice-cuanto-queda.md) | Vigente (en el teléfono sustituye partes del 085, 132, 179, 182, 187, 196, 203 y 215; cambia el umbral del 019) |
| 291 | [Finko reconoce un servicio por su nombre corto](291-el-servicio-por-su-nombre-corto.md) | Vigente (amplía el 025 y el 281) |
| 292 | [Tus recordatorios en el Calendario](292-tus-recordatorios.md) | Vigente (completa el 237; suma una fuente al 066 y al 284; revisa cuándo se pide el permiso del 066 y 144) |
| 293 | [En el teléfono, el + pregunta lo de la sección donde se toca](293-el-mas-pregunta-lo-de-la-seccion.md) | Vigente (cambia el 288 D1; precisa el 275 y el 282; D2 y D4 superados por el 298, que cambia D1 y D3 en Fijos y Deudas) |
| 294 | [Los archivos se juntan al publicar](294-los-archivos-se-juntan-al-publicar.md) | Vigente (cambia el 001 en lo que se publica y reemplaza el traspaso del 097; el 373 lo amplía) |
| 295 | [Lo reunido cuenta hasta que se usa, y otros cinco arreglos de la revisión](295-errores-pequenos-de-la-revision.md) | Vigente (cambia AP.5 del 216, el 268 D2 y D3 y un caso del 271 D5; extiende el 145 D4; completa el 139) |
| 297 | [Finko dice cuánto puede subir el arriendo](297-el-tope-del-arriendo-con-el-ipc.md) | Vigente (suma una fila al 284 y una ficha al 277; respeta el 225 D5) |
| 298 | [En el teléfono, el + solo registra: lo que ya existe se paga en su sección](298-el-mas-solo-registra.md) | Vigente (supera el 293 D2 y D4 y el 288 D4, salvo el fondo; extiende el 289 D4) |
| 299 | [Finko guarda el total de cada fin de mes](299-el-total-de-cada-fin-de-mes.md) | Vigente (adelanta los datos del 230 D11, sin bump de schema) |
| 300 | [El contexto se carga solo, y el avance a medias también se guarda](300-el-contexto-se-carga-solo.md) | Vigente |
| 301 | [El estilo nuevo en el teléfono: una letra, tarjetas blancas e Inicio con el dinero arriba](301-el-estilo-nuevo.md) | Vigente (en el teléfono cambia el aspecto del 127, 272 y 285, y partes del 284, 286 y 287; las puntas de los dibujos de categoría, en el 319) |
| 302 | [Lo que falta cuenta el ingreso que llega antes del pago](302-lo-que-falta-cuenta-lo-que-llega-antes.md) | Vigente (cambia "te faltan" del 230 D15, 270 D3 y D8, 286 y 269; "Puedes gastar" sigue igual) |
| 303 | [La salud de tu dinero se mide con meses completos](303-la-salud-se-mide-con-meses-completos.md) | Vigente (cambia de dónde salen Liquidez y Control del 038 D1 y el 211 D16; pesos, bandas y aspecto siguen) |
| 304 | [La parte de arriba de Inicio: verde noche, con todo lo del dinero junto, y los logos con el color de su marca](304-la-portada-de-inicio-verde-noche.md) | Vigente (el 308 cambia D1 y D4; en el teléfono sustituye el desplegable de cuentas del 034, 153, 181, 184 y 201, y cambia partes del 106, 126, 270, 271, 285, 287 y 301) |
| 305 | [La barra de abajo, en verde noche y de borde a borde](305-la-barra-de-abajo-verde-noche.md) | Superada en parte (cómo se ve, en el 307; en el teléfono cambia la barra del 301 D1, el + del 270 D7 y el color por sección del 272; sustituye el 126 D8) |
| 306 | [Un nombre larguísimo o un valor exagerado se ven completos](306-los-casos-al-limite.md) | Vigente (cambia el mínimo de las cifras del 199 D9 y extiende sus D2 a D4 a toda la app) |
| 307 | [La barra de abajo, con íconos de metal y una moneda](307-la-barra-con-la-moneda-dorada.md) | Vigente (sustituye cómo se ve la barra del 305) |
| 308 | [Arriba en Inicio: cuánto tienes en total y cuánto puedes gastar](308-el-total-y-lo-que-puedes-gastar.md) | Vigente (el 314 cambia D1 y D2; en el teléfono sustituye el 270 D2 y dónde se muestra el fondo del D9, y el 304 D1 y D4; quita la hoja curva del 285 en Inicio) |
| 309 | [Inicio en grupos y una cosa a la vez, con el sello de cada apartado](309-inicio-por-grupos.md) | Vigente (en el teléfono sustituye la lista del 284, los bloques del 287 y las tarjetas del 286 y el 269; cambia el 023 y una alternativa del 307) |
| 310 | [Día a día con el estilo nuevo: una figura, tarjetas y sus sellos](310-dia-a-dia-con-el-estilo-nuevo.md) | Vigente (en el teléfono cambia partes del 276 y saca "Gastos fantasma", del 182 D3; en dos cuadros, 317) |
| 311 | [Los logos, parejos, centrados y con brillo](311-los-logos-parejos-y-con-brillo.md) | Vigente (en el teléfono cambia el 025 D5 y extiende el 304 D5 a todas las marcas) |
| 313 | [El diseño completo es el de todos, y el sencillo solo donde hace falta](313-completo-y-sencillo.md) | Vigente (conserva el aspecto del 285 y el 301) |
| 314 | [Arriba en Inicio: en grande, lo que puedes gastar](314-puedes-gastar-en-grande.md) | Vigente (en el teléfono sustituye el 308 D1 y D2) |
| 317 | [Día a día en dos cuadros: Historial y En qué se va](317-dia-a-dia-en-dos-cuadros.md) | Vigente (en el teléfono cambia qué abre la ventana en el 276 y el 310, y lleva los cuadros del 309 a una sección) |
| 318 | [La barra de abajo, con los íconos llenos](318-la-barra-con-los-iconos-llenos.md) | Vigente (en el teléfono cambia el 307 D2 y D3) |
| 319 | [Los íconos propios de las categorías, y Moto aparte de Carro](319-los-iconos-propios-y-moto-aparte-de-carro.md) | Vigente (cambia el 185 D3, partes del 023, 276 y 301 D2) |
| 320 | [Los dibujos propios en Más](320-los-dibujos-propios-en-mas.md) | Vigente (cambia las figuras del 273) |
| 321 | [La parte de arriba de cada sección, como la de Inicio](321-la-parte-de-arriba-como-inicio.md) | Vigente (en el teléfono cambia la portada del 285 y extiende el 308 D4) |
| 322 | [El metal de los bancos en los íconos propios, con líneas negras](322-el-metal-de-los-bancos-en-los-iconos-propios.md) | Vigente (cambia el 319 D1 y D3, y el 320 D2) |
| 323 | [Los logos vivos, y el metal en las categorías de Fijos](323-los-logos-vivos-y-el-metal-en-fijos.md) | Vigente (cambia los tonos del 311 D2 y extiende el 322; su D3 espera el visto del usuario) |
| 324 | [Registrar y la primera vez, con el estilo de Inicio](324-registrar-y-la-primera-vez-como-inicio.md) | Vigente (cambia el + de Día a día y los tipos del 293, las pantallas del 271 y el 079 D2) |
| 325 | [Tino con luz, volumen y pelaje](325-tino-con-luz-volumen-y-pelaje.md) | Vigente (cambia el 127 D6 y el 095) |
| 326 | [La factura se va llenando](326-la-factura-se-va-llenando.md) | Vigente (cambia el 324 D3 y D5, y el papel del 275) |
| 327 | [La barra de metal y los cuadros sobre el borde](327-la-barra-de-metal-y-los-cuadros-sobre-el-borde.md) | Vigente (cambia la forma del 317 y la barra de Gastos y Ahorro) |
| 328 | [Tino detrás del cuadro](328-tino-detras-del-cuadro.md) | Vigente (cambia el 215 D1 y D6) |
| 329 | [Para empezar, en cuadros](329-para-empezar-en-cuadros.md) | Vigente (cambia la pantalla vacía del 277 y del 283) |
| 330 | [La barra de abajo, en metal](330-la-barra-de-abajo-en-metal.md) | Vigente (cambia el fondo del 307 y del 318, y D2 del 329) |
| 331 | [La parte de arriba, en metal](331-la-parte-de-arriba-en-metal.md) | Vigente (cambia el brillo del 321) |
| 332 | [Tino asomado en las hojas](332-tino-asomado-en-las-hojas.md) | Vigente (amplía el 328; cambia el 130 D2 y la pose del 127 D9) |
| 333 | [Urgente, Pendientes y Consejos, en cuadros de metal](333-los-grupos-de-inicio-en-metal.md) | Vigente (cambia la forma del 309, D1) |
| 334 | [La tarjeta de crédito no se agrega en Deudas](334-la-tarjeta-no-se-agrega-en-deudas.md) | Vigente (cambia D5 del 330 y la lista del 293) |
| 335 | [Arriba, sin nombre y con las secciones en una placa](335-arriba-sin-nombre-y-en-placa.md) | Vigente (cambia la barra del 327, D3 y D4 del 273 y D2 del 215) |
| 336 | [Tino en Buscar y en el lector](336-tino-en-buscar-y-en-el-lector.md) | Vigente (amplía el 328 y el 332; cambia el dibujo del 228 D6) |
| 337 | ["Qué bueno verte", en una ventana](337-que-bueno-verte-en-una-ventana.md) | Vigente (cambia D1 y D6 del 268 y D5 del 295) |
| 338 | [La persona enciende y apaga el micrófono](338-la-persona-enciende-el-microfono.md) | Vigente (cambia la voz del 242 y del 275 D8) |
| 339 | [Un Tino para cada categoría](339-un-tino-para-cada-categoria.md) | Vigente (amplía el 332 y el 336) |
| 340 | [La tarjeta de crédito empieza en $0](340-la-tarjeta-empieza-en-cero.md) | Vigente (completa el 051 y el 334) |
| 341 | ["Qué bueno verte" vuelve hasta ponerse al día](341-que-bueno-verte-hasta-ponerse-al-dia.md) | Vigente (cambia D3 del 337) |
| 342 | [La franja del celular es parte de Finko](342-la-franja-del-celular-es-finko.md) | Vigente (completa D11 del 098; ajusta el 331 y el 335) |
| 343 | [A Tino se le ven la cara y las manos](343-a-tino-se-le-ven-la-cara-y-las-manos.md) | Vigente (cambia la medida de Tino del 324) |
| 344 | [El botón principal es dorado y las ventanas son de Finko](344-botones-dorados-y-ventanas-de-finko.md) | Vigente (cambia el botón del 301 en el teléfono) |
| 355 | [Los cuadros de los bancos, parejos](355-los-cuadros-de-los-bancos-parejos.md) | Vigente (ajusta el 324, el 329 y el 351) |
| 356 | [Los logos, del mismo tamaño a la vista](356-los-logos-del-mismo-tamano-a-la-vista.md) | Vigente (cambia D1 del 311; ajusta el 355) |
| 357 | [El tema claro lleva luz, y la ventana de un valor lo pone primero](357-el-tema-claro-con-luz-y-la-ventana-de-un-valor.md) | Vigente (ajusta el 350 y el 270; lo ajusta el 360) |
| 358 | ["Guarda para una emergencia" muestra cuánto te queda](358-guardar-muestra-lo-que-te-queda.md) | Vigente (ajusta el 286) |
| 359 | [Inicio sin cuentas queda fijo y completo](359-inicio-sin-cuentas-queda-fijo.md) | Vigente (completa el 346; ajusta el 324) |
| 360 | [El fondo verde claro y los botones que flotan](360-el-fondo-verde-claro-y-los-botones-que-flotan.md) | Vigente (ajusta el 357) |
| 361 | [La parte de arriba de Inicio es una sola figura](361-la-parte-de-arriba-de-inicio-una-sola-figura.md) | Vigente (ajusta el 308 y el 333) |
| 362 | ["Por qué te lo decimos" es una cuenta con su línea](362-por-que-te-lo-decimos-con-su-linea.md) | Vigente (ajusta el 286) |
| 365 | [Un color, una sola idea](365-un-color-una-sola-idea.md) | Vigente (completa el 272; ajusta el 357) |
| 363 | [Un lugar a la vez, y volver en plata](363-un-lugar-a-la-vez.md) | Vigente (ajusta el 271 y el 355) |
| 364 | [Un lugar antes de registrar](364-un-lugar-antes-de-registrar.md) | Vigente (extiende el 271 y el 293) |
| 368 | [Al transferir o retirar se ve pasar el dinero](368-ver-pasar-el-dinero.md) | Vigente (completa el 349) |
| 366 | [En la factura se nota qué se puede llenar](366-se-nota-que-se-puede-llenar.md) | Vigente (ajusta D2 del 347) |
| 369 | [La meta de un viaje, con un avión que avanza](369-la-meta-de-un-viaje-con-avion.md) | Vigente (ajusta D3 del 212 y D3 del 216) |
| 367 | [Volver y cerrar, con aro de metal](367-volver-y-cerrar.md) | Vigente (cambia D4 del 363) |
| 370 | [El tema claro y oscuro se escoge en "Tu perfil"](370-el-tema-en-tu-perfil.md) | Vigente (el 399 cambia D4; cambia el 273 D2; completa el 265) |
| 385 | [La primera vez, para todos](385-la-primera-vez-para-todos.md) | Vigente (cambia D4 del 383, D1 del 098, D6 del 106 y dónde va Volver del 367) |
| 387 | [El teclado de los valores hace cuentas](387-el-teclado-hace-cuentas.md) | Vigente (cambia D3 del 142, D2, D5 y D7 del 218, D3 del 219 y D4 del 221) |
| 386 | [Tino, grande o no sale, en los celulares pequeños](386-tino-grande-o-no-sale-en-los-pequenos.md) | Vigente (cambia D7 y D10 del 324, y el 348, en los celulares bajitos) |
| 390 | [Tino anota lo que hay, y el código de la familia son números](390-tino-escribe-y-el-codigo-con-numeros.md) | Aceptada (cambia el código de 8 letras del 096) |
| 388 | [Tino saluda de cerca, y todo encaja debajo](388-tino-saluda-de-cerca.md) | Vigente (cambia D7 del 324, el 351 y D2 del 386, solo en el nombre) |
| 391 | [El aviso es la pieza del lugar del que habla](391-el-aviso-del-color-del-lugar.md) | Vigente (cambia la caja de 301 D7 y 349) |
| 392 | ["¿Cómo te llamas?" con paisaje, y Finko abre de día o de noche](392-como-te-llamas-con-paisaje.md) | Aceptado (el 399 reemplaza D6; cambia 388 y 348 D5) |
| 384 | [El nivel se escoge en "Tu perfil"](384-el-nivel-en-tu-perfil.md) | Vigente (cambia parte del 267; completa el 370) |
| 371 | [La línea del fondo dice con el color qué queda y qué se usa](371-la-linea-del-fondo-con-sus-colores.md) | Vigente (ajusta el 360) |
| 372 | [Las cuentas y las tarjetas llevan el aspecto de su banco](372-tarjetas-con-el-aspecto-de-su-banco.md) | Vigente (cambia D1 y D2 del 210 y D1 del 135; completa el 051) |
| 380 | [Distribuir paga cada fijo desde su cuenta](380-distribuir-paga-desde-la-cuenta-de-cada-pago.md) | Vigente (cambia R2 del 018) |
| 377 | [El pago que no se guardó](377-el-pago-que-no-se-guardo.md) | Vigente (completa el 301) |
| 383 | [El total es el primer renglón](383-el-total-es-el-primer-renglon.md) | Vigente (reemplaza D4 del 378) |
| 382 | [La primera vez, a prueba de todo](382-la-primera-vez-a-prueba-de-todo.md) | Vigente (completa el 378, 271 y 120) |
| 378 | [La primera vez, sin tropiezos](378-la-primera-vez-sin-tropiezos.md) | Vigente (D4 lo reemplaza el 383; cambia parte de D5 del 346; completa el 363) |
| 381 | [Se llena un formulario fácil, y la factura sale al final](381-llenar-facil-y-la-factura-al-final.md) | Aceptada; en la app, por partes (cambia D2 y D3 del 347; reemplaza el 366 y el recibo del 276) |
| 375 | [Registrar cabe entero, sin deslizar](375-registrar-cabe-sin-deslizar.md) | Vigente (ajusta el 324) |
| 374 | [Guardar para una emergencia, con el valor en grande y su línea](374-guardar-para-una-emergencia-con-su-linea.md) | Vigente (ajusta el 286) |
| 373 | [La app responde al toque: reglas repartidas al publicar](373-la-app-responde-al-toque.md) | Vigente (amplía el 294; el 379 lo sigue) |
| 379 | [La app rápida en cualquier celular, y un tope para que siga así](379-la-app-rapida-en-cualquier-celular.md) | Vigente (sigue el 373; amplía el 294) |
| 351 | [La pantalla del nombre, en piezas que encajan](351-la-pantalla-del-nombre-en-piezas.md) | Vigente (cambia los colores de D5 del 348) |
| 353 | [Las categorías con grosor, y dos tonos que se confundían](353-las-categorias-con-grosor.md) | Vigente (completa el 322; cambia dos tonos del 319) |
| 354 | [La inversión por cumplirse dice cuánto recibes, y los botones de Inicio van en metal](354-la-inversion-dice-cuanto-recibes.md) | Vigente (ajusta el 345) |
| 352 | [La barra de abajo tiene relieve, y los botones de arriba miden lo mismo](352-la-barra-con-relieve-y-la-placa-pareja.md) | Vigente (ajusta el 330 y el 335) |
| 350 | [Las piezas de una ventana llevan color sin línea, y sus botones se ven para apretar](350-piezas-de-color-y-botones-que-se-aprietan.md) | Vigente (ajusta el 344 y el 349) |
| 396 | [Una sola familia de íconos en toda la app](396-una-sola-familia-de-iconos.md) | Aceptada, falta en la app (reemplaza la forma de 319, 322 y 353) |
| 397 | [Las puntas de las casillas en cuadrícula](397-las-puntas-en-cuadricula.md) | Aceptada, falta en la app (cambia D12 del 385) |
| 349 | [El aviso de un pago en piezas que encajan, y logos con cuerpo en claro](349-el-aviso-de-un-pago-y-los-logos-en-claro.md) | Vigente (ajusta el 301 y el 311) |
| 345 | [La tarjeta de un pago dice su sección con el color](345-la-tarjeta-de-un-pago.md) | Vigente (ajusta el 309) |
| 346 | [La pantalla del nombre queda fija](346-la-pantalla-del-nombre-queda-fija.md) | Vigente (completa el 324; ajusta el 115) |
| 347 | [La factura se ve como la que imprimen en la caja](347-la-factura-de-papel-termico.md) | Vigente (cambia D3 y D5 del 326 y D9 del 338) |
| 348 | [Tino saluda sin cuadro](348-tino-saluda-sin-cuadro.md) | Vigente (cambia D6 del 344; completa el 346) |
| 394 | [El paisaje y sus colores, en toda la primera vez](394-la-primera-vez-con-paisaje.md) | En curso: falta el visto (extiende el 392; cambia D10 y D22 del 385) |
| 395 | [Los colores de Finko no se confunden](395-los-colores-no-se-confunden.md) | En curso: falta el visto (ajusta el 272; completa el 365) |
| 400 | [Cómo se distribuye el texto](400-como-se-distribuye-el-texto.md) | Aceptada, falta en la app (completa DISENO, sección 6) |
| 402 | [El Calendario cuenta lo atrasado de otros meses](402-el-calendario-cuenta-lo-atrasado.md) | Aceptado (completa D1 del 081) |
| 404 | [El tope de ingresos para declarar renta, desde 2027](404-el-tope-de-renta-desde-2027.md) | Aceptada |
| 403 | [Entre cuentas propias no hay 4x1000](403-entre-cuentas-propias-no-hay-4x1000.md) | Aceptada (cambia D3 del 165) |
| 399 | [Finko abre como el celular](399-finko-abre-como-el-celular.md) | Aceptado (reemplaza D6 del 392; cambia D4 del 370) |
| 405 | [El tema oscuro, "Azul y piedra"](405-el-tema-oscuro-azul-y-piedra.md) | Aceptado, falta en la app D3 a D11 (cambia D22 del 381; completa el 360 y el 392) |
| 406 | [El fondo de día, crema con durazno](406-el-fondo-de-dia.md) | Vigente (cambia D1 del 360) |
| 407 | ["Decir tu nombre", como llegó a la app](407-decir-tu-nombre-en-la-app.md) | Vigente (lleva a la app el 405 en esta ventana; reemplaza D4 del 399) |
| 408 | ["¿Cuánto tienes?", como llegó a la app](408-cuanto-tienes-en-la-app.md) | Vigente (lleva a la app el 405 en esta ventana; reemplaza D12 del 405, la caneca del 363 y D3 del 390) |
| 409 | ["Anota dónde está tu dinero", como llegó a la app](409-anota-donde-esta-tu-dinero-en-la-app.md) | Vigente (lleva a la app el 405 en esta ventana; reemplaza en ella las casillas del 324 D8); D2 a D6 los reemplaza el 411 |
| 410 | ["¿Dónde tienes tu dinero?" en Inicio, como llegó a la app](410-donde-tienes-tu-dinero-en-inicio.md) | Vigente (lleva a la app el 405 D20; reemplaza en Inicio el 324 D8 y D10 y el 348 D1) |
| 411 | [Anotar el dinero, con tarjetas](411-anotar-el-dinero-con-tarjetas.md) | Vigente (reemplaza el 409 D2 a D6, el 385 D12 y el 405 D19) |
