/**
 * marcas.js - resolución de identidad de marca por nombre libre (ADR 025 D4).
 *
 * `resolverMarca(texto)` busca una marca conocida dentro de un texto escrito
 * por el usuario (nombre de un gasto fijo, una suscripción o una deuda)
 * comparando aliases normalizados por palabra o frase completa:
 * "Netflix Premium" resuelve a Netflix, pero "clarooscuro" NO resuelve a
 * Claro (sin substring agresivo: los falsos positivos se evitan con aliases
 * conservadores, ADR 025 "Consecuencias").
 *
 * Busca primero en MARCAS (marcas globales) y después en BANCOS_CO (solo
 * bancos y billeteras: una deuda "Tarjeta Bancolombia" hereda la identidad
 * del banco; Efectivo y Otro quedan fuera porque "otro" es palabra común).
 * Sin match devuelve null y el consumidor cae a su ícono de categoría o de
 * tipo: el fallback automático de la ADR.
 *
 * `tejaMarca(entrada)` renderiza la teja (ADR 025 D1): glifo oficial del
 * sprite o iniciales, sobre el color de la marca. `bancoAvatar()` de
 * bancos.js delega aquí para que exista un solo render de teja.
 *
 * `marcasDeCategoriaAgenda(categoria)` y `marcaPorId(id)` (SUS.1a, ADR 146 D3)
 * son la lectura por selección del ADR 029 D2: qué plataformas ofrece una
 * categoría de gasto fijo y cuál es la que un registro guardó en `marcaId`.
 * Leen el catálogo con la forma de dos niveles del ADR 064.
 *
 * Capa infra: importa de core y de sus hermanas `taxonomia.js` y `tonos.js`. Sin DOM, sin estado.
 */

import { MARCAS, BANCOS_CO, TAGS_CATEGORIA_AGENDA } from '../core/constants.js';
import { hijosDeCategoria, hijoPorId } from './taxonomia.js';
import { blancoSeLee, tonosDeMarca, tonosDeTarjeta } from './tonos.js';

/**
 * Normaliza un texto libre para el match por alias: minúsculas, sin tildes
 * ni diacríticos, y todo lo que no sea letra o dígito colapsa a un espacio
 * ("Disney+ Premium" → "disney premium").
 *
 * @param {string} texto
 * @returns {string}
 */
