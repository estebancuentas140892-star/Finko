/**
 * constants.js - constantes legales y de catálogo para Colombia.
 *
 * ── Filosofía: Single Source of Truth ─────────────────────────────
 *
 * Los valores legales anuales (SMMLV, UVT, auxilio de transporte) se
 * almacenan en una tabla histórica indexada por año:
 *   - `LEGAL_POR_ANIO[anio]` → valores anuales (smmlv, uvt, auxilio).
 *
 * El resto del proyecto importa los exports estables (`SMMLV`, `UVT`,
 * `AUXILIO_TRANSPORTE`, `VIGENCIA`, `ANIO_VIGENTE`), que apuntan
 * automáticamente al año vigente según la fecha actual.
 *
 * Nota: la tasa de usura no vive aquí. Llega sola de la fuente oficial por
 * `infra/indicadores.js` y, sin ella, no se muestra (ADR 225, supera el 004).
 *
 * ── Cómo actualizar valores legales ──────────────────────────────
 *
 * Año nuevo (cada diciembre/enero):
 *   1. Agregar UNA entrada en `LEGAL_POR_ANIO` con los valores oficiales:
 *      2028: { smmlv: ..., auxilioTransporte: ..., uvt: ...,
 *               vigenciaDesde: '2028-01-01', fuentes: { ... } }
 *   2. Listo. Toda la app (UI, cálculos, tests) usa los valores nuevos
 *      automáticamente cuando la fecha del sistema entra en 2028.
 *
 * Reglas:
 *   - Toda constante se exporta con nombre. Sin window.X.
 *   - Las constantes con vencimiento se manejan en este archivo.
 */

// ── TABLA HISTÓRICA: VALORES ANUALES ─────────────────────────────
//
// Cada entrada anual contiene los valores oficiales publicados por el
// Ministerio de Trabajo (SMMLV, auxilio) y la DIAN (UVT).

/** @typedef {{
 *    smmlv: number,
 *    auxilioTransporte: number,
 *    uvt: number,
 *    vigenciaDesde: string,
 *    fuentes: { smmlv: string, auxilio: string, uvt: string }
 *  }} ValoresLegalesAnio */

/** @type {Record<number, ValoresLegalesAnio | null>} */
const LEGAL_POR_ANIO = {
  2025: {
    smmlv:             1_300_000, // Decreto 2292/2024 - incluido para histórico/migraciones
    auxilioTransporte:   162_000,
    uvt:                  47_065,
    vigenciaDesde: '2025-01-01',
    fuentes: {
      smmlv:   'Decreto 2292/2024 (Mintrabajo)',
      auxilio: 'Decreto 2293/2024 (Mintrabajo)',
      uvt:     'Resolución DIAN 000193/2024',
    },
  },
  2026: {
    smmlv:             1_750_905,
    auxilioTransporte:   249_095,
    uvt:                  52_374,
    vigenciaDesde: '2026-01-01',
    fuentes: {
      smmlv:   'Decreto 1469 del 29-12-2025 (Mintrabajo), ratificado por Decreto 0159 del 19-02-2026',
      auxilio: 'Decreto 1470 del 29-12-2025 (Mintrabajo)',
      uvt:     'Resolución DIAN 000238 del 15-12-2025',
    },
  },
  2027: {
    smmlv:             1_927_746, // +10,10 %
    auxilioTransporte:   294_254, // +18,13 %
    uvt:                  55_673,
    vigenciaDesde: '2027-01-01',
    // Revisado 2026-12-21. El salario y el auxilio salieron del acuerdo de la
    // Comisión de Concertación del 15-12-2026; la UVT, del proyecto de
    // resolución DIAN del 25-11-2026. Confirmar contra el decreto y la
    // resolución definitivos cuando se publiquen y poner aquí su número.
    fuentes: {
      smmlv:   'Acuerdo de la Comisión de Concertación del 15-12-2026 (decreto por publicar)',
      auxilio: 'Acuerdo de la Comisión de Concertación del 15-12-2026 (decreto por publicar)',
      uvt:     'Proyecto de resolución DIAN del 25-11-2026 (resolución final por publicar)',
    },
  },
  // 2028: agregar aquí cuando se publiquen los decretos/resoluciones.
  2028: null,
};

// ── SELECTORES (vigencia dinámica por fecha) ─────────────────────

/**
 * Devuelve los valores legales vigentes en una fecha dada.
 * Si la fecha cae en un año sin entrada (ej. enero 2028 antes de que se
 * publiquen los valores), retorna el último año publicado disponible.
 *
 * @param {Date} [fecha] - Por defecto: ahora.
 * @returns {ValoresLegalesAnio & { anio: number }}
 */
export function legalVigente(fecha = new Date()) {
  const anioActual = fecha.getFullYear();

  // 1) Si hay entrada para el año actual, usarla.
  if (LEGAL_POR_ANIO[anioActual]) {
    return { anio: anioActual, ...LEGAL_POR_ANIO[anioActual] };
  }

  // 2) Fallback: último año publicado anterior o igual al actual.
  const publicados = Object.keys(LEGAL_POR_ANIO)
    .map(Number)
    .filter(a => LEGAL_POR_ANIO[a] != null && a <= anioActual)
    .sort((a, b) => b - a);

  if (publicados.length > 0) {
    const anio = publicados[0];
    return { anio, ...LEGAL_POR_ANIO[anio] };
  }

  // 3) Caso extremo: ningún año publicado ≤ actual (no debería pasar).
  //    Devolver el primer año disponible para no romper la app.
  const anyAnio = Object.keys(LEGAL_POR_ANIO)
    .map(Number)
    .filter(a => LEGAL_POR_ANIO[a] != null)
    .sort()[0];
  return { anio: anyAnio, ...LEGAL_POR_ANIO[anyAnio] };
}

/**
 * Devuelve los valores legales de un año específico (lectura histórica).
 * Útil para reportes o análisis sobre datos antiguos.
 *
 * @param {number} anio
 * @returns {ValoresLegalesAnio | null}
 */
export function legalDelAnio(anio) {
  return LEGAL_POR_ANIO[anio] ?? null;
}

/**
 * Devuelve la lista de años con valores legales publicados.
 * @returns {number[]}
 */
export function aniosPublicados() {
  return Object.keys(LEGAL_POR_ANIO)
    .map(Number)
    .filter(a => LEGAL_POR_ANIO[a] != null)
    .sort((a, b) => a - b);
}

/**
 * Indica si los valores legales que está usando la app corresponden a un año
 * anterior al actual. Ocurre cuando empieza un año nuevo pero todavía no se
 * cargaron en `LEGAL_POR_ANIO` los valores oficiales de ese año: la app cae al
 * último año publicado como referencia provisional (ver `legalVigente`).
 *
 * Las vistas usan este estado para avisar al usuario que las cifras (SMMLV,
 * UVT, topes de renta) pueden estar desactualizadas, en vez de mostrarlas como
 * si fueran del año en curso sin más.
 *
 * @param {Date} [fecha] - Por defecto: ahora.
 * @returns {{ desactualizado: boolean, anioActual: number, anioVigente: number }}
 */
export function estadoVigenciaLegal(fecha = new Date()) {
  const anioActual  = fecha.getFullYear();
  const anioVigente = legalVigente(fecha).anio;
  return {
    desactualizado: anioVigente < anioActual,
    anioActual,
    anioVigente,
  };
}

// ── EXPORTS ESTABLES (los que importa el resto del proyecto) ─────
//
// Estos valores se resuelven una vez al cargar el módulo. Para la mayoría
// de cálculos eso es suficiente (la app se recarga al menos una vez al
// día). Si necesitas el valor para una fecha específica, llama a
// `legalVigente(fecha)` directamente.

const _vigente = legalVigente();

/** Salario Mínimo Mensual Legal Vigente (COP). */
export const SMMLV = _vigente.smmlv;

/** Auxilio de transporte mensual (COP). */
export const AUXILIO_TRANSPORTE = _vigente.auxilioTransporte;

/** Unidad de Valor Tributario (COP). */
export const UVT = _vigente.uvt;

/** Fecha ISO desde la cual rigen los valores vigentes. */
export const VIGENCIA = _vigente.vigenciaDesde;

/** Año al que corresponden los valores vigentes. */
export const ANIO_VIGENTE = _vigente.anio;

// ── OTRAS CONSTANTES NORMATIVAS (sin vencimiento o estables) ─────

/** Gravamen a los Movimientos Financieros (4×1000).
 *  Fuente: Ley 1111/2006. Estable. */
export const GMF = 0.004;
/** GMF.1 (ADR 165): lo que no paga al mes la cuenta marcada (ET art. 879 num. 1). */
export const GMF_EXENTO_UVT = 350;
/** Lo que no paga al mes un depósito de bajo monto, aparte (ET art. 879 num. 25). */
export const GMF_BAJO_MONTO_UVT = 65;
/** Billeteras de BANCOS_CO que son depósitos de bajo monto. */
export const BANCOS_BAJO_MONTO = Object.freeze(['Nequi', 'Daviplata']);
/** Las de BANCOS_CO que no son una cuenta de ahorros ni corriente en Colombia: lo que sale de ahí no paga 4x1000 (ET art. 871). */
export const BANCOS_SIN_GMF = Object.freeze(['PayPal']);

/** Topes de obligación de declarar renta para personas naturales, expresados
 *  en múltiplos de UVT. Los valores en pesos se derivan en vivo de `UVT`
 *  para que actualizar el UVT del año recalcule todos los topes solos.
 *
 *  Fuente: Estatuto Tributario art. 594-3 y Decreto reglamentario anual.
 *  Estable en el número de UVT desde hace varios años; lo que cambia es la UVT.
 *
 *  Sin tope superado: no obliga declarar por ese criterio (basta con uno
 *  para quedar obligado). El umbral de alerta preventiva es del 80 %. */
export const TOPES_RENTA_UVT = {
  ingresosBrutos:   1400,
  patrimonioBruto:  4500,
  consumosTotales:  1400,
  consumosTC:       1400,
  consignaciones:   1400,
};

/** Porcentaje del tope sobre el cual Finko emite alerta preventiva
 *  ("estás cerca del límite"). Antes era 80; subir es menos sensible. */
export const UMBRAL_ALERTA_RENTA = 0.80;

// ── EL IPC DEL AÑO, PARA EL ARRIENDO (ADR 297) ───────────────────

/** Lo que más puede subir un arriendo de vivienda al cumplir el año: la
 *  variación del IPC del año calendario anterior, de diciembre a diciembre,
 *  como decimal (0.051 = 5,1 %). Ley 820 de 2003, art. 20.
 *
 *  Es una cifra al año que fija la ley, como el salario mínimo: va a mano
 *  (regla 12). No es la inflación mensual de Inversiones, que sigue sin
 *  mostrarse hasta tener una fuente que responda (ADR 225).
 *
 *  Fuente: DANE, boletín técnico del IPC de diciembre (sale cerca del 8 de
 *  enero). Revisar: cada enero, al salir el boletín. Sin la cifra del año,
 *  Finko dice que la espera y no calcula nada.
 *
 *  Revisado: 2026-12-24.
 *  @type {Record<number, number>} */
export const IPC_ARRIENDO_POR_ANIO = {
  2025: 0.0510, // DANE, IPC de diciembre de 2025: 5,10 % (boletín del 2026-01-08)
  // 2026: agregar cuando el DANE publique el boletín de diciembre (enero de 2027).
};

/** Cerca de este día de enero publica el DANE el IPC del año que terminó. */
export const DIA_DEL_IPC = 8;

// ── METADATOS DE LA APP ──────────────────────────────────────────

/** Nombre comercial. Usado en títulos, headers, "Acerca de". */
export const APP_NAME = 'Finko';

/** Versión semántica. Debe mantenerse en sync con `package.json`. */
export const APP_VERSION = '1.0.0';

// ── ALIASES DE COMPATIBILIDAD (DEPRECATED) ───────────────────────
//
// Estos exports mantienen el código viejo funcional mientras se migra.
// Nuevos usos: importar `SMMLV`, `UVT`, etc. sin sufijo de año.
// TODO: eliminar en una próxima fase cuando no queden consumidores.

/** @deprecated Usar `SMMLV` (sin sufijo). */
export const SMMLV_2026 = SMMLV;
/** @deprecated Usar `AUXILIO_TRANSPORTE` (sin sufijo). */
export const AUXILIO_TRANSPORTE_2026 = AUXILIO_TRANSPORTE;
/** @deprecated Usar `UVT` (sin sufijo). */
export const UVT_2026 = UVT;
/** @deprecated Usar `VIGENCIA` (sin sufijo). */
export const VIGENCIA_2026 = VIGENCIA;

// ── CATÁLOGOS PARA SELECTS ──────────────────────────────────────

/**
 * Bancos y billeteras digitales principales en Colombia.
 *
 * Cada entrada tiene:
 *   id        - string que se guarda en localStorage (compatible con datos previos).
 *   iniciales - letras para la teja visual (max 2 chars); fallback cuando no hay glifo.
 *   color     - fondo de la teja (color corporativo).
 *   texto     - color del glifo o las iniciales encima (#ffffff o #1a1a1a según contraste).
 *   fondo     - opcional (ADR 301 D2): el color en degradado, tal como va dentro de
 *               `linear-gradient(…)`. Los logos de los bancos no traen fondo propio.
 *   clase     - familia de la entidad: 'efectivo' | 'banco' | 'billetera' | 'otro'.
 *               Maneja qué campos muestra el formulario de cuenta (tipos de
 *               cuenta compatibles, 4x1000, cuota de manejo). Ver TIPOS_POR_CLASE.
 *   simbolo   - opcional (ADR 025): id de un <symbol> del sprite de index.html con el
 *               glifo de la marca (prefijo b-*) o un icono estructural (i-*). Sin este
 *               campo, la teja muestra las iniciales. Regla de fidelidad (ADR 025 D5):
 *               solo se agrega un glifo verificado contra el isotipo oficial; nunca se
 *               inventa un logo de memoria.
 *   aliases   - opcional (MK.2, ADR 025 D4): formas cortas con que el usuario nombra
 *               la entidad en un texto libre ("bbva", "colpatria"), ya normalizadas
 *               (minúsculas, sin tildes). El id completo normalizado siempre cuenta
 *               como alias implícito; ver resolverMarca() en infra/marcas.js.
 *   corto     - opcional: cómo se lee bajo su logo, donde no cabe el nombre entero.
 *   tambienCobra - opcional: su nombre sale en las compras que se hacen con ella
 *               ("MERCADOPAGO*TIENDA"). En un extracto no dice de qué banco es, y en
 *               una frase es una cuenta solo con "con", "en" o "desde".
 *   noPresta  - opcional: no da créditos en Colombia. No sube en la lista de una deuda.
 *   retirado  - opcional: ya no atiende en Colombia. Se lee en lo guardado, y no
 *               se ofrece al escoger (`bancosParaEscoger()`, infra/bancos.js).
 *
 * El orden es el de las listas: los más usados primero, por número de clientes
 * (docs/relevo/estilo/README.md dice de dónde salió). Agregar un banco nuevo no
 * rompe datos existentes: el id es el valor guardado.
 * Nequi entró a color en BR.3 (excepción de logo a color, ver README de
 * assets/svg sección 6): la teja se pinta del fondo blanco propio del glifo,
 * no del berenjena/magenta corporativo anterior (`texto` queda sin efecto en
 * un logo a color, el archivo trae sus propios fill).
 */
