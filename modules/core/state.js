/**
 * state.js - singleton mutable S + EventBus.
 *
 * Reglas:
 * - S es la ÚNICA fuente de verdad. Toda la app comparte la misma referencia.
 * - Se exporta la referencia directa (no una copia) para permitir mutación.
 * - No hay reactivity ni proxies. Mutación es manual + save() + EventBus.emit().
 * - Schema versión: 1 (definida en _version). Migraciones en storage.js.
 */

import { SMMLV, ACCESOS_INICIO_DEFAULT, ultimaVersionNovedadesConocida } from './constants.js';

/**
 * @typedef {Object} CuotaManejo
 * @property {number} monto      COP/mes que cobra el banco por la cuenta.
 * @property {number} diaCobro   1-31. Día del mes en que se cobra.
 */

/**
 * @typedef {Object} DatosTransferencia
 * Datos públicos que el usuario comparte cuando alguien le va a consignar a
 * esta cuenta (MC.14). Solo identificadores públicos: nunca contraseñas,
 * tokens ni credenciales. Todos los campos son opcionales entre sí; el
 * objeto completo es `null` si el usuario no activó "guardar datos de
 * transferencia" o los dejó todos vacíos.
 * @property {string} [numeroCuenta]  Número de cuenta o de producto.
 * @property {Llave[]} [llaves]       MC.19 (ADR 170 D1, v57): hasta 7 llaves de
 *                                    Bre-B. Reemplaza a `llave`, `tipoLlave` y
 *                                    `alias`, que la migración convierte.
 */

/**
 * @typedef {Object} DatosPago
 * A dónde se le paga a alguien (PAG.1, ADR 175 D1): solo en el gasto fijo y
 * en la deuda con una persona. Opcional y sin migración; `null` sin datos.
 * @property {string} [titular]       A nombre de quién.
 * @property {Llave} [llave]          Una sola llave de Bre-B.
 * @property {string} [entidad]       El banco o la billetera (id de BANCOS_CO).
 * @property {string} [numeroCuenta]  Si no tiene llave.
 * @property {string} [referencia]    Contrato o referencia de pago.
 */

/**
 * @typedef {Object} Llave
 * Una llave de transferencia (ADR 170 D1 a D3).
 * @property {string} tipo   Uno de `TIPOS_LLAVE`.
 * @property {string} valor  Como se guarda: el celular solo con sus dígitos,
 *                           el documento sin puntos, el correo en minúsculas.
 */

/**
 * @typedef {Object} Cuenta
 * @property {string} id
 * @property {string} nombre
 * @property {string} banco
 * @property {string} tipo            Tipo de cuenta (ver TIPOS_CUENTA).
 * @property {number} saldo           Saldo actual en COP.
 * @property {string|null} [icono]    Opcional (CAT.2e). Id de símbolo del catálogo
 *                                    compartido (`ICONOS_CATEGORIA_PERSONALIZADA`),
 *                                    elegido con el picker solo cuando `banco==='Otro'`
 *                                    (que no tiene glifo propio). `null` en cualquier
 *                                    otro caso, nunca ausente.
 * @property {boolean} activa
 * @property {string} fechaCreacion   ISO 8601.
 * @property {CuotaManejo|null} [cuotaManejo]  Opcional (v5). Si está, el
 *                                             dominio tesoreria crea
 *                                             automáticamente un Compromiso
 *                                             fijo mensual vinculado.
 * @property {boolean} [sinCuotaManejo] ADR 372: true si la persona dijo que no se la
 *                                     cobran. Ausente o false, sin `cuotaManejo`: no se sabe.
 * @property {boolean|null} [exenta4x1000] GMF.1 (ADR 165): true si es la cuenta
 *                                     marcada exenta del 4x1000 (una sola), false si
 *                                     no lo es, null/ausente si no aplica o no se dijo.
 * @property {boolean} [aplica4x1000]  Opcional. true si la cuenta está sujeta
 *                                     al GMF (4x1000). Siempre false para
 *                                     Efectivo. Ausente = no aplica.
 * @property {DatosTransferencia|null} [datosTransferencia]  Opcional (MC.14).
 *                                     Finko como punto de consulta rápida, no
 *                                     para ejecutar transferencias.
 */

/**
 * @typedef {Object} Ingreso
 * @property {string}      id
 * @property {string}      descripcion
 * @property {number}      monto           COP.
 * @property {string}      frecuencia      Ver FRECUENCIAS.
 * @property {string|null} categoria       Ver CATEGORIAS_INGRESO. null si no se capturó (v16).
 * @property {number|null} diaPago         Día del mes (1-31) en que llega el pago.
 *                                          Para Quincenal: primer día (1-15); el segundo
 *                                          es diaPago + 15. null si no se capturó.
 * @property {boolean}     activo
 * @property {string}      fechaCreacion   ISO 8601.
 * @property {string|null} [contratoDesde] ARR.1 (ADR 297), solo con categoría 'Arriendo':
 *                                          el arriendo que se cobra. Igual que en Compromiso,
 *                                          con `noEsVivienda` y `aumentoRevisado`.
 * @property {string}      [cuentaId]      Opcional (v27, MC.13d). FK a Cuenta.id:
 *                                          cuenta donde se recibe este ingreso.
 *                                          Ausente = no se capturó (los ingresos
 *                                          anteriores a v27 y los creados sin
 *                                          cuentas): el asistente cae al patrón
 *                                          de cuenta única / pregunta, como antes.
 *                                          Es solo un dato: NO implica que Finko
 *                                          abone el dinero solo (eso lo marca
 *                                          `creditoAutomatico`, PA.1b).
 * @property {boolean}     [porConfirmar]  ADR 376: se anotó con "Todavía no". No suma hasta
 *                                          que la persona diga en Inicio que llegó.
 * @property {string}      [fechaInicio]   'YYYY-MM-DD'. El primer día en que se espera (ADR 376).
 * @property {boolean}     [creditoAutomatico] PA.1b (ADR 052 D2/D3). true cuando el
 *                                          banco abona este ingreso solo. Finko NO
 *                                          lo registra por su cuenta: al abrir, la
 *                                          hoja de pagos automáticos (misma de
 *                                          PA.1a) lo deja listo y el usuario lo
 *                                          confirma de un toque. Solo tiene sentido
 *                                          junto a `cuentaId`; sin ella la hoja
 *                                          muestra la fila bloqueada en vez de
 *                                          adivinar una cuenta (ADN 11).
 */

