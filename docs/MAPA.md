# El mapa de Finko

> Este archivo responde **una sola pregunta: qué tiene cada pantalla y dónde vive en el código.** Se lee antes de tocar una sección, en vez de recorrer el código.
> Lo cuida `tests/unit/mapa.test.js`: si una pieza cambia de archivo o llega una nueva sin anotar, las pruebas fallan.
> NO contiene: para qué sirve cada sección ([OBJETIVO](OBJETIVO.md), sección 3), cómo se ve ([DISENO](DISENO.md)), riesgos e historia ([`contexto/`](contexto/README.md)) ni cómo está construida la app ([ARCHITECTURE](ARCHITECTURE.md)). Techo: 26 KB.
> Revisado: 2026-12-29.

**Contenido:** 1. Cómo se usa. 2. La app de un vistazo. 3. Inicio. 4. Registrar (el +). 5. Gastos. 6. Ahorro. 7. Más. 8. Primer uso y niño. 9. Lo que comparten todas. 10. Si toco un dato, qué más cambia.

---

## 1. Cómo se usa

1. Buscar la pantalla. La tabla va **de arriba abajo, como se ve en el teléfono**.
2. Abrir solo el archivo y la función de la pieza que se va a cambiar.
3. Leer su ficha antes de programar: ahí están los riesgos.
4. Mirar la sección 10: qué otras pantallas usan ese dato.
5. Al terminar, si una pieza nació, cambió de archivo o se fue, corregir su renglón **en ese mismo cambio**.

**Cómo leer las rutas:** todas salen de `modules/`. `dominio/gastos/dia.js` es `modules/dominio/gastos/dia.js`.
El computador usa otras vistas: casi siempre el `view.js` de la misma carpeta ([escritorio](contexto/escritorio.md)).

---

## 2. La app de un vistazo

| En la barra | Pantallas | Dirección | Carpeta en `dominio/` |
|---|---|---|---|
| **Inicio** | Inicio | `#dash` | sin carpeta propia: vive en `ui/` e `infra/` |
| **Gastos** | Día a día | `#gast` | `gastos/` |
| | Fijos | `#fijos` | `compromisos/` |
| | Deudas | `#deudas` | `compromisos/` |
| | Límites | `#presupuesto` | `presupuesto/` |
| **El +** | Registrar | se abre encima | `documentos/` entiende la voz, la foto y el mensaje |
| **Ahorro** | Fondo | `#fondo` | `ahorro/` |
| | Reservas | `#apartados` | `apartados/` |
| | Metas | `#metas` | `metas/` |
| | Inversión | `#inversion` | `inversiones/` |
| **Más** | Mis cuentas | `#tesoreria` | `tesoreria/` |
| | Movimientos | `#movimientos` | `movimientos/` |
| | Me deben | `#personales` | `personales/` |
| | Calendario | `#agenda` | `agenda/` |
| | Análisis | `#analisis` | `analisis/` |
| | Ajustes | `#config` | `config/` |

**Sin pantalla propia:** `resumen/` (avisos de Inicio en el computador), `logros/` (se guardan en silencio), `informes/` (el PDF y el Excel), `import/` y `export/` (los gastos en CSV), `aprende/` y `nino/` (la app del niño).

**Cada carpeta por dentro:** `logic.js` hace las cuentas, `view.js` o `telefono.js` dibuja, `index.js` responde a los toques.

**Iguales en casi todas:** la portada de color con la cifra y el ojo; las pestañas (`ui/bloque-gastos.js`, `ui/bloque-ahorro.js`); al final, "¿Cómo funciona?" (`ui/orientacion.js`, `ponerComoFunciona()`).

---

## 3. Inicio

Ficha: [`inicio`](contexto/inicio.md), [`por-resolver`](contexto/por-resolver.md), [`consejos`](contexto/consejos.md). Estilos: `inicio.css`, `por-resolver.css`, `consejos.css`.

