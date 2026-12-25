/**
 * compromisos/views/fijos.js - Fijos en el teléfono (ADR 277): cuánto falta
 * pagar en el mes, una hoja por pago, lo que toca esta semana y lo ya pagado.
 * `hero.js` y `lista.js` lo llaman en la pestaña Fijos bajo 1024px. Lee S; no
 * lo cambia. Las cuentas: `logic/fijos-mes.js`; lo que se abre al tocar:
 * `ui/recibo-fijo.js`.
 */

import { S } from '../../../core/state.js';
import { logoEnElNombre, marcaDePago } from '../../../infra/fila-pago.js';
import { icon } from '../../../infra/icons.js';
import { mesBloque, nombreMes, prefijoMesBloque } from '../../../infra/mes-bloque.js';
import { avisoDeTasaVieja, cobroDelFijo, lineaDelCobro, queEsLaTrm } from '../../../infra/cobro-textos.js';
import { esFijoEnOtraMoneda, textoEnMoneda } from '../../../infra/monedas.js';
import { nivelActual } from '../../../infra/nivel.js';
import { montosOcultos } from '../../../infra/privacidad.js';
import { SALDO_MASCARA } from '../../../infra/render.js';
import { esc, f, hoy, htmlEnLineas, juntasSegun } from '../../../infra/utils.js';
import {
  cadaCuanto, conArticulo, cuandoToca, diaDelMes, diaSemana, diaSemanaCorto, fechaLarga, franjaDe, incluyeEstimados, mesCorto, mesDe, nombreDelFijo, puedenCambiar, textoCambia,
} from '../fijos-textos.js';
import { cambiaElValor, esEstimado, fijosDelMes, mesMas } from '../logic/fijos-mes.js';

/** Con más hojas que estas, van chicas y sin dibujo. */
const HOJAS_GRANDES = 8;
/** Lo vencido va en su tarjeta; con más que estos, los demás siguen en una lista. */
const VENCIDOS_EN_TARJETA = 3;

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

/** Cuántos van y qué más hay que saber: un dato en cada renglón. */
function _cuantos(m) {
  if (!m.cuantos) return [m.hay ? 'Este mes no toca ningún pago' : 'Todavía no hay pagos fijos'];
  const cambian = m.momento === 'antes' ? '' : `${puedenCambiar(m.cambian)} ${incluyeEstimados(m.enMoneda)}`.trim();
  if (m.momento === 'despues') return [`${_pagos(m.cuantos)}, sin contar deudas`, cambian];
  if (!m.falta && !m.cuantosFaltan) {
    const sigue = m.momento === 'ahora' && m.proximo ? `Sigue ${conArticulo(nombreDelFijo(m.proximo.c))}, el ${fechaLarga(m.proximo.fecha, hoy())}` : '';
    return [`${_pagos(m.hechos)} ${m.hechos === 1 ? 'hecho' : 'hechos'}`, sigue];
  }
  return [`${m.hechos} de ${m.cuantos} ${m.cuantos === 1 ? 'pagado' : 'pagados'}, sin contar deudas`, cambian];
}

