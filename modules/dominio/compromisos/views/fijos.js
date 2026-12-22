/**
 * compromisos/views/fijos.js - Fijos en el teléfono (ADR 277): cuánto falta
 * pagar en el mes, una hoja por pago, lo que toca esta semana y lo ya pagado.
 * `hero.js` y `lista.js` lo llaman en la pestaña Fijos bajo 1024px. Lee S; no
 * lo cambia. Las cuentas: `logic/fijos-mes.js`; lo que se abre al tocar:
 * `ui/recibo-fijo.js`.
 */

import { S } from '../../../core/state.js';
import { logoEnElNombre, marcaDePago } from '../../../infra/fila-pago.js';
import { icon, iconoCategoria } from '../../../infra/icons.js';
import { mesBloque, nombreMes, prefijoMesBloque } from '../../../infra/mes-bloque.js';
import { avisoDeTasaVieja, cobroDelFijo, lineaDelCobro, queEsLaTrm } from '../../../infra/cobro-textos.js';
import { esFijoEnOtraMoneda, textoEnMoneda } from '../../../infra/monedas.js';
import { nivelActual } from '../../../infra/nivel.js';
import { montosOcultos } from '../../../infra/privacidad.js';
import { SALDO_MASCARA } from '../../../infra/render.js';
import { esc, f, hoy } from '../../../infra/utils.js';
import {
  cadaCuanto, conArticulo, cuandoToca, diaDelMes, diaSemana, diaSemanaCorto, fechaLarga, incluyeEstimados, mesCorto, mesDe, nombreDelFijo, puedenCambiar, textoCambia,
} from '../fijos-textos.js';
import { cambiaElValor, fijosDelMes, mesMas } from '../logic/fijos-mes.js';

/** Con más hojas que estas, van chicas y sin dibujo. */
const HOJAS_GRANDES = 8;
/** Lo que casi todo el mundo paga cada mes, para empezar con un toque. */
const PARA_EMPEZAR = [['Arriendo', 'i-home'], ['Luz', 'i-lightbulb'], ['Agua', 'i-gota'], ['Internet', 'c-internet'], ['Celular', 'c-telefono'], ['Gimnasio', 'c-pesa']];

export const plataFijos = n => (montosOcultos('fijos') ? SALDO_MASCARA : f(n));

/** El mes de Fijos que se está viendo. */
export const fijosDelBloque = (prefijoMes = prefijoMesBloque()) => fijosDelMes({ compromisos: S.compromisos, gastos: S.gastos ?? [], prefijoMes, hoyISO: hoy() });

/** Lo que cobran en otra moneda: "USD 10". '' si es en pesos o si están ocultos. */
const _enSuMoneda = c => (esFijoEnOtraMoneda(c) && !montosOcultos('fijos') ? textoEnMoneda(c.montoOriginal, c.moneda).replace(' ', '\u00a0') : '');

/** El valor de un pago: "$X" o "Cerca de $X" si todavía no se sabe. Sin la tasa de su moneda, solo el de ella. */
function _monto(p) {
  const oculto = montosOcultos('fijos');
  if (p.enMoneda && !(p.monto > 0) && !oculto) return { cerca: false, valor: _enSuMoneda(p.c) };
  return { cerca: (p.estimado || p.enMoneda) && !oculto, valor: plataFijos(p.monto) };
}

const _cuota = q => (q ? `Cuota ${q.n} de ${q.total}` : '');
const _esUltima = q => Boolean(q) && q.n === q.total;
const _palabraLarga = texto => Math.min(16, Math.max(...texto.split(/\s+/).map(t => t.length)));

// ── LA CIFRA Y LAS HOJAS ─────────────────────────────────────────

const _hoja = estado => `<i class="fijo-hojita fijo-hojita--${estado}">${estado === 'pagado' ? icon('check') : estado === 'vencido' ? icon('alert') : ''}</i>`;

/** Una hoja por pago: llena si ya está, en rojo si se pasó. */
function _hojas(m) {
  const faltan = m.semana.length + m.despues.length;
  const estados = [...Array(m.hechos).fill('pagado'), ...m.vencidos.map(() => 'vencido'), ...Array(faltan).fill('falta')];
  if (!estados.length) return '';
  return `<div class="fijo-hojas${estados.length > HOJAS_GRANDES ? ' fijo-hojas--muchas' : ''}" aria-hidden="true">${estados.map(_hoja).join('')}</div>`;
}

