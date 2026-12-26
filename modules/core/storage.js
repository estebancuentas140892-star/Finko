/**
 * storage.js - persistencia en localStorage + migraciones idempotentes.
 *
 * Contrato:
 * - Clave: `fk_v1` (schema v1 - versión fresca del proyecto Finko Claude).
 * - `loadData()` hidrata S desde localStorage o lo deja en estado inicial.
 * - `save()` está debounced 200 ms y persiste S completo.
 * - Toda migración nueva se agrega a `_migrate()` y bumpea `SCHEMA_VERSION`.
 */

import { S, EventBus, createInitialState } from './state.js';
import {
  ACCESOS_INICIO_DEFAULT, ultimaVersionNovedadesConocida, CATEGORIAS_AGENDA, RENOMBRES_CATEGORIA_AGENDA, TIPOS_LLAVE,
  RENOMBRES_CATEGORIA_GASTO_V59, RENOMBRES_CATEGORIA_GASTO, SUBCATEGORIAS_A_CARRO, SUBCATEGORIAS_UNIDAS,
  CATEGORIAS_NUEVAS_V61, CATEGORIAS_NUEVAS_V62, CARRO_O_MOTO, VEHICULOS,
} from './constants.js';

/** Clave de localStorage. Bumpear con cuidado: implica migración. */
const STORAGE_KEY = 'fk_v1';

/** Ventana de debounce para save() en milisegundos. */
const DEBOUNCE_MS = 200;

/** Versión esperada del schema en memoria. */
const SCHEMA_VERSION = 62;

/** Timer interno del debounce. Variable de módulo - nunca en window. */
let _saveTimer = null;

/**
 * true tras borrar todo o restaurar un respaldo: la página se recarga y, hasta
 * entonces, ningún save() escribe (Etapa 1, ADR 226 D1). Cancelar el guardado
 * pendiente no alcanzaba: una tarea en segundo plano (el dólar del día, la
 * nube) llamaba a save() en los 800 ms previos a la recarga, el `pagehide` lo
 * escribía y la recarga resucitaba los datos borrados. `loadData()` lo reabre.
 */
let _sellado = false;

/**
 * Límite conservador de caracteres (UTF-16) que asumimos para localStorage
 * (ADR 030). El cupo real por origen varía por navegador (típico ~5 MB) y la
 * contabilidad exacta (bytes vs. code units) no está estandarizada, así que
 * usamos un piso prudente y avisamos con margen: el costo de avisar de más es
 * mínimo; el de no avisar es perder un guardado en silencio.
 */
const LIMITE_LOCALSTORAGE_CHARS = 4_500_000;

/** Umbrales de uso (fracción del límite) para escalar el aviso. */
const UMBRAL_AVISO   = 0.80;
const UMBRAL_CRITICO = 0.95;

/** true si el último intento de escribir a localStorage falló (cupo lleno u otro). */
let _falloUltimoGuardado = false;

/** Último nivel de cuota emitido, para no repetir el evento en cada guardado. */
let _ultimoNivelCuota = 'ok';

/**
 * Aplica un snapshot a S sin perder la referencia original.
 * Cualquier campo ausente en `snapshot` se restaura desde el estado inicial,
 * y cualquier campo ajeno al schema v1 se descarta silenciosamente.
 *
 * @param {Record<string, unknown>} snapshot
 */
function _applyToS(snapshot) {
  const base = createInitialState();
  for (const key of Object.keys(base)) {
    S[key] = Object.prototype.hasOwnProperty.call(snapshot, key)
      ? snapshot[key]
      : base[key];
  }
}

/**
 * Una categoría propia que se llama como una nativa nueva de su sección se
 * retira y sus registros toman la de Finko (v61 y v62). Sin propias que
 * choquen, no hace nada.
 *
 * @param {object} data
 * @param {Record<string, readonly string[]>} nuevas por sección: `gasto` o `fijo`.
 */
function _unirPropias(data, nuevas) {
  if (!Array.isArray(data.categoriasPersonalizadas)) return;
  const clave = (s) => String(s ?? '').trim().toLocaleLowerCase('es').normalize('NFD').replace(/\p{Diacritic}/gu, '');
  const nativas = { gasto: new Map(), fijo: new Map() };
  for (const [seccion, lista] of Object.entries(nuevas)) for (const c of lista) nativas[seccion].set(clave(c), c);
  const cambio = { gasto: new Map(), fijo: new Map() };
  data.categoriasPersonalizadas = data.categoriasPersonalizadas.filter(c => {
    const seccion = c?.seccion === 'fijo' ? 'fijo' : 'gasto';
    const nativa = c && nativas[seccion].get(clave(c.nombre));
    if (nativa) cambio[seccion].set(c.nombre, nativa);
    return !nativa;
  });
  for (const g of Array.isArray(data.gastos) ? data.gastos : []) {
    if (g && cambio.gasto.has(g.categoria)) g.categoria = cambio.gasto.get(g.categoria);
  }
  for (const p of Array.isArray(data.presupuestos) ? data.presupuestos : []) {
    if (p && cambio.gasto.has(p.categoria)) p.categoria = cambio.gasto.get(p.categoria);
  }
  for (const c of Array.isArray(data.compromisos) ? data.compromisos : []) {
    if (!c || c.tipo !== 'fijo' || !cambio.fijo.has(c.categoria)) continue;
    const nativa = cambio.fijo.get(c.categoria);
    if (c.descripcion === c.categoria) c.descripcion = nativa;
    c.categoria = nativa;
  }
}

/**
 * Aplica todas las migraciones necesarias para llevar `raw` al schema actual.
 * Idempotente: si ya está al día, devuelve el mismo objeto sin cambios.
 *
 * @param {unknown} raw
 * @returns {Record<string, unknown>}
 */