/**
 * Ingreso puntual: dinero que entra una sola vez (un trabajo, una venta, un
 * regalo), a diferencia de `Ingreso` que es una fuente recurrente. Es un evento
 * del ledger, no una plantilla: tiene fecha y cuenta destino, y al registrarlo
 * acredita el saldo de esa cuenta (espejo de un Gasto, que lo descuenta).
 *
 * El resumen semanal y el score/patrimonio de Análisis NO lo consideran flujo
 * de ingreso: desde v8.8 la app no rastrea ingresos como flujo, solo refleja
 * el efecto vía patrimonio (saldos − deudas). Ver NAV.A1 / ADR 024.
 *
 * CFG.2a abrió la única excepción, y no contradice esa decisión: el monitor de
 * renta lo suma para estimar los ingresos brutos del año contra el tope de la
 * DIAN, que es una pregunta fiscal, no la lectura de flujo que la v8.8 quitó.
 * Alcance sancionado por el [ADR 050], "Fuera de alcance".
 *
 * @typedef {Object} IngresoPuntual
 * @property {string}      id
 * @property {string}      descripcion     Fuente legible ("Venta bici", "Freelance"). Puede autogenerarse.
 * @property {number}      monto           COP.
 * @property {string|null} categoria       Ver CATEGORIAS_INGRESO. null si no se capturó.
 * @property {string}      cuentaId        FK a Cuenta.id: cuenta que recibió el dinero.
 * @property {string}      fecha           ISO 8601 (YYYY-MM-DD): día en que se recibió.
 * @property {string}      fechaCreacion   ISO 8601 timestamp.
 * @property {string}      [ingresoId]     Opcional (PA.1b). FK a Ingreso.id: marca este
 *                                          ingreso puntual como el crédito automático de
 *                                          un ingreso fijo, mismo criterio que
 *                                          `Gasto.compromisoId` (ADR 002). Ausente = entrada
 *                                          manual, la mayoría hoy.
 * @property {boolean}     [sinEfectoSaldo] ADR 264 D4: entró por el extracto del banco
 *                                          y registra historia que el saldo de la cuenta
 *                                          ya refleja: crearlo o quitarlo no la toca.
 *                                          Mismo criterio que `Gasto.sinEfectoSaldo`.
 * @property {'distribucion'} [origen]     Opcional (HF.1d-2, ADR 143 D6). Lo escribió
 *                                          "Distribuir mi ingreso" al acreditar el cobro:
 *                                          la hoja de créditos automáticos lo descarta por
 *                                          ocurrencia (`ingresoId` + fecha), no por mes.
 * @property {true}        [repartido]     Opcional (HF.1d-2). Distribuir ya repartió esta
 *                                          ocurrencia: el asistente no la vuelve a proponer.
 *                                          Reemplaza a `config.cobrosDistribuidos`.
 */

/**
 * Transferencia entre dos cuentas propias del usuario (MC.17). Un traslado
 * interno de dinero: NO es ingreso ni gasto, así que el patrimonio neto
 * (Σ saldos − Σ deudas) no cambia. Vive en su propia colección porque no
 * encaja en `gastos` ni en `ingresosPuntuales`; el ledger de Movimientos la
 * deriva como un tipo propio con dirección neutra (MC.17c). A diferencia de
 * `Cuenta.datosTransferencia` (solo un punto de consulta), aquí Finko sí
 * ejecuta el traslado: mueve ambos saldos.
 *
 * @typedef {Object} Transferencia
 * @property {string} id
 * @property {string} cuentaOrigenId    FK a Cuenta.id: de dónde sale el dinero.
 * @property {string} cuentaDestinoId   FK a Cuenta.id: a dónde llega. Distinta del origen.
 * @property {number} monto             COP trasladados (lo que llega al destino).
 * @property {string} fecha             ISO 8601 (YYYY-MM-DD): día del traslado.
 * @property {string} [nota]            Nota opcional del usuario.
 * @property {number} [costoGMF]        Opcional (MC.17d). 4x1000 del retiro cuando
 *                                      la cuenta de origen no está exenta y el
 *                                      usuario opta por descontarlo: sale
 *                                      `monto + costoGMF` del origen, entra `monto`
 *                                      al destino (el neto baja el GMF). Ausente = 0
 *                                      (origen exento o el usuario no lo descontó).
 * @property {number} [comision]        Opcional (MC.20a, ADR 171 D4). Lo que cobró
 *                                      el cajero en un retiro: sale del origen con
 *                                      el monto y el 4x1000; no es un gasto.
 *                                      Ausente = 0, sin migración.
 * @property {string} fechaCreacion     ISO 8601 timestamp.
 */

