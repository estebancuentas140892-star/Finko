/**
 * consejos.test.js - "Finko te aconseja" de Inicio en el teléfono (ADR 286).
 *
 * Cubre:
 * - consejoDeHoy(): cuál sale, en qué orden y por nivel; los siete primeros
 *   días sin ritmo; quien no anota no recibe cuentas inventadas; las cifras
 *   de las deudas son las de Deudas.
 * - "Ahora no": una semana, y ese día no sale otro.
 * - El HTML: un título corto y una explicación corta, igual en los tres niveles
 *   (ADR 301 D6), y nada de dinero con el ojo puesto.
 * - Los botones: guardar en el fondo, poner un límite, y deshacer los dos.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { S } from '../../modules/core/state.js';
import { f } from '../../modules/infra/utils.js';
import { dineroDeInicio } from '../../modules/infra/inicio.js';
import { planDeDeudas } from '../../modules/dominio/compromisos/logic/deudas-plan.js';
import { miles } from '../../modules/dominio/compromisos/deudas-textos.js';
import { dispatch } from '../../modules/ui/actions.js';
import { comoVaElMes, consejoDeHoy, cuantoGuardar, dejadosVigentes, limiteParaEmpezar } from '../../modules/ui/consejos-cuales.js';
import { mostrarToast } from '../../modules/ui/toast.js';
import { htmlCosa } from '../../modules/ui/inicio-grupos.js';
import { cosaDelConsejo, dejarConsejo, htmlPorque, htmlVideo, initConsejos } from '../../modules/ui/consejos.js';

vi.mock('../../modules/ui/toast.js', () => ({ mostrarToast: vi.fn() }));

const HOY = '2026-12-22'; // martes
const dom = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };
const limpio = el => el.textContent.replace(/\s+/g, ' ').trim();

let n = 0;
const gasto = (categoria, monto, fecha, o = {}) => ({ id: `g${++n}`, categoria, monto, fecha, cuentaId: 'a', ...o });
const fijo = (id, diaPago, monto = 45_000, o = {}) => ({ id, descripcion: id, tipo: 'fijo', categoria: 'Celular', monto, frecuencia: 'Mensual', diaPago, activo: true, fechaCreacion: '2026-12-20', ...o });
const deuda = (id, saldo, cuota, tasa, diaPago, o = {}) => ({ id, descripcion: id, tipo: 'deuda-entidad', categoria: 'Libre inversión', saldoTotal: saldo, cuotaMensual: cuota, tasa, tasaUnidad: 'EA', diaPago, frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-12-20', ...o });
const cuenta = (id, nombre, saldo) => ({ id, nombre, banco: nombre, tipo: 'Ahorros', saldo, activa: true });
const dosDeudas = () => [deuda('Davivienda', 5_856_000, 410_000, 0.182, 28), deuda('Bancolombia', 710_000, 162_000, 0.253, 29, { categoria: 'Tarjeta de crédito' })];
const conMama = () => [...dosDeudas(), deuda('Mi mamá', 300_000, 0, 0, null, { tipo: 'deuda-personal' })];
const deTodo = () => [gasto('Mercado', 120_000, '2026-12-01'), gasto('Salud', 44_000, '2026-12-10'), gasto('Ropa', 50_000, '2026-12-21')];
const cafes = (dias = ['09', '14', '18', '22']) => dias.map(d => gasto('Café', 9_500, `2026-12-${d}`, { nota: 'Café con pan' }));

function estado(o = {}) {
  return { config: {}, cuentas: [cuenta('a', 'Nequi', 420_000), cuenta('b', 'Efectivo', 60_000)], compromisos: [fijo('Celular', 26)], gastos: deTodo(), presupuestos: [], ahorro: { fondoEmergencia: { activo: false, metaMeses: 3, montoActual: 0 }, aportes: [] }, ...o };
}
function consejo(st, { nivel = 'principiante', hoyISO = HOY, ...o } = {}) {
  const datos = { compromisos: st.compromisos, gastos: st.gastos, ingresos: st.ingresos, hoyISO };
  return consejoDeHoy(st, {
    hoyISO, nivel, dinero: dineroDeInicio({ disponible: st.cuentas.reduce((s, c) => s + c.saldo, 0), ahorro: st.ahorro, ...datos }), deudas: () => planDeDeudas(datos), ...o,
  });
}

describe('consejoDeHoy(): las deudas', () => {
  it('dice la forma que conviene con las cifras de Deudas', () => {
    const st = estado({ compromisos: conMama() });
    const { plan } = planDeDeudas({ ...st, hoyISO: HOY });
    const c = consejo(st);
    expect(c).toMatchObject({
      clave: 'deudas', titulo: `Podrías ahorrar cerca de ${f(miles(plan.ahorra))} en intereses`, lineas: [`Abona ${f(100_000)} más al mes a la tarjeta.`], boton: { texto: 'Ver mi plan' },
    });
    expect(c.porque.renglones[0].monto).toBe(miles(plan.solo.intereses));
    expect(c.porque.cifra.monto).toBe(miles(plan.ahorra));
  });

  it('si las dos formas dan el mismo orden, también dice a cuál abonar', () => {
    expect(consejo(estado({ compromisos: dosDeudas() })).lineas).toEqual([`Abona ${f(100_000)} más al mes a la tarjeta.`]);
    expect(consejo(estado({ compromisos: dosDeudas() }), { oculto: true })).toMatchObject({ titulo: 'Pagarías menos intereses', lineas: ['Paga primero la tarjeta.'] });
  });

  it('con una vencida, primero ponerse al día', () => {
    const compromisos = conMama();
    compromisos[0] = { ...compromisos[0], diaPago: 18, fechaCreacion: '2026-12-01' };
    const c = consejo(estado({ compromisos }));
    expect(c).toMatchObject({ clave: 'deudas-vencida', titulo: expect.stringMatching(/^Podrías ahorrar cerca de .* en intereses$/), lineas: [`Ponte al día con Davivienda. Después, abona ${f(100_000)} más al mes a la tarjeta.`] });
    // Este mes no le alcanza: eso va antes que el orden.
    expect(c.porque.cierre.titulo).toBe('Todavía no abones de más');
    expect(consejo(estado({ compromisos, cuentas: [cuenta('a', 'Nequi', 4_000_000)] })).porque.cierre).toEqual({ titulo: 'Davivienda va primero', texto: 'Ya venció. Después sigue la tarjeta' });
    expect(consejo(estado({ compromisos }), { nivel: 'avanzado' })).toMatchObject({ titulo: 'Davivienda venció y ahora va primero en tu plan', lineas: ['Cuando te pongas al día, sigue la tarjeta.'] });
  });

  it('si el dinero no alcanza, la hoja pide no abonar de más', () => {
    expect(consejo(estado({ compromisos: dosDeudas() })).porque.cierre).toEqual({ titulo: 'Todavía no abones de más', texto: expect.stringMatching(/^Este mes te faltan .* para tus pagos$/) });
    // Con el sueldo que llega antes de las cuotas, sí alcanza (ADR 302).
    expect(consejo(estado({ compromisos: dosDeudas(), ingresos: [{ id: 'i', descripcion: 'Sueldo', monto: 2_000_000, frecuencia: 'Mensual', diaPago: 25, activo: true }] })).porque.cierre).toEqual({ titulo: 'Empieza por la tarjeta', texto: expect.stringMatching(/^Es la que más interés cobra: [\d,]+\s% al mes$/) });
  });

  it('calla si ya eligió una forma, si falta un interés o si es Avanzado y nada cambió', () => {
    const compromisos = dosDeudas();
    expect(consejo(estado({ compromisos, config: { planDeudas: { forma: 'bolaNieve' } } }))?.clave).not.toBe('deudas');
    expect(consejo(estado({ compromisos: [compromisos[0], { ...compromisos[1], tasa: null }] }))?.clave).not.toBe('deudas');
    expect(consejo(estado({ compromisos }), { nivel: 'avanzado' })).toBeNull();
  });
});

describe('consejoDeHoy(): los gastos', () => {
  it('lo pequeño que se repite, con su ritmo desde el día 8', () => {
    const c = consejo(estado({ gastos: [...deTodo(), ...cafes()] }));
    expect(c).toMatchObject({ clave: 'hormiga:Café', titulo: `Llevas 4 cafés este mes: ${f(38_000)}` });
    expect(c.lineas).toEqual([`A este ritmo serían cerca de ${f(54_000)} en diciembre.`]);
    expect(c.porque.cifra).toEqual({ monto: 54_000, texto: 'Cerca de lo que gastarías en café este mes' });
    expect(c.porque.renglones.map(x => [x.nombre, x.signo, x.monto])).toEqual([['Llevas 4 cafés', undefined, 38_000], ['Gastarías hasta el 31', '+', 16_000]]);
  });

  it('del 1 al 7 no calcula a cuánto llegaría', () => {
    const gastos = [...['20', '27'].map(d => gasto('Café', 9_500, `2026-12-${d}`)), ...['02', '04'].map(d => gasto('Café', 9_500, `2027-01-${d}`))];
    const c = consejo(estado({ gastos }), { hoyISO: '2027-01-05' });
    expect(c.titulo).toBe(`Llevas 2 cafés este mes: ${f(19_000)}`);
    expect(c.lineas).toEqual(['Desde el día 8 te decimos a cuánto llegarías en enero.']);
    expect(c.porque.cifra.monto).toBe(19_000);
    expect(c.porque.renglones.map(x => x.linea)).toEqual([undefined, undefined]);
  });

  it('no insiste si ya tiene límite o si dijo que es una necesidad', () => {
    const gastos = [...deTodo(), ...cafes()];
    expect(consejo(estado({ gastos, presupuestos: [{ id: 'p', categoria: 'Café', montoMensual: 60_000 }] })).clave).not.toBe('hormiga:Café');
    expect(consejo(estado({ gastos: [...deTodo(), ...cafes().map(g => ({ ...g, caracter: 'necesidad' }))] })).clave).not.toBe('hormiga:Café');
  });

  it('tres servicios de video, por mes y por año', () => {
    const video = [['Netflix', 44_900], ['Disney+', 27_200], ['Prime Video', 22_900]].map(([d, m]) => fijo(d, 30, m, { categoria: 'Streaming' }));
    const c = consejo(estado({ compromisos: video }));
    expect(c).toMatchObject({ clave: 'video', titulo: `Pagas tres servicios de video: ${f(95_000)} al mes`, lineas: [`En un año son ${f(1_140_000)}. Si hay uno que ya no ves, puedes dejar de pagarlo.`] });
    expect(consejo(estado({ compromisos: video.slice(1) })).clave).not.toBe('video');
  });

  it('gastó menos que el mes pasado, a la misma fecha; y no lo celebra si en total gastó más', () => {
    const antes = [gasto('Restaurantes', 186_000, '2026-11-10'), gasto('Restaurantes', 90_000, '2026-11-28')];
    const ahora = [gasto('Restaurantes', 150_000, '2026-12-02'), gasto('Mercado', 5_000, '2026-12-21')];
    const cuentas = [cuenta('a', 'Nequi', 60_000)];
    const c = consejo(estado({ cuentas, gastos: [...antes, ...ahora] }));
    expect(c).toMatchObject({ buena: true, cerrar: 'Cerrar', titulo: `Gastaste ${f(36_000)} menos en restaurantes que el mes pasado` });
    expect(c.lineas).toEqual([`Vas en ${f(150_000)}`, `En noviembre, a esta fecha, ibas en ${f(186_000)}`]);
    expect(consejo(estado({ cuentas, gastos: [...antes, ...ahora, gasto('Ropa', 300_000, '2026-12-20')] }))?.buena).toBeUndefined();
  });
});

describe('consejoDeHoy(): lo que sobra', () => {
  it('guardar una parte chica, y cuánto le queda por día', () => {
    const c = consejo(estado());
    expect(c).toMatchObject({ clave: 'emergencia', guarda: 50_000, titulo: 'Guarda para una emergencia', monto: 50_000, porcion: { parte: 50_000, de: 338_000 }, lineas: [`Te quedarían cerca de ${f(288_000)} este mes.`] });
    expect(c.porque.renglones.map(x => x.monto)).toEqual([435_000, 97_000, 50_000]);
    expect(c.porque).toMatchObject({ cifra: { monto: 288_000 }, boton: `Guardar ${f(50_000)}` });
    expect([30_000, 338_000, 90_000_000].map(cuantoGuardar)).toEqual([0, 50_000, 500_000]);
  });

  it('no lo pide con un pago vencido, con el fondo completo ni si ya guardó este mes', () => {
    const fondo = o => estado({ ahorro: { fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 10_000 }, aportes: [], ...o } });
    expect(consejo(fondo()).clave).toBe('emergencia');
    expect(consejo(estado(), { hayVencidos: true })).toBeNull();
    expect(consejo(fondo({ aportes: [{ id: 'x', monto: 1, fecha: '2026-12-03' }] }))).toBeNull();
    expect(consejo(fondo({ fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 200_000 } }))).toBeNull();
  });

  it('quien no anota no recibe cuentas inventadas ni un consejo vacío (ADR 309 D6)', () => {
    expect(consejo(estado({ gastos: [] }))).toBeNull();
    // Dejó de anotar hace diez días: no es que gaste poco.
    expect(consejo(estado({ gastos: [gasto('Mercado', 90_000, '2026-11-20'), gasto('Mercado', 90_000, '2026-12-12')] }))).toBeNull();
    expect(comoVaElMes([gasto('Mercado', 1, '2026-12-12'), gasto('Mercado', 1, '2026-12-21')], HOY)).toMatchObject({ anota: true, conRitmo: false });
  });

  it('Intermedio: cuánto queda por día; Principiante ya lo lee arriba', () => {
    expect(consejo(estado({ gastos: [] }), { nivel: 'intermedio' })).toMatchObject({ titulo: 'Puedes gastar por día', monto: 43_500, lineas: [`Te quedan ${f(435_000)} para 10 días`] });
  });
});

describe('consejoDeHoy(): lo que también está en "Ten cuidado"', () => {
  const avances = { tipo: 'avances-seguidos', monto: 800_000, extra: { cuantos: 2 } };
  const ropa = (monto = 85_000) => ({ tipo: 'limite-alerta', nombre: 'Ropa', monto, extra: { asignado: 100_000 } });

  it('avances seguidos: qué puede esperar, antes que lo demás', () => {
    const c = consejo(estado(), { nivel: 'intermedio', avisos: [ropa(), avances] });
    expect(c).toMatchObject({
      clave: 'avances', titulo: 'Antes de pedir otro avance, mira qué puede esperar', lineas: ['El avance cobra interés desde el primer día. Hay gastos que pueden quedar para enero.'],
      boton: { texto: 'Ver gastos', href: '#gast', accion: 'gastos-ver-en-que' },
    });
    expect(limpio(dom(htmlPorque(c, { oculto: false })))).toContain(`${f(800_000)} Sacaste con 2 avances en los últimos tres meses`);
  });

  it('un límite que se acerca: cuánto queda; el último día del mes ya no', () => {
    expect(consejo(estado(), { nivel: 'intermedio', avisos: [ropa()] })).toMatchObject({ titulo: `En Ropa te quedan ${f(15_000)} hasta el 31`, lineas: ['Si no es urgente, deja la próxima compra para enero.'] });
    expect(consejo(estado(), { avisos: [ropa(100_000)] }).clave).toBe('emergencia');
    expect(consejo(estado(), { hoyISO: '2026-12-31', avisos: [ropa()] })?.clave).not.toBe('limite:Ropa');
    const o = consejo(estado(), { oculto: true, avisos: [ropa()] });
    expect(htmlCosa(cosaDelConsejo(o), { oculto: true }) + htmlPorque(o, { oculto: true })).not.toMatch(/\$\s?\d/);
  });
});

describe('"Ahora no"', () => {
  const con = consejosDejados => estado({ config: { consejosDejados } });
  it('una semana sin ese consejo, y ese día ninguno', () => {
    expect(consejo(con({ otro: HOY }))).toBeNull();
    expect(consejo(con({ emergencia: '2026-12-16' }))).toBeNull();
    expect(consejo(con({ emergencia: '2026-12-15' })).clave).toBe('emergencia');
  });
  it('dejadosVigentes(): bota lo viejo y guarda un mes la buena noticia', () => {
    expect(dejadosVigentes({ video: '2026-12-10', deudas: '2026-12-20', 'menos:Ropa': '2026-12-01', futuro: '2027-01-02' }, HOY)).toEqual({ deudas: '2026-12-20', 'menos:Ropa': '2026-12-01' });
  });
});

describe('el HTML', () => {
  const tarjeta = c => dom(htmlCosa(cosaDelConsejo(c), { oculto: false }));

  it('un título corto, una explicación corta, de qué sección es y sus tres botones', () => {
    const c = consejo(estado());
    const d = tarjeta(c);
    expect(limpio(d.querySelector('.gru-cosa__que'))).toBe(c.titulo);
    expect(limpio(d.querySelector('.gru-cosa__dato'))).toBe(c.lineas[0].replace(/\.$/, ''));
    expect(d.querySelector('.sello').dataset.parte).toBe('fondo');
    expect([...d.querySelectorAll('button')].map(b => b.textContent)).toEqual(['Ver por qué', 'Guardarlos', 'Ahora no']);
  });

  it('con dos datos, cada uno va en su línea', () => {
    const d = tarjeta({ clave: 'x', titulo: 'Gastaste menos', lineas: [`Vas en ${f(1_000)}`, `Ibas en ${f(2_000)}`] });
    expect([...d.querySelectorAll('.gru-cosa__dato .linea')].map(limpio)).toEqual([`Vas en ${f(1_000)}`, `Ibas en ${f(2_000)}`]);
  });

  it('con el ojo puesto no sale ninguna cifra, en ningún consejo', () => {
    const video = ['Netflix', 'Disney+', 'Prime Video'].map(d => fijo(d, 30, 44_900, { categoria: 'Streaming' }));
    const casos = [estado(), estado({ compromisos: dosDeudas() }), estado({ gastos: [...deTodo(), ...cafes()] }), estado({ compromisos: video })];
    for (const st of casos) {
      for (const nivel of ['principiante', 'intermedio']) {
        const c = consejo(st, { nivel, oculto: true });
        expect(htmlCosa(cosaDelConsejo(c), { oculto: true }), c.clave).not.toMatch(/\$\s?\d/);
        expect(htmlPorque(c, { oculto: true }), c.clave).not.toMatch(/\$\s?\d|cons-linea|--mide/);
      }
    }
    expect(htmlVideo([{ c: video[0], id: 'x', nombre: 'Netflix', cuando: 'Cada mes, el 30', monto: 44_900, alMes: 44_900 }], { oculto: true })).not.toMatch(/\$\s?\d/);
  });

  it('por qué: la cuenta de cada consejo cuadra y sus líneas van a la misma escala (ADR 362)', () => {
    const video = ['Netflix', 'Disney+', 'Prime Video', 'Max'].map((d, i) => fijo(d, 30, 44_900 + i, { categoria: 'Streaming' }));
    const bajo = estado({ cuentas: [cuenta('a', 'Nequi', 60_000)], gastos: [gasto('Restaurantes', 186_000, '2026-11-10'), gasto('Restaurantes', 150_000, '2026-12-02'), gasto('Mercado', 5_000, '2026-12-21')] });
    const casos = [estado(), estado({ cuentas: [cuenta('a', 'Nequi', 481_237)] }), estado({ cuentas: [cuenta('a', 'Nequi', 48_000_499)] }), estado({ gastos: [] }), estado({ compromisos: dosDeudas() }), estado({ gastos: [...deTodo(), ...cafes()] }), estado({ compromisos: video }), bajo];
    const vistos = new Set();
    for (const st of casos) {
      const { clave, porque: { cifra, renglones } } = consejo(st, { nivel: 'intermedio' });
      vistos.add(clave);
      const suma = l => l.reduce((s, [, m]) => s + m, 0);
      const con = signo => renglones.filter(x => x.signo === signo).reduce((s, x) => s + x.monto, 0);
      const [primero] = renglones;
      // Ningún pedazo se sale de la línea más larga, y cada uno es un valor que se lee.
      for (const x of renglones.filter(y => y.linea)) for (const [, m] of x.linea) expect(m, clave).toBeGreaterThanOrEqual(0);
      if (clave === 'emergencia') expect(primero.monto - con('−')).toBe(cifra.monto);
      if (clave === 'por-dia') expect(primero.monto - con('−')).toBe(435_000);
      if (clave.startsWith('hormiga')) expect(primero.monto + con('+')).toBe(cifra.monto);
      if (clave === 'video') expect(suma(renglones.map(x => ['', x.monto]))).toBe(cifra.monto);
      if (clave === 'deudas' || clave.startsWith('menos')) {
        expect(primero.monto - renglones[1].monto).toBe(cifra.monto);
        expect(suma(renglones[1].linea)).toBe(primero.monto);
      }
    }
    expect([...vistos].sort()).toEqual(['deudas', 'emergencia', 'hormiga:Café', 'menos:Restaurantes', 'por-dia', 'video']);
  });

  it('por qué: cada pedazo va debajo de su nombre, con la misma marca', () => {
    const d = dom(htmlPorque(consejo(estado()), { oculto: false }));
    const filas = [...d.querySelectorAll('.cons-renglon')];
    expect(filas.map(x => x.querySelector('.cons-marca').dataset.pedazo)).toEqual(['queda', 'gasta', 'guarda']);
    expect(filas.map(x => [...x.querySelectorAll('.cons-linea > i')].map(i => i.dataset.pedazo))).toEqual([['queda'], ['queda', 'gasta'], ['queda', 'guarda']]);
    expect(limpio(d.querySelector('.ini-boton'))).toBe(`Guardar ${f(50_000)}`);
  });

  it('un nombre escrito por la persona se escapa', () => {
    const compromisos = dosDeudas();
    compromisos[0].descripcion = '<img src=x>';
    expect(dom(htmlPorque(consejo(estado({ compromisos })), { oculto: false })).querySelector('img')).toBeNull();
  });
});

it('limiteParaEmpezar(): entre lo que lleva y lo que llegaría a ser', () => {
  expect(limiteParaEmpezar([...deTodo(), ...cafes()], 'Café', HOY)).toEqual({ gastado: 38_000, propuesto: 45_000 });
});

describe('los botones', () => {
  let antes;
  const toca = (accion, datos = {}) => dispatch({ dataset: { action: accion, ...datos } }, new Event('click'));
  const deshacer = () => mostrarToast.mock.lastCall[0].accion.alTocar();
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(`${HOY}T10:00:00`) });
    antes = { ...S };
    document.body.innerHTML = '<div class="modal-overlay" id="modal-consejo"><div class="modal"><div id="consejo-cuerpo"></div></div></div>';
    Object.assign(S, estado());
    initConsejos(() => ({ consejo: consejo(S), dinero: dineroDeInicio({ disponible: 480_000, ahorro: S.ahorro, compromisos: S.compromisos, gastos: S.gastos, ingresos: S.ingresos, hoyISO: HOY }), oculto: false }));
  });
  afterEach(() => { vi.runAllTimers(); vi.useRealTimers(); Object.assign(S, antes); document.body.innerHTML = ''; });

  it('guardar: empieza el fondo sin mover la cuenta, y se puede deshacer', () => {
    toca('consejo-guardar');
    expect(limpio(document.getElementById('consejo-resultado'))).toBe(`Te quedan ${f(385_000)} Guardas ${f(50_000)} Son ${f(38_500)} para cada día, hasta el 31`);
    expect(limpio(document.getElementById('consejo-sigue'))).toBe('Sigue en Nequi, guardado en tu fondo');
    toca('consejo-guardar-listo');
    expect(S.ahorro.aportes).toMatchObject([{ monto: 50_000, fecha: HOY }]);
    expect(S.ahorro.fondoEmergencia).toMatchObject({ activo: true, guardadoEn: { cuentaId: 'a' } });
    expect(S.cuentas[0].saldo).toBe(420_000);
    expect(S.config.consejosDejados).toEqual({ emergencia: HOY });
    deshacer();
    expect(S.ahorro).toEqual({ fondoEmergencia: { activo: false, metaMeses: 3, montoActual: 0 }, aportes: [] });
    expect(S.config.consejosDejados).toBeUndefined();
  });

  it('guardar dice si para los pagos alcanza con lo que llega o cuánto faltaría (ADR 302)', () => {
    S.compromisos = [fijo('Celular', 28, 300_000)];
    const resultado = () => limpio(document.getElementById('consejo-resultado'));
    const guardar = (monto) => { const c = document.getElementById('consejo-monto'); c.value = String(monto); c.dispatchEvent(new Event('input', { bubbles: true })); };
    toca('consejo-guardar');
    guardar(200_000);
    expect(resultado()).toContain(`Te faltarían ${f(20_000)} para tus pagos hasta el 31.`);
    S.ingresos = [{ id: 'i', descripcion: 'Sueldo', monto: 2_000_000, frecuencia: 'Mensual', diaPago: 27, activo: true }];
    guardar(200_000);
    expect(resultado()).toContain('Para tus pagos te alcanza con tu ingreso del 27.');
  });

  it('guardar con el ojo cerrado no muestra ni el valor ni la línea', () => {
    initConsejos(() => ({ consejo: consejo(S), dinero: dineroDeInicio({ disponible: 480_000, ahorro: S.ahorro, compromisos: S.compromisos, gastos: S.gastos, ingresos: S.ingresos, hoyISO: HOY }), oculto: true }));
    toca('consejo-guardar');
    const campo = document.getElementById('consejo-monto');
    expect(campo.value).toBe('');
    campo.value = '50000';
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    expect(document.getElementById('consejo-resultado').innerHTML).toBe('');
    expect(document.getElementById('consejo-cuerpo').textContent).not.toMatch(/\d/);
  });

  it('guardar más de lo que hay en la cuenta no se puede', () => {
    toca('consejo-guardar');
    const campo = document.getElementById('consejo-monto');
    campo.value = '500000';
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    expect(limpio(document.getElementById('consejo-resultado'))).toBe(`En Nequi tienes ${f(420_000)}. Escribe un valor menor o elige otra cuenta.`);
    toca('consejo-guardar-listo');
    expect(S.ahorro.aportes).toEqual([]);
  });

  it('ponerle un límite lo crea, y deshacer lo quita', () => {
    S.gastos = [...deTodo(), ...cafes()];
    toca('consejo-limite');
    expect(document.getElementById('consejo-resultado').textContent).toBe(`Te quedarían ${f(7_000)} hasta el 31.`);
    toca('consejo-limite-listo');
    expect(S.presupuestos).toMatchObject([{ categoria: 'Café', montoMensual: 45_000, activo: true }]);
    deshacer();
    expect(S.presupuestos).toEqual([]);
  });

  it('"Ahora no" y deshacer', () => {
    const { titulo, deshacer: volver } = dejarConsejo('emergencia');
    expect(titulo).toBe('Listo, no vuelve en una semana');
    expect(S.config.consejosDejados).toEqual({ emergencia: HOY });
    volver();
    expect(S.config.consejosDejados).toBeUndefined();
    expect(dejarConsejo('menos:Café').titulo).toBe('Listo, lo cerramos');
  });
});
