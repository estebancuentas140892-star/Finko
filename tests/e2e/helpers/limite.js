/**
 * limite.js - los casos al límite del teléfono (BUG-066): nombres pegados o
 * larguísimos, valores de 12 cifras, listas de 30, emojis, nombres vacíos y
 * ceros. La regla está en `docs/contexto/telefonos.md`, "Casos al límite".
 */

import { estadoBase } from './estado.js';

/** El día en que se mira la app: los datos de abajo giran alrededor de él. */
export const DIA = '2026-12-23';

/** Un nombre pegado de 60 letras y uno largo con espacios. */
export const PEGADO = 'supermercadolaeconomiadelbarriosanantoniodepaduasucursal2026';
export const LARGO  = 'Mantenimiento general de la motocicleta de mi hermana mayor';
const MAXIMO = 999_999_999_999;
const GRANDE = 9_850_000_002;

const _config = nivel => ({
  nivel, ultimaVersionVista: 99_999, semanaVista: '2099-01-01', avisoFoto: '2026-12-01', cuotasAlDiaDesde: '2026-09',
});

/** Todo lo que se puede anotar, con los dos nombres y los dos valores. */
export function semillaAlLimite(nivel, { pegado = PEGADO, largo = LARGO, maximo = MAXIMO, grande = GRANDE } = {}) {
  const creado = { activo: true, fechaCreacion: '2026-11-01' };
  const gasto = (id, descripcion, monto, categoria, cuentaId, fecha) => ({ id, descripcion, nota: descripcion, monto, categoria, cuentaId, fecha });
  const mensual = (id, tipo, descripcion, datos) => ({ id, tipo, descripcion, frecuencia: 'Mensual', ...creado, ...datos });
  const cdt = (id, nombre, monto, plazoMeses) => ({ id, nombre, tipo: 'CDT', monto, montoInicial: monto, fechaInicio: '2026-06-18', fecha: '2026-06-18', plazoMeses, plazo: plazoMeses, tasa: 10, ...creado });
  const prestamo = (id, persona, fecha, fechaVencimiento) => ({ id, persona, concepto: persona, monto: maximo, fecha, fechaVencimiento, abonos: [], cobros: [], activo: true });
  const reserva = (id, nombre, montoActual, dia) => ({ id, nombre, montoObjetivo: maximo, montoActual, fechaObjetivo: dia, fechaProxima: dia, frecuencia: 'Anual', ...creado });

  return estadoBase({
    perfil: { nombre: 'Mariafernandadelosangelesrestrepovillavicencio', smmlv: 1_750_905 },
    cuentas: [
      { id: 'a', nombre: pegado, banco: 'Otro', tipo: 'Ahorros', saldo: maximo, activa: true, fechaCreacion: '2026-11-01' },
      { id: 'b', nombre: largo, banco: 'Bancolombia', tipo: 'Ahorros', saldo: grande, activa: true, fechaCreacion: '2026-11-01' },
    ],
    gastos: [
      gasto('g1', pegado, maximo, 'Mercado', 'a', '2026-12-20'),
      gasto('g2', largo, grande, 'Restaurantes', 'b', DIA),
      gasto('g3', 'Café', 5_000, 'Café', 'b', DIA),
      gasto('g4', pegado, maximo, 'Ropa', 'b', '2026-11-14'),
    ],
    transferencias: [{ id: 't1', origenId: 'a', destinoId: 'b', monto: maximo, fecha: '2026-12-10', nota: pegado }],
    ingresos: [{ id: 'i1', descripcion: pegado, monto: maximo, frecuencia: 'Mensual', diaPago: 28, cuentaId: 'a', ...creado }],
    ingresosPuntuales: [{ id: 'i2', descripcion: largo, monto: maximo, fecha: '2026-12-12', cuentaId: 'a', tipo: 'Otro' }],
    compromisos: [
      mensual('f1', 'fijo', pegado, { monto: maximo, diaPago: 26, categoria: 'Arriendo' }),
      mensual('f2', 'fijo', largo, { monto: grande, diaPago: 15, categoria: 'Servicios públicos' }),
      mensual('d1', 'deuda-entidad', pegado, { saldoTotal: maximo, cuotaMensual: grande, tasa: 24, diaPago: 27, categoria: 'Libre inversión' }),
      mensual('d2', 'deuda-personal', largo, { saldoTotal: maximo, cuotaMensual: 0, tasa: 0, diaPago: null }),
      mensual('d3', 'deuda-entidad', `Visa ${pegado}`.slice(0, 60), { saldoTotal: maximo, cuotaMensual: grande, cupoTotal: maximo, tasa: 28, diaPago: 20, categoria: 'Tarjeta de crédito' }),
    ],
    presupuestos: [
      { id: 'p1', categoria: 'Mercado', montoMensual: maximo, ...creado },
      { id: 'p2', categoria: 'Restaurantes', montoMensual: 1_000, ...creado },
    ],
    metas: [
      { id: 'm1', nombre: pegado, montoObjetivo: maximo, montoActual: grande, fechaLimite: '2027-06-30', ...creado },
      { id: 'm2', nombre: largo, montoObjetivo: maximo, montoActual: maximo, ...creado },
    ],
    apartados: [reserva('r1', pegado, maximo - 1, '2027-03-10'), reserva('r2', largo, 0, '2027-02-10')],
    personales: [prestamo('x1', pegado, '2026-10-01', '2026-12-01'), prestamo('x2', largo, '2026-12-01', '2026-12-28')],
    inversiones: [cdt('v1', pegado, maximo, 12), cdt('v2', largo, grande, 6)],
    recordatorios: [{ id: 're', texto: pegado, fecha: '2026-12-27', repite: 'no', fechaCreacion: '2026-12-05' }],
    ahorro: {
      fondoEmergencia: { activo: true, metaMeses: 6, montoActual: maximo, cuentaId: 'a' },
      aportes: [{ id: 'ap', monto: maximo, fecha: '2026-12-02', cuentaId: 'a' }],
      compromisoMensual: null,
    },
    config: _config(nivel),
  });
}