/**
 * @typedef {Object} Gasto
 * @property {string} id
 * @property {string} [descripcion]   Legacy: el formulario ya no la pide (TX.9a,
 *                                    la categoría es el concepto principal); se
 *                                    preserva en gastos existentes que ya la tenían.
 * @property {number} monto           COP.
 * @property {string} categoria       Ver CATEGORIAS_GASTO.
 * @property {string} fecha           ISO 8601 (YYYY-MM-DD).
 * @property {string} [cuentaId]      FK a Cuenta.id.
 * @property {string} [nota]
 * @property {string|null} [subcategoriaId] SUS.2a (ADR 147 D3, v52): id de
 *                                    `SUBCATEGORIAS_GASTO`, solo si es de su categoría.
 * @property {'gusto'|'necesidad'|null} [caracter] SUS.2a (ADR 147 D4, v52): lo que el
 *                                    usuario contestó en Otros. Ver `caracterDeGasto`.
 * @property {string} [compromisoId]  FK opcional a Compromiso.id (deuda). Marca este
 *                                    gasto como abono a la deuda y permite que al
 *                                    editar/eliminar el gasto se sincronice el
 *                                    saldoTotal del compromiso. Definido en ADR 002.
 * @property {boolean} [consumoTC]    MC.16b (ADR 051 D3). true: el gasto se pagó con
 *                                    la tarjeta de `compromisoId`, así que no descuenta
 *                                    ninguna cuenta (`cuentaId` ausente) y SUBE el
 *                                    saldoTotal de la tarjeta. Fija el signo del ajuste,
 *                                    que el abono a esa misma tarjeta lleva invertido con
 *                                    el mismo compromisoId. Deducirlo de la ausencia de
 *                                    cuentaId sería frágil: un gasto sin cuenta ya es
 *                                    legal (efectivo no registrado).
 * @property {string} [adjuntoId]     LEC.5b (ADR 232 D6): el documento (recibo escaneado)
 *                                    con que se registró, guardado en IndexedDB
 *                                    `fk_adjuntos` (`infra/adjuntos.js`). Solo el id: el
 *                                    archivo no viaja en `fk_v1`, el respaldo ni la nube.
 *                                    Sin migración: falta en los demás gastos.
 * @property {{ id: string, de: string, total: number, fecha: string }} [cobro]
 *                                    ADR 278: la factura o el pago con varios servicios del
 *                                    que salió: todos los que salieron de él llevan el mismo
 *                                    `id`. `de`: la empresa. Sin migración.
 * @property {{ categoria: string|null, subcategoriaId: string|null, caracter: string|null }|null} [eraGasto]
 *                                    ADR 279: lo que era en Día a día antes de pasar a ser el
 *                                    pago de un fijo, por si vuelve. Sin migración.
 * @property {{ nombre: string, monto: number }[]} [servicios] ADR 278: lo que traía una
 *                                    factura guardada como un solo pago.
 * @property {{ negocio?: string, hora?: string, pagaste?: number, factura?: string, nit?: string }} [compra]
 *                                    ADR 258 D1: lo que una persona usa de su factura: la
 *                                    hora (`HH:MM`), con cuánto pagó en efectivo (el cambio
 *                                    se calcula), el número de la factura y el NIT. Cada
 *                                    dato solo si existe. Sin migración: falta en los demás.
 * @property {string} [moneda]        ADR 280 (y ADR 222 en el pago de un fijo): ISO 4217 si se
 *                                    cobró en otra moneda. Con `montoOriginal`, `tasaCambio`,
 *                                    `tasaFecha`, `tasaFuente`, `tasaIndirecta` y `montoEstimado`,
 *                                    los de ese día: no se recalculan. Sin migración.
 * @property {boolean|null} [cobroEstimado] ADR 280: `monto` son los pesos calculados con la
 *                                    tasa; falta lo que cobró el banco.
 * @property {number} [interes]       ADR 283, en el pago de una deuda: lo que se fue en el
 *                                    interés del mes y no bajó la deuda. Sin migración.
 * @property {{ tipo: 'mora'|'seguros'|'otro', monto: number }} [cargo] ADR 283: lo que
 *                                    el banco cobró de más. Va dentro de `monto`.
 * @property {number} [cuotas]        MC.16d. Solo con `consumoTC`: a cuántas cuotas se
 *                                    difirió el consumo (1 = pago único). Sube
 *                                    `cuotaMensual` de la tarjeta en `monto / cuotas`; no
 *                                    crea un plan de pagos por compra (ADR 051 D2), el
 *                                    saldo sigue siendo revolvente.
 * @property {string|null} [cuotaTerminada] CUO.2 (ADR 247 D1). Solo con `cuotas` > 1: el
 *                                    día ('YYYY-MM-DD') en que Finko bajó la cuota de la
 *                                    tarjeta porque la compra ya se pagó. Desde ahí el
 *                                    gasto no suma a `cuotaMensual`. Sin migración.
 * @property {boolean} [avanceTC]     MC.16e (ADR 051 D7). Solo con `consumoTC`: el
 *                                    consumo fue un avance en efectivo, no una compra.
 *                                    Solo dispara el aviso de costo en el formulario:
 *                                    no cambia el saldo, la cuota ni ningún cálculo.
 *                                    Es dato del usuario porque no hay forma de
 *                                    deducirlo (la categoría del gasto no lo dice).
 * @property {boolean} [sinEfectoSaldo] HF.0c (ADR 091 P4, BUG-029). true: el gasto entró
 *                                    por el importador CSV y registra historia que el
 *                                    saldo tecleado de la cuenta ya refleja. Conserva
 *                                    `cuentaId` como dato, pero crearlo, editarlo o
 *                                    borrarlo no toca el saldo. Ausente en los gastos
 *                                    manuales y en los importados antes de la v44 (sin
 *                                    backfill: no hay forma de saber cuáles fueron).
 *                                    Desde HF.1c (ADR 145 D4) también lo lleva el gasto
 *                                    que deja "Ya lo usé": su dinero salió de las cuentas
 *                                    cuando se apartó.
 * @property {string} [apartadoId]    HF.1c (ADR 145 D4): la reserva cuyo "Ya lo usé"
 *                                    dejó este gasto.
 * @property {string} [metaId]        ADR 295 D1: la meta cuyo "Ya la usé" dejó este gasto.
 * @property {number} [periodos]      GAS.12b (ADR 187 D2): solo en el pago de un gasto
 *                                    fijo. Cuántos vencimientos cubre (el lote paga varios
 *                                    de una vez); ausente es uno. Cada pago salda el
 *                                    vencimiento más viejo sin pagar. Sin migración.
 * @property {string} [operacionId]   MOV.3 (ADR 154 D3): metadato técnico. Las partes
 *                                    de un registro repartido entre varias cuentas
 *                                    (gasto, pago o abono) comparten este id y se
 *                                    deshacen juntas. Ausente en lo de una sola
 *                                    cuenta y en lo anterior a MOV.3. Sin migración:
 *                                    ninguna pantalla ni el Excel del mes lo muestran.
 */

/**
 * Un avance de una tarjeta de crédito que llegó a una cuenta (AVC.1a,
 * [ADR 169](../../docs/DECISIONS/169-un-avance-no-es-un-gasto.md) D5). No es un
 * gasto: la tarjeta presta y la cuenta recibe. Vive en `Compromiso.avances`.
 *
 * @typedef {Object} Avance
 * @property {string} id
 * @property {string} fecha      YYYY-MM-DD.
 * @property {number} monto      COP que llegaron a la cuenta (y que sube la deuda).
 * @property {string} cuentaId   FK a Cuenta.id: a dónde llegó el dinero.
 * @property {number} cuotas     A cuántas cuotas se difirió (`CUOTAS_AVANCE`).
 * @property {number} cuota      COP que el avance sumó a `cuotaMensual`, con
 *                               intereses (D4). Deshacer resta este mismo número.
 * @property {number} comision   COP que cobró el banco; sube la deuda, no la cuenta.
 */

