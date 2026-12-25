/**
 * por-resolver.js - "Por resolver" de Inicio en el teléfono ([ADR 284](../../docs/DECISIONS/284-los-avisos-viven-en-inicio.md)).
 *
 * Todo lo que espera una decisión de la persona, en una sola lista y en este
 * orden: lo vencido, lo de esta semana, los límites pasados, el interés muy
 * alto, cuánto puede subir el arriendo, los datos que faltan y lo que se
 * repite. Inicio muestra tres; el resto, en "Ver todos". Calendario cierra la
 * lista, y lo que falta para pagar va en la portada ([ADR 301](../../docs/DECISIONS/301-el-estilo-nuevo.md)).
 * Las secciones ya no avisan: dicen el estado en su propia fila.
 *
 * `pendientesDeInicio()` y los `html*` son puros. Los botones llaman acciones
 * que ya existían; acá solo nacen las de revisar un límite.
 */

import { DIA_DEL_IPC, iconoDeCategoriaGasto } from '../core/constants.js';
import { S, EventBus } from '../core/state.js';
import { save } from '../core/storage.js';
import { announce } from '../infra/a11y.js';
import { aumentoDelArriendo, esArriendo, mesDelContrato, seCumple } from '../infra/arriendo.js';
import { editar } from '../infra/crud.js';
import { tejaDePago } from '../infra/fila-pago.js';
import { icon, iconoCategoria } from '../infra/icons.js';
import { textoPorcentaje } from '../infra/indicadores.js';
import { desdeMiles, miles } from '../infra/miles.js';
import { tasaSabida } from '../infra/interes-deuda.js';
import { esc, f, hoy, traeEnlaceLargo } from '../infra/utils.js';
import { situacionDelFijo } from '../infra/vencimientos.js';
import { cambiarFijo } from '../dominio/compromisos/acciones-fijo.js';
import { deQuien } from '../dominio/compromisos/deudas-textos.js';
import { conArticulo, diaDelMes, diaSemana, fechaLarga, mayuscula, nombreDelFijo } from '../dominio/compromisos/fijos-textos.js';
import { esTarjeta } from '../dominio/compromisos/logic/deudas-plan.js';
import { esEstimado, fijosDelMes, pagadoAntesDe } from '../dominio/compromisos/logic/fijos-mes.js';
import { compromisosActivos, esDeuda } from '../dominio/compromisos/logic/modelo.js';
import { fechaVencimientoInversion, nombreDeInversion } from '../dominio/inversiones/logic.js';
import { conMontoNuevo } from '../dominio/presupuesto/limites-mes.js';
import { calcularProgreso, presupuestosActivos } from '../dominio/presupuesto/logic.js';
import { enFrase, FIJO_O_DIA } from '../infra/suele-ser-fijo.js';
import { accionRegistrada, registrarAccion } from './actions.js';
import { htmlContrato } from './fijo-vista.js';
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

function _pago(p, c, { hoyISO, vivas, descontado, propias }) {
  const nombre = _nombreDelPago(c, vivas);
  const vencido = p.dias < 0;
  const texto = `Ya ${nombre.startsWith('la ') ? 'la' : 'lo'} pagué`;
  const cerca = c.tipo === 'fijo' && esEstimado(c, _mas(hoyISO, p.dias));
  return {
    clave: `pago:${p.id}`, tono: vencido ? 'rojo' : '', parte: esDeuda(c.tipo) ? 'deudas' : 'fijos', dibujo: tejaDePago(c, '', propias),
    que: mayuscula(nombre), pasa: cuandoVence(p.dias, hoyISO), fuerte: vencido,
    sub: !vencido && descontado && _mas(hoyISO, p.dias).startsWith(_mesDe(hoyISO)) ? 'Ya está descontado de lo que puedes gastar.' : '',
    monto: p.monto, cerca, botones: [{ texto, accion: 'inicio-pagar-uno', datos: { id: p.id } }],
  };
}

/** Un CDT sin plazo no se puede decir cuándo se cumple. */
const _sinPlazo = i => i?.tipo === 'CDT' && Number(i.monto) > 0 && fechaVencimientoInversion(i) === null;

