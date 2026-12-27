/**
 * por-resolver.test.js - lo que Inicio pide resolver, en el teléfono (ADR 284 y 309).
 *
 * Cubre:
 * - pendientesDeInicio(): qué entra, en qué orden y con qué botón; lo que se
 *   dejó para otro mes; un dato que falta por clase.
 * - La hoja del límite: subirlo, dejarlo así y deshacer.
 * - El arriendo (ADR 297): cuánto puede subir, la espera del IPC, lo que se
 *   debe antes, el valor que ya cambió, el que se cobra, el mes del contrato
 *   y la hoja "Otro valor".
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { S } from '../../modules/core/state.js';
import { f } from '../../modules/infra/utils.js';
import { dineroDeInicio, pagosDeInicio } from '../../modules/infra/inicio.js';
import { dispatch } from '../../modules/ui/actions.js';
import { htmlCosa } from '../../modules/ui/inicio-grupos.js';
import {
  cuandoVence, franjaDe, htmlHojaContrato, htmlLimitePasado, htmlOtroValor, htmlPasaLaLey, initPorResolver, limiteQueAlcanza,
  pendientesDeInicio, pendientesDelArriendo,
} from '../../modules/ui/por-resolver.js';

const HOY = '2026-12-22'; // martes
const dom = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };
const limpio = el => el.textContent.replace(/\s+/g, ' ').trim();

// Con el mes del contrato lejos de hoy: el tope del arriendo tiene sus propias pruebas (ADR 297).
const fijo = (id, diaPago, monto = 50_000, o = {}) => ({ id, descripcion: id, tipo: 'fijo', categoria: 'Arriendo', contratoDesde: '2024-06', monto, frecuencia: 'Mensual', diaPago, activo: true, fechaCreacion: '2026-12-01', ...o });
const deuda = (id, o = {}) => ({ id, descripcion: id, tipo: 'deuda-entidad', categoria: 'Libre inversión', saldoTotal: 2_000_000, cuotaMensual: 200_000, tasa: 0.2, tasaUnidad: 'EA', diaPago: 30, frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-12-01', ...o });
const limite = (o = {}) => ({ id: 'p1', categoria: 'Restaurantes', montoMensual: 100_000, ...o });
const gasto = (monto, o = {}) => ({ id: 'g1', categoria: 'Restaurantes', monto, fecha: '2026-12-10', ...o });

/** Lo que tiene fecha o le falta un dato, y lo que va en Consejos. */
function todo(estado = {}, { nivel = 'intermedio', disponible = 9_000_000, ...o } = {}) {
  const datos = { compromisos: [], gastos: [], ...estado, hoyISO: HOY };
  return pendientesDeInicio(estado, { hoyISO: HOY, nivel, pagos: pagosDeInicio(datos), dinero: dineroDeInicio({ disponible, ...datos }), ...o });
}
const lista = (...x) => todo(...x).lista;
const consejos = (...x) => todo(...x).consejos;
const claves = (...x) => lista(...x).map(p => p.clave);

describe('cuandoVence()', () => {
  it('cerca, con el día de la semana; lejos, con el mes', () => {
    expect([0, 1, -1].map(d => cuandoVence(d, HOY))).toEqual(['vence hoy', 'vence mañana', 'venció ayer']);
    expect(cuandoVence(-4, HOY)).toBe('venció el viernes 18');
    expect(cuandoVence(4, HOY)).toBe('vence el sábado 26');
    expect(cuandoVence(-32, HOY)).toBe('venció el 20 de noviembre');
  });

  it('la franja de la tarjeta lo dice en días, y de lejos, en meses', () => {
    expect([0, 1, 5, -1, -2, -59, -60, -95].map(franjaDe)).toEqual(['Vence hoy', 'Vence mañana', 'Vence en 5 días', 'Venció ayer', 'Venció hace 2 días', 'Venció hace 59 días', 'Venció hace 2 meses', 'Venció hace 3 meses']);
  });
});

