/**
 * anotar-entender.test.js - lo que "¿Qué anotamos?" entiende de una frase y
 * de una colilla de pago (ADR 275 D2 y D7).
 */
import { describe, it, expect } from 'vitest';
import { entender } from '../../modules/dominio/documentos/entender.js';
import { leerColilla } from '../../modules/dominio/documentos/colilla.js';

const CUENTAS = [
  { id: 'n', nombre: 'Nequi', banco: 'Nequi', saldo: 342500 },
  { id: 'b', nombre: 'Bancolombia', banco: 'Bancolombia', saldo: 3e6 },
  { id: 'e', nombre: 'Efectivo', banco: 'Efectivo', saldo: 50000 },
];
const leer = (texto, extra = {}) => entender({ texto, hoy: '2026-12-22', cuentas: CUENTAS, tarjetas: [], personales: [], cuentaDeSiempre: () => 'n', ...extra });
const uno = (texto, extra) => leer(texto, extra).lista[0];

describe('entender: a dónde va cada frase', () => {
  it.each([
    ['Almuerzo, 22 mil con Nequi', { tipo: 'gasto', monto: 22000, nombre: 'Almuerzo', cuentaId: 'n', categoria: 'Restaurantes', fecha: '2026-12-22' }],
    ['Ayer hice mercado por 186 mil', { tipo: 'gasto', monto: 186000, categoria: 'Mercado', fecha: '2026-12-21' }],
    ['22 mil', { tipo: 'gasto', monto: 22000 }],
    ['El viernes me llegó la prima, 2 millones 100', { tipo: 'ingreso', monto: 2100000, nombre: 'Prima', fecha: '2026-12-18' }],
    ['Le presté 150 mil a Camila', { tipo: 'presto', monto: 150000, nombre: 'Camila' }],
    ['Un viaje a San Andrés, 4 millones para junio', { tipo: 'metas', monto: 4000000, fecha: '2027-06-30' }],
    ['En restaurantes, máximo 150 mil al mes', { tipo: 'presupuesto', monto: 150000, categoria: 'Restaurantes' }],
    ['Guarda 100 mil en el fondo', { tipo: 'fondo', monto: 100000 }],
    ['Pasé 100 mil de Bancolombia a Nequi', { tipo: 'transferir', monto: 100000, cuentaId: 'b', destinoId: 'n', nombre: 'De Bancolombia a Nequi' }],
    ['Netflix, 44.900 el 11 de cada mes', { tipo: 'fijos', monto: 44900 }],
  ])('%s', (frase, espera) => { expect(uno(frase)).toMatchObject(espera); });

  it('pasar dinero a una cuenta suya no es un gasto; a otra persona, sí (ADR 293)', () => {
    expect(uno('Pasé 100 mil a Nequi')).toMatchObject({ tipo: 'transferir', monto: 100000, destinoId: 'n' });
    expect(uno('Le pasé 100 mil a Camila').tipo).not.toBe('transferir');
    expect(uno('Le pasé 100 mil a mi mamá por Nequi').tipo).not.toBe('transferir');
  });

  it('"Ana me prestó" dice quién, y un día no es una persona (ADR 293)', () => {
    expect(uno('Ana me prestó 200 mil')).toMatchObject({ tipo: 'deudas', monto: 200000, nombre: 'Ana' });
    expect(uno('Ayer me prestaron 200 mil').nombre).toBe('');
  });

  it('"8 millones, pago 400 mil" es una deuda con su cuota', () => {
    expect(uno('Le debo a Bancolombia 8 millones, pago 400 mil')).toMatchObject({ tipo: 'deudas', monto: 8000000, cuota: 400000 });
  });

  it('varios gastos en una frase salen por separado, cada uno con su cuenta', () => {
    const { lista } = leer('Almuerzo 22 mil y taxi 16.800 y mercado 186 mil con Bancolombia');
    expect(lista.map(a => a.monto)).toEqual([22000, 16800, 186000]);
    expect(lista.at(-1).cuentaId).toBe('b');
  });

  it('una pregunta no se anota: dice en qué parte se ve', () => {
    expect(leer('¿Qué tengo que pagar esta semana?').pregunta).toBe('agenda');
    expect(leer('cuánto he gastado en comida?').pregunta).toBe('analisis');
  });

  it('"Un ingreso" que se repite es el ingreso fijo; el que ya llegó, no', () => {
    expect(uno('me pagan el sueldo de 3 millones cada mes el 30', { tipo: 'ingreso' }).tipo).toBe('ingreso-fijo');
    expect(uno('me llegó el sueldo, 3 millones', { tipo: 'ingreso' }).tipo).toBe('ingreso');
    expect(uno('Sueldo 3 millones', { tipo: 'ingreso' }).tipo).toBe('ingreso');
  });

  it('la categoría que la persona puso la última vez gana a la de la palabra', () => {
    expect(uno('Almuerzo 22 mil', { categoriaDeSiempre: () => 'Familia' }).categoria).toBe('Familia');
  });
});