/** Los datos sin los que Finko no puede avisar ni calcular. De cada clase, uno: al ponerlo sigue el otro. */
function _faltantes(state, hoyISO) {
  const compromisos = compromisosActivos(state.compromisos ?? []);
  const deudas = compromisos.filter(c => esDeuda(c.tipo) && Number(c.saldoTotal) > 0);
  const { noTocan } = fijosDelMes({ compromisos: state.compromisos ?? [], gastos: state.gastos ?? [], prefijoMes: _mesDe(hoyISO), hoyISO });
  const sinDia = [
    ...noTocan.filter(x => !x.fecha && !x.c.diaPago).map(x => ({ id: x.id, que: `el día en que pagas ${conArticulo(nombreDelFijo(x.c))}`, accion: 'fijo-dato', hoja: 'cuando', parte: 'fijos', icono: 'recurring', para: 'Con ese día te decimos cuándo toca pagar.' })),
    ...deudas.filter(c => Number(c.cuotaMensual) > 0 && !c.diaPago).map(c => ({ id: c.id, que: `el día de la cuota ${deQuien(c, deudas)}`, accion: 'deuda-dato', hoja: 'dia', parte: 'deudas', icono: 'deudas', para: 'Con ese día te decimos cuándo toca pagar.' })),
  ];
  const sinInteres = deudas.filter(c => tasaSabida(c) === null)
    .map(c => ({ id: c.id, que: `el interés ${deQuien(c, deudas)}`, accion: 'deuda-dato', hoja: 'interes', parte: 'deudas', icono: 'deudas', para: deudas.length > 1 ? 'Con ese dato, Finko sabe cuál deuda pagar primero.' : '' }));
  const sinContrato = _arriendos(state).filter(({ x }) => !mesDelContrato(x)).map(a => ({
    id: a.x.id, de: a.de, que: `el mes en que empezó ${_minuscula(nombreDelArriendo(a))}`, accion: 'resolver-contrato', hoja: 'contrato', parte: a.de === 'fijo' ? 'fijos' : 'tesoreria', icono: 'home',
    para: 'Con ese dato, Finko te dice cada año cuánto puede subir.',
  }));
  const sinPlazo = (state.inversiones ?? []).filter(_sinPlazo).map(i => ({
    id: i.id, que: `la fecha de ${nombreDeInversion(i).replace(/^Tu /, 'tu ')}`, accion: 'inversion-editar', hoja: 'plazo', parte: 'inversion', icono: 'inversion',
    para: 'Lo verás en Inicio antes de que se cumpla.',
  }));
  return [sinDia, sinInteres, sinContrato, sinPlazo].flatMap((lista) => {
    const x = lista.find(y => !_dejado(state, `dato:${y.hoja}:${y.id}`, hoyISO));
    if (!x) return [];
    const mas = lista.length - 1;
    return [{
      clave: `dato:${x.hoja}:${x.id}`, tono: '', parte: x.parte, icono: x.icono, antes: 'Falta', que: x.que,
      sub: [x.para, mas > 0 ? `Y ${mas === 1 ? 'otro' : `otros ${mas}`} así.` : ''].filter(Boolean).join(' '),
      botones: [
        { texto: 'Ahora no', accion: 'resolver-dejar', datos: { clave: `dato:${x.hoja}:${x.id}` } },
        { texto: 'Agregar', accion: x.accion, datos: { id: x.id, hoja: x.hoja, ...(x.de ? { de: x.de } : {}) }, ventana: true },
      ],
    }];
  });
}

// ── EL ARRIENDO (ADR 297) ────────────────────────────────────────

/** Los arriendos de vivienda: el que se paga (un fijo) y el que se cobra (un ingreso). */
function _arriendos(state) {
  return [
    ...compromisosActivos(state.compromisos ?? []).filter(c => c.tipo === 'fijo' && esArriendo(c)).map(x => ({ x, de: 'fijo' })),
    ...(state.ingresos ?? []).filter(esArriendo).map(x => ({ x, de: 'ingreso' })),
  ];
}

const _minuscula = t => t.replace(/^(Tu|El|La) /, m => m.toLowerCase());