function _migrate(raw) {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return createInitialState();
  }

  const data = /** @type {Record<string, unknown>} */ (raw);

  // v1 → v2: nueva colección de presupuestos (envelope budgeting D.5).
  // El usuario existente arranca sin presupuestos; el resto del estado no cambia.
  if ((typeof data._version === 'number' ? data._version : 1) < 2) {
    if (!Array.isArray(data.presupuestos)) {
      data.presupuestos = [];
    }
  }

  // v2 → v3: nueva colección de préstamos personales (F.2).
  // El usuario existente arranca sin préstamos; el resto del estado no cambia.
  if ((typeof data._version === 'number' ? data._version : 1) < 3) {
    if (!Array.isArray(data.personales)) {
      data.personales = [];
    }
  }

  // v3 → v4: lista de logros desbloqueados (G.3).
  // El usuario existente arranca sin logros; se recalculan en initLogros().
  if ((typeof data._version === 'number' ? data._version : 1) < 4) {
    if (!Array.isArray(data.logros)) {
      data.logros = [];
    }
  }

  // v4 → v5: cuota de manejo opcional por cuenta + flag esCuotaManejo en
  // compromisos. No requiere mutar datos existentes: las cuentas viejas no
  // tienen cuotaManejo (undefined → tratado como "sin cuota"), y los
  // compromisos existentes no son cuotas auto-generadas (esCuotaManejo
  // undefined → tratado como false). El sync se aplica solo cuando el
  // usuario activa la cuota desde el form de cuenta.
  // Migración intencionalmente no-op: solo bump de versión.

  // v5 → v6: rediseño del dominio Compromisos.
  // - 'deuda' → 'deuda-entidad' (preserva tasaEA si existía).
  //   `cuotaMensual = monto`, `saldoTotal = saldoPendiente ?? monto * 12`,
  //   `tasa = tasaEA ?? 0`, `tasaUnidad = 'EA'`. El campo `monto` se elimina
  //   en deudas porque su rol pasa a `cuotaMensual`.
  // - 'agenda' → 'fijo' con frecuencia='Única vez'. La sección Compromisos
  //   solo creará deudas a partir de v6; los gastos fijos se manejan desde
  //   la sección Agenda. Los items existentes mantienen su semántica.
  // - 'fijo' queda intacto (monto sigue siendo la cuota fija).
  if ((typeof data._version === 'number' ? data._version : 1) < 6) {
    if (Array.isArray(data.compromisos)) {
      for (const c of data.compromisos) {
        if (!c || typeof c !== 'object') continue;
        if (c.tipo === 'deuda') {
          const cuotaPrev = Number(c.monto) || 0;
          const saldoPrev = Number(c.saldoPendiente);
          c.tipo         = 'deuda-entidad';
          c.cuotaMensual = cuotaPrev;
          c.saldoTotal   = Number.isFinite(saldoPrev) && saldoPrev > 0
            ? saldoPrev : cuotaPrev * 12;
          c.tasa         = Number.isFinite(Number(c.tasaEA)) ? Number(c.tasaEA) : 0;
          c.tasaUnidad   = 'EA';
          delete c.monto;
          delete c.saldoPendiente;
          delete c.tasaEA;
        } else if (c.tipo === 'agenda') {
          c.tipo       = 'fijo';
          c.frecuencia = 'Única vez';
        }
      }
    }
  }

  // v6 → v7: nuevo slice `ahorro` para el fondo de emergencia + hábito (J.1).
  // El usuario existente arranca con el fondo inactivo y cero aportes; al
  // activarlo desde la nueva sección se persisten las preferencias. La forma
  // se rellena defensivamente por si la migración corre sobre un snapshot
  // intermedio en el que ya existe `ahorro` parcial.
  if ((typeof data._version === 'number' ? data._version : 1) < 7) {
    const prev = (typeof data.ahorro === 'object' && data.ahorro !== null) ? data.ahorro : {};
    const prevFE = (typeof prev.fondoEmergencia === 'object' && prev.fondoEmergencia !== null)
      ? prev.fondoEmergencia : {};
    data.ahorro = {
      fondoEmergencia: {
        activo:      prevFE.activo === true,
        metaMeses:   Number.isFinite(Number(prevFE.metaMeses))   ? Number(prevFE.metaMeses)   : 3,
        montoActual: Number.isFinite(Number(prevFE.montoActual)) ? Number(prevFE.montoActual) : 0,
      },
      aportes:           Array.isArray(prev.aportes) ? prev.aportes : [],
      compromisoMensual: Number.isFinite(Number(prev.compromisoMensual)) ? Number(prev.compromisoMensual) : 0,
    };
  }

  // v7 → v8: nueva colección `inversiones` para el portafolio real (J.2).
  // El usuario existente arranca sin inversiones; el resto del estado no cambia.
  if ((typeof data._version === 'number' ? data._version : 1) < 8) {
    if (!Array.isArray(data.inversiones)) {
      data.inversiones = [];
    }
  }

  // v8 → v9: perfil fiscal opcional en config (K.2).
  // El usuario existente arranca con todos los flags en false.
  // Se preserva config.notificaciones y cualquier otro campo ya presente.
  if ((typeof data._version === 'number' ? data._version : 1) < 9) {
    if (typeof data.config !== 'object' || data.config === null) {
      data.config = {};
    }
    if (typeof data.config.perfilFiscal !== 'object' || data.config.perfilFiscal === null) {
      data.config.perfilFiscal = {
        ivaResponsable:       false,
        obligadoContabilidad: false,
        declaranteObligado:   false,
      };
    }
  }

  // v9 → v10: datos fiscales manuales del monitor de renta, keados por año (K.4).
  // El usuario existente arranca sin valores (objeto vacío); el resto no cambia.
  if ((typeof data._version === 'number' ? data._version : 1) < 10) {
    if (typeof data.config !== 'object' || data.config === null) {
      data.config = {};
    }
    if (typeof data.config.datosFiscales !== 'object' || data.config.datosFiscales === null
        || Array.isArray(data.config.datosFiscales)) {
      data.config.datosFiscales = {};
    }
  }

  // v10 → v11: se elimina 'Inversión' del catálogo de tipos de cuenta. Las
  // inversiones reales viven en el dominio Inversión (J.2), no como un tipo de
  // cuenta de tesorería. Las cuentas existentes con tipo 'Inversión' se
  // reasignan a 'Otro' para no quedar con un tipo fuera del catálogo.
  // Idempotente: si no hay cuentas con ese tipo (o ya corrió), no cambia nada.
  if ((typeof data._version === 'number' ? data._version : 1) < 11) {
    if (Array.isArray(data.cuentas)) {
      for (const c of data.cuentas) {
        if (c && typeof c === 'object' && c.tipo === 'Inversión') {
          c.tipo = 'Otro';
        }
      }
    }
  }

  // v11 → v12: se agrega `diaPago` (día del mes, 1-31) a los ingresos recurrentes.
  // Los ingresos existentes quedan con diaPago: null (dato no capturado aún).
  // Idempotente: si diaPago ya está presente en el item, no se sobreescribe.
  if ((typeof data._version === 'number' ? data._version : 1) < 12) {
    if (Array.isArray(data.ingresos)) {
      for (const i of data.ingresos) {
        if (i && typeof i === 'object' && !('diaPago' in i)) {
          i.diaPago = null;
        }
      }
    }
  }

  // v12 → v13: nuevo dominio Apartados (sobres para gastos previsibles).
  // Los usuarios existentes arrancan con la colección vacía. Idempotente: si
  // `apartados` ya existe como array, no se toca.
  if ((typeof data._version === 'number' ? data._version : 1) < 13) {
    if (!Array.isArray(data.apartados)) {
      data.apartados = [];
    }
  }

  // v13 → v14: recurrencia en apartados (gasto que se repite, como el SOAT anual).
  // Los apartados existentes pasan a ser no recurrentes (gasto único). Idempotente:
  // si el campo ya está presente, no se sobreescribe.
  if ((typeof data._version === 'number' ? data._version : 1) < 14) {
    if (Array.isArray(data.apartados)) {
      for (const a of data.apartados) {
        if (a && typeof a === 'object') {
          if (!('recurrente' in a))   a.recurrente = false;
          if (!('periodoMeses' in a)) a.periodoMeses = null;
        }
      }
    }
  }

  // v14 → v15: reestructura de categorías de gasto.
  // "Alimentación" se divide en "Mercado" y "Restaurantes"; los gastos
  // existentes se migran a "Mercado" (la más frecuente de las dos).
  // Los presupuestos con categoría "Alimentación" también se migran.
  // Idempotente: si la categoría ya no es "Alimentación", no cambia nada.
  if ((typeof data._version === 'number' ? data._version : 1) < 15) {
    if (Array.isArray(data.gastos)) {
      for (const g of data.gastos) {
        if (g && typeof g === 'object' && g.categoria === 'Alimentación') {
          g.categoria = 'Mercado';
        }
      }
    }
    if (Array.isArray(data.presupuestos)) {
      for (const p of data.presupuestos) {
        if (p && typeof p === 'object' && p.categoria === 'Alimentación') {
          p.categoria = 'Mercado';
        }
      }
    }
  }

  // v15 → v16: se agrega `categoria` a los ingresos recurrentes.
  // Los ingresos existentes quedan con categoria: null (dato no capturado aún).
  // Idempotente: si categoria ya está presente en el item, no se sobreescribe.
  if ((typeof data._version === 'number' ? data._version : 1) < 16) {
    if (Array.isArray(data.ingresos)) {
      for (const i of data.ingresos) {
        if (i && typeof i === 'object' && !('categoria' in i)) {
          i.categoria = null;
        }
      }
    }
  }

  // v16 → v17: se agrega `categoria` a los gastos fijos (Compromiso tipo='fijo').
  // Los gastos fijos existentes quedan con categoria: null (dato no capturado aún).
  // Solo aplica a tipo='fijo'; deudas no tienen este campo.
  // Idempotente: si categoria ya está presente en el item, no se sobreescribe.
  if ((typeof data._version === 'number' ? data._version : 1) < 17) {
    if (Array.isArray(data.compromisos)) {
      for (const c of data.compromisos) {
        if (c && typeof c === 'object' && c.tipo === 'fijo' && !('categoria' in c)) {
          c.categoria = null;
        }
      }
    }
  }

  // v17 → v18: se agrega `categoria` (tipo de obligación) a las deudas
  // (Compromiso tipo='deuda-entidad'|'deuda-personal'). Las deudas existentes
  // quedan con categoria: null (dato no capturado aún).
  // Idempotente: si categoria ya está presente en el item, no se sobreescribe.
  if ((typeof data._version === 'number' ? data._version : 1) < 18) {
    if (Array.isArray(data.compromisos)) {
      for (const c of data.compromisos) {
        const esDeuda = c?.tipo === 'deuda-entidad' || c?.tipo === 'deuda-personal';
        if (c && typeof c === 'object' && esDeuda && !('categoria' in c)) {
          c.categoria = null;
        }
      }
    }
  }

  // v18 → v19: se cura el "Tipo de deuda" (antes "Tipo de obligación") de 12 a 7
  // valores orientados al propósito (ADR 015). Remapea la `categoria` de las
  // deudas existentes al nuevo valor. Idempotente: solo toca valores que están
  // en el mapa viejo; los nuevos, `null` o vacío se dejan igual.
  if ((typeof data._version === 'number' ? data._version : 1) < 19) {
    const REMAPEO_TIPO_DEUDA = {
      'Tarjeta de crédito':  'Tarjeta de crédito',
      'Crédito de consumo':  'Libre inversión',
      'Crédito hipotecario': 'Vivienda',
      'Crédito vehicular':   'Vehículo',
      'Crédito educativo':   'Educativo',
      'Libranza':            'Libre inversión',
      'Crédito rotativo':    'Libre inversión',
      'Sobregiro':           'Libre inversión',
      'Microcrédito':        'Libre inversión',
      'Préstamo personal':   'Libre inversión',
      'Gota a gota':         'Libre inversión',
      'Otro':                'Otra',
    };
    if (Array.isArray(data.compromisos)) {
      for (const c of data.compromisos) {
        const esDeuda = c?.tipo === 'deuda-entidad' || c?.tipo === 'deuda-personal';
        if (c && typeof c === 'object' && esDeuda
            && typeof c.categoria === 'string'
            && Object.prototype.hasOwnProperty.call(REMAPEO_TIPO_DEUDA, c.categoria)) {
          c.categoria = REMAPEO_TIPO_DEUDA[c.categoria];
        }
      }
    }
  }

  // v19 → v20: corrige la frecuencia de la cuota de manejo (BUG-005).
  // `compromisoDesdeCuotaManejo` la creaba con 'mensual' en minúscula; todo el
  // resto de la app compara contra 'Mensual' capitalizado, así que la cuota
  // quedaba fuera de los gastos fijos mensuales, del checklist de Necesidades y
  // del objetivo del fondo de emergencia. Capitaliza la frecuencia de los
  // compromisos `esCuotaManejo` ya guardados. Idempotente: solo toca los que
  // tienen exactamente 'mensual'; los que ya están en 'Mensual' (o cualquier
  // otro valor) se dejan igual.
  if ((typeof data._version === 'number' ? data._version : 1) < 20) {
    if (Array.isArray(data.compromisos)) {
      for (const c of data.compromisos) {
        if (c && typeof c === 'object' && c.esCuotaManejo === true && c.frecuencia === 'mensual') {
          c.frecuencia = 'Mensual';
        }
      }
    }
  }

  // v20 → v21: tasa de interés mensual opcional en préstamos personales (PE.1).
  // Los préstamos existentes quedan sin tasa (null) y con los acumuladores de
  // capital/interés derivados de lo ya pagado: sin tasa no existía el interés,
  // así que todo lo cobrado fue capital. Idempotente: si el campo ya está
  // presente en el item, no se sobreescribe.
  if ((typeof data._version === 'number' ? data._version : 1) < 21) {
    if (Array.isArray(data.personales)) {
      for (const p of data.personales) {
        if (p && typeof p === 'object') {
          if (!('tasa' in p))             p.tasa = null;
          if (!('capitalPagado' in p))    p.capitalPagado = Math.min(Number(p.pagado) || 0, Number(p.monto) || 0);
          if (!('interesPagado' in p))    p.interesPagado = 0;
          if (!('interesPendiente' in p)) p.interesPendiente = 0;
        }
      }
    }
  }

  // v21 → v22: nueva colección de ingresos puntuales (NAV.A1, ADR 024). El
  // usuario existente arranca sin ingresos puntuales; el resto no cambia.
  // Idempotente: si ya es un array, no se toca.
  if ((typeof data._version === 'number' ? data._version : 1) < 22) {
    if (!Array.isArray(data.ingresosPuntuales)) {
      data.ingresosPuntuales = [];
    }
  }

  // v22 → v23: accesos rápidos personalizables de Inicio (IN.4a, ADR 028 D2).
  // El usuario existente arranca con el default (Mis cuentas, Ahorros,
  // Límites de gasto); puede personalizarlo después. Idempotente: si ya es
  // un array, no se toca.
  if ((typeof data._version === 'number' ? data._version : 1) < 23) {
    if (!data.config || typeof data.config !== 'object') data.config = {};
    if (!Array.isArray(data.config.accesosInicio)) {
      data.config.accesosInicio = [...ACCESOS_INICIO_DEFAULT];
    }
  }

  // v23 → v24: categorías de gasto creadas por el usuario (TX.9b). El usuario
  // existente arranca sin ninguna; se comportan igual que una nativa una vez
  // creadas. Idempotente: si ya es un array, no se toca.
  if ((typeof data._version === 'number' ? data._version : 1) < 24) {
    if (!Array.isArray(data.categoriasPersonalizadas)) {
      data.categoriasPersonalizadas = [];
    }
  }

  // v24 → v25: situación laboral en el perfil (CFG.1). El usuario existente
  // arranca "sin especificar" (''); alimenta el monitor de renta (CFG.2).
  // Idempotente: solo asigna si el campo no es ya un string.
  if ((typeof data._version === 'number' ? data._version : 1) < 25) {
    if (!data.perfil || typeof data.perfil !== 'object' || Array.isArray(data.perfil)) {
      data.perfil = createInitialState().perfil;
    } else if (typeof data.perfil.situacionLaboral !== 'string') {
      data.perfil.situacionLaboral = '';
    }
  }

  // v25 → v26: nueva colección de transferencias entre cuentas propias (MC.17).
  // Un traslado interno de dinero (no ingreso ni gasto). El usuario existente
  // arranca sin transferencias; el resto del estado no cambia. Idempotente: si
  // ya es un array, no se toca.
  if ((typeof data._version === 'number' ? data._version : 1) < 26) {
    if (!Array.isArray(data.transferencias)) {
      data.transferencias = [];
    }
  }

  // v26 → v27: cuenta de destino opcional del ingreso fijo (MC.13d, ADR 041 D5).
  // No requiere mutar datos existentes: los ingresos viejos no tienen cuentaId
  // (undefined → el asistente cae al patrón de cuenta única / pregunta, que es
  // el comportamiento actual). Sin backfill a propósito: asignar la cuenta de
  // mayor saldo sería inventar un dato del usuario, y un dato inventado dirige
  // mal el asistente. El campo se llena solo cuando el usuario lo elige en el
  // formulario, o solo si tiene una única cuenta (ahí no hay nada que adivinar).
  // Migración intencionalmente no-op: solo bump de versión (precedente v4 → v5).

  // v27 → v28: `cupoTotal` en Compromiso de tarjeta de crédito (MC.16a, ADR 051
  // D1) y `consumoTC` en Gasto (MC.16b, ADR 051 D3, misma versión: el ADR pide
  // un solo bump para los dos campos). Ambos opcionales, `undefined`-safe y sin
  // backfill posible: no hay cupo que inventar para deudas ya guardadas, y
  // ningún gasto anterior se pagó con una tarjeta que no existía. Migración
  // intencionalmente no-op, mismo precedente de v26 → v27.

  // v28 → v29: `nota` opcional en Meta y Apartado (MC.13e-2c), texto libre que
  // el asistente de distribución muestra junto al destino. Sin backfill: no
  // hay nota que inventar para una meta o apartado ya guardado; `undefined` se
  // trata como "sin nota" en toda la app. Migración intencionalmente no-op,
  // mismo precedente de v26 → v27 y v27 → v28.

  // v29 → v30: `avanceTC` en Gasto (MC.16e, ADR 051 D7), la marca de "avance en
  // efectivo" que dispara el aviso de costo. Opcional y `undefined`-safe: un
  // consumo ya guardado sin la marca se trata como compra, que es lo que era.
  // Sin backfill posible (nada en el gasto distingue un avance de una compra) y
  // sin efecto en cálculos. Migración intencionalmente no-op, mismo precedente
  // de v27 → v28 y v28 → v29.

  // v30 → v31: `seccion` en categoría personalizada (CAT.3a, ADR 058 D1), que
  // extiende TX.9b a Gastos fijos. Las personalizadas existentes son todas de
  // Gastos (la única sección que las creaba hasta ahora): se backfillea
  // `seccion: 'gasto'`. Idempotente: si el campo ya está presente, no se
  // sobreescribe.
  if ((typeof data._version === 'number' ? data._version : 1) < 31) {
    if (Array.isArray(data.categoriasPersonalizadas)) {
      for (const c of data.categoriasPersonalizadas) {
        if (c && typeof c === 'object' && !('seccion' in c)) {
          c.seccion = 'gasto';
        }
      }
    }
  }

  // v31 → v32: `ultimaVersionVista` en config (UPD.1), la marca de hasta
  // dónde el usuario ya vio el catálogo NOVEDADES_POR_VERSION. El usuario
  // existente arranca "al día" con el catálogo vigente en este mismo bump
  // (evita mostrarle de golpe todo el historial acumulado); solo verá
  // novedades agregadas DESPUÉS de esta versión. Idempotente: si ya es un
  // número, no se toca.
  if ((typeof data._version === 'number' ? data._version : 1) < 32) {
    if (!data.config || typeof data.config !== 'object') data.config = {};
    if (typeof data.config.ultimaVersionVista !== 'number') {
      data.config.ultimaVersionVista = ultimaVersionNovedadesConocida();
    }
  }

  // v32 → v33: aceptación legal versionada (LEG.2). Un usuario que YA tenía
  // datos guardados viene usando Finko bajo el paquete legal informal (Centro
  // Legal de solo lectura, sin registro de aceptación): se da por aceptada la
  // versión vigente al momento de este bump ('Borrador v0.1', hardcoded a
  // propósito, igual que REMAPEO_TIPO_DEUDA en v18→v19: es un hecho histórico
  // de esta migración, no debe seguir la constante VERSION_LEGAL si cambia
  // más adelante). El gate solo se activa hacia delante, cuando el paquete
  // suba de versión de verdad (re-aceptación) - no retroactivamente el día
  // que este código se despliega. Un usuario nuevo sí arranca en null
  // (createInitialState(), state.js): a él el onboarding se lo pide de una.
  // Idempotente: si el campo ya está presente, no se sobreescribe.
  if ((typeof data._version === 'number' ? data._version : 1) < 33) {
    if (!data.config || typeof data.config !== 'object') data.config = {};
    if (!('legalAceptado' in data.config)) {
      data.config.legalAceptado = { version: 'Borrador v0.1', fecha: new Date().toISOString().slice(0, 10) };
    }
  }

  // v33 → v34: `abonos` en Personal (PE.6b, ADR 047 D3), el historial de abonos
  // que hasta ahora no existía: solo se guardaba el acumulado `pagado`, así que
  // un préstamo con cinco abonos y otro con un solo pago eran indistinguibles.
  //
  // Esta migración resuelve el punto 1 de "Qué falta para cerrarlo" del ADR 047
  // (historial vacío vs. abono sintético) a favor del **abono sintético**: si el
  // préstamo ya tiene `pagado > 0`, se agrupa todo lo cobrado en UN abono
  // marcado `agrupado: true`. Dejarlo vacío haría que la suma del historial y
  // el acumulado `pagado` discreparan desde el día uno, y todo lo que se derive
  // de él (rendimiento D4, estadísticas por persona D5) tendría que llevar una
  // rama de excepción permanente. El acumulado no se toca (exigencia de D3): el
  // abono lo REFLEJA, no lo reemplaza.
  //
  // Lo que la migración NO inventa: fechas por abono (usa la del último abono
  // conocido, y la marca `agrupado` es lo que le dice a la vista que no presuma
  // precisión), ni la cuenta donde entró el dinero. El desglose capital/interés
  // sí se puede reconstruir, porque `interesPagado` ya lo venía acumulando.
  // Idempotente: si `abonos` ya es un array, no se toca.
  if ((typeof data._version === 'number' ? data._version : 1) < 34) {
    if (Array.isArray(data.personales)) {
      for (const p of data.personales) {
        if (!p || typeof p !== 'object' || Array.isArray(p.abonos)) continue;
        const pagado = Number(p.pagado) || 0;
        if (pagado <= 0) {
          p.abonos = [];
          continue;
        }
        const aInteres = Number(p.tasa) > 0
          ? Math.min(Math.max(0, Number(p.interesPagado) || 0), pagado)
          : 0;
        p.abonos = [{
          fecha:    p.ultimoPago || p.fecha || String(p.fechaCreacion || '').slice(0, 10),
          monto:    pagado,
          aCapital: pagado - aInteres,
          aInteres,
          agrupado: true,
        }];
      }
    }
  }

  // v34 → v35: atajos de teclado de escritorio (INT.1h). Default encendido;
  // apagable en Ajustes (exigencia WCAG 2.1.4 sobre atajos de una sola tecla).
  // Idempotente: si el campo ya está presente, no se sobreescribe.
  if ((typeof data._version === 'number' ? data._version : 1) < 35) {
    if (!data.config || typeof data.config !== 'object') data.config = {};
    if (!('atajosTeclado' in data.config)) {
      data.config.atajosTeclado = true;
    }
  }

  // v35 → v36: candado de acceso local (CFG.5a, ADR 063). Default apagado
  // (`null`): nadie se encuentra la app cerrada sin haberlo pedido. El campo
  // guarda solo `{ hash, salt, creado }`, nunca el PIN.
  // Idempotente: si el campo ya está presente, no se sobreescribe.
  if ((typeof data._version === 'number' ? data._version : 1) < 36) {
    if (!data.config || typeof data.config !== 'object') data.config = {};
    if (!('bloqueo' in data.config)) {
      data.config.bloqueo = null;
    }
  }

  // v36 → v37: subcategoría de meta (MT.6b, ADR 048 D1 / ADR 064). Default
  // null: una meta existente no reconoce todavía un tipo más específico que
  // su categoría. Idempotente: si el campo ya está presente, no se sobreescribe.
  if ((typeof data._version === 'number' ? data._version : 1) < 37) {
    if (Array.isArray(data.metas)) {
      for (const m of data.metas) {
        if (m && typeof m === 'object' && !('subcategoriaId' in m)) {
          m.subcategoriaId = null;
        }
      }
    }
  }

  // v37 → v38: plan de aportes de meta (MT.6c, ADR 048 D3). Default `[]`: se
  // regenera solo (crear/editar meta, registrar aporte, cambio de frecuencia
  // de ingreso), no hace falta calcularlo en la migración. Idempotente: si el
  // campo ya está presente, no se sobreescribe.
  if ((typeof data._version === 'number' ? data._version : 1) < 38) {
    if (Array.isArray(data.metas)) {
      for (const m of data.metas) {
        if (m && typeof m === 'object' && !('planAportes' in m)) {
          m.planAportes = [];
        }
      }
    }
  }

  // v38 → v39: `debitoAutomatico` y `cuentaDebitoId` en Compromiso (PA.1a,
  // ADR 052 D2). Ambos opcionales y `undefined`-safe: un compromiso ya guardado
  // se sigue leyendo como pago manual, que es lo que era. Sin backfill posible
  // (nada en el registro dice si el banco lo debita solo, y adivinarlo haría que
  // Finko reclamara confirmaciones de pagos que el usuario hace a mano).
  // Migración intencionalmente no-op, mismo precedente de v26 → v27.

  // v39 → v40: `config.avisosPorSeccion` y `config.ultimoAvisoISO` (CFG.3c,
  // ADR 066). Default de la preferencia: todas activas (ausente = activada,
  // el motor ya lo lee así), así que un usuario existente no pierde ningún
  // aviso al actualizar. `ultimoAvisoISO` arranca en `null`: sin sello previo,
  // el próximo aviso grave se muestra normal. Idempotente: si el campo ya
  // está presente, no se sobreescribe.
  if ((typeof data._version === 'number' ? data._version : 1) < 40) {
    if (!data.config || typeof data.config !== 'object') data.config = {};
    if (!data.config.avisosPorSeccion || typeof data.config.avisosPorSeccion !== 'object') {
      data.config.avisosPorSeccion = {
        compromisos: true,
        presupuesto: true,
        apartados:   true,
        personales:  true,
        tesoreria:   true,
      };
    }
    if (!('ultimoAvisoISO' in data.config)) {
      data.config.ultimoAvisoISO = null;
    }
  }

  // v40 → v41: `creditoAutomatico` en Ingreso e `ingresoId` en IngresoPuntual
  // (PA.1b, ADR 052 D2/D3). Mismo criterio y mismo motivo de no-op que v38 → v39:
  // ambos opcionales y `undefined`-safe, un ingreso ya guardado se sigue leyendo
  // como cobro manual, y no hay forma de inferir del registro si el banco lo
  // abona solo.

  // v41 → v42: `config.ultimoRespaldoISO` y `config.primerUsoISO` (CFG.4b,
  // ADR 043 D2.2). `ultimoRespaldoISO` arranca en `null`: sin sello previo, el
  // aviso de respaldo atrasado usa `primerUsoISO` como referencia (mismo
  // criterio del recolector, `infra/avisos.js`). Para `primerUsoISO` no hay
  // forma de saber la fecha real en la que un usuario YA migrado empezó a usar
  // Finko, así que se ancla al día de esta migración (mismo precedente que
  // `legalAceptado` en v32 → v33: el reloj arranca hacia delante, no
  // retroactivo). Un usuario nuevo sí arranca en null (createInitialState()):
  // `initOnboarding()` lo fija al terminar el wizard. Idempotente: si el campo
  // ya está presente, no se sobreescribe.
  if ((typeof data._version === 'number' ? data._version : 1) < 42) {
    if (!data.config || typeof data.config !== 'object') data.config = {};
    if (!('ultimoRespaldoISO' in data.config)) {
      data.config.ultimoRespaldoISO = null;
    }
    if (!('primerUsoISO' in data.config)) {
      data.config.primerUsoISO = new Date().toISOString().slice(0, 10);
    }
  }

  // v42 → v43: `config.respaldoCifrado` (CFG.4c, ADR 043 D2.3). Migración
  // intencionalmente no-op, mismo criterio que v40 → v41: el campo es opcional
  // y `undefined`-safe, y su ausencia significa exactamente el default que
  // queremos (respaldo en claro, como hasta hoy). Escribir `false` en cada
  // estado guardado no cambiaría ningún comportamiento. La contraseña nunca
  // entra al estado: no hay nada más que migrar.

  // v43 → v44: `Gasto.sinEfectoSaldo` (HF.0c, ADR 091 P4). Migración no-op,
  // precedente del ADR 051 D8: el campo es opcional y su ausencia es el
  // comportamiento de siempre (el gasto mueve su cuenta). Sin backfill: un
  // gasto importado antes de esta versión no se distingue de uno manual.

  // v44 → v45: `aprende` (APR.1a, ADR 092 D11). Colección nueva con forma
  // fija: un estado viejo la recibe vacía. Se valida campo por campo porque un
  // respaldo editado a mano podría traer un `aprende` a medias, y la vista lee
  // los cuatro campos sin guardas.
  if ((typeof data._version === 'number' ? data._version : 1) < 45) {
    const a = data.aprende && typeof data.aprende === 'object' && !Array.isArray(data.aprende)
      ? data.aprende
      : {};
    data.aprende = {
      hechas:  a.hechas && typeof a.hechas === 'object' && !Array.isArray(a.hechas) ? a.hechas : {},
      sabidas: Array.isArray(a.sabidas) ? a.sabidas : [],
      semanas: Array.isArray(a.semanas) ? a.semanas : [],
      enCurso: a.enCurso && typeof a.enCurso.id === 'string' ? a.enCurso : null,
    };
  }

  // v45 → v46: `config.hormiga` (APR.1b, ADR 092). El tope de gasto pequeño
  // pasa a ser del usuario y gana un límite mensual opcional. Un estado viejo
  // arranca con el tope de siempre (20.000) y sin límite: nada cambia hasta
  // que el usuario lo toque.
  if ((typeof data._version === 'number' ? data._version : 1) < 46) {
    if (!data.config || typeof data.config !== 'object') data.config = {};
    const h = data.config.hormiga && typeof data.config.hormiga === 'object' ? data.config.hormiga : {};
    data.config.hormiga = {
      tope:   Number.isFinite(Number(h.tope)) && Number(h.tope) > 0 ? Number(h.tope) : 20_000,
      limite: Number.isFinite(Number(h.limite)) && Number(h.limite) > 0 ? Number(h.limite) : null,
    };
  }

  // v46 → v47: `aprende.ubicacion` (APR.2b, ADR 092 D9). La fecha en que
  // hiciste la prueba de ubicación, o null. Un estado viejo arranca en null:
  // la ruta solo la ofrece a quien no ha hecho nada todavía.
  if ((typeof data._version === 'number' ? data._version : 1) < 47) {
    if (data.aprende && typeof data.aprende === 'object' && !Array.isArray(data.aprende)) {
      data.aprende.ubicacion = typeof data.aprende.ubicacion === 'string' ? data.aprende.ubicacion : null;
    }
  }

  // v47 → v48: `perfiles` (APR.3a, ADR 093 D1). Los niños del dispositivo.
  // Un estado viejo arranca sin niños y Finko abre como siempre. Se descarta
  // lo que no tenga id ni nombre; el resto lo completa `normalizarPerfil()`
  // (infra/perfiles.js) cada vez que se lee.
  if ((typeof data._version === 'number' ? data._version : 1) < 48) {
    data.perfiles = Array.isArray(data.perfiles)
      ? data.perfiles.filter(p => p && typeof p === 'object' && typeof p.id === 'string' && p.id
          && typeof p.nombre === 'string' && p.nombre.trim())
      : [];
  }

  // v48 → v49: `ajustesSaldo` (HF.1d-1, ADR 143 D3). Editar el saldo de una
  // cuenta deja su registro. Un estado viejo arranca sin ajustes: los saldos
  // que ya se igualaron a mano no se reconstruyen (I4 del ADR 091).
  if ((typeof data._version === 'number' ? data._version : 1) < 49) {
    data.ajustesSaldo = Array.isArray(data.ajustesSaldo)
      ? data.ajustesSaldo.filter(a => a && typeof a === 'object' && typeof a.id === 'string' && a.id
          && typeof a.cuentaId === 'string' && Number.isFinite(Number(a.monto)))
      : [];
  }

  // v49 → v50: `aportes[]` en metas y reservas (HF.1c, ADR 145 D1 y D2). Sin
  // reconstrucción: lo que ya tenían queda como saldo de apertura en
  // `montoActual` (I4 del ADR 091). Idempotente: un arreglo existente se
  // conserva, solo se le quitan las filas sin forma.
  if ((typeof data._version === 'number' ? data._version : 1) < 50) {
    const conAportes = (x) => {
      if (!x || typeof x !== 'object') return x;
      x.aportes = Array.isArray(x.aportes)
        ? x.aportes.filter(a => a && typeof a === 'object' && typeof a.id === 'string' && a.id
            && typeof a.fecha === 'string' && Number.isFinite(Number(a.monto)))
        : [];
      return x;
    };
    if (Array.isArray(data.metas)) data.metas.forEach(conAportes);
    if (Array.isArray(data.apartados)) data.apartados.forEach(conAportes);
  }

  // v50 → v51: `marcaId` en el gasto fijo (SUS.1a, ADR 146 D4). Opcional y
  // `undefined`-safe: un fijo guardado se sigue leyendo sin plataforma, y su
  // teja sale por texto como siempre. Sin backfill: el formulario propone la
  // plataforma que el nombre ya menciona y el usuario la confirma al guardar.
  // Migración intencionalmente no-op, mismo precedente de v38 → v39.

  // v51 → v52: `subcategoriaId` y `caracter` en el gasto, `caracter` en la
  // categoría personalizada (SUS.2a, ADR 147 D3 y D4). Opcionales y
  // `undefined`-safe: un gasto guardado se lee con el carácter de su categoría
  // (`caracterDeGasto`). Sin backfill: nada en un gasto viejo dice si fue un
  // gusto. Migración intencionalmente no-op, mismo precedente de v38 → v39.

  // v52 → v53: `config.hormiga.conceptos` (SUS.2c, ADR 147 D1), lo que el
  // usuario contestó por concepto. Un estado viejo arranca sin respuestas.
  // Idempotente: un objeto existente se conserva, sin sus valores inválidos.
  if ((typeof data._version === 'number' ? data._version : 1) < 53) {
    const h = data.config?.hormiga;
    if (h && typeof h === 'object') {
      const previos = h.conceptos && typeof h.conceptos === 'object' && !Array.isArray(h.conceptos) ? h.conceptos : {};
      h.conceptos = Object.fromEntries(Object.entries(previos).filter(([, v]) => v === 'gusto' || v === 'necesidad'));
    }
  }

  // v53 → v54: `config.suscripcionesRevisadas` (SUS.1c, ADR 146 D6), el mes
  // en que se revisaron las suscripciones desde su aviso. Un estado viejo
  // arranca en null (nunca), así que el aviso se muestra. Idempotente: un
  // valor con forma de mes se conserva.
  if ((typeof data._version === 'number' ? data._version : 1) < 54) {
    if (data.config && typeof data.config === 'object') {
      const v = data.config.suscripcionesRevisadas;
      data.config.suscripcionesRevisadas = typeof v === 'string' && /^\d{4}-\d{2}$/.test(v) ? v : null;
    }
  }

  // v54 → v55: categorías de gasto fijo (GF.1, ADR 167 D2 a D4). "Internet"
  // pasa a "Internet y TV" y "Telefonía" a "Celular"; un fijo que se llamaba
  // como su categoría se llama como la nueva. "Otro" pasa a "Otros", salvo el
  // fijo que tenía nombre propio: ese queda sin categoría, con su nombre y su
  // ícono, que es como se veía (sin categoría el nombre lo escribe el
  // usuario). Una categoría propia de fijos que ahora es nativa ("Impuestos")
  // se retira y sus fijos toman la nativa. Mercado, Transporte y Mascotas no
  // se tocan: siguen válidas para los fijos que ya las tienen.
  if ((typeof data._version === 'number' ? data._version : 1) < 55) {
    const clave = (s) => String(s ?? '').trim().toLocaleLowerCase('es').normalize('NFD').replace(/\p{Diacritic}/gu, '');
    const nativas = new Map(CATEGORIAS_AGENDA.map(c => [clave(c), c]));
    const absorbidas = new Set();
    if (Array.isArray(data.categoriasPersonalizadas)) {
      data.categoriasPersonalizadas = data.categoriasPersonalizadas.filter(c => {
        const nativa = c && c.seccion === 'fijo' && nativas.has(clave(c.nombre));
        if (nativa) absorbidas.add(c.nombre);
        return !nativa;
      });
    }
    for (const c of Array.isArray(data.compromisos) ? data.compromisos : []) {
      if (!c || typeof c !== 'object' || c.tipo !== 'fijo') continue;
      if (absorbidas.has(c.categoria)) {
        const nativa = nativas.get(clave(c.categoria));
        if (c.descripcion === c.categoria) c.descripcion = nativa;
        c.categoria = nativa;
        continue;
      }
      const nueva = RENOMBRES_CATEGORIA_AGENDA[c.categoria];
      if (!nueva) continue;
      const nombre = String(c.descripcion ?? '').trim();
      if (c.categoria === 'Otro' && nombre && nombre !== 'Otro' && nombre !== 'Otros') {
        c.categoria = null;
        continue;
      }
      if (c.categoria === 'Otro') c.icono = null;
      if (!nombre || nombre === c.categoria) c.descripcion = nueva;
      c.categoria = nueva;
    }
  }

  // v55 → v56: `avances` en la tarjeta de crédito (AVC.1a, ADR 169 D5), la
  // lista de avances que llegaron a una cuenta. Opcional y `undefined`-safe:
  // una tarjeta sin la lista no tiene avances. Los gastos viejos con
  // `avanceTC` no se convierten (D7): nada dice a qué cuenta llegó ese dinero.
  // Migración intencionalmente no-op, mismo precedente de v29 → v30.

  // v56 → v57: varias llaves por cuenta con los tipos de Bre-B (MC.19, ADR
  // 170 D1, D2 y D7). `llave` y `tipoLlave` pasan a ser la primera de
  // `llaves` (un tipo vacío, Otro; "Alfanumérico", "Alfanumérica"); el
  // `alias` pasa a llave Alfanumérica si empieza por @ y a Otro si no, salvo
  // que repita la llave. Nada se borra ni se reformatea: lo que no cumpla el
  // formato de D3 se conserva como está. Idempotente: una cuenta sin `llave`
  // ni `alias` no se toca.
  if ((typeof data._version === 'number' ? data._version : 1) < 57) {
    for (const c of Array.isArray(data.cuentas) ? data.cuentas : []) {
      const dt = c?.datosTransferencia;
      if (!dt || typeof dt !== 'object' || (!('llave' in dt) && !('alias' in dt) && !('tipoLlave' in dt))) continue;
      const llaves = Array.isArray(dt.llaves) ? [...dt.llaves] : [];
      const llave = String(dt.llave ?? '').trim();
      if (llave) {
        const tipo = dt.tipoLlave === 'Alfanumérico' ? 'Alfanumérica' : (TIPOS_LLAVE.includes(dt.tipoLlave) ? dt.tipoLlave : 'Otro');
        llaves.push({ tipo, valor: llave });
      }
      const alias = String(dt.alias ?? '').trim();
      if (alias && !llaves.some(l => l.valor === alias)) {
        llaves.push({ tipo: alias.startsWith('@') ? 'Alfanumérica' : 'Otro', valor: alias });
      }
      delete dt.llave;
      delete dt.tipoLlave;
      delete dt.alias;
      if (llaves.length) dt.llaves = llaves;
      if (!dt.numeroCuenta && !llaves.length) c.datosTransferencia = null;
    }
  }

  // v57 → v58: categorías para Colombia (GAS.10b, ADR 185 D3). "Mecato"
  // pasa a "Antojos" (gastos, límites y lo aprendido de hormiga); un gasto de
  // Transporte con Gasolina, Parqueadero o Peajes pasa a "Carro o moto", y
  // los máximos de esas partes en un límite de Transporte pasan a uno de
  // Carro o moto; "Arreglos" se une a "Ferretería y arreglos". Una categoría
  // propia que se llama como una nativa nueva se retira (sus gastos ya
  // usan ese nombre), como en v55. Idempotente: lo migrado ya no coincide.
  if ((typeof data._version === 'number' ? data._version : 1) < 58) {
    const renombrar = (c) => RENOMBRES_CATEGORIA_GASTO[c] ?? c;
    const aCarro = new Set(SUBCATEGORIAS_A_CARRO);
    for (const g of Array.isArray(data.gastos) ? data.gastos : []) {
      if (!g || typeof g !== 'object') continue;
      if (typeof g.categoria === 'string') g.categoria = renombrar(g.categoria);
      if (g.categoria === 'Transporte' && aCarro.has(g.subcategoriaId)) g.categoria = 'Carro o moto';
      if (SUBCATEGORIAS_UNIDAS[g.subcategoriaId]) g.subcategoriaId = SUBCATEGORIAS_UNIDAS[g.subcategoriaId];
    }
    const nuevos = [];
    for (const p of Array.isArray(data.presupuestos) ? data.presupuestos : []) {
      if (!p || typeof p !== 'object') continue;
      if (typeof p.categoria === 'string') p.categoria = renombrar(p.categoria);
      const subs = p.subcategorias && typeof p.subcategorias === 'object' ? p.subcategorias : null;
      if (!subs) continue;
      for (const [vieja, nueva] of Object.entries(SUBCATEGORIAS_UNIDAS)) {
        if (!(vieja in subs)) continue;
        subs[nueva] = (Number(subs[nueva]) || 0) + (Number(subs[vieja]) || 0);
        delete subs[vieja];
      }
      if (p.categoria !== 'Transporte') continue;
      const movidas = Object.keys(subs).filter(id => aCarro.has(id));
      if (!movidas.length) continue;
      if (movidas.length === Object.keys(subs).length) { p.categoria = 'Carro o moto'; continue; }
      const parte = Object.fromEntries(movidas.map(id => [id, subs[id]]));
      const suma = Object.values(parte).reduce((a, n) => a + (Number(n) || 0), 0);
      movidas.forEach(id => delete subs[id]);
      p.montoMensual = Math.max(0, (Number(p.montoMensual) || 0) - suma);
      nuevos.push({ ...p, id: `${p.id}-carro`, categoria: 'Carro o moto', montoMensual: suma, subcategorias: parte });
    }
    if (nuevos.length) data.presupuestos.push(...nuevos);
    const conceptos = data.config?.hormiga?.conceptos;
    if (conceptos && typeof conceptos === 'object') {
      for (const [vieja, nueva] of Object.entries(RENOMBRES_CATEGORIA_GASTO)) {
        for (const k of Object.keys(conceptos)) {
          if (!k.startsWith(`c:${vieja}|`)) continue;
          conceptos[`c:${nueva}|${k.slice(vieja.length + 3)}`] = conceptos[k];
          delete conceptos[k];
        }
      }
    }
    if (Array.isArray(data.categoriasPersonalizadas)) {
      const nativas = new Set(['Antojos', 'Carro o moto'].map(c => c.toLocaleLowerCase('es')));
      data.categoriasPersonalizadas = data.categoriasPersonalizadas.filter(c =>
        !(c && (c.seccion ?? 'gasto') === 'gasto' && nativas.has(String(c.nombre ?? '').trim().toLocaleLowerCase('es'))));
    }
  }

  // v58 → v59: "Transporte" pasa a "Bus, taxi y apps" (GAS.13a, ADR 188
  // D1), en gastos, límites y lo aprendido de hormiga. Los ids de las
  // subcategorías no cambian y el dinero queda donde estaba. Una categoría
  // propia que ya se llamara así se retira, como en v58. Idempotente.
  if ((typeof data._version === 'number' ? data._version : 1) < 59) {
    const renombrar = (c) => RENOMBRES_CATEGORIA_GASTO_V59[c] ?? c;
    for (const g of Array.isArray(data.gastos) ? data.gastos : []) {
      if (g && typeof g === 'object' && typeof g.categoria === 'string') g.categoria = renombrar(g.categoria);
    }
    for (const p of Array.isArray(data.presupuestos) ? data.presupuestos : []) {
      if (p && typeof p === 'object' && typeof p.categoria === 'string') p.categoria = renombrar(p.categoria);
    }
    const conceptos = data.config?.hormiga?.conceptos;
    if (conceptos && typeof conceptos === 'object') {
      for (const [vieja, nueva] of Object.entries(RENOMBRES_CATEGORIA_GASTO_V59)) {
        for (const k of Object.keys(conceptos)) {
          if (!k.startsWith(`c:${vieja}|`)) continue;
          conceptos[`c:${nueva}|${k.slice(vieja.length + 3)}`] = conceptos[k];
          delete conceptos[k];
        }
      }
    }
    if (Array.isArray(data.categoriasPersonalizadas)) {
      const nativa = 'Bus, taxi y apps'.toLocaleLowerCase('es');
      data.categoriasPersonalizadas = data.categoriasPersonalizadas.filter(c =>
        !(c && (c.seccion ?? 'gasto') === 'gasto' && String(c.nombre ?? '').trim().toLocaleLowerCase('es') === nativa));
    }
  }

  // v59 → v60 (GAS.14a, ADR 189 D1): editar una deuda dividía su tasa entre
  // 100 en cada guardado. Una tasa de entidad (EA) por debajo de 1 % o una
  // personal (mensual) por debajo de 0,1 % es una tasa así: se multiplica por
  // 100 hasta salir de ese rango, máximo tres veces. 0 % se queda en 0.
  if ((typeof data._version === 'number' ? data._version : 1) < 60) {
    for (const c of Array.isArray(data.compromisos) ? data.compromisos : []) {
      if (!c || typeof c !== 'object') continue;
      if (c.tipo !== 'deuda-entidad' && c.tipo !== 'deuda-personal') continue;
      const piso = c.tipo === 'deuda-entidad' || c.tasaUnidad === 'EA' ? 0.01 : 0.001;
      let tasa = Number(c.tasa);
      if (!Number.isFinite(tasa) || tasa <= 0) continue;
      for (let i = 0; i < 3 && tasa < piso; i++) tasa *= 100;
      c.tasa = Number(tasa.toFixed(8));
    }
  }

  // v60 → v61: categorías nuevas (CAT.5, ADR 259 D7). Una categoría propia
  // que se llama como una de las nuevas de su sección ("Tecnología" en
  // Gastos, "Parqueadero" en fijos) se retira y sus registros toman la de
  // Finko, como hizo v55. Idempotente: sin propias que choquen, no hace nada.
  if ((typeof data._version === 'number' ? data._version : 1) < 61) _unirPropias(data, CATEGORIAS_NUEVAS_V61);

  // v61 → v62: Moto y Carro, cada una por su lado (ADR 319 D4). Lo anotado en
  // "Carro o moto" se queda ahí hasta que la persona diga de qué fue; su
  // límite sigue contando las dos (`tambien`). Idempotente.
  if ((typeof data._version === 'number' ? data._version : 1) < 62) {
    _unirPropias(data, CATEGORIAS_NUEVAS_V62);
    for (const p of Array.isArray(data.presupuestos) ? data.presupuestos : []) {
      if (p?.categoria === CARRO_O_MOTO && !Array.isArray(p.tambien)) p.tambien = [...VEHICULOS];
    }
  }

  if (typeof data._version !== 'number' || data._version < SCHEMA_VERSION) {
    data._version = SCHEMA_VERSION;
  }
  return data;
}