export const BANCOS_CO = [
  { id: 'Efectivo',             iniciales: '💵', color: '#159447', texto: '#ffffff', fondo: '150deg, #1ba852, #159447', clase: 'efectivo', simbolo: 'i-saldo'  },
  { id: 'Nequi',                iniciales: 'Nq', color: '#1f0020', texto: '#ffffff', fondo: '150deg, #3a1040, #1f0020', clase: 'billetera', simbolo: 'b-nequi'  },
  { id: 'Daviplata',            iniciales: 'Dp', color: '#f5001a', texto: '#ffffff', fondo: '45deg, #fe5291, #f5001a 16%, #f5001a 68%, #fe599d', clase: 'billetera', simbolo: 'b-daviplata' },
  { id: 'Bancolombia',          iniciales: 'BC', color: '#ffd400', texto: '#1d1a14', fondo: '150deg, #ffe23d, #ffd400', clase: 'banco',     simbolo: 'b-bancolombia' },
  { id: 'Davivienda',           iniciales: 'DV', color: '#d30f1a', texto: '#ffffff', fondo: '150deg, #d8101b, #d30f1a 41%, #880412', clase: 'banco',     simbolo: 'b-davivienda' },
  { id: 'Nubank',               iniciales: 'Nu', color: '#6c05b0', texto: '#ffffff', fondo: '150deg, #8f1bde, #6c05b0', clase: 'billetera', simbolo: 'b-nubank', corto: 'Nu', aliases: ['nu', 'nu bank'] },
  { id: 'BBVA Colombia',        iniciales: 'BV', color: '#001491', texto: '#ffffff', fondo: '150deg, #0a20ae, #000f73', clase: 'banco',     simbolo: 'b-bbva', corto: 'BBVA', aliases: ['bbva'] },
  { id: 'Banco de Bogotá',      iniciales: 'BB', color: '#003576', texto: '#ffffff', fondo: '150deg, #0a458f, #00295c', clase: 'banco',     simbolo: 'b-banco-bogota', corto: 'Bogotá' },
  { id: 'Banco Popular',        iniciales: 'BP', color: '#105163', texto: '#ffffff', fondo: '150deg, #176579, #0b3f4d', clase: 'banco',     simbolo: 'b-banco-popular', corto: 'Popular' },
  { id: 'Banco AV Villas',      iniciales: 'AV', color: '#ec1b30', texto: '#ffffff', fondo: '150deg, #ec1b30, #d51226', clase: 'banco',     simbolo: 'b-av-villas', corto: 'AV Villas', aliases: ['av villas'] },
  { id: 'Banco de Occidente',   iniciales: 'BO', color: '#002d70', texto: '#ffffff', fondo: '150deg, #002d70, #003e9b 60%, #0654ca', clase: 'banco',     simbolo: 'b-banco-occidente', corto: 'Occidente' },
  { id: 'Lulo Bank',            iniciales: 'LB', color: '#1f2639', texto: '#ffffff', fondo: '150deg, #2b3450, #1a2032', clase: 'billetera', simbolo: 'b-lulo-bank', aliases: ['lulo'] },
  { id: 'PayPal',               iniciales: 'PP', color: '#002991', texto: '#ffffff', fondo: '150deg, #0a3fb0, #002991', clase: 'billetera', simbolo: 'b-paypal', aliases: ['pay pal', 'paipal'], tambienCobra: true, noPresta: true },
  { id: 'Mercado Pago',         iniciales: 'MP', color: '#00b1ea', texto: '#ffffff', fondo: '150deg, #007aa5, #005b7d', clase: 'billetera', simbolo: 'b-mercadopago', aliases: ['mercadopago'], tambienCobra: true },
  { id: 'Scotiabank Colpatria', iniciales: 'SC', color: '#ed111b', texto: '#ffffff', fondo: '150deg, #ed111b, #d60b15', clase: 'banco',     simbolo: 'b-scotiabank-colpatria', corto: 'Colpatria', aliases: ['scotiabank', 'colpatria'], retirado: true },
  { id: 'Otro',                 iniciales: '?',  color: '#6B7280', texto: '#ffffff', clase: 'otro'      },
];

/**
 * GUA.1 (ADR 217 D3): los espacios que cada entidad ofrece para separar
 * ahorro, con su nombre oficial. Llave: el id de `BANCOS_CO`. Solo entra lo
 * verificado en la fuente oficial (el 6 de diciembre de 2026); una entidad
 * sin entrada no tiene catálogo confirmado y su espacio se escribe a mano
 * (Davivienda, Banco de Bogotá, Occidente, Lulo Bank, BBVA y Otro). Efectivo
 * no tiene saldo ni espacios. Sumar una entidad es una entrada: el
 * formulario lee la lista de la cuenta elegida.
 *
 *   id     - estable: es lo que se guarda en `guardadoEn.espacio`.
 *   nombre - el nombre oficial, como lo ve la persona en su app.
 *   art    - el artículo ("un Bolsillo", "una Cajita").
 *   icono  - el dibujo de su fila (`infra/guardado-en.js`).
 *   chip   - opcional: lo que lo distingue ("A plazo").
 *   desc   - qué hace, en simple. Sin tasas: cambian seguido.
 */
export const ESPACIOS_AHORRO = {
  'Nequi': [
    { id: 'nequi-bolsillo',    nombre: 'Bolsillo',             art: 'un',  icono: 'bolsillo',    desc: 'Para separar y organizar tu plata.' },
    { id: 'nequi-interesante', nombre: 'Bolsillo Interesante', art: 'un',  icono: 'interesante', desc: 'Un monto a plazo fijo que rinde.', chip: 'A plazo' },
    { id: 'nequi-meta',        nombre: 'Meta',                 art: 'una', icono: 'meta',        desc: 'Ahorras para algo, con fecha.' },
    { id: 'nequi-colchon',     nombre: 'Colchón',              art: 'un',  icono: 'colchon',     desc: 'Con candado, para no gastarlo.' },
  ],
  'Bancolombia': [
    { id: 'bancolombia-bolsillo', nombre: 'Bolsillo', art: 'un', icono: 'bolsillo', desc: 'Separas plata dentro de tu cuenta de ahorros.' },
  ],
  'Nubank': [
    { id: 'nu-cajita', nombre: 'Cajita', art: 'una', icono: 'cajita', desc: 'Separas plata de tu saldo y genera rendimiento.' },
  ],
  'Daviplata': [
    { id: 'daviplata-bolsillo', nombre: 'Bolsillo', art: 'un', icono: 'bolsillo', desc: 'Separas plata para una meta, dentro de Daviplata.' },
  ],
  'Banco Popular': [
    { id: 'popular-bolsillo', nombre: 'Bolsillo de Ahorro', art: 'un', icono: 'bolsillo', desc: 'Separas plata dentro de tu cuenta de ahorros.' },
  ],
  'Banco AV Villas': [
    { id: 'avvillas-bolsillo', nombre: 'Bolsillo de Ahorro', art: 'un', icono: 'bolsillo', desc: 'Una alcancía virtual dentro de tu cuenta.' },
  ],
  'Scotiabank Colpatria': [
    { id: 'colpatria-bolsillo', nombre: 'Bolsillo', art: 'un', icono: 'bolsillo', desc: 'Separas plata dentro de tu cuenta principal.' },
  ],
};

/**
 * Marcas globales de suscripciones y servicios (MK.2, ADR 025 D2/D4).
 *
 * Cada entrada tiene:
 *   id        - slug estable de la marca. Desde SUS.1a (ADR 146 D4, schema
 *               v51) un gasto fijo lo guarda como `marcaId`: no se renombra
 *               nunca. Retirar una fila deja ese `marcaId` sin marca y la teja
 *               cae a la resolución por texto.
 *   nombre    - nombre comercial para mostrar. Invariante (ADR 146 D4): el
 *               nombre resuelve a su propia marca con `resolverMarca`, porque
 *               el fijo con plataforma se llama así y las superficies pintan
 *               la teja por texto. `tests/unit/marcas.test.js` lo recorre.
 *   categorias - tags del ADR 029 D3 a los que pertenece (`streaming`,
 *               `musica`, `ia`, `nube`...). Se leen por categoría de gasto
 *               fijo con `TAGS_CATEGORIA_AGENDA` y `marcasDeCategoriaAgenda`
 *               (infra/marcas.js). Una marca sin tags solo resuelve por texto.
 *   aliases   - palabras o frases normalizadas (minúsculas, sin tildes, sin
 *               signos) con que el usuario suele escribir la marca. El match
 *               es por palabra o frase completa, nunca substring: "clarooscuro"
 *               NO resuelve a Claro. El orden del catálogo importa: gana la
 *               primera entrada cuyo alias aparezca ("Google Gemini" resuelve
 *               a Gemini porque Gemini está antes que Google). Incluye los
 *               nombres cortos y los errores comunes al escribirla ("Win",
 *               "netflis"), nunca una palabra que signifique otra cosa.
 *   aSolas    - opcional (ADR 291): nombres cortos que también son otra cosa
 *               ("max", "amazon"). Solo cuentan si son el nombre completo de
 *               un gasto fijo: `servicioPorNombre(nombre, { fijo: true })`.
 *   servicios - opcional (ADR 312): cuáles cobra una empresa de servicios
 *               públicos (`clave` de infra/servicios-publicos.js). Al crear
 *               "Agua" solo salen las que cobran el agua.
 *   color     - fondo de la teja (color oficial de la marca).
 *   texto     - color del glifo o las iniciales encima.
 *   iniciales - fallback visual cuando no hay glifo (ADR 025 D2).
 *   simbolo   - opcional: id del <symbol> b-* del sprite de index.html.
 *
 * Regla de fidelidad (D5): los glifos provienen de Simple Icons 16.25.0 (CC0),
 * verificados uno a uno el 2026-07-05. Disney+, Claro, Tigo, Rappi, ChatGPT,
 * Prime Video y Xbox no están en Simple Icons (o fueron retirados): entraron
 * el 2026-11-15 con el vector de Esteban, a color y con fondo propio
 * (`data-fullcolor`, README de assets/svg sección 6b). Su `color` es el fondo
 * del propio archivo, para que la teja y el glifo se vean continuos. Desde
 * BR.7 todo logo llena su teja: el fondo va de borde a borde en el archivo y
 * el logo pesa lo mismo en todas (README de assets/svg, sección 6). ChatGPT y
 * Apple TV+ pasan a fondo negro con el
 * logo en blanco (antes eran un cuadrado negro sobre teja blanca) y Disney+
 * lleva su degradado de borde a borde (su `color` es el tono medio).
 * Colores: los de
 * Simple Icons son oficiales; el fondo de Platzi es una aproximación
 * documentada (mismo tratamiento que tuvo Nequi antes de MK.1).
 * Retirar una marca = borrar su fila: el consumidor cae al ícono de categoría.
 *
 * SUS.1a (ADR 146 D3): seis plataformas entraron con iniciales hasta tener el
 * vector de Esteban (Paramount+, Apple TV+, Apple Music, YouTube Music,
 * Amazon Music, Deezer). BR.6b (2026-11-15) trajo cuatro: Apple Music es
 * silueta monocroma sobre su rojo; Apple TV+ (fondo negro, desde BR.7) y
 * Deezer (onda morada sobre teja blanca) van a color; Paramount+
 * trae su fondo azul. Spotify cambió su silueta de Simple Icons por el
 * círculo verde de Esteban. MK.6 (2026-12-22) trajo YouTube Music, Amazon
 * Music y once más. Las de nombre compuesto van ANTES de la
 * genérica que contiene su primera palabra ("YouTube Music" antes que
 * YouTube, "Apple TV+" antes que Apple): gana la primera que coincide. El orden
 * dentro de un tag es también el orden del selector de plataforma.
 */