/** "Tu arriendo", "El arriendo de la finca", "El arriendo que cobras". */
export function nombreDelArriendo({ x, de }) {
  const nombre = (de === 'fijo' ? nombreDelFijo(x) : x.descripcion ?? '').trim();
  if (!nombre || /^arriendo$/i.test(nombre)) return de === 'fijo' ? 'Tu arriendo' : 'El arriendo que cobras';
  return mayuscula(conArticulo(nombre));
}

/** El aumento de ese arriendo, con el tope sobre lo último que se pagó antes. */
function _aumento({ x, de }, gastos, hoyISO) {
  return aumentoDelArriendo(x, hoyISO, de === 'fijo' ? { valorDeAntes: fecha => pagadoAntesDe(x, gastos, fecha) } : {});
}

/** Cuánto se explica: el nivel no esconde el tope, cambia cuánto se dice de él. */
const _COMO_SE_CALCULA = {
  principiante: () => '',
  intermedio: a => `Sube ${textoPorcentaje(a.ipc)}, lo que subieron los precios en ${a.anio - 1}.`,
  avanzado: a => `Es el valor de antes más el IPC de ${a.anio - 1} (${textoPorcentaje(a.ipc)}), como dice la Ley 820 de 2003.`,
};

/** Mientras el DANE no publica el IPC: cuándo sale o, si ya debió salir, que llega con Finko. */
function _esperaElIpc(anio, hoyISO) {
  if (hoyISO < `${anio}-01-${String(DIA_DEL_IPC + 7).padStart(2, '0')}`) return `Cuánto, se sabe cerca del ${DIA_DEL_IPC} de enero, cuando el DANE publica cuánto subieron los precios en ${anio - 1}.`;
  return `Finko todavía no tiene cuánto subieron los precios en ${anio - 1}. Llega con la próxima actualización.`;
}

/**
 * Cuánto puede subir cada arriendo, cerca de la fecha del contrato. Lo que
 * se debe de antes va primero y con su valor: mientras falte, este espera.
 * Si el valor ya cambió por otro lado y no pasa el tope, ya está resuelto.
 */
export function pendientesDelArriendo(state, { hoyISO, nivel }) {
  const gastos = state.gastos ?? [];
  return _arriendos(state).flatMap((arriendo) => {
    const { x, de } = arriendo;
    const a = _aumento(arriendo, gastos, hoyISO);
    if (!a || (a.yaCambio && (a.tope === null || a.monto <= a.tope))) return [];
    if (de === 'fijo') {
      const { fecha } = situacionDelFijo(x, gastos, hoyISO);
      if (fecha && fecha < a.fecha) return [];
    }
    const que = nombreDelArriendo(arriendo);
    const desde = `desde el ${fechaLarga(a.fecha, hoyISO)}`;
    const clave = `${a.tope === null ? 'arriendo-espera' : 'arriendo'}:${x.id}:${a.anio}`;
    const parte = de === 'fijo' ? 'fijos' : 'tesoreria';
    if (_dejado(state, clave, hoyISO)) return [];
    if (a.tope === null) {
      return [{ clave, tono: '', parte, icono: 'home', que, pasa: `puede subir ${desde}`, sub: _esperaElIpc(a.anio, hoyISO), botones: [{ texto: 'Ahora no', accion: 'resolver-dejar', datos: { clave } }] }];
    }
    const datos = { id: x.id, de };
    const pasa = a.monto > a.tope;
    return [{
      clave, tono: pasa ? 'ambar' : '', parte, icono: 'home', que, pasa: 'puede subir hasta', cifra: a.tope, luego: desde,
      sub: pasa ? `Tienes anotado más que eso. ${de === 'fijo' ? 'Revisa lo que te subieron.' : 'Revisa lo que vas a cobrar.'}` : (_COMO_SE_CALCULA[nivel] ?? _COMO_SE_CALCULA.intermedio)(a),
      botones: pasa
        ? [{ texto: 'Revisar', accion: 'resolver-arriendo', datos, ventana: true }]
        : [{ texto: 'Otro valor', accion: 'resolver-arriendo', datos, ventana: true }, { texto: 'Actualizar', accion: 'resolver-subir-arriendo', datos }],
    }];
  });
}

