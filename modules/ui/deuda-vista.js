/**
 * deuda-vista.js - el HTML de lo que se abre al tocar una deuda en el
 * teléfono (ADR 283): su detalle, el de una tarjeta, abonar, qué pagar
 * primero, lo que cobraron de más, dónde va y el final. Recibe los datos
 * listos; no lee S. Lo que hace cada botón: `recibo-deuda.js`.
 */

import { bancoAvatar } from '../infra/bancos.js';
import { logoEnElNombre, marcaDePago } from '../infra/fila-pago.js';
import { icon } from '../infra/icons.js';
import { datosDePago, nombreDatoPago, textoLlave } from '../infra/llaves.js';
import { miles as conPuntos } from '../infra/miles.js';
import { esc, f, juntasSegun } from '../infra/utils.js';
import {
  NOMBRE_FORMA, QUE_HACE, aQuien, cuandoVence, cuotasQueFaltan, deQuien, enFrase, fechaConAnio, mayuscula, mesDe, mesYAnio, meses, miles, nombreDeuda, porciento,
} from '../dominio/compromisos/deudas-textos.js';
import { diaDelMes, diaSemana } from '../dominio/compromisos/fijos-textos.js';
import { boton, enlace, htmlAviso, htmlFicha, htmlLineas } from './anotar-vista.js';

const _aparte = (titulo, cuerpo) => `<section class="fijo-aparte">${titulo ? `<h3>${esc(titulo)}</h3>` : ''}${cuerpo}</section>`;
const _barra = (pct, clase = '') => `<span class="deu-barra${clase}" aria-hidden="true"><i style="width:${pct}%"></i></span>`;

// ── EL DETALLE ───────────────────────────────────────────────────

function _fecha({ falta, proxima, hoyISO, terminada }) {
  if (terminada) return ['En ceros', `<span>${icon('check')}Terminada</span>`];
  const fecha = falta?.fecha ?? proxima;
  if (!fecha) return ['Sin fecha', ''];
  const dia = fecha.slice(0, 7) === hoyISO.slice(0, 7) ? mayuscula(`${diaSemana(fecha)} ${diaDelMes(fecha)}`) : fechaConAnio(fecha, hoyISO);
  if (falta) return [dia, `<span>${falta.dias < 0 ? icon('alert') : ''}${falta.dias < 0 ? 'Venció' : cuandoVence(falta, hoyISO)}</span>`];
  return [dia, `<span>${icon('check')}Pagaste ${mesDe(hoyISO)}</span>`];
}

/** El interés, como lo entiende cada nivel. */
function _interes(d, nivel) {
  if (d.tasaEA === null) return 'Interés: no sé';
  if (!(d.tasaEA > 0)) return 'Sin interés';
  if (nivel === 'principiante') return 'Cobra interés';
  return nivel === 'avanzado' ? `${porciento(d.tasaEA)} al año` : `${porciento(d.tasaMes)} al mes`;
}

/**
 * La tarjeta de arriba: la hoja de calendario con lo que falta y sus datos.
 * @param {object} d La deuda, como la da `comoVa()`, con `falta`, `proxima`, `tasaMes` y `tarjeta`.
 */