/**
 * Hidrata S desde localStorage. Idempotente y tolerante a corrupción.
 *
 * - Si no hay datos persistidos: S queda en estado inicial.
 * - Si el JSON está corrupto: se loguea un warn y S vuelve al estado inicial.
 * - Si los datos son válidos: se aplican migraciones y se cargan en S.
 *
 * Nunca lanza excepción al caller.
 */
export function loadData() {
  _sellado = false;
  const stored = localStorage.getItem(STORAGE_KEY);

  if (stored == null) {
    _applyToS(createInitialState());
    return;
  }

  try {
    const parsed = JSON.parse(stored);
    _applyToS(_migrate(parsed));
  } catch (err) {
    console.warn(
      `[storage] localStorage "${STORAGE_KEY}" corrupto, reseteo a estado inicial.`,
      err,
    );
    _applyToS(createInitialState());
  }
}

/**
 * Persiste S a localStorage tras `DEBOUNCE_MS` de inactividad.
 * Llamadas sucesivas reinician el temporizador - sólo el último estado se escribe.
 */
export function save() {
  if (_sellado) return;
  if (_saveTimer != null) clearTimeout(_saveTimer);
  _saveTimer = setTimeout(_flush, DEBOUNCE_MS);
}

/**
 * Clasifica el uso de almacenamiento en un nivel de aviso (ADR 030). Pura y
 * testeable: no lee el DOM ni S.
 *
 * @param {number} usados  Caracteres (UTF-16) ocupados por el estado serializado.
 * @param {number} [limite=LIMITE_LOCALSTORAGE_CHARS]
 * @returns {{ usados: number, limite: number, ratio: number, nivel: 'ok'|'aviso'|'critico' }}
 */
