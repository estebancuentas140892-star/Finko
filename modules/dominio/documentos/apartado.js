/**
 * documentos/apartado.js - en qué apartado va lo que se le cuenta a Finko
 * (DIC.3, ADR 243).
 *
 * `interpretarDictado()` (dictado.js) saca el valor, la fecha, el lugar y la
 * categoría de un gasto. Aquí se decide adónde va: un gasto de una vez, el
 * pago de un gasto fijo que ya existe, un abono a una deuda, un gasto fijo
 * nuevo, una deuda nueva, un ingreso o un ingreso fijo; y se arman los
 * datos que ese formulario recibe (el nombre, cada cuánto, el día, la cuota).
 * Reglas en el teléfono, sin IA, como el ADR 242 D3.
 *
 * Funciones puras, sin DOM ni estado. Lo que no se reconoce queda en null:
 * el formulario lo pregunta. Nada se guarda sin que la persona confirme.
 */

import { comoNubank, sinConQue, sinValores, valoresDichos } from './dictado.js';
import { MARCAS, TAGS_CATEGORIA_AGENDA } from '../../core/constants.js';
import { servicioPorNombre } from '../../infra/marcas.js';

/** Los apartados, en el orden en que se ofrecen como "otra opción". */
export const APARTADOS = Object.freeze([
  'gasto', 'pago-fijo', 'abono', 'nuevo-fijo', 'nueva-deuda', 'ingreso', 'ingreso-fijo',
]);

/** De qué sección se abrió la hoja: da la pista cuando la frase no la da. */
export const CONTEXTOS = Object.freeze(['', 'fijo', 'deuda', 'porpagar', 'ingreso']);

const _normal = t => String(t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9ñ$.,\s]/g, ' ').replace(/[.,](?!\d)/g, ' ').replace(/\s+/g, ' ').trim();

// ── CADA CUÁNTO Y QUÉ DÍA ───────────────────────────────────────

const _FRECUENCIAS = [
  [/\b(?:cada quincena|por quincena|quincenal(?:es|mente)?|cada (?:15|quince)(?: dias)?(?! (?:de|del|mil|lucas|pesos|meses|semanas)\b))\b/, 'Quincenal'],
  [/\b(?:cada semana|por semana|semanal(?:es|mente)?|cada (?:8|ocho) dias)\b/, 'Semanal'],
  [/\b(?:cada dia|todos los dias|diario|diariamente)\b/, 'Diario'],
  [/\b(?:cada (?:2|dos) meses|bimestral(?:es|mente)?)\b/, 'Bimestral'],
  [/\b(?:cada (?:3|tres) meses|trimestral(?:es|mente)?)\b/, 'Trimestral'],
  [/\b(?:cada (?:6|seis) meses|cada semestre|semestral(?:es|mente)?)\b/, 'Semestral'],
  [/\b(?:cada ano|al ano|por ano|anual(?:es|mente)?)\b/, 'Anual'],
  [/\b(?:cada mes|de cada mes|al mes|por mes|todos los meses|mensual(?:es|mente)?|mensualidad)\b/, 'Mensual'],
];

/**
 * Cada cuánto se dice que se repite: "cada mes", "quincenal", "al año".
 * @param {string} frase
 * @returns {string|null} Una de `FRECUENCIAS` (constants.js), o null.
 */
export function frecuenciaDicha(frase) {
  frase = _normal(frase);
  for (const [rx, frecuencia] of _FRECUENCIAS) if (rx.test(frase)) return frecuencia;
  return null;
}

const _MESES = 'enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre';

/**
 * El día del mes en que se paga: "el 15 de cada mes", "los 5", "cada 30",
 * "el día diez". No cuenta "el 15 de diciembre" (una fecha), "cada 15 días"
 * (cada cuánto) ni "el 20 mil" (un valor).
 * @param {string} frase
 * @returns {number|null} De 1 a 31.
 */
export function diaDicho(frase) {
  frase = _normal(frase);
  const real = new RegExp(`\\b(?:el dia|los dias|el|los|cada|todos los) (\\d{1,2}|[a-z]+)\\b(?! ?(?:mil|lucas|luca|pesos|millones|millon|palos|dias|dia|semanas|meses|cuotas|anos|de (?:${_MESES})|[.,]\\d))`, 'g');
  let m;
  while ((m = real.exec(frase))) {
    const valor = /^\d+$/.test(m[1]) ? Number(m[1]) : valoresDichos(m[1])[0];
    if (Number.isInteger(valor) && valor >= 1 && valor <= 31) return valor;
  }
  if (/\b(?:fin de mes|cada fin de mes|ultimo dia del mes)\b/.test(frase)) return 31;
  return null;
}

/**
 * El día de pago cuando no se dijo (ADR 252 D5 en el gasto fijo, ADR 253 D1
 * en el ingreso fijo y la deuda): la persona no llena, solo
 * corrige. Cada quincena es el 15 (y el 30); el sueldo y la pensión de cada
 * mes llegan el 30 (`finDeMes`); lo demás, el día de hoy, el día en que se
 * cuenta. Sin `hoyISO`, null.
 * @param {string|null} frecuencia
 * @param {string} hoyISO 'YYYY-MM-DD'.
 * @param {{ finDeMes?: boolean }} [opciones]
 * @returns {number|null}
 */
export function diaSinDecir(frecuencia, hoyISO, { finDeMes = false } = {}) {
  if (frecuencia === 'Quincenal') return 15;
  if (finDeMes && (!frecuencia || frecuencia === 'Mensual')) return 30;
  const dia = /^\d{4}-\d{2}-(\d{2})$/.exec(String(hoyISO ?? ''))?.[1];
  return dia ? Number(dia) : null;
}