const _pagos = n => (n === 1 ? '1 pago' : `${n} pagos`);

function _cuantos(m) {
  if (!m.cuantos) return m.hay ? 'Este mes no toca ningún pago' : 'Todavía no hay pagos fijos';
  if (m.momento === 'despues') return `${_pagos(m.cuantos)}, sin contar deudas. ${puedenCambiar(m.cambian)} ${incluyeEstimados(m.enMoneda)}`.trim();
  if (!m.falta && !m.cuantosFaltan) {
    const sigue = m.momento === 'ahora' && m.proximo ? ` Sigue ${conArticulo(nombreDelFijo(m.proximo.c))}, el ${fechaLarga(m.proximo.fecha, hoy())}.` : '';
    return `${_pagos(m.hechos)} ${m.hechos === 1 ? 'hecho' : 'hechos'}.${sigue}`;
  }
  const cambian = m.momento === 'ahora' ? `${puedenCambiar(m.cambian)} ${incluyeEstimados(m.enMoneda)}`.trim() : '';
  return `${m.hechos} de ${m.cuantos} ${m.cuantos === 1 ? 'pagado' : 'pagados'}, sin contar deudas${cambian ? `. ${cambian}` : ''}`;
}

/** Lo de arriba: cuánto falta, la fila de hojas y cuántos van. */
export function htmlArribaFijos(m = fijosDelBloque()) {
  const { anio, mes } = mesBloque();
  const nombre = nombreMes(mes).toLowerCase() + (anio === new Date().getFullYear() || m.momento === 'despues' ? '' : ` de ${anio}`);
  const listo = m.cuantos > 0 && m.hechos === m.cuantos;
  const boton = `<button type="button" class="dia-mes" data-action="fijo-elegir-mes" aria-haspopup="dialog" aria-label="Cambiar de mes, ahora ${nombre}">${nombre}${icon('chevron-down')}</button>`;
  const cifra = listo ? 'Todo pagado' : plataFijos(m.falta);
  return `
    <div class="dia-cabeza fijo-cabeza" data-parte="fijos">
      <p class="dia-cabeza__mes">${listo ? 'Tus fijos de' : m.momento === 'antes' ? 'Quedó sin pagar en' : 'Falta pagar en'} ${boton}</p>
      <p class="dia-cabeza__total"><span class="dia-total dia-cifra" style="--n:${cifra.length}">${esc(cifra)}</span></p>
      ${_hojas(m)}
      <p class="dia-cabeza__cuantos">${esc(_cuantos({ ...m, cuantosFaltan: m.cuantos - m.hechos }))}</p>
    </div>`;
}

// ── PIEZAS DE LA LISTA ───────────────────────────────────────────

const _titulo = (texto, total = '') => `<div class="dia-titulo fijo-titulo"><h2>${esc(texto)}</h2>${total ? `<b>${esc(total)}</b>` : ''}</div>`;

/** La hojita de calendario de un renglón: el día y, debajo, el día de la semana, el mes o un dibujo. */
const _dia = (arriba, abajo, clase = '') => `<span class="fijo-dia${clase ? ` fijo-dia--${clase}` : ''}" aria-hidden="true">${arriba}${abajo}</span>`;

const _abrir = (p, dicho, extra = '') => `data-action="fijo-ver" data-id="${esc(p.id)}"${extra} aria-haspopup="dialog" aria-label="${esc(`${dicho}. Ver detalle`)}"`;

const _dicho = (p, cuando) => {
  const { cerca, valor } = _monto(p);
  return `${nombreDelFijo(p.c)}, ${montosOcultos('fijos') ? 'monto oculto' : `${cerca ? 'cerca de ' : ''}${valor}`}, ${cuando.toLowerCase()}`;
};

/** Lo vencido, una vez por fijo: su pago más viejo y cuántos lleva sin marcar. */
function _unoPorFijo(vencidos) {
  const porFijo = new Map();
  for (const p of vencidos) {
    const ya = porFijo.get(p.id);
    if (ya) ya.sinMarcar += 1; else porFijo.set(p.id, { ...p, sinMarcar: 1 });
  }
  return [...porFijo.values()];
}