/** Lo de arriba: cuánto falta, la fila de hojas y cuántos van. */
export function htmlArribaFijos(m = fijosDelBloque()) {
  const { anio, mes } = mesBloque();
  const nombre = nombreMes(mes).toLowerCase() + (anio === new Date().getFullYear() || m.momento === 'despues' ? '' : ` de ${anio}`);
  const listo = m.cuantos > 0 && m.hechos === m.cuantos;
  const boton = `<button type="button" class="dia-mes" data-action="fijo-elegir-mes" aria-haspopup="dialog" aria-label="Cambiar de mes, ahora ${nombre}">${nombre}${icon('chevron-down')}</button>`;
  const cifra = listo ? 'Todo pagado' : plataFijos(m.falta);
  return `
    <div class="dia-cabeza fijo-cabeza portada" data-parte="fijos">
      <p class="dia-cabeza__mes">${listo ? 'Tus fijos de' : m.momento === 'antes' ? 'Quedó sin pagar en' : 'Falta pagar en'} ${boton}</p>
      <p class="dia-cabeza__total"><span class="dia-total dia-cifra" style="--n:${cifra.length}">${esc(cifra)}</span></p>
      ${_hojas(m)}
      <p class="dia-cabeza__cuantos">${htmlEnLineas(_cuantos({ ...m, cuantosFaltan: m.cuantos - m.hechos }).filter(Boolean).map(t => esc(t.replace(/\.$/, ''))))}</p>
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

const _nombre = c => `<b class="fijo-nombre">${logoEnElNombre(marcaDePago(c))}${esc(nombreDelFijo(c))}</b>`;

const _sinMarcar = p => `${p.sinMarcar} pagos sin marcar`;

/** Qué dice el botón: uno que cambia primero pregunta cuánto llegó; uno que descuenta el banco se confirma. */
const _paraPagar = p => (p.estimado ? 'Anotar cuánto llegó' : p.automatico && p.dias <= 0 ? 'Ya lo descontaron' : 'Ya lo pagué');

/** Antes de su fecha, uno que descuenta el banco no se marca. */
const _sePuedePagar = p => !(p.automatico && p.dias > 0);

/** Con otra moneda: a cuánto está, si el dato es viejo y qué es la TRM. */
function _otraMoneda(p, nivel) {
  const cobro = _enSuMoneda(p.c) ? cobroDelFijo(p.c) : null;
  if (!cobro) return [];
  const trm = queEsLaTrm(cobro.cot, nivel);
  return [esc(lineaDelCobro({ ...cobro, estimado: true }, nivel)), cobro.vieja ? `${icon('sin-internet')}${esc(avisoDeTasaVieja(cobro.moneda))}` : '', trm].filter(Boolean);
}

/**
 * El pago que sigue, o uno que se venció: cuándo, encima; el día, el nombre y el
 * valor en grande (ADR 312 D1). `lleno`: es el botón que manda en la pantalla.
 */
function _tarjeta(p, { conMonto, nivel, lleno = true }) {
  const vencido = p.dias < 0;
  const { cerca, valor } = _monto(p);
  const nombre = nombreDelFijo(p.c);
  const datos = [
    ...(p.sinMarcar > 1 ? [_sinMarcar(p), 'Este es el más viejo'] : []),
    ...(p.automatico && !vencido ? ['El banco lo descuenta solo', p.dias > 0 ? 'Ese día lo confirmas con un toque' : ''] : []),
    ...(_esUltima(p.cuota) ? ['Es la última cuota', 'Después ya no vuelve'] : [_cuota(p.cuota)]),
    p.estimado && nivel !== 'principiante' ? textoCambia(p.c) : '',
  ].filter(Boolean).map(esc);
  const notas = _otraMoneda(p, nivel);
  if (nivel === 'principiante' && !vencido && !p.automatico && p.dias > 1) notas.push('Lo verás en Inicio unos días antes');
  const texto = _paraPagar(p);
  return `
      <article class="gru-cosa fijo-toca">
        <p class="gru-franja" data-grupo="${vencido ? 'urgente' : 'pendientes'}">${icon(vencido ? 'sello-urgente' : 'sello-pendientes')}<span>${esc(franjaDe(p.dias))}</span></p>
        <div class="gru-cosa__hoja">
          <button type="button" class="fijo-toca__abre" ${_abrir(p, _dicho(p, franjaDe(p.dias)))}>
            <span class="fijo-calendario" aria-hidden="true"><span>${p.fecha.slice(0, 7) === hoy().slice(0, 7) || !vencido ? diaSemana(p.fecha) : mesDe(p.fecha)}</span><b>${diaDelMes(p.fecha)}</b></span>
            <span class="fijo-textos">${_nombre(p.c)}${datos.map(d => `<span>${d}</span>`).join('')}</span>
          </button>
          ${conMonto || p.estimado || p.enMoneda ? `<p class="gru-cosa__monto" style="--n:${valor.length}">${cerca ? '<small>Cerca de</small> ' : ''}${esc(valor)}</p>` : ''}
          ${notas.length ? `<p class="gru-cosa__dato">${htmlEnLineas(notas)}</p>` : ''}
          ${_sePuedePagar(p) ? `<button type="button" class="ini-boton ini-boton--${lleno ? 'parte' : 'tono'}" data-action="fijo-pagar" data-id="${esc(p.id)}"${_delMesVisto()} aria-label="${esc(`${texto}: ${nombre}`)}">${lleno ? icon(p.estimado ? 'boton-agrega' : 'boton-listo') : ''}${texto}</button>` : ''}
        </div>
      </article>`;
}

/** Un pago que falta, en su renglón, con la casilla para marcarlo de una vez. */
function _porPagar(p) {
  const nombre = nombreDelFijo(p.c);
  const cuando = cuandoToca(p.fecha, hoy());
  const { cerca, valor } = _monto(p);
  const cada = p.c.frecuencia && !['Mensual', 'Semanal', 'Quincenal', 'Diario'].includes(p.c.frecuencia) ? cadaCuanto(p.c) : '';
  const detalle = p.sinMarcar > 1 ? _sinMarcar(p) : p.automatico ? 'El banco lo descuenta solo' : _enSuMoneda(p.c) || (_esUltima(p.cuota) ? 'Última cuota' : _cuota(p.cuota)) || cada;
  return _renglon({
    p, dia: _dia(diaDelMes(p.fecha), `<span>${p.dias < 0 ? mesCorto(p.fecha) : diaSemanaCorto(p.fecha)}</span>`, p.dias < 0 ? 'vencida' : ''), dicho: _dicho(p, cuando),
    monto: `<b class="fijo-monto">${cerca ? 'Cerca de ' : ''}<span>${esc(valor)}</span></b>`, sub: [cuando, detalle], clase: p.dias < 0 ? ' fijo-renglon--vencido' : '',
    despues: _sePuedePagar(p) ? `<button type="button" class="fijo-marcar" data-action="fijo-pagar" data-id="${esc(p.id)}"${_delMesVisto()} aria-label="${esc(`${_paraPagar(p)}: ${nombre}`)}"><span class="casilla casilla--derecha"></span></button>` : '',
  });
}

/** Un renglón: el día, el nombre, hasta dos datos y, al final, el valor o lo que se puede hacer. */
function _renglon({ p, dia = '', monto = '', sub = [], valor, cerca = false, debajo = '', dicho, extra = '', despues = '', clase = '' }) {
  const nombre = nombreDelFijo(p.c);
  return `
        <li class="fijo-renglon${clase}">
          <button type="button" class="fijo-renglon__abre" ${_abrir(p, dicho, extra)}>
            ${dia}
            <span class="fijo-textos" style="--p:${_palabraLarga(nombre)}">${_nombre(p.c)}${monto}${sub.filter(Boolean).map(t => `<span>${esc(t)}</span>`).join('')}</span>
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
    _esUltima(x.cuota) ? 'Última cuota' : _cuota(x.cuota),
    x.pago.veces > 1 ? `${x.pago.veces} pagos juntos` : '',
    x.pago.enMoneda && !oculto ? textoEnMoneda(x.pago.enMoneda.montoOriginal, x.pago.enMoneda.moneda) : '',
    x.automatico ? 'Se descontó solo' : '',
    comparado || (cambiaElValor(x.c) ? textoCambia(x.c) : ''),
  ].find(Boolean) ?? '';
  return _renglon({
    p: x, dia: _dia(diaDelMes(x.fecha ?? x.pago.fecha), icon('check')), sub: [sub, _esUltima(x.cuota) && sub === 'Última cuota' ? 'Ya terminaste' : ''], debajo: peso, valor: plataFijos(x.monto), extra: ` data-pago="${esc(x.pago.id)}"`,
    dicho: `${nombreDelFijo(x.c)}, ${oculto ? 'monto oculto' : f(x.monto)}, pagado el ${diaDelMes(x.pago.fecha)}`,
  });
}