export const MARCAS = [
  // Música: los nombres largos van al final, en el mismo renglón de la cuadrícula (ADR 312)
  { id: 'spotify',      nombre: 'Spotify',       aliases: ['spotify', 'spotifi', 'espotify', 'espotifi', 'espotifai', 'spotifay', 'spoti'],                               categorias: ['musica'],    color: '#1ed760', texto: '#121212', iniciales: 'S',  simbolo: 'b-spotify' },
  { id: 'applemusic',   nombre: 'Apple Music',   aliases: ['apple music', 'aple music'],                           categorias: ['musica'],    color: '#FA243C', texto: '#ffffff', iniciales: 'AM', simbolo: 'b-applemusic' },
  { id: 'deezer',       nombre: 'Deezer',        aliases: ['deezer', 'dezer'],                                categorias: ['musica'],    color: '#ffffff', texto: '#000000', iniciales: 'DZ', simbolo: 'b-deezer' },
  { id: 'youtubemusic', nombre: 'YouTube Music', aliases: ['youtube music', 'yt music', 'youtube musica', 'yutub music'],             categorias: ['musica'],    color: '#ff0000', texto: '#ffffff', iniciales: 'YM', simbolo: 'b-youtubemusic' },
  { id: 'amazonmusic',  nombre: 'Amazon Music',  aliases: ['amazon music'],                          categorias: ['musica'],    color: '#ffffff', texto: '#1a1a1a', iniciales: 'AZ', simbolo: 'b-amazonmusic' },
  // Streaming de video
  { id: 'netflix',      nombre: 'Netflix',       aliases: ['netflix', 'netflis', 'netflics', 'neflix', 'neflis', 'nesflix'],                               categorias: ['streaming'], color: '#E50914', texto: '#ffffff', iniciales: 'N',  simbolo: 'b-netflix' },
  { id: 'primevideo',   nombre: 'Prime Video',   aliases: ['prime video', 'amazon prime', 'prime', 'primevideo', 'prime de amazon', 'amazon video', 'praim'], aSolas: ['amazon'], categorias: ['streaming'], color: '#0c7aff', texto: '#ffffff', iniciales: 'PV', simbolo: 'b-primevideo' },
  { id: 'disneyplus',   nombre: 'Disney+',       aliases: ['disney', 'disnei', 'dysney', 'disni'],                                categorias: ['streaming'], color: '#0f5a69', texto: '#ffffff', iniciales: 'D+', simbolo: 'b-disneyplus' },
  { id: 'hbomax',       nombre: 'HBO Max',       aliases: ['hbo', 'hbomax'], aSolas: ['max'],                                   categorias: ['streaming'], color: '#000000', texto: '#ffffff', iniciales: 'HB', simbolo: 'b-hbomax' },
  { id: 'youtube',      nombre: 'YouTube',       aliases: ['youtube', 'you tube', 'youtub', 'yutube', 'yutub', 'yutu', 'yt'],                               categorias: ['streaming'], color: '#FF0000', texto: '#ffffff', iniciales: 'YT', simbolo: 'b-youtube' },
  { id: 'paramountplus', nombre: 'Paramount+',   aliases: ['paramount', 'paramont', 'paramaunt'],                             categorias: ['streaming'], color: '#0064ff', texto: '#ffffff', iniciales: 'P+', simbolo: 'b-paramountplus' },
  { id: 'appletv',      nombre: 'Apple TV+',     aliases: ['apple tv', 'appletv', 'aple tv'],                   categorias: ['streaming'], color: '#000000', texto: '#ffffff', iniciales: 'TV', simbolo: 'b-appletv' },
  { id: 'crunchyroll',  nombre: 'Crunchyroll',   aliases: ['crunchyroll', 'crunchy roll', 'crunchyrol', 'crunchiroll', 'crunchirol'],                           categorias: ['streaming'], color: '#FF5E00', texto: '#ffffff', iniciales: 'CR', simbolo: 'b-crunchyroll' },
  // MK.3a (ADR 172 D3): ViX, después de Crunchyroll.
  { id: 'vix',          nombre: 'ViX',           aliases: ['vix premium', 'vix'],                    categorias: ['streaming'], color: '#ffffff', texto: '#1a1a1a', iniciales: 'VX', simbolo: 'b-vix' },
  // Tecnología e IA
  { id: 'icloud',       nombre: 'iCloud',        aliases: ['icloud', 'i cloud'],                                categorias: ['nube'],      color: '#3693F3', texto: '#ffffff', iniciales: 'iC', simbolo: 'b-icloud' },
  { id: 'apple',        nombre: 'Apple',         aliases: ['apple'],                                 categorias: [],            color: '#000000', texto: '#ffffff', iniciales: 'A',  simbolo: 'b-apple' },
  { id: 'claude',       nombre: 'Claude',        aliases: ['claude', 'anthropic'],                   categorias: ['ia'],        color: '#D97757', texto: '#ffffff', iniciales: 'C',  simbolo: 'b-claude' },
  { id: 'chatgpt',      nombre: 'ChatGPT',       aliases: ['chatgpt', 'chat gpt', 'openai', 'chatgtp', 'chat gtp', 'gpt'],         categorias: ['ia'],        color: '#000000', texto: '#ffffff', iniciales: 'AI', simbolo: 'b-chatgpt' },
  { id: 'gemini',       nombre: 'Gemini',        aliases: ['gemini'],                                categorias: ['ia'],        color: '#8E75B2', texto: '#ffffff', iniciales: 'G',  simbolo: 'b-gemini' },
  { id: 'google',       nombre: 'Google',        aliases: ['google'],                                categorias: ['nube'],      color: '#4285F4', texto: '#ffffff', iniciales: 'G',  simbolo: 'b-google' },
  // Pagos
  { id: 'paypal',       nombre: 'PayPal',        aliases: ['paypal', 'pay pal', 'paipal'],                     categorias: ['pagos'],     color: '#002991', texto: '#ffffff', iniciales: 'PP', simbolo: 'b-paypal' },
  { id: 'mercadopago',  nombre: 'Mercado Pago',  aliases: ['mercado pago', 'mercadopago'],           categorias: ['pagos'],     color: '#00B1EA', texto: '#ffffff', iniciales: 'MP', simbolo: 'b-mercadopago' },
  // Telefonía e internet
  { id: 'claro',        nombre: 'Claro',         aliases: ['claro'],                                 categorias: ['telefonia'], color: '#cc2229', texto: '#ffffff', iniciales: 'CL', simbolo: 'b-claro' },
  { id: 'movistar',     nombre: 'Movistar',      aliases: ['movistar', 'mobistar', 'moviestar'],                              categorias: ['telefonia'], color: '#019DF4', texto: '#ffffff', iniciales: 'M',  simbolo: 'b-movistar' },
  { id: 'tigo',         nombre: 'Tigo',          aliases: ['tigo'],                                  categorias: ['telefonia'], color: '#27348b', texto: '#ffffff', iniciales: 'TG', simbolo: 'b-tigo' },
  // Transporte y domicilios
  { id: 'rappi',        nombre: 'Rappi',         aliases: ['rappi', 'rappipro', 'rappy'],                     categorias: ['domicilios'], color: '#f04e46', texto: '#ffffff', iniciales: 'R',  simbolo: 'b-rappi' },
  { id: 'uber',         nombre: 'Uber',          aliases: ['uber'],                                  categorias: ['transporte', 'domicilios'], color: '#000000', texto: '#ffffff', iniciales: 'U',  simbolo: 'b-uber' },
  // Gaming y educación
  { id: 'playstation',  nombre: 'PlayStation',   aliases: ['playstation', 'play station', 'ps plus', 'playstation plus', 'pleiestation', 'psn'], categorias: ['gaming'],   color: '#0070D1', texto: '#ffffff', iniciales: 'PS', simbolo: 'b-playstation' },
  { id: 'xbox',         nombre: 'Xbox',          aliases: ['xbox', 'game pass', 'gamepass', 'x box'],         categorias: ['gaming'],    color: '#0f7c10', texto: '#ffffff', iniciales: 'XB', simbolo: 'b-xbox' },
  // MK.3a (ADR 172 D2 y D4): Roblox Premium (sin "robux": son compras sueltas),
  // y el software que se renueva cada año (sin "microsoft": Xbox también lo es).
  { id: 'roblox',       nombre: 'Roblox',        aliases: ['roblox'],                                categorias: ['gaming'],    color: '#1B1B1B', texto: '#ffffff', iniciales: 'RB' },
  { id: 'microsoft365', nombre: 'Microsoft 365', aliases: ['microsoft 365', 'office 365', 'microsoft office'], aSolas: ['office'], categorias: ['software'], color: '#ffffff', texto: '#1a1a1a', iniciales: 'M3', simbolo: 'b-microsoft365' },
  { id: 'mcafee',       nombre: 'McAfee',        aliases: ['mcafee', 'macafee', 'mc afee'],                                categorias: ['software'],  color: '#d9140e', texto: '#ffffff', iniciales: 'MC', simbolo: 'b-mcafee' },
  { id: 'duolingo',     nombre: 'Duolingo',      aliases: ['duolingo', 'dualingo'],                              categorias: ['educacion'], color: '#50c800', texto: '#1a1a1a', iniciales: 'DU', simbolo: 'b-duolingo' },
  { id: 'platzi',       nombre: 'Platzi',        aliases: ['platzi'],                                categorias: ['educacion'], color: '#121F3D', texto: '#98CA3F', iniciales: 'PL', simbolo: 'b-platzi' },
  // GF.1 (ADR 167 D5): las empresas colombianas de los gastos fijos. Las que
  // no tienen `simbolo` van con iniciales hasta tener su archivo (regla de
  // fidelidad, D5 del ADR 025). Colores tomados de la web de cada empresa el 2026-11-18
  // (CSS, `theme-color` o el logo); Enel, Alcanos,
  // Allianz y AXA Colpatria son aproximación documentada en el ADR 167.
  // Aliases solo de frase propia: "bolivar", "estado" o "compensar" a secas
  // pintarían la teja en textos que no hablan de la empresa.
  // Servicios públicos, de más a menos usuarios
  { id: 'epm',          nombre: 'EPM',           aliases: ['epm', 'empresas publicas de medellin'],  categorias: ['servicios'], servicios: ['luz', 'agua', 'gas'], color: '#008237', texto: '#ffffff', iniciales: 'EP', simbolo: 'b-epm' },
  { id: 'enel',         nombre: 'Enel',          aliases: ['enel', 'codensa'],                       categorias: ['servicios'], servicios: ['luz'], color: '#E70066', texto: '#ffffff', iniciales: 'EN' },
  { id: 'vanti',        nombre: 'Vanti',         aliases: ['vanti'],                                 categorias: ['servicios'], servicios: ['gas'], color: '#00315C', texto: '#ffffff', iniciales: 'VA' },
  { id: 'eaab',         nombre: 'Acueducto de Bogotá', aliases: ['acueducto de bogota', 'eaab'],     categorias: ['servicios'], servicios: ['agua'], color: '#008AC8', texto: '#1a1a1a', iniciales: 'AB' },
  { id: 'emcali',       nombre: 'Emcali',        aliases: ['emcali'],                                categorias: ['servicios'], servicios: ['luz', 'agua'], color: '#D20A11', texto: '#ffffff', iniciales: 'EM' },
  { id: 'aire',         nombre: 'Air-e',         aliases: ['air e'],                                 categorias: ['servicios'], servicios: ['luz'], color: '#0056B4', texto: '#ffffff', iniciales: 'AE' },
  { id: 'afinia',       nombre: 'Afinia',        aliases: ['afinia'],                                categorias: ['servicios'], servicios: ['luz'], color: '#1275BB', texto: '#ffffff', iniciales: 'AF' },
  { id: 'celsia',       nombre: 'Celsia',        aliases: ['celsia'],                                categorias: ['servicios'], servicios: ['luz'], color: '#D8782C', texto: '#1a1a1a', iniciales: 'CE' },
  { id: 'triplea',      nombre: 'Triple A',      aliases: ['triple a'],                              categorias: ['servicios'], servicios: ['agua'], color: '#0B7BBA', texto: '#ffffff', iniciales: 'AA' },
  { id: 'gascaribe',    nombre: 'Gases del Caribe', aliases: ['gases del caribe', 'gascaribe'],      categorias: ['servicios'], servicios: ['gas'], color: '#244B95', texto: '#ffffff', iniciales: 'GC' },
  { id: 'gdo',          nombre: 'Gases de Occidente', aliases: ['gases de occidente', 'gdo'],        categorias: ['servicios'], servicios: ['gas'], color: '#1C7AB9', texto: '#ffffff', iniciales: 'GO' },
  { id: 'efigas',       nombre: 'Efigas',        aliases: ['efigas'],                                categorias: ['servicios'], servicios: ['gas'], color: '#0571CC', texto: '#ffffff', iniciales: 'EF' },
  { id: 'surtigas',     nombre: 'Surtigas',      aliases: ['surtigas'],                              categorias: ['servicios'], servicios: ['gas'], color: '#007ABC', texto: '#ffffff', iniciales: 'SG' },
  { id: 'alcanos',      nombre: 'Alcanos',       aliases: ['alcanos'],                               categorias: ['servicios'], servicios: ['gas'], color: '#003B71', texto: '#ffffff', iniciales: 'AL' },
  { id: 'essa',         nombre: 'ESSA',          aliases: ['essa'],                                  categorias: ['servicios'], servicios: ['luz'], color: '#1A97D4', texto: '#1a1a1a', iniciales: 'ES' },
  { id: 'chec',         nombre: 'CHEC',          aliases: ['chec'],                                  categorias: ['servicios'], servicios: ['luz'], color: '#007934', texto: '#ffffff', iniciales: 'CH' },
  // Internet y TV (Claro, Movistar y Tigo, arriba, venden los dos)
  { id: 'etb',          nombre: 'ETB',           aliases: ['etb'],                                   categorias: ['telefonia'], color: '#ffffff', texto: '#00537f', iniciales: 'ET', simbolo: 'b-etb' },
  // MK.3a (ADR 172 D1 y D4): operadores solo móviles, con tag propio para que
  // "Internet y TV" no los ofrezca. Sin "exito" ni "kalley" solos: son el
  // supermercado y los televisores.
  { id: 'movilexito',   nombre: 'Móvil Éxito',   aliases: ['movil exito'],                           categorias: ['movil'],     color: '#f7e036', texto: '#1a1a1a', iniciales: 'MÉ', simbolo: 'b-movilexito' },
  { id: 'virginmobile', nombre: 'Virgin Mobile', aliases: ['virgin mobile', 'virgin', 'virgin movil'],               categorias: ['movil'],     color: '#ffffff', texto: '#c0181f', iniciales: 'VM', simbolo: 'b-virginmobile' },
  { id: 'kalleymovil',  nombre: 'Kalley Móvil',  aliases: ['kalley movil'],                          categorias: ['movil'],     color: '#ffffff', texto: '#020e87', iniciales: 'KM', simbolo: 'b-kalleymovil' },
  // MK.3a (ADR 172 D5): plataformas de inversión, para "¿Dónde la tienes?" (MK.3b).
  { id: 'trii',         nombre: 'trii',          aliases: ['trii'],                                  categorias: ['inversion'], color: '#5B2DE1', texto: '#ffffff', iniciales: 'TR' },
  { id: 'wenia',        nombre: 'Wenia',         aliases: ['wenia'],                                 categorias: ['inversion'], color: '#000000', texto: '#FDDA24', iniciales: 'WE' },
  { id: 'directv',      nombre: 'DirecTV',       aliases: ['directv', 'direct tv', 'directv go', 'dgo'],                  categorias: ['tv'],        color: '#031742', texto: '#ffffff', iniciales: 'DT', simbolo: 'b-directv' },
  { id: 'starlink',     nombre: 'Starlink',      aliases: ['starlink', 'star link', 'estarlink'],                              categorias: ['internet'],  color: '#000000', texto: '#ffffff', iniciales: 'SL', simbolo: 'b-starlink' },
  // Streaming de fútbol colombiano
  { id: 'winfutbol',    nombre: 'Win+ Fútbol',   aliases: ['win futbol', 'win sports', 'winplay', 'win play', 'win', 'win mas', 'win plus', 'win mas futbol', 'win plus futbol', 'win sport', 'winsports', 'winmas'], categorias: ['streaming'], color: '#ffffff', texto: '#1a1a1a', iniciales: 'W+', simbolo: 'b-winfutbol' },
  // Medicina prepagada (Sura y Allianz también venden seguros)
  { id: 'colsanitas',   nombre: 'Colsanitas',    aliases: ['colsanitas'],                            categorias: ['salud'],     color: '#002E5B', texto: '#ffffff', iniciales: 'CS' },
  { id: 'colmedica',    nombre: 'Colmédica',     aliases: ['colmedica'],                             categorias: ['salud'],     color: '#005CAC', texto: '#ffffff', iniciales: 'CM' },
  { id: 'sura',         nombre: 'Sura',          aliases: ['sura'],                                  categorias: ['salud', 'seguros'], color: '#0033A0', texto: '#ffffff', iniciales: 'SU' },
  { id: 'coomeva',      nombre: 'Coomeva',       aliases: ['coomeva'],                               categorias: ['salud'],     color: '#1A975C', texto: '#1a1a1a', iniciales: 'CO' },
  { id: 'allianz',      nombre: 'Allianz',       aliases: ['allianz'],                               categorias: ['seguros', 'salud'], color: '#003781', texto: '#ffffff', iniciales: 'AZ' },
  // Seguros
  { id: 'segurosbolivar', nombre: 'Seguros Bolívar', aliases: ['seguros bolivar'],                   categorias: ['seguros'],   color: '#016D38', texto: '#ffffff', iniciales: 'SB' },
  { id: 'mapfre',       nombre: 'Mapfre',        aliases: ['mapfre'],                                categorias: ['seguros'],   color: '#DF0027', texto: '#ffffff', iniciales: 'MA' },
  { id: 'axacolpatria', nombre: 'AXA Colpatria', aliases: ['axa colpatria', 'axa'],                  categorias: ['seguros'],   color: '#00008F', texto: '#ffffff', iniciales: 'AX' },
  { id: 'hdi',          nombre: 'HDI Seguros',   aliases: ['hdi', 'liberty seguros'],                categorias: ['seguros'],   color: '#65A518', texto: '#1a1a1a', iniciales: 'HD' },
  { id: 'segurosdelestado', nombre: 'Seguros del Estado', aliases: ['seguros del estado'],           categorias: ['seguros'],   color: '#003287', texto: '#ffffff', iniciales: 'SE' },
  { id: 'previsora',    nombre: 'La Previsora',  aliases: ['previsora'],                             categorias: ['seguros'],   color: '#532963', texto: '#ffffff', iniciales: 'PR' },
  // Gimnasios
  { id: 'smartfit',     nombre: 'Smart Fit',     aliases: ['smart fit', 'smartfit', 'smarfit', 'smar fit', 'esmart fit'], aSolas: ['smart'],                 categorias: ['gimnasio'],  color: '#FDB924', texto: '#1a1a1a', iniciales: 'SF' },
  { id: 'bodytech',     nombre: 'Bodytech',      aliases: ['bodytech', 'body tech', 'bodytec', 'boditech'],                 categorias: ['gimnasio'],  color: '#EB6608', texto: '#1a1a1a', iniciales: 'BT' },
  { id: 'spinningcenter', nombre: 'Spinning Center', aliases: ['spinning center'],                   categorias: ['gimnasio'],  color: '#F8EA1C', texto: '#1a1a1a', iniciales: 'SC' },
];

