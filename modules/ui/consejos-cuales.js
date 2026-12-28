/**
 * consejos-cuales.js - qué consejo le sirve más a la persona hoy ([ADR 286](../../docs/DECISIONS/286-finko-te-aconseja-en-inicio.md)).
 *
 * `consejoDeHoy()` prueba los consejos en orden y devuelve el primero que
 * aplica: las deudas, los avances con tarjeta, lo pequeño que se repite, los servicios de video,
 * un límite que se acerca, guardar para una emergencia, lo que gastó de menos, el ritmo y cuánto queda
 * por día. Puro: no lee S ni toca el DOM. Las cifras salen de donde las saca
 * cada sección, para que nunca digan algo distinto.
 *
 * Cada uno trae un `titulo` corto y sus `lineas`, iguales en los tres niveles
 * ([ADR 301](../../docs/DECISIONS/301-el-estilo-nuevo.md) D6): un dato por línea; el detalle va en `porque`
 * ([ADR 362](../../docs/DECISIONS/362-por-que-te-lo-decimos-con-su-linea.md)): `cifra`, `renglones`, `cierre`, `pie` y `boton`.
 * En la `linea` de un renglón, cada pedazo es `[parte, monto]`: `queda`, `gasta` (lo que se iría), `guarda` o `ya` (lo gastado).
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

/** Llega a Día a día con "En qué se va" abierto (ADR 317 D3). */
export const VER_GASTOS = { texto: 'Ver gastos', href: '#gast', accion: 'gastos-ver-en-que' };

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

/** Tres renglones como mucho: lo que no cabe va sumado en uno, para que la cuenta cuadre. */
const _hastaTres = (filas, otras) => (filas.length <= 3 ? filas : [...filas.slice(0, 2), { nombre: `${otras} ${filas.length - 2}`, monto: filas.slice(2).reduce((s, x) => s + x.monto, 0) }]);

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
      titulo: `${una ? `${mayuscula(enFrase(suya(vencida).c, vivas))} venció y ahora va primero` : 'Las deudas vencidas van primero'} en tu plan`,
      lineas: [`Cuando te pongas al día, sigue ${enFrase(suya(plan.sigue).c, vivas)}.`],
      porque: _porqueDeudas(m, { dinero, conCuentas: plan.solo && !m.faltaInteres.length }),
    };
  }

  const ahorra = miles(plan.ahorra);
  if (state.config?.planDeudas?.forma || !plan.recomendada || !plan.solo || m.faltaInteres.length || ahorra < 1000) return null;
  const forma = plan.recomendada;
  const primera = enFrase(suya(plan.con.orden.find(id => !plan.vencidas.includes(id)) ?? plan.con.orden[0]).c, vivas);
  const abona = `bona ${f(m.extra)} más al mes`;
  const base = {
    boton: { texto: 'Ver mi plan', accion: 'consejo-plan' }, porque: _porqueDeudas(m, { dinero, conCuentas: true }),
    titulo: oculto ? 'Pagarías menos intereses' : `Podrías ahorrar cerca de ${f(ahorra)} en intereses`,
  };

  if (vencida) {
    const quien = plan.vencidas.length > 1 ? 'las cuotas vencidas' : enFrase(suya(vencida).c, vivas);
    const sigue = plan.sigue ? ` ${_a(primera)}` : '';
    const despues = oculto ? (plan.sigue ? ` y sigue con ${primera}.` : '.') : `. Después, a${abona}${sigue}.`;
    return { ...base, clave: 'deudas-vencida', lineas: [`Ponte al día con ${quien}${despues}`] };
  }
  return { ...base, clave: 'deudas', lineas: [oculto ? `Paga primero ${primera}${forma === 'igual' ? '' : ` y sigue con la ${NOMBRE_FORMA[forma].toLowerCase()}`}.` : `A${abona} ${_a(primera)}.`] };
}
const _a = frase => (frase.startsWith('el ') ? `al ${frase.slice(3)}` : `a ${frase}`);