/**
 * Todo lo que hay por resolver, de lo más urgente a lo que puede esperar.
 *
 * @param {object} state
 * @param {{ hoyISO: string, nivel: string, pagos: { ahora: object[], delMes: object[], despues: object[] },
 *   usura?: { valor: number }|null, descontado?: boolean, otras?: object[], sinSaldo?: string[], repetido?: object|null, completar?: object[] }} datos
 *   `otras`: los demás avisos de hoy, ya como pendientes. `sinSaldo`: pagos automáticos que ya avisan que la cuenta no
 *   alcanza. `descontado`: arriba se ve lo que puede gastar.
 * @returns {{ clave: string, tono: ''|'rojo'|'ambar', parte: string, icono?: string, dibujo?: string, que: string, pasa?: string, antes?: string,
 *   fuerte?: boolean, sub?: string, monto?: number, cerca?: boolean, iguales?: boolean, botones: object[] }[]}
 *   `parte`: de qué sección es, para su color. `dibujo`: el logo o el ícono de su categoría. `iguales`: ningún botón pesa más que otro.
 */
export function pendientesDeInicio(state, { hoyISO, nivel, pagos, usura = null, descontado = false, otras = [], sinSaldo = [], repetido = null, completar = [] }) {
  const porId = new Map((state.compromisos ?? []).map(c => [c.id, c]));
  const vivas = compromisosActivos(state.compromisos ?? []).filter(c => esDeuda(c.tipo) && Number(c.saldoTotal) > 0);
  const propias = state.categoriasPersonalizadas ?? [];
  const lista = [];

  for (const p of [...pagos.ahora, ...pagos.delMes, ...pagos.despues]) {
    const c = porId.get(p.id);
    // Lo que el banco descuenta solo no pide nada antes de su fecha.
    if (!c || p.dias > DIAS_DE_ESTA_SEMANA || (c.debitoAutomatico && p.dias > 0) || sinSaldo.includes(p.id)) continue;
    lista.push(_pago(p, c, { hoyISO, vivas, descontado, propias }));
  }
  lista.push(...otras.filter(o => o.urgente));

  const [anio, mes] = hoyISO.split('-').map(Number);
  presupuestosActivos(state.presupuestos ?? [])
    .map(p => ({ p, x: calcularProgreso(p, state.gastos ?? [], anio, mes) }))
    .filter(({ p, x }) => x.estado === 'excedido' && !_dejado(state, `limite:${p.id}`, hoyISO))
    .sort((a, b) => b.x.porcentaje - a.x.porcentaje)
    .forEach(({ p, x }) => lista.push({
      clave: `limite:${p.id}`, tono: 'ambar', parte: 'gast', dibujo: iconoCategoria(iconoDeCategoriaGasto(p.categoria, propias)), fuerte: true, que: p.categoria, pasa: 'pasó su límite por', cifra: -x.restante,
      llevas: [x.gastado, x.asignado], botones: [{ texto: 'Revisar', accion: 'resolver-limite', datos: { id: p.id }, ventana: true }],
    }));

  if (usura) {
    vivas.filter(c => tasaSabida(c) > usura.valor && c.interesRevisado !== c.tasa).forEach(c => lista.push({
      clave: `interes:${c.id}`, tono: 'ambar', parte: 'deudas', icono: 'trending-up', fuerte: true, que: `El interés ${deQuien(c, vivas)}`, pasa: 'parece más alto que el máximo legal',
      botones: [{ texto: 'Revisar', accion: 'compromiso-detalle', datos: { id: c.id }, ventana: true }],
    }));
  }

  lista.push(...pendientesDelArriendo(state, { hoyISO, nivel }));

  lista.push(...otras.filter(o => !o.urgente), ..._faltantes(state, hoyISO));

  if (repetido) {
    const datos = { clave: repetido.clave };
    lista.push({
      clave: `repetido:${repetido.clave}`, tono: '', parte: 'gast', icono: 'recurring', que: mayuscula(enFrase(repetido.nombre)),
      pasa: `se repite hace ${repetido.veces} ${repetido.frecuencia === 'Quincenal' ? 'quincenas' : 'meses'}. ¿Es un pago fijo?`,
      sub: nivel === 'principiante' && !state.config?.fijoExplicado ? FIJO_O_DIA : '', monto: repetido.monto, cerca: repetido.varia,
      botones: [{ texto: 'No', largo: `No, ${repetido.nombre} no es un pago fijo`, accion: 'repetido-no', datos }, { texto: 'Pasar a Fijos', accion: 'repetido-pasar', datos }],
    });
  }

  for (const p of completar) {
    if (p.tipo === 'gastos-sin-nombre') {
      const n = p.gastos.length;
      lista.push({
        clave: 'sin-nombre', tono: '', parte: 'gast', icono: 'gastos', que: n === 1 ? 'Un gasto' : `${n} gastos`, pasa: n === 1 ? 'no dice en qué fue' : 'no dicen en qué fueron', monto: p.total,
        botones: [{ texto: 'Completar', accion: 'editar-gasto', datos: { id: p.gastos[0].id }, ventana: true }],
      });
    } else {
      const datos = { concepto: p.concepto, etiqueta: p.etiqueta };
      lista.push({
        clave: `gusto:${p.concepto}`, tono: '', parte: 'gast', icono: 'gastos', iguales: true, que: p.etiqueta, pasa: `va ${p.veces} ${p.veces === 1 ? 'vez' : 'veces'} este mes. ¿Fue una necesidad o un deseo?`, monto: p.total,
        botones: [['necesidad', 'Necesidad'], ['gusto', 'Deseo']].map(([respuesta, texto]) => ({ texto, accion: 'gastos-gusto-o-necesidad', datos: { ...datos, respuesta } })),
      });
    }
  }
  return lista;
}

