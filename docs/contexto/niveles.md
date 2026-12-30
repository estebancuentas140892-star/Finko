# Ficha de contexto: Niveles de experiencia

> Revisado: 2026-12-30 (el signo de pregunta, según el nivel).

> Cómo Finko se adapta a cuánto sabe la persona de finanzas: Principiante, Intermedio y Avanzado sobre los mismos datos. Iniciativa NIV, [ADR 230](../DECISIONS/230-niveles-de-experiencia.md). Reglas de uso y plantilla en [`README.md`](README.md).
>
> **Qué NO buscar acá:** el perfil del niño (otra app, sin nivel: [`nino.md`](nino.md)); las pantallas completas de Análisis y Ajustes (sus fichas: [`analisis.md`](analisis.md) y [`configuracion.md`](configuracion.md)).

---

## Cómo se prueba un cambio en los tres niveles

Regla del usuario (2026-12-23, [`CLAUDE.md`](../../CLAUDE.md) sección 2). Aplica a todo cambio que se vea en la app o que mueva una cifra. Uno de solo documentación no la necesita.

**Cuándo:** después de que el usuario aprueba cómo se ve, no antes ([`METODO`](../METODO.md), sección 3). Mientras lo corrige no se prueba nada. Lo que falle va al lienzo, en "Qué encontré". Recorrer la app para dibujar su ventana sí se hace antes: es usarla, no probarla ([qué se toca](../relevo/lienzo-al-dia.md)).

**Más nivel no es más información** (regla del usuario, 2026-12-27): es información que ayuda a decidir algo más avanzado. En los tres, lo que no lleva a una decisión no se muestra.

| Nivel | Cómo es la persona | Qué se comprueba |
|---|---|---|
| **Principiante** | Empieza. Finko la guía, con consejos y pistas | Entiende qué hacer sin saber de finanzas, Finko le dice qué sigue y no le sobra nada en la pantalla |
| **Intermedio** | Ya organiza su dinero: pagos en dólares, límites, metas | Lo puede hacer completo, sin pasos de más, y los pesos de un cobro en otra moneda cuadran |
| **Avanzado** | Mira estadísticas, análisis e inversión | Las cifras dan igual en todas las secciones, y los consejos que ya conoce no estorban |

1. **En cada nivel, el camino entero:** crear, corregir, pagar o usar, y deshacer. Siempre con datos inventados.
2. **Más de una vez:** sin datos, con varios meses de datos y al cambiar de mes.
3. **Mirar las secciones conectadas,** no solo la que cambió: Inicio, Movimientos, Calendario y Análisis deben decir lo mismo.
4. **Cambiar de nivel a mitad de camino:** nada se pierde ni cambia de valor.
5. **En pantalla:** celular de 320 y 393, claro y oscuro, y computador si el cambio también vive ahí.
6. **Dejar una prueba automática** por cada nivel que se comporte distinto. El nivel se siembra con `config: { nivel: 'principiante' }`, como en `tests/e2e/niveles.test.js`.
7. **En el reporte,** qué se probó en cada nivel, qué falló y qué no se alcanzó a probar.

## El signo de pregunta, según el nivel

Regla de Esteban (2026-12-30), para todas las secciones y las cuatro cuentas. La palabra que confunde lleva al lado un signo de pregunta (`i-ayuda`); al tocarla se abre una ventana corta que dice qué es.

| Nivel | Qué palabras lo llevan |
|---|---|
| **Principiante** | Toda palabra del banco que no se usa a diario: cupo, fecha de corte, cuota de manejo, 4x1000, llave de Bre-B |
| **Intermedio** | Solo las que más se confunden: fecha de corte, 4x1000 |
| **Avanzado** | Ninguna |

1. **Lo obvio no lo lleva.** Si se entiende igual sin esa ayuda, no va. La misma palabra, una sola vez por tarjeta o pantalla.
2. **La ventana:** qué es, en una o dos frases, y un ejemplo con cifras que sumen, si es de dinero. Con los números de la persona cuando los hay.
3. **Cada frase, comprobada** en una fuente oficial antes de publicarla.
4. **Se toca toda la palabra,** no solo el signo: 44 px. El lector de pantalla dice "Qué es: fecha de corte".

El primer ejemplo: [la tarjeta](../relevo/cobros-de-la-tarjeta.md).

## Cada logo, ícono o dibujo, en todos sus tamaños

Regla de Astrid (2026-12-29), para las cuatro cuentas. Se mira antes de mostrarlo y otra vez antes de publicarlo.

