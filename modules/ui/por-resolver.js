/**
 * por-resolver.js - lo que Inicio pide resolver, en el teléfono ([ADR 284](../../docs/DECISIONS/284-los-avisos-viven-en-inicio.md)).
 *
 * Lo que tiene fecha o le falta un dato, en este orden: lo vencido, lo de esta
 * semana, cuánto puede subir el arriendo, los demás avisos y los datos que
 * faltan. Y lo que conviene revisar sin fecha: los límites pasados, el interés
 * muy alto y lo que se repite, que van en Consejos. Los pinta
 * `inicio-grupos.js` ([ADR 309](../../docs/DECISIONS/309-inicio-por-grupos.md)).
 * Las secciones ya no avisan: dicen el estado en su propia fila.
 *
 * `pendientesDeInicio()` y los `html*` son puros. Los botones llaman acciones
 * que ya existían; acá nacen las de revisar un límite, las del arriendo y las
 * de abrir un grupo o dejar algo para después.
 */

import { CARRO_O_MOTO, DIA_DEL_IPC, iconoDeCategoriaGasto, VEHICULOS } from '../core/constants.js';
import { S, EventBus } from '../core/state.js';
import { save } from '../core/storage.js';
import { announce } from '../infra/a11y.js';
import { aumentoDelArriendo, esArriendo, mesDelContrato, seCumple } from '../infra/arriendo.js';
import { logoDeEntidad } from '../infra/bancos.js';
import { editar } from '../infra/crud.js';
import { tejaDePago } from '../infra/fila-pago.js';
import { conceptoDeGasto } from '../infra/hormiga.js';
import { icon, iconoCategoria } from '../infra/icons.js';
import { textoPorcentaje } from '../infra/indicadores.js';
import { pagosSinDia } from '../infra/inicio.js';
import { desdeMiles, miles } from '../infra/miles.js';
import { tasaSabida } from '../infra/interes-deuda.js';
import { esc, f, hoy } from '../infra/utils.js';
import { pasarElVehiculo, vehiculoPorDecir } from '../infra/vehiculo.js';
import { situacionDelFijo } from '../infra/vencimientos.js';
import { cambiarFijo } from '../dominio/compromisos/acciones-fijo.js';
import { deQuien } from '../dominio/compromisos/deudas-textos.js';
import { conArticulo, diaDelMes, diaSemana, fechaLarga, mayuscula, nombreDelFijo } from '../dominio/compromisos/fijos-textos.js';
import { esTarjeta } from '../dominio/compromisos/logic/deudas-plan.js';
import { esEstimado, pagadoAntesDe } from '../dominio/compromisos/logic/fijos-mes.js';
import { compromisosActivos, esDeuda } from '../dominio/compromisos/logic/modelo.js';
import { fechaVencimientoInversion, nombreDeInversion } from '../dominio/inversiones/logic.js';
import { conMontoNuevo } from '../dominio/presupuesto/limites-mes.js';
import { calcularProgreso, presupuestosActivos } from '../dominio/presupuesto/logic.js';
import { enFrase, FIJO_O_DIA } from '../infra/suele-ser-fijo.js';
import { accionRegistrada, registrarAccion } from './actions.js';
import { dejarConsejo } from './consejos.js';
import { htmlContrato } from './fijo-vista.js';
import { dejadasVigentes, htmlTodos } from './inicio-grupos.js';
import { MASCARA } from './inicio-mes.js';
import { abrirModal, cerrarModal } from './modales.js';
import { olvidarPagoSinGuardar } from './pago-sin-guardar.js';
import { dejarSemana } from './semana.js';
import { mostrarToast } from './toast.js';

/** Un pago entra a la lista cuando faltan estos días o menos. */
export const DIAS_DE_ESTA_SEMANA = 7;

const _mesDe = hoyISO => hoyISO.slice(0, 7);
const _mas = (hoyISO, dias) => { const [a, m, d] = hoyISO.split('-').map(Number); const x = new Date(a, m - 1, d + dias); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };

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