// ── HTML (puro) ──────────────────────────────────────────────────

function _boton(b, frase, peso) {
  const clase = `ini-boton res-boton${peso ? ` res-boton--${peso}` : ''}`;
  const nombre = esc(b.largo ?? `${b.texto}. ${frase}`);
  if (b.href) return `<a class="${clase}" href="${esc(b.href)}" aria-label="${nombre}">${esc(b.texto)}</a>`;
  const datos = Object.entries(b.datos ?? {}).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');
  return `<button type="button" class="${clase}" data-action="${b.accion}"${datos}${b.ventana ? ' aria-haspopup="dialog"' : ''} aria-label="${nombre}">${esc(b.texto)}</button>`;
}

/** El último botón es el que resuelve; el primer pendiente lo lleva lleno. */
function _pesoDelBoton(p, i, principal) {
  if (i === p.botones.length - 1) return principal && !p.iguales ? 'principal' : '';
  return p.iguales ? '' : 'texto';
}

function _fila(p, { oculto, principal }) {
  const m = n => (oculto ? MASCARA : f(n));
  const pasa = [p.pasa, p.cifra !== undefined ? m(p.cifra) : ''].filter(Boolean).join(' ');
  const frase = [p.antes, p.que, pasa, p.luego].filter(Boolean).join(' ');
  // Ni la cifra ni el día quedan solos en el renglón de abajo.
  const junto = t => esc(t ?? '').replace(/ (\d)/g, '&nbsp;$1');
  const conCifra = p.cifra !== undefined ? `${esc(p.pasa)} <span class="res-cifra">${m(p.cifra)}</span>` : junto(p.pasa);
  const estado = [conCifra, junto(p.luego)].filter(Boolean).join(' ');
  const texto = p.llevas ? `Llevas ${m(p.llevas[0])} de ${m(p.llevas[1])}` : p.sub ?? '';
  const sub = texto ? `<p class="res-sub">${esc(texto)}</p>` : '';
  const monto = p.monto > 0 ? `<b class="ini-cifra res-monto">${p.cerca && !oculto ? '<small>Cerca de</small> ' : ''}${m(p.monto)}</b>` : '';
  return `
      <li class="res-fila${p.tono ? ` res-fila--${p.tono}` : ''}${principal ? ' res-fila--primera' : ''}" data-clave="${esc(p.clave)}" data-parte="${esc(p.parte ?? 'gast')}">
        <span class="ini-icono" aria-hidden="true">${p.dibujo ?? icon(p.icono)}</span>
        <div class="res-textos"><p${_claseFrase(frase)}><b class="res-que">${esc([p.antes, p.que].filter(Boolean).join(' '))}</b>${estado ? ` <span class="res-pasa${p.fuerte ? ' res-pasa--fuerte' : ''}">${p.fuerte ? icon('alert') : ''}<span>${estado}</span></span>` : ''}</p>${monto ? sub : ''}</div>
        <div class="res-pie${p.botones.length > 1 ? ' res-pie--dos' : ''}">${monto || sub}<span class="res-botones">${p.botones.map((b, i) => _boton(b, frase, _pesoDelBoton(p, i, principal))).join('')}</span></div>
      </li>`;
}

