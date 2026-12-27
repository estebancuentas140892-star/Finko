/**
 * compromisos/views/deudas-telefono.js - Deudas en el teléfono (ADR 283):
 * cuánto se debe, lo que toca este mes, qué pagar primero y las deudas en
 * orden. `hero.js` y `lista.js` lo llaman en la pestaña Deudas bajo 1024px.
 * Lee S; no lo cambia. Las cuentas: `logic/deudas-plan.js`; las palabras:
 * `deudas-textos.js`; lo que se abre al tocar: `ui/recibo-deuda.js`.
 */

import { S } from '../../../core/state.js';
import { htmlCuadrosParaEmpezar } from '../../../infra/cuadros.js';
import { logoEnElNombre, marcaDePago } from '../../../infra/fila-pago.js';
import { icon } from '../../../infra/icons.js';
import { usuraHoy } from '../../../infra/indicadores.js';
import { nivelActual } from '../../../infra/nivel.js';
import { htmlOjoTarjeta, montosOcultos } from '../../../infra/privacidad.js';
import { SALDO_MASCARA } from '../../../infra/render.js';
import { esc, f, hoy, juntasSegun } from '../../../infra/utils.js';
import { deudasDeHoy } from '../acciones-deuda.js';
import {
  NOMBRE_FORMA, QUE_HACE, cuandoVence, cuotasQueFaltan, deQuien, enFrase, enUnaFrase, fechaConAnio, mayuscula, mesDe, mesYAnio, meses, miles, nombreDeuda, porciento, queHacer, recomendacion, vaPrimero,
} from '../deudas-textos.js';
import { diaDelMes, diaSemana, diaSemanaCorto } from '../fijos-textos.js';
import { comprasACuotas } from '../logic/compras.js';
import { esTarjeta, proximaFecha } from '../logic/deudas-plan.js';

/**
 * Lo que cambia con el nivel, todo aquí: así Deudas se acorta o se alarga sin
 * tocar el resto. `corta`: solo cuánto debe, qué paga ahora y en qué orden; lo
 * demás se abre en "Ver mi plan" (ADR 285).
 */
const _VE = {
  principiante: { corta: true, lasDosFormas: false, cuantosMeses: false, tejas: false, tasa: false },
  intermedio:   { corta: false, lasDosFormas: true, cuantosMeses: false, tejas: false, tasa: false },
  avanzado:     { corta: false, lasDosFormas: true, cuantosMeses: true, tejas: true, tasa: true },
};
const _ve = () => _VE[nivelActual()] ?? _VE.principiante;

/** Con quién se puede tener la primera deuda. La tarjeta no: se crea en Mis cuentas y su deuda sale sola al usarla (ADR 334). */
const A_QUIEN = [['persona', 'Persona', 'i-personales', '#fd93c7'], ['banco', 'Banco', 'i-cuentas', '#59a7d8'], ['cooperativa', 'Cooperativa', 'i-handshake', '#be9afd'], ['almacen', 'Almacén', 'i-bolsa', '#6ed8ad'], ['tienda', 'Tienda', 'c-tienda', '#fea975']]
  .map(([valor, nombre, dibujo, color]) => ({ valor, nombre, dibujo, color }));

export const plataDeudas = n => (montosOcultos('deudas') ? SALDO_MASCARA : f(n));

/** Lo que se está mirando: la otra forma abierta (Principiante) y lo último que cambió en el orden. */
const _vista = { otraForma: false, nota: '' };
export const alternarOtraForma = () => { _vista.otraForma = !_vista.otraForma; };
export const decirQueCambio = (nota) => { _vista.nota = nota; };

const _barra = (pct, clase = '') => `<span class="deu-barra${clase}" aria-hidden="true"><i style="width:${pct}%"></i></span>`;
const _titulo = texto => `<div class="dia-titulo fijo-titulo"><h2>${esc(texto)}</h2></div>`;
const _seccion = contenido => `<section class="fijo-bloque">${contenido}</section>`;
const _palabraLarga = texto => Math.min(20, Math.max(...texto.split(/\s+/).map(t => t.length)));
const _logo = c => logoEnElNombre(marcaDePago(c)) || `<span class="deu-icono" aria-hidden="true">${icon(esTarjeta(c) ? 'deudas' : c.tipo === 'deuda-personal' ? 'personales' : 'cuentas')}</span>`;