export function htmlPapelDeuda(d, { plata, hoyISO, nivel }) {
  const [dia, estado] = _fecha({ ...d, hoyISO });
  const valor = plata(d.saldo);
  const ficha = (hoja, dibujo, texto) => htmlFicha(hoja, `${icon(dibujo)}<span>${esc(texto)}</span>`, { accion: 'deuda-hoja' });
  const fichas = d.terminada ? [] : [
    d.tarjeta ? '' : ficha('cuota', 'saldo', d.cuota ? `Cuota ${plata(d.cuota)}` : 'Sin cuota'),
    ficha('dia', 'agenda', d.cuota && d.c.diaPago ? `Cada mes, el ${d.c.diaPago}` : 'Sin fecha'),
    ficha('interes', 'percent', _interes(d, nivel)),
  ];
  const que = d.tarjeta ? 'Tarjeta de crédito' : d.c.tipo === 'deuda-personal' ? 'Le debes a una persona' : 'Crédito';
  return `
    <section class="ano-tarjeta dia-recibo fijo-ficha" data-parte="deudas" aria-label="${que}">
      <div class="ano-tarjeta__cabeza"><span class="parte-icono" aria-hidden="true">${icon('deudas')}</span><span>${que}</span><button type="button" class="ano-tarjeta__cambiar" data-action="deuda-hoja" data-hoja="corregir" aria-haspopup="dialog" aria-label="Corregir cuánto debes o el nombre">Corregir</button></div>
      <div class="fijo-papel${d.falta?.dias < 0 ? ' fijo-papel--vencido' : ''}">
        <p class="fijo-papel__fecha"><span>${esc(dia)}</span>${estado}</p>
        <div class="fijo-papel__cuerpo">
          <p class="fijo-papel__nombre">${logoEnElNombre(marcaDePago(d.c))}${esc(nombreDeuda(d.c))}</p>
          <p>${d.tarjeta ? 'Debes' : 'Te faltan'}</p>
          <p class="fijo-papel__valor dia-cifra" style="--n:${valor.length}">${esc(valor)}</p>
        </div>
      </div>
      ${fichas.length ? `<div class="ano-fichas">${fichas.join('')}</div>` : ''}
    </section>`;
}

/** La cuota no alcanza ni para el interés: se dice y con cuál sí termina. */
export const htmlNoBaja = ({ cuota, interes }, sale, { plata }) => `<div class="deu-aviso">${icon('alert')}<p><b>Con esta cuota, la deuda no baja</b>Pagas ${esc(plata(cuota))} al mes, y solo el interés son ${esc(plata(interes))}. Con ${esc(plata(sale.cuota))} terminas en ${meses(sale.meses)}.</p></div>`;

export const TEXTO_DEL_MAXIMO = 'Revisa el dato y pregúntale a quien te prestó. El máximo cambia cada mes y según el tipo de crédito.';
export const htmlPasaElMaximo = () => `<div class="deu-aviso">${icon('alert')}<div><p><b>Parece más alto que el máximo legal</b>${TEXTO_DEL_MAXIMO}</p>
  <div class="deu-aviso__botones">${boton({ texto: 'Corregir el interés', accion: 'deuda-hoja', datos: { hoja: 'interes' }, principal: false })}${boton({ texto: 'Ya lo revisé', accion: 'deuda-revise', principal: false })}</div></div></div>`;

/** Cuánto ha bajado y cuándo termina. */
export function htmlComoVas(d, { plata }) {
  const bajo = d.total > d.saldo ? `Ya bajaste <b>${esc(plata(d.total - d.saldo))}</b> de ${esc(plata(d.total))}. ` : '';
  const fin = d.termina ? `${cuotasQueFaltan(d)}: terminas en <b>${mesYAnio(d.termina)}</b>.` : '';
  if (!bajo && !fin) return '';
  return _aparte('Cómo vas', `${_barra(d.pct, ' deu-barra--total')}<p>${bajo}${fin}</p>`);
}

/** De la cuota, cuánto baja la deuda y cuánto es interés. */
export function htmlADondeVa({ cuota, interes }, { plata, explica }) {
  if (!(interes > 0) || interes >= cuota) return '';
  return _aparte('A dónde va cada cuota', `
      <div class="deu-parte"><p style="flex-grow:${Math.max(cuota - interes, cuota * 0.25)}"><b>${esc(plata(cuota - interes))}</b>bajan la deuda</p><p style="flex-grow:${Math.max(interes, cuota * 0.25)}"><b>${esc(plata(interes))}</b>son intereses</p></div>
      ${explica ? '<p>Los intereses son lo que te cobran por prestarte el dinero. Bajan a medida que debes menos.</p>' : ''}`);
}

/** La llave o la cuenta que se guardó, lista para copiar (ADR 376). */
export function htmlParaPagar(c, { oculto }) {
  const datos = datosDePago(c.datosPago);
  if (!datos.length) return '';
  return _aparte('Datos para pagar', `<ul class="deu-papelito" role="list">${datos.map(d => `<li><span>${esc(d.rotulo)}<span>${esc(textoLlave(d.tipo, d.valor, { oculto }))}</span></span>
    <button type="button" class="ano-enlace" data-action="pago-copiar" data-id="${esc(c.id)}" data-dato="${esc(d.dato)}" aria-label="Copiar ${esc(nombreDatoPago(d.dato, c.datosPago.titular || nombreDeuda(c)))}">Copiar</button></li>`).join('')}</ul>`);
}

