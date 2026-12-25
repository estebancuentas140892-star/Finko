# Tablero - Transversal

> Revisado: 2026-12-24.

> Satélite de [`BOARD.md`](../BOARD.md) (afecta varias secciones). Reglas de uso, plantilla de tarjeta y skill `triaje-tarea`: ver el índice.

> **Poda del 2026-11-13 ([ADR 138](../DECISIONS/138-la-poda-del-tablero-del-13-de-noviembre.md)).** Quedó lo que corrige una cifra que el usuario lee o algo que le estorba. Lo que salió (REV.4, REV.5 absorbida, DEC.1, DV.2d, PERF.13 a PERF.15, 18 rebanadas de HF, APR.3f) y por qué vive en ese ADR, no acá: **una idea que coincida con una de ellas se contrasta primero con el 138.**

---

## Transversal (afecta varias secciones)

### ASP.3 - Lo que falta del estilo nuevo en Inicio
- Prioridad  : media
- Estado     : pendiente, dibujado y aprobado en la ventana 2 del lienzo
- Área       : code
- Objetivo   : tres casos que ASP.2 dejó por fuera porque piden lógica nueva ([ADR 301](../DECISIONS/301-el-estilo-nuevo.md), "Lo que falta"): la tarjeta "No se guardó el pago", con lo que la persona alcanzó a escribir; la pregunta "¿Todavía tienes eso?" cuando vuelve después de mucho tiempo; y el primer renglón de quien empieza.
- Secciones  : Inicio
- Archivos   : `modules/ui/atencion-hoy.js`, `modules/ui/regreso.js`, `modules/ui/primeros-pasos.js`, `styles/aspecto.css`
- Depende de : nada
- Modelo     : ver la skill `elegir-modelo`

### LIM.1 - Borrar la hamaca y lo que el primer uso dejó sin entrada
- Prioridad  : baja
- Estado     : pendiente, pide confirmación (borra archivos y pruebas)
- Área       : code
- Objetivo   : retirar `modules/ui/hamaca.js` con sus pruebas y `assets/tino/tino-hamaca.svg` (ADR 284, ya no se ven), `limiteDeLaAlerta()` de Límites y, si nadie la quiere en Mis cuentas, la oferta de salario al crear una cuenta de nómina (`_ofrecerSalario`, ADR 271); y lo que el [ADR 283](../DECISIONS/283-deudas-dice-por-cual-empezar.md) dejó sin entrada en el teléfono: `_renderInventarioDeudas`, `_renderFilaInventario`, `_renderVacioDeudas`, `setGrupoDeudas`, la acción `comp-ver-grupo`, la hoja del plan y el papel del abono del teléfono
- Secciones  : Inicio, Mis cuentas, Deudas
- Archivos   : `modules/ui/hamaca.js`, `modules/dominio/tesoreria/`, `modules/dominio/compromisos/views/`, `styles/identidad.css` (`.deudas-puerta*`, `.deuda-inv__*`: algunas clases siguen en uso)
- Depende de : nada
- Modelo     : baja, esfuerzo bajo

> **Auditoría de rendimiento 2026-07 completa** (PERF.0 a PERF.4 cerradas, ver [`scripts/perf/BASELINE.md`](../../scripts/perf/BASELINE.md)). Los dos hallazgos que siguen mandando: `renderSmart()` ya evita el recálculo cruzado, y guardar cuesta ~5 ms debounced, así que la persistencia NO se reescribió ([ADR 030](../DECISIONS/030-persistencia-diferir-rewrite-salvaguarda-cuota.md); sus disparadores del D4 quedaron acotados a dos, T1 y T2, por el [ADR 068](../DECISIONS/068-perf5-sale-del-tablero-disparadores-verificables.md)). **Disciplina obligatoria de toda tarjeta PERF: correr `pnpm perf` antes y después y comparar contra BASELINE.md**, y `pnpm perf:fluidez` si la tarjeta toca CSS, modales, navegación o animaciones (PERF.11, 2026-10-28: lo que happy-dom no ve). Lo que PERF.11 y PERF.12 midieron y no corrigieron (PERF.13 a PERF.15) salió con el ADR 138 D4: el arranque quedó como umbral de MV2.28, y lo demás ya estaba bajo lo que se nota. Sus cifras son de ese instrumento (CPU 4x, 3.000 gastos).

