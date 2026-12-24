/**
 * guardado-en.js - "¿Dónde lo guardas?" (AH.9, ADR 174 D2 a D4; GUA.1,
 * ADR 217).
 *
 * La meta, la reserva y el fondo pueden decir en qué cuenta están, si ese
 * dinero está en el saldo disponible o separado, en qué espacio de la
 * entidad (el Bolsillo de Nequi, la Cajita de Nu) y el nombre que la persona
 * le puso ("Viaje a Cartagena"). Es solo referencia: ningún cálculo de
 * saldo, patrimonio ni distribución lee `guardadoEn`. Sin migración: un dato
 * viejo (`{ cuentaId, bolsillo }`) se lee con `normalizarGuardadoEn`; si la
 * cuenta se elimina o se desactiva, el dato se ignora.
 *
 * Vive en infra porque lo usan cuatro dominios (metas, apartados, ahorro y
 * Mis cuentas) y ninguno importa a otro (ADN 10).
 *
 * El campo de los formularios son cuatro bloques `data-opcional` dentro de
 * `[data-guardado-grupo]`: la cuenta ("Dónde lo guardas", el que tiene fila
 * en el resumen) y tres pasos sin fila propia (saldo o separado, el espacio y
 * el nombre). En el teléfono el motor de preguntas los pregunta de a uno
 * (`data-sigue-a`, ADR 217 D2); en escritorio se ven juntos y cada uno
 * aparece cuando hace falta.
 */

import { esc } from './utils.js';
import { renderSelectorCuenta } from './cuenta-helper.js';
import { bancoAvatar, bancoClase } from './bancos.js';
import { ESPACIOS_AHORRO } from '../core/constants.js';

/** Largo máximo del nombre que la persona le puso a su espacio. */
export const BOLSILLO_MAX = 40;

/** ADR 217 D1: dónde está el dinero dentro de la cuenta. */
export const LUGARES_GUARDADO = ['disponible', 'separado'];

/** Los ids de todos los espacios del catálogo. */
const _IDS_ESPACIO = new Set(Object.values(ESPACIOS_AHORRO).flat().map(e => e.id));

/** Cómo se dice la entidad cuando se habla de su app ("tu app de Nu"). */
const _NOMBRE_APP = { Nubank: 'Nu' };

/**
 * @typedef {{ cuentaId: string, lugar: 'disponible'|'separado'|null,
 *             espacio: string|null, bolsillo: string|null }} GuardadoEn
 *   `bolsillo` es el nombre que la persona le puso a su espacio (el campo
 *   conserva su nombre de AH.9); solo existe si el dinero está separado.
 */

// ── EL CATÁLOGO ──────────────────────────────────────────────────

/**
 * Los espacios de ahorro de una entidad (ADR 217 D3). [] sin catálogo
 * confirmado.
 * @param {string} bancoId - `cuenta.banco`
 * @returns {Array<{ id: string, nombre: string, art: string, icono: string, desc: string, chip?: string }>}
 */
export function espaciosDeEntidad(bancoId) {
  return ESPACIOS_AHORRO[bancoId] ?? [];
}

/**
 * Un espacio del catálogo, solo si es de esa entidad.
 * @param {string} bancoId
 * @param {string|null|undefined} espacioId
 * @returns {object|null}
 */
export function espacioDeEntidad(bancoId, espacioId) {
  if (!espacioId) return null;
  return espaciosDeEntidad(bancoId).find(e => e.id === espacioId) ?? null;
}

/**
 * El espacio de lo guardado: el elegido, si es de esa entidad; separado en
 * una entidad de un solo espacio, ese (la Cajita de Nu: no hay otro).
 * @param {{ banco?: string }|null} cuenta
 * @param {{ lugar?: string|null, espacio?: string|null }|null} g
 * @returns {object|null}
 */
function _espacioGuardado(cuenta, g) {
  if (g?.lugar !== 'separado') return null;
  const lista = espaciosDeEntidad(cuenta?.banco);
  return lista.find(e => e.id === g.espacio) ?? (lista.length === 1 ? lista[0] : null);
}

/** ¿La cuenta es efectivo? No tiene saldo de banco ni espacios. */
function _esEfectivo(cuenta) {
  return Boolean(cuenta) && bancoClase(cuenta.banco) === 'efectivo';
}

/**
 * Cómo se llama la app donde la persona ve ese dinero: la entidad ("Nequi",
 * "Nu"); con "Otro", el nombre de su cuenta.
 * @param {{ banco?: string, nombre?: string }} cuenta
 * @returns {string}
 */
export function nombreApp(cuenta) {
  const banco = cuenta?.banco ?? '';
  if (!banco || banco === 'Otro' || bancoClase(banco) === 'otro') return cuenta?.nombre ?? '';
  return _NOMBRE_APP[banco] ?? banco;
}

// ── LEER Y VALIDAR ───────────────────────────────────────────────