/**
 * @typedef {Object} Compromiso
 * @property {string} id
 * @property {string} descripcion
 * @property {string} frecuencia         Ver FRECUENCIAS.
 * @property {number} diaPago            1-31.
 * @property {string} tipo               'fijo' | 'deuda-entidad' | 'deuda-personal'.
 *                                       Los antiguos 'deuda' y 'agenda' se migran en v6.
 * @property {boolean} activo
 * @property {string} fechaCreacion      ISO 8601.
 * @property {string|null} [fechaInicio] GAS.12d (ADR 187 D4): solo tipo='fijo'. 'YYYY-MM-DD'
 *                                       del primer pago, si el usuario la dio: manda sobre
 *                                       `fechaCreacion` para desde cuándo hay vencimientos y
 *                                       para el ciclo; `diaPago` sale de ella. null o ausente:
 *                                       cuenta desde el alta, como antes. Sin migración.
 * @property {string|null} [fechaFin]    ETP.1 (ADR 236): solo tipo='fijo'. 'YYYY-MM-DD' del
 *                                       último pago: después no hay vencimientos. Ausente: sin fin.
 * @property {Array<{desde:string, hasta:string|null}>} [pausas] ETP.1 (ADR 236): solo
 *                                       tipo='fijo'. Días sin vencimientos; `hasta` null es
 *                                       "hasta que lo reactives". Ausente: ninguna. Sin migración.
 * @property {string|null} [contratoDesde] ARR.1 (ADR 297), fijo o ingreso de categoría
 *                                       'Arriendo': 'YYYY-MM' en que empezó el contrato. Ausente:
 *                                       el mes de `fechaInicio`. Sin migración.
 * @property {boolean} [noEsVivienda]    ADR 297: un local u oficina; sin tope del arriendo.
 * @property {number|null} [aumentoRevisado] ADR 297: el año cuyo aumento ya se resolvió.
 *
 * @property {number} [monto]            COP. Cuota fija mensual. Solo para tipo='fijo'.
 * @property {boolean} [montoVariable]   ADR 277, solo tipo='fijo': llega distinto cada vez y
 *                                       `monto` es lo que suele llegar. Ausente: los servicios
 *                                       públicos sí, lo demás no. Sin migración.
 * @property {string|null} [valorDe]     ADR 277: el vencimiento ('YYYY-MM-DD') para el que
 *                                       `monto` ya es lo que llegó, aunque falte pagarlo.
 * @property {string|null} [dentroDe]    ADR 278, solo tipo='fijo' con `activo` en false: el pago
 *                                       fijo que ahora lo incluye (la luz, dentro de EPM). FK a
 *                                       Compromiso.id. Sin migración.
 * @property {number} [cuotasTotal]      ADR 277, solo tipo='fijo': cuántas cuotas tiene una
 *                                       compra que se paga aparte; la última es `fechaFin`.
 * @property {string|null} [cuentaPagoId] ADR 277, solo tipo='fijo': la cuenta con que se paga
 *                                       (sin pago automático). FK a Cuenta.id.
 * @property {number|null} [interesRevisado] ADR 283, solo en deudas: la tasa con la que la
 *                                       persona ya dijo "Ya lo revisé" al aviso del máximo legal.
 * @property {Object|null} [eraDeuda]   ADR 283, solo tipo='fijo': los datos que tenía como
 *                                       deuda y los ids de sus `pagos`, por si vuelve.
 * @property {string|null} [moneda]     MON.1 (ADR 222), solo tipo='fijo': ISO 4217 del
 *                                       cobro ('USD', 'EUR'...). Ausente o null: en pesos.
 * @property {number|null} [montoOriginal] MON.1: el valor en esa moneda. `monto` son sus
 *                                       pesos estimados a `tasaCambio`. Sin migración.
 * @property {number|null} [tasaCambio]  MON.1: pesos por unidad, la última usada.
 * @property {string|null} [tasaFecha]   MON.1: 'YYYY-MM-DD' de esa tasa (la de la fuente).
 * @property {string|null} [tasaFuente]  MON.1: 'BANREP' (TRM), 'frankfurter' o 'usuario'.
 * @property {boolean|null} [tasaIndirecta] MON.1: la tasa cruzó por el dólar.
 * @property {string} [nota]             Texto libre opcional (MC.13e-2c). Se muestra junto
 *                                       a la fila en el asistente de distribución. Para
 *                                       tipo='fijo' con categoría predefinida es el campo
 *                                       de texto del form (AG.4, doble uso con descripcion);
 *                                       para deudas es un campo propio, directo del form.
 *
 * @property {number} [saldoTotal]       COP. Lo que aún se debe en total. Solo para
 *                                       deudas. Se descuenta al pagar (manual).
 * @property {number} [cuotaMensual]     COP. Lo que se paga al mes. Solo para deudas.
 *                                       Es lo que se proyecta como gasto del mes.
 * @property {number} [tasa]             Decimal 0-1 según `tasaUnidad`. Solo deudas.
 * @property {string} [tasaUnidad]       'EA' (anual, banco/tarjeta) o 'mensual'
 *                                       (gota a gota, préstamo personal). Solo deudas.
 *
 * @property {string|null} [categoria]   Para tipo='fijo': una de CATEGORIAS_AGENDA (v17).
 *                                       Para deuda-entidad: una de CATEGORIAS_DEUDA (v18).
 *                                       Para deuda-personal: una de CATEGORIAS_DEUDA_PERSONAL
 *                                       (D.10; valores de producto anteriores se conservan
 *                                       tal cual y se reclasifican al editar).
 *                                       null si no se eligió.
 * @property {string|null} [marcaId]     Solo tipo='fijo' (SUS.1a, v51, ADR 146 D4): id de
 *                                       `MARCAS` elegido en el selector de plataforma; con
 *                                       él, `descripcion` es el nombre de la plataforma.
 *                                       null o ausente: sin plataforma.
 *
 * @property {string}  [cuentaId]        FK a Cuenta.id. Solo se setea cuando
 *                                       el compromiso fue creado automáticamente
 *                                       por tesoreria como cuota de manejo (v5).
 * @property {boolean} [esCuotaManejo]   true para compromisos auto-generados
 *                                       desde la cuota de manejo de una cuenta (v5).
 *                                       Permite identificarlos sin ambigüedad
 *                                       para sincronizarlos cuando cambia la cuenta.
 *
 * @property {string|null} [cuentaOrigenId]  FK a Cuenta.id (D.14). Solo deudas:
 *                                       la cuenta donde se acreditó el dinero
 *                                       recibido al crear la deuda. null/undefined
 *                                       si no aplica (tarjeta ya consumida, deuda
 *                                       vieja registrada a posteriori, crédito que
 *                                       pagó directo a un tercero). Se fija solo al
 *                                       crear, nunca al editar.
 * @property {number}  [montoAcreditado] COP (D.14). Copia inmutable de saldoTotal
 *                                       en el momento de crear la deuda, para poder
 *                                       revertir el crédito exacto si se elimina más
 *                                       adelante sin que abonos posteriores lo afecten.
 *                                       Solo presente junto con cuentaOrigenId.
 * @property {Avance[]} [avances]        AVC.1a (ADR 169 D5, v56). Solo tarjetas
 *                                       operables: los avances que llegaron a una
 *                                       cuenta. Ausente = sin avances (sin migración).
 *
 * @property {boolean} [debitoAutomatico] PA.1a (ADR 052 D2). true cuando el banco
 *                                       descuenta este pago solo. Finko NO lo
 *                                       registra por su cuenta: al abrir, la hoja
 *                                       de pagos automáticos lo deja listo y el
 *                                       usuario confirma de un toque. Ausente = false.
 * @property {string|null} [cuentaDebitoId] FK a Cuenta.id (PA.1a). Cuenta de la que
 *                                       sale el débito automático. Solo tiene sentido
 *                                       junto a `debitoAutomatico`; sin ella la hoja
 *                                       muestra la fila bloqueada en vez de adivinar
 *                                       una cuenta (ADN 11: no inventar datos del usuario).
 *
 * @property {number}  [cupoTotal]       COP (ADR 051 D1). Cupo aprobado de una
 *                                       tarjeta de crédito (categoria='Tarjeta de
 *                                       crédito'). Discriminador de "tarjeta operable":
 *                                       con cupoTotal recibe consumos y muestra
 *                                       disponible (cupoTotal - saldoTotal, derivado,
 *                                       nunca almacenado); sin cupoTotal es una deuda
 *                                       vieja capturada a posteriori. Solo deuda-entidad.
 * @property {number|null} [diaCorte]    ADR 372, solo tarjeta de crédito: 1-31, el día en que
 *                                       cierra su extracto. null o ausente: no se sabe.
 * @property {number|null} [cuotaManejo] ADR 372, solo tarjeta de crédito: COP al mes. 0: el
 *                                       banco no la cobra. null o ausente: no se sabe. Es un
 *                                       dato: ya viene en el pago mínimo, no crea un gasto fijo.
 */