const _CARGO = { mora: 'mora', seguros: 'seguros', otro: 'otros cobros' };

/** Los últimos pagos. */
export function htmlPagos(pagos, { plata, hoyISO }) {
  if (!pagos.length) return '';
  const filas = pagos.slice(0, 6).map((g) => {
    const aparte = [g.interes > 0 ? `${plata(g.interes)} de interés` : '', g.cargo ? `${plata(g.cargo.monto)} de ${_CARGO[g.cargo.tipo] ?? 'otros cobros'}` : ''].filter(Boolean).join(', ');
    return `<li><span>${fechaConAnio(g.fecha, hoyISO)}${aparte ? `<span>${esc(aparte)}</span>` : ''}</span><b>${esc(plata(g.monto))}</b></li>`;
  });
  return _aparte('Lo que has pagado', `<ul class="deu-papelito" role="list">${filas.join('')}</ul>${pagos.length > 6 ? `<p>Y ${pagos.length - 6} más, en Movimientos.</p>` : ''}`);
}

export const htmlPieDeuda = ({ falta, saldo, cuota, tarjeta, terminada, pagadoEsteMes, puedePasar }) => {
  const botones = [];
  if (terminada) botones.push('');
  else if (tarjeta) botones.push(boton({ texto: 'Pagar o abonar', accion: 'deuda-abonar' }));
  else if (falta && cuota) botones.push(boton({ texto: 'Ya lo pagué', accion: 'deuda-pagar' }) + boton({ texto: 'Abonar otro valor', accion: 'deuda-abonar', principal: false }));
  else if (saldo > 0) botones.push(boton({ texto: 'Abonar', accion: 'deuda-abonar' }));
  if (pagadoEsteMes) botones.push(enlace({ texto: 'Todavía no la he pagado', accion: 'deuda-no-pague' }));
  return `${botones.join('')}<div class="fijo-pie">${puedePasar ? `<button type="button" class="ini-hoja__enlace" data-action="deuda-otra-parte">${icon('transferencia')}<span>Va en otra parte</span></button>` : ''}<button type="button" class="ini-hoja__enlace" data-action="deuda-borrar">${icon('trash')}<span>Borrar</span></button></div>`;
};

// ── LA TARJETA ───────────────────────────────────────────────────

/** El cupo, lo que se paga este mes y qué trae el mínimo. */
export function htmlTarjetaPorDentro({ d, cupo, mes, minimo, total, interes, trae }, { plata, basico }) {
  const partes = [];
  if (cupo > 0) {
    const queda = Math.max(0, cupo - d.saldo);
    partes.push(_aparte('Tu cupo', `${_barra(Math.min(100, Math.round((d.saldo / cupo) * 100)), ' deu-barra--total')}<p>Te quedan <b>${esc(plata(queda))}</b> de ${esc(plata(cupo))}.</p>`));
  }
  const teja = (titulo, valor, nota) => `<p><b>${titulo}</b><span class="dia-cifra dia-ritmo__monto" style="--n:${valor.length}">${esc(valor)}</span><span>${esc(nota)}</span></p>`;
  partes.push(_aparte(`Cuánto pagar en ${mes}`, `
      <div class="dia-ritmo ${juntasSegun(plata(minimo), plata(total))}">${minimo > 0 ? teja('Pago mínimo', plata(minimo), 'Lo del mes. Con eso quedas al día') : ''}${teja('Pago total', plata(total), interes > 0 ? `Todo lo que debes, más ${plata(interes)} de interés` : 'Todo lo que debes')}</div>
      ${minimo > 0 && minimo < total ? `<p>Con el mínimo quedas al día, pero sigues debiendo ${esc(plata(Math.max(0, total - minimo)))}${d.tasaEA === 0 ? '' : ' y pagas interés cada mes'}.</p>` : ''}
      <p>Es un cálculo. El valor exacto está en tu extracto.</p>`));
  if (trae.length && !basico) partes.push(_aparte('Compras por pagar', `<ul class="deu-papelito" role="list">${trae.map(x => `<li><span>${esc(x.nombre)}<span>${esc(x.detalle)}</span></span><b>${esc(plata(x.monto))}</b></li>`).join('')}</ul>`));
  partes.push(`<p class="deu-info">${icon('info')}<span>Lo que compras con la tarjeta ya cuenta en tus gastos. Cuando la pagas, no se suma otra vez.</span></p>`);
  return partes.join('');
}