> **Iniciativa "INT.1 - Interfaz de escritorio", completa** (ADR 059, aceptado 2026-08-02). Fuente única del chrome de escritorio, 8 decisiones en 8 rebanadas. Móvil no cambia. **Las ocho rebanadas cerradas** (INT.1a a INT.1h); detalle e historia en el CHANGELOG y [`contexto/escritorio.md`](../contexto/escritorio.md). **INT.1g cerró el 2026-08-12 sin tarjeta propia** (dentro de una sesión sobre MT.6a) y quedó sin documentar hasta la auditoría del 2026-08-17: su único caso real es el compromiso mensual de Fondo, en [`ahorro.md`](../contexto/ahorro.md). **Coordinar con AH.7a** (mismo marcado de nav, otra plataforma).

> **Diferida del [ADR 068](../DECISIONS/068-perf5-sale-del-tablero-disparadores-verificables.md): la migración a IndexedDB (antes PERF.5) ya no es tarjeta.** Su decisión, su alcance fijado (blob-en-IDB, no store por colección) y sus **dos** disparadores verificables viven en ese ADR, que reemplaza los tres del ADR 030 D4. **No re-auditar el código ante un pedido de ejecución:** la verificación está hecha y fechada allí; basta mirar si T1 o T2 cambiaron de estado. Al reabrirse nace como tarjeta nueva. Lo que salió a la luz con ese ADR ya cerró completo: **PERF.9** (2026-08-14, columna de caracteres en el harness) y **PERF.10** (2026-08-14, dos rebanadas). T1 ya tiene instrumento: detalle en [`scripts/perf/BASELINE.md`](../../scripts/perf/BASELINE.md).

> **Iniciativa Dirección Visual premium** ([ADR 033](../DECISIONS/033-direccion-visual-premium.md)), cerrada. DV.2d salió con el ADR 138 D4: Tino explica los vacíos. Los ocho dibujos de muestra de `assets/svg/ilustraciones/` y la rama `il-` de `emptyArt()` se pueden borrar como limpieza de paso.

> **Iniciativa REV, la revisión de Esteban del 2026-11-13** (14 puntos en Registro, Inicio, Deudas, Movimientos y General). La tanda 1 cerró con el [ADR 137](../DECISIONS/137-revision-del-13-de-noviembre-tanda-1.md); el ADR 138 D3 recortó lo que quedaba. "Pagar desde varias cuentas" no genera tarjeta: ya existe y se deja así (registra lo que pasa en el banco, un débito por cuenta). **El ojo sigue siendo uno solo** (REV.4 descartada, ADR 106 D3).

> **Iniciativa SIT.1: cada dato en su sitio, completa** ([ADR 202](../DECISIONS/202-cada-dato-en-su-sitio.md), lienzo "Finko móvil: cada dato en su sitio"): SIT.1a a 1d cerradas el 2026-11-26. Los chips de categoría se quedan como están (decisión de Esteban, ADR 202).

> **Iniciativa SIT.2: lo esencial en la fila, el resto en la factura, completa** ([ADR 203](../DECISIONS/203-lo-esencial-en-la-fila-el-resto-en-la-factura.md), entrega de Claude Design en `Entrega Claude/`): SIT.2a a 2c cerradas el 2026-11-27. Movimientos con la fila de Día a día (D10) queda fuera: si se quiere, entra por triaje.

> **Iniciativa ENT: un teclado para cada dato, completa** ([ADR 218](../DECISIONS/218-un-teclado-para-cada-dato.md), pedido directo con el lienzo "Finko · Un teclado para cada dato"): ENT.1 a ENT.5 cerradas el 2026-12-06. Falta probarla en un iPhone y el Redmi reales; si algo falla, entra por triaje. Ficha: [`contexto/entrada.md`](../contexto/entrada.md).

