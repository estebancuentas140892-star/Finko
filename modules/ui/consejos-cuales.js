/**
 * consejos-cuales.js - qué consejo le sirve más a la persona hoy ([ADR 286](../../docs/DECISIONS/286-finko-te-aconseja-en-inicio.md)).
 *
 * `consejoDeHoy()` prueba los consejos en orden y devuelve el primero que
 * aplica: las deudas, los avances con tarjeta, lo pequeño que se repite, los servicios de video,
 * un límite que se acerca, guardar para una emergencia, lo que gastó de menos, el ritmo y cuánto queda
 * por día. Puro: no lee S ni toca el DOM. Las cifras salen de donde las saca
 * cada sección, para que nunca digan algo distinto.
 *
 * Lo que un consejo no hace: regañar, prometer, recomendar un banco, ni
 * calcular a cuánto llegaría el mes en los primeros siete días.
 */

import { nivelActual } from '../infra/nivel.js';
import { aprendidosDe, caracterDeGasto, conceptoDeGasto, gastosHormiga, topeHormiga } from '../infra/hormiga.js';
import { marcaDePago } from '../infra/fila-pago.js';
import { gastosFijosMensuales } from '../infra/bolsas.js';
import { f } from '../infra/utils.js';
import { calcularMontoTotalFondo, calcularObjetivoFondo } from '../dominio/ahorro/logic.js';
import { enFrase, mayuscula, mesYAnio, miles, nombreDeuda, NOMBRE_FORMA, porciento, vaPrimero } from '../dominio/compromisos/deudas-textos.js';
import { cuandoSePaga, diaDelMes, diaSemana, mesDe, nombreDelFijo } from '../dominio/compromisos/fijos-textos.js';
import { diasEntre } from '../dominio/compromisos/logic/fijos-mes.js';
import { calcularCompromisoMensual, compromisosActivos } from '../dominio/compromisos/logic/modelo.js';
import { esDelDiaADia, gastosMes, totalGastos } from '../dominio/gastos/logic.js';
import { calcularGastadoCategoria, presupuestosActivos } from '../dominio/presupuesto/logic.js';
import { tasaDelMes } from '../infra/interes-deuda.js';

/** "Ahora no" lo calla estos días. */
export const DIAS_SIN_REPETIR = 7;
/** Una buena noticia cerrada no vuelve en el mes. */
const DIAS_BUENA_NOTICIA = 31;
/** Desde este día del mes se puede decir a cuánto llegaría. */
export const DIA_DEL_RITMO = 8;
const PEQUENO_MINIMO = 15_000;
const MENOS_MINIMO = 20_000;
const SERVICIOS_MINIMO = 3;