/** Mirando un mes que ya pasó, lo que se marca queda con fecha de ese mes. */
const _delMesVisto = () => (prefijoMesBloque() < hoy().slice(0, 7) ? ` data-mes="${prefijoMesBloque()}"` : '');

/** El pago que sigue, o el que se venció, en grande. */
function _grande(p, { conMonto, nivel }) {
  const vencido = p.dias < 0;
  const cuando = cuandoToca(p.fecha, hoy());
  const { cerca, valor } = _monto(p);
  const cobro = _enSuMoneda(p.c) ? cobroDelFijo(p.c) : null;
  const trm = cobro && queEsLaTrm(cobro.cot, nivel);
  const notas = [
    cobro ? `${icon('saldo')}<span>${esc(lineaDelCobro({ ...cobro, estimado: true }, nivel))}</span>` : '',
    cobro?.vieja ? `${icon('sin-internet')}<span>${esc(avisoDeTasaVieja(cobro.moneda))}</span>` : '',
    trm ? `<span>${trm}</span>` : '',
    p.sinMarcar > 1 ? `<span>${_sinMarcar(p)}. Este es el más viejo.</span>` : '',
    p.estimado && nivel !== 'principiante' ? `${icon('cambia')}<span>${textoCambia(p.c)}</span>` : '',
    p.automatico && !vencido ? `${icon('cuentas')}<span>${p.dias > 0 ? 'El banco lo descuenta solo. Ese día confirmas con un toque.' : 'El banco lo descuenta solo'}</span>` : '',
    _esUltima(p.cuota) ? '<span>Es la última cuota. Después ya no vuelve.</span>' : p.cuota ? `<span>${_cuota(p.cuota)}</span>` : '',
  ].filter(Boolean);
  const confirma = p.automatico && p.dias <= 0;
  const texto = p.estimado ? 'Anotar cuánto llegó' : confirma ? 'Ya lo descontaron' : 'Ya lo pagué';
  return `
      <section class="fijo-grande${vencido ? ' fijo-grande--vencido' : ''}">
        <button type="button" class="fijo-grande__abre" ${_abrir(p, _dicho(p, cuando))}>
          <span class="fijo-grande__textos">
            <b class="fijo-nombre" style="--p:${_palabraLarga(nombreDelFijo(p.c))}">${logoEnElNombre(marcaDePago(p.c))}${esc(nombreDelFijo(p.c))}</b>
            <span class="fijo-grande__cuando">${vencido ? icon('alert') : ''}<span>${esc(cuando)}</span></span>
            ${conMonto || p.estimado || p.enMoneda ? `<span class="fijo-grande__monto">${cerca ? 'Cerca de' : ''}<b class="dia-cifra" style="--n:${valor.length}">${esc(valor)}</b></span>` : ''}
            ${notas.map(n => `<span class="fijo-grande__nota">${n}</span>`).join('')}
          </span>
          <span class="fijo-calendario" aria-hidden="true"><span>${p.fecha.slice(0, 7) === hoy().slice(0, 7) || p.dias > 0 ? diaSemana(p.fecha) : mesDe(p.fecha)}</span><b>${diaDelMes(p.fecha)}</b></span>
        </button>
        ${p.automatico && p.dias > 0 ? '' : `<button type="button" class="ini-boton ini-boton--dinero" data-action="fijo-pagar" data-id="${esc(p.id)}"${_delMesVisto()} aria-label="${esc(`${texto}: ${nombreDelFijo(p.c)}`)}">${texto}</button>`}
      </section>`;
}

const _sinMarcar = p => `${p.sinMarcar} pagos sin marcar`;

