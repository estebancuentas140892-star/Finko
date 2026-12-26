/**
 * El extracto del banco (ADR 264): leer los movimientos de las filas del PDF,
 * saber si cuadran con los saldos, nombrarlos y no repetir lo ya anotado.
 * Todos los datos son inventados.
 */
import { describe, it, expect } from 'vitest';
import {
  leerExtracto, valorDelExtracto, nombreYClase, categoriaDelMovimiento,
  yaAnotados, vieneMarcado, cuentaDelExtracto, registrosDelExtracto,
} from '../../modules/dominio/documentos/extracto.js';
import { filasDeTextoPdf, lineasDeTextoPdf } from '../../modules/dominio/documentos/motor.js';
import { htmlExtracto, textoAgregarExtracto } from '../../modules/dominio/documentos/view.js';
import { planDeshacer } from '../../modules/infra/deshacer.js';
import { efectoEnCuenta, movimientosDesdeIngresosPuntuales } from '../../modules/dominio/movimientos/logic.js';

/** Una fila de movimiento como la arma pdf.js: un trozo por celda, con su x. */
const mov = (fecha, codigo, detalle, valor, saldo, extra = {}) => [
  ...(extra.antes ? [{ texto: extra.antes, x: 18 }] : []),
  { texto: fecha, x: 59 },
  { texto: codigo, x: 88 },
  { texto: detalle, x: 109 },
  { texto: 'Medellin', x: 260 },
  { texto: 'Term. Centro', x: 330 },
  { texto: '000000', x: 419 },
  { texto: valor, x: 480 },
  { texto: saldo, x: 554 },
  ...(extra.despues ? [{ texto: extra.despues, x: 599 }] : []),
];
const sigue = (texto) => [{ texto, x: 109 }];

/** Un extracto de prueba con la forma del de un banco colombiano. */
function extractoDePrueba() {
  return [
    [{ texto: 'Extracto Cuenta Ahorros', x: 476 }],
    [{ texto: 'PERSONA DE PRUEBA', x: 100 }, { texto: 'FECHA EXTRACTO', x: 300 }, { texto: 'Noviembre - Enero 2026', x: 420 }],
    [{ texto: 'Cuenta Número:', x: 300 }, { texto: '001234567', x: 420 }],
    [{ texto: 'Saldo Inicial:', x: 156 }, { texto: '100,000.00', x: 411 }],
    [{ texto: 'Saldo Final:', x: 156 }, { texto: '2,021,500.50', x: 397 }],
    [{ texto: 'Fecha', x: 58 }, { texto: 'Descripción del Movimiento', x: 142 }, { texto: 'Valor', x: 471 }, { texto: 'Saldo', x: 546 }],
    mov('28/11', '0014', 'Compra VIRTUAL en establecimiento PAYU*NETFLIX', '-45,900.00', '54,100.00'),
    sigue('efectuada el 28/11/2025 Tarj # 400000******1111'),
    mov('30/11', '0592', 'Abono dispersion Pago Nomina De Empresa Inventada Sa', '2,000,000.00', '2,054,100.00'),
    [{ texto: 'SUPERINTENDENCIA', x: 15 }],
    mov('15/12', '0054', 'Debito Transfiya 3000000000', '-50,000.00', '2,004,100.00', { antes: 'VIGILADO' }),
    mov('20/12', '0658', 'Pago Automatico Cuota de Credito 9999', '-30,000.00', '1,974,100.00', { despues: '3-4' }),
    [{ texto: 'Notificar cualquier reparo a la Revisoría Fiscal de este banco inventado en su oficina principal', x: 43 }],
    [{ texto: 'Extracto Cuenta Ahorros', x: 476 }],
    mov('02/01', '0386', 'Cargo Transferencia QR Comercios PANADERIA LA ESQUINA MEDELLIN', '-12,600.00', '1,961,500.00'),
    sigue('realizada el 02/01/2026'),
    mov('05/01', '0060', 'Abono Transferencia por canal electronico el', '60,000.00', '2,021,500.00'),
    sigue('05/01/2026 desde 00012345678 PEREZ GOMEZ,ANA'),
    mov('31/01', 'GT01', 'Intereses ganados', '0.50', '2,021,500.50'),
    [{ texto: 'Te recordamos que contamos con la Defensoría del Consumidor Financiero de lunes a viernes', x: 34 }],
    [{ texto: 'bancodebogota.com.co', x: 34 }],
  ];
}