// ── ABONAR ───────────────────────────────────────────────────────

const _opcion = (accion, valor, texto, elegido) => `<button type="button" data-action="${accion}" data-valor="${esc(valor)}" aria-pressed="${elegido}">${texto}</button>`;

/** "¿Cuánto le abonas?". Lo que cambia al escribir va en `#deuda-resultado`. */
export const htmlAbonar = ({ monto, atajos, cuentas, cuentaId }, { oculto }) => `
    <div class="dia-dato"><label for="deuda-monto">Cuánto</label><span class="dia-dato__valor"><span aria-hidden="true">$</span><input type="text" id="deuda-monto" inputmode="numeric" autocomplete="off" data-miles placeholder="0" value="${esc(conPuntos(monto || ''))}"></span></div>
    <div class="fijo-opciones" role="group" aria-label="Valores">${atajos.map(a => _opcion('deuda-atajo', a.monto, `${a.texto}${oculto ? '' : `, ${esc(f(a.monto))}`}`, a.monto === monto)).join('')}</div>
    ${cuentas.length ? `<div class="fijo-aparte"><h3 id="deuda-de">De dónde sale</h3><div class="fijo-opciones deu-cuentas" role="group" aria-labelledby="deuda-de">${cuentas.map(c => _opcion('deuda-con', c.id, `${bancoAvatar(c.banco, c.icono)}<span>${esc(c.nombre)}</span>`, c.id === cuentaId)).join('')}${_opcion('deuda-con', '', '<span>Otra que no está en Finko</span>', cuentaId === null)}</div></div>` : ''}
    <div id="deuda-resultado" aria-live="polite"></div>`;

/** Cuánto más que la cuota, y qué es. */
export const htmlQueEsLoDeMas = ({ demas, es }, { plata }) => `
    <div class="deu-demas"><p><b>Son ${esc(plata(demas))} más que tu cuota.</b> ¿Qué son?</p><div class="fijo-opciones" role="group" aria-label="Qué es lo de más">${_opcion('deuda-demas', 'abono', 'Abono a la deuda', es === 'abono')}${_opcion('deuda-demas', 'cargo', 'Mora o seguros', es === 'cargo')}</div></div>`;

export const htmlPasa = (titulo, texto, extra = '') => `<div class="deu-aviso">${icon('alert')}<div><p><b>${esc(titulo)}</b>${esc(texto)}</p>${extra}</div></div>`;
export { htmlLineas, htmlAviso };

/** "¿Te cobraron más?" */
export const htmlCobraronMas = ({ tipo }) => ({
  cuerpo: `
    <p class="fijo-resumen">Si el banco sumó mora o seguros, anótalo aparte. Sale de tu cuenta, pero no baja la deuda.</p>
    <div class="dia-dato"><label for="deuda-cargo">Cuánto más</label><span class="dia-dato__valor"><span aria-hidden="true">$</span><input type="text" id="deuda-cargo" inputmode="numeric" autocomplete="off" data-miles placeholder="0"></span></div>
    <div class="fijo-opciones" role="group" aria-label="Qué cobraron">${[['mora', 'Mora'], ['seguros', 'Seguros'], ['otro', 'Otro cobro']].map(([v, t]) => _opcion('deuda-tipo-cargo', v, t, v === tipo)).join('')}</div>
    <p class="fijo-resumen" id="deuda-cargo-total" aria-live="polite"></p>`,
  pie: boton({ texto: 'Guardar', accion: 'deuda-guardar-cargo' }) + enlace({ texto: 'No, solo la cuota', accion: 'modal-close' }),
});