describe('pendientesDeInicio()', () => {
  it('lo vencido, lo de hoy y lo de los próximos siete días; lo demás espera', () => {
    const compromisos = [fijo('Lejos', 31), fijo('Pronto', 26), fijo('De hoy', 22), fijo('Vencido', 18)];
    expect(claves({ compromisos })).toEqual(['pago:Vencido', 'pago:De hoy', 'pago:Pronto']);
    const [vencido, deHoy] = lista({ compromisos });
    expect(vencido).toMatchObject({ tono: 'rojo', pasa: 'venció el viernes 18', monto: 50_000, botones: [{ texto: 'Ya lo pagué', accion: 'inicio-pagar-uno', datos: { id: 'Vencido' } }] });
    expect(deHoy.tono).toBe('');
  });

  it('lo automático no pide nada antes de su fecha, y si la cuenta no alcanza avisa una sola vez', () => {
    const compromisos = [fijo('Netflix', 24, 45_000, { debitoAutomatico: true }), fijo('Claro', 21, 45_000, { debitoAutomatico: true })];
    expect(claves({ compromisos })).toEqual(['pago:Claro']);
    const otras = [{ clave: 'aviso:x', urgente: true, botones: [] }];
    expect(claves({ compromisos }, { sinSaldo: ['Claro'], otras })).toEqual(['aviso:x']);
  });

  it('la tarjeta lleva el nombre solo, y el logo o el ícono de su categoría', () => {
    const [renta, cuota] = lista({ compromisos: [fijo('Arriendo', 18), deuda('Davivienda', { diaPago: 23 })] });
    expect(renta).toMatchObject({ titulo: 'Arriendo', cuando: 'Venció hace 4 días' });
    expect(renta.dibujo).toContain('cat-teja');
    expect(cuota).toMatchObject({ titulo: 'Cuota de Davivienda', cuando: 'Vence mañana' });
    expect(cuota.dibujo).toContain('bank-avatar');
  });

  it('una cuota se dice en femenino', () => {
    const [cuota] = lista({ compromisos: [deuda('Davivienda', { diaPago: 23 })] });
    expect(cuota).toMatchObject({ que: expect.stringMatching(/^La cuota /), pasa: 'vence mañana', botones: [{ texto: 'Ya la pagué' }] });
  });

  it('lo que falta para los pagos no está en la lista: va en la portada (ADR 301 D3)', () => {
    for (const nivel of ['principiante', 'intermedio', 'avanzado']) expect(lista({ compromisos: [fijo('Arriendo', 31, 900_000)] }, { disponible: 500_000, nivel }), nivel).toEqual([]);
  });

  it('un CDT sin plazo pide la fecha, y con la fecha ya no', () => {
    const cdt = o => ({ inversiones: [{ id: 'v', nombre: 'CDT', tipo: 'CDT', monto: 2_000_000, tasa: 0.1, ...o }] });
    expect(lista(cdt())).toMatchObject([{ clave: 'dato:plazo:v', parte: 'inversion', botones: [{ accion: 'resolver-dejar' }, { accion: 'inversion-editar', datos: { id: 'v' } }] }]);
    expect(claves(cdt({ fechaInicio: '2026-07-04', plazoMeses: 6 }))).toEqual([]);
  });

  it('un límite pasado, hasta que se sube o se deja para otro mes', () => {
    const estado = { presupuestos: [limite()], gastos: [gasto(136_000)] };
    expect(consejos(estado)[0]).toMatchObject({ clave: 'limite:p1', tono: 'ambar', parte: 'presupuesto', que: 'Restaurantes', cifra: 36_000, llevas: [136_000, 100_000] });
    expect(consejos({ ...estado, config: { dejadoEsteMes: { 'limite:p1': '2026-12' } } })).toEqual([]);
    expect(consejos({ ...estado, config: { dejadoEsteMes: { 'limite:p1': '2026-11' } } })).toHaveLength(1);
    expect(consejos({ ...estado, gastos: [gasto(90_000)] })).toEqual([]);
  });

  it('el interés sobre el máximo legal, solo si hoy se sabe ese máximo', () => {
    const compromisos = [deuda('Rápido', { tasa: 0.6 })];
    expect(consejos({ compromisos })).toEqual([]);
    expect(consejos({ compromisos }, { usura: { valor: 0.25 } }).map(p => p.clave)).toEqual(['interes:Rápido']);
    expect(consejos({ compromisos: [{ ...compromisos[0], interesRevisado: 0.6 }] }, { usura: { valor: 0.25 } })).toEqual([]);
  });

  it('de los datos que faltan sale uno por clase; "Ahora no" pasa al siguiente', () => {
    const compromisos = [deuda('A', { tasa: null }), deuda('B', { tasa: null }), fijo('Seguro', null)];
    const l = lista({ compromisos });
    expect(l.map(p => p.clave)).toEqual(['dato:cuando:Seguro', 'dato:interes:A']);
    expect(l[1].lineas).toContain('Y otro así');
    expect(l[1].botones.map(b => [b.texto, b.accion])).toEqual([['Ahora no', 'resolver-dejar'], ['Agregar', 'deuda-dato']]);
    expect(claves({ compromisos, config: { dejadoEsteMes: { 'dato:interes:A': '2026-12' } } })).toContain('dato:interes:B');
  });

  it('cuál deuda pagar primero, solo si hay más de una; "iCloud" no cambia de nombre (ADR 295 D7)', () => {
    const una = lista({ compromisos: [deuda('A', { tasa: null, diaPago: 31 })] });
    expect(una.find(p => p.clave === 'dato:interes:A').lineas).toEqual([]);
    const dos = lista({ compromisos: [deuda('A', { tasa: null, diaPago: 31 }), deuda('B', { diaPago: 31 })] });
    expect(dos.find(p => p.clave === 'dato:interes:A').lineas.join(' ')).toContain('cuál deuda pagar primero');
    expect(lista({ compromisos: [fijo('iCloud', 24, 5_000)] })[0].que).toBe('iCloud');
  });

  it('va de lo más urgente a lo que puede esperar', () => {
    const estado = { compromisos: [fijo('Vencido', 18, 900_000), deuda('A', { tasa: null, diaPago: 31 })], presupuestos: [limite()], gastos: [gasto(136_000)] };
    const { lista: conFecha, consejos: sinFecha } = todo(estado, {
      disponible: 100_000,
      otras: [{ clave: 'aviso:Ana', botones: [] }, { clave: 'aviso:debito', urgente: true, botones: [] }],
      repetido: { clave: 'gym', nombre: 'Gimnasio', veces: 3, frecuencia: 'Mensual', monto: 80_000 },
      completar: [{ tipo: 'gastos-sin-nombre', gastos: [gasto(5_000)], total: 5_000 }],
    });
    expect(conFecha.map(p => p.clave)).toEqual(['pago:Vencido', 'aviso:debito', 'aviso:Ana', 'dato:interes:A', 'sin-nombre']);
    expect(sinFecha.map(p => p.clave)).toEqual(['limite:p1', 'repetido:gym']);
  });

  it('la pregunta de un gasto que se repite trae sus dos respuestas', () => {
    const [p] = consejos({}, { completar: [{ tipo: 'pregunta', concepto: 'cafe', etiqueta: 'Café', veces: 4, total: 30_000 }] });
    expect(p.botones.map(b => [b.texto, b.datos.respuesta])).toEqual([['Necesidad', 'necesidad'], ['Deseo', 'gusto']]);
  });

  it('sin nada, nada', () => {
    expect(todo()).toEqual({ lista: [], consejos: [] });
  });
});