| Pieza | Qué muestra | Dónde |
|---|---|---|
| Saludo | El nombre y el botón del perfil | `infra/render.js`, `updSaludo()` |
| La cifra grande | "Puedes gastar", "Te faltan" o "En total tienes" | `infra/inicio.js`, `cifraDeInicio()`; la pinta `infra/render.js`, `updSaldo()` |
| La frase de abajo | De dónde sale esa cifra y "Ver opciones" | `ui/inicio-mes.js`, `htmlPortada()` |
| Dónde está el dinero | En total, bancos, efectivo y el fondo | `infra/render.js`, `_partesDeTuDinero()` |
| Los tres cuadros | Urgente, Pendientes y Consejos, uno abierto a la vez | `ui/inicio-grupos.js`, `enGrupos()` y `htmlGrupos()` |
| Qué entra en cada cuadro | Pagos vencidos, límites pasados, arriendo | `ui/por-resolver.js`, `pendientesDeInicio()` |
| | Lo que se está saliendo de control | `ui/inicio-cuidado.js`, `cuidadosDeHoy()` |
| | El consejo del día | `ui/consejos-cuales.js` escoge; `ui/consejos.js` lo muestra |
| | "Tu semana con Tino" | `ui/semana.js` |
| La tarjeta de una cosa | Franja, valor y botones | `ui/inicio-grupos.js`, `htmlCosa()` |
| "No se guardó el pago" | Al celular le falta espacio: el pago no quedó y se intenta otra vez | `ui/pago-sin-guardar.js`, `quedoElPago()` |
| Quien reúne todo | Junta los avisos y repinta | `ui/atencion-hoy.js`, `renderAtencionHoy()` |
| Recién llegado | Lo que se ve con casi nada anotado. Sin cuentas: "¿Dónde tienes tu dinero?" | `ui/primeros-pasos.js`, `renderPrimerosPasos()`; `ui/lugares.js`, `htmlLugaresDeInicio()`; `carriel.css` |

**Se abre desde aquí:** "Ver opciones" (`ui/inicio-plan.js`), el perfil, el nivel y el tema (`ui/hoja-perfil.js`), "Qué bueno verte" y "Ponte al día" (`ui/regreso.js`), pagar un fijo (`ui/recibo-fijo.js`) o una deuda (`ui/recibo-deuda.js`).

**Solo en el computador:** `ui/por-completar.js`, `dominio/resumen/view.js` y `dominio/compromisos/views/dashboard.js`.

---

## 4. Registrar (el +)

Ficha: [`anotar`](contexto/anotar.md), [`mano`](contexto/mano.md), [`documentos`](contexto/documentos.md), [`captura`](contexto/captura.md). Estilos: `entrada.css`, `anotar.css`, `mano.css`, `apunte.css`, `tres-preguntas.css`, `factura-viva.css`, `factura-sellada.css`.

| Pieza | Qué hace | Dónde |
|---|---|---|
| Qué abre el + | Decide según la sección | `ui/anotar-puerta.js`, `ui/anotar-seccion.js` |
| Cómo empieza | "¿Qué quieres anotar?" y cómo contarlo, con Tino | `ui/entrada.js` |
| En Inicio y Día a día | "Apunte rápido", el formulario | `ui/apunte.js` |
| En las demás | "¿Qué anotamos?" | `ui/anotar.js`; su dibujo, `ui/anotar-vista.js` |
| Las formas de contarlo | Hablar, foto, mensaje o escribir | `ui/formas.js`, `ui/voz.js` |
| Entender lo dicho | De la frase a los datos | `dominio/documentos/entender.js`, `ui/lo-dicho.js` |
| Leer una foto o un PDF | Texto, total, fecha y lugar | `dominio/documentos/motor.js`, `dominio/documentos/logic.js` |
| Leer el mensaje del banco | Valor, comercio y cuenta | `dominio/documentos/mensajes.js` |
| Llenar a mano | Un solo formulario para todo | `ui/mano.js`; qué pide cada tipo, `ui/mano-tipos.js`; su dibujo, `ui/mano-vista.js` |
| Llenar un gasto | Cuánto, en qué y con qué, de a una pregunta | `ui/tres-preguntas.js` |
| La factura con su sello | Sale al aprobar un gasto y al tocarlo | `ui/factura-sellada.js` |
| Guardar | Usa las funciones de cada sección | `ui/mano-guardar.js` |
| Al terminar | "Quedó en...", con Ver y Deshacer | `ui/quedo-en.js` |

- **Las cuentas de cada forma:** `ui/anotar-datos.js`, `ui/anotar-tipos.js` y `ui/mano-datos.js`.
- **Casos especiales:** un pago fijo (`ui/anotar-fijo.js`), una factura con varios servicios (`ui/anotar-reparto.js`, `ui/reparto.js`, `ui/reparto-vista.js`), otra moneda (`ui/en-moneda.js`), una tarjeta nueva (`ui/agregar-tarjeta.js`), nadie tiene cuenta todavía (`ui/pedir-lugar.js`).
- **La factura que se llena:** `ui/factura-viva.js`, `ui/factura.js`.
- **En el computador:** `ui/registrar.js`.