function _porqueDeudas({ plan, deudas, extra }, { dinero, conCuentas }) {
  const vivas = deudas.map(d => d.c);
  const suya = id => deudas.find(d => d.id === id);
  const interes = d => (d.tasaEA === null ? 'No sabemos su interés' : d.tasaEA > 0 ? `${porciento(tasaDelMes(d.tasaEA))} de interés al mes` : 'No cobra interés');
  const sigue = plan.sigue ? enFrase(suya(plan.sigue).c, vivas) : '';
  const tasa = suya(plan.sigue)?.tasaEA;
  let cierre = null;
  if (dinero?.minimo < 0) cierre = { titulo: 'Todavía no abones de más', texto: `Este mes te faltan ${f(-dinero.minimo)} para tus pagos` };
  else if (plan.vencidas.length) {
    cierre = {
      titulo: plan.vencidas.length > 1 ? 'Las vencidas van primero' : `${mayuscula(enFrase(suya(plan.vencidas[0]).c, vivas))} va primero`,
      texto: `Ya ${plan.vencidas.length > 1 ? 'vencieron' : 'venció'}${sigue ? `. Después sigue ${sigue}` : ''}`,
    };
  } else if (sigue) cierre = { titulo: `Empieza por ${sigue}`, texto: plan.elegida === 'bolaNieve' ? 'Es la más pequeña' : tasa > 0 ? `Es la que más interés cobra: ${porciento(tasaDelMes(tasa))} al mes` : '' };

  if (!conCuentas || !plan.con.completo) {
    const orden = plan.con.orden.map(suya).sort((a, b) => plan.vencidas.includes(b.id) - plan.vencidas.includes(a.id));
    return { renglones: _hastaTres(orden.map(d => ({ nombre: nombreDeuda(d.c), nota: `${plan.vencidas.includes(d.id) ? 'Ya venció. ' : ''}${interes(d)}`, monto: d.saldo })), 'Otras'), cierre };
  }
  const igual = miles(plan.solo.intereses);
  const ahorra = miles(plan.ahorra);
  const con = Math.max(0, igual - ahorra);
  return {
    cifra: { monto: ahorra, texto: 'Cerca de lo que ahorrarías en intereses', parte: 'queda' },
    renglones: [
      { parte: 'gasta', nombre: 'Si sigues igual', nota: `Hasta ${mesYAnio(plan.solo.termina)}`, monto: igual, linea: [['gasta', igual]] },
      { parte: 'gasta', nombre: `Con ${f(extra)} más`, nota: `Hasta ${mesYAnio(plan.con.termina)}`, monto: con, linea: [['gasta', con], ['queda', ahorra]] },
    ],
    cierre,
  };
}

/** El mes que sigue, por su nombre: "puede esperar a enero". */
const _mesQueViene = iso => mesDe(`2000-${String((Number(iso.slice(5, 7)) % 12) + 1).padStart(2, '0')}-01`);