/**
 * Lee "¿Dónde lo guardas?" de los datos crudos de un formulario
 * (`guardadoCuentaId`, `guardadoLugar`, `guardadoEspacio`,
 * `guardadoBolsillo`). `null` sin cuenta. El espacio y el nombre solo valen
 * si el dinero está separado; "No lo veo aquí" (`otro`) no es un espacio.
 * @param {Record<string, unknown>} datos
 * @returns {GuardadoEn|null}
 */
export function leerGuardadoEn(datos) {
  const cuentaId = String(datos?.guardadoCuentaId ?? '').trim();
  if (!cuentaId) return null;
  const lugar = LUGARES_GUARDADO.includes(datos?.guardadoLugar) ? datos.guardadoLugar : null;
  const separado = lugar === 'separado';
  const espacio = String(datos?.guardadoEspacio ?? '').trim();
  const bolsillo = String(datos?.guardadoBolsillo ?? '').trim().slice(0, BOLSILLO_MAX);
  return {
    cuentaId,
    lugar,
    espacio: separado && _IDS_ESPACIO.has(espacio) ? espacio : null,
    bolsillo: separado && bolsillo ? bolsillo : null,
  };
}

/**
 * Un `guardadoEn` ya guardado, con la forma de hoy. El de AH.9 no tenía
 * `lugar`: con nombre de bolsillo estaba separado; sin él no se sabe.
 * @param {object|null|undefined} g
 * @returns {GuardadoEn|null}
 */
export function normalizarGuardadoEn(g) {
  if (!g?.cuentaId) return null;
  const bolsillo = String(g.bolsillo ?? '').trim().slice(0, BOLSILLO_MAX) || null;
  const lugar = LUGARES_GUARDADO.includes(g.lugar) ? g.lugar : (bolsillo ? 'separado' : null);
  const separado = lugar === 'separado';
  return {
    cuentaId: g.cuentaId,
    lugar,
    espacio: separado && _IDS_ESPACIO.has(g.espacio) ? g.espacio : null,
    bolsillo: separado ? bolsillo : null,
  };
}

/**
 * Lo que falla en "¿Dónde lo guardas?": una cuenta que ya no está activa o un
 * nombre demasiado largo. Vacío no es error (es opcional).
 * @param {Record<string, unknown>} datos
 * @param {Array} cuentas - S.cuentas
 * @returns {string[]}
 */
export function validarGuardadoEn(datos, cuentas) {
  const errores = [];
  const cuentaId = String(datos?.guardadoCuentaId ?? '').trim();
  if (cuentaId && !(cuentas ?? []).some(c => c?.id === cuentaId && c.activa !== false)) {
    errores.push('Esa cuenta ya no está activa: elige otra o deja el campo vacío.');
  }
  if (String(datos?.guardadoBolsillo ?? '').trim().length > BOLSILLO_MAX) {
    errores.push(`El nombre puede tener hasta ${BOLSILLO_MAX} letras.`);
  }
  return errores;
}

// ── DECIRLO ──────────────────────────────────────────────────────

/**
 * La cuenta donde está guardado, si sigue activa.
 * @param {GuardadoEn|null|undefined} guardadoEn
 * @param {Array} cuentas
 * @returns {object|null}
 */
export function cuentaDeGuardado(guardadoEn, cuentas) {
  if (!guardadoEn?.cuentaId) return null;
  return (cuentas ?? []).find(c => c?.id === guardadoEn.cuentaId && c.activa !== false) ?? null;
}

/**
 * Lo que dice "Guardado en" (ADR 217 D5): el valor ("Nequi · Bolsillo"), lo
 * de debajo ("«Viaje a Cartagena»" o "En el saldo disponible"), cómo
 * encontrarlo en la app y todo en una línea. El espacio se dice con el
 * nombre de su entidad; uno de otra entidad no se dice.
 * @param {object} cuenta - la cuenta (activa) donde está
 * @param {GuardadoEn|null} g - ya normalizado
 * @returns {{ valor: string, sub: string, nota: string, linea: string }}
 */
function _decir(cuenta, g) {
  const valor0 = cuenta.nombre ?? '';
  if (_esEfectivo(cuenta) || !g?.lugar) return { valor: valor0, sub: '', nota: '', linea: valor0 };
  const app = nombreApp(cuenta);
  if (g.lugar === 'disponible') {
    return {
      valor: valor0,
      sub: 'En el saldo disponible',
      nota: `En tu app lo verás dentro del saldo de ${app}.`,
      linea: `${valor0} · en el saldo disponible`,
    };
  }
  const esp = _espacioGuardado(cuenta, g);
  const valor = esp ? `${valor0} · ${esp.nombre}` : `${valor0} · Separado`;
  const sub = g.bolsillo ? `«${g.bolsillo}»` : '';
  return {
    valor,
    sub,
    nota: esp ? `En tu app lo verás aparte, en tu ${esp.nombre}.` : 'En tu app lo verás aparte del saldo.',
    linea: sub ? `${valor} ${sub}` : valor,
  };
}