---

## 5. Gastos

### Día a día

Ficha: [`dia-a-dia`](contexto/dia-a-dia.md), [`gastos`](contexto/gastos.md). Estilos: `dia.css`.

| Pieza | Qué muestra | Dónde |
|---|---|---|
| Portada | Lo gastado en el mes, sin fijos ni deudas | `dominio/gastos/dia.js`, `_cabeza()` |
| Dos cuadros | Historial y En qué se va | `infra/cuadros.js`, `htmlCuadros()` |
| Historial | Esta semana día por día, y las anteriores | `dominio/gastos/dia.js`, `_historial()` y `_dias()` |
| En qué se va | Las categorías en piezas | `dominio/gastos/dia.js`, `_enQueSeVa()` |
| Tocar algo | Su factura con el sello, la categoría o el mes. Se corrige en el recibo | `ui/factura-sellada.js`, `ui/recibo-gasto.js` |

Las cuentas: `dominio/gastos/dia-datos.js`.

### Fijos

Ficha: [`fijos-telefono`](contexto/fijos-telefono.md), [`gastos-fijos`](contexto/gastos-fijos.md). Estilos: `fijos.css`.

| Pieza | Qué muestra | Dónde |
|---|---|---|
| Portada | Lo que falta pagar y una hojita por pago | `dominio/compromisos/views/fijos.js`, `htmlArribaFijos()` y `_hojas()` |
| Lo de esta semana | El pago en grande, con "Ya lo pagué" | `dominio/compromisos/views/fijos.js`, `_grande()` |
| Lo demás y lo pagado | Una lista por fecha | `dominio/compromisos/views/fijos.js`, `_lista()` |
| Tocar un pago | Pagarlo, corregirlo, pausarlo o borrarlo | `ui/recibo-fijo.js`; su dibujo, `ui/fijo-vista.js` |

Las cuentas: `dominio/compromisos/logic/fijos-mes.js`. Lo que hace cada botón: `dominio/compromisos/acciones-fijo.js`.

### Deudas

Ficha: [`deudas-telefono`](contexto/deudas-telefono.md), [`deudas`](contexto/deudas.md). Estilos: `deudas.css`.

| Pieza | Qué muestra | Dónde |
|---|---|---|
| Portada | Lo que debe en total y cuándo termina | `dominio/compromisos/views/deudas-telefono.js`, `htmlArribaDeudas()` |
| Este mes | La cuota que toca | `dominio/compromisos/views/deudas-telefono.js`, `_laQueToca()` |
| Qué pagar primero | Bola de nieve o avalancha, y por qué | `dominio/compromisos/views/deudas-telefono.js`, `_quePagarPrimero()` |
| Tus deudas, en orden | La lista numerada y las ya pagadas | `dominio/compromisos/views/deudas-telefono.js`, `htmlAbajoDeudas()` |
| Tocar una deuda | Pagar, abonar, corregir | `ui/recibo-deuda.js`; su dibujo, `ui/deuda-vista.js` |

Las cuentas: `dominio/compromisos/logic/deudas-plan.js`. Lo que hace cada botón: `dominio/compromisos/acciones-deuda.js`.
**Niveles:** en Principiante no sale la estrategia, solo cuál deuda va primero.

### Límites

Ficha: [`limites-telefono`](contexto/limites-telefono.md), [`limites`](contexto/limites.md). Estilos: `limites.css`.

| Pieza | Qué muestra | Dónde |
|---|---|---|
| Portada | Lo que queda, la barra y los días que faltan | `dominio/presupuesto/telefono.js`, `_cabeza()` y `htmlBarraLimite()` |
| Tus límites | Cada uno: lo que queda o cuánto se pasó | `dominio/presupuesto/telefono.js`, `_tusLimites()` |
| Sin límite | Categorías con gasto y sin tope | `dominio/presupuesto/telefono.js`, `_sinLimite()` |
| Gastos pequeños | Cuántos y cuánto suman | `dominio/presupuesto/telefono.js`, `_pequenos()` |
| Tocar un límite | Verlo, cambiarlo o quitarlo | `ui/recibo-limite.js` |

Las cuentas: `dominio/presupuesto/limites-mes.js`.