describe('valorDelExtracto', () => {
  it('lee los valores como los escriben los bancos', () => {
    expect(valorDelExtracto('1,269,002.46')).toBe(1269002.46);
    expect(valorDelExtracto('-85,369.00')).toBe(-85369);
    expect(valorDelExtracto('1.269.002,46')).toBe(1269002.46);
    expect(valorDelExtracto('85.369,00-')).toBe(-85369);
    expect(valorDelExtracto('$ 45.900')).toBe(45900);
    expect(valorDelExtracto('1.00')).toBe(1);
  });

  it('no confunde un código ni un documento con un valor', () => {
    expect(valorDelExtracto('0658')).toBeNull();
    expect(valorDelExtracto('006285')).toBeNull();
    expect(valorDelExtracto('3-4')).toBeNull();
    expect(valorDelExtracto('15/10')).toBeNull();
  });
});

describe('leerExtracto', () => {
  const e = leerExtracto(extractoDePrueba(), { hoy: '2026-02-10' });

  it('reconoce el extracto, su banco, su cuenta y sus fechas', () => {
    expect(e).not.toBeNull();
    expect(e.banco).toBe('Banco de Bogotá');
    expect(e.cuenta).toBe('4567');
    expect(e.movimientos).toHaveLength(7);
    // Noviembre y diciembre son del año anterior al de enero.
    expect(e.desde).toBe('2025-11-28');
    expect(e.hasta).toBe('2026-01-31');
  });

  it('lo comprado con Mercado Pago o PayPal no cambia de qué banco es (ADR 315)', () => {
    const filas = extractoDePrueba().map(fila => fila.map(t => ({ ...t, texto: t.texto.replace('PAYU*NETFLIX', 'MERCADOPAGO*TIENDA PAYPAL MERCADO PAGO PAYPAL') })));
    expect(leerExtracto(filas, { hoy: '2026-02-10' }).banco).toBe('Banco de Bogotá');
  });

  it('cuadra cuando cada saldo da con su valor y con el saldo final', () => {
    expect(e.cuadra).toBe(true);
    expect(e.saldoInicial).toBe(100000);
    expect(e.saldoFinal).toBe(2021500.5);
  });

  it('une el detalle que sigue abajo y deja por fuera el margen y el pie', () => {
    expect(e.movimientos[0].detalle).toMatch(/efectuada el 28\/11\/2025/);
    expect(e.movimientos[1].detalle).not.toMatch(/SUPERINTENDENCIA/);
    expect(e.movimientos[3].detalle).not.toMatch(/Notificar/);
  });

  it('nombra cada movimiento y dice de qué clase es', () => {
    const resumen = e.movimientos.map(m => [m.nombre, m.sentido, m.clase, m.monto]);
    expect(resumen).toEqual([
      ['Netflix', 'sale', 'compra', 45900],
      ['Nómina de Empresa Inventada Sa', 'entra', 'ingreso', 2000000],
      ['Transfiya a 3000000000', 'sale', 'transferencia', 50000],
      ['Pago Automatico Cuota De Credito 9999', 'sale', 'deuda', 30000],
      ['Panaderia La Esquina', 'sale', 'compra', 12600],
      ['De Perez Gomez Ana', 'entra', 'ingreso', 60000],
      ['Intereses de tu cuenta', 'entra', 'ingreso', 1],
    ]);
    expect(e.movimientos[0].categoria).toBe('Entretenimiento');
    expect(e.movimientos[1].categoria).toBe('Salario');
  });

  it('no cuadra si un saldo no da con su valor', () => {
    const filas = extractoDePrueba();
    filas[6] = mov('28/11', '0014', 'Compra en establecimiento EXITO', '-45,000.00', '54,100.00');
    expect(leerExtracto(filas, { hoy: '2026-02-10' }).cuadra).toBe(false);
  });

  it('saca el sentido de los saldos cuando el valor no trae signo, y ordena del más viejo al más nuevo', () => {
    const fila = (fecha, detalle, debito, credito, saldo) => [
      { texto: fecha, x: 40 }, { texto: detalle, x: 100 }, { texto: debito, x: 380 }, { texto: credito, x: 450 }, { texto: saldo, x: 520 },
    ];
    const filas = [
      [{ texto: 'Movimientos de tu cuenta', x: 40 }],
      [{ texto: 'Fecha', x: 40 }, { texto: 'Concepto', x: 100 }, { texto: 'Débito', x: 380 }, { texto: 'Crédito', x: 450 }, { texto: 'Saldo', x: 520 }],
      fila('2025-03-12', 'PAGO PSE EMPRESA DE ENERGIA', '120.000,00', '0,00', '880.000,00'),
      fila('2025-03-10', 'ABONO NOMINA DE OTRA EMPRESA', '0,00', '900.000,00', '1.000.000,00'),
      fila('2025-03-02', 'COMPRA EN D1 LA CASA', '20.000,00', '0,00', '100.000,00'),
    ];
    const r = leerExtracto(filas, { hoy: '2025-04-01' });
    expect(r.movimientos.map(m => [m.fecha, m.sentido, m.monto])).toEqual([
      ['2025-03-02', 'sale', 20000],
      ['2025-03-10', 'entra', 900000],
      ['2025-03-12', 'sale', 120000],
    ]);
    expect(r.cuadra).toBe(true);
    expect(r.movimientos[0].categoria).toBe('Mercado');
  });

  it('un recibo no es un extracto', () => {
    const recibo = [
      [{ texto: 'TIENDA DE PRUEBA', x: 40 }],
      [{ texto: '15/10/2025', x: 40 }, { texto: 'Pan', x: 100 }, { texto: '5.000', x: 300 }],
      [{ texto: 'TOTAL', x: 40 }, { texto: '5.000', x: 300 }],
    ];
    expect(leerExtracto(recibo, { hoy: '2026-01-01' })).toBeNull();
    expect(leerExtracto([], {})).toBeNull();
  });
});