/**
 * @typedef {Object} Presupuesto
 * @property {string} id
 * @property {string} categoria          Una de CATEGORIAS_GASTO.
 * @property {number} montoMensual       COP asignados al mes para esta categoría.
 * @property {Record<string, number>|null} [subcategorias] LIM.2 (ADR 164): el
 *                                      máximo de cada subcategoría (`SUBCATEGORIAS_GASTO`)
 *                                      cuando el tope va por subcategoría; entonces
 *                                      `montoMensual` es su suma. null o ausente: tope
 *                                      de toda la categoría.
 * @property {boolean} [soloParte]       GAS.8g (ADR 182 D7): con `subcategorias`, el
 *                                      límite es solo de esas partes y lo demás de la
 *                                      categoría no cuenta. Ausente: lo del ADR 164.
 * @property {string[]} [tambien]        ADR 319 D4: solo en el de "Carro o moto", las
 *                                      categorías nuevas que sigue contando.
 * @property {{ hasta: string, monto: number }[]} [montosAntes] ADR 290: lo que valía
 *                                      antes de cambiarlo, hasta qué mes (`YYYY-MM`): así un
 *                                      mes pasado se mira con el límite que tenía entonces.
 * @property {boolean} activo
 * @property {string} fechaCreacion      ISO 8601.
 */

/**
 * @typedef {Object} Personal
 * @property {string} id
 * @property {string} persona            Nombre de a quién le prestaste.
 * @property {number} monto              Monto total prestado en COP.
 * @property {number} pagado             Cuánto te ha devuelto hasta ahora (≤ monto).
 * @property {string} fecha              ISO 8601 (YYYY-MM-DD) del préstamo.
 * @property {string} [motivo]           Descripción opcional ("mercado", "favor").
 * @property {string} [fechaLimite]      ISO 8601 opcional, fecha pactada de devolución.
 * @property {boolean} liquidado         true cuando pagado ≥ monto.
 * @property {string} fechaCreacion      ISO 8601 timestamp.
 */

/**
 * @typedef {Object} Meta
 * @property {string} id
 * @property {string} nombre
 * @property {number} montoObjetivo   COP.
 * @property {number} montoActual     COP.
 * @property {string} [fechaLimite]   ISO 8601 (YYYY-MM-DD).
 * @property {string} [icono]
 * @property {string} [nota]          Texto libre opcional (MC.13e-2c). Se muestra
 *                                    junto a la meta en el asistente de distribución.
 * @property {string|null} [subcategoriaId] Id de `SUBCATEGORIAS_META` (MT.6b, ADR 064).
 * @property {{cuentaId: string, lugar?: 'disponible'|'separado'|null, espacio?: string|null, bolsillo: string|null}|null} [guardadoEn]
 *   AH.9 (ADR 174 D2) y GUA.1 (ADR 217 D1): en qué cuenta está, si en el
 *   saldo o separado, en qué espacio de la entidad (`ESPACIOS_AHORRO`) y el
 *   nombre que le puso la persona. Solo referencia: ningún cálculo lo lee. Sin
 *   migración; una cuenta eliminada se ignora.
 * @property {{fecha: string, monto: number}[]} [planAportes] Plan generado y
 *   recalculado (MT.6c, ADR 048 D3); `[]` sin fecha límite o meta cumplida.
 * @property {AporteBolsa[]} [aportes] Historia de aportes desde la v50 (HF.1c, ADR 145).
 *   Lo anterior queda como saldo de apertura en `montoActual`.
 * @property {boolean} completada
 * @property {string} [usadaEl] YYYY-MM-DD en que se usó el dinero de una meta cumplida (ADR 295
 *   D1). Sin él, la meta sigue contando en lo que tienes. Opcional y sin migración.
 */

/**
 * Un aporte a una meta o a una reserva (HF.1c, ADR 145 D1). Una fila por cuenta
 * de donde salió el dinero; `cuentaId: null` si no había cuentas.
 *
 * @typedef {Object} AporteBolsa
 * @property {string}      id
 * @property {string}      fecha     YYYY-MM-DD.
 * @property {number}      monto     COP.
 * @property {string|null} cuentaId  FK a Cuenta.id.
 * @property {'distribucion'} [origen] Llegó por "Distribuir mi ingreso".
 */

/**
 * @typedef {Object} Apartado
 * @property {string}      id
 * @property {string}      nombre            Ej. "SOAT", "Productos personales".
 * @property {string}      icono             Emoji.
 * @property {number}      montoObjetivo     COP a reunir para el gasto previsible.
 * @property {number}      montoActual       COP acumulado vía aportes.
 * @property {AporteBolsa[]} [aportes]       Historia de aportes desde la v50 (HF.1c, ADR 145).
 * @property {string|null} fechaObjetivo     YYYY-MM-DD: cuándo se necesita. null si sin plazo.
 * @property {string}      frecuenciaAporte  Cada cuánto aporta: Diario|Semanal|Quincenal|Mensual.
 * @property {boolean}     recurrente        true si el gasto se repite (SOAT anual, impuestos). v14.
 * @property {number|null} periodoMeses      Cada cuántos meses se repite (12 anual, 6 semestral). v14.
 * @property {boolean}     completado
 * @property {string}      fechaCreacion     ISO 8601.
 * @property {string}      [fechaInicioPlan] YYYY-MM-DD: arranque del ciclo vigente, lo anota
 *   `reiniciarCiclo()` al cerrar uno (DIS.15). Opcional y sin migración: quien no lo tenga
 *   mide su plan de referencia desde `fechaCreacion`, que es su primer ciclo.
 * @property {string}      [usadaEl]         YYYY-MM-DD en que se usó y se cerró (ADR 295 D1). Solo
 *   las que no se repiten; sin él, la reserva sigue contando en lo que tienes. Sin migración.
 * @property {string}      [nota]            Texto libre opcional (MC.13e-2c). Se muestra
 *   junto al apartado en el asistente de distribución.
 * @property {{cuentaId: string, lugar?: 'disponible'|'separado'|null, espacio?: string|null, bolsillo: string|null}|null} [guardadoEn]
 *   AH.9 (ADR 174 D2) y GUA.1 (ADR 217 D1): en qué cuenta está, si en el
 *   saldo o separado, en qué espacio de la entidad (`ESPACIOS_AHORRO`) y el
 *   nombre que le puso la persona. Solo referencia: ningún cálculo lo lee. Sin
 *   migración; una cuenta eliminada se ignora.
 */

/**
 * @typedef {Object} PerfilFiscal
 * @property {boolean} ivaResponsable        true si el usuario es responsable del IVA.
 * @property {boolean} obligadoContabilidad  true si está obligado a llevar contabilidad.
 * @property {boolean} declaranteObligado    true si la DIAN lo notificó como declarante.
 */

/**
 * @typedef {Object} DatosFiscalesAnio
 * @property {number} [ingresosBrutos]  COP. Ingresos brutos del año. Desde CFG.2a es un
 *   override: si falta, Análisis los estima con `ingresos` + `ingresosPuntuales`.
 * @property {number} [consumosTC]      COP. Consumos con tarjeta de crédito del año.
 * @property {number} [consignaciones]  COP. Consignaciones y depósitos del año.
 */

/**
 * @typedef {Object} AceptacionLegal
 * @property {string} version   Valor de VERSION_LEGAL (config/legal.js) aceptado.
 * @property {string} fecha     ISO 8601 (YYYY-MM-DD) de la aceptación.
 */

