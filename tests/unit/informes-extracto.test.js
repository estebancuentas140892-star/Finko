import { describe, it, expect } from 'vitest';
import { datosDelExtracto, pagosDelMes, CATEGORIA_CARGOS } from '../../modules/dominio/informes/extracto.js';
import { datosDelInforme } from '../../modules/dominio/informes/logic.js';
import { pdfDelInforme } from '../../modules/dominio/informes/pdf.js';
import { crearPdf } from '../../modules/infra/pdf.js';

// ADR 240: el PDF del informe con forma de extracto. Sus cuentas y lo que dibuja.

const latin1 = (bytes) => Array.from(bytes, b => String.fromCharCode(b)).join('');

const CUENTAS = [
  { id: 'b', nombre: 'Bancolombia', saldo: 1_000_000, activa: true },
  { id: 'e', nombre: 'Efectivo', saldo: 50_000, activa: true },
];

const gasto = (id, fecha, monto, extra = {}) => ({
  id, fecha, tipo: 'gasto', descripcion: `Gasto ${id}`, categoria: 'Mercado', monto, direccion: 'egreso', cuentaId: 'b', costoGMF: 0, ...extra,
});
const ingreso = (id, fecha, monto, extra = {}) => ({
  id, fecha, tipo: 'ingreso', descripcion: 'Nómina', monto, direccion: 'ingreso', cuentaId: 'b', ...extra,
});
const traslado = (id, fecha, monto, extra = {}) => ({
  id, fecha, tipo: 'transferencia', descripcion: '', monto, direccion: 'neutro', cuentaOrigenId: 'b', cuentaDestinoId: 'e', costoGMF: 0, comision: 0, ...extra,
});

const datos = (movimientos, extra = {}) => datosDelExtracto({ movimientos, cuentas: CUENTAS, desde: '2026-11-01', hasta: '2026-11-30', ...extra });