export function normalizarAlias(texto) {
  return String(texto ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Candidatos de resolución precomputados al cargar el módulo: primero las
 * marcas globales (en su orden de catálogo: la primera que matchee gana),
 * después bancos y billeteras con su id normalizado como alias implícito.
 * Todos comparten la forma de teja { nombre, color, texto, iniciales, simbolo? }.
 */
const _CANDIDATOS = [
  ...MARCAS.map(m => ({ aliases: m.aliases, marca: m })),
  ...BANCOS_CO
    .filter(b => b.clase === 'banco' || b.clase === 'billetera')
    .map(b => ({
      aliases: [normalizarAlias(b.id), ...(b.aliases ?? [])],
      marca: b,
    })),
];

/**
 * Resuelve la marca mencionada en un texto libre, o null si no hay match.
 *
 * @param {string} texto - nombre escrito por el usuario (descripción, nota).
 * @returns {{ nombre?: string, id?: string, color: string, texto: string,
 *             iniciales: string, simbolo?: string } | null}
 */
export function resolverMarca(texto) {
  const t = ` ${normalizarAlias(texto)} `;
  if (t.trim() === '') return null;

  for (const c of _CANDIDATOS) {
    for (const alias of c.aliases) {
      if (t.includes(` ${alias} `)) return c.marca;
    }
  }
  return null;
}

/** Lo que se dice alrededor de un servicio y no es su nombre: "la suscripción de Max". */
const _DE_RELLENO = /^(?:(?:suscripcion|plan|mensualidad|servicio|app|el|la|a|al|de|del) )+/;

/** De cuál plan se habla: el servicio es el mismo, pero el nombre lo dice. */
const _DEL_PLAN = /(?: (?:premium|familiar|individual|mensual|anual|estandar|basico))+$/;

/**
 * El servicio que un nombre completo dice, con su nombre corto o mal escrito
 * (ADR 291): "Win+" es Win+ Fútbol y "prime", Prime Video. "Netflix con mi
 * hermana" dice más que el servicio: null.
 *
 * @param {string} nombre
 * @param {{ fijo?: boolean }} [opciones] `fijo`: es el nombre de un gasto
 *   fijo. Ahí "Max" es HBO Max; en un gasto suelto puede ser el perro.
 * @returns {(typeof MARCAS)[number] | null}
 */
export function servicioPorNombre(nombre, { fijo = false } = {}) {
  const n = normalizarAlias(nombre).replace(_DE_RELLENO, '').replace(_DEL_PLAN, '');
  if (!n) return null;
  return MARCAS.find(m => normalizarAlias(m.nombre) === n || m.aliases.includes(n) || (fijo && m.aSolas?.includes(n))) ?? null;
}

/** Los que dicen algo que el nombre de la empresa no dice: se quedan como se escribieron. */
const _DICE_MAS = new Set(['game pass', 'gamepass', 'ps plus', 'playstation plus', 'rappipro', 'directv go', 'dgo', 'anthropic', 'openai', 'codensa', 'liberty seguros']);

/**
 * El nombre completo de lo que se escribió corto: "prime" da "Prime Video".
 * Lo que no es solo un servicio vuelve igual.
 *
 * @param {string} nombre
 * @param {{ fijo?: boolean }} [opciones] Como en `servicioPorNombre`.
 * @returns {string}
 */
export function nombreDelServicio(nombre, opciones) {
  const n = normalizarAlias(nombre);
  if (_DICE_MAS.has(n) || _DEL_PLAN.test(n)) return nombre;
  return servicioPorNombre(nombre, opciones)?.nombre ?? nombre;
}

/**
 * Plataformas que ofrece una categoría de gasto fijo, en el orden de sus tags
 * (`TAGS_CATEGORIA_AGENDA`) y, dentro de cada tag, en el del catálogo. Una
 * marca con dos tags de la misma categoría sale una sola vez. Categoría sin
 * tags: arreglo vacío, el formulario no muestra selector.
 *
 * @param {string} categoria - categoría de `CATEGORIAS_AGENDA` ("Streaming").
 * @returns {typeof MARCAS}
 */
export function marcasDeCategoriaAgenda(categoria) {
  const tags = TAGS_CATEGORIA_AGENDA[categoria] ?? [];
  const vistas = new Set();
  const marcas = [];
  for (const tag of tags) {
    for (const m of hijosDeCategoria(MARCAS, tag)) {
      if (vistas.has(m.id)) continue;
      vistas.add(m.id);
      marcas.push(m);
    }
  }
  return marcas;
}

/**
 * La marca guardada en un `marcaId`, o null si el id ya no está en el
 * catálogo (el consumidor cae a la resolución por texto).
 *
 * @param {string|null|undefined} id
 * @returns {(typeof MARCAS)[number] | null}
 */
export function marcaPorId(id) {
  return hijoPorId(MARCAS, id);
}

/**
 * ¿La marca pertenece a esta categoría de gasto fijo? Es la validación de
 * `marcaId` al guardar (ADR 146 D4): una plataforma de música no queda
 * colgada de un fijo de Telefonía si el usuario cambió de categoría.
 *
 * @param {string|null|undefined} id
 * @param {string} categoria
 * @returns {boolean}
 */
export function marcaEnCategoriaAgenda(id, categoria) {
  return !!id && marcasDeCategoriaAgenda(categoria).some(m => m.id === id);
}

/** El fondo de una marca, para CSS: su degradado si lo tiene, o su color. */
export const fondoDeMarca = (marca) => (marca?.fondo ? `linear-gradient(${marca.fondo}) border-box` : marca?.color ?? '#6B7280');

/**
 * Los colores de la tarjeta de una marca, para el `style` de la que los usa
 * (ADR 372, `styles/tarjetas-de-banco.css`). Sin marca, el azul de Mis cuentas.
 * @param {{ color: string, texto?: string } | null} marca
 */
export function coloresDeTarjeta(marca) {
  const { color, texto: letra = '#ffffff' } = marca ?? { color: '#2f55c8' };
  const t = tonosDeTarjeta(color, letra);
  return `--tj-letra:${letra};--tj-alto:${t.alto};--tj-bajo:${t.bajo};--tj-luz:${t.luz};--tj-franja:${t.franja}`;
}

/** Los tonos de cada color, para CSS. Se calculan una vez: en una lista se repiten. */
const _TONOS = new Map();
export function tonosDelColor(color) {
  if (!_TONOS.has(color)) {
    const t = tonosDeMarca(color);
    _TONOS.set(color, `--marca-color:${t.color};--marca-luz:${t.luz};--marca-base:${t.base};--marca-hondo:${t.hondo}${blancoSeLee(t.base) ? ';--marca-letra:#ffffff' : ''}`);
  }
  return _TONOS.get(color);
}

/**
 * Cuánto se achica cada logo en el teléfono para que todos se vean del mismo tamaño
 * (ADR 356): cuenta lo que mide el dibujo y también cuánto pinta, porque uno macizo se
 * ve más grande que uno de línea. Cómo se saca: README de assets/svg, sección 6. Lo que
 * no está acá va en 0,74, la de un logo cuadrado. Duolingo llena el cuadro.
 */
const _ESCALA = {
  'b-applemusic': 0.63, 'b-netflix': 0.66, 'b-banco-occidente': 0.67, 'b-platzi': 0.69,
  'b-scotiabank-colpatria': 0.69, 'b-hbomax': 0.7, 'b-nubank': 0.7, 'b-directv': 0.71, 'b-apple': 0.72,
  'b-mcafee': 0.72, 'b-paypal': 0.72, 'b-google': 0.73, 'b-av-villas': 0.75, 'b-bancolombia': 0.75,
  'b-crunchyroll': 0.75, 'b-deezer': 0.75, 'b-etb': 0.75, 'b-microsoft365': 0.75, 'b-movistar': 0.75,
  'b-nequi': 0.75, 'b-xbox': 0.75, 'b-banco-popular': 0.76, 'b-spotify': 0.76, 'b-amazonmusic': 0.77,
  'b-appletv': 0.77, 'b-bbva': 0.77, 'b-claro': 0.77, 'b-davivienda': 0.77, 'b-disneyplus': 0.77,
  'b-epm': 0.77, 'b-icloud': 0.77, 'b-movilexito': 0.77, 'b-paramountplus': 0.77, 'b-uber': 0.77,
  'b-vix': 0.77, 'b-winfutbol': 0.77, 'b-starlink': 0.78, 'b-daviplata': 0.79, 'b-gemini': 0.79,
  'b-playstation': 0.79, 'b-youtube': 0.79, 'b-mercadopago': 0.8, 'b-tigo': 0.82, 'b-virginmobile': 0.83,
  'b-duolingo': 1,
};

/**
 * Los que pesan más de un lado se corren hasta que se ven en el centro (ADR 311): `x y`, en
 * partes del cuadro. La nota de Apple Music, por ejemplo, tiene la bandera a la derecha.
 */
const _CORRIDO = {
  'b-applemusic': '-3% 0', 'b-nequi': '-4.9% 0', 'b-starlink': '3.5% 0', 'b-apple': '0 -3.8%',
  'b-icloud': '0 -2.7%', 'b-playstation': '0 -2.7%', 'b-deezer': '0 4%', 'b-banco-popular': '0 2.6%',
};

/**
 * Devuelve el HTML de la teja de marca (ADR 025 D1): el glifo oficial del
 * sprite si la entrada tiene `simbolo`, o sus iniciales como fallback,
 * siempre sobre el color de la marca. Con entrada null devuelve la teja
 * genérica gris con "?".
 *
 * La clase es `.bank-avatar` (la teja de marca ES el avatar evolucionado de
 * MK.1): todo el CSS y los consumidores existentes siguen válidos.
 *
 * @param {{ color: string, texto: string, iniciales?: string, simbolo?: string } | null} marca
 * @returns {string} HTML del span `.bank-avatar`.
 */
export function tejaMarca(marca) {
  const color = marca?.color ?? '#6B7280';
  const texto = marca?.texto ?? '#ffffff';

  // BR.7: un logo de marca (`b-*`) llena la teja: su retícula de 24 es la
  // teja (README de assets/svg, sección 6). En el teléfono se achica según su
  // forma. Un ícono de Finko (`i-*`, ej. Efectivo) conserva su margen.
  const esLogo = marca?.simbolo?.startsWith('b-');
  const medida = [['escala', _ESCALA[marca?.simbolo]], ['corrido', _CORRIDO[marca?.simbolo]]]
    .filter(([, valor]) => valor).map(([cual, valor]) => `--fk-logo-${cual}:${valor}`).join(';');
  const contenido = marca?.simbolo
    ? `<svg class="icon bank-avatar__glifo${esLogo ? ' bank-avatar__glifo--logo' : ''}"${medida ? ` style="${medida}"` : ''}><use href="#${marca.simbolo}"/></svg>`
    : (marca?.iniciales ?? '?');

  // Un cuadro blanco lleva un borde fino: si no, se pierde en el tema claro.
  return `<span class="bank-avatar${color.toLowerCase() === '#ffffff' ? ' bank-avatar--claro' : ''}"
               style="background:${fondoDeMarca(marca)};color:var(--fk-logo-letra,${texto});${tonosDelColor(color)}"
               aria-hidden="true">${contenido}</span>`;
}