function _noToca(x) {
  const monto = Number(x.c.monto) || 0;
  const vuelve = x.fecha ? `Vuelve en ${mesDe(x.fecha)}` : 'Ponle el día en que se paga';
  return _renglon({
    p: x, dia: x.fecha ? _dia(diaDelMes(x.fecha), `<span>${mesCorto(x.fecha)}</span>`, 'contorno') : _dia(icon('agenda'), '', 'contorno'),
    sub: [cadaCuanto(x.c), vuelve], valor: plataFijos(monto), cerca: (esEstimado(x.c, x.fecha) || esFijoEnOtraMoneda(x.c)) && !montosOcultos('fijos'), dicho: `${nombreDelFijo(x.c)}, ${vuelve.toLowerCase()}`,
  });
}

const _enPausa = c => _renglon({
  p: { c, id: c.id }, sub: [`${_enSuMoneda(c) || plataFijos(Number(c.monto) || 0)} ${cadaCuanto(c).toLowerCase()}`], dicho: `${nombreDelFijo(c)}, en pausa`,
  despues: `<button type="button" class="ini-boton ini-boton--tono fijo-reactivar" data-action="fijo-reactivar-ya" data-id="${esc(c.id)}" aria-label="${esc(`Reactivar ${nombreDelFijo(c)}`)}">Reactivar</button>`,
});

const _yaTermino = c => _renglon({
  p: { c, id: c.id }, dia: _dia(icon('check'), '', 'contorno'), sub: [c.fechaFin ? `Hasta el ${fechaLarga(c.fechaFin, hoy())}` : ''], dicho: `${nombreDelFijo(c)}, ya terminó`,
});

const _lista = (filas, clase = '') => `<ul class="fijo-lista juntas casillas${clase}" role="list">${filas.join('')}</ul>`;

const _vacio = () => `
    <p class="dia-vacio">Anota una sola vez lo que pagas cada mes. Lo verás en Inicio unos días antes.</p>
    <button type="button" class="ini-boton ini-boton--parte dia-vacio__boton" data-action="registrar-segun-seccion">${icon('boton-agrega')}<span>Agregar un pago fijo</span></button>`;