describe('leerColilla', () => {
  const COLILLA = `TEXTILES DEL VALLE S.A.S. NIT 900.123.456-7
DESPRENDIBLE DE NOMINA
Periodo 01/12/2026 al 30/12/2026
Fecha de pago 21/12/2026
SUELDO BASICO 30 4.400.000
TOTAL DEVENGADO $4.565.217
TOTAL DEDUCCIONES 365.217
NETO A PAGAR $ 4.200.000`;

  it('anota lo que llegó a la mano, no lo ganado', () => {
    expect(leerColilla({ texto: COLILLA, hoy: '2026-12-22' })).toMatchObject({ nombre: 'Sueldo', monto: 4200000, ganaste: 4565217, descuentos: 365217, fecha: '2026-12-21' });
  });
  it('una factura no es una colilla', () => {
    expect(leerColilla({ texto: 'MERCADO LA ESQUINA\nTOTAL $92.400', hoy: '2026-12-22' })).toBeNull();
  });
});

describe('entender: el servicio por su nombre corto (ADR 291)', () => {
  it.each([
    ['Win+ 40 mil', { tipo: 'gasto', nombre: 'Win+ Fútbol', categoria: 'Entretenimiento', monto: 40000 }],
    ['pagué prime 25 mil', { tipo: 'gasto', nombre: 'Prime Video', categoria: 'Entretenimiento' }],
    ['Prime, 25 mil cada mes', { tipo: 'fijos', nombre: 'Prime Video', marca: 'primevideo', categoria: 'Streaming' }],
    ['Max, 40 mil cada mes', { tipo: 'fijos', nombre: 'HBO Max', marca: 'hbomax', categoria: 'Streaming' }],
    ['Smart, 90 mil cada mes', { tipo: 'fijos', nombre: 'Smart Fit', marca: 'smartfit', categoria: 'Gimnasio' }],
  ])('%s', (frase, espera) => { expect(uno(frase)).toMatchObject(espera); });

  it('lo que puede ser otra cosa no cambia', () => {
    expect(uno('Max 40 mil')).toMatchObject({ tipo: 'gasto', nombre: 'Max', categoria: null });
    expect(uno('Compré en Amazon 100 mil')).toMatchObject({ tipo: 'gasto', nombre: 'Amazon', categoria: null });
    expect(uno('La prima, 2 millones')).toMatchObject({ tipo: 'ingreso', nombre: 'Prima' });
  });

  it('la categoría que la persona le puso vale con el nombre corto y con el completo', () => {
    for (const guardado of ['prime', 'Prime Video']) {
      expect(uno('prime 25 mil', { categoriaDeSiempre: n => (String(n).toLowerCase() === guardado.toLowerCase() ? 'Familia' : null) }).categoria).toBe('Familia');
    }
  });
});