/** Un pago que falta, en su renglón celeste con el botón de una vez. */
function _porPagar(p) {
  const nombre = nombreDelFijo(p.c);
  const cuando = cuandoToca(p.fecha, hoy());
  const { cerca, valor } = _monto(p);
  const cada = p.c.frecuencia && !['Mensual', 'Semanal', 'Quincenal', 'Diario'].includes(p.c.frecuencia) ? cadaCuanto(p.c) : '';
  const detalle = p.sinMarcar > 1 ? _sinMarcar(p) : p.automatico ? 'El banco lo descuenta solo' : _esUltima(p.cuota) ? 'Última cuota' : _cuota(p.cuota) || cada;
  const deUnaVez = !(p.automatico && p.dias > 0);
  return `
        <li class="fijo-fila${p.dias < 0 ? ' fijo-fila--vencida' : ''}">
          <button type="button" class="fijo-fila__abre" ${_abrir(p, _dicho(p, cuando))}>
            ${_dia(diaDelMes(p.fecha), `<span>${p.dias < 0 ? mesCorto(p.fecha) : diaSemanaCorto(p.fecha)}</span>`, 'blanca')}
            <span class="fijo-textos" style="--p:${_palabraLarga(nombre)}"><b class="fijo-nombre">${logoEnElNombre(marcaDePago(p.c))}${esc(nombre)}</b><b class="fijo-monto">${cerca ? 'Cerca de ' : ''}<span>${esc(valor)}</span></b><span>${esc([cuando, _enSuMoneda(p.c), detalle].filter(Boolean).join('. '))}</span></span>
          </button>
          ${deUnaVez ? `<button type="button" class="fijo-casilla" data-action="fijo-pagar" data-id="${esc(p.id)}"${_delMesVisto()} aria-label="${esc(p.estimado ? `Anotar cuánto llegó: ${nombre}` : `Ya lo pagué: ${nombre}`)}">${icon(p.estimado ? 'edit' : 'check')}</button>` : ''}
        </li>`;
}

/** Un renglón con raya: lo pagado, lo que no toca y lo que viene. */
function _renglon({ p, dia, sub = '', valor, cerca = false, debajo = '', dicho, extra = '', despues = '' }) {
  const nombre = nombreDelFijo(p.c);
  return `
        <li class="fijo-renglon">
          <button type="button" class="fijo-renglon__abre" ${_abrir(p, dicho, extra)}>
            ${dia}
            <span class="fijo-textos" style="--p:${_palabraLarga(nombre)}"><b class="fijo-nombre">${logoEnElNombre(marcaDePago(p.c))}${esc(nombre)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</span>
            ${valor ? `<span class="fijo-renglon__valor">${cerca ? '<span>Cerca de</span>' : ''}<b>${esc(valor)}</b>${debajo ? `<span>${debajo}</span>` : ''}</span>` : ''}
          </button>${despues}
        </li>`;
}

function _pagado(x, { nivel, peso }) {
  const { diferencia: d } = x;
  const oculto = montosOcultos('fijos');
  const comparado = d && !oculto && nivel !== 'principiante'
    ? d.monto === 0 ? `Igual que en ${mesDe(d.mes)}` : `${f(Math.abs(d.monto))} ${d.monto < 0 ? 'menos' : 'más'} que en ${mesDe(d.mes)}` : '';
  const sub = [
    x.enOtroMes ? `Pagado el ${fechaLarga(x.enOtroMes, hoy())}` : '',
    _esUltima(x.cuota) ? 'Última cuota. Ya terminaste.' : _cuota(x.cuota),
    x.pago.veces > 1 ? `${x.pago.veces} pagos juntos` : '',
    x.pago.enMoneda && !oculto ? textoEnMoneda(x.pago.enMoneda.montoOriginal, x.pago.enMoneda.moneda) : '',
    x.automatico ? 'Se descontó solo' : '',
    comparado || (cambiaElValor(x.c) ? textoCambia(x.c) : ''),
  ].find(Boolean) ?? '';
  return _renglon({
    p: x, dia: _dia(diaDelMes(x.fecha ?? x.pago.fecha), icon('check'), 'pagada'), sub, debajo: peso, valor: plataFijos(x.monto), extra: ` data-pago="${esc(x.pago.id)}"`,
    dicho: `${nombreDelFijo(x.c)}, ${oculto ? 'monto oculto' : f(x.monto)}, pagado el ${diaDelMes(x.pago.fecha)}`,
  });
}

function _noToca(x) {
  const monto = Number(x.c.monto) || 0;
  const vuelve = x.fecha ? `Vuelve en ${mesDe(x.fecha)}` : 'Ponle el día en que se paga';
  return _renglon({
    p: x, dia: x.fecha ? _dia(diaDelMes(x.fecha), `<span>${mesCorto(x.fecha)}</span>`, 'contorno') : _dia(icon('agenda'), '', 'contorno'),
    sub: `${cadaCuanto(x.c)}. ${vuelve}`, valor: plataFijos(monto), cerca: (cambiaElValor(x.c) || esFijoEnOtraMoneda(x.c)) && !montosOcultos('fijos'), dicho: `${nombreDelFijo(x.c)}, ${vuelve.toLowerCase()}`,
  });
}