describe('revisar un límite', () => {
  const antes = {};
  const tocar = (action, datos = {}) => { const b = document.createElement('button'); Object.assign(b.dataset, { action, ...datos }); dispatch(b, new Event('click')); };

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 22, 10));
    for (const k of ['presupuestos', 'gastos', 'config']) antes[k] = S[k];
    S.presupuestos = [limite()]; S.gastos = [gasto(136_000)]; S.config = {};
    document.body.innerHTML = '<div class="modal-overlay" id="modal-resolver"><div class="modal"><div id="resolver-cuerpo"></div></div></div>';
    initPorResolver(() => ({ grupos: [], oculto: false, juntos: 0 }), () => {});
  });
  afterEach(() => { vi.useRealTimers(); Object.assign(S, antes); document.body.innerHTML = ''; });

  it('propone el que alcanza y lo guarda', () => {
    expect(limiteQueAlcanza(136_000)).toBe(140_000);
    tocar('resolver-limite', { id: 'p1' });
    expect(document.getElementById('resolver-monto').value).toBe('140.000');
    tocar('resolver-subir', { id: 'p1' });
    expect(S.presupuestos[0].montoMensual).toBe(140_000);
  });

  it('sin un valor no cambia nada', () => {
    tocar('resolver-limite', { id: 'p1' });
    document.getElementById('resolver-monto').value = '';
    tocar('resolver-subir', { id: 'p1' });
    expect(S.presupuestos[0].montoMensual).toBe(100_000);
  });

  it('"Dejarlo así este mes" lo guarda con el mes y olvida lo de meses pasados', () => {
    S.config.dejadoEsteMes = { 'limite:viejo': '2026-11', 'limite:otro': '2026-12' };
    tocar('resolver-dejar', { clave: 'limite:p1' });
    expect(S.config.dejadoEsteMes).toEqual({ 'limite:otro': '2026-12', 'limite:p1': '2026-12' });
    expect(S.presupuestos[0].montoMensual).toBe(100_000);
  });

  it('dice cuánto va de cuánto', () => {
    expect(limpio(dom(htmlLimitePasado(limite(), { gastado: 136_000, asignado: 100_000 }, { oculto: false })))).toContain(`Llevas ${f(136_000)} de ${f(100_000)} este mes.`);
  });
});