1. **Buscar dónde sale** en la app y en qué tamaños. Los logos de banco van hoy de 21 a 61 px: 21 en Día a día; 22 a 28 en la factura, Inicio y la lista de bancos; 34 a 42 en las listas; 48 y 61 en los cuadros.
2. **Verlo a tamaño real en cada uno,** en claro y en oscuro. Ampliado engaña: lo que se junta solo se nota en pequeño.
3. **Pasa si** se reconoce sin leer el nombre, sus líneas no se juntan y sus letras se leen.
4. **Si no pasa,** lleva una versión para pequeño: más aire entre las líneas, y menos relieve y sombra. No cambian su forma, su inclinación ni su color.

**El ejemplo:** a 40 px, la sombra llenaba los espacios entre las tres franjas de Bancolombia. Se separaron, se adelgazaron apenas y perdieron sombra. **Falta,** cada uno en el turno de su sección: Bancolombia y el "plata" de Daviplata, de 28 px para abajo.

## Y como lo usaría cualquier persona

Regla del usuario (2026-12-28), para **todo** diseño que apruebe, en cualquier ventana. Va después de aprobarlo y antes de publicarlo, en claro y en oscuro. Se piensa en quien nunca ha usado una app, en quien va con afán y en quien no ve, no oye o no puede usar bien las manos.

| Se prueba | Cómo |
|---|---|
| **Toques al azar** | Por toda la pantalla y en los bordes; dos y tres veces en lo mismo; abrir y cerrar diez veces |
| **Escribir lo que no es** | Vacío, solo espacios, letras donde van números, emojis, algo larguísimo, y pegar un mensaje completo |
| **Dejarlo a medias** | Cerrar, volver, girar el celular, quedarse sin internet o abrir otra ventana mientras algo carga |
| **Ver poco o nada** | Letra al doble, alto contraste y lector de pantalla: qué dice, en qué orden y si el error se escucha |
| **Mover poco las manos** | Una sola mano, celular acostado y solo teclado. Lo que se toca, de 44 px o más |

Pasa si nunca se pierde lo escrito, nada queda trabado y cada error dice qué hacer. Lo que falle se arregla y deja su prueba automática. Lo que no se pudo probar (un celular o un lector reales) se dice.

---

## Niveles de experiencia (NIV, [ADR 230](../DECISIONS/230-niveles-de-experiencia.md))

- **Objetivo**          : que cada persona vea Finko con la profundidad que le sirve, sin tres apps, sin datos distintos y sin bloquear funciones. El nivel decide qué se muestra primero, nunca qué se guarda.
- **Estado actual**     : en evolución (tarjeta NIV). **NIV.1 cerrada (2026-12-17)**: el dato y la tabla, elegir al empezar y en Ajustes, Novedades para quien ya usaba Finko y Análisis en Principiante ("tu mes en tres respuestas"; desde el ADR 266, "Así va tu mes": te entró, salió, te queda y "Fíjate en esto" con `consejosDelMes()`). Avanzado ve por ahora lo mismo que Intermedio y Ajustes lo dice. **NIV.2a (2026-12-20)**: Principiante no ve Inversión en la navegación salvo que ya tenga una (D12). **NIV.2b (2026-12-20)**: Principiante sin estrategia de deudas y en pesos (D13); Avanzado sin consejos (D14). **NIV.2c (2026-12-21)**: Principiante con "puedes gastar" en Inicio y qué deuda atender primero (D15); Avanzado sin Gastos fantasma, sin "Finko revisó tus deudas" y sin el aviso de suscripciones (D16). **NIV.2e (2026-12-23)**: pagar en otra moneda se ofrece desde Intermedio; en Principiante, solo a quien ya la usa (D17).
- **Verificado contra** : ADR 384 (2026-12-28, `ui/hoja-perfil.js`). Antes: NIV.3a (2026-12-24, `analisis/cierre-mes.js`) y NIV.2e (2026-12-23, SW v1072, `infra/nivel.js` y lo de otra moneda). Antes: ADR 266 (2026-12-21, SW v1032).

**Dónde vive**

