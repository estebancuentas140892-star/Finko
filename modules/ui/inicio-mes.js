/**
 * ui/inicio-mes.js - las piezas del mes en Inicio, en el teléfono (INI.9, [ADR 270](../../docs/DECISIONS/270-inicio-por-niveles-en-el-telefono.md)).
 *
 * Una sola lista, de aquí a fin de mes: lo vencido y lo de hoy, cada uno con
 * su botón de pagar; lo que viene, con su día; y qué queda o qué falta
 * después de pagar. Las cifras salen de `infra/inicio.js`, la misma cuenta
 * del encabezado.
 *
 * Funciones puras: reciben los datos y devuelven HTML. Las pinta
 * `ui/atencion-hoy.js`.
 */

import { f, esc, traeEnlaceLargo, formateadorFecha, hoy as hoyISO } from '../infra/utils.js';
import { icon } from '../infra/icons.js';
import { fechaDelFondo } from '../infra/plan-pagos.js';

/** Pagos para ahora con su propia pieza; el resto va en la hoja del día. */
export const MAX_AHORA = 3;
/** Lo que viene, a la vista; el resto va en el Calendario. */
export const MAX_PROXIMOS = 3;

export const MASCARA = '$ ••••••';

/** Lo que no es un pago: a dónde lleva y de qué color va. */
const _OTROS = Object.freeze({
  ingreso:  { href: '#tesoreria',  tono: 'entra',   signo: '+' },
  personal: { href: '#personales', tono: 'deben',   signo: '+' },
  apartado: { href: '#apartados',  tono: 'reserva', signo: '' },
  fondo:    { href: '#fondo',      tono: 'fondo',   signo: '' },
});

const _claseNombre = (t) => `ini-nombre${traeEnlaceLargo(t) ? ' ini-nombre--enlace' : ''}`;
const _dia = (dias, hoy) => new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + dias);
const _semana = (fecha) => formateadorFecha('es-CO', { weekday: 'long' }).format(fecha);
const _mes = (fecha) => formateadorFecha('es-CO', { month: 'long' }).format(fecha);
const _mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);

/** "Vence hoy", "Venció ayer", "Venció el viernes 18", "Venció el 18 de noviembre". */
export function cuandoVencio(dias, hoy = new Date()) {
  if (dias === 0) return 'Vence hoy';
  if (dias === -1) return 'Venció ayer';
  const fecha = _dia(dias, hoy);
  return dias > -7 ? `Venció el ${_semana(fecha)} ${fecha.getDate()}` : `Venció el ${fecha.getDate()} de ${_mes(fecha)}`;
}

/** "Mañana", "En 4 días". */
const _cuando = (dias) => (dias === 1 ? 'Mañana' : `En ${dias} días`);

/** El título de la lista: dice lo mismo que la cifra de arriba. */
export function tituloDelMes(nivel, primera, ultimoDia) {
  if (primera === 'gastar') return 'Ya está descontado';
  if (nivel === 'principiante') return `Tus pagos hasta el ${ultimoDia}`;
  return nivel === 'avanzado' ? `Flujo hasta el ${ultimoDia}` : 'De aquí a fin de mes';
}

/** Un pago vencido o de hoy: qué es, desde cuándo y el botón que lo paga. */
function _htmlAhora(p, { nivel, oculto, hoy }) {
  const vencido = p.dias < 0;
  const estado = vencido && nivel === 'avanzado' && p.dias < -1
    ? `Vencido hace ${-p.dias} días` : cuandoVencio(p.dias, hoy);
  const pagar = oculto ? 'Pagar' : `Pagar ${f(p.monto)}`;
  return `
      <li class="ini-pieza ini-ahora ini-ahora--${vencido ? 'vencido' : 'hoy'}" data-seccion="compromisos">
        <div class="ini-ahora__textos">
          <p class="${_claseNombre(p.descripcion)}" title="${esc(p.descripcion)}">${esc(p.descripcion || 'Pago')}</p>
          <p class="ini-ahora__estado">${icon(vencido ? 'alert' : 'clock')}<span>${estado}</span></p>
        </div>
        <button type="button" class="ini-boton ini-ahora__pagar" data-action="inicio-pagar-uno" data-id="${esc(p.id)}"
                aria-label="${pagar}, ${esc(p.descripcion || 'Pago')}">${pagar}</button>
      </li>`;
}