describe('el arriendo (ADR 297)', () => {
  // Se cumple el 30 de diciembre: sube con el IPC de 2025 (5,10 %).
  const arriendo = (o = {}) => fijo('a1', 30, 1_350_000, { descripcion: 'Arriendo', contratoDesde: '2024-12', ...o });
  const pago = (fecha, monto, o = {}) => ({ id: `g-${fecha}`, compromisoId: 'a1', categoria: 'Arriendo', monto, fecha, ...o });
  const delArriendo = (estado, nivel = 'intermedio') => pendientesDelArriendo({ compromisos: [], gastos: [], config: {}, ...estado }, { hoyISO: HOY, nivel });

  it('cerca de la fecha dice hasta cuánto puede subir, con dos botones', () => {
    const [p] = delArriendo({ compromisos: [arriendo()] });
    expect(p).toMatchObject({ clave: 'arriendo:a1:2026', que: 'Tu arriendo', pasa: 'puede subir hasta', cifra: 1_418_850, luego: 'desde el 30 de diciembre' });
    expect(p.botones.map(b => [b.texto, b.accion])).toEqual([['Otro valor', 'resolver-arriendo'], ['Actualizar', 'resolver-subir-arriendo']]);
    expect(dom(htmlCosa(p, { oculto: false })).querySelector('.res-boton').getAttribute('aria-label')).toBe(`Actualizar. Tu arriendo puede subir hasta ${f(1_418_850)} desde el 30 de diciembre`);
    expect(p.dibujo).toContain('cat-teja');
  });

  it('el nivel cambia cuánto se explica, no el tope', () => {
    const sub = nivel => delArriendo({ compromisos: [arriendo()] }, nivel)[0].sub;
    expect(sub('principiante')).toBe('');
    expect(sub('intermedio')).toBe('Sube 5,10 %, lo que subieron los precios en 2025.');
    expect(sub('avanzado')).toContain('Ley 820 de 2003');
    expect(['principiante', 'intermedio', 'avanzado'].map(n => delArriendo({ compromisos: [arriendo()] }, n)[0].cifra)).toEqual([1_418_850, 1_418_850, 1_418_850]);
  });

  it('antes de que salga el IPC lo espera y no inventa una cifra', () => {
    const [p] = delArriendo({ compromisos: [arriendo({ contratoDesde: '2025-01', diaPago: 10, fechaCreacion: '2026-12-15' })] });
    expect(p).toMatchObject({ clave: 'arriendo-espera:a1:2027', pasa: 'puede subir desde el 10 de enero', botones: [{ texto: 'Ahora no', accion: 'resolver-dejar' }] });
    expect(p.cifra).toBeUndefined();
    expect(p.sub).toContain('cerca del 8 de enero');
  });

  it('lo que se debe de antes va primero: mientras falte, el aviso espera', () => {
    const enero = arriendo({ contratoDesde: '2025-01', diaPago: 5, fechaCreacion: '2026-11-01' });
    expect(delArriendo({ compromisos: [enero] })).toEqual([]);
    expect(delArriendo({ compromisos: [enero], gastos: [pago('2026-11-05', 1_350_000), pago('2026-12-05', 1_350_000)] })).toHaveLength(1);
  });

  it('si el valor ya cambió y no pasa el tope, ya está resuelto; si pasa, pide revisarlo', () => {
    const gastos = [pago('2026-11-30', 1_350_000)];
    const cambiado = monto => delArriendo({ compromisos: [arriendo({ monto, fechaCreacion: '2026-11-01' })], gastos });
    expect(cambiado(1_418_850)).toEqual([]);
    const [p] = cambiado(1_500_000);
    expect(p).toMatchObject({ tono: 'ambar', cifra: 1_418_850, botones: [{ texto: 'Revisar', accion: 'resolver-arriendo' }] });
  });

  it('el que se cobra también, con su nombre; local u oficina, nada', () => {
    const ingresos = [{ id: 'i1', descripcion: 'Arriendo apartamento', categoria: 'Arriendo', monto: 900_000, frecuencia: 'Mensual', diaPago: 30, activo: true, contratoDesde: '2024-12' }];
    const [p] = delArriendo({ ingresos });
    expect(p).toMatchObject({ que: 'El arriendo apartamento', cifra: 945_900, botones: [{ datos: { id: 'i1', de: 'ingreso' } }, { datos: { id: 'i1', de: 'ingreso' } }] });
    expect(delArriendo({ ingresos: [{ ...ingresos[0], noEsVivienda: true }] })).toEqual([]);
  });

  it('"Ahora no" lo deja para el mes que viene', () => {
    expect(delArriendo({ compromisos: [arriendo()], config: { dejadoEsteMes: { 'arriendo:a1:2026': '2026-12' } } })).toEqual([]);
  });

  it('sin el mes del contrato, lo pide como un dato que falta', () => {
    const sinMes = arriendo({ contratoDesde: undefined, diaPago: 30 });
    const p = lista({ compromisos: [sinMes] }).find(x => x.clave === 'dato:contrato:a1');
    expect(p).toMatchObject({ antes: 'Falta', que: 'el mes en que empezó tu arriendo' });
    expect(p.botones[1]).toMatchObject({ accion: 'resolver-contrato', datos: { id: 'a1', hoja: 'contrato', de: 'fijo' } });
  });

  it('la hoja "Otro valor": el tope, y el aviso ámbar si lo escrito lo pasa', () => {
    const d = { id: 'a1', de: 'fijo', anio: 2026, que: 'Tu arriendo', fecha: '2026-12-30', tope: 1_418_850, monto: 1_350_000 };
    const hoja = dom(htmlOtroValor(d, { oculto: false, hoyISO: HOY }));
    expect(limpio(hoja)).toContain(`Lo máximo que permite la ley es ${f(1_418_850)}.`);
    expect(hoja.querySelector('#resolver-arriendo').value).toBe('1.350.000');
    expect(hoja.querySelector('#resolver-arriendo-aviso').textContent).toBe('');
    expect(limpio(dom(htmlPasaLaLey({ monto: 1_500_000, tope: 1_418_850, de: 'fijo' }, { oculto: false })))).toBe(`Es más de lo que permite la ley (${f(1_418_850)}). Puedes mostrarle a tu arrendador la Ley 820 de 2003.`);
    const oculta = dom(htmlOtroValor({ ...d, monto: 1_500_000 }, { oculto: true, hoyISO: HOY }));
    expect(oculta.textContent).not.toMatch(/\d\.\d{3}/);
    expect(oculta.querySelector('#resolver-arriendo').value).toBe('');
  });

  it('la hoja del contrato: mes, año y si es para vivir', () => {
    const hoja = dom(htmlHojaContrato({ mes: 2, anio: 2025, vivienda: true, dia: 15 }, { que: 'Tu arriendo', hoyISO: HOY }));
    expect(limpio(hoja)).toContain('Así Finko sabe cuándo puede subir tu arriendo.');
    expect(hoja.querySelector('[data-campo="mes"][data-valor="2"]').getAttribute('aria-pressed')).toBe('true');
    expect(limpio(hoja)).toContain('Se cumple cada 15 de febrero.');
  });
});