/**
 * "Guardado en": qué decir de una meta, una reserva o el fondo. `null` si no
 * hay dato o la cuenta ya no está.
 * @param {object|null|undefined} guardadoEn
 * @param {Array} cuentas
 * @returns {{ cuenta: object, valor: string, sub: string, nota: string, linea: string }|null}
 */
export function textoGuardado(guardadoEn, cuentas) {
  const g = normalizarGuardadoEn(guardadoEn);
  const cuenta = cuentaDeGuardado(g, cuentas);
  return cuenta ? { cuenta, ..._decir(cuenta, g) } : null;
}

/**
 * "Nequi · Bolsillo «Viaje»", "Nequi · en el saldo disponible" o "Nequi";
 * '' si no hay dato o la cuenta ya no está.
 * @param {object|null|undefined} guardadoEn
 * @param {Array} cuentas
 * @returns {string}
 */
export function lugarGuardado(guardadoEn, cuentas) {
  return textoGuardado(guardadoEn, cuentas)?.linea ?? '';
}

/**
 * Lo que dice "Guardado aquí" en la hoja de la cuenta, sin la cuenta:
 * "Bolsillo «Viaje»", "separado «Viaje»", "en el saldo disponible" o ''.
 * @param {object|null|undefined} guardadoEn
 * @param {object|null} cuenta
 * @returns {string}
 */
export function espacioEnPalabras(guardadoEn, cuenta) {
  const g = normalizarGuardadoEn(guardadoEn);
  if (!g || !cuenta || _esEfectivo(cuenta)) return '';
  if (g.lugar === 'disponible') return 'en el saldo disponible';
  if (g.lugar !== 'separado') return '';
  const esp = _espacioGuardado(cuenta, g);
  const nombre = g.bolsillo ? `«${g.bolsillo}»` : '';
  if (esp) return [esp.nombre, nombre].filter(Boolean).join(' ');
  return nombre ? `separado ${nombre}` : 'separado';
}

/**
 * Las metas, reservas y el fondo que dicen estar en una cuenta (ADR 174 D3).
 * @param {string} cuentaId
 * @param {{ metas?: Array, apartados?: Array, ahorro?: object }} estado
 * @returns {{ bolsas: Array<{ tipo: 'meta'|'reserva', nombre: string, guardadoEn: GuardadoEn, monto: number }>,
 *             fondo: { guardadoEn: GuardadoEn, monto: number }|null }}
 */
export function guardadoEnCuenta(cuentaId, { metas, apartados, ahorro } = {}) {
  // La meta o la reserva ya usada no guarda nada (ADR 295 D1).
  const aqui = (x) => x?.guardadoEn?.cuentaId === cuentaId && !x.usadaEl;
  const bolsas = [
    ...(metas ?? []).filter(aqui).map(m => ({ tipo: 'meta', nombre: m.nombre, guardadoEn: normalizarGuardadoEn(m.guardadoEn), monto: Number(m.montoActual) || 0 })),
    ...(apartados ?? []).filter(aqui).map(a => ({ tipo: 'reserva', nombre: a.nombre, guardadoEn: normalizarGuardadoEn(a.guardadoEn), monto: Number(a.montoActual) || 0 })),
  ];
  const f = ahorro?.fondoEmergencia;
  const montoFondo = (Number(f?.montoActual) || 0)
    + (Array.isArray(ahorro?.aportes) ? ahorro.aportes.reduce((s, a) => s + (Number(a?.monto) || 0), 0) : 0);
  const fondo = f?.activo && aqui(f) ? { guardadoEn: normalizarGuardadoEn(f.guardadoEn), monto: montoFondo } : null;
  return { bolsas, fondo };
}

// ── EL CAMPO DEL FORMULARIO ──────────────────────────────────────

/** Los dibujos de cada espacio (ADR 217 D4), del trazo de Finko. */
const _DIBUJO_ESPACIO = {
  bolsillo: '<path d="M5 5h14v6a7 7 0 0 1-14 0z"/><path d="M8.5 9.5c1 .9 2.2 1.3 3.5 1.3s2.5-.4 3.5-1.3"/>',
  interesante: '<path d="M3.5 6h11v4.5a5.5 5.5 0 0 1-11 0z"/><path d="M14.5 19.5l6-6M16 13.5h4.5V18"/>',
  meta: '<path d="M6 21V4M6 4h11l-2 4 2 4H6"/>',
  colchon: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5M12 14.5v2.5"/>',
  cajita: '<path d="M4 8l8-4 8 4v8.5l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8.5"/>',
};

const _svgEspacio = (icono) => `<svg class="guardado-esp__svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${_DIBUJO_ESPACIO[icono] ?? _DIBUJO_ESPACIO.bolsillo}</svg>`;

/**
 * Los dibujos de "¿Dónde tienes ese dinero?" (ADR 217 D4): la misma cuenta
 * con la plata junta o con un compartimento aparte.
 */