#### ENT.6 - El teclado del dinero hace cuentas (pedido de Esteban del 2026-12-24)
- Prioridad  : media
- Estado     : requiere ADR (cambia D3 del [142](../DECISIONS/142-formularios-por-tarea.md), D5 del 218 y D3 del [219](../DECISIONS/219-captura-guiada.md)); el dibujo va en [`relevo/dia-a-dia.md`](../relevo/dia-a-dia.md), punto 2
- Área       : ambos
- Objetivo   : sumar, restar, multiplicar y dividir donde se escribe el valor, sin salir a la calculadora. Los cuatro signos van en los tres niveles. Se guarda el total, no la cuenta
- Riesgo     : la cuarta columna ya la ocupa "Siguiente" o "Listo" (`.kp--accion`), que pasa encima del teclado, a lo ancho; el campo `data-miles` solo admite cifras, así que la cuenta va aparte; `centavosActivos()` cambia "000" por la coma
- Secciones  : todas las que piden dinero
- Archivos   : `modules/ui/teclado-finko.js` (`aplicarTecla`, `htmlTecladoFinko`, `montarTecladoFinko`), `modules/ui/teclado-flotante.js`, `styles/components/captura.css`, `styles/apunte.css`
- Depende de : nada. El dibujo quedó aprobado el 2026-12-25 (Registrar, "Hacer una cuenta")
- Aceptación : pruebas de la cuenta (a medias, menos de cero, entre cero, × después de sumar) y teclas de 44 o más en 320 px, en los tres niveles
- Modelo     : ver la skill `elegir-modelo`

> **Iniciativa GUI: captura guiada, en curso** ([ADR 219](../DECISIONS/219-captura-guiada.md), pedido directo con el lienzo "Finko · Captura guiada"; sus CAP.0 a CAP.8 son aquí GUI.0 a GUI.8 porque "CAP.1" ya existía). GUI.1 y GUI.2 cerradas el 2026-12-06 (paso N de M, "Anterior", "Siguiente" entre preguntas y como cuarta columna del teclado); GUI.3, GUI.4, GUI.5a y GUI.7 cerradas el mismo día (teclado de letras de Finko en los nombres de Deudas y Me deben, sus sugerencias, las letras en Metas, Reservas e Inversiones, y la ayuda con Tino) y, el 2026-12-09, GUI.6 (el ingreso fijo con su papel, editar una reserva con la tarjeta viva y Agregar cuenta en el mismo progreso) y GUI.5b (las letras en Gastos fijos). Sigue GUI.5c (letras en la categoría nueva de un gasto). GUI.0 (medir en el teléfono) y GUI.8 (probar con personas) esperan el iPhone y el Redmi reales. Ficha: [`contexto/entrada.md`](../contexto/entrada.md).

> **Iniciativa ORI.1: orientación, vacíos y Tino en el teléfono** ([ADR 215](../DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md), aceptada 2026-12-04, pedido directo con el lienzo "Finko · Orientación, vacíos y Tino (móvil)"). ORI.1a cerrada (D2 a D4: el (?), la hoja "¿Para qué sirve?", el puente y la primera visita como piezas); ORI.1b cerrada (D1, D4 y D6: los vacíos de Ahorro); ORI.1c cerrada (D1, D4 y D6: Mis cuentas y Me deben); ORI.1d cerrada (D3 y D4: los puentes de Gastos); ORI.1e cerrada (D1, D6 y D7: Más, Movimientos, Calendario y Análisis); ORI.1f cerrada (D5: la guía de Inicio, la hamaca y "Atención hoy"); ORI.1g cerrada (D5 a D7: el error de saldo, las poses y el riel). ORI.2a cerrada (seis dibujos); queda ORI.2b, cinco. Ficha: [`contexto/orientacion.md`](../contexto/orientacion.md).

#### MEJ - Nueva etapa de mejoras (pedido de Esteban del 2026-12-17)
- Prioridad  : alta
- Estado     : MEJ.1 a MEJ.6 y MEJ.6c cerradas (2026-12-17, 18 y 23, [ADR 226](../DECISIONS/226-proteger-y-arrancar-bien.md), [227](../DECISIONS/227-primera-cuenta-e-ingresos.md), [229](../DECISIONS/229-tu-letra-y-tus-categorias.md), [231](../DECISIONS/231-los-pagos-que-avisa-tu-banco.md), [233](../DECISIONS/233-informes-en-excel-y-pdf.md), [237](../DECISIONS/237-recordatorios-en-el-calendario-del-telefono.md) y [292](../DECISIONS/292-tus-recordatorios.md)); siguen MEJ.6b, MEJ.7 y MEJ.8, una a la vez, cada una con su ADR
- Área       : ambos
- Objetivo   : las mejoras del pedido, en el orden del plan aprobado (documento "Finko: auditoría y plan de la nueva etapa de mejoras", cinco decisiones aprobadas en una tarjeta).
- Secciones  : varias, según la etapa
- Archivos   : según la etapa
- Depende de : nada
- Modelo     : capacidad alta, esfuerzo medio
- Qué falta  :
  1. MEJ.6b Web Push por Supabase solo con cuenta en la nube (reabre el ADR 066 D1); en iPhone, además, con Finko en la pantalla de inicio.
  2. MEJ.7 Adjuntos: fotos y documentos en el teléfono (IndexedDB) para gastos, deudas y cuentas, sobre el almacén de documentos del escáner de recibos si ya está hecho (una sola base); la nube, con tope por persona, después (ADR nuevo).
  3. MEJ.8 Pulido visual: íconos e indicadores con Tino al frente; el texto que no cabe se desplaza solo, con movimiento reducido.