/** Lo vencido que va primero lleva su propia tarjeta; lo demás, una sola. `alFinal`: el renglón de Calendario. */
function _lista(lista, { oculto, alFinal = '' }) {
  const filas = lista.map((p, i) => _fila(p, { oculto, principal: i === 0 }));
  const vencida = lista[0]?.tono === 'rojo' ? filas.shift() : '';
  const resto = filas.join('') + (alFinal ? `<li class="res-final">${alFinal}</li>` : '');
  return [vencida && `<ul class="res-lista res-lista--vencida" role="list">${vencida}</ul>`, resto && `<ul class="res-lista" role="list">${resto}</ul>`].filter(Boolean).join('');
}

/** Lo que se ve en Inicio: tres, o "Estás al día". `calendario`: el renglón que cierra la lista. */
export function htmlPorResolver(lista, { oculto, calendario = '' }) {
  if (!lista.length) return `<h2 class="ini-titulo res-al-dia" id="atencion-hoy-titulo"><span class="ini-hecho" aria-hidden="true">${icon('check')}</span>Estás al día</h2>${_lista([], { oculto, alFinal: calendario })}`;
  const todos = lista.length > MAX_POR_RESOLVER
    ? `<button type="button" class="ini-enlace res-todos" data-action="resolver-todos" aria-haspopup="dialog">Ver todos (${lista.length})${icon('chevron-right')}</button>` : '';
  return `
    <div class="ini-cabeza"><h2 class="ini-titulo" id="atencion-hoy-titulo">Por resolver</h2>${todos}</div>
    ${_lista(lista.slice(0, MAX_POR_RESOLVER), { oculto, alFinal: calendario })}`;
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

/** Si lo escrito pasa lo que permite la ley, lo dice sin asustar; si no, nada. */
export function htmlPasaLaLey({ monto, tope, de }, { oculto }) {
  if (!(monto > tope)) return '';
  const m = oculto ? MASCARA : f(tope);
  return `${icon('alert')}<span>Es más de lo que permite la ley (<b class="res-cifra">${m}</b>). ${de === 'fijo' ? 'Puedes mostrarle a tu arrendador la Ley 820 de 2003.' : 'La Ley 820 de 2003 no deja cobrar más.'}</span>`;
}

/** "Me subieron otro valor": lo escribe, y si pasa el tope se dice; se deja guardar igual. */
export function htmlOtroValor({ id, de, anio, que, fecha, tope, monto }, { oculto, hoyISO }) {
  const m = n => (oculto ? MASCARA : f(n));
  const datos = `data-id="${esc(id)}" data-de="${esc(de)}"`;
  return `
    <header class="ini-hoja__cabeza"><h2 class="ini-hoja__titulo" id="resolver-titulo" tabindex="-1">${de === 'fijo' ? '¿Cuánto te subieron?' : '¿Cuánto vas a cobrar?'}</h2><p class="ini-hoja__sub">${esc(`${que}, desde el ${fechaLarga(fecha, hoyISO)}.`)} Lo máximo que permite la ley es <span class="res-cifra">${m(tope)}</span>.</p></header>
    <div class="ini-hoja__cuerpo">
      <div class="dia-dato"><label for="resolver-arriendo">${de === 'fijo' ? 'Vas a pagar' : 'Vas a cobrar'}</label><span class="dia-dato__valor"><span aria-hidden="true">$</span><input type="text" id="resolver-arriendo" inputmode="numeric" autocomplete="off" data-miles value="${oculto ? '' : miles(monto)}"></span></div>
      <p class="res-aviso" id="resolver-arriendo-aviso" aria-live="polite">${htmlPasaLaLey({ monto, tope, de }, { oculto })}</p>
      <button type="button" class="dia-enlace" data-action="resolver-no-vivienda" ${datos}>Es un local u oficina</button>
    </div>
    <div class="ini-hoja__pie">
      <button type="button" class="ini-boton ini-boton--dinero" data-action="resolver-guardar-arriendo" ${datos}>Guardar</button>
      <button type="button" class="ini-boton res-boton" data-action="resolver-dejar" data-clave="${esc(`arriendo:${id}:${anio}`)}">Ahora no</button>
    </div>`;
}

/** "¿En qué mes empezó tu contrato?", en la hoja de Por resolver. */
export function htmlHojaContrato(d, { que, hoyISO }) {
  return `
    <header class="ini-hoja__cabeza"><h2 class="ini-hoja__titulo" id="resolver-titulo" tabindex="-1">¿En qué mes empezó tu contrato?</h2><p class="ini-hoja__sub">${esc(`Así Finko sabe cuándo puede subir ${_minuscula(que)}.`)}</p></header>
    <div class="ini-hoja__cuerpo" id="resolver-contrato">${htmlContrato(d, { hoyISO, accion: 'resolver-contrato-elegir' })}</div>
    <div class="ini-hoja__pie"><button type="button" class="ini-boton ini-boton--dinero" data-action="resolver-guardar-contrato">Guardar</button></div>`;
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
  if (/^(limite|arriendo):/.test(clave)) cerrarModal(_hoja());
  mostrarToast({ titulo: 'Listo, no te lo recordamos este mes', accion: { texto: 'Deshacer', alTocar: () => { S.config.dejadoEsteMes = antes; _cambio('config'); } } });
}

// ── EL ARRIENDO, EN LA HOJA ──────────────────────────────────────

/** El arriendo que se está resolviendo. */
let _arriendo = null;
/** Lo elegido en "¿En qué mes empezó tu contrato?". */
let _contrato = null;

const _elArriendo = (id, de) => (de === 'ingreso' ? S.ingresos : S.compromisos)?.find(x => x.id === id) ?? null;

/** Cambia el fijo o el ingreso; devuelve cómo volver atrás. */
function _cambiarArriendo({ id, de }, cambios) {
  if (de === 'fijo') return cambiarFijo(id, cambios);
  const x = _elArriendo(id, de);
  const antes = Object.fromEntries(Object.keys(cambios).map(k => [k, x[k] ?? null]));
  editar('ingresos', id, cambios);
  return () => editar('ingresos', id, antes);
}

/** La hoja se cierra si es la de este arriendo; la lista completa se queda y se refresca. */
function _cerrarSiEsSuya() {
  if (_hoja()?.hasAttribute('data-open') && !_conTodos) cerrarModal(_hoja());
}

function _abrirArriendo(id, de) {
  const x = _elArriendo(id, de);
  const a = x && _aumento({ x, de }, S.gastos ?? [], hoy());
  if (!a || a.tope === null) return;
  _arriendo = { id, de, anio: a.anio, fecha: a.fecha, tope: a.tope, que: nombreDelArriendo({ x, de }) };
  _mostrar(htmlOtroValor({ ..._arriendo, monto: a.monto }, { oculto: _deAhora().oculto, hoyISO: hoy() }));
}

function _avisarSiPasa() {
  const aviso = document.getElementById('resolver-arriendo-aviso');
  if (!aviso || !_arriendo) return;
  const html = htmlPasaLaLey({ ..._arriendo, monto: desdeMiles(document.getElementById('resolver-arriendo').value) }, { oculto: _deAhora().oculto });
  if (aviso.innerHTML !== html) aviso.innerHTML = html;
}

/** Guarda el valor desde la fecha del contrato y deja resuelto ese año. */
function _guardarArriendo(monto) {
  const { id, de, anio, fecha, que } = _arriendo;
  const antes = Number(_elArriendo(id, de).monto) || 0;
  const deshacer = _cambiarArriendo(_arriendo, { monto, aumentoRevisado: anio });
  _cerrarSiEsSuya();
  const { oculto } = _deAhora();
  mostrarToast({
    titulo: monto === antes ? `Listo, ${_minuscula(que)} sigue igual` : `Actualizaste ${_minuscula(que)}`,
    detalle: oculto || monto === antes ? '' : `Desde el ${fechaLarga(fecha, hoy())} ${de === 'fijo' ? 'pagas' : 'cobras'} ${f(monto)}.`,
    accion: { texto: 'Deshacer', alTocar: deshacer },
  });
}

function _subirAlTope(id, de) {
  const x = _elArriendo(id, de);
  const a = x && _aumento({ x, de }, S.gastos ?? [], hoy());
  if (!a || a.tope === null) return;
  _arriendo = { id, de, anio: a.anio, fecha: a.fecha, tope: a.tope, que: nombreDelArriendo({ x, de }) };
  _guardarArriendo(a.tope);
}

function _guardarOtroValor() {
  const campo = document.getElementById('resolver-arriendo');
  const monto = desdeMiles(campo.value);
  if (!(monto > 0)) { campo.focus(); announce('Escribe un valor.', 'assertive'); return; }
  _guardarArriendo(monto);
}

function _noEsVivienda(id, de) {
  const x = _elArriendo(id, de);
  const deshacer = _cambiarArriendo({ id, de }, { noEsVivienda: true });
  _cerrarSiEsSuya();
  mostrarToast({ titulo: `Listo, Finko no calcula cuánto puede subir ${_minuscula(nombreDelArriendo({ x, de }))}`, accion: { texto: 'Deshacer', alTocar: deshacer } });
}

function _abrirContrato(id, de) {
  const x = _elArriendo(id, de);
  if (!x) return;
  const cumple = seCumple(x);
  _contrato = { id, de, mes: cumple?.mes ?? 0, anio: Number(mesDelContrato(x)?.slice(0, 4)) || 0, vivienda: !x.noEsVivienda, dia: cumple?.dia ?? (Number(x.diaPago) || 1), que: nombreDelArriendo({ x, de }) };
  _mostrar(htmlHojaContrato(_contrato, { que: _contrato.que, hoyISO: hoy() }));
}

function _elegirContrato({ campo, valor }) {
  _contrato[campo] = campo === 'vivienda' ? Boolean(valor) : Number(valor);
  document.getElementById('resolver-contrato').innerHTML = htmlContrato(_contrato, { hoyISO: hoy(), accion: 'resolver-contrato-elegir' });
  _cuerpo().querySelector(`[data-campo="${campo}"][data-valor="${valor}"]`)?.focus({ preventScroll: true });
}

function _guardarContrato() {
  const d = _contrato;
  if (d.vivienda && !(d.mes && d.anio)) {
    _cuerpo().querySelector(`[data-campo="${d.mes ? 'anio' : 'mes'}"]`)?.focus();
    announce(d.mes ? 'Elige el año.' : 'Elige el mes.', 'assertive');
    return;
  }
  const deshacer = _cambiarArriendo(d, { contratoDesde: d.mes && d.anio ? `${d.anio}-${String(d.mes).padStart(2, '0')}` : null, noEsVivienda: !d.vivienda });
  _cerrarSiEsSuya();
  mostrarToast({
    titulo: d.vivienda ? 'Listo, Finko ya sabe cuándo se cumple tu contrato' : `Listo, Finko no calcula cuánto puede subir ${_minuscula(d.que)}`,
    accion: { texto: 'Deshacer', alTocar: deshacer },
  });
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
  registrarAccion('resolver-arriendo', el => _abrirArriendo(el.dataset.id, el.dataset.de));
  registrarAccion('resolver-subir-arriendo', el => _subirAlTope(el.dataset.id, el.dataset.de));
  registrarAccion('resolver-guardar-arriendo', _guardarOtroValor);
  registrarAccion('resolver-no-vivienda', el => _noEsVivienda(el.dataset.id, el.dataset.de));
  registrarAccion('resolver-contrato', el => _abrirContrato(el.dataset.id, el.dataset.de));
  registrarAccion('resolver-contrato-elegir', el => _elegirContrato(el.dataset));
  registrarAccion('resolver-guardar-contrato', _guardarContrato);
  _hoja()?.addEventListener('input', (e) => { if (e.target.id === 'resolver-arriendo') _avisarSiPasa(); });
  // Resolver algo desde la lista abre su hoja o su aviso: esta se quita antes.
  _hoja()?.addEventListener('click', (e) => {
    const accion = e.target.closest('[data-action]')?.dataset.action ?? '';
    if (e.target.closest('a') || !/^(resolver-|modal-close|$)/.test(accion)) cerrarModal(_hoja());
  }, true);
}