/**
 * Algo que viene: un pago (abre su ficha) o lo que entra, te deben o quieres
 * guardar (lleva a su sección). `grande` es el único pago que falta: el día y
 * el monto se leen de lejos.
 */
function _htmlProximo(p, { nivel, oculto, hoy, grande = false }) {
  const otro = _OTROS[p.tipo];
  const fecha = _dia(p.dias, hoy);
  // Un color para cada parte (ADR 272): el fijo, cielo; la deuda, rosado.
  const tono = otro?.tono ?? (String(p.tipo).startsWith('deuda') ? 'deuda' : '');
  const denso = nivel === 'avanzado';
  const signo = otro ? otro.signo : (denso ? '-' : '');
  const monto = oculto ? MASCARA : `${signo}${f(p.monto)}`;
  const dia = denso ? '' : `<span class="ini-dia"><span>${_semana(fecha)}</span><b>${fecha.getDate()}</b></span>`;
  const cuando = denso ? _mayuscula(`${_semana(fecha)} ${fecha.getDate()}`) : _cuando(p.dias);
  const clase = `ini-pieza ini-proximo${grande ? ' ini-proximo--grande' : ''}${denso ? ' ini-proximo--denso' : ''}${tono ? ` ini-proximo--${tono}` : ''}`;
  const dentro = `${dia}
          <span class="ini-proximo__textos">
            <span class="${_claseNombre(p.descripcion)}" title="${esc(p.descripcion)}">${esc(p.descripcion || 'Pago')}</span>
            <span class="ini-proximo__cuando">${cuando}</span>
          </span>
          <span class="ini-cifra">${monto}</span>`;
  return `
      <li>${otro
    ? `<a class="${clase}" href="${otro.href}">${dentro}</a>`
    : `<button type="button" class="${clase}" data-action="compromiso-detalle" data-id="${esc(p.id)}" aria-haspopup="dialog">${dentro}</button>`}
      </li>`;
}

/** "Ver 4 pagos más · Del 27 al 31 · $X": al Calendario. */
function _htmlVerMas(resto, { oculto, hoy }) {
  const pagos = resto.filter(p => !_OTROS[p.tipo]);
  const [a, b] = [resto[0].dias, resto.at(-1).dias].map(d => _dia(d, hoy).getDate());
  const que = pagos.length === resto.length ? (resto.length === 1 ? '1 pago más' : `${resto.length} pagos más`) : `${resto.length} más`;
  const suma = pagos.reduce((s, p) => s + p.monto, 0);
  return `
      <li><a class="ini-pieza ini-fila ini-fila--fecha" href="#agenda">
          ${icon('agenda')}
          <span class="ini-fila__textos"><span class="ini-nombre">Ver ${que}</span><span class="ini-fila__dato">${a === b ? `El ${a}` : `Del ${a} al ${b}`}</span></span>
          <span class="ini-fila__fin">${pagos.length && !oculto ? `<span class="ini-cifra">${f(suma)}</span>` : ''}${icon('chevron-right', 'icon ini-chev')}</span>
        </a></li>`;
}

/** Abre lo que se puede hacer con lo que falta (`ui/inicio-plan.js`). */
export const htmlVerOpciones = () => '<button type="button" class="ini-boton ini-boton--linea" data-action="inicio-opciones" aria-haspopup="dialog">Ver opciones</button>';