**De las cuatro pestañas:** el encabezado, `ui/bloque-gastos.js`; la hoja Resumen, `ui/resumen-apartado.js`; un gasto que era fijo, o al revés, `ui/pasar-a-fijos.js`.

---

## 6. Ahorro

Las pestañas: `ui/bloque-ahorro.js`. Los formularios: `ui/tarjeta-viva.js`. Estilos: `components/analysis.css`, `identidad.css`.

### Fondo

Ficha: [`ahorro`](contexto/ahorro.md).

| Pieza | Qué muestra | Dónde |
|---|---|---|
| Portada | Cuántos meses cubre, lo que hay y lo que falta | `dominio/ahorro/view.js`, `_renderFondoTelefono()` |
| Tu compromiso del mes | Cuánto apartar | `dominio/ahorro/view.js`, `_compromisoTelefono()` |
| Aportes | Lo guardado, por fecha | `dominio/ahorro/view.js`, `_aportesTelefono()` |

### Reservas

Ficha: [`apartados`](contexto/apartados.md).

| Pieza | Qué muestra | Dónde |
|---|---|---|
| La lista | Lo reunido y cada reserva | `dominio/apartados/view.js`, `renderListaApartados()` |
| Una fila | Cuánto tiene y para cuándo | `dominio/apartados/detalle.js`, `htmlFilaReserva()` |
| Tocar una reserva | Aportar, usar o corregir | `dominio/apartados/detalle.js`, `htmlDetalleApartado()` |

### Metas

Ficha: [`metas`](contexto/metas.md). Estilos del viaje: `viaje.css`.

| Pieza | Qué muestra | Dónde |
|---|---|---|
| Portada | Lo reunido en todas y lo que falta | `dominio/metas/view.js`, `_renderFranjaMetas()` |
| El fondo primero | Un renglón, si el fondo va incompleto | `dominio/metas/view.js`, `_lineaFondo()` |
| Una fila | El avance de cada meta | `dominio/metas/detalle.js`, `htmlFilaMeta()` |
| La meta de un viaje | La ruta con el avión | `dominio/metas/viaje.js` |

### Inversión

Ficha: [`inversion`](contexto/inversion.md). **Niveles:** en Principiante, solo si ya tiene una.

| Pieza | Qué muestra | Dónde |
|---|---|---|
| Toda la pantalla | Lo invertido, su etapa y la lista | `dominio/inversiones/detalle.js`, `htmlInversionTelefono()` |
| Tocar una inversión | Cuándo vence, cuánto gana y cobrarla | `dominio/inversiones/detalle.js`, `htmlDetalleInversion()` |

---

## 7. Más

El menú: `ui/menu-mas.js`, `htmlMas()`. El buscador: `ui/buscar.js`; con qué palabras se encuentra cada parte, `infra/partes.js`. Guardar una copia y recuperarla: `ui/copia.js`, con su contraseña en `ui/contrasena-respaldo.js`. Estilos: `ubicarse.css`.

### Mis cuentas

Ficha: [`mis-cuentas`](contexto/mis-cuentas.md). Estilos: `tarjetas-de-banco.css`.

| Pieza | Qué muestra | Dónde |
|---|---|---|
| Portada | El dinero en cuentas | `dominio/tesoreria/views/cuentas.js`, `renderHeroTesoreria()` |
| Tus cuentas | Una tarjeta por banco, con sus colores | `dominio/tesoreria/views/cuentas.js`, `renderListaCuentas()` |
| Tus tarjetas | Las de crédito: dinero prestado, no suma | `dominio/tesoreria/views/cuentas.js`, `renderTarjetasTC()` |
| Transferir o retirar | Entre cuentas propias o a efectivo | `dominio/tesoreria/views/transferencias.js`, `renderBotonTransferir()`; lo que se ve al pasar, `ui/dinero-pasa.js` |
| Tu ingreso | El sueldo y los demás ingresos | `dominio/tesoreria/views/ingresos.js`, `renderListaIngresos()` |
| Reparte tus... | El asistente para repartir un ingreso | `dominio/tesoreria/views/distribucion.js`, `renderDistribucionIngreso()` |
| 4x1000 | Cuál cuenta está exenta | `dominio/tesoreria/views/cuentas.js`, `renderGMFIndicador()` |

### Movimientos

Ficha: [`movimientos`](contexto/movimientos.md).