describe('entender: pagar la tarjeta no es comprar con ella (BUG-042)', () => {
  const NU = { id: 't1', descripcion: 'Nubank' };
  const VISA = { id: 't2', descripcion: 'Visa Bancolombia' };
  const DEBE = { nu: { id: 't1', label: 'Nubank', tarjeta: true }, visa: { id: 't2', label: 'Visa Bancolombia', tarjeta: true }, credito: { id: 'c1', label: 'Crédito de libre inversión' } };
  const UNA = { tarjetas: [NU], deudas: [DEBE.nu, DEBE.credito] };
  const DOS = { tarjetas: [NU, VISA], deudas: [DEBE.nu, DEBE.visa, DEBE.credito] };
  const NINGUNA = { tarjetas: [], deudas: [DEBE.credito] };

  it.each([
    'Pagué la tarjeta de crédito 250 mil', 'pagué la tarjeta 250 mil', 'pagué 250 mil de mi tarjeta', 'le pagué 250 mil a la tarjeta',
    'pagué el mínimo de la tarjeta 250 mil', 'pagué la cuota de la tarjeta de crédito, 250 mil', 'ayer pagué la tarjeta 250 mil con Nequi',
    'pagué la tarjeta de este mes 250 mil', 'pagué con mi cuenta de ahorros la tarjeta 250 mil', 'cancelé la tarjeta de crédito 250 mil',
    'aboné 250 mil a la tarjeta de crédito', 'pago de la tarjeta, 250 mil', 'Tarjeta de crédito 250 mil', 'pagué la Visa 250 mil', 'pagué la tarjeta Nubank 250 mil',
  ])('"%s" baja lo que se debe', (frase) => {
    expect(uno(frase, UNA)).toMatchObject({ tipo: 'abono', deudaId: 't1', nombre: 'Nubank', monto: 250000 });
  });

  it('con dos tarjetas no elige: pregunta cuál, salvo que se nombre', () => {
    expect(uno('pagué la tarjeta de crédito 250 mil', DOS)).toMatchObject({ tipo: 'abono', deudaId: null, monto: 250000 });
    // El banco es de donde salió el dinero, no la tarjeta.
    expect(uno('pagué la tarjeta desde Bancolombia 250 mil', DOS)).toMatchObject({ tipo: 'abono', deudaId: null });
    expect(uno('pagué la tarjeta Nubank con Bancolombia 250 mil', DOS)).toMatchObject({ tipo: 'abono', deudaId: 't1' });
    expect(uno('pagué la Visa 250 mil', DOS)).toMatchObject({ tipo: 'abono', deudaId: 't2' });
  });

  it.each([
    'pagué el almuerzo con la Nubank 30 mil', 'pagué 30 mil del almuerzo con Nubank', 'almuerzo 30 mil, pagué con la Nubank', 'pagué el almuerzo con tarjeta de crédito 30 mil',
    'pagué el almuerzo con la tarjeta de crédito Nubank 30 mil', 'almuerzo 30 mil tarjeta de crédito', 'tarjeta de crédito, almuerzo 30 mil',
  ])('"%s" es una compra con ella', (frase) => {
    expect(uno(frase, UNA)).toMatchObject({ tipo: 'gasto', nombre: 'Almuerzo', monto: 30000, cuentaId: 'tc:t1' });
  });

  it.each([
    ['pagué la tarjeta de Navidad 5 mil', 'Navidad'], ['pagué la tarjeta profesional 500 mil', 'Profesional'], ['pagué la tarjeta del metro 20 mil', 'Metro'],
    ['pagué la visa americana 700 mil', 'Visa americana'], ['pagué la cuota de manejo de la tarjeta 20 mil', 'Manejo'], ['pagué la tarjeta de crédito de mi mamá 100 mil', 'Mi mamá'],
  ])('"%s" es otra cosa: no toca la tarjeta', (frase, nombre) => {
    expect(uno(frase, UNA)).toMatchObject({ tipo: 'gasto', nombre, cuentaId: 'n' });
  });

  it('sin la tarjeta en Finko, o si no debe nada, es un gasto con su nombre', () => {
    for (const quien of [NINGUNA, { tarjetas: [NU], deudas: [] }]) {
      expect(uno('pagué la tarjeta de crédito 250 mil con Bancolombia', quien)).toMatchObject({ tipo: 'gasto', nombre: 'Tarjeta de crédito', cuentaId: 'b', monto: 250000 });
    }
  });

  it('empezando por un gasto también es un abono; si la persona insistió en que es un gasto, no', () => {
    expect(uno('pagué la tarjeta de crédito 250 mil', { ...UNA, tipo: 'gasto' })).toMatchObject({ tipo: 'abono', deudaId: 't1' });
    expect(uno('pagué la tarjeta de crédito 250 mil', { ...UNA, tipo: 'gasto', firme: true })).toMatchObject({ tipo: 'gasto', nombre: 'Tarjeta de crédito', cuentaId: 'n' });
  });

  it('la cuenta con que se pagó va en el abono; a quién se le pagó no es una cuenta', () => {
    expect(uno('pagué la tarjeta de crédito 250 mil con Nequi', UNA)).toMatchObject({ tipo: 'abono', deudaId: 't1', cuentaId: 'n' });
    expect(uno('pagué la tarjeta desde Bancolombia 250 mil', DOS)).toMatchObject({ tipo: 'abono', deudaId: null, cuentaId: 'b' });
    expect(uno('aboné 250 mil a la Visa Bancolombia', DOS)).toMatchObject({ tipo: 'abono', deudaId: 't2', cuentaId: null });
  });

  it('pagar un crédito con la tarjeta sigue siendo un abono al crédito', () => {
    expect(uno('pagué la cuota del crédito con la Nubank 300 mil', { ...UNA })).toMatchObject({ tipo: 'abono', deudaId: 'c1' });
  });
});