/**
 * Con cuáles empieza cada grupo de marcas: las más usadas en Colombia (ADR 312).
 * Lo que no está acá sigue el orden de `MARCAS`. De dónde sale cada puesto:
 * docs/relevo/estilo/README.md, "Los más usados primero".
 */
export const MAS_USADOS = Object.freeze({
  streaming: ['netflix', 'disneyplus', 'primevideo', 'hbomax', 'appletv', 'paramountplus', 'crunchyroll', 'youtube', 'winfutbol', 'vix'],
  nube:      ['google', 'icloud'],
});

/**
 * Tipos de cuenta soportados en el módulo de tesorería.
 *
 * "Inversión" se eliminó en v11: las inversiones reales (CDT, fondos, acciones,
 * cripto) viven en el dominio Inversión (hub "Ahorros"), con monto, tasa y
 * plazo. Una cuenta de tesorería es un saldo disponible, no un instrumento de
 * inversión. Las cuentas viejas con tipo 'Inversión' se migran a 'Otro'.
 */
export const TIPOS_CUENTA = [
  'Corriente',
  'Ahorros',
  'Efectivo',
  'Otro',
];

/**
 * Tipos de cuenta válidos según la clase de entidad (BANCOS_CO[i].clase).
 * El formulario de cuenta filtra el selector "Tipo de cuenta" con esta tabla:
 *   - banco:     Corriente o Ahorros.
 *   - billetera: saldo único, no aplica tipo bancario (selector oculto).
 *   - efectivo:  no aplica (selector oculto; tipo se normaliza a 'Efectivo').
 *   - otro:      genérico (Ahorros u Otro).
 * Una lista vacía significa "no mostrar el selector de tipo".
 */
export const TIPOS_POR_CLASE = {
  banco:     ['Corriente', 'Ahorros'],
  billetera: [],
  efectivo:  [],
  otro:      ['Ahorros', 'Otro'],
};

/**
 * Tipos de llave de transferencia (MC.14), con los nombres de Bre-B desde
 * MC.19 ([ADR 170](../../docs/DECISIONS/170-tus-llaves-a-un-toque.md) D2): la
 * alfanumérica es la que empieza por @ (antes "Alfanumérico" y el campo
 * Alias); el código de comercio va en Otro, porque Finko es de personas.
 */
export const TIPOS_LLAVE = Object.freeze([
  'Celular',
  'Documento',
  'Correo',
  'Alfanumérica',
  'Otro',
]);

/** Cuántas llaves guarda una cuenta (ADR 170 D1: el tope de algunas entidades). */
export const MAX_LLAVES_CUENTA = 7;

/**
 * Todas las categorías de gasto reconocidas por el sistema, incluyendo las
 * internas ("Deudas", "Ahorro") que el código usa al crear gastos-abono o
 * al calcular distribución de ingresos. No se deben eliminar: romperían la
 * lógica de compromisos/index.js y tesorería/logic.js.
 */
export const CATEGORIAS_GASTO = [
  'Mercado',
  'Restaurantes',
  'Café',
  // SUS.2a (ADR 147 D2): toda clase de chucherías; carácter gusto. GAS.10b
  // (ADR 185 D3): antes "Mecato" (migración v58).
  'Antojos',
  // GAS.13a (ADR 188 D1): antes "Transporte" (migración v59); al lado de
  // Carro o moto la pregunta queda en "¿te llevaron o manejaste?".
  'Bus, taxi y apps',
  // GAS.10b (ADR 185 D3): gasolina, parqueadero y peajes salen de Transporte.
  'Carro o moto',
  'Vivienda',
  'Salud',
  'Educación',
  'Entretenimiento',
  'Ropa',
  'Servicios públicos',
  'Hogar',
  'Mascotas',
  'Cuidado personal',
  // APR.3e (ADR 093 D3): la mesada y el premio del niño se anotan aquí.
  'Familia',
  // CAT.5 (ADR 259 D1): recargas, accesorios y arreglos del celular o el
  // computador; antes caían en Otros.
  'Tecnología',
  'Gastos hormiga',
  'Deudas',
  'Ahorro',
  'Alimentación',
  'Otros',
];

/**
 * Categorías visibles en el formulario de gasto. Excluye las internas
 * ("Deudas" para abonos, "Ahorro" para aportes), la legacy ("Alimentación",
 * reemplazada por Mercado/Restaurantes en v15) y las que la taxonomía
 * CAT.1 (2026-07-13) reclasificó como exclusivas de Gastos fijos
 * ("Vivienda", "Servicios públicos": siempre recurrentes con fecha, viven
 * en Agenda). Se mantienen en `CATEGORIAS_GASTO` (no aquí) para que
 * `CATEGORIA_ICONO` y la validación de gastos/límites existentes sigan
 * resolviendo bien los registros ya guardados con esas categorías.
 *
 * SUS.1b ([ADR 146](../../docs/DECISIONS/146-finko-reconoce-el-tipo-de-gasto.md)
 * D5): "Gastos hormiga" tampoco se ofrece. Hormiga es lo que Finko reconoce
 * por monto (`infra/hormiga.js`), no algo que el usuario declara; un café de
 * $6.000 cuenta como hormiga en su propia categoría. Mismo tratamiento que
 * Vivienda: los gastos y topes ya guardados con ella se siguen leyendo.
 */
export const CATEGORIAS_GASTO_USUARIO = CATEGORIAS_GASTO.filter(
  c => c !== 'Deudas' && c !== 'Ahorro' && c !== 'Alimentación'
    && c !== 'Vivienda' && c !== 'Servicios públicos' && c !== 'Gastos hormiga',
);

/**
 * Ícono del sprite por categoría de gasto (ID.3, ADR 025 D3). El valor es el
 * id completo de un `<symbol>` de index.html (`c-*` de categoría, o un `i-*`
 * estructural cuando la metáfora ya existe). Usar solo en UI, dentro de la
 * teja de categoría (`tejaCategoria`); nunca en el valor almacenado.
 */
export const CATEGORIA_ICONO = {
  'Mercado':            'c-mercado',
  'Restaurantes':       'c-restaurantes',
  'Café':               'c-cafe',
  // GAS.10b (ADR 185 D3): la torta del tablero (SUS.2a usaba la hormiga).
  'Antojos':            'c-torta',
  'Bus, taxi y apps':   'c-bus',
  'Carro o moto':       'c-carro',
  'Vivienda':           'i-home',
  'Salud':              'c-salud',
  'Educación':          'c-libro',
  'Entretenimiento':    'c-boleta',
  'Ropa':               'c-ropa',
  'Servicios públicos': 'c-servicios',
  'Hogar':              'c-hogar',
  'Mascotas':           'c-mascotas',
  'Cuidado personal':   'c-cuidado',
  'Familia':            'c-familia',
  'Tecnología':         'c-telefono',
  'Gastos hormiga':     'c-hormiga',
  'Deudas':             'i-deudas',
  'Ahorro':             'i-ahorro',
  'Gastos fijos':       'i-recurring',
  'Alimentación':       'c-mercado',
  'Otros':              'c-otros',
};

/**
 * Ilustración del comprobante de gasto por categoría (GAS.C): id del
 * `<symbol>` cmp-* que dibuja assets/svg/comprobante/categorias/. Una
 * categoría sin entrada (Café, Mascotas, una propia...) lleva en el
 * comprobante su glifo de CATEGORIA_ICONO dentro de una teja.
 */
export const CATEGORIA_ILUSTRACION = Object.freeze({
  'Mercado':            'cmp-alimentacion',
  'Alimentación':       'cmp-alimentacion',
  'Transporte':         'cmp-transporte',
  'Bus, taxi y apps':   'cmp-transporte',
  'Vivienda':           'cmp-vivienda',
  'Hogar':              'cmp-vivienda',
  'Salud':              'cmp-salud',
  'Educación':          'cmp-educacion',
  'Entretenimiento':    'cmp-entretenimiento',
  'Ropa':               'cmp-compras',
  'Servicios públicos': 'cmp-servicios',
  'Deudas':             'cmp-deudas',
  'Ahorro':             'cmp-ahorro',
});

/**
 * Los tres caracteres de un gasto (SUS.2a, [ADR 147](../../docs/DECISIONS/147-gusto-o-necesidad-hormiga-sin-adivinar.md) D1):
 * una necesidad nunca es hormiga; un deseo pequeño lo es de inmediato; lo que
 * "depende" se decide al repetirse. Es lo que el usuario contesta en "¿Es un
 * gusto o una necesidad?" (solo los dos primeros: "depende" es la ausencia de
 * respuesta).
 */
export const CARACTERES_GASTO = Object.freeze(['necesidad', 'gusto', 'depende']);

/**
 * Carácter de cada categoría nativa de gasto (ADR 147 D3). Una subcategoría
 * puede decir otro (`SUBCATEGORIAS_GASTO[].caracter`). Deudas y Gastos fijos
 * no están: son pagos, y `gastosHormiga` los deja fuera por su naturaleza.
 */
export const CARACTER_CATEGORIA_GASTO = Object.freeze({
  'Antojos':          'gusto',
  // GAS.11b (ADR 186 D5): un tinto no es un deseo por ser café; se pregunta
  // dentro de la opción, como Taxi. Las bebidas frías siguen siendo deseo.
  'Café':             'depende',
  'Restaurantes':     'depende',
  'Mercado':          'necesidad',
  'Bus, taxi y apps': 'necesidad',
  'Carro o moto':     'necesidad',
  'Salud':            'necesidad',
  'Educación':        'necesidad',
  'Hogar':            'necesidad',
  'Mascotas':         'necesidad',
  'Cuidado personal': 'depende',
  'Ropa':             'depende',
  // GAS.10b (ADR 185 D3): deseo sin preguntar.
  'Entretenimiento':  'gusto',
  'Familia':          'necesidad',
  // CAT.5 (ADR 259 D1): la recarga es necesidad; el equipo nuevo, depende.
  'Tecnología':       'depende',
  'Otros':            'depende',
  // SUS.2b: las que ya no se ofrecen pero viven en gastos guardados. Quien
  // anotó algo en "Gastos hormiga" ya dijo que era un gusto (SUS.1b la
  // retiró del formulario, no de los datos).
  'Gastos hormiga':     'gusto',
  'Vivienda':           'necesidad',
  'Servicios públicos': 'necesidad',
  'Alimentación':       'necesidad',
  'Ahorro':             'necesidad',
});