describe('datosDelExtracto()', () => {
  it('unas fechas que no sirven devuelven null', () => {
    expect(datos([], { desde: 'noviembre' })).toBeNull();
    expect(datos([], { desde: '2026-12-01' })).toBeNull();
  });

  it('el saldo al empezar es el de hoy menos lo que pasó desde el primer día', () => {
    const d = datos([
      ingreso('i1', '2026-11-15', 300_000),
      gasto('g1', '2026-11-20', 100_000),
      gasto('g2', '2026-12-02', 40_000), // después del mes: no entra, pero cuenta para el saldo
    ]);
    expect(d.final).toBe(1_050_000 + 40_000);
    expect(d.inicial).toBe(1_090_000 - 300_000 + 100_000);
    expect(d.entro).toBe(300_000);
    expect(d.salio).toBe(100_000);
    expect(d.inicial + d.entro - d.salio).toBe(d.final);
    expect(d.filas).toHaveLength(2);
  });

  it('lo de antes del mes no cambia el saldo al empezar', () => {
    const d = datos([gasto('g0', '2026-10-31', 99_000)]);
    expect(d.inicial).toBe(1_050_000);
    expect(d.filas).toHaveLength(0);
  });

  it('las filas van de la más vieja a la más nueva, con el saldo total corrido', () => {
    const d = datos([gasto('g2', '2026-11-10', 50_000), ingreso('i1', '2026-11-03', 200_000)]);
    expect(d.filas.map(f => f.fecha)).toEqual(['2026-11-03', '2026-11-10']);
    expect(d.filas[0].saldo).toBe(d.inicial + 200_000);
    expect(d.filas[1].saldo).toBe(d.final);
  });

  it('un traslado entre tus cuentas no suma como entrada ni salida; su 4x1000 sí sale', () => {
    const d = datos([traslado('t1', '2026-11-05', 100_000, { costoGMF: 400 })]);
    expect(d.entro).toBe(0);
    expect(d.salio).toBe(400);
    expect(d.entreCuentas).toBe(1);
    expect(d.filas[0]).toMatchObject({ entreCuentas: true, salio: 400, descripcion: 'De Bancolombia a Efectivo' });
    expect(d.categorias).toEqual([{ nombre: CATEGORIA_CARGOS, monto: 400 }]);
  });

  it('el 4x1000 de un gasto sale aparte en las categorías y se cuenta en el indicador', () => {
    const d = datos([gasto('g1', '2026-11-05', 100_000, { costoGMF: 400 })]);
    expect(d.salio).toBe(100_400);
    expect(d.gmf).toBe(400);
    expect(d.categorias).toEqual([{ nombre: 'Mercado', monto: 100_000 }, { nombre: CATEGORIA_CARGOS, monto: 400 }]);
  });

  it('lo que se separa para metas sale de las cuentas y se cuenta en su indicador', () => {
    const d = datos([{ id: 'a1', fecha: '2026-11-02', tipo: 'aporte-meta', descripcion: 'Aporte a Viaje', monto: 80_000, direccion: 'neutro', cuentaId: 'b' }]);
    expect(d.salio).toBe(80_000);
    expect(d.aMetas).toBe(80_000);
    expect(d.categorias[0].nombre).toBe('Metas de ahorro');
  });

  it('los pagos a deudas se cuentan sin su 4x1000', () => {
    const d = datos([gasto('g1', '2026-11-05', 200_000, { categoria: 'Deudas', costoGMF: 800 })]);
    expect(d.aDeudas).toBe(200_000);
  });

  it('un gasto sin cuenta no aparece y se cuenta aparte', () => {
    const d = datos([gasto('g1', '2026-11-05', 10_000, { cuentaId: null })]);
    expect(d.filas).toHaveLength(0);
    expect(d.sinCuenta).toBe(1);
    expect(d.salio).toBe(0);
  });

  it('una compra con tarjeta tampoco movió tus saldos (ADR 295 D3)', () => {
    const d = datos([gasto('g1', '2026-11-05', 10_000, { cuentaId: null, compromisoId: 'd1', consumoTC: true })]);
    expect(d.sinCuenta).toBe(1);
    expect(d.salio).toBe(0);
  });

  it('más de siete categorías: el resto se junta en "Otras"', () => {
    const cats = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];
    const d = datos(cats.map((c, i) => gasto(`g${i}`, '2026-11-05', 1000 * (10 - i), { categoria: c })));
    expect(d.categorias).toHaveLength(8);
    expect(d.categorias[7]).toEqual({ nombre: 'Otras', monto: 3000 + 2000 });
  });

  it('el punto más bajo es el día de menor saldo total', () => {
    const d = datos([gasto('g1', '2026-11-04', 900_000), ingreso('i1', '2026-11-15', 1_000_000)]);
    expect(d.bajo.fecha).toBe('2026-11-04');
    expect(d.bajo.saldo).toBe(d.inicial - 900_000);
    expect(d.serie).toHaveLength(30);
  });

  it('una cuenta inactiva sin saldo ni movimientos no entra', () => {
    const cuentas = [...CUENTAS, { id: 'x', nombre: 'Vieja', saldo: 0, activa: false }];
    const d = datos([], { cuentas });
    expect(d.cuentas.map(c => c.id)).toEqual(['b', 'e']);
  });
});

describe('pagosDelMes()', () => {
  const fijo = { id: 'c1', descripcion: 'Arriendo', tipo: 'fijo', monto: 900_000, diaPago: 5, frecuencia: 'mensual', activo: true, fechaCreacion: '2026-01-01' };
  const deuda = { id: 'c2', descripcion: 'Tarjeta', tipo: 'deuda-entidad', cuotaMensual: 150_000, saldoTotal: 600_000, diaPago: 1, frecuencia: 'mensual', activo: true, fechaCreacion: '2026-01-01' };

  it('lista los fijos y las cuotas del mes por fecha', () => {
    expect(pagosDelMes([fijo, deuda], '2026-12')).toEqual([
      { fecha: '2026-12-01', descripcion: 'Tarjeta', tipo: 'Deuda', monto: 150_000 },
      { fecha: '2026-12-05', descripcion: 'Arriendo', tipo: 'Gasto fijo', monto: 900_000 },
    ]);
  });

  it('deja fuera lo inactivo y la deuda ya pagada', () => {
    expect(pagosDelMes([{ ...fijo, activo: false }, { ...deuda, saldoTotal: 0 }], '2026-12')).toEqual([]);
  });

  it('el extracto trae lo del mes siguiente', () => {
    const d = datos([], { compromisos: [fijo], desde: '2026-12-01', hasta: '2026-12-31' });
    expect(d.vienen[0].fecha).toBe('2027-01-05');
  });
});