/** Lo mismo en días, para la franja de su tarjeta: "Venció hace 2 días", "Vence mañana". */
export function franjaDe(dias) {
  if (dias < 0) return `Venció ${haceCuanto(-dias)}`;
  return dias === 0 ? 'Vence hoy' : dias === 1 ? 'Vence mañana' : `Vence en ${dias} días`;
}

/** "ayer", "hace 12 días", "hace 2 meses". */
export const haceCuanto = dias => (dias === 1 ? 'ayer' : dias < 60 ? `hace ${dias} días` : `hace ${Math.floor(dias / 30)} meses`);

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
    cuando: franjaDe(p.dias), titulo: esDeuda(c.tipo) ? mayuscula(nombre.replace(/^(?:el|la) /, '')) : mayuscula(nombreDelFijo(c)),
    sub: !vencido && descontado && _mas(hoyISO, p.dias).startsWith(_mesDe(hoyISO)) ? 'Deja este dinero listo para ese día' : '',
    monto: p.monto, cerca, botones: [{ texto, accion: 'inicio-pagar-uno', datos: { id: p.id }, hace: 'listo' }],
  };
}

/** Un CDT sin plazo no se puede decir cuándo se cumple. */
const _sinPlazo = i => i?.tipo === 'CDT' && Number(i.monto) > 0 && fechaVencimientoInversion(i) === null;