describe('entender: lo que se debe de la tarjeta no es una compra (BUG-054)', () => {
  const NU = { id: 't1', descripcion: 'Nubank' };
  const DEBE = [{ id: 't1', label: 'Nubank', tarjeta: true }, { id: 'c1', label: 'Crédito de libre inversión' }];
  const VISA = { id: 't2', label: 'Visa Bancolombia', tarjeta: true };
  const UNA = { tarjetas: [NU], deudas: DEBE };
  const NINGUNA = { tarjetas: [], deudas: [] };
  const DE_TARJETA = { tipo: 'deudas', deTipo: 'deuda-entidad', categoria: 'Tarjeta de crédito' };

  it.each([
    ['debo 2 millones de la tarjeta de crédito', '', 'Nubank'], ['le debo 2 millones a la tarjeta', '', 'Nubank'],
    ['tengo una deuda de 2 millones en la tarjeta', '', 'Nubank'], ['debo 2 millones con la tarjeta de crédito', '', 'Nubank'],
    ['debo 2 millones en la tarjeta de crédito Davivienda', 'Davivienda', 'Davivienda'], ['debo 2 millones de la Visa', 'Visa', 'Visa'],
  ])('"%s" es una deuda, con o sin tarjeta en Finko', (frase, sinElla, conElla) => {
    expect(uno(frase, NINGUNA)).toMatchObject({ ...DE_TARJETA, nombre: sinElla, monto: 2000000 });
    expect(uno(frase, UNA)).toMatchObject({ ...DE_TARJETA, nombre: conElla, monto: 2000000 });
  });

  it('con dos tarjetas dice cuál solo si se nombró', () => {
    const DOS = { tarjetas: [NU, { id: 't2', descripcion: 'Visa Bancolombia' }], deudas: [...DEBE, VISA] };
    expect(uno('debo 2 millones de la tarjeta de crédito', DOS)).toMatchObject({ ...DE_TARJETA, nombre: '' });
    expect(uno('debo 900 mil de la Visa', DOS)).toMatchObject({ ...DE_TARJETA, nombre: 'Visa Bancolombia', monto: 900000 });
  });

  it.each(['me aprobaron una tarjeta de crédito de 2 millones', 'saqué una tarjeta de crédito con cupo de 3 millones', 'me dieron una tarjeta de crédito de 2 millones'])(
    '"%s": lo que presta todavía no se debe', (frase) => {
      for (const quien of [NINGUNA, UNA]) expect(uno(frase, quien)).toMatchObject({ ...DE_TARJETA, monto: null, cuota: null });
    });

  it('lo que se le debe a alguien es de esa persona', () => {
    for (const frase of ['le debo a mi mamá 200 mil de la tarjeta de crédito', 'le debo 200 mil a mi mamá de la tarjeta']) {
      expect(uno(frase, UNA)).toMatchObject({ tipo: 'deudas', deTipo: 'deuda-personal', nombre: 'Mamá', monto: 200000 });
    }
    expect(uno('debo 5 mil de la tarjeta de Navidad', UNA)).toMatchObject({ tipo: 'deudas', deTipo: 'deuda-personal' });
  });

  it('lo comprado con ella sigue subiendo la tarjeta; sin ninguna en Finko, se debe', () => {
    expect(uno('compré un televisor de 900 mil con la tarjeta de crédito', UNA)).toMatchObject({ tipo: 'gasto', cuentaId: 'tc:t1', monto: 900000 });
    expect(uno('debo 300 mil de un televisor a 12 cuotas con la tarjeta', UNA)).toMatchObject({ tipo: 'gasto', cuentaId: 'tc:t1' });
    expect(uno('debo 300 mil de un televisor a 12 cuotas con la tarjeta', NINGUNA)).toMatchObject({ tipo: 'deudas', categoria: 'Compra a cuotas', monto: 300000, cuotas: 12 });
    expect(uno('saqué 200 mil del cajero', UNA)).toMatchObject({ tipo: 'transferir', monto: 200000 });
  });

  it('sacar dinero de un cajero no es un gasto, lo diga ella o el banco (BUG-051)', () => {
    for (const [frase, dice] of [
      ['retiré 200 mil del cajero de Bancolombia', { cuentaId: 'b' }], ['fui al cajero y saqué 100 mil', { cuentaId: null }],
      ['retiro cajero 200 mil Bancolombia', { cuentaId: 'b' }], ['retiro de 200.000 de Nequi', { cuentaId: 'n' }], ['retiro en efectivo 90 mil', { cuentaId: null }], ['Nequi: Sacaste $50.000 de un cajero', { cuentaId: 'n', monto: 50000 }],
      ['Bancolombia: Retiraste $200.000 en ALKOSTO', { cuentaId: 'b', monto: 200000 }],
      // "En efectivo" es como lo recibió, no de dónde salió.
      ['saqué 80 mil en efectivo', { cuentaId: null }], ['saqué 80 mil en efectivo de Bancolombia', { cuentaId: 'b' }],
      ['ayer saqué 100 mil del cajero', { fecha: '2026-12-21' }],
    ]) expect(uno(frase), frase).toMatchObject({ tipo: 'transferir', retiro: true, destinoId: null, nombre: 'Retiro en efectivo', ...dice });
  });

  it('sacar un documento o unas copias es un gasto; sacar dinero, no, lo diga una persona o varias (BUG-064)', () => {
    for (const frase of ['saqué fotocopias 5 mil', 'saqué la cédula 60 mil', 'saqué el pase 300 mil', 'saqué un tiquete 200 mil', 'saqué cita médica 40 mil'])
      expect(uno(frase).tipo, frase).toBe('gasto');
    for (const frase of ['sacamos 100 mil del cajero', 'saqué el dinero, 100 mil', 'retiré los 100 mil de Nequi', 'saqué unos 100 mil', 'saqué cien mil pesos'])
      expect(uno(frase), frase).toMatchObject({ tipo: 'transferir', retiro: true, monto: 100000 });
  });

  it('si dice a dónde lo pasó, llega ahí', () => {
    expect(uno('saqué 100 mil de Bancolombia y los pasé a Nequi')).toMatchObject({ tipo: 'transferir', retiro: false, cuentaId: 'b', destinoId: 'n' });
  });

  it('sacar del fondo baja el fondo: no es un retiro del cajero ni un gasto (BUG-064)', () => {
    for (const frase of ['saqué 100 mil del fondo', 'Ayer saqué 100 mil del fondo', 'retiré 100 mil del fondo de emergencia', 'tomé 100 mil de mi fondo', 'usé 100 mil del fondo', 'sacamos 100 mil del fondo', 'voy a sacar 100 mil del fondo'])
      expect(uno(frase), frase).toMatchObject({ tipo: 'fondo-sacar', monto: 100000, nombre: 'Fondo de emergencia' });
    expect(uno('Ayer saqué 100 mil del fondo').fecha).toBe('2026-12-21');
    expect(uno('Ayer guardé 100 mil en el fondo')).toMatchObject({ tipo: 'fondo', fecha: '2026-12-21' });
  });

  it('lo que nombra el fondo y no es sacar de él sigue como estaba (BUG-064)', () => {
    for (const [frase, tipo] of [
      ['guardé 100 mil en el fondo', 'fondo'], ['usé 100 mil del fondo para el arreglo del carro', 'gasto'], ['pagué 100 mil del fondo de empleados', 'gasto'],
      ['saqué 100 mil del cajero para el fondo', 'transferir'], ['saqué 100 mil del fondo de pensiones', 'transferir'],
    ]) expect(uno(frase).tipo, frase).toBe(tipo);
  });

  it('un retiro espiritual, lo que cobró el cajero y lo pagado en El Retiro son gastos', () => {
    for (const frase of ['retiro espiritual 200 mil', 'retiro espiritual 200 mil en efectivo', 'retiro de 3 días 400 mil', 'comisión por retiro en cajero 7.200', 'pagué 50 mil en El Retiro en efectivo', 'almuerzo en El Retiro 40 mil']) {
      expect(uno(frase).tipo, frase).toBe('gasto');
    }
  });

  it('abonar a una tarjeta que no está en Finko pregunta a cuál deuda: no baja el "Crédito"', () => {
    expect(uno('aboné 250 mil a la tarjeta de crédito', { tarjetas: [], deudas: [DEBE[1]] })).toMatchObject({ tipo: 'abono', deudaId: null });
  });
});

