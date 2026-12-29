/**
 * calculadora.js - las cuentas del teclado de los valores (ADR 387).
 *
 * Puro, sin DOM. `teclado-finko.js` le pasa cada tecla y pinta lo que diga.
 *
 * - Lo escrito es una lista: número, signo, número ("12000", "÷", "3"). El
 *   resultado sale mientras se escribe; no hay tecla "igual".
 * - Primero multiplica y divide, después suma y resta. Sin una coma escrita, el
 *   resultado va en pesos completos; con ella, con dos decimales.
 * - "%" con una operación a medias se aplica de una vez ("80.000 - 10 %"). Sin
 *   ella abre un menú con las cuatro cuentas que más se hacen.
 * - Lo que se guarda es siempre dinero: un porcentaje se lee, no se guarda.
 *
 * @typedef {object} Cuenta
 * @property {string[]} t Lo escrito. Un porcentaje lleva "%" al final ("10%").
 * @property {boolean} pct ¿Los dígitos que siguen son de un porcentaje?
 * @property {string} base "Qué porcentaje es": el valor de antes.
 * @property {boolean} menu ¿Está abierto el menú del %?
 * @property {string} aviso Lo que se dice si la tecla no podía hacer nada.
 */

/** Lo más largo que se deja escribir: $999.999.999.999. */
export const DIGITOS_MAX = 12;

/**
 * Lo que queda escrito al tocar una tecla. Pura.
 *
 * - Un dígito se agrega al final; "000" agrega tres ceros. Un monto no
 *   empieza en cero: "0" y "000" sobre un campo vacío no escriben nada, salvo
 *   con `cero` (`data-con-cero` en el campo: cuánto hay en una cuenta).
 * - "borrar" quita el último carácter.
 * - Con `decimales` (las tasas), "," agrega la coma una sola vez y después de
 *   ella caben hasta `decimales` dígitos; "0,5" sí empieza en cero.
 * - Nunca pasa de `max` dígitos enteros.
 *
 * @param {string} actual Lo escrito: solo dígitos (y una coma, con decimales).
 * @param {string} tecla '0'-'9', '000', ',' o 'borrar'.
 * @param {{ max?: number, decimales?: number, cero?: boolean }} [opciones]
 * @returns {string}
 */
export function aplicarTecla(actual, tecla, { max = DIGITOS_MAX, decimales = 0, cero = false } = {}) {
  const valor = String(actual ?? '');
  if (tecla === 'borrar') return valor.slice(0, -1);

  const [entero, fraccion] = valor.split(',');
  const conComa = valor.includes(',');

  if (tecla === ',') {
    if (!decimales || conComa) return valor;
    return (entero === '' ? '0' : entero) + ',';
  }
  if (!/^(\d|000)$/.test(tecla)) return valor;

  if (conComa) {
    const cabe = decimales - fraccion.length;
    return cabe > 0 ? valor + tecla.slice(0, cabe) : valor;
  }
  if (entero === '' && /^0+$/.test(tecla)) return cero ? '0' : valor;
  const nuevo = entero + tecla;
  return nuevo.length > max ? valor : nuevo;
}

/** Los signos y cómo los dice un lector de pantalla. */
export const SIGNOS = Object.freeze({ '÷': 'Dividir', '×': 'Multiplicar', '−': 'Restar', '+': 'Sumar' });

/** Lo que ofrece el menú del %. `clave`: lo que recibe `escogerPorcentaje`. */
export const MENU_PORCENTAJE = Object.freeze([
  { clave: '×', icono: 'i-percent', titulo: 'Sacar un porcentaje', ejemplo: 'El interés de un préstamo' },
  { clave: 'cual', icono: 'i-trending-up', titulo: 'Qué porcentaje es', ejemplo: 'Lo que ganas o te cobran' },
  { clave: '+', icono: 'i-plus', titulo: 'Sumar un porcentaje', ejemplo: 'La propina' },
  { clave: '−', icono: 'i-menos', titulo: 'Quitar un porcentaje', ejemplo: 'Un descuento' },
]);

/** Números y signos que caben en una sola cuenta: cinco valores. */
const _PARTES_MAX = 9;
const _TOPE = 10 ** DIGITOS_MAX - 1;

const _esSigno = (x) => x in SIGNOS;
const _ultimo = (c) => c.t[c.t.length - 1];
const _num = (s) => Number.parseFloat(String(s).replace(',', '.'));
const _texto = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ','));
const _miles = (s) => {
  if (s.endsWith('%')) return `${_miles(s.slice(0, -1))} %`;
  const [entero, fraccion] = s.split(',');
  return entero.replace(/\B(?=(\d{3})+$)/g, '.') + (fraccion === undefined ? '' : `,${fraccion}`);
};
const _pesos = (n) => `$${_miles(_texto(n))}`;

