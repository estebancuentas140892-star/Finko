/**
 * por-resolver.js - "Por resolver" de Inicio en el teléfono ([ADR 284](../../docs/DECISIONS/284-los-avisos-viven-en-inicio.md)).
 *
 * Todo lo que espera una decisión de la persona, en una sola lista y en este
 * orden: lo vencido, lo de esta semana, lo que falta para pagar, los límites
 * pasados, el interés muy alto, los datos que faltan y lo que se repite.
 * Inicio muestra tres; el resto, en "Ver todos". Las secciones ya no avisan:
 * dicen el estado en su propia fila.
 *
 * `pendientesDeInicio()` y los `html*` son puros. Los botones llaman acciones
 * que ya existían; acá solo nacen las de revisar un límite.
 */

import { S, EventBus } from '../core/state.js';
import { save } from '../core/storage.js';
import { announce } from '../infra/a11y.js';
import { icon } from '../infra/icons.js';
import { desdeMiles, miles } from '../infra/miles.js';
import { tasaSabida } from '../infra/interes-deuda.js';
import { esc, f, hoy, traeEnlaceLargo } from '../infra/utils.js';
import { deQuien } from '../dominio/compromisos/deudas-textos.js';
import { conArticulo, diaDelMes, diaSemana, fechaLarga, mayuscula, nombreDelFijo } from '../dominio/compromisos/fijos-textos.js';
import { esTarjeta } from '../dominio/compromisos/logic/deudas-plan.js';
import { esEstimado, fijosDelMes } from '../dominio/compromisos/logic/fijos-mes.js';
import { compromisosActivos, esDeuda } from '../dominio/compromisos/logic/modelo.js';
import { conMontoNuevo } from '../dominio/presupuesto/limites-mes.js';
import { calcularProgreso, presupuestosActivos } from '../dominio/presupuesto/logic.js';
import { enFrase, FIJO_O_DIA } from '../infra/suele-ser-fijo.js';
import { accionRegistrada, registrarAccion } from './actions.js';
import { abrirModal, cerrarModal } from './modales.js';
import { mostrarToast } from './toast.js';

/** Los que se ven en Inicio; el resto, en la hoja. */
export const MAX_POR_RESOLVER = 3;
/** Un pago entra a la lista cuando faltan estos días o menos. */
export const DIAS_DE_ESTA_SEMANA = 7;