describe('entender: la cuenta y la tarjeta del mismo banco (BUG-053)', () => {
  const VISA = { id: 't2', descripcion: 'Visa Bancolombia' };
  const NU = { id: 't1', descripcion: 'Nubank' };

  it.each(['almuerzo 30 mil con Bancolombia', 'almuerzo 30 mil con mi Bancolombia', 'almuerzo 30 mil desde Bancolombia', 'almuerzo 30 mil con la cuenta de Bancolombia', 'almuerzo 30 mil con la tarjeta débito Bancolombia'])(
    '"%s" sale de la cuenta', (frase) => {
      expect(uno(frase, { tarjetas: [VISA] })).toMatchObject({ tipo: 'gasto', cuentaId: 'b', cuotas: null });
      expect(uno(frase, { tarjetas: [NU, VISA] })).toMatchObject({ tipo: 'gasto', cuentaId: 'b' });
    });

  it.each(['almuerzo 30 mil con la Bancolombia', 'almuerzo 30 mil con la de Bancolombia', 'almuerzo 30 mil con la tarjeta Bancolombia', 'almuerzo 30 mil a 3 cuotas con Bancolombia', 'almuerzo 30 mil con la Visa'])(
    '"%s" va con la tarjeta', (frase) => {
      expect(uno(frase, { tarjetas: [VISA] })).toMatchObject({ tipo: 'gasto', cuentaId: 'tc:t2' });
      expect(uno(frase, { tarjetas: [NU, VISA] })).toMatchObject({ tipo: 'gasto', cuentaId: 'tc:t2' });
    });

  it('la tarjeta de otro banco no paga: "la tarjeta Bancolombia" no es la de Nubank', () => {
    expect(uno('almuerzo 30 mil con la tarjeta Bancolombia', { tarjetas: [NU] })).toMatchObject({ tipo: 'gasto', cuentaId: 'b' });
    expect(uno('almuerzo 30 mil con la tarjeta Nu', { tarjetas: [NU, VISA] })).toMatchObject({ tipo: 'gasto', cuentaId: 'tc:t1' });
  });

  it('la tarjeta débito no es la de crédito', () => {
    expect(uno('almuerzo 30 mil con la tarjeta débito', { tarjetas: [VISA] })).toMatchObject({ tipo: 'gasto', cuentaId: 'n' });
  });
});