export function evaluarCuota(usados, limite = LIMITE_LOCALSTORAGE_CHARS) {
  const u = Number.isFinite(usados) && usados > 0 ? usados : 0;
  const l = Number.isFinite(limite) && limite > 0 ? limite : LIMITE_LOCALSTORAGE_CHARS;
  const ratio = u / l;
  const nivel = ratio >= UMBRAL_CRITICO ? 'critico'
    :           ratio >= UMBRAL_AVISO   ? 'aviso'
    :                                      'ok';
  return { usados: u, limite: l, ratio, nivel };
}

/**
 * Estado de cuota actual, medido contra el tamaño en memoria de S (lo que se
 * necesitaría escribir en el próximo guardado). Incluye `falloUltimoGuardado`
 * para que la UI pueda avisar aunque el ratio estimado no llegue al tope:
 * distintos navegadores rechazan la escritura a distintos umbrales, así que un
 * fallo real manda sobre la estimación.
 *
 * @returns {{ usados: number, limite: number, ratio: number, nivel: 'ok'|'aviso'|'critico', falloUltimoGuardado: boolean }}
 */
export function estadoCuota() {
  let usados = 0;
  try { usados = JSON.stringify(S).length; } catch { usados = 0; }
  return { ...evaluarCuota(usados), falloUltimoGuardado: _falloUltimoGuardado };
}