describe('nombreYClase y categoriaDelMovimiento', () => {
  it('separa los costos del banco, el ahorro y lo que entró sin nombre', () => {
    expect(nombreYClase('Cobro cuota de manejo tarjeta debito', 'sale').clase).toBe('costo');
    expect(nombreYClase('Cargo Automatico Ahorro Programado', 'sale').clase).toBe('ahorro');
    expect(nombreYClase('Abono Transfiya por devolucion', 'entra').nombre).toBe('Devolución');
  });

  it('usa la categoría que la persona ya le dio a ese comercio', () => {
    const gastos = [{ nota: 'Panaderia La Esquina', categoria: 'Antojos', fecha: '2025-12-01' }];
    expect(categoriaDelMovimiento('Panaderia La Esquina', 'compra', gastos)).toBe('Antojos');
    expect(categoriaDelMovimiento('Algo raro', 'compra', [])).toBe('Otros');
    expect(categoriaDelMovimiento('Transfiya a 300', 'transferencia', [])).toBe('Otros');
  });
});

describe('lo que ya está anotado y lo que viene marcado', () => {
  const e = leerExtracto(extractoDePrueba(), { hoy: '2026-02-10' });

  it('empareja por valor a un día o menos, una vez por registro', () => {
    const ya = yaAnotados(e.movimientos, {
      gastos: [{ monto: 45900, fecha: '2025-11-29' }, { monto: 12600, fecha: '2026-01-10' }],
      ingresosPuntuales: [{ monto: 2000000, fecha: '2025-11-30' }],
    });
    expect([...ya].sort()).toEqual([0, 1]);
  });

  it('marca compras, costos e ingresos que faltan; no cuotas, transferencias ni ahorro', () => {
    const ya = new Set([0]);
    const marcados = e.movimientos.filter(m => vieneMarcado(m, ya)).map(m => m.n);
    expect(marcados).toEqual([1, 4, 5, 6]);
  });

  it('la cuenta es la única activa de ese banco', () => {
    const cuentas = [{ id: 'a', banco: 'Banco de Bogotá' }, { id: 'b', banco: 'Nequi' }, { id: 'c', banco: 'Banco de Bogotá', activa: false }];
    expect(cuentaDelExtracto(e, cuentas)).toBe('a');
    expect(cuentaDelExtracto(e, [...cuentas, { id: 'd', banco: 'Banco de Bogotá' }])).toBeNull();
  });

  it('lo que se guarda no mueve el saldo; sin cuenta, lo que entró no se guarda', () => {
    const [compra, nomina] = e.movimientos;
    const r = registrosDelExtracto([compra, nomina], 'a');
    expect(r.gastos).toEqual([{ fecha: '2025-11-28', monto: 45900, categoria: 'Entretenimiento', cuentaId: 'a', nota: 'Netflix', sinEfectoSaldo: true }]);
    expect(r.ingresos).toEqual([{ descripcion: 'Nómina de Empresa Inventada Sa', monto: 2000000, categoria: 'Salario', cuentaId: 'a', fecha: '2025-11-30', sinEfectoSaldo: true }]);
    expect(registrosDelExtracto([compra, nomina], null).ingresos).toEqual([]);
  });
});