describe('entender: Nu y Nubank son el mismo banco (BUG-058)', () => {
  const CON_NU = [...CUENTAS, { id: 'nu', nombre: 'Nu', banco: 'Nubank', saldo: 1e6 }];
  const VISA = { id: 't2', descripcion: 'Visa Bancolombia' };
  const deuda = t => ({ id: t.id, label: t.descripcion, tarjeta: true });
  const con = (nombre, ...otras) => {
    const tarjetas = [{ id: 't1', descripcion: nombre }, ...otras];
    return { cuentas: CON_NU, tarjetas, deudas: [...tarjetas.map(deuda), { id: 'c1', label: 'Crédito de libre inversión' }] };
  };

  describe.each(['Nubank', 'Nu', 'Tarjeta Nu'])('con la tarjeta guardada como "%s"', (nombre) => {
    it.each(['Pagué la tarjeta Nu, 150 mil', 'Pagué la tarjeta de crédito de Nu 150 mil', 'Pagué la tarjeta Nubank 150 mil', 'Pagué la tarjeta nu bank 150 mil', 'Pagué la Nu 150 mil',
      'Pagué la cuota de la tarjeta Nu 150 mil', 'Aboné 150 mil a la tarjeta Nu', 'Aboné 150 mil a Nu', 'Le pagué 150 mil a Nu',
      'Consigné 150 mil a la tarjeta Nu', 'Pagué lo de la tarjeta Nu 150 mil', 'Pagué 150 mil del mínimo de la Nu'])('"%s" es un abono a ella', (frase) => {
      for (const d of [con(nombre), con(nombre, VISA)]) expect(uno(frase, d)).toMatchObject({ tipo: 'abono', deudaId: 't1', monto: 150000, cuentaId: null });
    });

    it.each(['Debo 2 millones de la tarjeta Nu', 'Debo 2 millones de la tarjeta de crédito Nubank', 'Tengo una deuda de 2 millones en la tarjeta Nu'])('"%s" es la deuda, no una compra con ella', (frase) => {
      expect(uno(frase, con(nombre))).toMatchObject({ tipo: 'deudas', categoria: 'Tarjeta de crédito', nombre, monto: 2000000 });
    });

    it('comprar "con la Nu" es la tarjeta y "con Nu", la cuenta', () => {
      for (const d of [con(nombre), con(nombre, VISA)]) {
        expect(uno('Almuerzo 30 mil con la Nu', d)).toMatchObject({ tipo: 'gasto', nombre: 'Almuerzo', cuentaId: 'tc:t1' });
        expect(uno('Almuerzo 30 mil con nu bank', d)).toMatchObject({ tipo: 'gasto', nombre: 'Almuerzo', cuentaId: 'nu' });
      }
    });

    it.each(['Pagué el almuerzo 30 mil, Nu', 'Pagué el almuerzo en Nu 30 mil', 'Pagué 30 mil del almuerzo por Nubank', 'Pagué el almuerzo con la tarjeta débito Nu 30 mil'])('"%s" no baja la deuda: el banco dice con qué se pagó', (frase) => {
      expect(uno(frase, con(nombre))).toMatchObject({ tipo: 'gasto', categoria: 'Restaurantes', cuentaId: 'nu' });
    });
  });

  it('lo mismo con cualquier banco: "Pagué el arriendo 800 mil Bancolombia" no abona a su tarjeta', () => {
    const d = { cuentas: CON_NU, tarjetas: [VISA], deudas: [deuda(VISA)] };
    expect(uno('Pagué el arriendo 800 mil Bancolombia', d)).toMatchObject({ tipo: 'gasto', nombre: 'Arriendo', cuentaId: 'b' });
    expect(uno('Pagué Bancolombia 150 mil', d)).toMatchObject({ tipo: 'abono', deudaId: 't2' });
  });

  it('sin el banco, "tarjeta" no nombra a otra: el almuerzo no abona a la Éxito', () => {
    const EXITO = { id: 't3', descripcion: 'Tarjeta Éxito' };
    expect(uno('Pagué el almuerzo 30 mil, la tarjeta Bancolombia', { tarjetas: [VISA, EXITO], deudas: [deuda(VISA), deuda(EXITO)] })).toMatchObject({ tipo: 'gasto', cuentaId: 'tc:t2' });
  });

  it('la tarjeta de un banco pagada desde otro sale de donde se dijo', () => {
    expect(uno('Pagué la tarjeta Nu 150 mil con Bancolombia', con('Nubank'))).toMatchObject({ tipo: 'abono', deudaId: 't1', cuentaId: 'b' });
    expect(uno('Pagué la tarjeta Nu con la tarjeta débito Bancolombia 150 mil', con('Nubank', VISA))).toMatchObject({ tipo: 'abono', deudaId: 't1', cuentaId: 'b' });
    expect(uno('Pagué la tarjeta Bancolombia 150 mil con Nu', con('Nubank'))).toMatchObject({ tipo: 'gasto', nombre: 'Tarjeta de crédito', cuentaId: 'nu' });
  });

  it('sin tarjeta en Finko, lo que se debe es de Nubank', () => {
    expect(uno('Debo 2 millones de la tarjeta Nu', { tarjetas: [], deudas: [] })).toMatchObject({ tipo: 'deudas', deTipo: 'deuda-entidad', nombre: 'Nubank', categoria: 'Tarjeta de crédito' });
  });
});