| Pieza | Qué muestra | Dónde |
|---|---|---|
| Buscar y filtrar | La barra; la hoja de filtros | `dominio/movimientos/view.js`, `renderFiltrosMovimientos()`; `dominio/movimientos/hoja.js` |
| La lista | Por mes y por día, de todas las secciones | `dominio/movimientos/view.js`, `renderMovimientosCompletos()` |
| De dónde salen | Se arma con lo guardado en cada sección | `dominio/movimientos/logic.js` |
| Descargar | El PDF o el Excel de un mes | `dominio/informes/index.js` |
| Deshacer | Quitar un movimiento y lo que causó | `ui/deshacer-movimiento.js` |

### Me deben

Ficha: [`me-deben`](contexto/me-deben.md).

| Pieza | Qué muestra | Dónde |
|---|---|---|
| Toda la pantalla | El total y tres grupos: vencido, sin fecha y con fecha; al final, los pagados | `dominio/personales/telefono.js`, `htmlPersonalesTelefono()` |
| Tocar un préstamo | Lo que han devuelto, anotar un pago | `dominio/personales/telefono.js`, `htmlDetallePrestamo()` |

### Calendario

Ficha: [`calendario`](contexto/calendario.md).

| Pieza | Qué muestra | Dónde |
|---|---|---|
| Portada | Lo que queda del mes, lo que entra y lo que sale, con lo atrasado | `dominio/agenda/telefono.js`, `_htmlBanda()` |
| El mes | Los días con sus marcas | `dominio/agenda/telefono.js`, `_htmlMes()` |
| Lo que viene y lo pagado | Dos listas por fecha | `dominio/agenda/telefono.js`, `_htmlLoQueViene()` y `_htmlPagados()` |
| Tocar un día | Lo de ese día | `dominio/agenda/telefono.js`, `htmlTacoDia()` |
| Recordatorios | Los que escribe la persona | `dominio/agenda/hoja-recordatorio.js` |

### Análisis

Ficha: [`analisis`](contexto/analisis.md), [`informes`](contexto/informes.md).

| Pieza | Qué muestra | Dónde |
|---|---|---|
| En Principiante | Su mes en pocas líneas | `dominio/analisis/esencial.js`, `htmlTuMesEsencial()` |
| Tus gastos | El periodo, la gráfica y en qué gasta | `dominio/analisis/telefono.js`, `_htmlTusGastos()` y `_htmlEnQueGastas()` |
| Lo que Finko encontró | Lo llamativo de sus gastos | `dominio/analisis/telefono.js`, `_htmlEncontro()` |
| Tu situación | Lo que tiene, lo que debe y su salud | `dominio/analisis/telefono.js`, `_htmlTuSituacion()` |
| Tu informe | La descarga | `dominio/informes/view.js` |

### Ajustes

Ficha: [`configuracion`](contexto/configuracion.md), [`niveles`](contexto/niveles.md), [`nube`](contexto/nube.md).

| Pieza | Qué muestra | Dónde |
|---|---|---|
| Tú | El nombre. El nivel, en Inicio: `ui/hoja-perfil.js` (en el computador, `_renderNivel()`) | `dominio/config/view.js`, `_htmlYo()` |
| Valores al día | Dólar, usura y salario mínimo | `dominio/config/view.js`, `_htmlValoresTelefono()`; los trae `infra/indicadores.js` |
| Tu información | Copia, nube y candado | `dominio/config/nube-view.js`, `dominio/config/bloqueo.js` |
| Finko y Borrar todo | Instalar, compartir, documentos legales | `dominio/config/view.js`, `_renderTelefono()`; `ui/compartir-finko.js` |
| Familia y tus categorías | Los hijos; las categorías propias | `dominio/config/familia-view.js`, `dominio/config/categorias-view.js` |

---

## 8. Primer uso y niño

| Pieza | Qué hace | Dónde |
|---|---|---|
| Las dos primeras pantallas | El nombre, dónde está el dinero y cuánto hay | `ui/onboarding.js`, `ui/lugares.js`, `infra/nombre-persona.js` |
| Aceptar lo legal | Cada vez que cambian los términos | `ui/aceptacion-legal.js` |
| Candado | Pide el PIN al abrir | `ui/bloqueo-acceso.js` |
| La app del niño | Su primera vez, quién la usa y el teléfono de un adulto | `ui/onboarding-nino.js`, `ui/quien-usa.js`, `ui/telefono-adulto.js`; ficha [`nino`](contexto/nino.md) |