#### LEC - Lector de recibos y documentos (pedido de Esteban del 2026-12-17)
- Prioridad  : alta
- Estado     : LEC.1 a LEC.5b, LEC.6a y LEC.7 cerradas, [ADR 228](../DECISIONS/228-lector-de-documentos-en-el-telefono.md), [232](../DECISIONS/232-guardar-documentos-en-el-telefono.md) y [234](../DECISIONS/234-leer-documentos-reales.md); LEC.8 (IA con internet, [ADR 241](../DECISIONS/241-leer-recibos-con-ia-abierta.md)) en código, falta publicar la función; sigue LEC.6b
- Área       : ambos
- Objetivo   : escanear recibos, facturas y comprobantes en el teléfono, gratis y sin nube, y registrar el movimiento solo con la confirmación de la persona.
- Secciones  : Registrar, Gastos, Gastos fijos, Deudas y Movimientos
- Archivos   : `modules/dominio/documentos/`, `modules/infra/lector-pesos.js`, `vendor/`
- Depende de : nada (corpus de precisión: `tests/unit/datos/lector-corpus.json`)
- Modelo     : capacidad alta, esfuerzo medio
- Qué falta  :
  1. LEC.6b Calidad: tiempos y memoria en teléfono, 320 a 430 px, sin conexión e informe final; en Tesseract, la línea grande y suelta del total y las columnas de un tiquete angosto.
  2. DIC.2 Cuéntale a Finko ([ADR 242](../DECISIONS/242-cuentale-a-finko.md) y [243](../DECISIONS/243-cuentale-a-finko-en-cada-apartado.md)) en un iPhone instalado y un Android reales (¿"Hablar" responde o solo el teclado?); afinar las reglas del apartado con frases reales; varios gastos en una frase, si las frases reales lo piden.

#### NIV - Niveles de experiencia (pedido de Esteban del 2026-12-17, ADR 230)
- Prioridad  : alta
- Estado     : NIV.1 a NIV.2c, NIV.2e y NIV.3a cerradas ([ADR 230](../DECISIONS/230-niveles-de-experiencia.md), [299](../DECISIONS/299-el-total-de-cada-fin-de-mes.md)); siguen NIV.2d y NIV.3 a NIV.5, una a la vez. NIV.3 tiene su propuesta aprobada ([`estadisticas-avanzado.md`](../relevo/estadisticas-avanzado.md)) y espera el diseño de Análisis
- Área       : ambos
- Objetivo   : que cada nivel (Principiante, Intermedio, Avanzado) vea Finko con la profundidad que le sirve, sobre los mismos datos y sin bloquear nada.
- Secciones  : Inicio, Gastos, Deudas y Análisis
- Archivos   : `modules/infra/nivel.js` (la tabla `_PIEZAS`: cada rebanada suma sus piezas ahí y pregunta con `ve()`), más los de cada sección
- Depende de : NIV.3 y NIV.4, del diseño de Análisis en Claude Design
- Modelo     : capacidad alta, esfuerzo medio
- Qué falta  :
  1. NIV.2d La tarjeta de reparto del ingreso en pesos para Principiante (hoy dice "Hoy X% · lo recomendado es Y%").
  2. NIV.3 Avanzado: la pestaña "Estadísticas" de Análisis, con las preguntas 1 a 4 de la propuesta, una por una; el lenguaje técnico explicado (D8). Ajustes deja de decir "por ahora ves lo mismo que en Intermedio".
  3. NIV.4 "¿Crece lo que tengo?" (pregunta 5), con los meses que ya guarda `S.cierresMes` (ADR 299).
  4. NIV.5 Finko sugiere avanzar de nivel, sin cambiarlo solo.
