import { describe, it, expect } from 'vitest';
import { datosDelExtracto, pagosDelMes, nombreDelMes, CATEGORIA_CARGOS } from '../../modules/dominio/movimientos/extracto.js';
import { pdfDelExtracto } from '../../modules/dominio/movimientos/extracto-pdf.js';
import {
  nuevoPDF, anchoTexto, recortar, textoWinAnsi, rutaSVGaPDF,
} from '../../modules/infra/pdf-escritor.js';

// MEJ.5 (ADR 235): el extracto del mes y el generador de PDF propio.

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

const datos = (movimientos, extra = {}) => datosDelExtracto({ movimientos, cuentas: CUENTAS, prefijoMes: '2026-11', ...extra });

describe('datosDelExtracto()', () => {
  it('un mes inválido devuelve null', () => {
    expect(datos([], { prefijoMes: '2026-13' })).toBeNull();
    expect(datos([], { prefijoMes: 'noviembre' })).toBeNull();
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

  it('más de siete categorías: el resto se junta en "Otras"', () => {
    const cats = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];
    const d = datos(cats.map((c, i) => gasto(`g${i}`, '2026-11-05', 1000 * (10 - i), { categoria: c })));
    expect(d.categorias).toHaveLength(8);
    expect(d.categorias[7]).toEqual({ nombre: 'Otras', monto: 3000 + 2000 });
  });

  it('el punto más bajo es el día de menor saldo total', () => {
    const d = datos([gasto('g1', '2026-11-04', 900_000), ingreso('i1', '2026-11-15', 1_000_000)]);
    expect(d.bajo.dia).toBe(4);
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
    const d = datos([], { compromisos: [fijo], prefijoMes: '2026-12' });
    expect(d.vienen[0].fecha).toBe('2027-01-05');
  });
});

describe('nombreDelMes()', () => {
  it('escribe el mes en español', () => {
    expect(nombreDelMes('2026-11')).toBe('noviembre de 2026');
    expect(nombreDelMes('x')).toBe('');
  });
});

describe('infra/pdf-escritor.js', () => {
  it('pasa el texto a WinAnsi y escapa los paréntesis', () => {
    expect(textoWinAnsi('Año (ñ) \\')).toBe('A\xF1o \\(\xF1\\) \\\\');
    expect(textoWinAnsi('€ y 😀')).toBe('\x80 y ?');
  });

  it('mide el texto con las métricas de Helvetica', () => {
    expect(anchoTexto('0', 10)).toBeCloseTo(5.56);
    expect(anchoTexto('W', 10, true)).toBeCloseTo(9.44);
  });

  it('recorta con puntos suspensivos lo que no cabe', () => {
    expect(recortar('corto', 100, 9)).toBe('corto');
    const r = recortar('Un texto muy largo que no cabe en el espacio', 60, 9);
    expect(r.endsWith('...')).toBe(true);
    expect(anchoTexto(r, 9)).toBeLessThanOrEqual(60);
  });

  it('convierte una ruta SVG relativa y absoluta a operadores de PDF', () => {
    const ops = rutaSVGaPDF('M10,10l10,0V20H10Z', { x: 0, y: 0, escala: 1, alto: 100 });
    expect(ops.split('\n')).toEqual(['10 90 m', '20 90 l', '20 80 l', '10 80 l', 'h']);
    const curva = rutaSVGaPDF('M0,0c1,1,2,2,3,3s4,4,5,5', { x: 0, y: 0, escala: 1, alto: 0 });
    expect(curva).toContain('1 -1 2 -2 3 -3 c');
    expect(curva).toContain('4 -4 7 -7 8 -8 c');
  });

  it('el archivo tiene cabecera, una tabla de referencias que apunta bien y su final', () => {
    const pdf = nuevoPDF({ titulo: 'Prueba' });
    pdf.pagina().texto(36, 50, 'Hola').rect(10, 10, 50, 20, { relleno: '#184e40', radio: 4 });
    const bytes = pdf.bytes();
    const s = String.fromCharCode(...bytes);
    expect(s.startsWith('%PDF-1.4')).toBe(true);
    expect(s.trimEnd().endsWith('%%EOF')).toBe(true);
    const xref = Number(/startxref\n(\d+)/.exec(s)[1]);
    expect(s.slice(xref, xref + 4)).toBe('xref');
    const primero = Number(/xref\n0 \d+\n0000000000 65535 f \n(\d{10})/.exec(s)[1]);
    expect(s.slice(primero, primero + 7)).toBe('1 0 obj');
  });
});

describe('pdfDelExtracto()', () => {
  it('arma un PDF de varias hojas cuando los movimientos no caben en una', () => {
    const movs = Array.from({ length: 60 }, (_, i) => gasto(`g${i}`, `2026-11-${String(1 + (i % 28)).padStart(2, '0')}`, 1000));
    const d = datos(movs);
    const s = String.fromCharCode(...pdfDelExtracto(d, { nombre: 'Ana', generado: '1 dic. 2026, 8:00 a. m.' }));
    const paginas = Number(/\/Count (\d+)/.exec(s)[1]);
    expect(paginas).toBeGreaterThanOrEqual(3);
    expect(s).toContain(`(P\xE1gina 1 de ${paginas})`);
    expect(s).toContain('(Este extracto lo hizo Finko, no tu banco.)');
  });

  it('un mes sin movimientos también sale, con su aviso', () => {
    const s = String.fromCharCode(...pdfDelExtracto(datos([])));
    expect(s).toContain('No registraste movimientos');
  });
});

describe('el mes en curso (ADR 235 D6)', () => {
  it('llega hasta hoy: lo anotado para después queda fuera', () => {
    const d = datos([gasto('g1', '2026-11-10', 100_000), gasto('g2', '2026-11-25', 30_000)], { hoyISO: '2026-11-20' });
    expect(d.enCurso).toBe(true);
    expect(d.corte).toBe(20);
    expect(d.serie).toHaveLength(20);
    expect(d.filas.map(f => f.fecha)).toEqual(['2026-11-10']);
    expect(d.inicial + d.entro - d.salio).toBe(d.final);
    expect(d.final).toBe(1_050_000 + 30_000);
  });

  it('un mes pasado va entero', () => {
    const d = datos([], { hoyISO: '2026-12-05' });
    expect(d.enCurso).toBe(false);
    expect(d.corte).toBe(30);
  });
});