const MASCARA = '$ ••••••';
const _mesDe = hoyISO => hoyISO.slice(0, 7);
const _mas = (hoyISO, dias) => { const [a, m, d] = hoyISO.split('-').map(Number); const x = new Date(a, m - 1, d + dias); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const _claseFrase = t => (traeEnlaceLargo(t) ? ' class="res-enlace"' : '');

/** Lo que la persona dejó para otro mes: `{ clave: 'YYYY-MM' }`. */
const _dejado = (state, clave, hoyISO) => state.config?.dejadoEsteMes?.[clave] === _mesDe(hoyISO);

// ── CADA PENDIENTE (puro) ────────────────────────────────────────

/** "venció el viernes 18", "vence hoy", "vence el sábado 26", "vence el 3 de enero". */
export function cuandoVence(dias, hoyISO) {
  if (dias === 0) return 'vence hoy';
  if (dias === 1) return 'vence mañana';
  if (dias === -1) return 'venció ayer';
  const fecha = _mas(hoyISO, dias);
  return `${dias < 0 ? 'venció' : 'vence'} el ${dias > -7 ? `${diaSemana(fecha)} ${diaDelMes(fecha)}` : fechaLarga(fecha, hoyISO)}`;
}

/** Un pago: su nombre dentro de la frase y si se dice "la", "los" o "las". */
function _nombreDelPago(c, vivas) {
  if (esDeuda(c.tipo)) return esTarjeta(c) ? `el pago mínimo ${deQuien(c, vivas)}` : `la cuota ${deQuien(c, vivas)}`;
  return conArticulo(nombreDelFijo(c));
}

function _pago(p, c, { hoyISO, vivas, descontado }) {
  const nombre = _nombreDelPago(c, vivas);
  const vencido = p.dias < 0;
  const texto = `Ya ${nombre.startsWith('la ') ? 'la' : 'lo'} pagué`;
  const cerca = c.tipo === 'fijo' && esEstimado(c, _mas(hoyISO, p.dias));
  return {
    clave: `pago:${p.id}`, tono: vencido ? 'rojo' : '', icono: vencido ? 'alert' : 'agenda',
    que: mayuscula(nombre), pasa: cuandoVence(p.dias, hoyISO), fuerte: vencido,
    sub: !vencido && descontado && _mas(hoyISO, p.dias).startsWith(_mesDe(hoyISO)) ? 'Ya está descontado de lo que puedes gastar.' : '',
    monto: p.monto, cerca, botones: [{ texto, accion: 'inicio-pagar-uno', datos: { id: p.id } }],
  };
}

/** Los datos sin los que Finko no puede avisar ni calcular. De cada clase, uno: al ponerlo sigue el otro. */
function _faltantes(state, hoyISO) {
  const compromisos = compromisosActivos(state.compromisos ?? []);
  const deudas = compromisos.filter(c => esDeuda(c.tipo) && Number(c.saldoTotal) > 0);
  const { noTocan } = fijosDelMes({ compromisos: state.compromisos ?? [], gastos: state.gastos ?? [], prefijoMes: _mesDe(hoyISO), hoyISO });
  const sinDia = [
    ...noTocan.filter(x => !x.fecha && !x.c.diaPago).map(x => ({ id: x.id, que: `el día en que pagas ${conArticulo(nombreDelFijo(x.c))}`, accion: 'fijo-dato', hoja: 'cuando' })),
    ...deudas.filter(c => Number(c.cuotaMensual) > 0 && !c.diaPago).map(c => ({ id: c.id, que: `el día de la cuota ${deQuien(c, deudas)}`, accion: 'deuda-dato', hoja: 'dia' })),
  ];
  const sinInteres = deudas.filter(c => tasaSabida(c) === null)
    .map(c => ({ id: c.id, que: `el interés ${deQuien(c, deudas)}`, accion: 'deuda-dato', hoja: 'interes', para: deudas.length > 1 ? 'Con ese dato, Finko sabe cuál deuda pagar primero.' : '' }));
  return [sinDia, sinInteres].flatMap((lista) => {
    const x = lista.find(y => !_dejado(state, `dato:${y.hoja}:${y.id}`, hoyISO));
    if (!x) return [];
    const mas = lista.length - 1;
    return [{
      clave: `dato:${x.hoja}:${x.id}`, tono: '', icono: 'info', antes: 'Falta', que: x.que,
      sub: [x.para, mas > 0 ? `Y ${mas === 1 ? 'otro' : `otros ${mas}`} así.` : ''].filter(Boolean).join(' '),
      botones: [
        { texto: 'Ahora no', accion: 'resolver-dejar', datos: { clave: `dato:${x.hoja}:${x.id}` } },
        { texto: 'Agregar', accion: x.accion, datos: { id: x.id, hoja: x.hoja }, ventana: true },
      ],
    }];
  });
}

/**
 * Todo lo que hay por resolver, de lo más urgente a lo que puede esperar.
 *
 * @param {object} state
 * @param {{ hoyISO: string, nivel: string, pagos: { ahora: object[], delMes: object[], despues: object[] },
 *   dinero: ReturnType<typeof import('../infra/inicio.js').dineroDeInicio>, conPlan?: boolean, usura?: { valor: number }|null,
 *   descontado?: boolean, otras?: object[], sinSaldo?: string[], repetido?: object|null, completar?: object[] }} datos
 *   `otras`: los demás avisos de hoy, ya como pendientes. `sinSaldo`: pagos automáticos que ya avisan que la cuenta no
 *   alcanza. `descontado`: arriba se ve lo que puede gastar.
 * @returns {{ clave: string, tono: ''|'rojo'|'ambar', icono: string, que: string, pasa?: string, antes?: string, fuerte?: boolean,
 *   sub?: string, monto?: number, cerca?: boolean, botones: object[] }[]}
 */
export function pendientesDeInicio(state, { hoyISO, nivel, pagos, dinero, conPlan = false, usura = null, descontado = false, otras = [], sinSaldo = [], repetido = null, completar = [] }) {
  const porId = new Map((state.compromisos ?? []).map(c => [c.id, c]));
  const vivas = compromisosActivos(state.compromisos ?? []).filter(c => esDeuda(c.tipo) && Number(c.saldoTotal) > 0);
  const lista = [];

  for (const p of [...pagos.ahora, ...pagos.delMes, ...pagos.despues]) {
    const c = porId.get(p.id);
    // Lo que el banco descuenta solo no pide nada antes de su fecha.
    if (!c || p.dias > DIAS_DE_ESTA_SEMANA || (c.debitoAutomatico && p.dias > 0) || sinSaldo.includes(p.id)) continue;
    lista.push(_pago(p, c, { hoyISO, vivas, descontado }));
  }
  lista.push(...otras.filter(o => o.urgente));

  if (dinero?.queda < 0 && !conPlan) {
    lista.push({
      clave: 'falta', tono: 'ambar', icono: 'saldo', fuerte: true,
      pasa: 'Te faltan', cifra: -dinero.queda, luego: `para tus pagos hasta el ${dinero.ultimoDia}`,
      botones: [{ texto: 'Ver opciones', accion: 'inicio-opciones', ventana: true }],
    });
  }

  const [anio, mes] = hoyISO.split('-').map(Number);
  presupuestosActivos(state.presupuestos ?? [])
    .map(p => ({ p, x: calcularProgreso(p, state.gastos ?? [], anio, mes) }))
    .filter(({ p, x }) => x.estado === 'excedido' && !_dejado(state, `limite:${p.id}`, hoyISO))
    .sort((a, b) => b.x.porcentaje - a.x.porcentaje)
    .forEach(({ p, x }) => lista.push({
      clave: `limite:${p.id}`, tono: 'ambar', icono: 'alert', fuerte: true, que: p.categoria, pasa: 'pasó su límite por', cifra: -x.restante,
      llevas: [x.gastado, x.asignado], botones: [{ texto: 'Revisar', accion: 'resolver-limite', datos: { id: p.id }, ventana: true }],
    }));

  if (usura) {
    vivas.filter(c => tasaSabida(c) > usura.valor && c.interesRevisado !== c.tasa).forEach(c => lista.push({
      clave: `interes:${c.id}`, tono: 'ambar', icono: 'trending-up', fuerte: true, que: `El interés ${deQuien(c, vivas)}`, pasa: 'parece más alto que el máximo legal',
      botones: [{ texto: 'Revisar', accion: 'compromiso-detalle', datos: { id: c.id }, ventana: true }],
    }));
  }

  lista.push(...otras.filter(o => !o.urgente), ..._faltantes(state, hoyISO));

  if (repetido) {
    const datos = { clave: repetido.clave };
    lista.push({
      clave: `repetido:${repetido.clave}`, tono: '', icono: 'recurring', que: mayuscula(enFrase(repetido.nombre)),
      pasa: `se repite hace ${repetido.veces} ${repetido.frecuencia === 'Quincenal' ? 'quincenas' : 'meses'}. ¿Es un pago fijo?`,
      sub: nivel === 'principiante' && !state.config?.fijoExplicado ? FIJO_O_DIA : '', monto: repetido.monto, cerca: repetido.varia,
      botones: [{ texto: 'No', largo: `No, ${repetido.nombre} no es un pago fijo`, accion: 'repetido-no', datos }, { texto: 'Pasar a Fijos', accion: 'repetido-pasar', datos }],
    });
  }

  for (const p of completar) {
    if (p.tipo === 'gastos-sin-nombre') {
      const n = p.gastos.length;
      lista.push({
        clave: 'sin-nombre', tono: '', icono: 'gastos', que: n === 1 ? 'Un gasto' : `${n} gastos`, pasa: n === 1 ? 'no dice en qué fue' : 'no dicen en qué fueron', monto: p.total,
        botones: [{ texto: 'Completar', accion: 'editar-gasto', datos: { id: p.gastos[0].id }, ventana: true }],
      });
    } else {
      const datos = { concepto: p.concepto, etiqueta: p.etiqueta };
      lista.push({
        clave: `gusto:${p.concepto}`, tono: '', icono: 'gastos', que: p.etiqueta, pasa: `va ${p.veces} ${p.veces === 1 ? 'vez' : 'veces'} este mes. ¿Fue una necesidad o un deseo?`, monto: p.total,
        botones: [['necesidad', 'Necesidad'], ['gusto', 'Deseo']].map(([respuesta, texto]) => ({ texto, accion: 'gastos-gusto-o-necesidad', datos: { ...datos, respuesta } })),
      });
    }
  }
  return lista;
}

// ── HTML (puro) ──────────────────────────────────────────────────

function _boton(b, frase, principal) {
  const clase = `ini-boton res-boton${principal ? ' res-boton--principal' : ''}`;
  const nombre = esc(b.largo ?? `${b.texto}. ${frase}`);
  if (b.href) return `<a class="${clase}" href="${esc(b.href)}" aria-label="${nombre}">${esc(b.texto)}</a>`;
  const datos = Object.entries(b.datos ?? {}).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');
  return `<button type="button" class="${clase}" data-action="${b.accion}"${datos}${b.ventana ? ' aria-haspopup="dialog"' : ''} aria-label="${nombre}">${esc(b.texto)}</button>`;
}

function _fila(p, { oculto, principal }) {
  const m = n => (oculto ? MASCARA : f(n));
  const pasa = [p.pasa, p.cifra !== undefined ? m(p.cifra) : ''].filter(Boolean).join(' ');
  const frase = [p.antes, p.que, pasa, p.luego].filter(Boolean).join(' ');
  const sub = p.llevas ? `Llevas ${m(p.llevas[0])} de ${m(p.llevas[1])}.` : p.sub ?? '';
  // Ni la cifra ni el día quedan solos en el renglón de abajo.
  const junto = t => esc(t ?? '').replace(/ (\d)/g, '&nbsp;$1');
  const conCifra = p.cifra !== undefined ? `${esc(p.pasa)} <span class="res-cifra">${m(p.cifra)}</span>` : junto(p.pasa);
  const partes = [p.antes ? esc(p.antes) : '', p.que ? `<b>${esc(p.que)}</b>` : '', p.pasa ? (p.fuerte ? `<b class="res-pasa">${conCifra}</b>` : conCifra) : '', junto(p.luego)].filter(Boolean).join(' ');
  return `
      <li class="res-fila${p.tono ? ` res-fila--${p.tono}` : p.icono === 'agenda' ? ' res-fila--pago' : ''}" data-clave="${esc(p.clave)}">
        <span class="res-icono" aria-hidden="true">${icon(p.icono)}</span>
        <div class="res-textos"><p${_claseFrase(frase)}>${partes}</p>${sub ? `<p class="res-sub">${esc(sub)}</p>` : ''}</div>
        <div class="res-pie">${p.monto > 0 ? `<b class="ini-cifra res-monto">${p.cerca && !oculto ? '<small>Cerca de</small> ' : ''}${m(p.monto)}</b>` : ''}<span class="res-botones">${p.botones.map((b, i) => _boton(b, frase, principal && i === p.botones.length - 1)).join('')}</span></div>
      </li>`;
}

const _lista = (lista, { oculto }) => `<ul class="res-lista" role="list">${lista.map((p, i) => _fila(p, { oculto, principal: i === 0 })).join('')}</ul>`;

/** Lo que se ve en Inicio: tres, o "Estás al día". */
export function htmlPorResolver(lista, { oculto }) {
  if (!lista.length) return `<h2 class="ini-titulo res-al-dia" id="atencion-hoy-titulo">${icon('check')}Estás al día</h2>`;
  const todos = lista.length > MAX_POR_RESOLVER
    ? `<button type="button" class="ini-enlace res-todos" data-action="resolver-todos" aria-haspopup="dialog">Ver todos (${lista.length})${icon('chevron-right')}</button>` : '';
  return `
    <div class="ini-cabeza"><h2 class="ini-titulo" id="atencion-hoy-titulo">Por resolver</h2>${todos}</div>
    ${_lista(lista.slice(0, MAX_POR_RESOLVER), { oculto })}`;
}

/** La lista completa. `juntos`: cuántos pagos se pueden marcar de una vez. */
export function htmlTodos(lista, { oculto, juntos = 0 }) {
  return `
    <header class="ini-hoja__cabeza"><h2 class="ini-hoja__titulo" id="resolver-titulo" tabindex="-1">${lista.length ? 'Por resolver' : 'Estás al día'}</h2><p class="ini-hoja__sub">${lista.length ? 'Lo más urgente va primero.' : 'No queda nada por resolver.'}</p></header>
    <div class="ini-hoja__cuerpo">${lista.length ? _lista(lista, { oculto }) : ''}${juntos > 1 ? `<button type="button" class="ini-boton ini-boton--borde" data-action="inicio-pagar-lote">Marcar varios pagos juntos</button>` : ''}</div>`;
}

/** El límite que se propone: lo que lleva, en los diez mil que siguen. */
export const limiteQueAlcanza = gastado => Math.ceil(gastado / 10_000) * 10_000;

export function htmlLimitePasado({ id, categoria }, { gastado, asignado }, { oculto }) {
  const m = n => (oculto ? MASCARA : f(n));
  return `
    <header class="ini-hoja__cabeza"><h2 class="ini-hoja__titulo" id="resolver-titulo" tabindex="-1">${esc(categoria)} pasó su límite</h2><p class="ini-hoja__sub">Llevas ${m(gastado)} de ${m(asignado)} este mes.</p></header>
    <div class="ini-hoja__cuerpo">
      <div class="dia-dato"><label for="resolver-monto">Subir el límite a</label><span class="dia-dato__valor"><span aria-hidden="true">$</span><input type="text" id="resolver-monto" inputmode="numeric" autocomplete="off" data-miles value="${oculto ? '' : miles(limiteQueAlcanza(gastado))}"></span></div>
      <button type="button" class="dia-enlace" data-action="resolver-gastos" data-categoria="${esc(categoria)}">Ver los gastos</button>
    </div>
    <div class="ini-hoja__pie">
      <button type="button" class="ini-boton ini-boton--dinero" data-action="resolver-subir" data-id="${esc(id)}">Guardar límite</button>
      <button type="button" class="ini-boton res-boton" data-action="resolver-dejar" data-clave="${esc(`limite:${id}`)}">Dejarlo así este mes</button>
    </div>`;
}

// ── DOM ──────────────────────────────────────────────────────────

const _hoja = () => document.getElementById('modal-resolver');
const _cuerpo = () => document.getElementById('resolver-cuerpo');
/** Da la lista de este momento; la pasa `atencion-hoy.js`. */
let _deAhora = () => ({ lista: [], oculto: false, juntos: 0 });
let _conTodos = false;

function _mostrar(html, conTodos = false) {
  _conTodos = conTodos;
  _cuerpo().innerHTML = html;
  _cuerpo().scrollTop = 0;
  if (_hoja().hasAttribute('data-open')) document.getElementById('resolver-titulo').focus();
  else abrirModal(_hoja());
}

/** Con la lista abierta, lo resuelto sale también de ella. */
export function refrescarTodos() {
  if (!_conTodos || !_hoja()?.hasAttribute('data-open')) return;
  const { lista, ...op } = _deAhora();
  const enFoco = document.activeElement?.closest('.res-fila')?.dataset.clave;
  _cuerpo().innerHTML = htmlTodos(lista, op);
  if (enFoco) (_cuerpo().querySelector(`[data-clave="${CSS.escape(enFoco)}"] .res-boton`) ?? document.getElementById('resolver-titulo')).focus({ preventScroll: true });
}

const _cambio = (section) => { save(); EventBus.emit('state:change', { section }); };

function _abrirLimite(id) {
  const p = (S.presupuestos ?? []).find(x => x.id === id);
  if (!p) return;
  // El que va por partes se sube parte por parte, en su formulario.
  if (p.subcategorias) { cerrarModal(_hoja()); accionRegistrada('editar-presupuesto')?.({ dataset: { id } }); return; }
  const [anio, mes] = hoy().split('-').map(Number);
  _mostrar(htmlLimitePasado(p, calcularProgreso(p, S.gastos ?? [], anio, mes), { oculto: _deAhora().oculto }));
}

function _subirLimite(id) {
  const p = S.presupuestos.find(x => x.id === id);
  const monto = desdeMiles(document.getElementById('resolver-monto').value);
  if (!(monto > 0)) { document.getElementById('resolver-monto').focus(); announce('Escribe un valor.', 'assertive'); return; }
  const antes = { montoMensual: p.montoMensual, montosAntes: p.montosAntes };
  Object.assign(p, conMontoNuevo(p, monto, hoy()));
  _cambio('presupuestos');
  cerrarModal(_hoja());
  const { oculto } = _deAhora();
  mostrarToast({
    titulo: `${monto > antes.montoMensual ? 'Subiste' : 'Cambiaste'} el límite de ${p.categoria}`, detalle: oculto ? '' : `Ahora es ${f(monto)} al mes.`,
    accion: { texto: 'Deshacer', alTocar: () => { Object.assign(p, antes); _cambio('presupuestos'); } },
  });
}

/** Se deja para otro mes: vuelve a salir si el mes que viene sigue igual. */
function _dejar(clave) {
  const antes = S.config.dejadoEsteMes ?? {};
  const mes = _mesDe(hoy());
  // Lo de meses pasados ya no dice nada.
  S.config.dejadoEsteMes = { ...Object.fromEntries(Object.entries(antes).filter(([, m]) => m === mes)), [clave]: mes };
  _cambio('config');
  if (clave.startsWith('limite:')) cerrarModal(_hoja());
  mostrarToast({ titulo: 'Listo, no te lo recordamos este mes', accion: { texto: 'Deshacer', alTocar: () => { S.config.dejadoEsteMes = antes; _cambio('config'); } } });
}

/**
 * Se llama una vez desde `initAtencionHoy()`.
 * @param {() => { lista: object[], oculto: boolean, juntos: number }} deAhora
 */
export function initPorResolver(deAhora) {
  _deAhora = deAhora;
  registrarAccion('resolver-todos', () => { const { lista, ...op } = _deAhora(); _mostrar(htmlTodos(lista, op), true); });
  registrarAccion('resolver-limite', el => _abrirLimite(el.dataset.id));
  registrarAccion('resolver-subir', el => _subirLimite(el.dataset.id));
  registrarAccion('resolver-gastos', (el) => { cerrarModal(_hoja()); accionRegistrada('dia-categoria')?.(el); });
  registrarAccion('resolver-dejar', el => _dejar(el.dataset.clave));
  // Resolver algo desde la lista abre su hoja o su aviso: esta se quita antes.
  _hoja()?.addEventListener('click', (e) => {
    const accion = e.target.closest('[data-action]')?.dataset.action ?? '';
    if (e.target.closest('a') || !/^(resolver-|modal-close|$)/.test(accion)) cerrarModal(_hoja());
  }, true);
}