// ── LO QUE DEBES ─────────────────────────────────────────────────

/** En la vista corta, cuándo termina está en "Ver mi plan"; con una sola deuda no hay plan y se queda arriba. */
const _enElPlan = m => _ve().corta && Boolean(m.plan);

function _cuandoTermina(m) {
  const vivas = m.deudas.map(d => d.c);
  const faltan = m.sinFecha.filter(d => !d.noBaja);
  const nota = !faltan.length ? '' : faltan.length === m.deudas.length && !m.termina ? '' : faltan.length === 1 ? `Lo ${deQuien(faltan[0].c, vivas)} no tiene fecha.` : `${faltan.length} deudas no tienen fecha.`;
  const bajo = m.bajado > 0 ? `Ya bajaste ${plataDeudas(m.bajado)}.` : '';
  const noBajan = m.sinFecha.filter(d => d.noBaja);
  // Con una que no baja, el total no termina: la fecha es solo la de las demás.
  const suben = noBajan.length ? `Con su cuota, ${noBajan.length === 1 ? `${enFrase(noBajan[0].c, vivas)} no baja` : `${noBajan.length} deudas no bajan`}.${m.termina ? ` Lo demás termina en ${mesYAnio(m.termina)}.` : ''}` : '';
  const seSabe = m.termina && !noBajan.length;
  const titulo = seSabe ? `Terminas en ${mesYAnio(m.termina)}` : 'Todavía sin fecha para terminar';
  return `<p class="deu-termina">${titulo}</p><p>${esc([seSabe ? 'Si pagas tus cuotas a tiempo.' : noBajan.length ? '' : 'Abona cuando puedas.', bajo, suben, nota].filter(Boolean).join(' '))}</p>`;
}

/** Lo de arriba: cuánto se debe, cuánto ha bajado y cuándo termina. */
export function htmlArribaDeudas(m = deudasDeHoy()) {
  if (!m.deudas.length) {
    return `<div class="dia-cabeza fijo-cabeza portada" data-parte="deudas"><p class="deu-vacio">${m.hay ? 'Ya no debes nada' : 'No tienes deudas anotadas'}</p><p>${m.hay ? 'Terminaste todas tus deudas.' : 'Aquí va lo que tú debes. Finko te dice qué pagar, cuándo y cómo salir antes.'}</p></div>`;
  }
  const cifra = plataDeudas(m.debes);
  return `
    <div class="dia-cabeza fijo-cabeza portada" data-parte="deudas">
      <p class="dia-cabeza__mes">Debes en total</p>
      <p class="dia-cabeza__total"><span class="dia-total dia-cifra" style="--n:${cifra.length}">${esc(cifra)}</span>${htmlOjoTarjeta(montosOcultos('deudas'), 'ojo-cifra')}</p>
      ${_enElPlan(m) ? '' : _barra(m.pct, ' deu-barra--total') + _cuandoTermina(m)}
    </div>`;
}

// ── ESTE MES ─────────────────────────────────────────────────────

const _queCuota = (c, vivas) => (esTarjeta(c) ? nombreDeuda(c) : `Cuota ${deQuien(c, vivas)}`);
const _etiqueta = (p, clase = '') => (p.dias < 0
  ? `<span class="deu-vencio">${icon('alert')}${esc(cuandoVence(p, hoy()))}</span>`
  : `<span${clase}>${esc(cuandoVence(p, hoy()))}</span>`);
const _atrasadas = p => (p.pendientes > 1 ? `Llevas ${p.pendientes} cuotas sin marcar.` : '');