| Pieza | Archivo | Ancla | Nota |
|---|---|---|---|
| Los tres niveles, la tabla y el evento (D1, D3, D6) | `modules/infra/nivel.js` | `NIVELES`, `NIVEL_POR_DEFECTO`, `NIVEL_AL_EMPEZAR`, `_PIEZAS`, `ve()`, `nivelActual()`, `datosNivel()`, `elegirNivel()` | única fuente: una sección pregunta con `ve(pieza)` y no lee `S.config.nivel` directo |
| El dato | `modules/core/state.js` | `config.nivel` en `createInitialState()` | `'intermedio'`; ausente o raro se lee igual (D5). Sin bump de schema |
| Al empezar no se pregunta: Principiante (ADR 271 D1) | `modules/ui/onboarding.js` | `_enviarNombre()` guarda `NIVEL_AL_EMPEZAR` | la propuesta de ver más detalle es `tocaMasDetalle()` en `ui/primeros-pasos.js`, una vez (`config.masDetalleVisto`) |
| "Tu nivel" en "Tu perfil", el teléfono ([ADR 384](../DECISIONS/384-el-nivel-en-tu-perfil.md)) | `modules/ui/hoja-perfil.js` | `_htmlNivel()`, `_elegirNivel()`, acción `nivel-elegir` | CSS `.hoja-perfil__nivel` y `.nivel-barras` en `styles/botones-y-ventanas.css`; Buscar lo encuentra con `SOLO_AL_BUSCAR` (`infra/partes.js`) |
| "Cómo ves Finko" en Ajustes, el computador (D4) | `modules/dominio/config/view.js` / `index.js` | `_renderNivel()`, bloque en "Tu cuenta"; acción `config-nivel` → `_elegirNivel()` | CSS `.config-nivel*` en `styles/components/config.css` |
| Novedades para quien actualiza (D5) | `modules/core/constants.js` | `NOVEDADES_POR_VERSION[953]` "Finko a tu medida" | quien llega nuevo arranca al día y no la ve |
| Análisis en Principiante (D7) | `modules/dominio/analisis/logic.js` / `esencial.js` / `view.js` / `index.js` | `tuMesEnTresRespuestas()`; `htmlTuMesEsencial()`, `fraseBalanceEsencial()`, `htmlVolverAEsencial()`, `verAnalisisCompleto()`; rama al inicio de `renderAnalisis()`; acciones `analisis-ver-completo` y `analisis-ver-esencial`, escucha `nivel:cambio` | CSS `.ana-esencial*` al final de `styles/components/analysis.css`, el mismo en teléfono y escritorio |
| Lo que la navegación ofrece según el nivel (D12) | `modules/infra/nivel.js` / `modules/ui/piezas.js` | `seMuestra()`, `seOfreceLugar()`, `_CON_DATOS`, `_PIEZA_DE_LUGAR`; `sincronizarPiezas()` pone `hidden` en cada `[data-pieza]` | marcados: el enlace del sidebar (`index.html`) y la pestaña de Ahorro (`bloque-ahorro.js`); además filtran la hoja de ayuda de Ahorro (`orientacion.js`) y los accesos del asistente de distribución |
| Lo que ve cada nivel dentro de las secciones (D13, D14) | varios | `ve('deudas-estrategia')` en `compromisos/views/estrategia.js` y el acceso de `tesoreria/views/distribucion.js`; `ve('porcentajes')` en `gastos/view.js` (leyenda y comparativo) y `compromisos/views/lista.js` (`_barraDeuda`); `ve('consejos')` en `presupuesto/view.js`, `ahorro/view.js` (`_renderNudgeTasa`), `gastos/index.js` (aviso del avance), `infra/avisos.js` (`_AVISOS_DE_CONSEJO` en `avisosDeHoy`) y la nota de la tarjeta de reparto | un consejo nuevo pregunta `ve('consejos')`; un hecho, no |
| Lo que Principiante recibe de más y Avanzado de menos (D15, D16) | varios | `ve('puedes-gastar')` en `infra/render.js` (`_pintarLibre()`, `#saldo-libre` de `index.html`) con `cuantoPuedesGastar()` de `infra/estado-obligacion.js`; `ve('deuda-primero')` en `htmlDeudaPrimero()` (`compromisos/views/estrategia.js`, la llama `lista.js`) con `deudaPrimero()` de `logic/motor-deudas.js`; `ve('consejos')` en `_renderInsightHormigas()` (`gastos/view.js`), `htmlEntradaPlanSalida()` y `suscripciones-varias` en `_AVISOS_DE_CONSEJO` | CSS `.hero-inicio__libre*` (`domain.css`, `identidad.css`, `responsive.css`) y `.sugerencia.deuda-primero` (`identidad.css`) |
| El interés y el cupo total en la tarjeta de crédito, solo en Avanzado (ADR 372) | `tesoreria/views/cuentas.js` | `ve('tarjeta-detalle')` en `_datosDeTarjeta()` | los demás los ven en su ficha |
| "Registrar" escrito debajo del + ([ADR 307](../DECISIONS/307-la-barra-con-la-moneda-dorada.md) D4) | `index.html` / `modules/infra/nivel.js` | `data-pieza="nombre-registrar"` | solo en Principiante; el tamaño de la moneda cambia con ella en `styles/aspecto.css` |
| Ofrecer otra moneda (D17) | varios | `seMuestra('otra-moneda')` en `_filas()` y "¿Qué es?" de `ui/mano.js`, `pantallaDelNuevo()` de `ui/anotar-fijo.js`, `corregir` de `ui/recibo-fijo.js` y `renderFormGastoFijo()` | lo que ya viene en otra moneda (`m.moneda`, `a.enMoneda`) se muestra siempre, para poder corregirlo |
| El total de cada fin de mes (NIV.3a, [ADR 299](../DECISIONS/299-el-total-de-cada-fin-de-mes.md)) | `modules/dominio/analisis/cierre-mes.js` / `index.js` | `cierreDelMes()`, `cierresAlDia()`; `_guardarCierreDelMes()` | escribe `S.cierresMes` en los tres niveles; nada lo muestra todavía. Pruebas: `cierre-mes.test.js` (unitaria y de navegador) |