/**
 * Subcategorías de gasto (SUS.2a, ADR 147 D3, validadas con Esteban el
 * 2026-11-15). Catálogo plano de dos niveles (ADR 064): cada hijo declara su
 * categoría y, solo si difiere de ella, su carácter. Se lee con
 * `hijosDeCategoria`/`hijoPorId` de `infra/taxonomia.js`.
 *
 * El `id` se guarda en el gasto (`subcategoriaId`, schema v52): no se
 * renombra nunca. El `nombre` es texto visible y sí puede cambiar. Otros no
 * tiene subcategorías: ahí se pregunta "¿Fue una necesidad o un deseo?".
 *
 * GAS.5c ([ADR 162](../../docs/DECISIONS/162-en-que-fue-y-necesidad-o-deseo-en-cada-gasto.md) D3):
 * Transporte separa Taxi y App de transporte (las dos "depende") y llama
 * "Transporte público" al bus y al Metro; Restaurantes dice "Almuerzo de
 * trabajo" y "Restaurante". Los ids no cambian.
 *
 * GAS.10b ([ADR 185](../../docs/DECISIONS/185-gastos-movil-cada-lugar-con-una-funcion.md) D3):
 * las categorías para Colombia del tablero. Mecato pasa a Antojos (los ids
 * `mecato-*` se quedan); Gasolina, Parqueadero y Peajes pasan a Carro o moto
 * con Lavado y Taller y repuestos; Arreglos se une a Ferretería y arreglos
 * (su id se va: la migración v58 pasa sus gastos a `hogar-herramientas`).
 */
export const SUBCATEGORIAS_GASTO = Object.freeze([
  { id: 'mecato-dulces',        nombre: 'Dulces y chocolates',        categorias: ['Antojos'] },
  { id: 'mecato-paquetes',      nombre: 'Paquetes y snacks',          categorias: ['Antojos'] },
  { id: 'mecato-helado',        nombre: 'Helado',                     categorias: ['Antojos'] },
  { id: 'mecato-bebidas',       nombre: 'Gaseosas y jugos',           categorias: ['Antojos'] },
  { id: 'mecato-panaderia',     nombre: 'Panadería y fritos',         categorias: ['Antojos'] },
  // CAT.5 (ADR 259 D2): el gasto hormiga más típico, con nombre propio.
  { id: 'mecato-cigarrillo',    nombre: 'Cigarrillo o vapeador',      categorias: ['Antojos'] },

  { id: 'cafe-tinto',           nombre: 'Tinto',                      categorias: ['Café'] },
  { id: 'cafe-cafeteria',       nombre: 'Café de cafetería',          categorias: ['Café'] },
  { id: 'cafe-frias',           nombre: 'Bebidas frías',              categorias: ['Café'], caracter: 'gusto' },

  { id: 'rest-almuerzo',        nombre: 'Almuerzo de trabajo',        categorias: ['Restaurantes'], caracter: 'necesidad' },
  { id: 'rest-rapida',          nombre: 'Comida rápida',              categorias: ['Restaurantes'], caracter: 'gusto' },
  { id: 'rest-salida',          nombre: 'Restaurante',                categorias: ['Restaurantes'] },
  { id: 'rest-domicilio',       nombre: 'Domicilio',                  categorias: ['Restaurantes'] },

  { id: 'mercado-super',        nombre: 'Supermercado',               categorias: ['Mercado'] },
  { id: 'mercado-tienda',       nombre: 'Tienda de barrio',           categorias: ['Mercado'] },
  { id: 'mercado-plaza',        nombre: 'Frutas y verduras',          categorias: ['Mercado'] },
  { id: 'mercado-carne',        nombre: 'Carne y pollo',              categorias: ['Mercado'] },

  { id: 'transp-bus',           nombre: 'Transporte público',         categorias: ['Bus, taxi y apps'] },
  { id: 'transp-taxi',          nombre: 'Taxi',                       categorias: ['Bus, taxi y apps'], caracter: 'depende' },
  { id: 'transp-app',           nombre: 'App de transporte',          categorias: ['Bus, taxi y apps'], caracter: 'depende' },

  { id: 'transp-gasolina',      nombre: 'Gasolina',                   categorias: ['Carro o moto'] },
  { id: 'transp-parqueadero',   nombre: 'Parqueadero',                categorias: ['Carro o moto'] },
  { id: 'transp-peajes',        nombre: 'Peajes',                     categorias: ['Carro o moto'] },
  { id: 'carro-lavado',         nombre: 'Lavado',                     categorias: ['Carro o moto'] },
  { id: 'carro-taller',         nombre: 'Taller y repuestos',         categorias: ['Carro o moto'] },
  { id: 'carro-soat',           nombre: 'SOAT y tecnomecánica',       categorias: ['Carro o moto'] },

  { id: 'salud-medicamentos',   nombre: 'Medicamentos',               categorias: ['Salud'] },
  { id: 'salud-cita',           nombre: 'Cita o copago',              categorias: ['Salud'] },
  { id: 'salud-examenes',       nombre: 'Exámenes',                   categorias: ['Salud'] },
  { id: 'salud-optica',         nombre: 'Óptica',                     categorias: ['Salud'] },
  { id: 'salud-odontologia',    nombre: 'Odontología',                categorias: ['Salud'] },
  { id: 'salud-terapias',       nombre: 'Terapias',                   categorias: ['Salud'] },

  { id: 'edu-utiles',           nombre: 'Útiles y fotocopias',        categorias: ['Educación'] },
  { id: 'edu-libros',           nombre: 'Libros',                     categorias: ['Educación'] },
  { id: 'edu-curso',            nombre: 'Curso o taller',             categorias: ['Educación'] },
  { id: 'edu-matricula',        nombre: 'Matrícula',                  categorias: ['Educación'] },
  { id: 'edu-uniformes',        nombre: 'Uniformes',                  categorias: ['Educación'] },
  { id: 'edu-actividades',      nombre: 'Salidas y actividades',      categorias: ['Educación'] },

  { id: 'hogar-aseo',           nombre: 'Aseo y limpieza',            categorias: ['Hogar'] },
  { id: 'hogar-herramientas',   nombre: 'Ferretería y arreglos',      categorias: ['Hogar'] },
  { id: 'hogar-muebles',        nombre: 'Muebles y electrodomésticos', categorias: ['Hogar'], caracter: 'depende' },
  { id: 'hogar-decoracion',     nombre: 'Decoración',                 categorias: ['Hogar'], caracter: 'gusto' },
  { id: 'hogar-gas',            nombre: 'Gas de pipeta',              categorias: ['Hogar'] },
  { id: 'hogar-lavanderia',     nombre: 'Lavandería',                 categorias: ['Hogar'], caracter: 'depende' },

  { id: 'masc-comida',          nombre: 'Comida',                     categorias: ['Mascotas'] },
  { id: 'masc-veterinario',     nombre: 'Veterinario',                categorias: ['Mascotas'] },
  { id: 'masc-bano',            nombre: 'Baño y peluquería',          categorias: ['Mascotas'] },
  { id: 'masc-juguetes',        nombre: 'Juguetes y accesorios',      categorias: ['Mascotas'], caracter: 'depende' },

  { id: 'cuidado-aseo',         nombre: 'Aseo personal',              categorias: ['Cuidado personal'], caracter: 'necesidad' },
  { id: 'cuidado-peluqueria',   nombre: 'Peluquería o barbería',      categorias: ['Cuidado personal'] },
  { id: 'cuidado-maquillaje',   nombre: 'Maquillaje y belleza',       categorias: ['Cuidado personal'] },
  { id: 'cuidado-unas',         nombre: 'Uñas y spa',                 categorias: ['Cuidado personal'], caracter: 'gusto' },

  { id: 'ropa-ropa',            nombre: 'Ropa',                       categorias: ['Ropa'] },
  { id: 'ropa-calzado',         nombre: 'Calzado',                    categorias: ['Ropa'] },
  { id: 'ropa-accesorios',      nombre: 'Accesorios',                 categorias: ['Ropa'] },

  { id: 'entret-cine',          nombre: 'Cine',                       categorias: ['Entretenimiento'] },
  { id: 'entret-eventos',       nombre: 'Conciertos y eventos',       categorias: ['Entretenimiento'] },
  // GAS.6 (ADR 173 D1): diamantes, Robux, pases y juegos. Gusto, como toda
  // la categoría desde GAS.10b (ADR 185 D3).
  { id: 'entret-videojuegos',   nombre: 'Videojuegos',                categorias: ['Entretenimiento'] },
  { id: 'entret-rumba',         nombre: 'Rumba y licor',              categorias: ['Entretenimiento'] },
  { id: 'entret-apuestas',      nombre: 'Chance y apuestas',          categorias: ['Entretenimiento'] },
  { id: 'entret-paseos',        nombre: 'Paseos',                     categorias: ['Entretenimiento'] },

  { id: 'familia-mesada',       nombre: 'Mesada',                     categorias: ['Familia'] },
  { id: 'familia-ayuda',        nombre: 'Ayuda a un familiar',        categorias: ['Familia'] },
  { id: 'familia-regalos',      nombre: 'Regalos',                    categorias: ['Familia'], caracter: 'depende' },
  // CAT.5 (ADR 259 D2): pañales, leche de fórmula y lo del bebé.
  { id: 'familia-bebe',         nombre: 'Cosas del bebé',             categorias: ['Familia'] },

  // CAT.5 (ADR 259 D1): Tecnología.
  { id: 'tec-recargas',         nombre: 'Recargas y paquetes',        categorias: ['Tecnología'], caracter: 'necesidad' },
  { id: 'tec-arreglos',         nombre: 'Arreglos',                   categorias: ['Tecnología'], caracter: 'necesidad' },
  { id: 'tec-accesorios',       nombre: 'Accesorios y cargadores',    categorias: ['Tecnología'] },
  { id: 'tec-equipos',          nombre: 'Celular o computador',       categorias: ['Tecnología'] },
  { id: 'tec-apps',             nombre: 'Apps y compras en línea',    categorias: ['Tecnología'], caracter: 'gusto' },
]);

/**
 * Íconos elegibles para una categoría de gasto personalizada (TX.9b): los
 * símbolos `c-*` de categoría del sprite que ya existen pero **no** están
 * asignados en `CATEGORIA_ICONO` (evita dos entradas con el mismo glifo en
 * el mismo selector). Reusan la metáfora ya usada por otros catálogos del
 * proyecto (ingresos, agenda, metas) donde aplica: cruzar de dominio no
 * confunde porque nunca aparecen lado a lado en el selector de Gastos.
 * Etiqueta en español para el `aria-label` de cada botón del selector.
 */
export const ICONOS_CATEGORIA_PERSONALIZADA = [
  // GAS.10b: el carro y la torta ya son de Carro o moto y Antojos; la lista
  // la comparten metas, cuentas y fijos, y valida lo guardado: se quedan.
  // Gastos usa `ICONOS_CATEGORIA_GASTO_PROPIA`, sin los de sus nativas.
  { icono: 'c-carro',       etiqueta: 'Carro' },
  { icono: 'c-computador',  etiqueta: 'Tecnología' },
  { icono: 'c-telefono',    etiqueta: 'Celular' },
  { icono: 'c-internet',    etiqueta: 'Internet' },
  { icono: 'c-streaming',   etiqueta: 'Streaming' },
  { icono: 'c-campana',     etiqueta: 'Suscripción' },
  { icono: 'c-compras',     etiqueta: 'Compras' },
  { icono: 'c-tienda',      etiqueta: 'Tienda' },
  { icono: 'c-regalo',      etiqueta: 'Regalo' },
  { icono: 'c-torta',       etiqueta: 'Celebración' },
  { icono: 'c-avion',       etiqueta: 'Viaje' },
  { icono: 'c-palmera',     etiqueta: 'Vacaciones' },
  { icono: 'c-maletin',     etiqueta: 'Trabajo' },
  { icono: 'c-edificio',    etiqueta: 'Vivienda' },
  { icono: 'c-amigos',      etiqueta: 'Amigos' },
  { icono: 'c-vecino',      etiqueta: 'Vecino' },
  { icono: 'c-biberon',     etiqueta: 'Bebé' },
  { icono: 'c-anillo',      etiqueta: 'Boda' },
  { icono: 'c-birrete',     etiqueta: 'Educación' },
  { icono: 'c-pesa',        etiqueta: 'Gimnasio' },
  { icono: 'c-escudo',      etiqueta: 'Seguro' },
  { icono: 'c-paraguas',    etiqueta: 'Protección' },
  { icono: 'c-recibo',      etiqueta: 'Factura' },
  { icono: 'c-billete',     etiqueta: 'Dinero' },
  { icono: 'c-bolsa',       etiqueta: 'Ahorro' },
  { icono: 'c-subsidio',    etiqueta: 'Subsidio' },
  { icono: 'c-cohete',      etiqueta: 'Emprendimiento' },
  { icono: 'c-etiqueta',    etiqueta: 'Otro' },
];

/**
 * Los íconos para una categoría propia de Gastos (TX.9b; GAS.10b, ADR 185
 * D3): los compartidos sin los que ya usa una categoría nativa de Gastos,
 * así el mismo selector no muestra dos veces el mismo glifo.
 */
export const ICONOS_CATEGORIA_GASTO_PROPIA = Object.freeze(ICONOS_CATEGORIA_PERSONALIZADA
  .filter(i => !Object.values(CATEGORIA_ICONO).includes(i.icono)));

/**
 * Resuelve el ícono de una categoría ya guardada, sea de Gastos o de Gastos
 * fijos: nativa de Gastos (`CATEGORIA_ICONO`), nativa de Agenda
 * (`CATEGORIA_AGENDA_ICONO`), personalizada (creada por el usuario, TX.9b,
 * de cualquier `seccion`), y como último recurso el genérico `i-gastos`.
 * Resolutora global (ADR 058 D2): ignora la `seccion` porque el nombre ya
 * es único en toda la app (D4) y una superficie que pinta un movimiento no
 * sabe, y no debe saber, de qué formulario salió ese nombre. Pura: recibe
 * las personalizadas como parámetro (el caller lee `S`).
 *
 * @param {string} categoria
 * @param {{ nombre: string, icono: string }[]} [personalizadas]
 * @returns {string}
 */
export function iconoDeCategoriaGasto(categoria, personalizadas = []) {
  if (CATEGORIA_ICONO[categoria]) return CATEGORIA_ICONO[categoria];
  if (CATEGORIA_AGENDA_ICONO[categoria]) return CATEGORIA_AGENDA_ICONO[categoria];
  const propia = personalizadas.find(c => c.nombre === categoria);
  return propia?.icono ?? 'i-gastos';
}

/**
 * El tono de cada categoría de gasto (ADR 182 D1): el sufijo del token
 * `--fk-cat-*` que pinta su teja y su parte de la barra del resumen. Los
 * nueve del tablero, y las demás con el de su pariente o uno de la misma
 * familia. Lo que no está (Otros, las internas, las propias) va en el de
 * Servicios, el neutro de la paleta.
 */
