/**
 * cuota-terminada.test.js - la cuota de la tarjeta baja cuando terminas de
 * pagar una compra a cuotas (CUO.2, ADR 247).
 *
 * Cubre en el navegador, a 390 px:
 * - D1: al abrir, la parte de la compra pagada sale de la cuota y el gasto
 *   queda marcado; volver a abrir no la baja dos veces.
 * - D3: Novedades de Inicio lo dice, con lo que bajó y la cuota nueva.
 */

import { test, expect } from '@playwright/test';
import { sembrar, sembrarSiVacio, estadoBase } from './helpers/estado.js';
import { cosa, ficha } from './helpers/inicio.js';

const HOY = new Date('2027-01-03T10:00:00');
const CREADA = '2026-01-01T00:00:00.000Z';

const VISA = {
  id: 't1', descripcion: 'Visa Bancolombia', tipo: 'deuda-entidad', categoria: 'Tarjeta de crédito',
  saldoTotal: 900_000, cuotaMensual: 320_000, cupoTotal: 3_000_000, tasa: 0.2293, tasaUnidad: 'EA',
  frecuencia: 'Mensual', diaPago: 25, activo: true, fechaCreacion: CREADA,
};
// Junio a 6 cuotas: la última en diciembre. Al lado, una que sigue corriendo.
const NEVERA = { id: 'g1', fecha: '2026-06-10', monto: 1_200_000, cuotas: 6, consumoTC: true, compromisoId: 't1', categoria: 'Hogar', nota: 'Nevera' };
const TV = { id: 'g2', fecha: '2026-11-20', monto: 1_440_000, cuotas: 12, consumoTC: true, compromisoId: 't1', categoria: 'Hogar', nota: 'Televisor' };

const estado = (page) => page.evaluate(async () => {
  const { S } = await import('/modules/core/state.js');
  return JSON.parse(JSON.stringify({ compromisos: S.compromisos, gastos: S.gastos }));
});

test.describe('CUO.2 - la cuota baja al terminar una compra', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('baja una vez la parte de la compra pagada y Consejos lo dice', async ({ page }) => {
    await page.clock.setFixedTime(HOY);
    await sembrarSiVacio(page, estadoBase({ compromisos: [VISA], gastos: [NEVERA, TV] }));
    await page.goto('/#dash');
    await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });

    let st = await estado(page);
    expect(st.compromisos[0].cuotaMensual).toBe(120_000);
    expect(st.gastos.find(g => g.id === 'g1').cuotaTerminada).toBe('2027-01-03');
    expect(st.gastos.find(g => g.id === 'g2').cuotaTerminada).toBeUndefined();

    await ficha(page, 'consejos').click();
    const fila = cosa(page, 'novedad:');
    await expect(fila).toContainText('Terminaste de pagar Nevera');
    await expect(fila).toContainText('La cuota de Visa Bancolombia bajó $200.000: ahora es de $120.000');

    // Volver a abrir no la baja otra vez.
    await page.waitForTimeout(400);
    await page.reload();
    await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
    st = await estado(page);
    expect(st.compromisos[0].cuotaMensual).toBe(120_000);
  });

  test('sin compras pagadas, la cuota no cambia y no hay aviso', async ({ page }) => {
    await page.clock.setFixedTime(HOY);
    await sembrar(page, estadoBase({ compromisos: [{ ...VISA, cuotaMensual: 120_000 }], gastos: [TV] }));
    await page.goto('/#dash');
    await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
    expect((await estado(page)).compromisos[0].cuotaMensual).toBe(120_000);
    await expect(page.locator('#sec-dash')).not.toContainText('Terminaste de pagar');
  });
});