function _laQueToca(p, vivas) {
  const nombre = _queCuota(p.c, vivas);
  const valor = plataDeudas(p.monto);
  return `
      <section class="fijo-grande deu-toca${p.dias < 0 ? ' fijo-grande--vencido' : ''}">
        <button type="button" class="fijo-grande__abre" data-action="deuda-ver" data-id="${esc(p.id)}" aria-haspopup="dialog" aria-label="${esc(`${nombre}, ${montosOcultos('deudas') ? 'monto oculto' : valor}, ${cuandoVence(p, hoy()).toLowerCase()}. Ver detalle`)}">
          <span class="fijo-grande__textos">
            <b class="fijo-nombre" style="--p:${_palabraLarga(nombre)}">${logoEnElNombre(marcaDePago(p.c))}${esc(nombre)}</b>
            ${_etiqueta(p)}
            <span class="fijo-grande__monto">${esTarjeta(p.c) ? 'Pago mínimo' : ''}<b class="dia-cifra" style="--n:${valor.length}">${esc(valor)}</b></span>
          </span>
          <span class="fijo-calendario" aria-hidden="true"><span>${p.fecha.slice(0, 7) === hoy().slice(0, 7) ? diaSemana(p.fecha) : mesDe(p.fecha)}</span><b>${diaDelMes(p.fecha)}</b></span>
        </button>
        ${_atrasadas(p) ? `<p class="fijo-grande__nota">${_atrasadas(p)}</p>` : ''}
        <button type="button" class="ini-boton ini-boton--dinero" data-action="deuda-pagar" data-id="${esc(p.id)}" aria-label="${esc(`Ya lo pagué: ${nombre}`)}">Ya lo pagué</button>
      </section>`;
}

function _tambien(p, vivas) {
  const nombre = _queCuota(p.c, vivas);
  return `
        <li class="fijo-fila${p.dias < 0 ? ' fijo-fila--vencida' : ''}">
          <button type="button" class="fijo-fila__abre" data-action="deuda-ver" data-id="${esc(p.id)}" aria-haspopup="dialog">
            <span class="fijo-dia fijo-dia--blanca" aria-hidden="true">${diaDelMes(p.fecha)}<span>${p.fecha.slice(0, 7) === hoy().slice(0, 7) ? diaSemanaCorto(p.fecha) : mesDe(p.fecha).slice(0, 3)}</span></span>
            <span class="fijo-textos" style="--p:${_palabraLarga(nombre)};--m:${plataDeudas(p.monto).length}"><b class="fijo-nombre">${logoEnElNombre(marcaDePago(p.c))}${esc(nombre)}</b><b class="fijo-monto"><span>${esc(plataDeudas(p.monto))}</span></b>${_etiqueta(p)}</span>
          </button>
          <button type="button" class="fijo-casilla" data-action="deuda-pagar" data-id="${esc(p.id)}" aria-label="${esc(`Ya lo pagué: ${nombre}`)}">${icon('check')}</button>
        </li>`;
}

/** Lo que toca este mes o, si ya está, lo que sigue. */
function _esteMes(m) {
  const vivas = m.deudas.map(d => d.c);
  const [primero, ...otros] = m.porPagar;
  if (primero) {
    return _seccion(_titulo('Este mes') + _laQueToca(primero, vivas))
      + (otros.length ? _seccion(`${_titulo('También este mes')}<ul class="fijo-filas juntas" role="list">${otros.map(p => _tambien(p, vivas)).join('')}</ul>`) : '');
  }
  const [sigue] = m.deudas.filter(d => d.cuota > 0).map(d => ({ ...d, fecha: proximaFecha(d.c, false, hoy()) })).filter(d => d.fecha).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const pago = m.deudas.concat(m.terminadas).some(d => (S.gastos ?? []).some(g => g.compromisoId === d.id && !g.consumoTC && g.fecha.startsWith(hoy().slice(0, 7))));
  const que = !sigue ? 'Ninguna tiene fecha. Abona cuando puedas.' : `Sigue ${enFrase(sigue.c, vivas)}, el ${fechaConAnio(sigue.fecha, hoy())}. ${esTarjeta(sigue.c) ? `El mínimo es cerca de ${plataDeudas(sigue.cuota)}.` : `La cuota es de ${plataDeudas(Math.min(sigue.cuota, sigue.saldo))}.`}`;
  return _seccion(`${_titulo('Este mes')}<div class="deu-alDia"><b>${sigue && pago ? `Ya pagaste lo de ${mesDe(hoy())}` : 'No tienes cuotas por pagar'}</b><p>${esc(que)}</p></div>`);
}

// ── QUÉ PAGAR PRIMERO ────────────────────────────────────────────