// ── LO QUE SE PAGA CADA MES: EL GASTO FIJO ──────────────────────

/** Las palabras de un gasto fijo, con su categoría (CATEGORIAS_AGENDA) y el nombre que lleva. */
const _FIJO_POR_PALABRA = [
  [/\barriendo\b/, 'Arriendo', 'Arriendo'],
  [/\badministracion\b/, 'Administración', 'Administración'],
  [/\b(?:netflix|disney|hbo|prime video|amazon prime|star plus|paramount|youtube premium|spotify|apple music|deezer|crunchyroll|streaming)\b/, 'Streaming', null],
  [/\b(?:servicios publicos|servicios|agua|acueducto|luz|energia|gas natural|gas|epm|vanti|enel|codensa|celsia)\b/, 'Servicios públicos', null],
  [/\b(?:internet|wifi|television|cable|tigo|etb)\b/, 'Internet y TV', null],
  [/\b(?:celular|plan de datos|plan del celular|movistar)\b/, 'Celular', 'Celular'],
  [/\b(?:suscripcion|icloud|google one|chatgpt)\b/, 'Suscripciones', null],
  [/\b(?:colegio|universidad|pension del colegio|matricula|jardin infantil|guarderia|semestre|clases de \S+|escuela de \S+)\b/, 'Educación', null],
  [/\b(?:medicina prepagada|prepagada|colsanitas)\b/, 'Medicina prepagada', 'Medicina prepagada'],
  [/\b(?:seguro|seguros|poliza|plan exequial|funeraria|exequias)\b/, 'Seguros', 'Seguro'],
  [/\b(?:seguridad social|pila|eps|pension)\b/, 'Seguridad social', 'Seguridad social'],
  [/\b(?:predial|impuesto|impuestos)\b/, 'Impuestos', null],
  [/\b(?:gimnasio|gym|smart fit|bodytech)\b/, 'Gimnasio', 'Gimnasio'],
  [/\b(?:empleada|servicio domestico|senora del aseo|ninera)\b/, 'Servicio doméstico', 'Servicio doméstico'],
  [/\bcuota de manejo\b/, 'Cuota de manejo', 'Cuota de manejo'],
  // CAT.5 (ADR 259 D3 y D6).
  [/\b(?:transporte escolar|ruta escolar|ruta del colegio|la ruta)\b/, 'Transporte escolar', 'Transporte escolar'],
  [/\bparqueadero\b/, 'Parqueadero', 'Parqueadero'],
  [/\b(?:ayuda (?:a|para) (?:mi|mis) \S+|le mando a (?:mi|mis) \S+|les mando a (?:mi|mis) \S+|le doy a (?:mi|mis) \S+)\b/, 'Ayuda a la familia', 'Ayuda a la familia'],
  [/\b(?:diezmo|ofrenda|donacion|donaciones|fundacion)\b/, 'Donaciones', null],
];

/** Cómo se escribe el nombre de lo dicho ("epm" es "EPM"). */
const _NOMBRE_PROPIO = {
  epm: 'EPM', etb: 'ETB', hbo: 'HBO Max', eps: 'EPS', pila: 'PILA', icloud: 'iCloud', chatgpt: 'ChatGPT',
  disney: 'Disney+', 'star plus': 'Star+', 'prime video': 'Prime Video', 'amazon prime': 'Prime Video',
  sistecredito: 'Sistecrédito', bancamia: 'Bancamía', 'mundo mujer': 'Mundo Mujer', addi: 'Addi', icetex: 'Icetex', 'rappi pay': 'RappiPay', rappipay: 'RappiPay',
  'youtube premium': 'YouTube Premium', 'apple music': 'Apple Music', 'smart fit': 'Smart Fit', 'google one': 'Google One',
};

const _titulo = t => (_NOMBRE_PROPIO[t] ?? t.replace(/\b[a-zñ]/g, c => c.toUpperCase()));

// ── LA EMPRESA QUE COBRA: CLARO, EPM, TIGO ──────────────────────

/** La categoría de gasto fijo de cada grupo del catálogo de marcas: la primera que lo ofrece. */
const _CATEGORIA_DEL_GRUPO = Object.entries(TAGS_CATEGORIA_AGENDA).reduce((m, [categoria, grupos]) => {
  for (const g of grupos) if (!(g in m) && g !== 'domicilios') m[g] = categoria;
  return m;
}, {});

/** Cómo sale la empresa en su cuenta (la razón social) cuando no es su nombre. Va antes que el catálogo: "UNE EPM" es Tigo. */
const _RAZON_SOCIAL = [
  ['une epm', 'tigo'], ['une telecomunicaciones', 'tigo'], ['colombia movil', 'tigo'],
  ['comcel', 'claro'], ['telmex', 'claro'],
  ['colombia telecomunicaciones', 'movistar'], ['telefonica', 'movistar'],
];

/** Nombres del catálogo que a secas no dicen la empresa ("compré en Apple"). */
const _NO_DICE_LA_EMPRESA = new Set(['google', 'apple']);

/** "Claro" es también "claro que sí": dicho, cuenta solo junto a lo que se le paga. */
const _CLARO_EMPRESA = /\b(?:de|del|a|al|con|en|el|la|pague|pago|pagar|plan|factura|recibo|cuenta|internet|celular|operador|servicio)\s+claro\b(?!\s+que\b)/;

/** Palabras del plan del celular: Claro, Movistar y Tigo venden los dos. */
const _DEL_CELULAR = /\b(?:celular|cel|movil|plan de datos|datos|minutos|prepago|postpago|recarga)\b/;

const _sinSignos = t => ` ${String(t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, ' ').trim()} `;