const _n = v => Number(v) || 0;
const _NUMEROS = ['cero', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];
const _enPalabras = n => _NUMEROS[n] ?? String(n);
const _minuscula = t => (/^[^a-záéíóúñ]{2,}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
const _diasDelMes = iso => new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)), 0).getDate();
const _mesAntes = (iso) => { const [a, m] = iso.split('-').map(Number); return m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, '0')}`; };

/** Los consejos que la persona dejó y que todavía no pueden volver. */
export function dejadosVigentes(dejados, hoyISO) {
  return Object.fromEntries(Object.entries(dejados ?? {}).filter(([clave, dia]) => {
    const van = diasEntre(dia, hoyISO);
    return van >= 0 && van < (clave.startsWith('menos:') ? DIAS_BUENA_NOTICIA : DIAS_SIN_REPETIR);
  }));
}

/** Lo del día a día que los consejos comparten: cuánto va y si alcanza para hablar de ritmo. */
export function comoVaElMes(gastos, hoyISO) {
  const dia = diaDelMes(hoyISO);
  const [a, m] = hoyISO.split('-').map(Number);
  const mios = (gastos ?? []).filter(g => esDelDiaADia(g) && g.fecha && g.fecha.slice(0, 10) <= hoyISO);
  let primero = '';
  let ultimo = '';
  for (const { fecha } of mios) {
    if (!primero || fecha < primero) primero = fecha;
    if (fecha > ultimo) ultimo = fecha;
  }
  // Quien dejó de anotar o empezó a mitad de mes no gastó poco: falta el dato.
  const anota = Boolean(ultimo) && diasEntre(ultimo.slice(0, 10), hoyISO) < 7 && diasEntre(primero.slice(0, 10), hoyISO) >= 7;
  const delMes = gastosMes(mios, a, m);
  return {
    dia, diasMes: _diasDelMes(hoyISO), mes: mesDe(hoyISO), mios, delMes, total: totalGastos(delMes), anota,
    conRitmo: anota && dia >= DIA_DEL_RITMO && primero.slice(0, 10) <= `${hoyISO.slice(0, 8)}03`,
  };
}

const _aFinDeMes = (gastado, { dia, diasMes }) => miles((gastado / dia) * diasMes);

// ── CADA CONSEJO ─────────────────────────────────────────────────

/**
 * Cuál deuda pagar primero. Solo mientras la persona no ha elegido una forma
 * de pagar, y sin él si falta un interés: la cuenta saldría mal.
 */
function _deDeudas({ state, nivel, oculto, dinero, deudas }) {
  const m = deudas();
  const { plan } = m;
  if (!plan) return null;
  const vivas = m.deudas.map(d => d.c);
  const [vencida] = plan.vencidas;
  const suya = id => m.deudas.find(d => d.id === id);

  if (nivel === 'avanzado') {
    // Solo si lo vencido cambió el orden de su plan.
    if (!vaPrimero(m) || !plan.sigue) return null;
    const una = plan.vencidas.length === 1;
    return {
      clave: 'deudas-vencida', boton: { texto: 'Ver mi plan', accion: 'consejo-plan' },
      frase: `${una ? `${mayuscula(enFrase(suya(vencida).c, vivas))} venció y ahora va primero` : 'Las deudas vencidas van primero'} en tu plan. Cuando te pongas al día, sigue ${enFrase(suya(plan.sigue).c, vivas)}.`,
      porque: _porqueDeudas(m, { dinero, conCuentas: plan.solo && !m.faltaInteres.length }),
    };
  }

  const ahorra = miles(plan.ahorra);
  if (state.config?.planDeudas?.forma || !plan.recomendada || !plan.solo || m.faltaInteres.length || ahorra < 1000) return null;
  const forma = plan.recomendada;
  const primera = enFrase(suya(plan.con.orden.find(id => !plan.vencidas.includes(id)) ?? plan.con.orden[0]).c, vivas);
  const laForma = forma === 'igual' ? '' : `la ${NOMBRE_FORMA[forma].toLowerCase()}`;
  const queEs = forma === 'bolaNieve' ? 'pagar primero la deuda más pequeña' : 'pagar primero la deuda que más interés cobra';
  const sigueIgual = oculto ? `Si sigues igual, terminas de pagar en ${mesYAnio(plan.solo.termina)}.`
    : `Debes ${f(m.debes)}. Si sigues igual, pagarías ${f(miles(plan.solo.intereses))} en intereses hasta ${mesYAnio(plan.solo.termina)}.`;
  const gana = oculto ? 'Así pagas menos intereses.' : `Cuando puedas poner ${f(m.extra)} más al mes, ahorrarías cerca de ${f(ahorra)}.`;
  const ganaCorto = (a = '') => (oculto ? 'pagarías menos intereses' : `cuando puedas poner ${f(m.extra)} más al mes${a}, ahorrarías cerca de ${f(ahorra)} en intereses`);
  const base = { boton: { texto: 'Ver mi plan', accion: 'consejo-plan' }, porque: _porqueDeudas(m, { dinero, conCuentas: true }) };

  if (vencida) {
    const quien = plan.vencidas.length > 1 ? 'las cuotas vencidas' : enFrase(suya(vencida).c, vivas);
    const quedaOtra = Boolean(plan.sigue);
    return {
      ...base, clave: 'deudas-vencida', titulo: `Primero ponte al día con ${quien}`,
      parrafos: [sigueIgual, laForma ? `Después te conviene ${laForma}: ${queEs}. ${gana}` : `${quedaOtra ? `Después sigue ${primera}. ` : ''}${gana}`],
      frase: laForma ? `Ponte al día con ${quien} y sigue con ${laForma}: ${ganaCorto()}.` : `Ponte al día con ${quien}${quedaOtra ? ` y sigue con ${primera}` : ''}: ${ganaCorto()}.`,
    };
  }
  if (!laForma) {
    return { ...base, clave: 'deudas', titulo: `Te conviene pagar primero ${primera}`, parrafos: [sigueIgual, gana], frase: `Te conviene pagar primero ${primera}: ${ganaCorto()}.` };
  }
  return {
    ...base, clave: 'deudas', titulo: `Te conviene ${laForma}`, parrafos: [sigueIgual, `Es ${queEs}: ${primera}. ${gana}`],
    frase: `Te conviene ${laForma}: ${ganaCorto(` ${_a(primera)}`)}.`,
  };
}
const _a = frase => (frase.startsWith('el ') ? `al ${frase.slice(3)}` : `a ${frase}`);

function _porqueDeudas({ plan, deudas, extra }, { dinero, conCuentas }) {
  const vivas = deudas.map(d => d.c);
  const forma = NOMBRE_FORMA[plan.elegida];
  const filas = plan.con.orden.map(id => deudas.find(d => d.id === id)).sort((a, b) => plan.vencidas.includes(b.id) - plan.vencidas.includes(a.id)).map((d) => {
    const interes = d.tasaEA === null ? 'No sabemos su interés.' : d.tasaEA > 0 ? `${porciento(tasaDelMes(d.tasaEA))} de interés al mes` : 'No cobra interés';
    return { nombre: nombreDeuda(d.c), dato: [plan.vencidas.includes(d.id) ? 'Ya venció.' : '', interes].filter(Boolean).join(' '), monto: d.saldo };
  });
  const [vencida] = plan.vencidas;
  const sigue = plan.sigue ? enFrase(deudas.find(d => d.id === plan.sigue).c, vivas) : '';
  const razon = plan.elegida === 'bolaNieve' ? 'que es la más pequeña' : deudas.find(d => d.id === plan.sigue)?.tasaEA > 0 ? 'que es la que más interés cobra' : '';
  const orden = !vencida ? (sigue ? `Primero va ${sigue}${razon ? `, ${razon}` : ''}.` : '')
    : `${plan.vencidas.length > 1 ? 'Las vencidas van primero.' : `${mayuscula(enFrase(deudas.find(d => d.id === vencida).c, vivas))} va primero porque ya venció.`}${sigue ? ` Después sigue ${sigue}${razon ? `, ${razon}` : ''}.` : ''}`;
  return {
    filas,
    compara: conCuentas && plan.con.completo ? {
      titulo: 'Lo que pagarías en intereses',
      barras: [
        { texto: 'Si sigues igual', monto: miles(plan.solo.intereses), nota: `Terminas en ${mesYAnio(plan.solo.termina)}` },
        { texto: `Con la ${forma.toLowerCase()} y ${f(extra)} más al mes`, monto: miles(plan.con.intereses), nota: `Terminas en ${mesYAnio(plan.con.termina)}`, buena: true },
      ],
    } : null,
    textos: orden ? [orden] : [],
    aviso: dinero?.minimo < 0 ? `Este mes te faltan ${f(-dinero.minimo)} para tus pagos. No abones de más todavía.` : '',
    palabra: plan.elegida === 'bolaNieve'
      ? ['Bola de nieve', 'pagas todas tus cuotas y el dinero de más va a la deuda más pequeña.']
      : ['Avalancha', 'pagas todas tus cuotas y el dinero de más va a la deuda que más interés cobra.'],
  };
}

/** El mes que sigue, por su nombre: "puede esperar a enero". */
const _mesQueViene = iso => mesDe(`2000-${String((Number(iso.slice(5, 7)) % 12) + 1).padStart(2, '0')}-01`);

/** Avances seguidos con la tarjeta: antes del siguiente, qué puede esperar. */
function _deAvances({ hoyISO, avisos }) {
  const a = avisos.find(x => x.tipo === 'avances-seguidos');
  if (!a) return null;
  const titulo = `Antes de pedir otro avance, mira qué gasto puede esperar a ${_mesQueViene(hoyISO)}`;
  const cobra = 'El avance cobra interés desde el primer día.';
  return {
    clave: 'avances', titulo, parrafos: [cobra], frase: `${titulo}. ${cobra}`,
    boton: { texto: 'Ver gastos', href: '#gast' },
    porque: {
      filas: [{ nombre: `${_n(a.extra?.cuantos)} avances con tarjeta`, dato: 'En los últimos tres meses', monto: _n(a.monto) }],
      textos: ['Cuando se repiten, suele ser porque el dinero del mes no alcanza.'],
      palabra: ['Avance', 'sacar efectivo con la tarjeta de crédito. Es un préstamo.'],
    },
  };
}

/** Un límite que se acerca: cuánto le queda y qué puede esperar. */
function _deLimite({ oculto, hoyISO, va, avisos }) {
  const a = avisos.find(x => x.tipo === 'limite-alerta');
  const tope = _n(a?.extra?.asignado);
  const queda = tope - _n(a?.monto);
  if (!(queda > 0) || va.dia === va.diasMes) return null;
  const titulo = oculto ? `${a.nombre} está cerca de su límite` : `En ${a.nombre} te quedan ${f(queda)} hasta el ${va.diasMes}`;
  const espera = `Si no es urgente, deja la próxima compra para ${_mesQueViene(hoyISO)}.`;
  return {
    clave: `limite:${a.nombre}`, titulo, parrafos: [espera], frase: `${titulo}. ${espera}`,
    boton: { texto: 'Ver gastos', href: '#gast' },
    porque: {
      filas: [
        { nombre: 'Tu límite', dato: `Para todo ${va.mes}`, monto: tope },
        { nombre: 'Llevas', dato: `Del 1 al ${va.dia}`, monto: _n(a.monto) },
      ],
      textos: ['El límite lo pusiste tú y lo puedes cambiar en Límites.'],
    },
  };
}

/** Lo pequeño que se repite, por categoría: es como se pone un límite. */
function _dePequenos({ state, oculto, hoyISO, va }) {
  const conLimite = new Set(presupuestosActivos(state.presupuestos).map(p => p.categoria));
  const aprendidos = aprendidosDe(state.config);
  const cuales = gastosHormiga(va.mios.filter(g => diasEntre(g.fecha.slice(0, 10), hoyISO) < 62), { tope: topeHormiga(state.config) });
  const grupos = new Map();
  for (const g of va.delMes) {
    const categoria = g.categoria || 'Otros';
    // Lo que ya dijo que es una necesidad no se le discute.
    if (!cuales.has(g) || conLimite.has(categoria) || caracterDeGasto(g, state.categoriasPersonalizadas ?? [], aprendidos) === 'necesidad') continue;
    grupos.set(categoria, [...(grupos.get(categoria) ?? []), g]);
  }
  const veces = va.dia < DIA_DEL_RITMO ? 2 : 3;
  const [mayor] = [...grupos].map(([categoria, lista]) => ({ categoria, lista, total: totalGastos(lista) }))
    .filter(x => x.lista.length >= veces && x.total >= PEQUENO_MINIMO).sort((a, b) => b.total - a.total);
  if (!mayor) return null;

  const { categoria, lista, total } = mayor;
  const quienes = categoria === 'Café' ? `${lista.length} cafés` : `${lista.length} compras pequeñas en ${_minuscula(categoria)}`;
  const llegaria = va.conRitmo ? _aFinDeMes(total, va) : 0;
  const empieza = va.dia < DIA_DEL_RITMO;
  const recientes = [...lista].sort((a, b) => b.fecha.localeCompare(a.fecha));
  return {
    clave: `hormiga:${categoria}`, categoria, conceptos: [...new Set(lista.map(conceptoDeGasto))],
    titulo: `Llevas ${quienes} este mes${oculto ? '' : `: ${f(total)}`}`,
    parrafos: [
      oculto ? '' : llegaria ? `A este ritmo serían cerca de ${f(llegaria)} en ${va.mes}.` : empieza ? `${mayuscula(va.mes)} apenas empieza. Desde el día ${DIA_DEL_RITMO} te decimos a cuánto llegarías.` : '',
      'Son gastos hormiga: pequeños, pero suman.',
    ].filter(Boolean),
    frase: oculto ? `Llevas ${quienes} este mes. Son pequeños, pero suman.`
      : llegaria ? `Llevas ${quienes}, ${f(total)}, y a este ritmo serían cerca de ${f(llegaria)} en ${va.mes}.`
        : `Llevas ${quienes}, ${f(total)}. ${empieza ? `Desde el día ${DIA_DEL_RITMO} te decimos a cuánto llegarías en ${va.mes}.` : 'Son pequeños, pero suman.'}`,
    boton: { texto: 'Ponerle un límite', accion: 'consejo-limite', ventana: true },
    porque: {
      filas: recientes.slice(0, 6).map(g => ({ nombre: g.descripcion?.trim() || g.nota?.trim() || g.compra?.negocio || categoria, dato: mayuscula(`${diaSemana(g.fecha)} ${diaDelMes(g.fecha)}`), monto: _n(g.monto) })),
      mas: recientes.length - 6,
      compara: {
        titulo: `Lo que suman en ${va.mes}`,
        barras: [{ texto: `Del 1 al ${va.dia}`, monto: total }, ...(llegaria > total ? [{ texto: `A este ritmo, al ${va.diasMes}, cerca de`, monto: llegaria, buena: true }] : [])],
      },
      textos: ['No tienes que dejarlos. Con un límite, en Inicio ves cuando te acercas a lo que querías gastar.'],
      palabra: ['Gasto hormiga', 'uno pequeño que se repite. Solo no se nota, pero todos juntos sí.'],
    },
  };
}

/** Los fijos activos que son un servicio de video. */
export function serviciosDeVideo(compromisos) {
  return compromisosActivos(compromisos ?? []).filter(c => c.tipo === 'fijo' && marcaDePago(c, c.descripcion)?.categorias?.includes('streaming'))
    .map(c => ({ c, id: c.id, nombre: nombreDelFijo(c), cuando: cuandoSePaga(c), monto: _n(c.monto), alMes: Math.round(calcularCompromisoMensual(c)) }))
    .sort((a, b) => b.alMes - a.alMes);
}

function _deVideo({ state, oculto }) {
  const suyos = serviciosDeVideo(state.compromisos);
  if (new Set(suyos.map(x => marcaDePago(x.c, x.c.descripcion).id)).size < SERVICIOS_MINIMO) return null;
  const cuantos = _enPalabras(suyos.length);
  const alMes = suyos.reduce((s, x) => s + x.alMes, 0);
  const siHay = 'Si hay uno que ya no ves, puedes dejar de pagarlo.';
  return {
    clave: 'video', boton: { texto: 'Verlos', accion: 'consejo-video', ventana: true },
    titulo: `Pagas ${cuantos} servicios de video${oculto ? '' : `: ${f(alMes)} al mes`}`,
    parrafos: [oculto ? '' : `En un año son ${f(alMes * 12)}.`, siHay].filter(Boolean),
    frase: oculto ? `Pagas ${cuantos} servicios de video. ${siHay}` : `Pagas ${cuantos} servicios de video: ${f(alMes)} al mes, ${f(alMes * 12)} al año.`,
    porque: {
      filas: suyos.map(x => ({ nombre: x.nombre, dato: x.cuando, monto: x.monto })),
      compara: { titulo: 'Lo que suman', barras: [{ texto: 'Al mes', monto: alMes }, { texto: 'En un año', monto: alMes * 12, buena: true }] },
      textos: ['Finko no sabe cuáles usas. Si los ves todos, déjalos como están.'],
    },
  };
}

/** Cuánto conviene guardar de lo que sobraría: una parte chica, en decenas de mil. */
export const cuantoGuardar = sobra => Math.min(500_000, Math.floor((sobra * 0.15) / 10_000) * 10_000);

/** Guardar un poco para una emergencia, si de verdad le sobraría. */
function _deEmergencia({ state, oculto, hoyISO, va, dinero, hayVencidos }) {
  if (!va.conRitmo || !dinero?.conPagos || !dinero.aLaMano || !(dinero.queda > 0) || hayVencidos) return null;
  const { fondoEmergencia: fondo, aportes = [] } = state.ahorro ?? {};
  if (aportes.some(a => a.fecha?.startsWith(hoyISO.slice(0, 7)))) return null;
  const meta = fondo?.activo ? calcularObjetivoFondo(gastosFijosMensuales(state.compromisos), fondo.metaMeses) : 0;
  if (meta > 0 && calcularMontoTotalFondo(fondo.montoActual, aportes) >= meta) return null;
  const gastaria = miles((va.total / va.dia) * dinero.dias);
  const sobra = miles(dinero.queda) - gastaria;
  const guarda = cuantoGuardar(sobra);
  if (guarda < 10_000) return null;
  const queda = dinero.queda - guarda;
  const porDia = Math.floor(queda / dinero.dias);
  return {
    clave: 'emergencia', guarda, boton: { texto: 'Guardarlos', accion: 'consejo-guardar', ventana: true },
    titulo: oculto ? 'Guarda algo para una emergencia' : `Guarda ${f(guarda)} para una emergencia`,
    parrafos: oculto ? ['Si sigues igual, te sobraría dinero este mes.'] : [
      `Has gastado ${f(va.total)} en ${va.dia} días. Si sigues igual, te sobrarían cerca de ${f(sobra)} este mes.`,
      `Con ${f(guarda)} guardados te quedan ${f(porDia)} para cada día.`,
    ],
    frase: oculto ? 'Si sigues igual, te sobraría dinero este mes: guarda algo para una emergencia.' : `Si sigues igual, te sobrarían cerca de ${f(sobra)} este mes: guarda ${f(guarda)} para una emergencia.`,
    porque: {
      filas: [
        { nombre: 'Puedes gastar', dato: 'Ya sin lo que falta pagar', monto: dinero.queda },
        { nombre: `Gastaste del 1 al ${va.dia}`, dato: `Cerca de ${f(Math.round(va.total / va.dia / 100) * 100)} por día`, monto: va.total },
      ],
      compara: {
        titulo: `Lo que tienes de aquí al ${dinero.ultimoDia}`,
        barras: [{ texto: 'Si sigues igual, gastarías cerca de', monto: gastaria, de: dinero.queda }, { texto: 'Te sobrarían cerca de', monto: sobra, de: dinero.queda, buena: true }],
      },
      textos: [`Con ${f(guarda)} guardados te quedan ${f(queda)}: ${f(porDia)} para cada día, hasta el ${dinero.ultimoDia}.`, 'El dinero sigue en tu cuenta y lo usas cuando lo necesites.'],
      palabra: ['Emergencia', 'algo que no esperas, como una cita médica o un arreglo en la casa.'],
    },
  };
}

/** La categoría en la que más bajó frente al mes pasado, a esta misma fecha. */
function _deMenos({ oculto, hoyISO, va }) {
  if (!va.conRitmo) return null;
  const antes = _mesAntes(hoyISO);
  const sumas = new Map();
  for (const g of va.mios) {
    const mes = g.fecha.slice(0, 7);
    if ((mes !== antes && mes !== hoyISO.slice(0, 7)) || diaDelMes(g.fecha) > va.dia) continue;
    const s = sumas.get(g.categoria || 'Otros') ?? { antes: 0, ahora: 0 };
    s[mes === antes ? 'antes' : 'ahora'] += _n(g.monto);
    sumas.set(g.categoria || 'Otros', s);
  }
  // Si en todo el mes gastó más, celebrar una parte sería contar la mitad.
  let todo = 0;
  for (const s of sumas.values()) todo += s.ahora - s.antes;
  const [mejor] = [...sumas].map(([categoria, s]) => ({ categoria, ...s, menos: s.antes - s.ahora }))
    .filter(x => x.ahora > 0 && x.menos >= MENOS_MINIMO && x.menos >= x.antes * 0.15).sort((a, b) => b.menos - a.menos);
  if (!mejor || todo > 0) return null;
  const en = _minuscula(mejor.categoria);
  const elOtro = mayuscula(mesDe(`${antes}-01`));
  return {
    clave: `menos:${mejor.categoria}`, buena: true, cerrar: 'Cerrar',
    titulo: `Gastaste ${oculto ? '' : `${f(mejor.menos)} `}menos en ${en} que el mes pasado`,
    parrafos: oculto ? ['A esta misma fecha.'] : [`Vas en ${f(mejor.ahora)}. En ${_minuscula(elOtro)}, a esta fecha, ibas en ${f(mejor.antes)}.`],
    frase: `Gastaste ${oculto ? '' : `${f(mejor.menos)} `}menos en ${en} que el mes pasado, a esta misma fecha.`,
    porque: {
      filas: [],
      compara: { titulo: `Lo que gastaste en ${en}`, barras: [{ texto: `${elOtro}, del 1 al ${va.dia}`, monto: mejor.antes }, { texto: `${mayuscula(va.mes)}, del 1 al ${va.dia}`, monto: mejor.ahora, buena: true }] },
      textos: ['Comparamos los mismos días de los dos meses.'],
    },
  };
}

/** Intermedio: a cuánto llegaría el mes, si va por encima del pasado. */
function _deRitmo({ nivel, oculto, hoyISO, va }) {
  if (nivel !== 'intermedio' || oculto || !va.conRitmo) return null;
  const antes = _mesAntes(hoyISO);
  const pasado = totalGastos(gastosMes(va.mios, Number(antes.slice(0, 4)), Number(antes.slice(5))));
  const llegaria = _aFinDeMes(va.total, va);
  if (!(pasado > 0) || llegaria <= pasado * 1.1) return null;
  return {
    clave: 'ritmo', boton: { texto: 'Ver gastos', href: '#gast' },
    titulo: '', parrafos: [], frase: `Llevas ${f(va.total)} en el día a día. A este ritmo serían cerca de ${f(llegaria)} en ${va.mes}.`,
    porque: {
      filas: [{ nombre: `Gastaste del 1 al ${va.dia}`, dato: `Cerca de ${f(miles(va.total / va.dia))} por día`, monto: va.total }],
      compara: { titulo: 'El día a día de cada mes', barras: [{ texto: `Todo ${mesDe(`${antes}-01`)}`, monto: pasado }, { texto: `${mayuscula(va.mes)}, a este ritmo, cerca de`, monto: llegaria, buena: true }] },
      textos: ['No cuenta tus pagos fijos ni tus deudas.'],
    },
  };
}

/** Intermedio: lo que le queda, repartido en los días que faltan. Principiante ya lo lee arriba. */
function _dePorDia({ nivel, oculto, dinero }) {
  if (nivel !== 'intermedio' || oculto || !dinero?.conPagos || !(dinero.queda > 0) || dinero.dias < 2) return null;
  return {
    clave: 'por-dia', titulo: '', parrafos: [], frase: `Te quedan ${f(dinero.queda)} para ${dinero.dias} días: cerca de ${f(dinero.porDia)} por día.`,
    porque: {
      filas: [
        { nombre: dinero.guardado > 0 ? 'Tu dinero libre' : 'Tu dinero disponible', dato: dinero.guardado > 0 ? 'Sin contar tu fondo' : '', monto: dinero.libre },
        { nombre: 'Lo que falta pagar', dato: `Hasta el ${dinero.ultimoDia}`, monto: dinero.pagos },
      ],
      textos: [`Quedan ${f(dinero.queda)}. Repartidos en ${dinero.dias} días son cerca de ${f(dinero.porDia)} por día.`],
    },
  };
}

function _dePocosDatos({ va, hayDonde }) {
  if (va.anota || !hayDonde) return null;
  return {
    clave: 'pocos', titulo: 'Todavía no podemos aconsejarte',
    parrafos: ['Falta anotar en qué gastas. Con una semana de gastos te decimos qué te conviene.'],
    frase: 'Falta anotar en qué gastas. Con una semana de gastos te decimos qué te conviene.',
    boton: { texto: 'Anotar un gasto', accion: 'nuevo-gasto', ventana: true },
  };
}

const _EN_ORDEN = [_deDeudas, _deAvances, _dePequenos, _deVideo, _deLimite, _deEmergencia, _deMenos, _deRitmo, _dePorDia, _dePocosDatos];

/**
 * El consejo de hoy, o null. Avanzado solo se entera de lo que cambió en su plan.
 *
 * @param {object} state
 * @param {{ hoyISO: string, nivel?: string, oculto?: boolean, dinero: object|null, hayVencidos?: boolean, avisos?: import('../infra/avisos.js').Aviso[], deudas: () => object }} datos
 *   `deudas`: lo que muestra Deudas hoy (`deudasDeHoy`); se pide solo si hace falta.
 */
export function consejoDeHoy(state, { hoyISO, nivel = nivelActual(state.config), oculto = false, dinero, hayVencidos = false, avisos = [], deudas }) {
  const dejados = dejadosVigentes(state.config?.consejosDejados, hoyISO);
  // Uno a la vez: si hoy ya respondió a uno, el siguiente es otro día.
  if (Object.values(dejados).includes(hoyISO)) return null;
  const va = comoVaElMes(state.gastos, hoyISO);
  const hayDonde = (state.cuentas ?? []).some(c => c.activa !== false);
  const con = { state, hoyISO, nivel, oculto, dinero, hayVencidos, avisos, deudas, va, hayDonde };
  for (const cual of nivel === 'avanzado' ? [_deDeudas] : _EN_ORDEN) {
    const consejo = cual(con);
    if (consejo && !dejados[consejo.clave]) return consejo;
  }
  return null;
}

/** Lo que lleva una categoría en el mes y el límite que se le propone: entre lo que lleva y lo que llegaría a ser. */
export function limiteParaEmpezar(gastos, categoria, hoyISO) {
  const [a, m] = hoyISO.split('-').map(Number);
  const gastado = calcularGastadoCategoria(gastos ?? [], categoria, a, m);
  const va = comoVaElMes(gastos, hoyISO);
  const llegaria = va.conRitmo ? _aFinDeMes(gastado, va) : gastado * 1.5;
  const medio = Math.round((gastado + llegaria) / 2 / 5000) * 5000;
  return { gastado, propuesto: medio > gastado ? medio : (Math.floor(gastado / 5000) + 1) * 5000 };
}