- No duplicar: el informe en PDF y Excel ya existe (MEJ.5, [ADR 233](../DECISIONS/233-informes-en-excel-y-pdf.md); el PDF con forma de extracto desde el [ADR 240](../DECISIONS/240-el-pdf-del-informe-con-forma-de-extracto.md)); NIV.3 no arma otro.

#### ORI.2 - Los dibujos nuevos de Tino (ADR 215 D7)
- Prioridad  : media
- Estado     : ORI.2a cerrada (2026-12-05: `anota`, `ataja`, `separa`, `factura`, `frasco` y `cuenta`); ORI.2b espera cinco SVG de Esteban
- Área       : ambos
- Objetivo   : que cada lugar tenga la pose que cuenta lo que se hace allí, sin interinas.
- Secciones  : Gastos (Día a día y los avisos de Límites y de pago), Ahorro (Metas), Análisis
- Archivos   : `assets/tino/`, `modules/infra/ilustraciones.js` (`TINO_ORIGINAL`, `POSE_TINO_INTERINA`), `service-worker.js`
- Depende de : los SVG de Esteban, con las fichas del lienzo "Finko · Orientación, vacíos y Tino (móvil)", página 5 ("Inventario de SVG")
- Modelo     : capacidad media, esfuerzo bajo
- Qué falta  :
  1. Prioridad 2: `tino-catalejo.svg` (Metas), `tino-grafica.svg` (Análisis).
  2. Prioridad 3 (avisos con datos): `tino-sorpresa.svg`, `tino-sorpresa-cabeza.svg`, `tino-fantasma.svg`.
  3. Al llegar cada uno: medir su caja contra el `viewBox` (ficha [`identidad.md`](../contexto/identidad.md), Riesgos), sumarlo a `TINO_ORIGINAL`, `assets/tino/` y el SW, y borrar su línea de `POSE_TINO_INTERINA`. El código de cada pantalla ya pide la pose por su nombre.

#### REV.3b - La app instalada tiene tus datos y la versión publicada
- Prioridad  : alta
- Estado     : pendiente (absorbe REV.5, ADR 138 D3): primero una prueba en un iPhone real y los datos del teléfono de Esteban
- Área       : ambos
- Objetivo   : (1) en iOS la app instalada no comparte `localStorage` con Safari: quien se registra en Safari e instala abre una app vacía. Ofrecer instalar antes del registro en iOS, o avisarlo en el modal; además el iPad no se detecta (`_esIOS()`), los pasos suponen Safari con Compartir abajo y no se detecta el navegador de otra app. (2) El 2026-11-13 producción servía la v693 completa y el aviso "Hay una versión nueva" se pinta bien, pero el teléfono de Esteban seguía en la vieja. Faltan: el número de Acerca de Finko (`1.0.0 (NNN)`), el mensaje de "Buscar actualización", iPhone o Android y desde qué dirección está instalada (si no es finko-brown.vercel.app, no recibe lo que se publica)
- Archivos   : `modules/ui/install-prompt.js`, `index.html` (`#modal-install-ios`), `modules/ui/onboarding.js`, `modules/infra/sw-register.js`, `modules/infra/actualizacion.js`, `modules/ui/sw-aviso.js`, `service-worker.js`
- Depende de : la prueba en el iPhone y esos datos
- Aceptación : en un iPhone, quien instala Finko encuentra sus datos (o fue avisado antes de registrarse), y en el teléfono de Esteban Acerca de Finko muestra la versión publicada. En la misma prueba: el modo escritura de FORM.2a (con el teclado abierto en Nueva deuda se ven la pregunta, el campo, su ayuda y el botón; la ✕ no queda bajo la hora en la app instalada) y el campo sobre el teclado de REV.2b, y toda la iniciativa FORM.2 (ADR 142): Registrar gasto con el teclado de Finko, las mini-hojas, las preguntas de crear y la ficha del gasto. Y la Nota de Registrar gasto sin el destello de arriba al abrir el teclado (GAS.3, ADR 156 D8: verificado solo con el área visible emulada)