// ── LAS HOJAS CHICAS ─────────────────────────────────────────────

/** "¿Cuánto interés te cobran?" */
export const htmlInteres = ({ valor, unidad }) => ({
  titulo: '¿Cuánto interés te cobran?',
  cuerpo: `
    <div class="dia-dato"><label for="deuda-interes">Interés, en %</label><span class="dia-dato__valor"><input type="text" id="deuda-interes" inputmode="decimal" autocomplete="off" value="${esc(valor)}"><span aria-hidden="true">%</span></span></div>
    <div class="fijo-opciones" role="group" aria-label="Cada cuánto">${_opcion('deuda-unidad', 'mensual', 'Al mes', unidad === 'mensual')}${_opcion('deuda-unidad', 'EA', 'Al año', unidad === 'EA')}</div>
    <div id="deuda-interes-dice" aria-live="polite"></div>
    <p class="fijo-resumen">Está en tu extracto o en el contrato. Si no lo tienes, puedes seguir.</p>`,
  pie: `${boton({ texto: 'Listo', accion: 'deuda-guardar-interes' })}<div class="ano-dias">${boton({ texto: 'No me cobran', accion: 'deuda-sin-interes', principal: false })}${boton({ texto: 'No sé', accion: 'deuda-no-se', principal: false })}</div>`,
});

/** "¿Qué día pagas?" */
export const htmlDia = elegido => ({
  titulo: '¿Qué día pagas?',
  cuerpo: `<div class="fijo-opciones fijo-opciones--dias" role="group" aria-label="Qué día">${Array.from({ length: 31 }, (_, i) => `<button type="button" data-action="deuda-dia" data-valor="${i + 1}" aria-pressed="${i + 1 === elegido}" aria-label="Día ${i + 1}">${i + 1}</button>`).join('')}</div>`,
  pie: boton({ texto: 'No tiene fecha', accion: 'deuda-dia', datos: { valor: 0 }, principal: false }),
});

export const htmlUnValor = ({ titulo, id, rotulo, valor, nota = '', pie }) => ({
  titulo,
  cuerpo: `<div class="dia-dato"><label for="${id}">${rotulo}</label><span class="dia-dato__valor"><span aria-hidden="true">$</span><input type="text" id="${id}" inputmode="numeric" autocomplete="off" data-miles placeholder="0" value="${esc(conPuntos(valor || ''))}"></span></div>${nota ? `<p class="fijo-resumen">${nota}</p>` : ''}`,
  pie,
});

export const htmlCorregir = ({ saldo, nombre, persona }) => ({
  titulo: 'Corregir',
  cuerpo: `
    <div class="dia-dato"><label for="deuda-corregir-saldo">Cuánto debes hoy</label><span class="dia-dato__valor"><span aria-hidden="true">$</span><input type="text" id="deuda-corregir-saldo" inputmode="numeric" autocomplete="off" data-miles value="${esc(conPuntos(saldo))}"></span></div>
    <div class="dia-dato"><label for="deuda-corregir-nombre">${persona ? 'A quién' : 'Cómo se llama'}</label><input type="text" id="deuda-corregir-nombre" maxlength="60" autocomplete="off" value="${esc(nombre)}"></div>
    ${enlace({ texto: 'Ver todos los datos', accion: 'deuda-datos' })}`,
  pie: boton({ texto: 'Guardar', accion: 'deuda-guardar' }),
});

// ── QUÉ PAGAR PRIMERO ────────────────────────────────────────────

/** Por qué va en ese lugar. */
function _porQue(d, i, m, { plata, avanzado }) {
  if (d.que === 'al-dia') return 'Ya venció. Ponte al día y vuelve a pagar solo la cuota.';
  if (d.acaba && i === 0) return `Con ${plata(d.monto)} la terminas.`;
  if (d.tasaEA === null) return 'Falta saber cuánto interés cobra.';
  if (!(d.tasaEA > 0)) return i === 0 ? 'Es la más pequeña. No cobra interés.' : `No cobra interés. ${d.cuota ? 'Paga solo la cuota.' : 'Puede esperar.'}`;
  const cada = Math.round((d.tasaMes * 100_000) / 100) * 100;
  return `${f(cada)} de interés al mes por cada $100.000.${avanzado ? ` Es el ${porciento(d.tasaEA)} al año.` : ''}`;
}