/** El plan que la persona guardó: ocupa el lugar de lo que falta. */
export function htmlPlan({ titulo, texto }, h = 'h3') {
  return `
    <section class="ini-pieza ini-plan">
      <${h} class="ini-plan__titulo">${titulo}</${h}>
      <p class="ini-plan__texto">${esc(texto)}</p>
      <button type="button" class="ini-boton ini-boton--linea" data-action="inicio-opciones" aria-haspopup="dialog" aria-label="Cambiar tu plan">Cambiar</button>
    </section>`;
}

/**
 * El fondo que no se puede usar hoy va aparte, y no cuenta en lo disponible
 * (D9). Tocarlo deja cambiar la respuesta.
 */
export function htmlFondoAparte(dinero, { oculto }) {
  if (!dinero || dinero.aLaMano) return '';
  const banco = dinero.acceso === 'banco';
  const detalle = banco ? 'Hay que ir para sacarlo'
    : dinero.accesoHasta ? `Hasta el ${fechaDelFondo(dinero.accesoHasta)}` : 'Todavía no se puede usar';
  return `
    <button type="button" class="ini-pieza ini-fila ini-fila--fondo" data-action="inicio-fondo-acceso" aria-haspopup="dialog">
      ${icon(banco ? 'cuentas' : 'lock')}
      <span class="ini-fila__textos"><span class="ini-nombre">${banco ? 'Fondo en el banco' : 'Fondo en un CDT'}</span><span class="ini-fila__dato">${detalle}</span></span>
      <span class="ini-fila__fin"><span class="ini-cifra">${oculto ? MASCARA : f(dinero.guardado)}</span>${icon('chevron-right', 'icon ini-chev')}</span>
    </button>`;
}

/** Qué dice el fondo de lo que falta. */
function _notaDelFondo({ queda, guardado, acceso, accesoHasta }, nivel) {
  const quedaria = guardado + queda;
  if (acceso === 'fecha') {
    const esteMes = accesoHasta?.slice(0, 7) === hoyISO().slice(0, 7);
    return `<p class="ini-despues__nota">${esteMes ? `Tu fondo está en un CDT hasta el ${fechaDelFondo(accesoHasta)}.` : 'Tu fondo está en un CDT y no llega a tiempo.'}</p>`;
  }
  if (quedaria < 0) return `<p class="ini-despues__nota">Con todo tu fondo aún faltarían ${f(-quedaria)}</p>`;
  if (acceso === 'banco') return '<p class="ini-despues__nota">Tu fondo alcanza, pero hay que ir al banco.</p>';
  const nota = nivel === 'avanzado' ? `Si lo cubres con el fondo, baja a ${f(quedaria)}` : `Tu fondo alcanza y quedaría en ${f(quedaria)}`;
  return `<span class="ini-reparto" aria-hidden="true"><i style="flex-grow:${quedaria}"></i><i style="flex-grow:${-queda}"></i></span>
        <p class="ini-despues__nota">${nota}</p>`;
}

/**
 * Qué queda o qué falta después de pagar. Principiante lo lee arriba.
 * `plan`: el que la persona guardó, que toma este lugar.
 */