/** Escribe S a localStorage inmediatamente. Sólo se invoca desde el timer. */
function _flush() {
  _saveTimer = null;
  if (_sellado) return;
  const serializado = JSON.stringify(S);
  try {
    localStorage.setItem(STORAGE_KEY, serializado);
    _falloUltimoGuardado = false;
    EventBus.emit('state:save');

    // Monitor de cuota (ADR 030): avisar antes de llenar localStorage. Solo se
    // emite al CAMBIAR de nivel, no en cada guardado, para no saturar de eventos.
    const { nivel } = evaluarCuota(serializado.length);
    if (nivel !== _ultimoNivelCuota) {
      _ultimoNivelCuota = nivel;
      if (nivel !== 'ok') EventBus.emit('storage:cuota', estadoCuota());
    }
  } catch (err) {
    // El cupo se llenó (o el navegador rechazó la escritura): el estado en
    // memoria sigue vivo, pero NO se persistió. Antes esto moría en un
    // console.error silencioso y el usuario perdía el cambio sin enterarse
    // (ADR 030): ahora se marca y se emite un evento para avisarle.
    _falloUltimoGuardado = true;
    _ultimoNivelCuota = 'critico';
    console.error('[storage] save() falló (posible cupo lleno):', err);
    EventBus.emit('storage:error', estadoCuota());
  }
}