Estilos: `primer-uso.css`, `nombre.css` (el nombre y lo que comparte con el valor), `valor.css` (cuánto hay), `anota.css` (dónde está el dinero), `components/nino.css`, `components/aprende.css`.

---

## 9. Lo que comparten todas

**Antes de crear una pieza nueva, buscarla acá.** Una pieza que ya existe se usa, no se copia.

| Para... | Usar |
|---|---|
| arrancar la app, responder a un toque, ir a otra sección | `ui/bootstrap.js`, `ui/actions.js`, `ui/shell.js`, `infra/router.js`, `ui/volver.js`, `ui/accion-arranque.js` |
| abrir y cerrar una ventana | `ui/modales.js`, `ui/hojas.js`, `ui/mini-hoja.js`, `ui/detalle-fila.js`, `ui/barra-en-hoja.js` |
| confirmar o avisar | `ui/confirm.js`, `ui/toast.js`, `ui/celebraciones.js` |
| escribir dinero, letras y fechas | `ui/teclado-finko.js`, `ui/calculadora.js` (sus cuentas), `ui/teclado-flotante.js`, `ui/teclado-letras.js`, `ui/teclado.js`, `ui/texto-telefono.js`, `ui/miles.js`, `ui/calendario-finko.js` |
| armar un formulario | `ui/preguntas.js`, `ui/papel.js`, `ui/captura-telefono.js`, `ui/formulario-sabido.js` |
| decir cómo quedó un pago | `ui/cifras-del-pago.js`, `ui/barra-del-fondo.js`, `ui/cobro-moneda.js` |
| comparar varias bolsas | `ui/comparador.js` |
| mostrar algo según el nivel | `infra/nivel.js`, con `ve()`; en la barra, `ui/piezas.js` |
| íconos, logos y colores | `infra/icons.js`, `infra/marcas.js`, `infra/bancos.js`, `infra/tonos.js`, `infra/logo-suelto.js` |
| escribir un valor o una fecha | `infra/utils.js`, `f()` |
| explicar una sección | `ui/orientacion.js`; en el computador, `ui/proposito.js` |
| avisar versión nueva o instalar | `ui/sw-aviso.js`, `ui/novedades.js`, `ui/install-prompt.js` |
| que todo quepa y responda bien al dedo | `ui/franja.js`, `ui/sin-zoom.js`, `ui/toque.js`, `ui/tejas.js`, `ui/placeholder.js`, `ui/letra.js` |

**Sin uso, por borrar** (tarjeta LIM.1): `ui/hamaca.js` y `ui/inicio-avanzado.js`. La lista completa: `pnpm run sin-uso --todo`.

---

## 10. Si toco un dato, qué más cambia

Todo se guarda en `S` (`core/state.js`) con `infra/crud.js`. Al cambiar un dato se prueban **todas** las pantallas de su renglón.

| Dato en `S` | Se anota en | También cambia |
|---|---|---|
| `gastos` | Día a día | Inicio, Límites, Fijos y Deudas (sus pagos son gastos), Mis cuentas (el saldo), Movimientos, Calendario, Análisis, informe |
| `compromisos` (fijos y deudas) | Fijos y Deudas | Inicio (la cifra y Urgente), Calendario, Mis cuentas (las tarjetas), Fondo (los meses que cubre), Análisis |
| `cuentas` | Mis cuentas | Inicio y todo lo que pregunta "¿De dónde sale?" |
| `ingresos` e `ingresosPuntuales` | Mis cuentas | Inicio, Calendario, Fondo, Límites, Movimientos y Análisis |
| `transferencias` y `ajustesSaldo` | Mis cuentas | Movimientos e informe |
| `ahorro` | Fondo | Inicio (la cifra y las fichas), Metas, Inversión, Análisis |
| `apartados` | Reservas | Inicio, Movimientos, Análisis |
| `metas` | Metas | Inicio, Calendario, Movimientos, Análisis |
| `inversiones` | Inversión | Inicio, Calendario, Movimientos, Análisis |
| `presupuestos` | Límites | Inicio, Día a día, Análisis |
| `personales` | Me deben | Inicio, Movimientos, Análisis, Más |
| `recordatorios` | Calendario | Inicio |
| `categoriasPersonalizadas` | Al anotar y en Ajustes | Toda lista de categorías |

**Un dato nuevo** pide migración (`core/storage.js`) y sumarlo a "Borrar todo" (`dominio/config/borrado.js`) y a `llegada()` (`ui/primeros-pasos.js`).