describe('entender: el banco con que se pagó no es el fijo que se pagó (BUG-059)', () => {
  const fijo = label => ({ id: label, label, monto: 50000, pendiente: true, marca: null, categoria: null });
  const con = (...nombres) => ({ fijos: nombres.map(fijo), deudas: [], cuentaDeSiempre: () => null });

  it.each([
    ['Mercado 50 mil con Bancolombia', 'Seguro Bancolombia', 'b'], ['Mercado 50 mil, Bancolombia', 'Seguro Bancolombia', 'b'],
    ['Pagué el mercado 50 mil con Bancolombia', 'Seguro Bancolombia', 'b'], ['Pagué el mercado 50 mil desde Bancolombia', 'Bancolombia', 'b'],
    ['Mercado 50 mil con la tarjeta Bancolombia', 'Cuota de manejo Bancolombia', 'b'], ['Mercado 50 mil con Nequi', 'Cuota de manejo Nequi', 'n'],
    ['Pagué el mercado 50 mil por Nequi', 'Cuota de manejo Nequi', 'n'], ['Mercado 50 mil en efectivo', 'Arriendo en efectivo', 'e'],
    ['En efectivo pagué 50 mil de mercado', 'Arriendo en efectivo', 'e'],
  ])('"%s" es un gasto, aunque "%s" esté en Fijos', (frase, nombre, cuentaId) => {
    expect(uno(frase, con(nombre))).toMatchObject({ tipo: 'gasto', nombre: 'Mercado', monto: 50000, cuentaId });
  });

  it.each([
    'Pagué el seguro 50 mil con Nequi', 'Pagué el seguro Bancolombia 50 mil', 'Pagué el seguro de Bancolombia 50 mil', 'Le pagué 50 mil a Bancolombia', 'Pagué Bancolombia 50 mil', 'Seguro Bancolombia 50 mil',
  ])('"%s" sí paga el "Seguro Bancolombia"', (frase) => {
    expect(uno(frase, con('Seguro Bancolombia', 'Arriendo'))).toMatchObject({ tipo: 'pago-fijo', fijoId: 'Seguro Bancolombia' });
  });

  it('entre dos parecidos, el banco dice cuál; sin él, se pregunta', () => {
    const DOS = con('Cuota de manejo Bancolombia', 'Cuota de manejo Davivienda');
    expect(uno('Pagué la cuota de manejo de Davivienda 20 mil', DOS)).toMatchObject({ tipo: 'pago-fijo', fijoId: 'Cuota de manejo Davivienda' });
    expect(uno('Pagué la cuota de manejo 20 mil con Nequi', DOS)).toMatchObject({ tipo: 'pago-fijo', fijoId: null, cuales: DOS.fijos.map(f => f.id) });
    const CARROS = ['Carro Davivienda', 'Carro Bancolombia'].map(label => ({ id: label, label }));
    expect(uno('Pagué el carro 800 mil Bancolombia', { deudas: CARROS })).toMatchObject({ tipo: 'abono', deudaId: 'Carro Bancolombia' });
  });

  it('"con" gana a "de": el seguro de Bancolombia con Nequi sale de Nequi', () => {
    expect(uno('Pagué el seguro de Bancolombia 50 mil con Nequi', con('Seguro Bancolombia'))).toMatchObject({ tipo: 'pago-fijo', cuentaId: 'n' });
    expect(uno('Pagué el seguro de Bancolombia 50 mil con Nequi', con())).toMatchObject({ tipo: 'gasto', cuentaId: 'n' });
    expect(uno('Seguro de Bancolombia, 50 mil cada mes con Nequi', con())).toMatchObject({ tipo: 'fijos', cuentaId: 'n' });
    expect(uno('Me llegaron 200 mil a Nequi por Bancolombia', con())).toMatchObject({ tipo: 'ingreso', cuentaId: 'n' });
  });

  it('con quién se pagó sí lo nombra: "clases con Andrea"', () => {
    expect(uno('Pagué las clases con Andrea 50 mil', con('Inglés Andrea'))).toMatchObject({ tipo: 'pago-fijo', fijoId: 'Inglés Andrea' });
  });
});