describe('infra/pdf.js: lo que dibuja el extracto', () => {
  const flujo = (fn) => {
    const pdf = crearPdf();
    pdf.pagina();
    fn(pdf);
    return latin1(pdf.bytes({ fecha: new Date(2026, 11, 18) }));
  };

  it('un rectángulo con radio lleva curvas; sin radio, no', () => {
    expect(flujo(p => p.rect(10, 10, 50, 20, { relleno: '#184e40', radio: 4 }))).toMatch(/ c\n?/);
    expect(flujo(p => p.rect(10, 10, 50, 20, { relleno: '#184e40' }))).not.toMatch(/\d c /);
  });

  it('la línea punteada pone y quita el trazo', () => {
    expect(flujo(p => p.linea(0, 10, 100, 10, { punteada: true }))).toContain('[2 2] 0 d');
  });

  it('la polilínea con base cierra el área de abajo; el círculo son cuatro curvas', () => {
    const area = flujo(p => p.polilinea([[0, 10], [50, 20], [100, 5]], { relleno: '#e9efec', base: 40 }));
    expect(area).toMatch(/ f\b/);
    const circulo = flujo(p => p.circulo(50, 50, 3));
    expect((circulo.match(/ c\b/g) ?? []).length).toBeGreaterThanOrEqual(4);
  });
});

describe('el PDF del informe con forma de extracto', () => {
  it('los movimientos siguen de hoja en hoja con "Pasa a" y "Viene de"', () => {
    const gastos = Array.from({ length: 70 }, (_, i) => ({ id: `g${i}`, descripcion: `Gasto ${i}`, monto: 1000, categoria: 'Mercado', fecha: `2026-11-${String(1 + (i % 28)).padStart(2, '0')}`, cuentaId: 'b' }));
    const d = datosDelInforme({ cuentas: CUENTAS, gastos }, { desde: '2026-11-01', hasta: '2026-11-30', ahora: new Date(2026, 11, 1, 8, 0), hoyISO: '2026-12-01' });
    const s = latin1(pdfDelInforme(d, { nombre: 'Ana' }));
    const paginas = Number(/\/Count (\d+)/.exec(s)[1]);
    expect(paginas).toBeGreaterThanOrEqual(3);
    expect(s).toContain('(Pasa a la p\xE1gina 3)');
    expect(s).toContain('(Viene de la p\xE1gina 2)');
    expect(s).toContain('(Totales del periodo)');
    expect(s).toContain('(Ana)');
  });

  it('el mes en curso dice "Hoy tienes" en vez de "Terminaste con"', () => {
    const d = datosDelInforme({ cuentas: CUENTAS }, { desde: '2026-12-01', hasta: '2026-12-31', ahora: new Date(2026, 11, 18), hoyISO: '2026-12-18' });
    const s = latin1(pdfDelInforme(d));
    expect(s).toContain('(Hoy tienes)');
    expect(s).not.toContain('(Terminaste con)');
  });
});

describe('el periodo en curso (ADR 240 D6)', () => {
  it('llega hasta hoy: lo anotado para después queda fuera', () => {
    const d = datos([gasto('g1', '2026-11-10', 100_000), gasto('g2', '2026-11-25', 30_000)], { hoyISO: '2026-11-20' });
    expect(d.enCurso).toBe(true);
    expect(d.corte).toBe('2026-11-20');
    expect(d.serie).toHaveLength(20);
    expect(d.filas.map(f => f.fecha)).toEqual(['2026-11-10']);
    expect(d.inicial + d.entro - d.salio).toBe(d.final);
    expect(d.final).toBe(1_050_000 + 30_000);
  });

  it('un mes pasado va entero', () => {
    const d = datos([], { hoyISO: '2026-12-05' });
    expect(d.enCurso).toBe(false);
    expect(d.corte).toBe('2026-11-30');
  });
});