const EXTRAS = [50_000, 100_000, 200_000];

function _comparado({ nombre, que, datos, mayor, elegida }, { plata }) {
  return `
      <li class="deu-compara" data-elegida="${elegida}"><b>${elegida ? icon('check') : ''}${esc(nombre)}</b><span>${esc(que)}</span>${_barra(Math.round((datos.meses / mayor) * 100))}<p><b>${meses(datos.meses)}</b><span>${esc(plata(miles(datos.intereses) || datos.intereses))} en intereses</span></p></li>`;
}

/** @param {string} [arriba] Lo que va antes del orden: en Principiante, cómo va y las formas de pagar. */
export function htmlPlan(m, { plata, avanzado, oculto }, arriba = '') {
  const { plan, extra } = m;
  const vivas = m.deudas.map(d => d.c);
  const orden = `<ol class="deu-orden">${m.orden.map((d, i) => `<li><span class="deu-numero${i ? '' : ' deu-numero--uno'}" aria-hidden="true">${i + 1}</span><span><b>${logoEnElNombre(marcaDePago(d.c))}${esc(nombreDeuda(d.c))}</b><span>${esc(_porQue(d, i, m, { plata, avanzado }))}</span></span></li>`).join('')}</ol>`;
  const partes = arriba ? [arriba, _aparte('Por qué este orden', orden)] : [orden];
  const otro = !EXTRAS.includes(extra);
  partes.push(_aparte('Si abonas un poco más cada mes', `<div class="fijo-opciones" role="group" aria-label="Cuánto más">${EXTRAS.map(n => _opcion('deuda-extra', n, f(n), n === extra)).join('')}<button type="button" data-action="deuda-hoja" data-hoja="extra" aria-haspopup="dialog" aria-pressed="${otro}">${otro && !oculto ? esc(f(extra)) : 'Otro'}</button></div>`));
  const { solo, con } = plan;
  if (con.completo) {
    const mayor = Math.max(solo?.meses ?? 0, con.meses);
    const barra = (texto, c) => `<p class="deu-dato"><span>${texto}</span><b>${mesYAnio(c.termina)}</b></p>${_barra(Math.round((c.meses / mayor) * 100))}`;
    partes.push(`
      <section class="deu-antes" aria-live="polite">
        <h3>${solo && plan.antes ? `Terminas ${meses(plan.antes)} antes` : `Terminas todo en ${mesYAnio(con.termina)}`}</h3>
        ${plan.ahorra >= 1000 && !oculto ? `<p>Y ahorras cerca de ${esc(f(miles(plan.ahorra)))} en intereses.</p>` : ''}
        <p>Al terminar una deuda, su cuota pasa a la siguiente.</p>
        ${solo ? barra('Como vas', solo) : ''}${barra('Si abonas más', con)}
      </section>`);
    if (avanzado && solo) {
      const filas = [{ nombre: 'Solo las cuotas', que: 'Sin abonar de más.', datos: solo, elegida: false }];
      if (plan.recomendada === 'igual') filas.push({ nombre: 'Abonando de más', que: 'Las dos formas dan el mismo orden.', datos: con, elegida: true });
      else for (const id of ['avalancha', 'bolaNieve']) if (plan.formas[id].completo) filas.push({ nombre: NOMBRE_FORMA[id], que: QUE_HACE[id], datos: plan.formas[id], elegida: id === plan.elegida });
      partes.push(_aparte('Compara las formas de pagar', `<ul class="deu-comparar juntas" role="list">${filas.map(x => _comparado({ ...x, mayor }, { plata })).join('')}</ul>`));
    }
  }
  const [uno] = m.orden;
  const pagar = uno.falta ? { texto: `Pagar ${uno.que === 'al-dia' || uno.que === 'cuota' ? `la cuota ${deQuien(uno.c, vivas)}` : enFrase(uno.c, vivas)}`, monto: uno.monto ?? uno.falta.monto } : { texto: `Abonar ${aQuien(uno.c, vivas)}`, monto: uno.que === 'ademas' ? uno.monto : 0 };
  return { cuerpo: partes.join(''), pie: boton({ texto: pagar.texto, accion: 'deuda-abonar', datos: { id: uno.id, monto: pagar.monto } }) };
}