export const TONO_CATEGORIA = Object.freeze({
  'Mercado':            'mercado',
  'Alimentación':       'mercado',
  'Restaurantes':       'restaurantes',
  'Transporte':         'transporte',
  'Bus, taxi y apps':   'transporte',
  'Ropa':               'ropa',
  'Café':               'cafe',
  // GAS.10b (ADR 185 D3): los tonos del tablero para Antojos, Carro o moto,
  // Familia y Mascotas.
  'Antojos':            'cuidado',
  'Carro o moto':       'servicios',
  'Gastos hormiga':     'cafe',
  'Salud':              'salud',
  'Hogar':              'hogar',
  'Vivienda':           'hogar',
  'Mascotas':           'cafe',
  'Entretenimiento':    'entretenimiento',
  'Servicios públicos': 'servicios',
  'Educación':          'educacion',
  'Cuidado personal':   'cuidado',
  'Familia':            'restaurantes',
  'Tecnología':         'servicios',
});

/**
 * Las áreas del registro de un gasto (GAS.10b, ADR 185 D3): rótulos que
 * ordenan las categorías en la misma pantalla, no un paso ni un nivel. Otros
 * va sin área, al final. El orden es el del tablero.
 */
export const AREAS_GASTO = Object.freeze([
  { nombre: 'Comida',         categorias: ['Mercado', 'Restaurantes', 'Café', 'Antojos'] },
  // GAS.13a (ADR 188 D1): el área se llama Transporte y la categoría que
  // antes se llamaba así, "Bus, taxi y apps": ninguna repite el nombre de otra.
  { nombre: 'Transporte',     categorias: ['Bus, taxi y apps', 'Carro o moto'] },
  { nombre: 'Personal',       categorias: ['Salud', 'Cuidado personal', 'Ropa', 'Entretenimiento', 'Tecnología'] },
  { nombre: 'Casa y familia', categorias: ['Hogar', 'Familia', 'Mascotas', 'Educación'] },
]);

/**
 * GAS.10b (ADR 185 D3, migración v58): lo que cambia de nombre o de lugar.
 * La lee `storage.js`; vive acá, junto al catálogo que describe.
 */
export const RENOMBRES_CATEGORIA_GASTO = Object.freeze({ 'Mecato': 'Antojos' });
/**
 * GAS.13c (ADR 188 D3): el dato que trae la factura de cada tipo de gasto
 * fijo. Un solo campo, opcional, con el nombre exacto del dato; nunca "Para
 * pagar". Las que se cobran solas (`cobra`) no piden dato: se elige la cuenta
 * del débito automático. Lo que no está acá (Otros, una propia) es "Dato para
 * pagar".
 */
const _A_QUIEN = Object.freeze({ rotulo: 'A quién le pagas', ayuda: 'Nequi 300 123 4567 · don Carlos' });
const _POLIZA = Object.freeze({ rotulo: 'Número de póliza', ayuda: 'Está en tu póliza' });
// ADR 254 D2: lo que se cobra solo se llama como el resto, "Pago automático",
// y se prende con su interruptor; la marca `cobra` lo sugiere en el papel.
const _COBRA_SOLO = Object.freeze({ rotulo: 'Pago automático', cobra: true });
export const DATO_PAGO_FIJO = Object.freeze({
  'Servicios públicos': Object.freeze({ rotulo: 'Número de contrato', ayuda: 'Está en tu factura: 1029 3847' }),
  'Internet y TV':      Object.freeze({ rotulo: 'Número de cuenta', ayuda: 'Está en tu factura' }),
  'Celular':            Object.freeze({ rotulo: 'Número de la línea', ayuda: '300 123 4567' }),
  'Arriendo':           _A_QUIEN,
  'Administración':     _A_QUIEN,
  'Servicio doméstico': _A_QUIEN,
  'Transporte escolar': _A_QUIEN,
  'Parqueadero':        _A_QUIEN,
  'Ayuda a la familia': _A_QUIEN,
  'Donaciones':         _A_QUIEN,
  'Educación':          Object.freeze({ rotulo: 'Código del estudiante', ayuda: 'El del recibo del colegio' }),
  'Seguros':            _POLIZA,
  'Medicina prepagada': _POLIZA,
  'Seguridad social':   Object.freeze({ rotulo: 'Dónde la pagas', ayuda: 'Mi Planilla, Aportes en Línea' }),
  'Impuestos':          Object.freeze({ rotulo: 'Placa o ficha catastral', ayuda: 'ABC123' }),
  'Streaming':          _COBRA_SOLO,
  'Suscripciones':      _COBRA_SOLO,
  'Gimnasio':           _COBRA_SOLO,
  'Cuota de manejo':    _COBRA_SOLO,
});
export const DATO_PAGO_FIJO_OTROS = Object.freeze({ rotulo: 'Dato para pagar', ayuda: 'Referencia, cuenta o lo que necesites' });

/**
 * ADR 254 D1: para qué sirve cada casilla opcional, en una frase corta que va
 * debajo de su nombre ("Agrega si quieres", la factura y las fichas) mientras
 * esté vacía. La llave es el rótulo que ve la persona. Un formulario puede
 * decir el suyo con `data-papel-mas-sub` o `data-resumen-hint`, que mandan.
 */
const _PARA_PAGAR = 'Lo tienes a mano cuando vayas a pagar';
export const PARA_QUE_SIRVE = Object.freeze({
  'Pago automático':             'Se descuenta solo de tu cuenta',
  'Nota':                        'Algo que quieras recordar',
  'Datos de la factura':         'El negocio, la hora, el cambio y el NIT',
  ...Object.fromEntries([...Object.values(DATO_PAGO_FIJO), DATO_PAGO_FIJO_OTROS]
    .filter(d => !d.cobra).map(d => [d.rotulo, _PARA_PAGAR])),
  'Para pagar':                  'Su llave o número de cuenta',
  'Ícono':                       'Para reconocerla rápido en tu lista',
  'Recibí este dinero':          'Suma el préstamo al saldo de tu cuenta',
  'Cupo de la tarjeta':          'Lo máximo que puedes gastar con ella',
  'Frecuencia':                  'Cada cuánto pagas, si no es cada mes',
  'Tasa de interés':             'Para saber cuánto pagas de más',
  'Cuotas que faltan':           'Para saber cuándo terminas de pagar',
  'Te prestó el':                'El día que te prestó el dinero',
  'Te cobra interés':            'Si te cobra algo por prestarte',
  'Para cuándo':                 'Para saber cuánto apartar cada vez',
  'Cada cuánto aportas':         'Cada cuánto vas a poner dinero',
  'Cuota de manejo':             'Lo que te cobra el banco por la cuenta',
  'Datos para recibir':          'Tu llave o número, para compartirlos',
  'Datos para que te consignen': 'Tu llave o número, para compartirlos',
  'Fecha del préstamo':          'El día que le prestaste',
  'Le cobras interés':           'Si le cobras algo por prestarle',
  'Interés':                     'Si le cobras algo por prestarle',
  'Para qué fue':                'Para recordar por qué le prestaste',
  'Motivo':                      'Para recordar por qué le prestaste',
  'Cuándo te lo devuelve':       'El día que quedaron de devolvértelo',
  'Fecha pactada':               'El día que quedaron de devolvértelo',
  'Máximo al mes':               'Tu límite para estos gastos pequeños',
  'Fecha límite':                'Para saber cuánto apartar cada mes',
  'Categoría':                   'Para agruparla con otras parecidas',
  'Fecha de inicio':             'Para calcular cuánto ha ganado',
  'De qué cuenta salió':         'Se descuenta del saldo de esa cuenta',
  'Dónde la tienes':             'El banco o la plataforma',
  'Dónde lo guardas':            'La cuenta o el bolsillo donde está',
  'Tu ingreso':                  'Solo afina lo sugerido, no se guarda',
});

/**
 * @param {...string} rotulos los nombres de la casilla, del más al menos propio.
 * @returns {string} la frase de para qué sirve, o ''.
 */
export function paraQueSirve(...rotulos) {
  for (const r of rotulos) if (r && PARA_QUE_SIRVE[r]) return PARA_QUE_SIRVE[r];
  return '';
}

/**
 * @param {string} categoria del gasto fijo
 * @returns {{ rotulo: string, ayuda?: string, cobra?: boolean }}
 */
export function datoPagoDeFijo(categoria) {
  return DATO_PAGO_FIJO[categoria] ?? DATO_PAGO_FIJO_OTROS;
}

/**
 * CAT.5 (ADR 259 D7, migración v61): las categorías que nacen en esta
 * versión, por sección. Una propia con el mismo nombre se une a ella.
 */
export const CATEGORIAS_NUEVAS_V61 = Object.freeze({
  gasto: Object.freeze(['Tecnología']),
  fijo: Object.freeze(['Transporte escolar', 'Parqueadero', 'Ayuda a la familia', 'Donaciones']),
});

/** GAS.13a (ADR 188 D1, migración v59): la categoría Transporte se renombra. */
export const RENOMBRES_CATEGORIA_GASTO_V59 = Object.freeze({ 'Transporte': 'Bus, taxi y apps' });
/** Subcategorías que salen de Transporte hacia Carro o moto. */
export const SUBCATEGORIAS_A_CARRO = Object.freeze(['transp-gasolina', 'transp-parqueadero', 'transp-peajes']);
/** Subcategorías que se unen a otra. */
export const SUBCATEGORIAS_UNIDAS = Object.freeze({ 'hogar-arreglos': 'hogar-herramientas' });

/**
 * @param {string} categoria
 * @returns {string} sufijo de `--fk-cat-*`.
 */
export function tonoDeCategoria(categoria) {
  return TONO_CATEGORIA[categoria] ?? 'servicios';
}

/**
 * Los tipos de ingreso en tres grupos (MEJ.2c, [ADR 227](../../docs/DECISIONS/227-primera-cuenta-e-ingresos.md)
 * D4): fijos, variables y adicionales. Los doce de antes se conservan tal
 * cual (cada ingreso guarda el nombre); se suman cinco de Colombia. Las
 * cesantías casi siempre llegan al fondo, no a tu cuenta: el grupo lo dice.
 */
export const GRUPOS_INGRESO = Object.freeze([
  { id: 'fijos', titulo: 'Fijos', sub: 'Llegan cada mes, casi iguales',
    categorias: ['Salario', 'Salario mínimo', 'Pensión', 'Arriendo', 'Subsidio', 'Cuota'] },
  { id: 'variables', titulo: 'Variables', sub: 'Cambian según lo que trabajes o vendas',
    categorias: ['Trabajo independiente', 'Honorarios', 'Servicios prestados', 'Comisión', 'Venta', 'Rendimientos'] },
  { id: 'adicionales', titulo: 'Adicionales', sub: 'Llegan de vez en cuando. Las cesantías, anótalas cuando las retires',
    categorias: ['Prima de servicios', 'Bonificación', 'Horas extras', 'Cesantías', 'Otro'] },
]);

/**
 * Categorías predefinidas para ingresos, en el orden de sus grupos: el del
 * selector y el de las tejas del formulario.
 * 'Salario mínimo' dispara la automatización de subsidio de transporte.
 */
export const CATEGORIAS_INGRESO = GRUPOS_INGRESO.flatMap(g => g.categorias);

/**
 * Situaciones laborales del perfil del usuario (CFG.1, schema v25). Sirven para
 * que Finko interprete los ingresos y enmarque el monitor de renta (CFG.2). El
 * valor '' (o ausente) significa "sin especificar": el usuario puede dejarlo en
 * blanco. Los `id` son estables (se guardan en `S.perfil.situacionLaboral`); la
 * `label` es lo único que se muestra. El orden define el del selector.
 */
export const SITUACIONES_LABORALES = [
  { id: 'empleado',      label: 'Empleado (con contrato)' },
  { id: 'independiente', label: 'Independiente o freelance' },
  { id: 'pensionado',    label: 'Pensionado' },
  { id: 'mixto',         label: 'Mixto (empleado e independiente)' },
  { id: 'otro',          label: 'Otro' },
];

/** Ícono del sprite por categoría de ingreso. Solo UI; nunca en el valor almacenado. */
export const CATEGORIA_INGRESO_ICONO = {
  'Salario':         'c-maletin',
  'Salario mínimo':  'c-etiqueta',
  'Honorarios':      'c-billete',
  'Comisión':        'i-percent',
  'Arriendo':        'i-home',
  'Pensión':         'c-paraguas',
  'Subsidio':        'c-subsidio',
  'Bonificación':    'c-regalo',
  'Cuota':           'c-recibo',
  'Venta':           'c-bolsa',
  'Rendimientos':    'i-trending-up',
  'Otro':            'c-otros',
  // MEJ.2c (ADR 227 D4)
  'Trabajo independiente': 'c-computador',
  'Servicios prestados':   'i-handshake',
  'Prima de servicios':    'i-star',
  'Horas extras':          'i-clock',
  'Cesantías':             'c-escudo',
};

/**
 * Categorías predefinidas para gastos fijos (sección Agenda, Compromiso tipo='fijo').
 * El orden define el del selector en el formulario "Nuevo gasto fijo".
 *
 * GF.1 ([ADR 167](../../docs/DECISIONS/167-gastos-fijos-categorias-de-colombia.md)):
 * un gasto fijo es un pago con fecha cuyo valor casi no cambia de un mes a
 * otro. Mercado, Transporte y Mascotas varían cada semana: viven solo en Día a
 * día (cambia la D2 del ADR 014). Entran los fijos que pagan los hogares en
 * Colombia y no tenían casa: Medicina prepagada, Seguridad social (la planilla
 * de quien trabaja por su cuenta), Impuestos (predial y vehicular, una vez al
 * año) y Servicio doméstico. "Internet" pasa a "Internet y TV", "Telefonía" a
 * "Celular" y "Otro" a "Otros", el mismo nombre que en Día a día.
 */
export const CATEGORIAS_AGENDA = [
  'Arriendo',
  'Administración',
  'Servicios públicos',
  'Internet y TV',
  'Celular',
  'Streaming',
  'Suscripciones',
  'Educación',
  'Seguros',
  'Medicina prepagada',
  'Seguridad social',
  'Impuestos',
  'Gimnasio',
  'Servicio doméstico',
  'Cuota de manejo',
  // CAT.5 (ADR 259 D3): pagos con fecha y valor que casi no cambia.
  'Transporte escolar',
  'Parqueadero',
  'Ayuda a la familia',
  'Donaciones',
  'Otros',
];