const _enPausa = c => _renglon({
  p: { c, id: c.id }, dia: _dia(icon('pausa'), '', 'pausa'), sub: `${_enSuMoneda(c) || plataFijos(Number(c.monto) || 0)} ${cadaCuanto(c).toLowerCase()}`, dicho: `${nombreDelFijo(c)}, en pausa`,
  despues: `<button type="button" class="ini-boton fijo-suave" data-action="fijo-reactivar-ya" data-id="${esc(c.id)}" aria-label="${esc(`Reactivar ${nombreDelFijo(c)}`)}">Reactivar</button>`,
});

const _yaTermino = c => _renglon({
  p: { c, id: c.id }, dia: _dia(icon('check'), '', 'contorno'), sub: c.fechaFin ? `Hasta el ${fechaLarga(c.fechaFin, hoy())}` : '', dicho: `${nombreDelFijo(c)}, ya terminó`,
});

const _lista = (filas, clase = 'fijo-renglones') => `<ul class="${clase}" role="list">${filas.join('')}</ul>`;

/** "¿Pagaste algo más?": escribirlo, decirlo o leer la factura. */
const _ALGO_MAS = `
      <div class="fijo-algo" role="group" aria-label="Anotar un pago">
        <button type="button" class="fijo-algo__abre" data-action="fijo-anotar" aria-haspopup="dialog"><b>¿Pagaste algo más?</b><span>Escríbelo, dilo o lee la factura</span></button>
        <button type="button" class="fijo-algo__icono" data-action="fijo-anotar" data-como="voz" aria-haspopup="dialog" aria-label="Decirlo">${icon('micro')}</button>
        <button type="button" class="fijo-algo__icono" data-action="fijo-anotar" data-como="foto" aria-haspopup="dialog" aria-label="Leer la factura">${icon('camara')}</button>
      </div>`;

const _AGREGAR = `<button type="button" class="dia-enlace dia-enlace--fin fijo-agregar" data-action="fijo-agregar" aria-haspopup="dialog">${icon('plus')}<span>Agregar un pago fijo</span></button>`;

function _vacio() {
  return `
    <p class="dia-vacio fijo-vacio">Anota una sola vez lo que pagas cada mes. Finko te lo recuerda antes de cada fecha.</p>
    <h2 class="fijo-pregunta">¿Con cuál empiezas?</h2>
    <div class="fijo-empezar">${PARA_EMPEZAR.map(([nombre, dibujo]) => `<button type="button" class="ficha-parte" data-action="fijo-agregar" data-nombre="${nombre}" aria-haspopup="dialog">${iconoCategoria(dibujo)}<span>${nombre}</span></button>`).join('')}</div>
    <button type="button" class="ini-boton ini-boton--dinero fijo-otro" data-action="fijo-agregar" aria-haspopup="dialog">Anotar otro pago</button>`;
}

/** Avanzado: cuánto suman los fijos de este mes y del que sigue. */
function _comparacion(m) {
  const siguiente = mesMas(prefijoMesBloque(), 1);
  const otro = fijosDelBloque(siguiente);
  const teja = (titulo, n, nota) => { const v = plataFijos(n); return `<p><b>${titulo}</b><span class="dia-cifra dia-ritmo__monto" style="--n:${v.length}">${esc(v)}</span><span>${esc(nota)}</span></p>`; };
  return `<div class="dia-ritmo fijo-comparacion">${teja(`Fijos de ${mesDe(prefijoMesBloque())}`, m.falta + m.pagado, 'Lo pagado y lo que falta')}${teja(`Fijos de ${mesDe(siguiente)}`, otro.falta + otro.pagado, puedenCambiar(otro.cambian) || incluyeEstimados(otro.enMoneda) || _pagos(otro.cuantos))}</div>`;
}

const _seccion = (contenido, clase = '') => `<section class="fijo-bloque${clase}">${contenido}</section>`;