// ── DÓNDE VA ─────────────────────────────────────────────────────

const _lugar = ({ accion, parte, dibujo, titulo, texto }) => `
    <button type="button" class="ano-archivo" data-action="${accion}" data-parte="${parte}"><span class="parte-icono" aria-hidden="true">${icon(dibujo)}</span><span class="ano-archivo__textos"><b>${titulo}</b><span>${esc(texto)}</span></span>${icon('chevron-right')}</button>`;

export const htmlOtraParte = ({ saldo, cuota, persona }, { plata }) => ({
  cuerpo: `<p class="fijo-resumen">Se pasa completa. Tus cuentas no cambian y nada se suma dos veces.</p>
    ${cuota > 0 && !persona ? _lugar({ accion: 'deuda-a-fijos', parte: 'fijos', dibujo: 'recurring', titulo: 'Es un pago fijo', texto: `Solo verías la cuota: ${plata(cuota)} cada mes.` }) : ''}
    ${_lugar({ accion: 'deuda-a-deben', parte: 'personales', dibujo: 'personales', titulo: 'Me lo deben a mí', texto: `Quedaría como dinero que te deben: ${plata(saldo)}.` })}`,
  pie: boton({ texto: 'Dejarla en Deudas', accion: 'deuda-dejar', principal: false }),
});

export const htmlSeguroAFijos = ({ saldo, cuota }, { plata }) => ({
  cuerpo: `${htmlPasa(`Dejarás de ver los ${plata(saldo)} que te faltan`, `Fijos solo muestra la cuota de cada mes: ${plata(cuota)}.`)}
    <p class="fijo-resumen">Todavía debes. Te recomendamos dejarla en Deudas: aquí ves cuánto baja y cuándo terminas.</p>`,
  pie: `<div class="ano-dias">${boton({ texto: 'Pasarla a Fijos', accion: 'deuda-si-a-fijos', datos: { metal: 'acero' }, principal: false })}${boton({ texto: 'Dejarla en Deudas', accion: 'deuda-dejar' })}</div>`,
});

// ── EL FINAL ─────────────────────────────────────────────────────

/** Ya no debe nada de esta deuda. `libera`: la cuota que queda libre; `sigue`: a cuál se puede pasar. */
export function htmlTermino({ titulo, detalle, pagos, libera, sigue, quedan, cuentas }, { plata }) {
  const hojas = Math.min(pagos, 36);
  return {
    cuerpo: `
      <section class="deu-fin">
        ${hojas ? `<div class="deu-fin__hojas" aria-hidden="true">${Array.from({ length: hojas }, () => `<i>${icon('check')}</i>`).join('')}</div>` : ''}
        <p class="deu-fin__titulo">${esc(titulo)}</p>
        <p>${esc(detalle)}</p>
      </section>
      ${libera ? `<p class="fijo-aviso">Cada mes te quedan libres <b>${esc(plata(libera))}</b>.</p>` : ''}
      ${quedan || cuentas ? `<p class="fijo-resumen">${esc([quedan, cuentas].filter(Boolean).join(' '))}</p>` : ''}
      ${sigue ? `<div class="fijo-aparte"><h3>¿Qué haces con ese dinero?</h3>${_lugar({ accion: 'deuda-pasar-cuota', parte: 'deudas', dibujo: 'deudas', titulo: `Pasarlo ${esc(sigue.a)}`, texto: sigue.antes ? `Terminas todo ${meses(sigue.antes)} antes` : 'La terminas más rápido' })}${_lugar({ accion: 'deuda-al-fondo', parte: 'fondo', dibujo: 'ahorro', titulo: 'Guardarlo en tu fondo', texto: 'Para cuando algo falle' })}</div>` : ''}`,
    pie: boton({ texto: 'Listo', accion: 'modal-close' }) + enlace({ texto: 'Deshacer este pago', accion: 'deuda-deshacer-final' }),
  };
}