export function htmlDespuesDePagar(dinero, { nivel, oculto, plan = null }) {
  if (nivel === 'principiante' || !dinero || dinero.pagos <= 0) return '';
  if (plan && !oculto) return htmlPlan(plan);
  const { queda, guardado, ultimoDia } = dinero;
  const falta = queda < 0;
  const avanzado = nivel === 'avanzado';
  let titulo = falta ? 'Te faltan para pagar todo' : 'Te quedan libres después de pagar';
  if (!falta && queda === 0) titulo = 'Te alcanza justo para pagar todo';
  if (avanzado) titulo = 'Saldo libre proyectado';
  const cifra = avanzado && falta ? `-${f(-queda)}` : f(Math.abs(queda));

  const conOpciones = falta && !oculto;
  const alerta = falta && !avanzado ? icon('alert') : '';
  const pie = avanzado ? `<small>Lo libre menos tus pagos, al ${ultimoDia}</small>` : '';
  const monto = !avanzado && queda === 0 ? '' : `<p class="ini-despues__cifra" data-cabe="tarjeta">${oculto ? MASCARA : cifra}</p>`;
  const nota = conOpciones && guardado > 0 ? _notaDelFondo(dinero, nivel) : '';
  const boton = conOpciones ? htmlVerOpciones() : '';
  const cabeza = `<h3 class="ini-despues__titulo">${alerta}<span>${titulo}${pie}</span></h3>`;
  // Avanzado lee la cifra al lado de su nombre; los demás, debajo y grande.
  return `
    <section class="ini-pieza ini-despues${falta ? ' ini-despues--falta' : ''}${avanzado ? ' ini-despues--denso' : ''}">
      ${avanzado
    ? `<div class="ini-despues__fila">${cabeza}${monto}</div>${nota}${boton}`
    : `${cabeza}
      <div class="ini-despues__fila">${monto}${boton}</div>${nota}`}
    </section>`;
}

/**
 * La lista del mes. Los datos vienen de `pagosDeInicio()` y, lo que no es un
 * pago, de `otrosDeLaSemana()`.
 *
 * @param {{ ahora: object[], delMes: object[], despues: object[], otros: object[] }} pagos
 * @param {ReturnType<typeof import('../infra/inicio.js').dineroDeInicio>} dinero
 * @param {{ nivel: string, oculto: boolean, plan?: { titulo: string, texto: string }|null, hoy?: Date }} opciones
 * @returns {string} '' sin nada que mostrar.
 */
export function htmlMes(pagos, dinero, { nivel, oculto, plan = null, hoy = new Date() }) {
  const { ahora, delMes, despues, otros } = pagos;
  const faltan = dinero.dias - 1;
  const porDia = (a, b) => a.dias - b.dias;
  const vienen = [...otros.filter(o => o.dias <= faltan), ...delMes].sort(porDia);
  const luego = [...otros.filter(o => o.dias > faltan), ...despues].sort(porDia);
  if (!ahora.length && !vienen.length && !luego.length) return '';
  const op = { nivel, oculto, plan, hoy };

  const juntos = ahora.length > 1
    ? `<button type="button" class="ini-boton ini-boton--borde" data-action="inicio-pagar-lote">${ahora.length > MAX_AHORA ? 'Ver y pagar' : 'Pagar'} los ${ahora.length}</button>`
    : '';
  const grande = nivel === 'intermedio' && vienen.length === 1;
  const resto = vienen.slice(MAX_PROXIMOS);
  // Uno solo de más ocupa lo mismo que "Ver 1 más": se muestra.
  const corte = resto.length === 1 ? vienen.length : MAX_PROXIMOS;
  const filas = [
    ...ahora.slice(0, MAX_AHORA).map(p => _htmlAhora(p, op)),
    juntos && `<li>${juntos}</li>`,
    ...vienen.slice(0, corte).map(p => _htmlProximo(p, { ...op, grande })),
    vienen.length > corte && _htmlVerMas(vienen.slice(corte), op),
  ].filter(Boolean).join('');
  const lista = filas ? `<ul class="ini-lista" role="list">${filas}</ul>` : '';
  const nada = filas ? '' : `<p class="ini-nota">No tienes más pagos en ${_mes(hoy)}.</p>`;
  const otroMes = luego.length ? `
    <h3 class="ini-subtitulo">En ${_mes(_dia(luego[0].dias, hoy))}</h3>
    <ul class="ini-lista" role="list">${luego.slice(0, MAX_PROXIMOS).map(p => _htmlProximo(p, op)).join('')}</ul>` : '';
  return `${lista}${nada}${htmlDespuesDePagar(dinero, op)}${otroMes}`;
}