/** Lo de abajo: vencido, esta semana, después, pagado y lo que no se suma. */
export function htmlAbajoFijos(m = fijosDelBloque()) {
  if (!m.hay) return `<div data-parte="fijos">${_vacio()}</div>`;
  const nivel = nivelActual();
  const mes = mesDe(prefijoMesBloque());
  const varios = m.cuantos - m.hechos > 1;
  const suma = m.falta + m.pagado;
  const conPeso = nivel === 'avanzado' && !montosOcultos('fijos') && suma > 0;
  const peso = monto => (conPeso ? `${Math.round((monto / suma) * 100)} %` : '');
  const partes = [];

  if (m.vencidos.length) {
    const [primero, ...otros] = _unoPorFijo(m.vencidos);
    partes.push(_seccion(_titulo('Vencido') + _grande(primero, { conMonto: varios, nivel }) + (otros.length ? _lista(otros.map(_porPagar), 'fijo-filas') : '')));
  }
  if (m.momento === 'ahora') {
    const [primero, ...tambien] = m.semana;
    const nada = !primero && m.vencidos.length ? `<p class="fijo-nada">No tienes nada más por pagar${m.despues.length ? ' esta semana' : ''}.</p>` : '';
    partes.push(_seccion(`${primero || nada ? _titulo('Esta semana') : ''}${primero ? _grande(primero, { conMonto: varios, nivel }) : nada}${_ALGO_MAS}`));
    if (tambien.length) partes.push(_seccion(_titulo('También esta semana') + _lista(tambien.map(_porPagar), 'fijo-filas')));
    if (m.despues.length) partes.push(_seccion(_titulo(`Después, en ${mes}`) + _lista(m.despues.map(_porPagar), 'fijo-filas')));
  }
  if (nivel === 'avanzado' && m.momento !== 'antes' && suma > 0) partes.push(_comparacion(m));
  if (m.momento !== 'ahora') {
    const vienen = [...m.semana, ...m.despues];
    if (vienen.length) {
      partes.push(_seccion(_titulo('Lo que viene') + _lista(vienen.map((p) => {
        const { cerca, valor } = _monto(p);
        const sub = _enSuMoneda(p.c) || (p.automatico ? 'El banco lo descuenta solo' : _cuota(p.cuota) || (p.estimado ? textoCambia(p.c) : p.c.frecuencia && p.c.frecuencia !== 'Mensual' ? cadaCuanto(p.c) : ''));
        return _renglon({ p, dia: _dia(diaDelMes(p.fecha), `<span>${diaSemanaCorto(p.fecha)}</span>`, 'pagada'), sub, valor, cerca, dicho: _dicho(p, `el ${fechaLarga(p.fecha, hoy())}`), extra: ` data-mes="${p.fecha.slice(0, 7)}"` });
      }))));
    }
  }
  if (m.pagados.length) {
    partes.push(_seccion(_titulo(m.momento === 'ahora' ? 'Pagado este mes' : `Pagado en ${mes}`, plataFijos(m.pagado))
      + (conPeso ? '<p class="fijo-nada">El % dice cuánto pesa cada pago en tus fijos del mes.</p>' : '')
      + _lista(m.pagados.map(x => _pagado(x, { nivel, peso: peso(x.monto) })))));
  }
  if (m.noTocan.length) partes.push(_seccion(`${_titulo(m.momento === 'ahora' ? 'Este mes no tocan' : `En ${mes} no tocan`)}<p class="fijo-nada">No se suman en ${mes}.</p>${_lista(m.noTocan.map(_noToca))}`));
  if (m.pausados.length) partes.push(_seccion(_titulo('En pausa') + _lista(m.pausados.map(_enPausa))));
  if (m.terminados.length) partes.push(_seccion(_titulo('Ya terminaron') + _lista(m.terminados.map(_yaTermino))));
  if (m.momento !== 'antes') partes.push(_AGREGAR);
  return `<div class="fijo-partes" data-parte="fijos">${partes.join('')}</div>`;
}

/** Cómo va un mes, para la hoja "¿Qué mes quieres ver?". */
export function resumenDelMes(prefijoMes) {
  const m = fijosDelBloque(prefijoMes);
  const faltan = m.cuantos - m.hechos;
  if (!m.cuantos) return 'Sin pagos';
  if (!faltan) return 'Todo pagado';
  if (m.momento === 'despues') return `${_pagos(faltan)} por venir`;
  return `${faltan === 1 ? 'Falta' : 'Faltan'} ${_pagos(faltan)}`;
}