const _dato = (rotulo, valor, sub = '') => `<p class="deu-dato"><span>${rotulo}</span><span><b>${esc(valor)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</span></p>`;

/** Lo que da una forma: cuándo se termina, cuánto en intereses y cuál acaba primero. */
function _loQueDa(camino, m) {
  if (!camino.completo) return '<p class="deu-sub">Con estas cuotas no se termina. Abona un poco más cada mes.</p>';
  const primera = m.deudas.find(d => d.id === camino.primera.id);
  const intereses = m.deudas.every(d => d.tasaEA === 0) ? 'Nada' : m.faltaInteres.length === m.deudas.length ? 'Falta el dato' : `${m.faltaInteres.length ? 'Por lo menos ' : ''}${plataDeudas(miles(camino.intereses) || camino.intereses)}`;
  return _dato('Terminas todo', mayuscula(mesYAnio(camino.termina)), _ve().cuantosMeses ? `en ${meses(camino.meses)}` : '')
    + _dato('Pagas en intereses', intereses)
    + _dato('Acabas primero', mayuscula(enFrase(primera.c, m.deudas.map(d => d.c))), `en ${mesYAnio(camino.primera.termina)}${camino.primera.sola ? ', con sus cuotas' : ''}`);
}

function _forma(id, m) {
  const elegida = m.plan.elegida === id;
  return `
      <div class="deu-forma" data-elegida="${elegida}">
        <button type="button" class="deu-forma__elige" aria-pressed="${elegida}" data-action="deuda-forma" data-forma="${id}">
          <span class="deu-forma__marca casilla" aria-hidden="true">${icon('check')}</span><b>${NOMBRE_FORMA[id]}</b>${m.plan.recomendada === id ? '<span class="deu-forma__pastilla">Recomendada</span>' : ''}
        </button>
        <p>${QUE_HACE[id]}</p>
        ${_loQueDa(m.plan.formas[id], m)}
      </div>`;
}

/** "Con $100.000 más al mes terminas 4 meses antes y ahorras cerca de $220.000." */
export function loQueAhorra({ plan, extra }) {
  if (!plan?.solo || !plan.con.completo || (!plan.antes && !plan.ahorra) || montosOcultos('deudas')) return '';
  const partes = [plan.antes ? `terminas ${meses(plan.antes)} antes` : '', plan.ahorra >= 1000 ? `ahorras cerca de ${f(miles(plan.ahorra))}` : ''].filter(Boolean);
  return partes.length ? `Con ${f(extra)} más al mes ${partes.join(' y ')}.` : '';
}

const _tapado = texto => (montosOcultos('deudas') ? texto.replace(/\$[\d.]+/g, SALDO_MASCARA) : texto);
const _nota = () => (_vista.nota ? `<p class="deu-nota" role="status">${icon('check')}<span>${esc(_vista.nota)}</span></p>` : '');

/** Cuál forma conviene, por qué y qué da cada una. */
function _formas(m) {
  const { plan } = m;
  const { titulo, razon } = recomendacion(m);
  const recomendada = plan.recomendada || 'avalancha';
  const otra = recomendada === 'avalancha' ? 'bolaNieve' : 'avalancha';
  const lasDos = _ve().lasDosFormas || _vista.otraForma || plan.elegida !== recomendada;
  const formas = plan.recomendada === 'igual' ? `<div class="deu-forma">${_loQueDa(plan.con, m)}</div>`
    : `<div class="deu-formas casillas" role="group" aria-label="Forma de pagar">${_forma(recomendada, m)}${lasDos ? _forma(otra, m) : ''}</div>
      ${_ve().lasDosFormas || plan.elegida !== recomendada ? '' : `<button type="button" class="dia-enlace deu-enlace" data-action="deuda-otra-forma" aria-expanded="${_vista.otraForma}">${_vista.otraForma ? 'Ocultar la otra forma' : 'Ver la otra forma'}</button>`}`;
  const suma = _ve().corta && plan.solo && plan.con.completo ? `<p>Aquí ya sumamos ${plataDeudas(m.extra)} más cada mes.</p>` : '';
  return `
      <div class="deu-razon"><h3>${esc(titulo)}</h3><p>${esc(_tapado(razon))}</p>${vaPrimero(m) ? `<p>${esc(vaPrimero(m))}</p>` : ''}${suma}</div>
      ${formas}`;
}