/**
 * Las familias en que "¿Qué es?" muestra las categorías de un gasto fijo
 * (GF.2, [ADR 177](../../docs/DECISIONS/177-el-gasto-fijo-en-cuatro-pasos-con-nombre.md) D2).
 * Cada categoría de `CATEGORIAS_AGENDA` va en una sola familia, salvo "Otros",
 * que va con "Crear categoría" en "¿No está en la lista?". `familia` es la
 * clave del color (`data-familia` en CSS, sobre los tokens de sección).
 */
export const GRUPOS_CATEGORIA_AGENDA = Object.freeze([
  { familia: 'casa',    nombre: 'Casa y familia',             categorias: ['Arriendo', 'Administración', 'Servicios públicos', 'Servicio doméstico', 'Parqueadero', 'Ayuda a la familia', 'Donaciones'] },
  { familia: 'conexion', nombre: 'Conexión y entretenimiento', categorias: ['Internet y TV', 'Celular', 'Streaming', 'Suscripciones'] },
  { familia: 'salud',   nombre: 'Salud y bienestar',          categorias: ['Medicina prepagada', 'Seguridad social', 'Seguros', 'Gimnasio'] },
  { familia: 'estudio', nombre: 'Estudio, banco e impuestos', categorias: ['Educación', 'Transporte escolar', 'Cuota de manejo', 'Impuestos'] },
  { familia: 'otros',   nombre: '¿No está en la lista?',      categorias: ['Otros'] },
]);

/**
 * Categorías de gasto fijo que ya no se ofrecen pero viven en fijos guardados
 * (GF.1, ADR 167 D4; mismo trato que CAT.1 dio a Vivienda en Gastos). Siguen
 * siendo válidas al leer, validar y editar: un fijo de Mercado se edita sin
 * perder su categoría y su teja sale de `CATEGORIA_AGENDA_ICONO`. Los tres
 * nombres viejos de `RENOMBRES_CATEGORIA_AGENDA` están acá solo por si llega
 * un dato sin migrar: la migración v55 los reescribe.
 */
export const CATEGORIAS_AGENDA_RETIRADAS = Object.freeze([
  'Mercado', 'Transporte', 'Mascotas', 'Internet', 'Telefonía', 'Otro',
]);

/**
 * Nombre viejo → nombre nuevo de una categoría de gasto fijo (GF.1, ADR 167
 * D2 y D3). La aplica la migración v55 de `storage.js` a los fijos guardados.
 */
export const RENOMBRES_CATEGORIA_AGENDA = Object.freeze({
  'Otro':      'Otros',
  'Internet':  'Internet y TV',
  'Telefonía': 'Celular',
});

/**
 * ¿Es una categoría nativa de gasto fijo, ofrecida o retirada? La pregunta
 * de validar y normalizar un fijo (GF.1).
 * @param {string} categoria
 * @returns {boolean}
 */
export function esCategoriaAgenda(categoria) {
  return CATEGORIAS_AGENDA.includes(categoria) || CATEGORIAS_AGENDA_RETIRADAS.includes(categoria);
}

/**
 * Categorías de gasto fijo que NO son esenciales: se pueden dar de baja sin
 * poner en riesgo la vida diaria, así que cuentan contra Estilo de vida (donde
 * el usuario decide) y no contra Necesidades. Lista cerrada por el
 * [ADR 014](../../docs/DECISIONS/014-taxonomia-categorias-transversal.md),
 * validación del 2026-07-13: Streaming y Suscripciones, nada más. Gimnasio y
 * Telefonía quedan como esenciales por decisión explícita.
 *
 * Fuente única de la dimensión (LIM.1b): la consumen el ejecutado de Límites
 * (`presupuesto/logic.js`) y el piso de Necesidades de la distribución
 * (`tesoreria/logic/distribucion.js`), que tienen que moverse juntos o Estilo
 * de vida aparece excedido contra un asignado que no lo incluye.
 *
 * GF.1 (ADR 167): las categorías nuevas son esenciales (la lista sigue
 * cerrada) y "Celular" hereda la decisión de "Telefonía".
 *
 * CAT.5 (ADR 259 D3): Donaciones entra (el diezmo o la fundación se dan por
 * decisión propia); Transporte escolar, Parqueadero y Ayuda a la familia son
 * esenciales.
 */
export const CATEGORIAS_AGENDA_NO_ESENCIALES = ['Streaming', 'Suscripciones', 'Donaciones'];

/**
 * Qué tags de `MARCAS` ofrece cada categoría de gasto fijo en el selector de
 * plataforma (SUS.1a, ADR 146 D3; es la decisión que el ADR 029 D4 dejó para
 * la UI). Una categoría que no está acá no muestra selector. El orden de los
 * tags es el orden de los grupos en el selector.
 *
 * GF.1 (ADR 167 D5): Servicios públicos, Medicina prepagada, Seguros y
 * Gimnasio ofrecen las empresas más conocidas del país. `telefonia` es el
 * operador que vende internet y celular; `tv` e `internet`, solo eso. WOM no
 * entra: perdió el nombre en 2026 y no hay uno nuevo confirmado (ADR 167).
 */
export const TAGS_CATEGORIA_AGENDA = Object.freeze({
  'Servicios públicos': ['servicios'],
  'Internet y TV':      ['telefonia', 'tv', 'internet'],
  'Celular':            ['telefonia', 'movil'],
  'Streaming':          ['streaming', 'musica'],
  'Suscripciones':      ['ia', 'nube', 'software', 'gaming', 'educacion', 'domicilios'],
  'Seguros':            ['seguros'],
  'Medicina prepagada': ['salud'],
  'Gimnasio':           ['gimnasio'],
});

/**
 * Ícono del sprite por categoría de gasto fijo (Agenda). Solo UI; nunca en el
 * valor almacenado. Lleva también las retiradas (GF.1): sus fijos guardados
 * siguen pintando su teja.
 */
export const CATEGORIA_AGENDA_ICONO = {
  'Arriendo':           'i-home',
  'Administración':     'c-edificio',
  'Servicios públicos': 'c-servicios',
  'Internet y TV':      'c-internet',
  'Celular':            'c-telefono',
  'Streaming':          'c-streaming',
  'Suscripciones':      'c-campana',
  'Educación':          'c-libro',
  'Seguros':            'c-escudo',
  'Medicina prepagada': 'c-salud',
  'Seguridad social':   'c-paraguas',
  'Impuestos':          'c-recibo',
  'Gimnasio':           'c-pesa',
  'Servicio doméstico': 'c-hogar',
  'Cuota de manejo':    'i-deudas',
  'Transporte escolar': 'c-bus',
  'Parqueadero':        'c-carro',
  'Ayuda a la familia': 'c-familia',
  'Donaciones':         'c-regalo',
  'Otros':              'c-otros',
  // Retiradas (GF.1): solo para los fijos que ya las tenían.
  'Mercado':            'c-mercado',
  'Transporte':         'c-bus',
  'Mascotas':           'c-mascotas',
  'Internet':           'c-internet',
  'Telefonía':          'c-telefono',
  'Otro':               'c-otros',
};

/**
 * Tipo de deuda (eje "qué") para deudas (Compromiso tipo='deuda-entidad'|'deuda-personal').
 * Valores orientados al propósito, ortogonales al eje "quién" (Entidad/Personal,
 * que define la unidad de tasa). Curado de 12 a 7 en ADR 015 (antes "Tipo de
 * obligación"). Los productos-mecanismo y la distinción formal/informal (Gota a
 * gota, Libranza, Sobregiro) viven en el eje Entidad/Personal y en la tasa, no aquí.
 * El orden define el del selector en el formulario de nueva deuda.
 */
export const CATEGORIAS_DEUDA = [
  'Tarjeta de crédito',
  'Libre inversión',
  'Vivienda',
  'Vehículo',
  'Educativo',
  'Compra a cuotas',
  // CAT.5 (ADR 259 D4): el microcrédito para trabajar (Bancamía, Mundo Mujer).
  'Negocio',
  'Otra',
];

/**
 * Prefijo del valor que identifica a una tarjeta de crédito en el selector de
 * origen del dinero (MC.16b, ADR 051 D3/D4). El selector es uno solo: sus
 * opciones son cuentas (valor = `cuenta.id`) y tarjetas (valor =
 * `tc:<compromisoId>`), así que elegir una excluye a la otra por construcción.
 * Vive acá porque lo comparten quien lo escribe (`infra/cuenta-helper.js`) y
 * quien lo lee (`gastos/logic.js`), y ningún dominio importa a otro.
 */
export const TARJETA_PREFIJO = 'tc:';

/** Lo que se pide cuando se dijo "con tarjeta de crédito" y hay varias (BUG-057): en la hoja del + y en el computador. */
export const CON_CUAL_TARJETA = 'Tienes varias tarjetas. Elige con cuál pagaste.';

/**
 * A cuántas cuotas se difiere una compra con la tarjeta (MC.16d). Los chips
 * del gasto (columna y teléfono) y lo dicho a Finko (ADR 244) leen la misma
 * lista: lo que no está aquí no se puede elegir, y tampoco se entiende.
 */
export const CUOTAS_COMPRA = Object.freeze([1, 2, 3, 6, 9, 12, 18, 24, 36]);

/** Ícono del sprite por tipo de deuda. Solo UI; nunca en el valor almacenado. */
export const CATEGORIA_DEUDA_ICONO = {
  'Tarjeta de crédito': 'i-deudas',
  'Libre inversión':    'c-billete',
  'Vivienda':           'i-home',
  'Vehículo':           'c-carro',
  'Educativo':          'c-birrete',
  'Compra a cuotas':    'c-compras',
  'Negocio':            'c-maletin',
  'Otra':               'c-otros',
};

/**
 * Relación de una deuda personal (eje "con quién", D.10, revisión del ADR 015).
 * Solo aplica a Compromiso tipo='deuda-personal': el catálogo de producto
 * (CATEGORIAS_DEUDA) no encaja cuando el acreedor es una persona o un comercio
 * de barrio. 'Fiado' cubre la deuda de tienda o vendedor que fía (D.13).
 * El orden define el del selector en el formulario de nueva deuda.
 */
export const CATEGORIAS_DEUDA_PERSONAL = [
  'Familiar',
  'Amigo',
  'Vecino',
  // CAT.5 (ADR 259 D4): el adelanto de sueldo que da el jefe o la empresa.
  'Jefe o empresa',
  'Natillera',
  'Prestamista particular',
  'Fiado',
  'Otro',
];

/**
 * Las relaciones que ofrece el formulario de deuda con una persona. CAT.5
 * (ADR 259 D5): la natillera es un ahorro, no una deuda; se va de la lista y
 * de los ejemplos, y vive en Metas. Las deudas ya guardadas con ella se
 * siguen leyendo y editando (queda en `CATEGORIAS_DEUDA_PERSONAL`).
 */
export const CATEGORIAS_DEUDA_PERSONAL_USUARIO = CATEGORIAS_DEUDA_PERSONAL.filter(c => c !== 'Natillera');

/** Ícono del sprite por relación de deuda personal. Solo UI; nunca en el valor almacenado. */
export const CATEGORIA_DEUDA_PERSONAL_ICONO = {
  'Familiar':               'c-familia',
  'Amigo':                  'c-amigos',
  'Vecino':                 'c-vecino',
  'Jefe o empresa':         'c-edificio',
  'Natillera':              'c-bolsa',
  'Prestamista particular': 'c-maletin',
  'Fiado':                  'c-tienda',
  'Otro':                   'c-otros',
};

/**
 * Todas las categorías de meta reconocidas por el sistema, incluyendo las que
 * la taxonomía CAT.1c retiró del formulario ('Cumpleaños', 'Vacaciones'). No
 * se deben eliminar: `CATEGORIA_META_ICONO` se deriva de esta lista y es lo
 * que resuelve el ícono de las metas ya guardadas con esas categorías.
 * Foco en objetivos de alto costo (MT.1). Al elegir 'Otra', el usuario nombra
 * la meta libremente y elige su propio ícono (ver MT.3).
 */
export const CATEGORIAS_META = [
  'Viajes',
  'Cumpleaños',
  'Boda',
  'Vivienda',
  'Vehículo',
  'Computador',
  'Celular',
  'Educación',
  'Hijo(s)',
  'Vacaciones',
  'Emprendimiento',
  // CAT.5 (ADR 259 D5): lo que aportas cada semana o quincena y te entregan
  // en diciembre. Es ahorro: sale de ti pero queda guardado.
  'Natillera',
  'Otra',
];

/**
 * Categorías visibles en el formulario de meta. Excluye las que la taxonomía
 * CAT.1c (ADR 014, validado el 2026-07-13) reclasificó: 'Cumpleaños' es un
 * gasto esporádico anual y vive en Apartados, y 'Vacaciones' se fusiona con
 * 'Viajes' (un solo concepto, una sola etiqueta). Se mantienen en
 * `CATEGORIAS_META` (no aquí) para que `CATEGORIA_META_ICONO` siga
 * resolviendo el ícono de las metas ya guardadas con esas categorías.
 * Mismo patrón que `CATEGORIAS_GASTO_USUARIO` (CAT.1a).
 */
export const CATEGORIAS_META_USUARIO = CATEGORIAS_META.filter(
  c => c !== 'Cumpleaños' && c !== 'Vacaciones',
);

/**
 * Subcategorías de meta (MT.6a, [ADR 048](../../docs/DECISIONS/048-metas-v2-subcategorias-y-plan-de-aportes.md) D1).
 *
 * Segundo nivel de la categoría: "Vehículo" dice de qué habla la meta, "Carro"
 * dice **qué** es. Ese dato es el que habilita reconocer el tipo de meta, y con
 * él las automatizaciones y las estadísticas que el ADR persigue.
 *
 * La forma es la que fija el [ADR 064](../../docs/DECISIONS/064-estructura-de-dos-niveles.md):
 * catálogo plano de hijos etiquetados con su padre, no un mapa de padre a lista
 * de hijos. Es la misma estructura que van a usar categoría a marca (ADR 029) y
 * entidad a producto (MC.16), y se lee con `hijosDeCategoria`/`hijoPorId` de
 * `infra/taxonomia.js`.
 *
 * El `id` es estable y es lo que se guarda en el registro: no se renombra
 * nunca. El `nombre` es texto visible y sí puede cambiar. Igual que `MARCAS`,
 * esto es **solo datos**: agregar una subcategoría es agregar una fila.
 *
 * 'Otra' no aparece a propósito: es el cajón de lo que el usuario nombra a mano
 * (MT.3), así que un segundo nivel predefinido ahí no tendría qué reconocer.
 */
