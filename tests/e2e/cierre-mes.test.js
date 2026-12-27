/**
 * cierre-mes.test.js - el total de cada fin de mes (NIV.3a, ADR 299), en el
 * navegador de verdad y en los tres niveles.
 *
 * Se guarda sin mostrarse: por eso se mira lo guardado, y se comprueba que lo
 * demás quede igual. El reloj va fijo (el cambio de mes es lo que se prueba) y
 * todos los datos son inventados.
 */

import { test, expect } from '@playwright/test';
import { sembrarSiVacio, estadoBase, leerEstado } from './helpers/estado.js';
import { abrirLaCaja } from './helpers/registrar.js';

test.use({ viewport: { width: 393, height: 852 }, hasTouch: true });

const CUENTA = { id: 'n', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 1_500_000, activa: true, fechaCreacion: '2026-01-01' };
const DEUDA = { id: 'd', tipo: 'deuda-entidad', descripcion: 'Crédito', categoria: 'Libre inversión', saldoTotal: 400_000, cuotaMensual: 50_000, tasa: 0.2, tasaUnidad: 'EA', diaPago: 28, frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-10-01' };
const datos = (nivel) => estadoBase({ cuentas: [CUENTA], compromisos: [DEUDA], config: { ultimaVersionVista: 9999, nivel } });

const cierres = async (page) => ((await leerEstado(page)).cierresMes ?? []).map(c => [c.id, c.cuentas, c.deudas]);

async function abrir(page, dia) {
  await page.clock.setFixedTime(new Date(`${dia}T10:00:00`));
  await page.goto('/#movimientos');
  await page.reload();
  await expect(page.locator('#sec-movimientos.active')).toBeVisible({ timeout: 10_000 });
}
async function anotar(page, frase) {
  await abrirLaCaja(page);
  await page.fill('#anotar-texto', frase);
  await page.locator('#anotar-pie').getByRole('button', { name: 'Guardar gasto', exact: true }).click();
  await expect(page.locator('#modal-anotar[data-open]')).toHaveCount(0);
}

for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
  test(`${nivel}: diciembre sigue a lo que anota y en enero ya no se mueve`, async ({ page }) => {
    const errores = [];
    page.on('pageerror', e => errores.push(e.message));
    await sembrarSiVacio(page, datos(nivel));

    await abrir(page, '2026-12-20');
    await expect.poll(() => cierres(page)).toEqual([['2026-12', 1_500_000, 400_000]]);

    await anotar(page, 'Almuerzo 20 mil');
    await expect.poll(() => cierres(page)).toEqual([['2026-12', 1_480_000, 400_000]]);
    await page.getByRole('button', { name: 'Deshacer' }).first().click();
    await expect.poll(() => cierres(page)).toEqual([['2026-12', 1_500_000, 400_000]]);
    await abrir(page, '2026-12-20');
    await anotar(page, 'Almuerzo 30 mil');
    await expect.poll(() => cierres(page)).toEqual([['2026-12', 1_470_000, 400_000]]);

    // Sin abrir Finko hasta el 4: diciembre queda en lo último, sin inventar nada.
    await abrir(page, '2027-01-04');
    await expect.poll(() => cierres(page)).toEqual([['2026-12', 1_470_000, 400_000], ['2027-01', 1_470_000, 400_000]]);
    await anotar(page, 'Mercado 100 mil');
    await expect.poll(() => cierres(page)).toEqual([['2026-12', 1_470_000, 400_000], ['2027-01', 1_370_000, 400_000]]);

    const st = await leerEstado(page);
    expect(st.cuentas[0].saldo).toBe(1_370_000);
    expect(st.gastos).toHaveLength(2);
    expect(st.config.nivel).toBe(nivel);
    expect(errores).toEqual([]);
  });
}

test('quien todavía no anotó nada no empieza una historia en cero', async ({ page }) => {
  await sembrarSiVacio(page, estadoBase({ config: { ultimaVersionVista: 9999, nivel: 'principiante' } }));
  await abrir(page, '2026-12-20');
  await page.goto('/#analisis');
  await expect(page.locator('#sec-analisis.active')).toBeVisible();
  expect(await cierres(page)).toEqual([]);
});