/** Lo que en la vista corta se abre con "Ver mi plan": cómo vas y las formas de pagar. '' en los demás niveles. */
export function htmlPlanCorto(m) {
  if (!_ve().corta) return '';
  return `<section class="fijo-aparte"><h3>Cómo vas</h3>${_barra(m.pct, ' deu-barra--total')}<div class="deu-razon">${_cuandoTermina(m)}</div></section>
    <section class="fijo-bloque">${_formas(m)}</section>`;
}

function _quePagarPrimero(m) {
  if (!m.plan) return '';
  if (_ve().corta) {
    return _seccion(`${_nota()}<div class="deu-razon deu-razon--corta"><p><b>${esc(_tapado(enUnaFrase(m)))}</b></p><button type="button" class="ini-boton deu-plan-boton" data-action="deuda-plan" aria-haspopup="dialog">Ver mi plan${icon('chevron-right')}</button></div>`);
  }
  const ahorro = loQueAhorra(m);
  return _seccion(`
      ${_titulo('Qué pagar primero')}
      ${_nota()}
      ${_formas(m)}
      <div class="deu-razon">
        ${ahorro ? `<p><b>${esc(ahorro)}</b></p>` : ''}
        ${m.deudas.some(d => d.cuota > 0) ? '<p>Al terminar una deuda, su cuota pasa a la siguiente.</p>' : ''}
        ${m.orden.some(d => d.noAlcanza) ? '<p>Este mes, lo que tienes libre no alcanza para abonar de más.</p>' : ''}
        <button type="button" class="ini-boton deu-plan-boton" data-action="deuda-plan" aria-haspopup="dialog">Ver mi plan</button>
      </div>`);
}

/** Avanzado: lo que cuesta deber y la que más cobra, con el máximo legal si hoy se sabe. */
function _tejas(m) {
  if (!_ve().tejas || !(m.interesDelMes > 0)) return '';
  const alta = [...m.deudas].sort((a, b) => (b.tasaEA ?? 0) - (a.tasaEA ?? 0))[0];
  const tope = usuraHoy();
  const teja = (titulo, valor, nota) => `<p><b>${titulo}</b><span class="dia-cifra dia-ritmo__monto" style="--n:${valor.length}">${esc(valor)}</span><span>${esc(nota)}</span></p>`;
  const interes = plataDeudas(miles(m.interesDelMes) || m.interesDelMes);
  return `<div class="dia-ritmo ${juntasSegun(interes)}">${teja('Intereses al mes', interes, 'Lo que te cuesta deber')}${teja('El más alto', porciento(alta.tasaEA), `${mayuscula(enFrase(alta.c, m.deudas.map(d => d.c)))}, al año.${tope ? ` Como guía, el máximo legal de ${mesDe(hoy())} es ${porciento(tope.valor)}.` : ''}`)}</div>`;
}

// ── TUS DEUDAS ───────────────────────────────────────────────────

/** Cómo va: las compras de una tarjeta, las cuotas que faltan o que no tiene fecha. */
function _comoVa(d) {
  const compras = esTarjeta(d.c) ? comprasACuotas(d.c, S.gastos ?? [], hoy()).length : 0;
  const base = compras ? `${compras === 1 ? '1 compra' : `${compras} compras`} por pagar` : d.noBaja ? 'La cuota no la baja' : d.cuota ? cuotasQueFaltan(d) : 'Sin fecha';
  const tasa = d.tasaEA === null ? 'Falta su interés' : !_ve().tasa ? '' : d.tasaEA > 0 ? `${porciento(d.tasaEA)} al año` : 'Sin interés';
  return [base, tasa].filter(Boolean).join('. ');
}