const _DIBUJO_LUGAR = {
  disponible: `<svg class="guardado-lugar__svg" viewBox="0 0 56 40" aria-hidden="true" focusable="false"><rect class="guardado-lugar__cuenta guardado-lugar__cuenta--llena" x="3" y="5" width="50" height="30" rx="7"/><circle class="guardado-lugar__moneda" cx="18" cy="21" r="6"/><circle class="guardado-lugar__moneda" cx="29" cy="18" r="6"/><circle class="guardado-lugar__moneda" cx="40" cy="22" r="6"/></svg>`,
  separado: `<svg class="guardado-lugar__svg" viewBox="0 0 56 40" aria-hidden="true" focusable="false"><rect class="guardado-lugar__cuenta" x="3" y="5" width="50" height="30" rx="7"/><circle class="guardado-lugar__moneda" cx="14.5" cy="20" r="5.5"/><rect class="guardado-lugar__aparte" x="26" y="10" width="22" height="20" rx="5"/><circle class="guardado-lugar__moneda guardado-lugar__moneda--chica" cx="33" cy="22.5" r="4.5"/><circle class="guardado-lugar__moneda guardado-lugar__moneda--chica" cx="41" cy="17.5" r="4.5"/></svg>`,
};

const _MARCA = '<span class="guardado-marca" aria-hidden="true"><svg class="icon" aria-hidden="true" focusable="false"><use href="#i-check"/></svg></span>';

/** Una fila de la lista de espacios de la entidad. */
const _htmlEspacio = (e, marcada) => `
          <label class="guardado-esp__op">
            <input type="radio" name="guardadoEspacio" value="${esc(e.id)}" class="sr-only"${marcada ? ' checked' : ''} />
            <span class="guardado-esp__ico" aria-hidden="true">${_svgEspacio(e.icono)}</span>
            <span class="guardado-esp__txt">
              <span class="guardado-esp__t"><span class="guardado-esp__n">${esc(e.nombre)}</span>${e.chip ? `<span class="guardado-esp__chip">${esc(e.chip)}</span>` : ''}</span>
              <span class="guardado-esp__s">${esc(e.desc)}</span>
            </span>
            ${_MARCA}
          </label>`;

/**
 * La línea "Guardado en" que crece paso a paso arriba de cada pantalla
 * (ADR 217 D2): la cuenta, saldo o separado, el espacio y el nombre. La
 * pieza de la pantalla a la vista se marca; las de antes se tocan para
 * volver a su pregunta (en el papel no hay Atrás). Las que faltan no se ven.
 * @param {'lugar'|'espacio'|'nombre'} paso - la pantalla de esta línea
 * @param {{ cuenta: object|null, lugar: string|null, nombre: string }} estado
 * @param {ReturnType<typeof _vista>} v
 * @returns {string}
 */
function _htmlCamino(paso, { cuenta, lugar, nombre }, v) {
  if (!cuenta) return '';
  const ahora = (t) => `<span class="guardado-camino__pieza guardado-camino__pieza--ahora" aria-current="step">${esc(t)}</span>`;
  const hecha = (ir, t, que) => `<button type="button" class="guardado-camino__btn" data-preguntas-ir="${ir}" aria-label="${esc(`Cambiar ${que}: ${t}`)}"><span class="guardado-camino__pieza">${esc(t)}</span></button>`;
  const sep = '<span class="guardado-camino__sep" aria-hidden="true">›</span>';
  const piezas = [];
  const rotuloLugar = lugar === 'disponible' ? 'En el saldo disponible' : (lugar === 'separado' ? 'Separado para ahorrar' : '');
  if (paso === 'lugar') piezas.push(ahora(rotuloLugar || '¿Saldo o separado?'));
  else if (rotuloLugar) piezas.push(hecha('guardadoLugar', rotuloLugar, 'dónde tienes ese dinero'));
  if (paso === 'espacio') piezas.push(ahora(v.esp?.nombre ?? 'Espacio'));
  else if (paso === 'nombre' && v.esp) piezas.push(v.lista.length > 1 ? hecha('guardadoEspacio', v.esp.nombre, 'el espacio') : `<span class="guardado-camino__pieza">${esc(v.esp.nombre)}</span>`);
  if (paso === 'nombre') piezas.push(ahora(nombre ? `«${nombre}»` : 'Nombre'));
  return `<button type="button" class="guardado-camino__cuenta" data-preguntas-ir="guardado" aria-label="${esc(`Cambiar la cuenta: ${cuenta.nombre ?? ''}`)}">`
    + `<span class="guardado-camino__avatar" aria-hidden="true">${bancoAvatar(cuenta.banco, cuenta.icono ?? null)}</span>`
    + `<span class="guardado-camino__nombre">${esc(cuenta.nombre ?? '')}</span></button>`
    + `<span class="guardado-camino__piezas">${piezas.join(sep)}</span>`;
}

/**
 * Todo lo que cambia con lo respondido (ADR 217 D2 a D5): qué pasos se ven,
 * adónde sigue cada uno, sus preguntas con las palabras de la entidad y lo
 * que dice "Guardado en". Lo usan el HTML de partida y el repintado.
 * @param {{ cuenta: object|null, lugar: string|null, espacio: string|null, nombre: string }} e
 */