export const SUBCATEGORIAS_META = [
  // Viajes
  { id: 'viajes-vuelo',          nombre: 'Vuelos o tiquetes',        categorias: ['Viajes'] },
  { id: 'viajes-hospedaje',      nombre: 'Hospedaje',                categorias: ['Viajes'] },
  { id: 'viajes-plan',           nombre: 'Plan o paquete completo',  categorias: ['Viajes'] },
  { id: 'viajes-documentos',     nombre: 'Pasaporte o visa',         categorias: ['Viajes'] },
  // Boda
  { id: 'boda-celebracion',      nombre: 'Ceremonia y celebración',  categorias: ['Boda'] },
  { id: 'boda-anillos',          nombre: 'Anillos',                  categorias: ['Boda'] },
  { id: 'boda-vestuario',        nombre: 'Vestuario',                categorias: ['Boda'] },
  { id: 'boda-luna-de-miel',     nombre: 'Luna de miel',             categorias: ['Boda'] },
  // Vivienda
  { id: 'vivienda-cuota-inicial', nombre: 'Cuota inicial',           categorias: ['Vivienda'] },
  { id: 'vivienda-remodelacion',  nombre: 'Remodelación',            categorias: ['Vivienda'] },
  { id: 'vivienda-muebles',       nombre: 'Muebles y electrodomésticos', categorias: ['Vivienda'] },
  { id: 'vivienda-mudanza',       nombre: 'Mudanza o arriendo por adelantado', categorias: ['Vivienda'] },
  // Vehículo
  { id: 'vehiculo-carro',        nombre: 'Carro',                    categorias: ['Vehículo'] },
  { id: 'vehiculo-moto',         nombre: 'Moto',                     categorias: ['Vehículo'] },
  { id: 'vehiculo-bicicleta',    nombre: 'Bicicleta',                categorias: ['Vehículo'] },
  { id: 'vehiculo-cuota-inicial', nombre: 'Cuota inicial',           categorias: ['Vehículo'] },
  // Computador
  { id: 'computador-portatil',   nombre: 'Portátil',                 categorias: ['Computador'] },
  { id: 'computador-escritorio', nombre: 'De escritorio',            categorias: ['Computador'] },
  { id: 'computador-tableta',    nombre: 'Tableta',                  categorias: ['Computador'] },
  // Celular
  { id: 'celular-nuevo',         nombre: 'Celular nuevo',            categorias: ['Celular'] },
  { id: 'celular-reposicion',    nombre: 'Reposición o cambio',      categorias: ['Celular'] },
  { id: 'celular-accesorios',    nombre: 'Accesorios',               categorias: ['Celular'] },
  // Educación
  { id: 'educacion-matricula',   nombre: 'Matrícula o semestre',     categorias: ['Educación'] },
  { id: 'educacion-posgrado',    nombre: 'Posgrado',                 categorias: ['Educación'] },
  { id: 'educacion-curso',       nombre: 'Curso o diplomado',        categorias: ['Educación'] },
  { id: 'educacion-idiomas',     nombre: 'Idiomas',                  categorias: ['Educación'] },
  // Hijo(s)
  { id: 'hijos-nacimiento',      nombre: 'Nacimiento',               categorias: ['Hijo(s)'] },
  { id: 'hijos-educacion',       nombre: 'Educación',                categorias: ['Hijo(s)'] },
  { id: 'hijos-salud',           nombre: 'Salud',                    categorias: ['Hijo(s)'] },
  // Emprendimiento
  { id: 'emprendimiento-capital', nombre: 'Capital inicial',         categorias: ['Emprendimiento'] },
  { id: 'emprendimiento-equipos', nombre: 'Equipos y herramientas',  categorias: ['Emprendimiento'] },
  { id: 'emprendimiento-local',   nombre: 'Local o puesto',          categorias: ['Emprendimiento'] },
  // Natillera (CAT.5, ADR 259 D5): con quién la haces.
  { id: 'natillera-barrio',      nombre: 'Del barrio o los vecinos', categorias: ['Natillera'] },
  { id: 'natillera-trabajo',     nombre: 'Del trabajo',              categorias: ['Natillera'] },
  { id: 'natillera-familia',     nombre: 'De la familia',            categorias: ['Natillera'] },
];

/**
 * Ícono del sprite por categoría de meta. Solo UI; nunca en el valor
 * almacenado (el campo `icono` de la meta guarda únicamente el emoji que el
 * usuario elige a mano con la categoría 'Otra', MT.3/ID.3). Con el paso a
 * sprite, 'Vacaciones' y 'Emprendimiento' ganan metáfora propia (palmera y
 * cohete): la reconciliación de emojis de MT.1 ya no las limita.
 *
 * Cubre `CATEGORIAS_META` completo, no solo lo que hoy ofrece el formulario:
 * las entradas retiradas por CAT.1c ('Cumpleaños', 'Vacaciones') se conservan
 * para que una meta vieja siga mostrando su ícono de siempre.
 */
export const CATEGORIA_META_ICONO = {
  'Viajes':         'c-avion',
  'Cumpleaños':     'c-torta',
  'Boda':           'c-anillo',
  'Vivienda':       'i-home',
  'Vehículo':       'c-carro',
  'Computador':     'c-computador',
  'Celular':        'c-telefono',
  'Educación':      'c-libro',
  'Hijo(s)':        'c-biberon',
  'Vacaciones':     'c-palmera',
  'Emprendimiento': 'c-cohete',
  'Natillera':      'c-bolsa',
  'Otra':           'c-otros',
};

/**
 * Silueta que se llena por categoría de meta (DIS.19, item 3 del informe de
 * gráficos). El ícono del sprite dice **qué** persigues; la silueta dice
 * además **cuánto llevas**, porque se llena de abajo hacia arriba como un
 * recipiente. Solo UI, igual que `CATEGORIA_META_ICONO`.
 *
 * Aquí vive el mapeo, no el dibujo: la geometría de cada forma está en
 * `infra/svg.js` (`SILUETAS`), que es su capa. Un símbolo del sprite no sirve
 * como silueta: la mayoría son trazos abiertos, y rellenar por altura un trazo
 * abierto no produce un nivel legible. Estas diez son figuras cerradas
 * derivadas de esos mismos glifos.
 *
 * El inventario es cerrado y cubre `CATEGORIAS_META_USUARIO` completo, así que
 * no hay categoría sin forma: 'Otra' es la caja, un destino legítimo y no un
 * caso de fallo. Las dos categorías que CAT.1c retiró del formulario se
 * resuelven donde la propia taxonomía las mandó: 'Vacaciones' se fusionó con
 * 'Viajes' (avión) y 'Cumpleaños' se fue a Apartados, así que hereda la caja.
 */
export const CATEGORIA_META_SILUETA = {
  'Viajes':         'avion',
  'Cumpleaños':     'caja',
  'Boda':           'anillo',
  'Vivienda':       'hogar',
  'Vehículo':       'carro',
  'Computador':     'computador',
  'Celular':        'telefono',
  'Educación':      'libro',
  'Hijo(s)':        'biberon',
  'Vacaciones':     'avion',
  'Emprendimiento': 'cohete',
  'Natillera':      'caja',
  'Otra':           'caja',
};

/** Frecuencias soportadas en compromisos e ingresos recurrentes. */
export const FRECUENCIAS = [
  'Diario',
  'Semanal',
  'Quincenal',
  'Mensual',
  'Bimestral',
  'Trimestral',
  'Semestral',
  'Anual',
  'Única vez',
];

// ── Grupos financieros y mapeo sección → grupo (ADR 014) ─────────

/**
 * Los tres grupos en que se clasifica el dinero del usuario.
 * El orden refleja la prioridad de cubrimiento: Necesidades primero.
 * Reutilizado por MC.5 (límites de gasto) y MC.6 (distribución inteligente).
 */
export const GRUPOS_FINANCIEROS = ['necesidades', 'estilo-de-vida', 'ahorro'];

/** Etiqueta legible por grupo, para usar en UI. */
export const LABEL_GRUPO_FINANCIERO = {
  'necesidades':    'Necesidades',
  'estilo-de-vida': 'Estilo de vida',
  'ahorro':         'Ahorro',
};

/**
 * Mapeo canónico sección → grupo financiero (ADR 014).
 * Claves: identificadores del dominio en S (en minúsculas).
 *   'agenda'    → compromisos tipo='fijo'
 *   'deudas'    → compromisos tipo='deuda-entidad'|'deuda-personal' (cuota mínima)
 *   'gastos'    → S.gastos (consumo variable)
 *   'apartados' → S.apartados
 *   'metas'     → S.metas
 *   'ahorro'    → S.ahorro (fondo de emergencia + aportes)
 *   'inversion' → S.inversiones
 */
export const GRUPO_POR_SECCION = {
  'agenda':    'necesidades',
  'deudas':    'necesidades',
  'gastos':    'estilo-de-vida',
  'apartados': 'ahorro',
  'metas':     'ahorro',
  'ahorro':    'ahorro',
  'inversion': 'ahorro',
};

/**
 * Devuelve el grupo financiero al que pertenece una sección.
 * @param {string} seccion  Clave de sección (ej. 'gastos', 'agenda', 'deudas').
 * @returns {'necesidades'|'estilo-de-vida'|'ahorro'|null}
 */
export function clasificarSeccionEnGrupo(seccion) {
  return GRUPO_POR_SECCION[seccion] ?? null;
}

/**
 * Valor por defecto de `S.config.accesosInicio` (IN.4a, ADR 028 D2): Mis
 * cuentas, Por pagar y Me deben. Los accesos rápidos de Inicio ya no se
 * pintan (su módulo se retiró en ORD.1), pero el campo sigue en el estado y
 * en la migración v22 a v23 para que los datos guardados no cambien de forma.
 */
export const ACCESOS_INICIO_DEFAULT = ['tesoreria', 'compromisos', 'personales'];

/**
 * Catálogo de novedades por versión (UPD.1). Clave = mismo número que
 * `CACHE_NAME` en `service-worker.js` en el momento del release; no hace
 * falta una entrada por cada bump (la mayoría son invisibles para el
 * usuario), solo cuando vale la pena avisar. Ver runbook "Bump del Service
 * Worker" en `docs/OPERACION.md`.
 *
 * @type {Record<number, { titulo: string, items: string[] }>}
 */
export const NOVEDADES_POR_VERSION = {
  // ADR 130 D3: la primera entrada anuncia la identidad v3 (ADR 127 a 129).
  672: {
    titulo: 'Finko estrena imagen',
    items: [
      'Colores nuevos que salen del logo de Finko, en el tema oscuro y en el claro.',
      'El total de cada sección se lee en una tarjeta con su color.',
      'Tino, el guatín de Finko, te acompaña cuando una sección está vacía y celebra contigo tus logros.',
    ],
  },
  // GAS.5 (ADR 161 a 164): el pedido "Gastos día a día", para quien actualiza.
  764: {
    titulo: 'Tus gastos, más claros',
    items: [
      'Al anotar un gasto eliges en qué fue: Taxi, Almuerzo de trabajo, Domicilio y más.',
      'Si depende del día, Finko te pregunta si fue una necesidad o un deseo, solo para ese gasto.',
      'Ninguna cuenta queda por debajo de $0: si no alcanza, Finko te dice cuánto falta.',
      'En Límites puedes ponerle un máximo a toda la categoría o a cada subcategoría.',
    ],
  },
  // GF.1 (ADR 167): el pedido "Gastos fijos", para quien actualiza.
  768: {
    titulo: 'Tus gastos fijos, más ordenados',
    items: [
      'El monto de un gasto fijo se escribe igual que en tus gastos del día a día.',
      'Categorías nuevas: Medicina prepagada, Seguridad social, Impuestos y Servicio doméstico.',
      'Elige tu empresa: EPM, Enel, Vanti, Claro, Sura, Smart Fit y otras del país.',
      'Mercado y Transporte se anotan en Día a día. "Otros" sirve para lo que no encaja.',
    ],
  },
  // GF.2 (ADR 177): el gasto fijo en cuatro pasos con nombre.
  777: {
    titulo: 'Crear un gasto fijo, paso a paso',
    items: [
      'Cuatro pasos con nombre: cuánto pagas, qué es, cuándo lo pagas y revisar.',
      'Las categorías van por grupos: Casa, Conexión y entretenimiento, Salud y bienestar, y Estudio, banco e impuestos.',
      'La empresa tiene su propia pantalla; si no está, toca "Sin empresa".',
      'Cada cuánto y qué día se eligen juntos, y ves cuándo aparecerá en tu calendario.',
      'Al elegir una opción, Finko te lleva solo al paso siguiente: sin botones de más.',
    ],
  },
  // GAS.7 (ADR 179): Gastos en cuatro pestañas.
  790: {
    titulo: 'Gastos, en cuatro pestañas',
    items: [
      'Día a día, Fijos, Deudas y Límites: lo que pagas cada mes y lo que debes, cada uno en su pestaña.',
      'El mes está en la tarjeta: tócalo y ves lo que gastaste cada mes.',
      'Cada categoría dice cuánto llevas, y un pago vencido te avisa en Día a día.',
      'Cada deuda muestra cuánto te falta, y Límites te dice cuánto te queda.',
    ],
  },
  // NIV.1 (ADR 230 D5): quien ya usaba Finko sigue en Intermedio y se entera
  // aquí de que puede elegir. Quien llega nuevo lo elige al empezar.
  953: {
    titulo: 'Finko a tu medida',
    items: [
      'Elige cómo ver Finko: Principiante, Intermedio o Avanzado. Está en Ajustes, en "Cómo ves Finko".',
      'Intermedio es lo que ya conoces: si te gusta así, no tienes que hacer nada.',
      'En Principiante, Análisis te cuenta tu mes en sencillo: cuánto te entró, cuánto salió, cuánto te queda, en qué se fue y en qué fijarte.',
      'Tus datos son los mismos en los tres y puedes cambiar cuando quieras.',
    ],
  },
};

/**
 * Última versión del catálogo de novedades conocida en este build. Un
 * usuario nuevo (o uno que migra a `config.ultimaVersionVista`, schema v32)
 * arranca "al día" con esto, para no mostrarle de golpe todo el historial.
 * @returns {number}
 */
export function ultimaVersionNovedadesConocida() {
  const claves = Object.keys(NOVEDADES_POR_VERSION).map(Number);
  return claves.length ? Math.max(...claves) : 0;
}