/** @param {string} [valor] Lo que ya había en el campo, sin puntos. @returns {Cuenta} */
export const nuevaCuenta = (valor = '') => ({ t: [valor], pct: false, base: '', menu: false, aviso: '' });

/** ¿Hay algo más que un número escrito? @param {Cuenta} c */
export const enCuenta = (c) => c.t.length > 1 || c.base !== '' || c.pct || c.menu;

/**
 * El resultado. NaN si divide entre cero.
 * @param {Cuenta} c
 * @returns {number}
 */
export function total(c) {
  let t = c.t.filter(x => x !== '');
  if (_esSigno(t[t.length - 1] ?? '')) t = t.slice(0, -1);
  if (!t.length) return 0;
  // Cada sumando ya trae hechas sus multiplicaciones y divisiones.
  const sumandos = [_num(t[0])];
  for (let i = 1; i < t.length; i += 2) {
    const signo = t[i];
    let n = _num(t[i + 1]);
    if (t[i + 1].endsWith('%')) {
      // Sumar o quitar un porcentaje es sobre lo que va hasta ahí.
      const van = signo === '+' || signo === '−' ? sumandos.reduce((a, b) => a + b, 0) : 1;
      n = (n / 100) * van;
    }
    if (signo === '×') sumandos.push(sumandos.pop() * n);
    else if (signo === '÷') {
      if (!n) return NaN;
      sumandos.push(sumandos.pop() / n);
    } else sumandos.push(signo === '+' ? n : -n);
  }
  let r = sumandos.reduce((a, b) => a + b, 0);
  if (c.base) r = Math.abs(r - _num(c.base));
  const conCentavos = [...c.t, c.base].some(x => x.includes(',') && !x.endsWith('%'));
  return conCentavos ? Math.round(r * 100) / 100 : Math.round(r);
}

/** Por qué no se puede usar el resultado, o ''. @param {Cuenta} c */
export function problema(c) {
  if (!enCuenta(c)) return '';
  const r = total(c);
  if (Number.isNaN(r)) return 'No se puede dividir entre cero';
  if (r < 0) return 'Da menos que cero';
  if (r > _TOPE) return 'Es un valor muy grande';
  return '';
}

/**
 * Lo que queda en el campo, sin puntos: el número tal como se escribe o el
 * resultado. Con un problema, nada: así no se guarda.
 * @param {Cuenta} c
 * @param {{ cero?: boolean }} [opciones] `cero`: el campo acepta $0.
 * @returns {string}
 */
export function valorDe(c, { cero = false } = {}) {
  if (c.base && c.t[0] === '') return c.base;
  if (c.t.length === 1 && !c.base) return c.t[0];
  if (problema(c)) return '';
  const r = total(c);
  return r === 0 && !cero ? '' : _texto(r);
}

/** La cuenta se queda en su resultado. @param {Cuenta} c */
const _cerrada = (c) => nuevaCuenta(_texto(total(c)));

/**
 * Lo que se escoge en el menú del %.
 * @param {Cuenta} c
 * @param {string} clave Una de `MENU_PORCENTAJE`; otra cosa cierra el menú.
 * @returns {Cuenta}
 */
export function escogerPorcentaje(c, clave) {
  if (clave === 'cual') {
    const { t: [base] } = _cerrada(c);
    return { ...nuevaCuenta(), base };
  }
  if (!_esSigno(clave)) return { ...c, menu: false, aviso: '' };
  const n = _cerrada(c);
  return { ...n, t: [...n.t, clave], pct: true };
}

function _teclaPorciento(c) {
  const u = _ultimo(c);
  if (c.base) return c;
  if (c.t.length > 1 && !_esSigno(u)) {
    if (u.endsWith('%')) return { ...c, t: [...c.t.slice(0, -1), u.slice(0, -1)], pct: false };
    return _num(u) < 1000 ? { ...c, t: [...c.t.slice(0, -1), `${u.replace(/,$/, '')}%`], pct: true } : c;
  }
  if (_esSigno(u)) return { ...c, pct: !c.pct };
  return total(c) > 0 ? { ...c, menu: true } : { ...c, aviso: 'Escribe primero el valor' };
}

/** Un dígito, la coma o borrar mientras se escribe un porcentaje. */
function _enPorciento(c, tecla) {
  const u = _ultimo(c);
  const signo = _esSigno(u);
  const n = aplicarTecla(signo ? '' : u.slice(0, -1), tecla, { max: 3, decimales: 2 });
  const antes = signo ? c.t : c.t.slice(0, -1);
  return { ...c, t: n ? [...antes, `${n}%`] : antes };
}