function _vista({ cuenta, lugar, espacio, nombre }) {
  const efectivo = _esEfectivo(cuenta);
  const lista = cuenta && !efectivo ? espaciosDeEntidad(cuenta.banco) : [];
  const unico = lista.length === 1 ? lista[0] : null;
  const esp = lista.find(x => x.id === espacio) ?? (lugar === 'separado' ? unico : null);
  const app = cuenta ? nombreApp(cuenta) : '';
  const separado = Boolean(cuenta) && !efectivo && lugar === 'separado';
  const dicho = cuenta
    ? _decir(cuenta, { lugar: efectivo ? null : (LUGARES_GUARDADO.includes(lugar) ? lugar : null), espacio: esp?.id ?? null, bolsillo: separado ? (nombre || null) : null })
    : { valor: '', sub: '', nota: '', linea: '' };
  return {
    lista,
    esp,
    dicho,
    verLugar: Boolean(cuenta) && !efectivo,
    verEspacio: separado && lista.length > 1,
    verNombre: separado,
    sigueCuenta: cuenta && !efectivo ? 'guardadoLugar' : '',
    sigueLugar: separado ? (lista.length > 1 ? 'guardadoEspacio' : 'guardadoNombre') : '',
    ayudaLugar: app ? `Piensa en cómo lo ves en tu app de ${app}.` : '',
    descSeparado: unico ? `En ${unico.art} ${unico.nombre} de ${app}.` : `En un espacio aparte dentro de ${app}.`,
    preguntaEspacio: `¿En qué espacio de ${app}?`,
    preguntaNombre: esp ? `¿Qué nombre le pusiste a tu ${esp.nombre}?` : `¿Cómo se llama ese espacio en ${app}?`,
    ayudaNombre: esp
      ? `Escríbelo como lo ves en ${app}. Te ayuda a reconocerlo al comparar.`
      : (lista.length === 0 ? `Escríbelo como aparece en tu app. Aún no tenemos los espacios de ${app}.` : 'Escríbelo como aparece en tu app.'),
    placeholderNombre: esp ? 'Como lo ves en tu app' : 'Nombre del espacio en tu app',
  };
}

let _escuchando = false;

/** El grupo de "¿Dónde lo guardas?" de un elemento, si es de uno. */
const _grupoDe = (el) => el?.closest?.('[data-guardado-grupo]') ?? null;

/** Las cuentas del grupo (id, nombre, banco), escritas al pintarlo. */
function _cuentasDe(grupo) {
  try { return JSON.parse(grupo.dataset.guardadoCuentas || '{}'); } catch { return {}; }
}

/** Lo respondido, leído del formulario. */
function _leerGrupo(grupo) {
  const mapa = _cuentasDe(grupo);
  const id = grupo.querySelector('input[name="guardadoCuentaId"]:checked')?.value ?? '';
  return {
    cuenta: mapa[id] ? { id, ...mapa[id] } : null,
    lugar: grupo.querySelector('input[name="guardadoLugar"]:checked')?.value ?? null,
    espacio: grupo.querySelector('input[name="guardadoEspacio"]:checked')?.value ?? null,
    nombre: grupo.querySelector('input[name="guardadoBolsillo"]')?.value.trim() ?? '',
  };
}

/** Pone un texto o un atributo solo si cambió (el motor mira el DOM). */
const _texto = (el, t) => { if (el && el.textContent !== t) el.textContent = t; };
const _attr = (el, k, v) => {
  if (!el) return;
  if (v) { if (el.getAttribute(k) !== v) el.setAttribute(k, v); } else el.removeAttribute(k);
};

/** La lista de espacios de la entidad de la cuenta, sin ninguno elegido. */
function _pintarEspacios(grupo, cuenta) {
  const caja = grupo.querySelector('[data-guardado-espacios]');
  if (!caja) return;
  caja.innerHTML = espaciosDeEntidad(cuenta?.banco).map(e => _htmlEspacio(e, false)).join('');
  const otro = grupo.querySelector('input[name="guardadoEspacio"][value="otro"]');
  if (otro) otro.checked = false;
}

/** El aviso de arriba de "¿Dónde tienes ese dinero?"; '' lo quita. */
function _avisar(grupo, texto) {
  const aviso = grupo.querySelector('[data-guardado-aviso]');
  if (!aviso) return;
  aviso.hidden = !texto;
  _texto(aviso.querySelector('[data-guardado-aviso-t]'), texto);
}

const _soltar = (grupo, nombre) => {
  for (const r of grupo.querySelectorAll(`input[name="${nombre}"]:checked`)) r.checked = false;
};

/**
 * Cambió la cuenta (ADR 217 D6): si es de otra entidad se quita solo lo que
 * era de la anterior (su espacio) y se dice; "separado" y el nombre se
 * quedan. Efectivo no tiene saldo ni espacios.
 */