describe('resolver el arriendo', () => {
  const antes = {};
  const tocar = (action, datos = {}) => { const b = document.createElement('button'); Object.assign(b.dataset, { action, ...datos }); dispatch(b, new Event('click')); };

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 22, 10));
    for (const k of ['compromisos', 'ingresos', 'gastos', 'config']) antes[k] = S[k];
    S.compromisos = [fijo('a1', 30, 1_350_000, { descripcion: 'Arriendo', contratoDesde: '2024-12' })];
    S.ingresos = []; S.gastos = []; S.config = {};
    document.body.innerHTML = '<div class="modal-overlay" id="modal-resolver"><div class="modal"><div id="resolver-cuerpo"></div></div></div>';
    initPorResolver(() => ({ grupos: [], oculto: false, juntos: 0 }), () => {});
  });
  afterEach(() => { vi.useRealTimers(); Object.assign(S, antes); document.body.innerHTML = ''; });

  it('"Actualizar" pone el tope y deja resuelto ese año', () => {
    tocar('resolver-subir-arriendo', { id: 'a1', de: 'fijo' });
    expect(S.compromisos[0]).toMatchObject({ monto: 1_418_850, aumentoRevisado: 2026 });
  });

  it('"Otro valor" guarda lo escrito, aunque pase el tope', () => {
    tocar('resolver-arriendo', { id: 'a1', de: 'fijo' });
    const campo = document.getElementById('resolver-arriendo');
    campo.value = '1.500.000';
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    expect(document.getElementById('resolver-arriendo-aviso').textContent).toContain('Ley 820 de 2003');
    tocar('resolver-guardar-arriendo');
    expect(S.compromisos[0]).toMatchObject({ monto: 1_500_000, aumentoRevisado: 2026 });
  });

  it('el mes del contrato se elige y se guarda', () => {
    S.compromisos[0].contratoDesde = undefined;
    tocar('resolver-contrato', { id: 'a1', de: 'fijo' });
    tocar('resolver-guardar-contrato');
    expect(S.compromisos[0].contratoDesde).toBeUndefined();
    tocar('resolver-contrato-elegir', { campo: 'mes', valor: '3' });
    tocar('resolver-contrato-elegir', { campo: 'anio', valor: '2025' });
    tocar('resolver-guardar-contrato');
    expect(S.compromisos[0]).toMatchObject({ contratoDesde: '2025-03', noEsVivienda: false });
  });

  it('"Es un local u oficina" lo saca del tope', () => {
    tocar('resolver-no-vivienda', { id: 'a1', de: 'fijo' });
    expect(S.compromisos[0].noEsVivienda).toBe(true);
  });
});