describe('el ingreso del extracto no toca el saldo', () => {
  const ingreso = { id: 'i1', descripcion: 'Nómina', monto: 500000, cuentaId: 'c1', fecha: '2025-11-30', sinEfectoSaldo: true };

  it('deshacerlo no le resta a la cuenta', () => {
    const plan = planDeshacer({ ingresosPuntuales: [ingreso], cuentas: [{ id: 'c1', saldo: 0 }] }, 'i1');
    expect(plan.ok).toBe(true);
    expect(plan.cuentas).toEqual({});
  });

  it('no cuenta en lo que las filas dicen de la cuenta', () => {
    const movs = movimientosDesdeIngresosPuntuales([ingreso, { ...ingreso, id: 'i2', sinEfectoSaldo: undefined }]);
    expect(efectoEnCuenta(movs, 'c1')).toBe(500000);
  });
});

describe('filasDeTextoPdf', () => {
  it('agrupa los trozos por altura y conserva su x', () => {
    const items = [
      { str: '-45,900.00', transform: [1, 0, 0, 8, 480, 600], height: 8 },
      { str: '28/11', transform: [1, 0, 0, 8, 59, 600], height: 8 },
      { str: 'efectuada el', transform: [1, 0, 0, 8, 109, 592], height: 8 },
    ];
    expect(filasDeTextoPdf(items)).toEqual([
      [{ texto: '28/11', x: 59 }, { texto: '-45,900.00', x: 480 }],
      [{ texto: 'efectuada el', x: 109 }],
    ]);
    expect(lineasDeTextoPdf(items)).toEqual(['28/11 -45,900.00', 'efectuada el']);
  });
});

describe('htmlExtracto', () => {
  const e = leerExtracto(extractoDePrueba(), { hoy: '2026-02-10' });
  const pintar = (extra = {}) => {
    const d = document.createElement('div');
    d.innerHTML = htmlExtracto({ extracto: e, ya: new Set([0]), marcados: new Set([1, 4]), cuentas: [{ id: 'a', nombre: 'Ahorros' }], cuentaId: 'a', ...extra });
    return d;
  };

  it('muestra los tres grupos, lo ya anotado y el botón con cuántos van', () => {
    const d = pintar();
    expect(d.querySelectorAll('[data-extracto-mov]')).toHaveLength(7);
    expect(d.querySelectorAll('[data-extracto-mov]:checked')).toHaveLength(2);
    expect(d.querySelector('[data-extracto-grupo="otros"]').textContent).toMatch(/Transfiya/);
    expect(d.querySelector('.extracto__fila--ya').textContent).toMatch(/Ya está en Finko/);
    expect(d.querySelector('[data-extracto-agregar-texto]').textContent).toBe('Agregar 2 movimientos');
    expect(d.querySelector('[data-extracto-cuadra="si"]')).not.toBeNull();
    expect(d.querySelector('[data-extracto-cuenta]').value).toBe('a');
  });

  it('sin cuentas, lo que entró no se puede marcar', () => {
    const d = pintar({ cuentas: [], cuentaId: null });
    expect(d.querySelector('[data-extracto-sin-cuentas]')).not.toBeNull();
    expect(d.querySelector('[data-extracto-mov="1"]').disabled).toBe(true);
  });

  it('el texto del botón', () => {
    expect(textoAgregarExtracto(0)).toBe('Marca lo que quieres agregar');
    expect(textoAgregarExtracto(1)).toBe('Agregar 1 movimiento');
  });
});