/**
 * La empresa que cobra, si se nombra: "la de Claro", "EPM", "Tigo"; en una
 * cuenta, también su razón social ("COMCEL S.A." es Claro). Solo las del
 * catálogo de marcas que tienen categoría de gasto fijo (ADR 025, 167).
 * @param {string} texto
 * @param {{ documento?: boolean }} [opciones] `documento`: el texto es una
 *   cuenta leída, donde "claro" a secas ya es la empresa.
 * @returns {{ id: string, nombre: string, categoria: string }|null}
 */
export function empresaDicha(texto, { documento = false } = {}) {
  const t = _sinSignos(texto);
  if (!t.trim()) return null;
  const conCategoria = (marca) => {
    const grupo = marca.categorias.find(g => g in _CATEGORIA_DEL_GRUPO);
    if (!grupo) return null;
    const categoria = grupo === 'telefonia' && _DEL_CELULAR.test(t) ? 'Celular' : _CATEGORIA_DEL_GRUPO[grupo];
    return { id: marca.id, nombre: marca.nombre, categoria };
  };
  for (const [razon, id] of _RAZON_SOCIAL) {
    if (t.includes(` ${razon} `)) return conCategoria(MARCAS.find(m => m.id === id));
  }
  for (const marca of MARCAS) {
    const dicha = marca.aliases.some(a => !_NO_DICE_LA_EMPRESA.has(a) && t.includes(` ${a} `)
      && (a !== 'claro' || documento || _CLARO_EMPRESA.test(t)));
    const empresa = dicha ? conCategoria(marca) : null;
    if (empresa) return empresa;
  }
  return null;
}

/**
 * El servicio de un gasto fijo que se llama solo así: "Max", "Claro",
 * "Office" (ADR 291). En una frase esas palabras pueden ser otra cosa.
 * @param {string} nombre
 * @returns {{ nombre: string, marca: string, categoria: string }|null}
 */
export function fijoPorSuNombre(nombre) {
  const marca = servicioPorNombre(nombre, { fijo: true });
  const grupo = marca?.categorias.find(g => g in _CATEGORIA_DEL_GRUPO);
  return grupo ? { nombre: marca.nombre, marca: marca.id, categoria: _CATEGORIA_DEL_GRUPO[grupo] } : null;
}

/** ¿La categoría de gasto fijo ofrece la empresa en "¿Cuál plataforma?"? */
const _ofrece = (categoria, id) => {
  const grupos = TAGS_CATEGORIA_AGENDA[categoria] ?? [];
  return Boolean(MARCAS.find(m => m.id === id)?.categorias.some(g => grupos.includes(g)));
};

/**
 * La categoría de un gasto fijo y su nombre por lo dicho ("Netflix" da
 * Streaming y "Netflix"; "el arriendo", Arriendo). Gana la palabra que
 * aparece primero. Si se nombra la empresa ("la de Claro"), ella da el
 * nombre y la marca; la categoría, la palabra si la empresa es de ella
 * ("el celular con Claro" es Celular).
 * @param {string} frase Normalizada.
 * @param {{ documento?: boolean }} [opciones] Como en `empresaDicha`.
 * @returns {{ categoria: string, nombre: string, marca?: string }|null}
 */
export function fijoDicho(frase, { documento = false } = {}) {
  let mejor = null;
  for (const [rx, categoria, nombre] of _FIJO_POR_PALABRA) {
    const m = rx.exec(frase);
    if (m && (!mejor || m.index < mejor.index)) mejor = { index: m.index, categoria, nombre: nombre ?? _titulo(m[0]) };
  }
  const empresa = empresaDicha(frase, { documento });
  if (empresa) {
    const categoria = mejor && _ofrece(mejor.categoria, empresa.id) ? mejor.categoria : empresa.categoria;
    return { categoria, nombre: empresa.nombre, marca: empresa.id };
  }
  return mejor ? { categoria: mejor.categoria, nombre: mejor.nombre } : null;
}

// ── LO QUE SE DEBE: LA DEUDA ────────────────────────────────────

/** Una deuda que nace: lo que se pidió prestado, lo que se fió, lo comprado a cuotas. */
const _DEBE = /\b(?:le debo|les debo|debo|me prestaron|me presto|me fiaron|me fio|saque un (?:credito|prestamo)|saque (?:credito|prestamo)|pedi un (?:credito|prestamo)|me aprobaron|me desembolsaron|tengo (?:una )?deuda|hipoteca|fiado|(?:a|en) (?:\S+ )?cuotas)\b/;

/** Dinero que va a una deuda que ya existe. */
const _ABONA = /\b(?:abone|abonamos|abono|abonar|abonarle|le abone)\b/;

/** Las entidades que una frase puede nombrar como a quien se le debe. */
const _ENTIDADES = [
  [/\bbancolombia\b/, 'Bancolombia'], [/\bdavivienda\b/, 'Davivienda'], [/\bbbva\b/, 'BBVA Colombia'],
  [/\bbanco de bogota\b/, 'Banco de Bogotá'], [/\bbanco popular\b/, 'Banco Popular'],
  [/\b(?:colpatria|scotiabank)\b/, 'Scotiabank Colpatria'], [/\b(?:banco de )?occidente\b/, 'Banco de Occidente'],
  [/\bav villas\b/, 'Banco AV Villas'], [/\bnu(?:bank)?\b/, 'Nubank'], [/\blulo\b/, 'Lulo Bank'], [/\bdaviplata\b/, 'Daviplata'],
  [/\b(?:a|con|en|de|desde) mercado ?pago\b/, 'Mercado Pago'],
];