describe('Moto y Carro ya van aparte (ADR 319 D5)', () => {
  const antes = {};
  const deAntes = [gasto(30_000, { id: 'v1', categoria: 'Carro o moto' }), gasto(20_000, { id: 'v2', categoria: 'Carro o moto' })];
  const tocar = (accion, data = {}) => {
    const b = document.createElement('button');
    Object.assign(b.dataset, data, { action: accion });
    dispatch(b, new Event('click'));
  };
  beforeEach(() => {
    for (const k of ['presupuestos', 'gastos', 'config']) antes[k] = S[k];
    S.presupuestos = []; S.gastos = deAntes.map(g => ({ ...g })); S.config = {};
    initPorResolver(() => ({ grupos: [], oculto: false, juntos: 0 }), () => {});
  });
  afterEach(() => { Object.assign(S, antes); document.body.innerHTML = ''; });

  const suya = estado => consejos(estado).find(c => c.clave === 'vehiculo');

  it('va en Consejos, con cuántos son y las tres respuestas; sin nada que decir, no sale', () => {
    const c = suya({ gastos: deAntes });
    expect(c.pasa).toBe('¿De qué son estos 2 gastos?');
    expect(c.monto).toBe(50_000);
    expect(c.botones.map(b => b.texto).sort()).toEqual(['Carro', 'De los dos', 'Moto']);
    expect(lista({ gastos: deAntes }).some(x => x.clave === 'vehiculo')).toBe(false);
    expect(suya({ gastos: [gasto(5_000, { categoria: 'Moto' })] })).toBeUndefined();
  });

  it('"Moto" los pasa; "De los dos" los deja y no vuelve a preguntar', () => {
    tocar('vehiculo-los-dos');
    expect(S.gastos.every(g => g.categoria === 'Carro o moto')).toBe(true);
    expect(suya({ gastos: S.gastos, config: S.config })).toBeUndefined();
    tocar('vehiculo-es', { es: 'Moto' });
    expect(S.gastos.map(g => g.categoria)).toEqual(['Moto', 'Moto']);
  });
});