> **Iniciativa SUS: Finko reconoce el tipo de gasto** ([ADR 146](../DECISIONS/146-finko-reconoce-el-tipo-de-gasto.md)). Hormiga, fantasma y vampiro sin preguntarle al usuario qué son. SUS.1a (la plataforma de cada suscripción, `marcaId`) SUS.1b (el chip de hormiga sale del formulario) SUS.2a (Mecato, subcategorías y "¿gusto o necesidad?", [ADR 147](../DECISIONS/147-gusto-o-necesidad-hormiga-sin-adivinar.md)) SUS.2b (hormiga es lo pequeño que es un gusto), SUS.2c (la pregunta al repetirse) y SUS.2d (corregir y ver lo aprendido) cerraron el 2026-11-15: SUS.2 completa. SUS.1c (el aviso de varias suscripciones) también. El ícono de Mecato es cola de diseño de Esteban: hoy usa `c-hormiga`. Los vectores de las seis plataformas nuevas son cola de diseño de Esteban, sin tarjeta: entran a `assets/svg/logos/streaming/` y se suman con su `simbolo`.

#### SUS.1d - Vampiro: lo que pagas sin comprar nada
- Prioridad  : baja
- Estado     : no iniciar. Esteban la dejó para más adelante el 2026-11-15 ("mirar cómo lo vamos a implementar")
- Área       : ambos
- Objetivo   : cuota de manejo, intereses de deudas y 4x1000 como un solo hallazgo, "lo que pagas sin comprar nada" (ADR 146 D7). Los seguros atados a un crédito no tienen dato propio
- Opciones   : (1) tarjeta en Análisis con la cifra del mes, la recomendada: es para mirar con calma, no pide acción hoy; (2) aviso en Atención hoy como `suscripciones-varias`, más ruidoso porque estos cobros llegan cada mes
- Depende de : que Esteban elija la superficie
- Aceptación : por definir con la superficie

> **IV.4 - Iconografía dirigida post-color, cerrada 2026-08-15.** Metáfora de movimiento en los dos iconos que el triaje del 2026-07-08 señaló como ilegibles: Avalancha (`i-mountain`) cambia el punto estático del pico por un trazo desnudo de dos golpes cortos + la chispa al final del recorrido (cae por la ladera, no se queda arriba); Bola de nieve (`i-snowball`) suma un arco de rastro (trazo desnudo, mismo patrón que la puerta de `i-home`) detrás del círculo chico. Se descartó el boceto de 3 chispas en cascada del 2026-08-14 por violar la regla 3 del ADR 023 (un solo punto de valor); la solución final conserva un único `circle` de chispa. Esteban delegó la decisión final ("toma tú las decisiones") en vez de esperar el dibujo en Illustrator: geometría verificada por bbox (sin composición visual real en esta sesión, mismo límite que el 2026-08-14). `assets/svg/iconos/simbolos/mountain.svg` + `snowball.svg`, sprite de `index.html`.

> **Iniciativa MK.3 - Las marcas que faltaban** ([ADR 172](../DECISIONS/172-las-marcas-que-faltaban.md), aceptada 2026-11-18). Fuente única de las empresas que se ofrecen como opción: operadores móviles, software, juegos, ViX y dónde está una inversión. Criterio para entrar: activa en 2026, con pago recurrente y nombre que la gente reconoce. **Una empresa nueva se integra acá como fila, no abre tarjeta suelta.**

---

## Iniciativa HF - Un hecho financiero se informa una sola vez

> Brief, triaje, riesgos y preguntas P1 a P8 (resueltas): **[ADR 091](../DECISIONS/091-un-hecho-financiero-se-informa-una-vez.md)**. El [ADR 138](../DECISIONS/138-la-poda-del-tablero-del-13-de-noviembre.md) D2 dejó el plan en seis tarjetas: **ninguna espera ya a la ficha 18 ni al cierre de MOV.1**. **HF.1d y HF.3e cerraron el 2026-11-15** con los [ADR 143](../DECISIONS/143-todo-cambio-de-saldo-deja-registro.md) y [144](../DECISIONS/144-lo-que-finko-muestra-fuera-de-la-app.md). **HF.1b cerró el 2026-11-13** con el [ADR 139](../DECISIONS/139-la-naturaleza-de-un-gasto.md): cada gasto tiene su naturaleza (`infra/naturaleza.js`) y cada vista su lente; las filas nuevas de HF.1c y HF.1d se clasifican con esa tabla. La Fase 0 cerró (HF.0a a HF.0j; la f y la g salieron sin código). Lo que se conectaba con el banco (HF.4 y HF.5a) vive en NUBE.4. Todos los datos de prueba son inventados.