/** Avances seguidos con la tarjeta: antes del siguiente, qué puede esperar. */
function _deAvances({ hoyISO, avisos }) {
  const a = avisos.find(x => x.tipo === 'avances-seguidos');
  if (!a) return null;
  return {
    clave: 'avances', titulo: 'Antes de pedir otro avance, mira qué puede esperar',
    lineas: [`El avance cobra interés desde el primer día. Hay gastos que pueden quedar para ${_mesQueViene(hoyISO)}.`],
    boton: VER_GASTOS,
    porque: {
      cifra: { monto: _n(a.monto), texto: `Sacaste con ${_n(a.extra?.cuantos)} avances en los últimos tres meses` },
      renglones: [{ nombre: 'Un avance es un préstamo', nota: 'Cobra interés desde el primer día' }],
      cierre: { titulo: 'Mira qué puede esperar', texto: 'Cuando se repiten, suele ser porque el dinero del mes no alcanza' },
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
  return {
    clave: `limite:${a.nombre}`, titulo, lineas: [`Si no es urgente, deja la próxima compra para ${_mesQueViene(hoyISO)}.`],
    boton: VER_GASTOS,
    porque: {
      cifra: { monto: queda, texto: `Te quedan en ${a.nombre} hasta el ${va.diasMes}`, parte: 'queda' },
      renglones: [
        { parte: 'queda', nombre: 'Tu límite', nota: `Para todo ${va.mes}`, monto: tope, linea: [['queda', tope]] },
        { parte: 'ya', nombre: 'Llevas', nota: `Del 1 al ${va.dia} de ${va.mes}`, monto: _n(a.monto), signo: '−', linea: [['queda', queda], ['ya', _n(a.monto)]] },
      ],
      cierre: { titulo: 'El límite lo pusiste tú', texto: 'Lo puedes cambiar en Límites' },
    },
  };
}

/** Lo pequeño que se repite, por categoría: es como se pone un límite. */
function _dePequenos({ state, oculto, hoyISO, va }) {
  const conLimite = new Set(presupuestosActivos(state.presupuestos).flatMap(p => [p.categoria, ...(p.tambien ?? [])]));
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
    lineas: [oculto ? 'Son pequeños, pero suman.'
      : llegaria ? `A este ritmo serían cerca de ${f(llegaria)} en ${va.mes}.`
        : empieza ? `Desde el día ${DIA_DEL_RITMO} te decimos a cuánto llegarías en ${va.mes}.` : 'Son pequeños, pero suman.'],
    boton: { texto: 'Ponerle un límite', accion: 'consejo-limite', ventana: true, hace: 'agrega' },
    porque: {
      cifra: { monto: llegaria || total, texto: `${llegaria ? 'Cerca de lo que gastarías' : 'Llevas'} en ${_minuscula(categoria)} este mes` },
      renglones: llegaria > total ? [
        { parte: 'ya', nombre: `Llevas ${lista.length} ${categoria === 'Café' ? 'cafés' : 'compras'}`, nota: `Del 1 al ${va.dia} de ${va.mes}`, monto: total, linea: [['ya', total]] },
        { parte: 'gasta', nombre: `Gastarías hasta el ${va.diasMes}`, nota: 'Si sigues a este ritmo', monto: llegaria - total, signo: '+', linea: [['ya', total], ['gasta', llegaria - total]] },
      ] : _hastaTres(recientes.map(g => ({ nombre: g.descripcion?.trim() || g.nota?.trim() || g.compra?.negocio || categoria, nota: mayuscula(`${diaSemana(g.fecha)} ${diaDelMes(g.fecha)}`), monto: _n(g.monto) })), 'Otras'),
      cierre: { titulo: 'No tienes que dejarlos', texto: 'Con un límite, ves en Inicio cuando te acercas' },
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
  return {
    clave: 'video', boton: { texto: 'Verlos', accion: 'consejo-video', ventana: true },
    titulo: `Pagas ${cuantos} servicios de video${oculto ? '' : `: ${f(alMes)} al mes`}`,
    lineas: [`${oculto ? '' : `En un año son ${f(alMes * 12)}. `}Si hay uno que ya no ves, puedes dejar de pagarlo.`],
    porque: {
      cifra: { monto: alMes, texto: 'Pagas cada mes en servicios de video' },
      renglones: _hastaTres(suyos.map(x => ({ nombre: x.nombre, nota: `En un año, ${f(x.alMes * 12)}`, monto: x.alMes })), 'Otros'),
      cierre: { titulo: '¿Hay uno que ya no ves?', texto: 'Finko no sabe cuáles usas. Tú decides' },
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
  // Lo que gastaría absorbe el redondeo, para que la resta cuadre.
  const gasta = dinero.queda - sobra;
  const queda = sobra - guarda;
  return {
    clave: 'emergencia', guarda, monto: guarda, porcion: { parte: guarda, de: sobra },
    boton: { texto: 'Guardarlos', accion: 'consejo-guardar', ventana: true, hace: 'listo', ...(oculto ? {} : { largo: `Guardarlos. Guarda ${f(guarda)} para una emergencia` }) },
    titulo: 'Guarda para una emergencia',
    lineas: [oculto ? 'Si sigues igual, te sobraría dinero este mes.' : `Te quedarían cerca de ${f(queda)} este mes.`],
    porque: {
      cifra: { monto: queda, texto: `Cerca de lo que te sobraría el ${dinero.ultimoDia}`, parte: 'queda' },
      renglones: [
        { parte: 'queda', nombre: 'Puedes gastar', nota: 'Ya sin tus pagos', monto: dinero.queda, linea: [['queda', dinero.queda]] },
        { parte: 'gasta', nombre: `Gastarías hasta el ${dinero.ultimoDia}`, nota: `Unos ${f(Math.round(va.total / va.dia / 100) * 100)} por día`, monto: gasta, signo: '−', linea: [['queda', sobra], ['gasta', gasta]] },
        { parte: 'guarda', nombre: 'Guardas', nota: 'Por si pasa algo', monto: guarda, signo: '−', linea: [['queda', queda], ['guarda', guarda]] },
      ],
      pie: 'Sigue en tu cuenta y lo usas cuando quieras.',
      boton: `Guardar ${f(guarda)}`,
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
    lineas: oculto ? ['A esta misma fecha.'] : [`Vas en ${f(mejor.ahora)}`, `En ${_minuscula(elOtro)}, a esta fecha, ibas en ${f(mejor.antes)}`],
    porque: {
      cifra: { monto: mejor.menos, texto: `Gastaste menos en ${en}`, parte: 'queda' },
      renglones: [
        { parte: 'ya', nombre: elOtro, nota: `Del 1 al ${va.dia}`, monto: mejor.antes, linea: [['ya', mejor.antes]] },
        { parte: 'ya', nombre: mayuscula(va.mes), nota: `Del 1 al ${va.dia}`, monto: mejor.ahora, linea: [['ya', mejor.ahora], ['queda', mejor.menos]] },
      ],
      pie: 'Comparamos los mismos días de los dos meses.',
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
    clave: 'ritmo', boton: VER_GASTOS,
    titulo: `Llevas ${f(va.total)} en el día a día`, lineas: [`A este ritmo serían cerca de ${f(llegaria)} en ${va.mes}.`],
    porque: {
      cifra: { monto: llegaria, texto: `Cerca de lo que gastarías en ${va.mes}` },
      renglones: [
        { parte: 'ya', nombre: `Todo ${mesDe(`${antes}-01`)}`, nota: 'Lo que gastaste', monto: pasado, linea: [['ya', pasado]] },
        { parte: 'ya', nombre: `Llevas en ${va.mes}`, nota: `Del 1 al ${va.dia}`, monto: va.total, linea: [['ya', va.total]] },
        { parte: 'gasta', nombre: `Gastarías hasta el ${va.diasMes}`, nota: `Unos ${f(miles(va.total / va.dia))} por día`, monto: llegaria - va.total, signo: '+', linea: [['ya', va.total], ['gasta', llegaria - va.total]] },
      ],
      pie: 'No cuenta tus pagos fijos ni tus deudas.',
    },
  };
}

/** Intermedio: lo que le queda, repartido en los días que faltan. Principiante ya lo lee arriba. */
function _dePorDia({ nivel, oculto, dinero }) {
  if (nivel !== 'intermedio' || oculto || !dinero?.conPagos || !(dinero.queda > 0) || dinero.dias < 2) return null;
  return {
    clave: 'por-dia', titulo: 'Puedes gastar por día', monto: dinero.porDia, lineas: [`Te quedan ${f(dinero.queda)} para ${dinero.dias} días`],
    porque: {
      cifra: { monto: dinero.porDia, texto: 'Cerca de lo que puedes gastar por día' },
      renglones: [
        { parte: 'queda', nombre: dinero.guardado > 0 ? 'Tu dinero libre' : 'Tu dinero disponible', nota: dinero.guardado > 0 ? 'Sin contar tu fondo' : 'En todas tus cuentas', monto: dinero.libre, linea: [['queda', dinero.libre]] },
        ...(dinero.pagos > 0 ? [{ parte: 'gasta', nombre: 'Lo que falta pagar', nota: `Hasta el ${dinero.ultimoDia}`, monto: dinero.pagos, signo: '−', linea: [['queda', dinero.queda], ['gasta', dinero.pagos]] }] : []),
      ],
      cierre: { titulo: `Te quedan ${f(dinero.queda)}`, texto: `Repartidos en ${dinero.dias} días` },
    },
  };
}

const _EN_ORDEN = [_deDeudas, _deAvances, _dePequenos, _deVideo, _deLimite, _deEmergencia, _deMenos, _deRitmo, _dePorDia];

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
  const con = { state, hoyISO, nivel, oculto, dinero, hayVencidos, avisos, deudas, va };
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