function _alCambiarCuenta(grupo) {
  const mapa = _cuentasDe(grupo);
  const id = grupo.querySelector('input[name="guardadoCuentaId"]:checked')?.value ?? '';
  const antesId = grupo.dataset.guardadoCuentaAntes ?? '';
  const nueva = mapa[id];
  if (!nueva || id === antesId) return;
  grupo.dataset.guardadoCuentaAntes = id;
  const antes = mapa[antesId] ?? null;
  const efNueva = _esEfectivo(nueva);
  let aviso = '';
  if (!antes || antes.banco !== nueva.banco) {
    const marcado = grupo.querySelector('input[name="guardadoEspacio"]:checked')?.value;
    const espAntes = antes ? espacioDeEntidad(antes.banco, marcado) : null;
    if (espAntes && !efNueva) {
      const nombre = grupo.querySelector('input[name="guardadoBolsillo"]')?.value.trim() ?? '';
      aviso = `Cambiaste de ${nombreApp(antes)} a ${nombreApp(nueva)}. Quitamos «${espAntes.nombre}», que era de ${nombreApp(antes)}.${nombre ? ` Tu nombre «${nombre}» sigue aquí.` : ''}`;
    }
    _pintarEspacios(grupo, nueva);
    if (_esEfectivo(antes)) _soltar(grupo, 'guardadoLugar');
  }
  if (efNueva) _soltar(grupo, 'guardadoLugar');
  _marcarUnico(grupo);
  _avisar(grupo, aviso);
}

/** Separado con un solo espacio: ese es (Nu, la Cajita). */
function _marcarUnico(grupo) {
  const { cuenta, lugar } = _leerGrupo(grupo);
  if (lugar !== 'separado' || !cuenta) return;
  const lista = espaciosDeEntidad(cuenta.banco);
  if (lista.length !== 1) return;
  const r = [...grupo.querySelectorAll('input[name="guardadoEspacio"]')].find(x => x.value === lista[0].id);
  if (r) r.checked = true;
}

function _alCambiarLugar(grupo) {
  _avisar(grupo, '');
  _marcarUnico(grupo);
}

/**
 * Repinta el grupo con lo respondido: qué pasos se ven, adónde sigue cada
 * uno, sus palabras y lo que dice "Guardado en".
 * @param {HTMLElement} grupo
 */
function _pintarGrupo(grupo) {
  const estado = _leerGrupo(grupo);
  const v = _vista(estado);
  const paso = (k) => grupo.querySelector(`[data-guardado-paso="${k}"]`);
  const bloque = grupo.querySelector('[data-guardado-en]');
  const lugar = paso('lugar');
  const espacio = paso('espacio');
  const nombre = paso('nombre');
  if (lugar) lugar.hidden = !v.verLugar;
  if (espacio) espacio.hidden = !v.verEspacio;
  if (nombre) nombre.hidden = !v.verNombre;
  _attr(bloque, 'data-sigue-a', v.sigueCuenta);
  _attr(lugar, 'data-sigue-a', v.sigueLugar);
  _attr(lugar, 'data-ayuda', v.ayudaLugar);
  _texto(grupo.querySelector('[data-guardado-desc-separado]'), v.descSeparado);
  _attr(espacio, 'data-titulo-opcional', v.preguntaEspacio);
  _texto(grupo.querySelector('[data-guardado-esp-k]'), v.preguntaEspacio);
  _attr(nombre, 'data-titulo-opcional', v.preguntaNombre);
  _attr(nombre, 'data-ayuda', v.ayudaNombre);
  _texto(grupo.querySelector('[data-guardado-nombre-k]'), v.preguntaNombre);
  _texto(grupo.querySelector('[data-guardado-nombre-ayuda]'), v.ayudaNombre);
  const campo = grupo.querySelector('input[name="guardadoBolsillo"]');
  if (campo && campo.placeholder !== v.placeholderNombre) campo.placeholder = v.placeholderNombre;
  for (const k of ['lugar', 'espacio', 'nombre']) {
    const linea = paso(k)?.querySelector('[data-guardado-camino]');
    const html = _htmlCamino(k, estado, v);
    if (linea && linea.dataset.html !== html) { linea.dataset.html = html; linea.innerHTML = html; }
  }
  // Lo que dice "Guardado en" en el resumen y en "Agrega si quieres".
  _texto(grupo.querySelector('[data-resumen-valor]'), v.dicho.valor);
  _texto(grupo.querySelector('[data-guardado-sub]'), v.dicho.sub);
  _texto(grupo.querySelector('[data-guardado-nota]'), v.dicho.nota);
  const icono = grupo.querySelector('[data-resumen-icono]');
  const clave = estado.cuenta ? `${estado.cuenta.banco}|${estado.cuenta.icono ?? ''}` : '';
  if (icono && icono.dataset.de !== clave) {
    icono.dataset.de = clave;
    icono.innerHTML = estado.cuenta ? bancoAvatar(estado.cuenta.banco, estado.cuenta.icono ?? null) : '';
  }
  for (const b of grupo.querySelectorAll('[data-guardado-quitar]')) b.hidden = !estado.cuenta;
  for (const b of grupo.querySelectorAll('[data-guardado-ahora-no]')) b.hidden = Boolean(estado.cuenta);
}