/** Las que no están en la lista: van en "Otra" con su nombre. */
const _OTRAS_ENTIDADES = /\b(sistecredito|addi|icetex|cooperativa \S+|cooperativa|fondo de empleados|banco agrario|bancamia|mundo mujer|banco falabella|falabella|banco caja social|caja social|rappi ?pay|credifamilia|confiar|cotrafa|comfama|comfenalco)\b/;

/** El tipo de crédito con una entidad (CATEGORIAS_DEUDA). */
const _CREDITO_POR_PALABRA = [
  [/\b(?:hipoteca|vivienda|apartamento|leasing habitacional)\b/, 'Vivienda'],
  [/\b(?:carro|moto|vehiculo)\b/, 'Vehículo'],
  [/\b(?:icetex|estudio|universidad|semestre|educativo)\b/, 'Educativo'],
  [/\b(?:negocio|microcredito|emprendimiento|bancamia|mundo mujer)\b/, 'Negocio'],
  [/\b(?:compre|compramos|sistecredito|addi|almacen)\b/, 'Compra a cuotas'],
  [/\b(?:libre inversion|credito|prestamo)\b/, 'Libre inversión'],
  [/\b(?:a|en) (?:\S+ )?cuotas\b/, 'Compra a cuotas'],
];

/** Quién es para ti la persona a la que le debes (CATEGORIAS_DEUDA_PERSONAL). */
const _RELACION = [
  [/\b(?:mama|papa|mami|papi|madre|padre|hermano|hermana|tio|tia|primo|prima|abuelo|abuela|abuelita|suegro|suegra|hijo|hija|esposo|esposa|novio|novia|cunado|cunada)\b/, 'Familiar'],
  [/\b(?:amigo|amiga|parcero|parcera|companero|companera)\b/, 'Amigo'],
  [/\b(?:vecino|vecina)\b/, 'Vecino'],
  // CAT.5 (ADR 259 D4 y D5): el adelanto del jefe; la natillera ya no es una deuda.
  [/\b(?:jefe|jefa|patron|patrona|adelanto de sueldo|adelanto de nomina|anticipo)\b/, 'Jefe o empresa'],
  [/\b(?:prestamista|gota a gota|paga diario)\b/, 'Prestamista particular'],
  [/\b(?:tienda|fiado|me fiaron|me fio)\b/, 'Fiado'],
];

export { _persona as personaDicha };

const _NO_ES_NOMBRE = new Set(['el', 'la', 'los', 'las', 'un', 'una', 'mi', 'mis', 'su', 'que', 'y', 'con', 'en', 'de', 'del', 'a', 'al', 'por', 'para', 'pesos', 'mil', 'cuotas', 'banco', 'tienda', 'natillera']);

const _ES_UN_DIA = /^(?:hoy|ayer|antier|anteayer|anoche|lunes|martes|miercoles|jueves|viernes|sabado|domingo)$/;

/**
 * A quién se le debe, si es una persona: "le debo a mi mamá" da "Mamá"; "me
 * prestó Juan" o "le debo 300 mil a Juan Pérez", "Juan Pérez".
 * @param {string} texto Como se dijo (para las mayúsculas).
 * @returns {string|null}
 */