/** Cancela un guardado debounced pendiente, si hay uno agendado. */
function _cancelarPendiente() {
  if (_saveTimer != null) {
    clearTimeout(_saveTimer);
    _saveTimer = null;
  }
}

/**
 * Fuerza un flush inmediato sin esperar al debounce. Uso normal: siempre
 * llamar a save(). Excepciones válidas: tests, y `initFlushOnHide()` abajo
 * (cierre de pestaña, donde no hay tiempo de esperar los 200ms).
 */
export function _flushNow() {
  _cancelarPendiente();
  _flush();
}

// ── ESCRITURAS QUE NO PASAN POR save() (PERF.10) ──────────────────
//
// Restaurar un respaldo y borrar todo no serializan S: reemplazan o eliminan
// lo persistido y recargan la página. Antes cada call site hablaba con
// `localStorage` a mano (`config/index.js`, `ui/bloqueo-acceso.js`), así que
// `fk_v1` se nombraba en tres sitios y los dos `clear()` no tenían dueño.
// Ahora la clave y el motor viven solo acá: cambiar de motor es cambiar estas
// dos funciones.

/**
 * Reemplaza lo persistido por el blob de un respaldo importado, sin tocar S
 * (el caller recarga la página y `loadData()` migra lo que quedó escrito).
 *
 * Distingue los dos fallos que antes morían en el mismo `catch` del importador
 * y se le reportaban al usuario como "archivo corrupto": un JSON inválido no
 * es lo mismo que una escritura rechazada por cupo lleno. El segundo caso sí
 * marca `falloUltimoGuardado` y emite `storage:error`, la salvaguarda del
 * ADR 030 D2 que esta ruta no estaba activando.
 *
 * @param {string} texto  Contenido crudo del archivo de respaldo.
 * @returns {'ok'|'json-invalido'|'error-escritura'}
 */