/**
 * Un solo oyente para todos los formularios: cada cambio repinta su grupo;
 * "Quitar dónde lo guardas" lo borra todo antes de que el motor vuelva al
 * resumen (en captura, para que el resumen ya lo vea sin dato).
 */
function _escuchar() {
  if (_escuchando || typeof document === 'undefined') return;
  _escuchando = true;
  const alCambiar = (e) => {
    const grupo = _grupoDe(e.target);
    if (!grupo) return;
    if (e.type === 'change') {
      if (e.target.name === 'guardadoCuentaId') _alCambiarCuenta(grupo);
      else if (e.target.name === 'guardadoLugar') _alCambiarLugar(grupo);
      else if (e.target.name === 'guardadoEspacio') _avisar(grupo, '');
    }
    _pintarGrupo(grupo);
  };
  document.addEventListener('change', alCambiar);
  document.addEventListener('input', alCambiar);
  document.addEventListener('click', (e) => {
    const quitar = e.target.closest?.('[data-guardado-quitar]');
    const grupo = quitar && _grupoDe(quitar);
    if (!grupo) return;
    for (const n of ['guardadoCuentaId', 'guardadoLugar', 'guardadoEspacio']) _soltar(grupo, n);
    const campo = grupo.querySelector('input[name="guardadoBolsillo"]');
    if (campo) campo.value = '';
    delete grupo.dataset.guardadoCuentaAntes;
    _avisar(grupo, '');
    _pintarGrupo(grupo);
    // El aviso de cambios sin guardar y el papel se enteran como de cualquier cambio.
    grupo.querySelector('input[name="guardadoCuentaId"]')?.dispatchEvent(new Event('change', { bubbles: true }));
  }, true);
}

/**
 * "¿Dónde lo guardas?" en un formulario (ADR 217 D2): la cuenta (sin elegir
 * de entrada), si está en el saldo o separado, el espacio de esa entidad y
 * el nombre que le puso. '' sin cuentas activas.
 * @param {{ guardadoEn?: object|null, cuentas?: Array, prefijo: string, papel?: boolean }} opciones
 *   `papel`: la ficha de "Agrega si quieres" del papel y la tarjeta viva.
 * @returns {string}
 */