function _borrar(c) {
  const u = _ultimo(c);
  // Sin nada escrito en "¿Y en cuánto quedó?", vuelve el valor de antes.
  if (c.base && c.t.length === 1 && u === '') return nuevaCuenta(c.base);
  const t = c.t.slice(0, -1);
  const queda = _esSigno(u) ? '' : u.slice(0, -1);
  if (queda && queda !== '-') t.push(queda);
  return { ...c, t: t.length ? t : [''], pct: false };
}

/**
 * Lo que queda al tocar una tecla.
 * @param {Cuenta} c
 * @param {string} tecla '0'-'9', '000', ',', 'borrar', '%' o un signo.
 * @param {{ cero?: boolean }} [opciones] `cero`: el valor puede ser $0.
 * @returns {Cuenta}
 */
export function teclear(c, tecla, { cero = false } = {}) {
  c = { ...c, menu: false, aviso: '' };
  if (tecla === '%') return _teclaPorciento(c);
  const u = _ultimo(c);
  if (_esSigno(tecla)) {
    // Con un "qué porcentaje es" ya resuelto, se sigue desde su resultado.
    if (c.base) return total(c) > 0 && c.t[0] !== '' ? teclear(_cerrada(c), tecla) : c;
    if (u === '') return { ...c, aviso: 'Escribe primero el valor' };
    const sinComa = [...c.t.slice(0, -1), u.replace(/,$/, '')];
    if (_esSigno(u)) return { ...c, t: [...c.t.slice(0, -1), tecla], pct: false };
    return { ...c, t: c.t.length < _PARTES_MAX ? [...sinComa, tecla] : sinComa, pct: false };
  }
  if (c.pct && (tecla !== 'borrar' || u.endsWith('%'))) return _enPorciento(c, tecla);
  if (tecla === 'borrar') return _borrar(c);
  const signo = _esSigno(u);
  const n = aplicarTecla(signo ? '' : u, tecla, { decimales: 2, cero: cero || c.t.length > 1 }).replace(/^0+(?=\d)/, '');
  if (signo) return n ? { ...c, t: [...c.t, n] } : c;
  return { ...c, t: [...c.t.slice(0, -1), n] };
}

const _LARGO_MAX = 22;
/** Una cuenta larga muestra su final: es lo que se está escribiendo. */
function _corta(s) {
  if (s.length <= _LARGO_MAX) return s;
  const fin = s.slice(2 - _LARGO_MAX);
  return `… ${fin.slice(fin.indexOf(' ') + 1)}`;
}
const _juntas = (t) => t.map(x => (_esSigno(x) ? ` ${x} ` : _miles(x))).join('').trim();

/**
 * Lo que se lee debajo de la cifra. Sin una cuenta, todo vacío.
 * @param {Cuenta} c
 * @returns {{ mal: string, pide: string, cuenta: string, dato: string, notas: string[] }}
 *   `mal`: por qué no sirve. `pide`: lo que sigue. `cuenta`: la operación.
 *   `dato`: "25 % más". `notas`: el valor con el porcentaje sumado y restado.
 */
export function leerCuenta(c) {
  const nada = { mal: '', pide: '', cuenta: '', dato: '', notas: [] };
  if (c.aviso) return { ...nada, pide: c.aviso };
  if (c.menu) return { ...nada, pide: '¿Qué quieres saber?' };
  if (!enCuenta(c)) return nada;
  const mal = problema(c);
  if (mal) return { ...nada, mal };
  const u = _ultimo(c);
  if (c.base) {
    if (u === '') return { ...nada, pide: '¿Y en cuánto quedó?' };
    const antes = _num(c.base);
    const ahora = _num(c.t[0]);
    const cuanto = _miles(String(Math.round((Math.abs(ahora - antes) / antes) * 1000) / 10).replace('.', ','));
    return {
      ...nada,
      cuenta: _corta(`De ${_miles(c.base)} a ${_miles(c.t[0])}`),
      dato: ahora === antes ? 'Quedó igual' : `${cuanto} % ${ahora > antes ? 'más' : 'menos'}`,
    };
  }
  if (c.pct && _esSigno(u)) {
    return { ...nada, pide: u === '+' ? '¿Cuánto por ciento sumas?' : u === '−' ? '¿Cuánto por ciento quitas?' : '¿Qué porcentaje?' };
  }
  // "3 % de 500.000" se lee como se dice, no "500.000 × 3 %".
  if (c.t[1] === '×' && c.t[2]?.endsWith('%')) {
    const valor = _num(c.t[0]);
    const r = total(c);
    return {
      ...nada,
      cuenta: _corta(`${_miles(c.t[2])} de ${_miles(c.t[0])}${c.t.length > 3 ? ` ${_juntas(c.t.slice(3))}` : ''}`),
      notas: c.t.length === 3 ? [`Sumado, ${_pesos(valor + r)}`, ...(r <= valor ? [`Restado, ${_pesos(valor - r)}`] : [])] : [],
    };
  }
  return { ...nada, cuenta: _corta(_juntas(c.t)) };
}