function _persona(texto) {
  const palabras = String(texto ?? '').replace(/[.,;:!?¿¡"()]/g, ' ').split(/\s+/).filter(Boolean);
  const n = palabras.map(p => _normal(p));
  const tomar = (i) => {
    if (['mi', 'mis', 'su'].includes(n[i])) {
      const p = palabras[i + 1];
      return p && !_NO_ES_NOMBRE.has(n[i + 1]) ? p[0].toUpperCase() + p.slice(1) : null;
    }
    if (!palabras[i] || _NO_ES_NOMBRE.has(n[i]) || !/^[A-ZÁÉÍÓÚÑ]/.test(palabras[i])) return null;
    const nombre = [palabras[i]];
    if (palabras[i + 1] && /^[A-ZÁÉÍÓÚÑ]/.test(palabras[i + 1]) && !_NO_ES_NOMBRE.has(n[i + 1])) nombre.push(palabras[i + 1]);
    return nombre.join(' ');
  };
  for (let i = 0; i < n.length; i++) {
    // "le debo (...) a X": X es la persona.
    if ((n[i] === 'debo' || n[i] === 'presto' || n[i] === 'fio') && n[i - 1] !== 'me') {
      for (let j = i + 1; j < Math.min(n.length, i + 8); j++) {
        if (n[j] === 'a' || n[j] === 'al') { const p = tomar(j + 1); if (p) return p; }
      }
    }
    // "me prestó X", "me prestó mi mamá".
    if ((n[i] === 'presto' || n[i] === 'fio') && n[i - 1] === 'me') {
      // "Ana me prestó", "mi mamá me fió": quien va antes, si no se dijo después.
      const p = tomar(i + 1) ?? (_ES_UN_DIA.test(n[i - 2]) ? null : tomar(['mi', 'su'].includes(n[i - 3]) ? i - 3 : i - 2));
      if (p) return p;
    }
  }
  return null;
}

// ── LO QUE ENTRA CADA MES: EL INGRESO FIJO ──────────────────────

/** Dinero que entra, dicho en presente ("me pagan", "gano"): es un ingreso que se repite. */
const _ENTRA_SIEMPRE = /\b(?:me pagan|gano|me consignan|me llega|me llegan|me entra|me entran|mi sueldo|mi salario|mi pension|mi mesada)\b/;

/** Dinero que entra, dicho en pasado (mensajes.js y dictado.js lo leen igual). */
const _ENTRA = /\b(?:me pagaron|me pago|me llego|me llegaron|recibi|me consignaron|me transfirieron|me giraron|me abonaron|me devolvieron|cobre|vendi|me gane|gane)\b/;

/** Lo que dice que el dinero salió. */
const _SALE = /\b(?:gaste|gastamos|pague|pagamos|compre|compramos|me cobraron|me costo|invite|tanquee|abone)\b/;

/** El tipo de ingreso (CATEGORIAS_INGRESO) y su nombre. */
const _INGRESO_POR_PALABRA = [
  [/\b(?:sueldo|salario|nomina)\b/, 'Salario', 'Sueldo'],
  [/\b(?:pension|mesada)\b/, 'Pensión', 'Pensión'],
  [/\barriendo\b/, 'Arriendo', 'Arriendo'],
  [/\bsubsidio\b/, 'Subsidio', 'Subsidio'],
  [/\b(?:honorarios|contrato de prestacion)\b/, 'Honorarios', 'Honorarios'],
  [/\bcomision(?:es)?\b/, 'Comisión', 'Comisión'],
  [/\b(?:ventas|vendo)\b/, 'Venta', 'Ventas'],
];

function _ingresoDicho(frase) {
  for (const [rx, categoria, nombre] of _INGRESO_POR_PALABRA) if (rx.test(frase)) return { categoria, nombre };
  return null;
}

// ── LO QUE YA EXISTE: UN FIJO O UNA DEUDA DICHOS POR SU NOMBRE ──

/** Palabras de un nombre que no lo distinguen de otros. */
const _GENERICAS = new Set([
  'pago', 'gasto', 'fijo', 'cuota', 'servicio', 'servicios', 'plan', 'mensual', 'deuda', 'credito', 'prestamo',
  'banco', 'libre', 'inversion', 'compra', 'cuotas', 'tarjeta', 'otra', 'otro',
]);

/** Las que solo unen: estar en la frase no dice nada. */
const _UNEN = new Set(['para', 'por', 'con', 'del', 'los', 'las', 'una', 'mis']);

/** Lo mismo dicho de otra forma: "ya pagué la energía" es la luz. */
const _IGUALES = { energia: 'luz', acueducto: 'agua', wifi: 'internet', gym: 'gimnasio' };
const _comun = p => _IGUALES[p] ?? p;

/**
 * Los fijos o las deudas que la frase nombra mejor: casi siempre uno; varios
 * si empatan ("Luz de la casa" y "Luz de la finca" cuando se dijo "la luz").
 * Cada palabra distinta del nombre que aparece en la frase vale 2
 * ("davivienda", "arriendo"); una genérica ("tarjeta", "crédito"), 1.
 * @param {string} frase Normalizada.
 * @param {{ id: string, label: string }[]} lista
 * @returns {string[]} Sus id.
 */
export function nombradosEnLaFrase(frase, lista) {
  const dichas = new Set(comoNubank(frase).split(' ').map(_comun));
  let mejor = 0;
  let ids = [];
  for (const item of Array.isArray(lista) ? lista : []) {
    const palabras = [...new Set(comoNubank(_normal(item.label)).split(' ').filter(p => p.length >= 3 && !_UNEN.has(p)).map(_comun))];
    const valor = palabras.reduce((s, p) => s + (dichas.has(p) ? (_GENERICAS.has(p) ? 1 : 2) : 0), 0);
    if (!valor || valor < mejor) continue;
    if (valor > mejor) { mejor = valor; ids = []; }
    ids.push(item.id);
  }
  return ids;
}

/** "La tarjeta de crédito" no nombra ninguna, ni al "Crédito de vivienda". */
const _sinDecirTarjeta = frase => frase.replace(/\btarjetas?(?: de credito)?\b/g, ' ');

/** Lo que se dice al pagar un banco sin nombrar otra cosa: "pagué lo de la tarjeta Nu", "le consigné a Nu". */
const _SOLO_EL_BANCO = /^(?:(?:ya|hoy|ayer|anoche|antier|le|les|pague|pagamos|consigne|lo|la|las|el|mi|a|al|de|del|en|tarjeta|credito|cuota|minimo|saldo|extracto)(?: |$))*$/;

/** Los bancos y billeteras con que se paga. */
const _CON_QUE_SE_PAGA = [..._ENTIDADES.map(([rx]) => rx), /\bnequi\b/];

/** La frase sin el banco con que se pagó ("el almuerzo 30 mil, Nu"). A quien se le paga ("le pagué a Nu") se queda. */
function _sinConQueBanco(frase) {
  return _CON_QUE_SE_PAGA.reduce((queda, rx) => {
    const banco = rx.exec(queda);
    const antes = banco && _normal(sinValores(queda.slice(0, banco.index)));
    if (!banco || _SOLO_EL_BANCO.test(antes) || /\b(?:a|al)$/.test(antes)) return queda;
    return _sinDecirTarjeta(queda.replace(rx, ' '));
  }, frase.replace(/\b(?:en )?efectivo\b/, ' ')).replace(/\s+/g, ' ').trim();
}

/**
 * Los fijos o las deudas de los que habla la frase. El banco con que se pagó
 * no nombra a ninguno: "mercado con Bancolombia" no es el "Seguro Bancolombia"
 * (BUG-059). Solo desempata, si otra palabra ya nombró a varios.
 * @param {string} frase Normalizada.
 * @param {{ id: string, label: string }[]} lista
 * @returns {string[]} Sus id.
 */
export function dichosPorSuNombre(frase, lista) {
  const ids = nombradosEnLaFrase(_sinConQueBanco(frase), lista);
  return ids.length < 2 ? ids : nombradosEnLaFrase(frase, lista.filter(x => ids.includes(x.id)));
}

/** El único de la lista; `null` si no hay ninguno o empatan dos. */
const _unico = ids => (ids.length === 1 ? ids[0] : null);
export const nombradoEnLaFrase = (frase, lista) => _unico(nombradosEnLaFrase(frase, lista));

/**
 * La tarjeta que se pagó: la que se nombró o la única que debe algo. Entre
 * varias sin nombrar no se elige: se pregunta (`id: null`).
 * @param {string} frase Normalizada.
 * @param {{ sola: boolean }} pago
 * @param {{ id: string, label: string, tarjeta?: boolean }[]} deudas
 * @returns {{ id: string|null }|null} `null` si lo que se pagó no es una tarjeta de Finko.
 */
function _tarjetaQuePaga(frase, pago, deudas) {
  const tarjetas = deudas.filter(d => d.tarjeta || /\btarjeta\b/.test(_normal(d.label)));
  const id = nombradoEnLaFrase(_sinDecirTarjeta(sinConQue(frase)), tarjetas);
  if (id) return { id };
  if (!pago.sola || !tarjetas.length) return null;
  return { id: tarjetas.length === 1 ? tarjetas[0].id : null };
}

// ── LOS VALORES DE UNA DEUDA ────────────────────────────────────

/** La cuota: "cuotas de 200 mil", "pago 150.000 al mes", "8 millones, pago 400 mil". */
function _cuota(frase) {
  let m = /\bcuotas? (?:mensual(?:es)? )?(?:de )?(.{1,30})/.exec(frase);
  if (m) {
    const v = valoresDichos(m[1]).find(x => x >= 1000);
    if (v) return v;
  }
  m = /((?:\S+ ){1,4})(?:pesos )?(?:al mes|mensuales|cada mes|mensual)\b/.exec(frase);
  if (m) {
    const v = valoresDichos(m[1]).filter(x => x >= 1000).at(-1);
    if (v) return v;
  }
  m = /\bpago (.{1,30})/.exec(frase);
  return (m && valoresDichos(frase).length > 1 && valoresDichos(m[1]).find(x => x >= 1000)) || null;
}

/** Cuántas cuotas faltan: "12 cuotas", "a 24 meses", "faltan diez cuotas". */
export function cuotasDichasEn(texto) {
  const frase = _normal(texto);
  for (const m of frase.matchAll(/\b(\S+) (?:cuotas|meses)\b/g)) {
    const v = /^\d+$/.test(m[1]) ? Number(m[1]) : valoresDichos(m[1])[0];
    if (Number.isInteger(v) && v >= 1 && v <= 600) return v;
  }
  return null;
}

// ── LA DECISIÓN ─────────────────────────────────────────────────

/**
 * En qué apartado va lo dicho, con los datos de cada formulario.
 *
 * @param {{
 *   texto: string,
 *   interp: ReturnType<typeof import('./dictado.js').interpretarDictado>,
 *   fijos?: { id: string, label: string, marca?: string|null }[],
 *   deudas?: { id: string, label: string, tarjeta?: boolean }[],
 *   contexto?: string,
 *   tarjetas?: number,
 *   tipoDeuda?: string,
 *   hoy?: string,
 * }} d `fijos`: los que tienen algo por pagar este mes (`destinosPagoFijo`).
 *   `deudas`: las que tienen saldo (`destinosAbono`). `contexto`: la sección
 *   que abrió la hoja ('fijo', 'deuda', 'porpagar', 'ingreso'), la pista si la frase no
 *   dice más. `tarjetas`: cuántas tarjetas de crédito tiene (ADR 244: lo
 *   comprado a cuotas sin decir con qué va a la tarjeta si la hay).
 *   `tipoDeuda` ('deuda-entidad' o 'deuda-personal', ADR 245 D2): lo que la
 *   persona eligió en Deudas antes de hablar; manda sobre lo que se adivine.
 *   `hoy` ('YYYY-MM-DD', ADR 253): lo que no se dijo sale lleno con valores
 *   sensatos (el día, el tipo, la cuota), para corregir y no para llenar.
 * @returns {{
 *   apartado: string,
 *   fijoId: string|null,
 *   deudaId: string|null,
 *   fijo: { nombre: string, categoria: string|null, marca: string|null, monto: number|null, frecuencia: string|null, diaPago: number|null },
 *   deuda: { tipo: 'deuda-entidad'|'deuda-personal', nombre: string, entidad: string|null, entidadOtra: string, categoria: string|null, saldo: number|null, cuota: number|null, cuotas: number|null, diaPago: number|null, forma: 'cuota'|'cuando'|null },
 *   ingresoFijo: { nombre: string, categoria: string|null, monto: number|null, frecuencia: string|null, diaPago: number|null },
 * }}
 */
export function apartadoDelDictado({ texto, interp, fijos = [], deudas = [], contexto = '', tarjetas = 0, tipoDeuda = '', hoy = '' }) {
  const frase = _normal(texto);
  const monto = interp?.total?.valor ?? null;
  const frecuencia = frecuenciaDicha(frase);
  const dia = diaDicho(frase);
  const sale = _SALE.test(frase);

  // El gasto fijo nuevo.
  const queFijo = fijoDicho(frase);
  const lugar = interp?.establecimiento?.valor ?? '';
  const fijo = {
    nombre: queFijo?.nombre ?? lugar ?? '',
    categoria: queFijo?.categoria ?? null,
    marca: queFijo?.marca ?? null,
    monto,
    frecuencia,
    diaPago: dia ?? diaSinDecir(frecuencia, hoy),
  };

  // La deuda nueva.
  const entidad = _ENTIDADES.find(([rx]) => rx.test(frase))?.[1] ?? null;
  const otra = entidad ? null : _OTRAS_ENTIDADES.exec(frase)?.[1] ?? null;
  const relacion = _RELACION.find(([rx]) => rx.test(frase))?.[1] ?? null;
  // "Debo 2 millones de la tarjeta" es de una entidad, salvo que se diga a quién (BUG-054).
  const suya = interp?.debeTarjeta ?? null;
  const yaEsta = suya && !suya.nueva ? _tarjetaQuePaga(frase, { sola: suya.sola && !entidad && !otra }, deudas) : null;
  const deTarjeta = Boolean(suya && (entidad || otra || yaEsta || (suya.clara && !relacion && !_persona(texto))));
  // ADR 245 D2: en Deudas la persona ya dijo si es con una entidad o con una persona.
  const conEntidad = tipoDeuda === 'deuda-entidad' || tipoDeuda === 'deuda-personal'
    ? tipoDeuda === 'deuda-entidad'
    : Boolean(entidad || otra) || deTarjeta || (!relacion && /\b(?:banco|credito|prestamo|hipoteca|leasing|a cuotas|en cuotas|\S+ cuotas)\b/.test(frase));
  const cuotaDicha = _cuota(frase);
  const cuotasDichas = cuotasDichasEn(frase);
  const montos = interp?.total ? [interp.total.valor, ...(interp.total.alternativas ?? [])] : [];
  const sinCuota = montos.filter(v => v !== cuotaDicha);
  // De una tarjeta que apenas dan, el valor dicho es lo que presta: todavía no se debe.
  const saldo = suya?.nueva ? null : sinCuota.length ? Math.max(...sinCuota) : (cuotaDicha && cuotasDichas ? cuotaDicha * cuotasDichas : null);
  // ADR 253 D2: con una entidad, lo que no se dijo sale lleno para corregir:
  // la cuota es lo que se debe entre las cuotas (12 si no se dijeron) y se
  // paga el día de hoy. Con una persona, sin cuota ni día, "Cuando pueda".
  const cuotas = cuotasDichas ?? (conEntidad && saldo && !cuotaDicha ? 12 : null);
  const cuota = cuotaDicha ?? (conEntidad && saldo && cuotas ? Math.ceil(saldo / cuotas / 1000) * 1000 : null);
  const conCuota = conEntidad || Boolean(cuotaDicha || dia);
  const deuda = {
    tipo: conEntidad ? 'deuda-entidad' : 'deuda-personal',
    nombre: conEntidad ? (deTarjeta ? deudas.find(d => d.id === yaEsta?.id)?.label ?? (entidad || otra ? '' : suya.nombre) : '') : (_persona(texto) ?? ''),
    entidad: conEntidad ? (entidad ?? (otra ? 'otra' : null)) : null,
    entidadOtra: conEntidad && otra ? _titulo(otra) : '',
    categoria: deTarjeta ? 'Tarjeta de crédito' : conEntidad
      ? (_CREDITO_POR_PALABRA.find(([rx]) => rx.test(frase))?.[1] ?? 'Libre inversión')
      : (relacion ?? 'Otro'),
    saldo,
    cuota,
    cuotas,
    diaPago: dia ?? (conCuota ? diaSinDecir('Mensual', hoy) : null),
    forma: conEntidad ? null : (conCuota ? 'cuota' : 'cuando'),
  };

  // El ingreso fijo.
  // ADR 253 D1: sin tipo, el sueldo (el ingreso fijo más común); sin cada
  // cuánto, cada mes; sin día, el 15 y el 30 en la quincena y el 30 en el
  // sueldo o la pensión de cada mes.
  const queIngreso = _ingresoDicho(frase) ?? { categoria: 'Salario', nombre: interp?.concepto?.valor || 'Sueldo' };
  const frecuenciaIngreso = frecuencia ?? 'Mensual';
  const ingresoFijo = {
    nombre: queIngreso.nombre ?? interp?.concepto?.valor ?? '',
    categoria: queIngreso.categoria,
    monto,
    frecuencia: frecuenciaIngreso,
    diaPago: dia ?? diaSinDecir(frecuenciaIngreso, hoy, { finDeMes: ['Salario', 'Pensión'].includes(queIngreso.categoria) }),
  };

  // La empresa nombrada ("la de Claro") da el fijo que la tiene; "claro que
  // sí" no nombra nada.
  const porEmpresa = fijo.marca ? fijos.filter(x => x.marca === fijo.marca) : [];
  const fraseNombres = fijo.marca === 'claro' ? frase : frase.replace(/\bclaro\b/g, ' ');
  const porNombre = porEmpresa.length === 1 ? porEmpresa[0].id : _unico(dichosPorSuNombre(fraseNombres, fijos));
  // "Internet con Tigo" no es el pago del internet de Claro.
  const otraEmpresa = fijo.marca && fijos.find(x => x.id === porNombre)?.marca && fijos.find(x => x.id === porNombre).marca !== fijo.marca;
  const fijoId = otraEmpresa ? null : porNombre;
  // Lo que se pagó "con la Nubank" es una compra con ella, no un pago suyo.
  const deLaDeuda = _ABONA.test(frase) || /\b(?:(?:la|mi) cuota|prestamo|deuda|(?:el|del|al|mi) credito)\b/.test(frase);
  const pagaTarjeta = interp?.pagaTarjeta && !frecuencia && (interp.pagaTarjeta.conVerbo || !contexto) ? interp.pagaTarjeta : null;
  const suTarjeta = pagaTarjeta ? _tarjetaQuePaga(frase, pagaTarjeta, deudas) : null;
  const buscar = interp?.pagaTarjeta ? f => nombradosEnLaFrase(_sinDecirTarjeta(f), deudas) : f => (deLaDeuda ? nombradosEnLaFrase : dichosPorSuNombre)(f, deudas);
  const deudaId = suTarjeta ? suTarjeta.id
    : _unico(buscar(sinConQue(fraseNombres))) ?? (deLaDeuda ? _unico(buscar(fraseNombres)) : null);
  const resultado = (apartado) => ({ apartado, fijoId, deudaId, fijo, deuda, ingresoFijo });

  // 1. Dinero que entra.
  const entraSiempre = _ENTRA_SIEMPRE.test(frase) && !/\b(?:gaste|pague|compre)\b/.test(frase);
  if (entraSiempre || interp?.sentido === 'entra' || (contexto === 'ingreso' && !sale && !_DEBE.test(frase))) {
    const repite = entraSiempre || Boolean(frecuencia) || (contexto === 'ingreso' && !_ENTRA.test(frase));
    return resultado(repite ? 'ingreso-fijo' : 'ingreso');
  }
  // 2. Una deuda que nace. Lo comprado con tarjeta es un gasto que va con
  // la tarjeta (ADR 051 D2, ADR 244); a cuotas sin decir con qué, también,
  // si hay tarjeta y no se nombró un crédito de almacén.
  // Lo que se le debe a alguien es de esa persona, y sin ninguna tarjeta en
  // Finko lo que se debe es una deuda, no un gasto de una cuenta (BUG-054).
  const loDebe = /\bdebo\b/.test(frase) && (!tarjetas || (!entidad && !otra && Boolean(_persona(texto))));
  const conTarjeta = (Boolean(interp?.conTarjeta) && !loDebe) || Boolean(suTarjeta)
    || (/\btarjeta\b/.test(frase) && /\b(?:compre|compramos|pague)\b/.test(frase))
    || (tarjetas > 0 && /\b(?:a|en) (?:\S+ )?cuotas\b/.test(frase) && /\b(?:compre|compramos|pague)\b/.test(frase)
      && !/\b(?:sistecredito|addi|almacen|fiado|me fiaron|me fio)\b/.test(frase));
  if ((suya || _DEBE.test(frase)) && !conTarjeta && !(deudaId && _ABONA.test(frase))) return resultado('nueva-deuda');
  // 3. Un abono a una deuda que existe. Pagar la tarjeta, también (BUG-042).
  if (suTarjeta) return resultado('abono');
  if (deudas.length && (_ABONA.test(frase) || (deudaId && /\b(?:cuota|pague|pagamos|consigne)\b/.test(frase)))) return resultado('abono');
  // 4. El pago de un fijo que existe.
  if (fijoId) return resultado('pago-fijo');
  // 5. Un gasto que se repite.
  const presente = /\b(?:pago|pagamos|me cobran|nos cobran|cuesta|vale)\b/.test(frase) && !sale;
  // ADR 245 D3, también en la voz: la factura de una empresa que se paga cada
  // mes (EPM, Claro) desde Gastos pone primero el gasto fijo, como el escáner.
  const facturaDeEmpresa = Boolean(queFijo?.marca) && /\b(?:factura|recibo)\b/.test(frase) && !contexto;
  if (frecuencia || /\b(?:suscripcion|me cobran cada)\b/.test(frase) || (queFijo && presente) || facturaDeEmpresa) return resultado('nuevo-fijo');
  // 6. La sección de donde se abrió.
  if (contexto === 'fijo' || contexto === 'porpagar') return resultado('nuevo-fijo');
  if (contexto === 'deuda') return resultado(deudaId ? 'abono' : 'nueva-deuda');
  return resultado('gasto');
}

/**
 * Los otros apartados que se ofrecen bajo la colilla, en orden. El pago de un
 * fijo y el abono, solo si hay a cuál.
 * @param {string} actual
 * @param {{ fijos?: number, deudas?: number }} cuantos
 * @returns {string[]}
 */
export function otrosApartados(actual, { fijos = 0, deudas = 0 } = {}) {
  return APARTADOS.filter(a => a !== actual
    && (a !== 'pago-fijo' || fijos > 0)
    && (a !== 'abono' || deudas > 0));
}

/**
 * "Crear un gasto fijo con esto" desde un recibo o una cuenta escaneada
 * (DIC.3, ADR 243 D4): el nombre de quien cobra, su categoría si se
 * reconoce, el valor y el día (el del vencimiento o, si no, el de la fecha).
 * @param {{ establecimiento?: { valor: string }|null, vencimiento?: { valor: string }|null, fecha?: { valor: string }|null }|null} interp
 * @param {{ monto: number }|null} propuesta
 * @param {string} [texto] El texto leído: la categoría también se busca ahí.
 * @returns {{ nombre: string, categoria: string|null, marca: string|null, monto: number, 'dia-pago': number|null }|null}
 */
export function fijoDelDocumento(interp, propuesta, texto = '') {
  if (!propuesta?.monto) return null;
  const nombre = String(interp?.establecimiento?.valor ?? '').trim();
  const que = fijoDicho(_normal(nombre), { documento: true }) ?? fijoDicho(_normal(String(texto).slice(0, 400)), { documento: true });
  const iso = interp?.vencimiento?.valor ?? interp?.fecha?.valor ?? '';
  const dia = /^\d{4}-\d{2}-(\d{2})$/.exec(iso)?.[1];
  return {
    // La empresa del catálogo da el nombre ("COMCEL S.A." es Claro).
    nombre: (que?.marca ? que.nombre : nombre) || que?.nombre || '',
    categoria: que?.categoria ?? null,
    marca: que?.marca ?? null,
    monto: propuesta.monto,
    'dia-pago': dia ? Number(dia) : null,
  };
}