describe('entender: Mercado Pago y PayPal también son una cuenta (ADR 315)', () => {
  const CON = [...CUENTAS, { id: 'mp', nombre: 'Mercado Pago', banco: 'Mercado Pago', saldo: 1e6 }, { id: 'pp', nombre: 'PayPal', banco: 'PayPal', saldo: 1e6 }];

  it.each([['Almuerzo 30 mil con Mercado Pago', 'mp', 'Almuerzo'], ['Hosting 40 mil con PayPal', 'pp', 'Hosting'], ['Café 8 mil desde mi Mercado Pago', 'mp', 'Café']])('"%s" sale de esa cuenta', (frase, cuentaId, nombre) => {
    expect(uno(frase, { cuentas: CON })).toMatchObject({ tipo: 'gasto', cuentaId, nombre });
  });

  it('sin tener la cuenta, lo dice', () => {
    expect(uno('Almuerzo 30 mil con Mercado Pago')).toMatchObject({ tipo: 'gasto', bancoNuevo: 'Mercado Pago', nombre: 'Almuerzo', monto: 30000 });
  });

  it('"en el mercado pagó 50 mil" y "PayPal 40 mil" no son la cuenta: conservan su nombre', () => {
    expect(uno('Mi mamá en el mercado pagó 50 mil').bancoNuevo).toBeNull();
    expect(uno('PayPal 40 mil')).toMatchObject({ nombre: 'PayPal', bancoNuevo: null });
  });
});