export function restaurarBlob(texto) {
  try {
    JSON.parse(texto);
  } catch {
    return 'json-invalido';
  }

  // Un save() agendado escribiría S encima del respaldo recién importado.
  _cancelarPendiente();

  try {
    localStorage.setItem(STORAGE_KEY, texto);
  } catch (err) {
    // Lo que no cupo es el blob, no S: la cuota se reporta contra su tamaño.
    _falloUltimoGuardado = true;
    _ultimoNivelCuota = 'critico';
    console.error('[storage] restaurarBlob() falló (posible cupo lleno):', err);
    EventBus.emit('storage:error', {
      ...evaluarCuota(String(texto).length),
      falloUltimoGuardado: true,
    });
    return 'error-escritura';
  }

  _falloUltimoGuardado = false;
  // Quien llama recarga: hasta entonces, nada escribe S encima del respaldo.
  _sellado = true;
  return 'ok';
}

/**
 * Borra todo lo que Finko guardó en este dispositivo: el estado (`fk_v1`) y
 * las preferencias de UI (tema, sidebar, aviso de instalación). No re-hidrata
 * S: sus dos call sites (resetear la app y "olvidé mi PIN") recargan la página
 * enseguida.
 *
 * Cancelar el guardado pendiente es parte del contrato: sin eso, un save()
 * agendado antes del borrado reescribía `fk_v1` en los 200 ms siguientes y la
 * recarga resucitaba los datos que el usuario acababa de borrar. Y sellar
 * también (ADR 226 D1): un save() posterior, de una tarea en segundo plano,
 * hacía lo mismo.
 */
export function borrarTodo() {
  _cancelarPendiente();
  _sellado = true;
  localStorage.clear();
  _falloUltimoGuardado = false;
  _ultimoNivelCuota = 'ok';
}

/**
 * Registra el flush inmediato de S al ocultar o cerrar la pestaña.
 * El debounce de save() (200ms) puede perder el último cambio si el usuario
 * cierra la pestaña o el sistema mata la PWA en móvil antes de que corra.
 * Solo flushea si hay un guardado pendiente (_saveTimer activo); no escribe
 * a localStorage sin necesidad.
 */
export function initFlushOnHide() {
  const flushSiPendiente = () => {
    if (_saveTimer != null) _flushNow();
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushSiPendiente();
  });
  window.addEventListener('pagehide', flushSiPendiente);
}

export { STORAGE_KEY, SCHEMA_VERSION, LIMITE_LOCALSTORAGE_CHARS };