/** Avanzado: cuánto suman los fijos de este mes y del que sigue. */
function _comparacion(m) {
  const siguiente = mesMas(prefijoMesBloque(), 1);
  const otro = fijosDelBloque(siguiente);
  const teja = (titulo, n, nota) => { const v = plataFijos(n); return `<p><b>${titulo}</b><span class="dia-cifra dia-ritmo__monto" style="--n:${v.length}">${esc(v)}</span><span>${esc(nota.replace(/\.$/, ''))}</span></p>`; };
  return `<div class="dia-ritmo fijo-comparacion ${juntasSegun(plataFijos(m.falta + m.pagado), plataFijos(otro.falta + otro.pagado))}">${teja(`Fijos de ${mesDe(prefijoMesBloque())}`, m.falta + m.pagado, 'Lo pagado y lo que falta')}${teja(`Fijos de ${mesDe(siguiente)}`, otro.falta + otro.pagado, puedenCambiar(otro.cambian) || incluyeEstimados(otro.enMoneda) || _pagos(otro.cuantos))}</div>`;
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
  const peso = (monto) => { const n = Math.round((monto / suma) * 100); return conPeso ? (n < 1 ? 'menos del 1 %' : `${n} %`) : ''; };
  const partes = [];

  if (m.vencidos.length) {
    const vencidos = _unoPorFijo(m.vencidos);
    const cuantos = vencidos.length > VENCIDOS_EN_TARJETA ? 1 : vencidos.length;
    const resto = vencidos.slice(cuantos);
    partes.push(_seccion(_titulo('Vencido') + vencidos.slice(0, cuantos).map((p, i) => _tarjeta(p, { conMonto: varios, nivel, lleno: i === 0 })).join('') + (resto.length ? _lista(resto.map(_porPagar)) : '')));
  }
  if (m.momento === 'ahora') {
    const [primero, ...tambien] = m.semana;
    const nada = !primero && m.vencidos.length ? `<p class="fijo-nada">No tienes nada más por pagar${m.despues.length ? ' esta semana' : ''}</p>` : '';
    if (primero || nada) partes.push(_seccion(_titulo('Esta semana') + (primero ? _tarjeta(primero, { conMonto: varios, nivel, lleno: !m.vencidos.length }) : nada)));
    if (tambien.length) partes.push(_seccion(_titulo('También esta semana') + _lista(tambien.map(_porPagar))));
    if (m.despues.length) partes.push(_seccion(_titulo(`Después, en ${mes}`) + _lista(m.despues.map(_porPagar))));
  }
  if (nivel === 'avanzado' && m.momento !== 'antes' && suma > 0) partes.push(_comparacion(m));
  if (m.momento !== 'ahora') {
    const vienen = [...m.semana, ...m.despues];
    if (vienen.length) {
      partes.push(_seccion(_titulo('Lo que viene') + _lista(vienen.map((p) => {
        const { cerca, valor } = _monto(p);
        const sub = _enSuMoneda(p.c) || (p.automatico ? 'El banco lo descuenta solo' : _cuota(p.cuota) || (p.estimado ? textoCambia(p.c) : p.c.frecuencia && p.c.frecuencia !== 'Mensual' ? cadaCuanto(p.c) : ''));
        return _renglon({ p, dia: _dia(diaDelMes(p.fecha), `<span>${diaSemanaCorto(p.fecha)}</span>`), sub: [sub], valor, cerca, dicho: _dicho(p, `el ${fechaLarga(p.fecha, hoy())}`), extra: ` data-mes="${p.fecha.slice(0, 7)}"` });
      }))));
    }
  }
  if (m.pagados.length) {
    partes.push(_seccion(_titulo(m.momento === 'ahora' ? 'Pagado este mes' : `Pagado en ${mes}`, plataFijos(m.pagado))
      + (conPeso ? '<p class="fijo-nada">El % dice cuánto pesa cada pago en tus fijos del mes.</p>' : '')
      + _lista(m.pagados.map(x => _pagado(x, { nivel, peso: peso(x.monto) })))));
  }
  if (m.noTocan.length) partes.push(_seccion(`${_titulo(m.momento === 'ahora' ? 'Este mes no tocan' : `En ${mes} no tocan`)}<p class="fijo-nada">No se suman en ${mes}.</p>${_lista(m.noTocan.map(_noToca))}`));
  if (m.pausados.length) partes.push(_seccion(_titulo('En pausa') + _lista(m.pausados.map(_enPausa), ' fijo-pausas')));
  if (m.terminados.length) partes.push(_seccion(_titulo('Ya terminaron') + _lista(m.terminados.map(_yaTermino))));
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