**Recursos**: `S.config.nivel`; evento `nivel:cambio` (`{ nivel }`); íconos `i-ahorro`, `i-presupuesto`, `i-bar-chart`; Tino `explica`; tokens `--fk-cat-*` para las barras de categoría (por la propiedad `--tramo`).

**Dependencias y relaciones**: `infra/nivel.js` usa `save()` y `EventBus`. Lo leen Análisis, Ajustes y el onboarding. Ajustes repinta todo con `renderAll()`; Análisis además vuelve a la vista del nivel al oír `nivel:cambio`. `config.nivel` viaja a la nube con el resto de `config` (sin el PIN, ADR 096).

**Riesgos**:
- Una pieza que no está en `_PIEZAS` se ve en todos los niveles. Al sumar una pantalla por nivel, agregar su pieza ahí; si no, Principiante la ve igual que Intermedio.
- "Ver el análisis completo" es estado del módulo (`_verCompleto`) y se apaga al salir de `#analisis` en el `hashchange`. Si Análisis gana otra forma de entrar sin cambiar el hash, revisar que no quede abierto.
- Ocultar una pestaña de un par (`.bloque-tabs__par`) lo deja de una columna con `:has(> [hidden])` en `identidad.css`; una pestaña nueva con pieza en otro riel necesita la misma regla o deja hueco.
- Un enlace nuevo a un lugar con pieza (hoy solo `#inversion`) debe llevar `data-pieza` o preguntar `seOfreceLugar()`; si no, Principiante lo ve.
- "Puedes gastar" depende de que los fijos y las deudas estén anotados: en el teléfono, sin pagos anotados o sin su fecha va el total y se pide anotarlos ([ADR 314](../DECISIONS/314-puedes-gastar-en-grande.md)). Es igual en los tres niveles; Principiante lee además cuánto es por día. Usa el motor de "Pagar los N" con el último día del mes como "hoy"; si ese motor cambia, la cifra cambia con él.
- "¿Cuánto te entró?" suma `S.ingresosPuntuales`: un ingreso fijo cuenta cuando queda registrado como recibido, no cuando se espera.

**Cambios pendientes**: ninguno conocido fuera de la tarjeta NIV (NIV.2d y NIV.3 a NIV.5).

**Cambios realizados**: 2026-12-17 NIV.1: la base, elegir el nivel y Análisis en Principiante (detalle en CHANGELOG). 2026-12-21 ADR 266: Análisis sencillo con consejos.
2026-12-20 NIV.2a: Inversión fuera de la navegación de Principiante.
2026-12-20 NIV.2b: Principiante sin estrategia de deudas y en pesos; Avanzado sin consejos.
2026-12-20 NIV.2a fix: sin hueco en las pestañas de Ahorro.
2026-12-21 NIV.2c: Principiante con "puedes gastar" y qué deuda primero; Avanzado con menos avisos.
2026-12-23 NIV.2e: pagar en otra moneda, desde Intermedio.
2026-12-24 NIV.3a: Finko guarda el total de cada fin de mes en los tres niveles, sin mostrarlo.
2026-12-28 ADR 384: el nivel se escoge en "Tu perfil" en el teléfono; solo Avanzado dice que lo trae todo.

**Observaciones**: el ADR 230 acota el ADR 003 en Avanzado (desde NIV.3) y reabre la nota 1 del D3 del ADR 024 (el ingreso como flujo en Análisis; en NIV.1, solo en Principiante). Respeta el ADR 087: el panel de Avanzado irá en Análisis con un enlace desde Inicio.