/** Los datos sin los que Finko no puede avisar ni calcular. De cada clase, uno: al ponerlo sigue el otro. */
function _faltantes(state, hoyISO, propias) {
  const compromisos = compromisosActivos(state.compromisos ?? []);
  const deudas = compromisos.filter(c => esDeuda(c.tipo) && Number(c.saldoTotal) > 0);
  const { fijos: fijosSinDia, deudas: deudasSinDia } = pagosSinDia({ compromisos: state.compromisos ?? [], gastos: state.gastos ?? [], hoyISO });
  const sinDia = [
    ...fijosSinDia.map(c => ({ id: c.id, que: `el día en que pagas ${conArticulo(nombreDelFijo(c))}`, accion: 'fijo-dato', hoja: 'cuando', parte: 'fijos', dibujo: tejaDePago(c, '', propias), para: 'Con ese día te decimos cuándo toca pagar.' })),
    ...deudasSinDia.map(c => ({ id: c.id, que: `el día de la cuota ${deQuien(c, deudas)}`, accion: 'deuda-dato', hoja: 'dia', parte: 'deudas', dibujo: tejaDePago(c, '', propias), para: 'Con ese día te decimos cuándo toca pagar.' })),
  ];
  const sinInteres = deudas.filter(c => tasaSabida(c) === null)
    .map(c => ({ id: c.id, que: `el interés ${deQuien(c, deudas)}`, accion: 'deuda-dato', hoja: 'interes', parte: 'deudas', dibujo: tejaDePago(c, '', propias), para: deudas.length > 1 ? 'Con ese dato, Finko sabe cuál deuda pagar primero.' : '' }));
  const sinContrato = _arriendos(state).filter(({ x }) => !mesDelContrato(x)).map(a => ({
    id: a.x.id, de: a.de, que: `el mes en que empezó ${_minuscula(nombreDelArriendo(a))}`, accion: 'resolver-contrato', hoja: 'contrato', ..._deQueArriendo(a, propias),
    para: 'Con ese dato, Finko te dice cada año cuánto puede subir.',
  }));
  const sinPlazo = (state.inversiones ?? []).filter(_sinPlazo).map(i => ({
    id: i.id, que: `la fecha de ${nombreDeInversion(i).replace(/^Tu /, 'tu ')}`, accion: 'inversion-editar', hoja: 'plazo', parte: 'inversion', dibujo: logoDeEntidad(i.entidad),
    para: 'Lo verás en Inicio antes de que se cumpla.',
  }));
  return [sinDia, sinInteres, sinContrato, sinPlazo].flatMap((lista) => {
    const x = lista.find(y => !_dejado(state, `dato:${y.hoja}:${y.id}`, hoyISO));
    if (!x) return [];
    const mas = lista.length - 1;
    return [{
      clave: `dato:${x.hoja}:${x.id}`, tono: '', parte: x.parte, dibujo: x.dibujo, antes: 'Falta', que: x.que,
      lineas: [x.para, mas > 0 ? `Y ${mas === 1 ? 'otro' : `otros ${mas}`} así` : ''].filter(Boolean),
      botones: [
        { texto: 'Ahora no', accion: 'resolver-dejar', datos: { clave: `dato:${x.hoja}:${x.id}` }, salta: true },
        { texto: 'Agregar', accion: x.accion, datos: { id: x.id, hoja: x.hoja, ...(x.de ? { de: x.de } : {}) }, ventana: true, hace: 'agrega' },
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

/** El que se paga es un fijo, con su ícono; el que se cobra, un ingreso. */
const _deQueArriendo = ({ x, de }, propias) => (de === 'fijo' ? { parte: 'fijos', dibujo: tejaDePago(x, '', propias) } : { parte: 'tesoreria' });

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
  const propias = state.categoriasPersonalizadas ?? [];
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
    const deQue = _deQueArriendo(arriendo, propias);
    if (_dejado(state, clave, hoyISO)) return [];
    if (a.tope === null) {
      return [{ clave, tono: '', ...deQue, que, pasa: `puede subir ${desde}`, sub: _esperaElIpc(a.anio, hoyISO), botones: [{ texto: 'Ahora no', accion: 'resolver-dejar', datos: { clave }, salta: true }] }];
    }
    const datos = { id: x.id, de };
    const pasa = a.monto > a.tope;
    return [{
      clave, tono: pasa ? 'ambar' : '', ...deQue, que, pasa: 'puede subir hasta', cifra: a.tope, luego: desde,
      sub: pasa ? `Tienes anotado más que eso. ${de === 'fijo' ? 'Revisa lo que te subieron.' : 'Revisa lo que vas a cobrar.'}` : (_COMO_SE_CALCULA[nivel] ?? _COMO_SE_CALCULA.intermedio)(a),
      botones: pasa
        ? [{ texto: 'Revisar', accion: 'resolver-arriendo', datos, ventana: true }]
        : [{ texto: 'Otro valor', accion: 'resolver-arriendo', datos, ventana: true }, { texto: 'Actualizar', accion: 'resolver-subir-arriendo', datos, hace: 'listo' }],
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
 * @returns {{ lista: (import('./inicio-grupos.js').Cosa & { fuerte?: boolean })[], consejos: (import('./inicio-grupos.js').Cosa & { fuerte?: boolean })[] }}
 *   `consejos`: lo que no tiene fecha. `fuerte`: en la lista lleva la señal de alerta.
 */
export function pendientesDeInicio(state, { hoyISO, nivel, pagos, usura = null, descontado = false, otras = [], sinSaldo = [], repetido = null, completar = [] }) {
  const porId = new Map((state.compromisos ?? []).map(c => [c.id, c]));
  const vivas = compromisosActivos(state.compromisos ?? []).filter(c => esDeuda(c.tipo) && Number(c.saldoTotal) > 0);
  const propias = state.categoriasPersonalizadas ?? [];
  const lista = [];
  const consejos = [];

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
    .forEach(({ p, x }) => consejos.push({
      clave: `limite:${p.id}`, tono: 'ambar', parte: 'presupuesto', dibujo: iconoCategoria(iconoDeCategoriaGasto(p.categoria, propias)), fuerte: true, que: p.categoria, pasa: 'pasó su límite por', cifra: -x.restante,
      llevas: [x.gastado, x.asignado], botones: [{ texto: 'Revisar', accion: 'resolver-limite', datos: { id: p.id }, ventana: true }],
    }));

  if (usura) {
    vivas.filter(c => tasaSabida(c) > usura.valor && c.interesRevisado !== c.tasa).forEach(c => consejos.push({
      clave: `interes:${c.id}`, tono: 'ambar', parte: 'deudas', dibujo: tejaDePago(c, '', propias), fuerte: true, que: `El interés ${deQuien(c, vivas)}`, pasa: 'parece más alto que el máximo legal',
      botones: [{ texto: 'Revisar', accion: 'compromiso-detalle', datos: { id: c.id }, ventana: true }],
    }));
  }

  lista.push(...pendientesDelArriendo(state, { hoyISO, nivel }));

  lista.push(...otras.filter(o => !o.urgente), ..._faltantes(state, hoyISO, propias));

  if (repetido) {
    const datos = { clave: repetido.clave };
    consejos.push({
      clave: `repetido:${repetido.clave}`, tono: '', parte: 'gast', dibujo: tejaDePago({ descripcion: repetido.nombre, categoria: repetido.categoria }, '', propias), que: mayuscula(enFrase(repetido.nombre)),
      pasa: `se repite hace ${repetido.veces} ${repetido.frecuencia === 'Quincenal' ? 'quincenas' : 'meses'}. ¿Es un pago fijo?`,
      sub: nivel === 'principiante' && !state.config?.fijoExplicado ? FIJO_O_DIA : '', monto: repetido.monto, cerca: repetido.varia,
      botones: [{ texto: 'No', largo: `No, ${repetido.nombre} no es un pago fijo`, accion: 'repetido-no', datos, salta: true }, { texto: 'Pasar a Fijos', accion: 'repetido-pasar', datos }],
    });
  }

  // ADR 319 D4: lo anotado antes de separar Moto y Carro, o dicho sin decir cuál.
  const vehiculo = vehiculoPorDecir(state);
  if (vehiculo) {
    consejos.push({
      clave: 'vehiculo', tono: '', parte: vehiculo.cuantos ? 'gast' : 'presupuesto', dibujo: iconoCategoria(iconoDeCategoriaGasto(CARRO_O_MOTO)), iguales: true,
      que: 'Moto y Carro ya van aparte.', pasa: vehiculo.cuantos ? `¿De qué ${vehiculo.cuantos === 1 ? 'es este gasto' : `son estos ${vehiculo.cuantos} gastos`}?` : '¿De qué es tu límite?',
      sub: 'Lo que ya anotaste no se pierde', monto: vehiculo.total,
      botones: [
        { texto: 'De los dos', accion: 'vehiculo-los-dos', salta: true },
        ...VEHICULOS.map(v => ({ texto: v, largo: `Son de ${v}`, accion: 'vehiculo-es', datos: { es: v }, hace: 'listo' })),
      ],
    });
  }

  for (const p of completar) {
    if (p.tipo === 'gastos-sin-nombre') {
      const n = p.gastos.length;
      lista.push({
        clave: 'sin-nombre', tono: '', parte: 'gast', que: n === 1 ? 'Un gasto' : `${n} gastos`, pasa: n === 1 ? 'no dice en qué fue' : 'no dicen en qué fueron', monto: p.total,
        botones: [{ texto: 'Completar', accion: 'editar-gasto', datos: { id: p.gastos[0].id }, ventana: true, hace: 'agrega' }],
      });
    } else {
      const datos = { concepto: p.concepto, etiqueta: p.etiqueta };
      const { categoria } = (state.gastos ?? []).find(g => conceptoDeGasto(g) === p.concepto) ?? {};
      consejos.push({
        clave: `gusto:${p.concepto}`, tono: '', parte: 'gast', dibujo: tejaDePago({ descripcion: p.etiqueta, categoria }, '', propias), iguales: true, que: p.etiqueta, pasa: `va ${p.veces} ${p.veces === 1 ? 'vez' : 'veces'} este mes. ¿Fue una necesidad o un deseo?`, monto: p.total,
        botones: [['necesidad', 'Necesidad', 'necesidad'], ['gusto', 'Deseo', 'deseo']].map(([respuesta, texto, hace]) => ({ texto, accion: 'gastos-gusto-o-necesidad', datos: { ...datos, respuesta }, hace })),
      });
    }
  }
  return { lista, consejos };
}

// ── HTML (puro) ──────────────────────────────────────────────────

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
/** Lo de este momento y cómo repintarlo; los pasa `atencion-hoy.js`. */
let _deAhora = () => ({ grupos: [], oculto: false, juntos: 0 });
let _repintar = () => {};
/** El grupo que la persona abrió; null, el primero con algo por ver. */
let _elegido = null;
/** El grupo que está en la hoja, o null si muestra otra cosa. */
let _enHoja = null;

export const grupoElegido = () => _elegido;

/** Deja a la vista ese grupo, con la hoja cerrada. */
export function verGrupo(id) {
  _elegido = id;
  if (_hoja()?.hasAttribute('data-open')) cerrarModal(_hoja());
}

/** Muestra algo en la hoja de Inicio. Su título lleva `id="resolver-titulo"`. */
export const mostrarEnHoja = html => _mostrar(html);

function _mostrar(html, grupo = null) {
  _enHoja = grupo;
  _cuerpo().innerHTML = html;
  _cuerpo().scrollTop = 0;
  if (_hoja().hasAttribute('data-open')) document.getElementById('resolver-titulo').focus();
  else abrirModal(_hoja());
}

/** Con la lista abierta, lo resuelto sale también de ella. */
export function refrescarTodos() {
  if (!_enHoja || !_hoja()?.hasAttribute('data-open')) return;
  const { grupos, ...op } = _deAhora();
  const enFoco = document.activeElement?.closest('.res-fila')?.dataset.clave;
  _cuerpo().innerHTML = htmlTodos(grupos.find(g => g.id === _enHoja), op);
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

function _vehiculoEs(a) {
  const { registros, deshacer } = pasarElVehiculo(S, a);
  const listo = () => ['gastos', 'presupuestos', 'config'].forEach(_cambio);
  listo();
  mostrarToast({
    titulo: registros ? `Pasaste ${registros} ${registros === 1 ? 'gasto' : 'gastos'} a ${a}` : `Tu límite quedó en ${a}`,
    accion: { texto: 'Deshacer', alTocar: () => { deshacer(); listo(); } },
  });
}

function _vehiculoDeLosDos() {
  S.config.vehiculoDeLosDos = true;
  _cambio('config');
  mostrarToast({
    titulo: 'Lo de antes queda como está', detalle: 'Lo nuevo va en Moto o en Carro',
    accion: { texto: 'Deshacer', alTocar: () => { delete S.config.vehiculoDeLosDos; _cambio('config'); } },
  });
}

const _panel = () => document.getElementById('panel-atencion-hoy');

/** Lo que cambió en Inicio recibe el foco: lo que sigue o, sin nada, "Por hoy es todo". */
const _alSiguiente = () => _panel()?.querySelector('.gru-cosa__que, .gru-visto .ini-titulo, .res-lista .res-boton, .res-al-dia')?.focus({ preventScroll: true });

export const repintarGrupos = () => _repintar();

/** Algo de Inicio se resolvió desde otro módulo: cierra la hoja y el foco pasa a lo que sigue. */
export function seResolvio() {
  if (_hoja()?.hasAttribute('data-open')) cerrarModal(_hoja());
  _elegido = null;
  _repintar();
  _alSiguiente();
}

function _abrirGrupo(id) {
  _elegido = id;
  S.config.gruposVistos = true;
  _cambio('config');
  _repintar();
  _panel()?.querySelector(`.gru-ficha[data-grupo="${id}"]`)?.focus({ preventScroll: true });
}

/** Un consejo y "Tu semana" saben hasta cuándo se callan; lo demás se anota acá. Devuelve qué decir y cómo volver atrás. */
function _anotarDejada(clave, grupo) {
  if (clave.startsWith('consejo:')) return dejarConsejo(clave.slice('consejo:'.length));
  if (clave === 'semana') return dejarSemana();
  const antes = S.config.cosasDejadas ?? {};
  const { [clave]: _, ...otras } = dejadasVigentes(antes, hoy());
  S.config.cosasDejadas = { ...otras, [clave]: hoy() };
  return {
    ...(grupo.id === 'consejos' ? { titulo: 'Listo, no vuelve en una semana' } : { titulo: 'Queda para después', detalle: `Sigue en ${grupo.nombre}` }),
    deshacer: () => { S.config.cosasDejadas = antes; },
  };
}

/** Pasa a la siguiente. Lo urgente y lo pendiente vuelven mañana. */
function _dejarParaDespues(clave) {
  const grupo = _deAhora().grupos.find(g => g.cosas.some(c => c.clave === clave));
  if (!grupo) return;
  olvidarPagoSinGuardar(clave.slice('pago:'.length));
  const elegido = _elegido;
  const { deshacer, ...dice } = _anotarDejada(clave, grupo);
  S.config.gruposVistos = true;
  // Sin nada más por ver en este grupo, sigue el que tenga algo.
  _elegido = grupo.quedan > 1 ? grupo.id : null;
  _cambio('config');
  _repintar();
  if (!_hoja()?.hasAttribute('data-open')) _alSiguiente();
  mostrarToast({ ...dice, cede: true, accion: { texto: 'Deshacer', alTocar: () => { deshacer(); _elegido = elegido; _cambio('config'); _repintar(); } } });
}

/** Se deja para otro mes: vuelve a salir si el mes que viene sigue igual. */
function _dejar(clave) {
  const antes = S.config.dejadoEsteMes ?? {};
  const mes = _mesDe(hoy());
  // Lo de meses pasados ya no dice nada.
  S.config.dejadoEsteMes = { ...Object.fromEntries(Object.entries(antes).filter(([, m]) => m === mes)), [clave]: mes };
  _cambio('config');
  if (/^(limite|arriendo):/.test(clave)) cerrarModal(_hoja());
  mostrarToast({ titulo: 'Listo, no te lo recordamos este mes', cede: true, accion: { texto: 'Deshacer', alTocar: () => { S.config.dejadoEsteMes = antes; _cambio('config'); } } });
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
  if (_hoja()?.hasAttribute('data-open') && !_enHoja) cerrarModal(_hoja());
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
 * @param {() => { grupos: ReturnType<typeof import('./inicio-grupos.js').enGrupos>, oculto: boolean, juntos: number }} deAhora
 * @param {() => void} repintar
 */
export function initPorResolver(deAhora, repintar) {
  _deAhora = deAhora;
  _repintar = repintar;
  registrarAccion('resolver-todos', (el) => { const { grupos, ...op } = _deAhora(); _mostrar(htmlTodos(grupos.find(g => g.id === el.dataset.grupo), op), el.dataset.grupo); });
  registrarAccion('grupo-abrir', el => _abrirGrupo(el.dataset.grupo));
  registrarAccion('cosa-dejar', el => _dejarParaDespues(el.dataset.clave));
  registrarAccion('vehiculo-es', el => _vehiculoEs(el.dataset.es));
  registrarAccion('vehiculo-los-dos', _vehiculoDeLosDos);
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
  // Al volver a Inicio se abre lo más importante, y ya se sabe qué es cada grupo.
  window.addEventListener('hashchange', () => {
    _elegido = null;
    if (!S.config.gruposVistos && _panel()?.querySelector('.gru-para')) { S.config.gruposVistos = true; _cambio('config'); }
  });
  // Resolver algo desde la lista abre su hoja o su aviso: esta se quita antes.
  _hoja()?.addEventListener('click', (e) => {
    const accion = e.target.closest('[data-action]')?.dataset.action ?? '';
    if (e.target.closest('a') || !/^(resolver-|cosa-dejar|modal-close|$)/.test(accion)) cerrarModal(_hoja());
  }, true);
}