/** Treinta de cada cosa, con nombres de una letra, con emojis o vacíos, y ceros. */
export function semillaRara(nivel) {
  const base = semillaAlLimite(nivel, { pegado: 'Nequi', largo: 'Mantenimiento moto', maximo: 1_870_000, grande: 450_000 });
  const NOMBRES = ['A', '🏍️🔧', 'Casa 🏠 de la 80', '', 'Ñ', '<b>x</b>', 'Mercado & "fruta"'];
  const CATEGORIAS = ['Mercado', 'Café', 'Ropa', 'Restaurantes', 'Transporte', 'Salud'];
  const nombre = i => NOMBRES[i % NOMBRES.length];
  const dia = i => String(1 + i % 23).padStart(2, '0');
  const lista = (molde, cuantos, datos) => Array.from({ length: cuantos }, (_, i) => ({ ...molde, id: `${molde.id}-${i}`, ...datos(i) }));
  const de = id => base.compromisos.find(c => c.id === id);
  const cuenta = i => `a-${i % 30}`;
  return {
    ...base,
    perfil: { ...base.perfil, nombre: '' },
    cuentas: lista(base.cuentas[0], 30, i => ({ nombre: nombre(i) || 'Efectivo', saldo: i % 5 ? 777_000 * i * i : 0 })),
    gastos: lista(base.gastos[0], 30, i => ({ descripcion: nombre(i), nota: nombre(i), monto: i % 7 ? i * 13_000 : 1, cuentaId: cuenta(i), categoria: CATEGORIAS[i % 6], fecha: `2026-12-${dia(i)}` })),
    ingresos: lista(base.ingresos[0], 12, i => ({ descripcion: nombre(i), monto: i * 90_000, cuentaId: cuenta(i) })),
    compromisos: [
      ...lista(de('f1'), 30, i => ({ descripcion: nombre(i), monto: i % 6 ? i * 31_000 : 0, diaPago: 1 + i % 30 })),
      ...lista(de('d1'), 12, i => ({ descripcion: nombre(i), saldoTotal: i * 431_000 + 1, cuotaMensual: i * 31_000, diaPago: 1 + i % 30 })),
      ...lista(de('d2'), 8, i => ({ descripcion: nombre(i), saldoTotal: i * 100_000 + 1 })),
    ],
    presupuestos: CATEGORIAS.map((categoria, i) => ({ ...base.presupuestos[0], id: `p-${i}`, categoria, montoMensual: i ? i * 50_000 : 1 })),
    metas: lista(base.metas[0], 30, i => ({ nombre: nombre(i), montoObjetivo: 1_000_000, montoActual: i * 50_000 })),
    apartados: lista(base.apartados[0], 30, i => ({ nombre: nombre(i), montoObjetivo: 1_000_000, montoActual: i * 50_000 })),
    personales: lista(base.personales[0], 30, i => ({ persona: nombre(i), concepto: nombre(i), monto: i * 1_000 + 1 })),
    inversiones: lista(base.inversiones[0], 30, i => ({ nombre: nombre(i), monto: i * 100_000, montoInicial: i * 100_000 })),
    recordatorios: lista(base.recordatorios[0], 30, i => ({ texto: nombre(i), fecha: `2026-12-${dia(i)}` })),
  };
}

/**
 * Corre en el navegador. Mide cada palabra del último `selector` y dice cuál se
 * parte sin deber, cuál se corta, cuál se sale de la pantalla o de su ficha
 * y cuál se monta en otra o en un botón. Vacío es que todo está bien.
 *
 * Una palabra de más de 20 letras sí se puede partir: no hay otra forma de
 * mostrarla entera. Una cifra, nunca.
 *
 * @param {string} selector
 * @returns {string[]}
 */