/**
 * @typedef {Object} Config
 * @property {boolean}     notificaciones - true si el usuario habilitó recordatorios push.
 *                                          Require también que Notification.permission === 'granted'.
 * @property {PerfilFiscal} [perfilFiscal] - Flags fiscales opcionales del usuario (K.2).
 *                                           Se añaden en v9. Ausentes = todos false.
 * @property {Record<string, DatosFiscalesAnio>} [datosFiscales] - Valores manuales
 *                                           del monitor de renta, keados por año (K.4).
 *                                           Se añaden en v10. Solo contienen los campos
 *                                           que el usuario registró explícitamente.
 * @property {string[]} [noSonFijos]         ADR 279: los gastos que la persona dijo que no paga
 *                                           cada mes (`claveDelGasto()`): no se pregunta otra vez.
 * @property {boolean} [fijoExplicado]       ADR 279: ya respondió una vez, y no hace falta decirle
 *                                           qué es un fijo.
 * @property {Record<string, { modo: 'repartir'|'uno', fijoId?: string|null, sueltos?: string[] }>} [facturas]
 *                                           ADR 278: cómo se guarda la factura con varios
 *                                           servicios de cada empresa, por el id de su marca.
 * @property {AceptacionLegal|null} legalAceptado - Registro de aceptación versionada
 *                                           del paquete legal (LEG.2, schema v33). `null`
 *                                           = todavía no aceptó la versión vigente
 *                                           (`VERSION_LEGAL`): la app pide aceptación antes
 *                                           de continuar. Se añade en v33.
 * @property {Record<string, boolean>} [avisosPorSeccion] - Interruptor de avisos por
 *                                           sección de origen (CFG.3c, ADR 066, schema
 *                                           v40). Ids de `SECCIONES_AVISO`
 *                                           (`infra/avisos.js`); sección ausente = activada.
 * @property {string|null} [ultimoAvisoISO] - 'YYYY-MM-DD' de la última notificación del
 *                                           sistema mostrada (CFG.3c, schema v40). Evita
 *                                           repetir la misma notificación si el usuario
 *                                           abre y cierra la app varias veces el mismo día.
 *                                           `null` = todavía no se mostró ninguna.
 * @property {string|null} [ultimoRespaldoISO] - 'YYYY-MM-DD' del último respaldo completo
 *                                           (JSON) exportado (CFG.4b, ADR 043 D2.2, schema
 *                                           v42). `null` = nunca exportó uno. La exportación
 *                                           de solo gastos (CSV) no lo actualiza: no es un
 *                                           respaldo completo.
 * @property {string|null} [primerUsoISO] - 'YYYY-MM-DD' en que el usuario terminó el
 *                                           onboarding (CFG.4b, schema v42). Referencia para
 *                                           el aviso de respaldo atrasado cuando nunca
 *                                           exportó uno: el reloj arranca cuando empezó a
 *                                           haber algo que perder, no antes.
 * @property {{ lugares: Array<{id: string, monto: number|null, nombre: string}>, abierto: string|null, despues?: boolean }} [primerUso]
 *                                           Lo escrito en "¿Dónde tienes tu dinero?"
 *                                           mientras no se crean las cuentas (ADR 271 D3).
 * @property {boolean} [masDetalleVisto] - true si ya respondió a "¿Quieres ver más
 *                                           detalle?" (ADR 271 D7).
 * @property {boolean} [respaldoCifrado] - true si el usuario quiere que el respaldo
 *                                           salga cifrado con contraseña (CFG.4c, ADR 043
 *                                           D2.3, schema v43). Ausente = false: el respaldo
 *                                           en claro sigue siendo el default. La contraseña
 *                                           **no** se guarda acá ni en ningún lado.
 */

/**
 * @typedef {Object} FondoEmergencia
 * @property {boolean} activo         true cuando el usuario ya activó el fondo.
 *                                    Mientras false, la sección muestra el empty state.
 * @property {number}  metaMeses      Cuántos meses de gastos fijos quiere cubrir
 *                                    (rango razonable 3-6, validado a 1-12).
 * @property {number}  montoActual    COP que ya tiene apartado para el fondo. Se
 *                                    edita manualmente; en J.1b se sumarán los
 *                                    aportes registrados desde un historial.
 * @property {{cuentaId: string, lugar?: 'disponible'|'separado'|null, espacio?: string|null, bolsillo: string|null}|null} [guardadoEn]
 *   AH.9 (ADR 174 D2) y GUA.1 (ADR 217 D1): en qué cuenta está, si en el
 *   saldo o separado, en qué espacio de la entidad (`ESPACIOS_AHORRO`) y el
 *   nombre que le puso la persona. Solo referencia: ningún cálculo lo lee. Sin
 *   migración; una cuenta eliminada se ignora.
 * @property {'mano'|'banco'|'fecha'} [acceso]
 *   INI.9b (ADR 270 D9): si se puede usar hoy, si hay que ir al banco o si
 *   tiene una fecha. Ausente = no se ha preguntado; cuenta como a la mano.
 * @property {string|null} [accesoHasta]  Con `acceso: 'fecha'`, el día en que se libera (ISO).
 */

/**
 * @typedef {Object} Aporte
 * @property {string} id
 * @property {number} monto              COP del aporte.
 * @property {string} fecha              ISO 8601 (YYYY-MM-DD).
 * @property {string} [nota]
 */

/**
 * @typedef {Object} Ahorro
 * @property {FondoEmergencia} fondoEmergencia
 * @property {Aporte[]} aportes               Historial de aportes (J.1b lo usa).
 * @property {number}   compromisoMensual     Cuánto se compromete a apartar por mes
 *                                            ("págate primero", J.1b).
 */

/**
 * @typedef {Object} Inversion
 * @property {string} id
 * @property {string} tipo            Uno de TIPOS_INVERSION (CDT, Fondo, etc.).
 * @property {string} nombre          Nombre legible ("CDT Bancolombia", "ETF S&P 500").
 * @property {number} monto           COP invertidos.
 * @property {number} tasaEA          Tasa efectiva anual estimada (%). 0 = variable.
 * @property {number} plazoMeses      Plazo en meses. 0 = sin plazo fijo.
 * @property {string} fechaInicio     ISO 8601 (YYYY-MM-DD).
 * @property {string} [cuentaId]      Cuenta de la que salió el dinero (INV.1). Ausente = la
 *                                    inversión ya existía o el dinero vino de fuera de la app,
 *                                    y entonces ninguna cuenta se descontó al registrarla.
 *                                    Opcional y `undefined`-safe a propósito: hay cuatro casos
 *                                    legítimos sin origen (preexistente, descuento de nómina,
 *                                    rendimiento reinvertido, dinero externo) y adivinarlo para
 *                                    los registros viejos seria inventar el dato
 *                                    ([ADR 053](../../docs/DECISIONS/053-invariante-de-patrimonio.md) I4).
 * @property {AporteBolsa[]} [aportes] Lo que puso "Distribuir mi ingreso", con la cuenta de
 *   donde salió (BUG-046). Ya está dentro de `monto`. Opcional y sin migración.
 * @property {string} fechaCreacion   ISO 8601 timestamp.
 * @property {string} [entidad]   MK.3b (ADR 172 D5): dónde está, el id de un
 *   banco o billetera de `BANCOS_CO` ("Bancolombia") o de una plataforma del
 *   tag `inversion` de `MARCAS` ("trii"). Opcional y sin migración.
 */