---

## Iniciativa APR - Aprende y aplícalo

> Handoff de Claude Design "Finko · Aprende y aplícalo" (35 tableros, octubre 2026), triado el 2026-10-24. Fuente única: **[ADR 092](../DECISIONS/092-aprende-y-aplicalo-la-capa-de-aprendizaje.md)**. **Desde el [ADR 101](../DECISIONS/101-finko-del-adulto-decide-no-ensena.md) la capa es solo del niño**: el adulto no ve Aprende ni Tu progreso (capa de aprendizaje del adulto) y **[ADR 093](../DECISIONS/093-perfiles-en-el-dispositivo-y-modo-nino.md)** (perfiles, modo niño y tutor), los dos en Propuesta. **La Fase 1 (APR.1a a APR.1d) cerró el 2026-10-24** sin esperar a las fichas 17 y 19 de MOV.1 (decisión en chat, resolución al final del ADR 092); cada rebanada se sube a `main` al cerrar. Las catorce dudas del handoff quedaron resueltas por defecto con la propuesta del diseño; **P1 del ADR 093** ("Olvidé mi PIN" con niños) se resolvió el 2026-10-24 con su recomendación. La GU.1 (guía por navegación) sigue dueña de banners y hints: esta iniciativa no los toca. El catálogo de ilustraciones del niño entra por `scripts/sync-sprite.py` (el pipeline que dejó DV.2d).

> **APR.3f salió del tablero (ADR 138 D4).** Las ocho unidades y la ubicación desde los 10 años están escritas (2026-10-25) y una prueba mide la voz del ADR 093 D6. Lo que faltaba, la revisión pedagógica registrada, es trabajo de una persona, como la del abogado en LEG: cuando exista, sus correcciones entran como tarjeta.

> **Fase 5 - Tino, completa** (APR.5a y APR.5b, [ADR 094](../DECISIONS/094-tino-el-guatin.md) y [ADR 095](../DECISIONS/095-tino-en-el-sprite.md)): la ronda 2 entró al sprite del niño el 2026-11-15, menos "meta cumplida", que no cabe en 16 KB.

---

## Iniciativa NUBE - Finko en la nube con Supabase

> Decisión, las cuatro razones del ADR 043 revisadas, seguridad y Ley 1581: **[ADR 096](../DECISIONS/096-finko-en-la-nube-con-supabase.md)**, fuente única, con su resolución en implementación. Cuenta opcional, copia local que manda (offline-first intacto). **NUBE.0 a NUBE.2 cerradas el 2026-10-27; NUBE.2b y NUBE.3 el 2026-10-28** (MOV.1 en pausa por decisión en chat): proyecto `finko-prueba` en São Paulo, cuenta por correo solo para invitados, sincronización por registro entre dispositivos, borrar la cuenta completa y el teléfono del niño vinculado con un código del padre; detalle en [`contexto/nube.md`](../contexto/nube.md). **Pendiente del dueño de la cuenta**: SMTP propio en Supabase para que el correo de acceso llegue a los probadores. Plan gratis mientras Finko es de prueba; plan pago antes de abrir cuentas a personas fuera del grupo de prueba.

#### NUBE.4 - Bancos (absorbe HF.4a a HF.4f y HF.5a)
- Estado : no iniciar; pide su propio ADR (finanzas abiertas en Colombia). **Absorbe** la Fase 4 del ADR 091 (movimiento externo, conciliación, bandeja, aprender la categoría por descripción; compartir texto salió a MEJ.4, [ADR 231](../DECISIONS/231-los-pagos-que-avisa-tu-banco.md)) y la Fase 5 (Finko Conectado, que exige derogar el ADN 3, el ADR 043 D1 y D4 y el ADR 066 D1): las tres son traer movimientos del banco (ADR 138 D2). Leer el extracto en PDF (antes HF.4d) salió al [ADR 264](../DECISIONS/264-leer-el-extracto-del-banco.md): queda la conciliación, la bandeja y Finko Conectado; el diseño de cada pieza sigue escrito en el 091.