export function problemasAlLimite(selector) {
  const raiz = [...document.querySelectorAll(selector)].at(-1);
  if (!raiz) return [`no está ${selector}`];
  const pantalla = document.documentElement.clientWidth;
  const males = new Set();
  const padres = function* (el, hasta) { for (let p = el; p && p !== hasta; p = p.parentElement) yield p; };
  const donde = el => (typeof el.className === 'string' && el.className.trim().split(/\s+/)[0]) || el.tagName.toLowerCase();
  const mal = (que, el, texto) => males.add(`${que}: "${texto.slice(0, 40)}" en ${donde(el)}`);
  const seVe = el => {
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    // `checkVisibility`: lo que guarda un <details> cerrado tiene medidas, pero no se ve.
    return r.width > 0 && r.height > 0 && el.checkVisibility() && cs.visibility !== 'hidden' && cs.opacity !== '0';
  };
  // Lo que va encima a propósito: la barra de abajo, un pie pegado.
  const flota = el => [...padres(el, null)].some(p => ['fixed', 'sticky'].includes(getComputedStyle(p).position));
  // Un riel que se corre con el dedo: lo que queda a la derecha no está cortado.
  const enRiel = el => [...padres(el.parentElement, raiz)].some(p =>
    ['auto', 'scroll'].includes(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth + 1 && p.clientHeight < 160);

  const palabras = [];
  for (const el of raiz.querySelectorAll('*')) {
    // El nombre de Mis cuentas queda para el lector de pantalla (ADR 335).
    if (el.closest('legend, option, svg, [hidden], .sr-only, .visually-hidden, .kp__aparte, #sec-tesoreria:has(.hero-tesoreria__ojo) > .section__header') || !seVe(el) || enRiel(el)) continue;
    for (const n of el.childNodes) {
      if (n.nodeType !== 3) continue;
      for (const m of n.nodeValue.matchAll(/\S+/g)) {
        const r = document.createRange();
        r.setStart(n, m.index);
        r.setEnd(n, m.index + m[0].length);
        const trozos = [...r.getClientRects()].filter(x => x.width > 0.5);
        if (!trozos.length) continue;
        const izq = Math.min(...trozos.map(x => x.left)), der = Math.max(...trozos.map(x => x.right)), abajo = Math.max(...trozos.map(x => x.bottom));
        const renglones = new Set(trozos.map(x => Math.round(x.top))).size;
        if (renglones > 1 && (m[0].length <= 20 || /\d{3}\.\d{3}/.test(m[0]))) mal('se parte', el, m[0]);
        if (renglones > 5) mal('queda muy angosto', el, m[0]);
        if (der > pantalla + 0.5 || izq < -0.5) mal('se sale de la pantalla', el, m[0]);

        let cortado = false, rueda = false, ficha = false;
        for (const p of padres(el, raiz.parentElement)) {
          const cs = getComputedStyle(p), q = p.getBoundingClientRect();
          if (cs.display === 'inline') continue;
          const seSale = der > q.right + 1 || izq < q.left - 1;
          rueda ||= ['auto', 'scroll'].includes(cs.overflowY);
          cortado = (cs.overflowX !== 'visible' && q.width > 4 && seSale)
            || (!rueda && ['hidden', 'clip'].includes(cs.overflowY) && q.height > 4 && abajo > q.bottom + 4);
          if (cortado) { mal('se corta', el, m[0]); break; }
          if (!ficha && p !== raiz && parseFloat(cs.borderTopLeftRadius) > 5 && q.width > 30) {
            ficha = true;
            if (seSale) mal('se sale de su ficha', el, m[0]);
          }
        }
        if (!cortado && !flota(el)) palabras.push(...trozos.map(x => ({ el, texto: m[0], x })));
      }
    }
  }

  const cruce = (a, b) => [Math.min(a.right, b.right) - Math.max(a.left, b.left), Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)];
  palabras.forEach((a, i) => palabras.slice(i + 1).forEach((b) => {
    if (a.el.contains(b.el) || b.el.contains(a.el)) return;
    const [ancho, alto] = cruce(a.x, b.x);
    if (ancho > 3 && alto > Math.min(a.x.height, b.x.height) * 0.45) mal(`se monta en "${b.texto.slice(0, 20)}"`, a.el, a.texto);
  }));
  for (const boton of raiz.querySelectorAll('button, a[href], input:not([type="hidden"], [type="checkbox"], [type="radio"])')) {
    if (!seVe(boton) || boton.closest('.sr-only, .kp__aparte') || flota(boton) || enRiel(boton)) continue;
    const r = boton.getBoundingClientRect();
    const nombre = boton.getAttribute('aria-label') || boton.textContent.trim();
    if (r.right > pantalla + 1 || r.left < -1) mal('botón fuera de la pantalla', boton, nombre);
    // El botón invisible que cubre toda la fila va encima de su texto a propósito.
    if (!boton.textContent.trim() && getComputedStyle(boton).position === 'absolute') continue;
    for (const { el, texto, x } of palabras) {
      // El mes de la portada es un botón de 44 px de alto en un renglón de 22: su aire pisa la cifra.
      if (boton.contains(el) || el.closest('label')?.contains(boton) || el.closest('.dia-cabeza')) continue;
      const [ancho, alto] = cruce(x, r);
      if (ancho > 1.5 && alto > 3) mal(`se mete en el botón "${nombre.slice(0, 20)}"`, el, texto);
    }
  }
  if (document.documentElement.scrollWidth > pantalla) males.add(`la página mide ${document.documentElement.scrollWidth} de ancho`);
  return [...males];
}