/**
 * Factory del estado inicial (schema v10). storage.js lo reutiliza para resetear S
 * cuando localStorage está vacío o corrupto, sin duplicar la forma del schema.
 *
 * Cada llamada devuelve un objeto nuevo, así nunca se filtran referencias entre
 * fixtures de tests o entre carga y persistencia.
 *
 * @returns {{
 *   _version: number,
 *   onboarded: boolean,
 *   perfil: { nombre: string, smmlv: number, situacionLaboral: string },
 *   config: Config,
 *   cuentas: Cuenta[],
 *   ingresos: Ingreso[],
 *   ingresosPuntuales: IngresoPuntual[],
 *   transferencias: Transferencia[],
 *   gastos: Gasto[],
 *   compromisos: Compromiso[],
 *   recordatorios: object[],
 *   metas: Meta[],
 *   apartados: Apartado[],
 *   presupuestos: Presupuesto[],
 *   personales: Personal[],
 *   logros: string[],
 *   ahorro: Ahorro,
 *   inversiones: Inversion[],
 * }}
 */
export function createInitialState() {
  return {
    /** Versión del schema persistido. Bumpear en cada migración nueva. */
    _version: 14,

    /** True tras completar el wizard inicial. */
    onboarded: false,

    /** Perfil del usuario. */
    perfil: {
      nombre: '',
      /**
       * @deprecated (CFG.1) Ningún cálculo lo lee: la lógica usa la constante
       * legal `SMMLV`, no este campo. Ya no se muestra ni se edita en Ajustes;
       * se conserva en el estado por compatibilidad de datos existentes.
       */
      smmlv: SMMLV,
      /** Situación laboral (CFG.1, schema v25). '' = sin especificar. Ids en `SITUACIONES_LABORALES`. */
      situacionLaboral: '',
    },

    /** Configuración del usuario (notificaciones, preferencias futuras). */
    config: {
      notificaciones: false,
      perfilFiscal: {
        ivaResponsable:       false,
        obligadoContabilidad: false,
        declaranteObligado:   false,
      },
      datosFiscales: {},
      /** Accesos rápidos personalizables de Inicio (IN.4a, schema v23). */
      accesosInicio: [...ACCESOS_INICIO_DEFAULT],
      /** Última versión de NOVEDADES_POR_VERSION ya vista (UPD.1, schema v32). */
      ultimaVersionVista: ultimaVersionNovedadesConocida(),
      /** Aceptación versionada del paquete legal (LEG.2, schema v33). null = pendiente. */
      legalAceptado: null,
      /** Atajos de teclado de escritorio (INT.1h, schema v35). WCAG 2.1.4: apagable. */
      atajosTeclado: true,
      /**
       * Montos con el teclado del teléfono en vez del de Finko (FORM.2b,
       * ADR 142 D3). Sin bump de schema: ausente se lee como `false`.
       */
      tecladoTelefono: false,
      /**
       * Nivel de experiencia del adulto (NIV.1, ADR 230): 'principiante',
       * 'intermedio' o 'avanzado'. Decide qué se muestra, nunca qué se
       * guarda. Sin bump de schema: ausente se lee como 'intermedio', que es
       * Finko tal como era (`infra/nivel.js`, `nivelActual()`).
       */
      nivel: 'intermedio',
      /**
       * Los lugares del teléfono ya abiertos (ORI.1a, ADR 215 D4), para
       * separar la primera visita del vacío de siempre. Sin bump de schema:
       * ausente se lee como `[]` (`lugaresVistos`).
       */
      seccionesVistas: [],
      /**
       * El último día en que salió "Qué bueno verte" o se terminó "Ponte al
       * día" (REG.1, ADR 268). Sin bump de schema: ausente se lee como `null`.
       * `regresoDesde` (ADR 341) aparece con la primera ventana: desde qué día
       * falta ponerse al día, o `null` si ya terminó.
       */
      regresoVisto: null,
      /**
       * "Tu semana con Tino" (SEM.1, ADR 269): el lunes de la última semana
       * atendida, y lo que se eligió cuidar, `{ categoria, base, desde }` con
       * lo gastado como punto de partida y su lunes. Sin bump de schema:
       * ausentes se leen como `null`.
       */
      semanaVista: null,
      semanaCuidar: null,
      /**
       * Cómo quiere salir de sus deudas (ADR 283): `{ forma: 'avalancha' |
       * 'bolaNieve' | null, extra }`. Solo ordena y calcula; no cambia ninguna
       * cuota. Sin bump de schema: ausente se lee como la forma recomendada.
       */
      planDeudas: null,
      /**
       * Lo que la persona decidió hacer cuando no le alcanza para los pagos
       * del mes (INI.9b, ADR 270 D8): `{ tipo: 'fondo'|'esperar'|'fecha', mes,
       * hasta }`. No mueve dinero. Sin bump de schema: ausente es `null`.
       */
      planPagos: null,
      /**
       * Lo que la persona dejó para otro mes en "Por resolver" (ADR 284 D4):
       * `{ clave: 'YYYY-MM' }`. Solo oculta el recordatorio ese mes. Sin bump
       * de schema: ausente se lee como nada dejado.
       */
      dejadoEsteMes: {},
      /**
       * Lo que la persona dejó con "Ahora no" en Inicio (ADR 309 D4):
       * `{ clave: 'YYYY-MM-DD' }`. Lo urgente y lo pendiente vuelven al otro
       * día; un consejo, a la semana. `gruposVistos`: ya sabe qué es cada
       * grupo. Sin bump de schema: ausentes se leen como nada dejado.
       */
      cosasDejadas: {},
      gruposVistos: false,
      /** Los cuadros de Día a día que ya dijeron para qué sirven (ADR 317 D4). Sin bump de schema: ausente es ninguno. */
      cuadrosVistos: [],
      /**
       * Candado de acceso local (CFG.5a, schema v36, ADR 063). null = sin
       * candado (default). Activo: `{ hash, salt, creado }`. Es pantalla de
       * privacidad, no cifrado: `fk_v1` sigue en texto plano.
       */
      bloqueo: null,
      /**
       * Interruptor de avisos por sección (CFG.3c, schema v40, ADR 066). Todas
       * activas por defecto: apagar una no apaga las demás.
       */
      avisosPorSeccion: {
        compromisos: true,
        presupuesto: true,
        apartados:   true,
        personales:  true,
        tesoreria:   true,
      },
      /** Sello de la última notificación del sistema (CFG.3c, schema v40). */
      ultimoAvisoISO: null,
      /**
       * Mes ('YYYY-MM') en que el usuario revisó sus suscripciones desde el
       * aviso (SUS.1c, schema v54, ADR 146 D6): el aviso calla ese mes. null = nunca.
       */
      suscripcionesRevisadas: null,
      /**
       * Mes ('YYYY-MM') desde el que Finko baja sola la cuota de la tarjeta
       * cuando termina una compra a cuotas (CUO.2, ADR 247 D2). Se fija la
       * primera vez; lo que terminó antes del mes anterior no se toca. Sin
       * migración: ausente = primera vez.
       */
      cuotasAlDiaDesde: null,
      /** Último respaldo (JSON) exportado (CFG.4b, schema v42). null = nunca. */
      ultimoRespaldoISO: null,
      /** Fin del onboarding (CFG.4b, schema v42): referencia si nunca respaldó. */
      primerUsoISO: null,
      /** Cifrar el respaldo con contraseña (CFG.4c, schema v43). La clave no se guarda. */
      respaldoCifrado: false,
      /**
       * Gastos pequeños (APR.1b, schema v46, ADR 092). `tope`: monto máximo de
       * una compra para contar como hormiga (default 20.000, `infra/hormiga.js`).
       * `limite`: máximo al mes para la suma de esas compras, o null sin límite.
       * `conceptos` (SUS.2c, schema v53, ADR 147 D1): lo que el usuario contestó
       * a "¿Es un gusto o algo que necesitas?" por concepto (`conceptoDeGasto`):
       * `{ 's:rest-domicilio': 'gusto', 'c:Otros|recarga': 'necesidad' }`.
       */
      hormiga: { tope: 20_000, limite: null, conceptos: {} },
    },

    /** Cuentas / tesorería. */
    cuentas: [],

    /** Fuentes de ingreso recurrentes (plantillas: salario, arriendo...). */
    ingresos: [],

    /** Ingresos puntuales: dinero que entra una sola vez, con fecha y cuenta destino (NAV.A1, v22). */
    ingresosPuntuales: [],

    /** Transferencias entre cuentas propias: traslado interno, no ingreso ni gasto (MC.17, v26). */
    transferencias: [],
    /** Ajustes a mano del saldo de una cuenta (HF.1d-1, ADR 143 D3, schema v49). */
    ajustesSaldo: [],

    /** Gastos variables. */
    gastos: [],

    /**
     * Categorías creadas por el usuario, de Gastos o de Gastos fijos (TX.9b,
     * extendida a Gastos fijos en CAT.3a, schema v31, ADR 058 D1). El
     * `nombre` (no el `id` que le asigna `guardar()`) es la clave que se
     * guarda en `Gasto.categoria` o `Compromiso.categoria`, igual que una
     * nativa. `seccion` decide en qué formulario se **ofrece** como chip
     * (`'gasto'` o `'fijo'`); resolver su ícono ya guardado ignora la
     * sección (ADR 058 D2). `caracter` (SUS.2a, ADR 147 D4, v52): lo que el
     * usuario contestó a "¿Es un gusto o una necesidad?" para la categoría.
     * @type {{ id: string, nombre: string, icono: string, fechaCreacion: string, seccion: 'gasto' | 'fijo', caracter?: 'gusto' | 'necesidad' }[]}
     */
    categoriasPersonalizadas: [],

    /** Compromisos: gastos fijos, deudas y agenda de pagos. */
    compromisos: [],

    /**
     * Recordatorios del Calendario (MEJ.6c, ADR 292). Sin bump de schema:
     * ausente se lee como `[]` (`_applyToS`). Forma en `agenda/recordatorios.js`.
     */
    recordatorios: [],

    /** Metas de ahorro. */
    metas: [],

    /** Apartados: sobres para gastos previsibles (SOAT, productos, etc.). v13. */
    apartados: [],

    /** Presupuestos por categoría (envelope budgeting). v2. */
    presupuestos: [],

    /** Préstamos personales: dinero que TÚ prestaste a otros (F.2, v3). */
    personales: [],

    /** IDs de logros ya desbloqueados por el usuario (G.3, v4). */
    logros: [],

    /**
     * Capa Aprende (APR.1a, schema v45, ADR 092 D3 y D11).
     * - `hechas`: id de lección → fecha local (`YYYY-MM-DD`) de la PRIMERA vez
     *   que se terminó. Repasar no la cambia: una lección suma una sola vez.
     * - `sabidas`: ids de unidad marcadas "Ya lo sabes" por la prueba de
     *   ubicación (APR.2b).
     * - `semanas`: semanas ISO (`YYYY-Www`) con actividad. Se persisten y no se
     *   derivan porque deben ser monótonas: nunca vuelven a cero.
     * - `enCurso`: lección abierta a medias, para retomarla en su paso (D7).
     * @type {{ hechas: Record<string, string>, sabidas: string[], semanas: string[], enCurso: { id: string, paso: number } | null }}
     */
    aprende: { hechas: {}, sabidas: [], semanas: [], enCurso: null, ubicacion: null },

    /**
     * Perfiles de niño en el dispositivo (APR.3a, schema v48, ADR 093 D1).
     * El adulto sigue siendo el resto de `S`; cada niño trae su nombre, edad,
     * dibujo, cómo nombra al tutor, su propio `aprende`, su alcancía
     * (`movimientos`), `metas`, `mesada` y `premio`. Forma completa y
     * normalización: `infra/perfiles.js`. Quién está usando Finko ahora NO se
     * guarda: es de la sesión.
     * @type {import('../infra/perfiles.js').PerfilNino[]}
     */
    perfiles: [],

    /** Ahorro: fondo de emergencia + hábito (J.1, v7). */
    ahorro: {
      fondoEmergencia: {
        activo:      false,
        metaMeses:   3,
        montoActual: 0,
      },
      aportes:           [],
      compromisoMensual: 0,
    },

    /** Inversiones reales: portafolio del usuario (J.2, v8). */
    inversiones: [],

    /**
     * El total de cada fin de mes: lo que tenía y lo que debía (NIV.3a,
     * ADR 299). Sin bump de schema: ausente se lee como `[]` (`_applyToS`).
     * @type {import('../dominio/analisis/cierre-mes.js').CierreMes[]}
     */
    cierresMes: [],
  };
}