export function htmlCampoGuardadoEn({ guardadoEn = null, cuentas = [], prefijo, papel = false }) {
  const activas = (cuentas ?? []).filter(c => c && c.activa !== false);
  if (activas.length === 0) return '';
  _escuchar();
  const g = normalizarGuardadoEn(guardadoEn);
  const cuenta = cuentaDeGuardado(g, activas);
  const estado = {
    cuenta,
    lugar: cuenta && !_esEfectivo(cuenta) ? g.lugar : null,
    espacio: cuenta ? g.espacio : null,
    nombre: cuenta ? (g.bolsillo ?? '') : '',
  };
  // Nu con un dato viejo (separado, sin espacio): su único espacio es ese.
  if (estado.lugar === 'separado' && !estado.espacio) {
    const lista = espaciosDeEntidad(cuenta.banco);
    if (lista.length === 1) estado.espacio = lista[0].id;
  }
  const v = _vista(estado);
  const p = esc(prefijo);
  const mapa = Object.fromEntries(activas.map(c => [c.id, { nombre: c.nombre ?? '', banco: c.banco ?? '', icono: c.icono ?? null }]));
  const lugar = (valor, titulo, sub, extra = '') => `
          <label class="guardado-lugar__op">
            <input type="radio" name="guardadoLugar" value="${valor}" class="sr-only"${estado.lugar === valor ? ' checked' : ''} />
            <span class="guardado-lugar__dib" aria-hidden="true">${_DIBUJO_LUGAR[valor]}</span>
            <span class="guardado-lugar__txt">
              <span class="guardado-lugar__t">${titulo}</span>
              <span class="guardado-lugar__s"${extra}>${esc(sub)}</span>
            </span>
            ${_MARCA}
          </label>`;
  const papelAttrs = papel ? ' data-papel-mas="Dónde lo guardas" data-papel-mas-sub="La cuenta y si está separado"' : '';
  return `
      <div class="guardado-en-grupo" data-guardado-grupo data-guardado-cuentas="${esc(JSON.stringify(mapa))}"${cuenta ? ` data-guardado-cuenta-antes="${esc(cuenta.id)}"` : ''}>
      <div class="form-group guardado-en" data-guardado-en data-opcional="Dónde lo guardas" data-pregunta-id="guardado" data-resumen="Guardado en"
           data-titulo-opcional="¿En qué cuenta lo guardas?" data-opcional-elige${v.sigueCuenta ? ` data-sigue-a="${v.sigueCuenta}"` : ''}${papelAttrs}>
        <span hidden data-resumen-valor>${esc(v.dicho.valor)}</span>
        <span hidden data-resumen-sub data-papel-sub data-guardado-sub>${esc(v.dicho.sub)}</span>
        <span hidden data-papel-sub data-guardado-nota>${esc(v.dicho.nota)}</span>
        <span hidden data-resumen-icono data-de="${cuenta ? esc(`${cuenta.banco}|${cuenta.icono ?? ''}`) : ''}">${cuenta ? bancoAvatar(cuenta.banco, cuenta.icono ?? null) : ''}</span>
        ${renderSelectorCuenta(activas, { label: '¿En qué cuenta lo guardas?', name: 'guardadoCuentaId', preseleccionar: false, selectedId: cuenta?.id ?? null, opcional: true, plegable: false })}
        <div class="guardado-en__salir">
          <button type="button" class="btn btn-ghost guardado-en__quitar" data-guardado-quitar data-preguntas-ir="resumen"${cuenta ? '' : ' hidden'}>Quitar dónde lo guardas</button>
          <button type="button" class="btn btn-ghost guardado-en__ahora-no" data-guardado-ahora-no data-preguntas-ir="resumen"${cuenta ? ' hidden' : ''}>Ahora no</button>
        </div>
      </div>
      <div class="form-group guardado-en__paso guardado-lugar" data-guardado-paso="lugar" data-opcional="Dónde tienes ese dinero" data-pregunta-id="guardadoLugar"
           data-resumen="" data-titulo-opcional="¿Dónde tienes ese dinero?" data-opcional-elige${v.ayudaLugar ? ` data-ayuda="${esc(v.ayudaLugar)}"` : ''}${v.sigueLugar ? ` data-sigue-a="${v.sigueLugar}"` : ''}${v.verLugar ? '' : ' hidden'}>
        <div class="guardado-camino" role="group" aria-label="Guardado en" data-guardado-camino>${_htmlCamino('lugar', estado, v)}</div>
        <p class="aviso-ambar guardado-en__aviso" role="status" data-guardado-aviso hidden><svg class="icon" aria-hidden="true"><use href="#i-info"/></svg><span data-guardado-aviso-t></span></p>
        <p class="label guardado-en__k" id="${p}-guardado-lugar-k">¿Dónde tienes ese dinero?</p>
        <div class="guardado-lugar__ops" role="radiogroup" aria-labelledby="${p}-guardado-lugar-k">
          ${lugar('disponible', 'En mi saldo disponible', 'Está junto al resto de tu plata y la usas normalmente.')}
          ${lugar('separado', 'Lo tengo separado para ahorrar', v.descSeparado, ' data-guardado-desc-separado')}
        </div>
      </div>
      <div class="form-group guardado-en__paso guardado-esp" data-guardado-paso="espacio" data-opcional="Espacio de ahorro" data-pregunta-id="guardadoEspacio"
           data-resumen="" data-titulo-opcional="${esc(v.preguntaEspacio)}" data-ayuda="Elige el que ves en tu app." data-opcional-elige data-sigue-a="guardadoNombre"${v.verEspacio ? '' : ' hidden'}>
        <div class="guardado-camino" role="group" aria-label="Guardado en" data-guardado-camino>${_htmlCamino('espacio', estado, v)}</div>
        <p class="label guardado-en__k" id="${p}-guardado-esp-k" data-guardado-esp-k>${esc(v.preguntaEspacio)}</p>
        <div class="guardado-esp__lista" role="radiogroup" aria-labelledby="${p}-guardado-esp-k" data-guardado-espacios>${v.lista.map(e => _htmlEspacio(e, e.id === estado.espacio)).join('')}</div>
        <label class="guardado-esp__no"><input type="radio" name="guardadoEspacio" value="otro" class="sr-only" />No lo veo aquí</label>
      </div>
      <div class="form-group guardado-en__paso guardado-nombre" data-guardado-paso="nombre" data-opcional="Nombre del espacio" data-pregunta-id="guardadoNombre"
           data-resumen="" data-titulo-opcional="${esc(v.preguntaNombre)}" data-ayuda="${esc(v.ayudaNombre)}" data-saltar="Omitir"${v.verNombre ? '' : ' hidden'}>
        <div class="guardado-camino" role="group" aria-label="Guardado en" data-guardado-camino>${_htmlCamino('nombre', estado, v)}</div>
        <label for="${p}-bolsillo" class="label guardado-en__k" data-guardado-nombre-k>${esc(v.preguntaNombre)}</label>
        <input id="${p}-bolsillo" name="guardadoBolsillo" class="input" type="text" maxlength="${BOLSILLO_MAX}"
               placeholder="${esc(v.placeholderNombre)}" autocomplete="off" enterkeyhint="done" value="${esc(estado.nombre)}" />
        <p class="form-hint guardado-en__ayuda" data-guardado-nombre-ayuda>${esc(v.ayudaNombre)}</p>
        <p class="form-hint">Es para que sepas dónde está y lo compares con tu banco: no mueve dinero.</p>
      </div>
      </div>`;
}