/** Nada por pagar: Tino descansa y dice cuándo es lo próximo. */
export function htmlTodoAlDia({ proximo = '', conTino = true, hoy = new Date() } = {}) {
  return `
    <section class="ini-pieza ini-al-dia">
      ${conTino ? '<img class="ini-al-dia__tino" src="assets/tino/tino-hamaca.svg" alt="" width="918" height="1009" decoding="async" draggable="false">' : icon('check-circle')}
      <div>
        <h3 class="ini-al-dia__titulo">Todo al día</h3>
        <p class="ini-al-dia__texto">No tienes más pagos en ${_mes(hoy)}.${proximo ? ` El próximo es el ${esc(proximo)}.` : ''}</p>
      </div>
    </section>`;
}

/** La cabeza de la lista: su título y el enlace al Calendario. */
export function htmlCabezaMes(titulo) {
  return `
    <div class="ini-cabeza">
      <h2 class="ini-titulo" id="atencion-hoy-titulo">${titulo}</h2>
      <a class="ini-enlace" href="#agenda">Calendario${icon('chevron-right')}</a>
    </div>`;
}

/**
 * Un límite que se pasó o está cerca. Principiante lo lee como consejo; los
 * demás, con su barra: la marca es el límite y lo rojo, lo que se pasó.
 *
 * @param {import('../infra/avisos.js').Aviso[]} avisos los de límites, el más urgente primero.
 */
export function htmlLimite(avisos, { nivel, oculto }) {
  const [a] = avisos;
  if (!a) return '';
  const gastado = Number(a.monto) || 0;
  const tope = Number(a.extra?.asignado) || 0;
  const paso = a.tipo === 'limite-excedido';
  const nombre = esc(a.nombre);
  if (nivel === 'principiante') {
    const frase = oculto
      ? `En ${nombre} ${paso ? 'gastaste más de lo que querías' : 'estás cerca de lo que querías gastar'} este mes.`
      : `En ${nombre} llevas ${f(gastado)}, y querías gastar ${f(tope)}.`;
    return `
    <a class="ini-pieza ini-consejo" href="#presupuesto">${icon('lightbulb')}
      <span><b>Un consejo</b>${frase}</span></a>`;
  }
  const mas = avisos.length - 1;
  const hasta = paso ? (tope / gastado) * 100 : (gastado / tope) * 100;
  return `
    <a class="ini-pieza ini-limite" href="#presupuesto">
      <span class="ini-limite__cabeza">
        <span class="ini-limite__teja" aria-hidden="true">${icon('presupuesto')}</span>
        <span class="ini-fila__textos"><span class="ini-nombre">${nombre} ${paso ? 'pasó su límite' : 'está cerca de su límite'}</span>
          <span class="ini-fila__dato">${oculto ? '' : `${f(gastado)} de ${f(tope)}`}${mas > 0 ? `${oculto ? '' : '. '}Y ${mas} ${mas === 1 ? 'límite' : 'límites'} más` : ''}</span></span>
      </span>
      ${oculto ? '' : `<span class="ini-limite__barra${paso ? ' ini-limite__barra--paso' : ''}" style="--hasta:${hasta.toFixed(1)}%" aria-hidden="true"><i></i><b></b><s></s></span>`}
    </a>`;
}

/** "Gastos del mes": lo del día a día, como lo dice Gastos. '' sin gastos. */
export function htmlGastosDelMes(total, cuantos, { oculto }) {
  if (!cuantos) return '';
  return `
    <a class="ini-pieza ini-fila" href="#gast">
      ${icon('gastos')}
      <span class="ini-fila__textos"><span class="ini-nombre">Gastos del mes</span><span class="ini-fila__dato">${cuantos === 1 ? '1 gasto' : `${cuantos} gastos`}</span></span>
      <span class="ini-fila__fin"><span class="ini-cifra">${oculto ? MASCARA : f(total)}</span>${icon('chevron-right', 'icon ini-chev')}</span>
    </a>`;
}