/**
 * Singleton mutable con todos los datos de usuario.
 * Es la referencia exportada por el módulo: todo importador comparte el mismo objeto.
 */
export const S = createInitialState();

/**
 * EventBus pub/sub. Desacopla dominios entre sí.
 * Convención de nombres: `dominio:acción` (ej: `state:change`, `distribucion:aplicar`).
 */
export const EventBus = {
  /** @type {Record<string, Array<(data: unknown) => void>>} */
  _listeners: Object.create(null),

  /**
   * Suscribe `fn` al evento `event`. Suscripciones duplicadas se permiten.
   * @param {string} event
   * @param {(data: unknown) => void} fn
   */
  on(event, fn) {
    if (typeof fn !== 'function') return;
    (this._listeners[event] ??= []).push(fn);
  },

  /**
   * Desuscribe `fn` del evento `event`. No-op si no estaba registrado.
   * @param {string} event
   * @param {(data: unknown) => void} fn
   */
  off(event, fn) {
    const list = this._listeners[event];
    if (!list) return;
    const idx = list.indexOf(fn);
    if (idx !== -1) list.splice(idx, 1);
  },

  /**
   * Despacha `data` a todos los listeners de `event`.
   * Nunca lanza al caller: cualquier excepción de un listener se loguea y se ignora.
   * @param {string} event
   * @param {unknown} [data]
   */
  emit(event, data) {
    const list = this._listeners[event];
    if (!list || list.length === 0) return;
    // Iterar sobre copia para que un listener pueda hacer off() sin alterar el loop.
    for (const fn of list.slice()) {
      try {
        fn(data);
      } catch (err) {
        console.error(`[EventBus] listener of "${event}" threw:`, err);
      }
    }
  },
};