/** Una sola indicación. La primera, y la que no baja, dicen además qué hacer. */
function _ordenCorto(d, i, q, m) {
  if (i && d.que !== 'sube') return `<span class="deu-sub">${esc(q.orden)}</span>`;
  const { sigue, vencidas } = m.plan;
  const hasta = d.que === 'al-dia' && vencidas.length > 1 ? 'Solo hasta ponerte al día.' : d.que === 'al-dia' && sigue && sigue !== d.id ? `Solo hasta ponerte al día. Después sigue ${enFrase(m.deudas.find(x => x.id === sigue).c, m.deudas.map(x => x.c))}.` : q.cuanto;
  return `<b>${esc(q.orden)}</b>${hasta ? `<span>${esc(hasta)}</span>` : ''}`;
}

function _fila(d, i, m) {
  const nombre = nombreDeuda(d.c);
  const varias = m.deudas.length > 1;
  const q = varias ? queHacer(d, { n: i + 1, hoyISO: hoy(), extra: m.extra, plata: plataDeudas }) : null;
  const corta = varias && _ve().corta;
  return `
        <li class="deu-fila">
          <button type="button" class="deu-fila__abre${varias ? '' : ' deu-fila__abre--sola'}" data-action="deuda-ver" data-id="${esc(d.id)}" aria-haspopup="dialog">
            ${varias ? `<span class="deu-numero${i ? '' : ' deu-numero--uno'}">${i + 1}</span>` : ''}
            <span class="deu-fila__textos">
              <span class="deu-fila__nombre" style="--p:${_palabraLarga(nombre)}"><b class="fijo-nombre">${_logo(d.c)}${esc(nombre)}</b><b class="deu-fila__valor">${esc(plataDeudas(d.saldo))}</b></span>
              ${corta ? _ordenCorto(d, i, q, m) : `${_comoVa(d) ? `<span class="deu-sub">${esc(_comoVa(d))}</span>` : ''}
              ${_barra(d.pct)}
              ${q ? `<b class="deu-fila__orden">${esc(q.orden)}</b>${q.cuanto ? `<span>${esc(q.cuanto)}</span>` : ''}` : ''}`}
            </span>
          </button>
        </li>`;
}

const _terminada = d => `
        <li class="fijo-renglon">
          <button type="button" class="fijo-renglon__abre" data-action="deuda-ver" data-id="${esc(d.id)}" aria-haspopup="dialog">
            <span class="fijo-dia fijo-dia--pagada" aria-hidden="true">${icon('check')}</span>
            <span class="fijo-textos"><b class="fijo-nombre">${logoEnElNombre(marcaDePago(d.c))}${esc(nombreDeuda(d.c))}</b><span>${d.pagado > 0 ? `Le pagaste ${esc(plataDeudas(d.pagado))}` : 'No debes nada'}</span></span>
          </button>
        </li>`;

const _AGREGAR = `<button type="button" class="dia-enlace dia-enlace--fin fijo-agregar" data-action="deuda-agregar" aria-haspopup="dialog">${icon('plus')}<span>Agregar una deuda</span></button>`;

const _vacio = () => `
    <h2 class="fijo-pregunta">¿A quién le debes?</h2>
    ${htmlCuadrosParaEmpezar({ accion: 'deuda-agregar', dato: 'quien', otro: 'Otra deuda', cuadros: A_QUIEN })}
    <a class="dia-enlace deu-siTeDeben" href="#personales">Si te deben a ti, va en Más, en Me deben</a>`;

/** Lo de abajo: este mes, qué pagar primero y las deudas en orden. */
export function htmlAbajoDeudas(m = deudasDeHoy()) {
  if (!m.hay) return `<div data-parte="deudas">${_vacio()}</div>`;
  const partes = [];
  if (m.deudas.length) {
    partes.push(_esteMes(m), _quePagarPrimero(m), _tejas(m));
    partes.push(_seccion(`${_titulo(m.deudas.length > 1 ? 'Tus deudas, en orden' : 'Tu deuda')}<ul class="deu-lista" role="list">${m.orden.map((d, i) => _fila(d, i, m)).join('')}</ul>`));
  }
  if (m.terminadas.length) partes.push(_seccion(`${m.deudas.length ? _titulo('Ya las terminaste') : ''}<ul class="fijo-renglones alternan" role="list">${m.terminadas.map(_terminada).join('')}</ul>`));
  partes.push(_AGREGAR);
  return `<div class="fijo-partes" data-parte="deudas">${partes.join('')}</div>`;
}
