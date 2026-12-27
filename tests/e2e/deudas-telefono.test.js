/**
 * Deudas en el teléfono (ADR 283): cuánto se debe, qué pagar primero, pagar la
 * cuota, abonar, corregir un dato y elegir la forma de pagar.
 */

import { test, expect } from '@playwright/test';
import { estadoBase, sembrar } from './helpers/estado.js';

const HOY = '2026-12-22T10:00:00';
const deuda = (id, descripcion, saldoTotal, cuotaMensual, diaPago, tasa, x = {}) => ({ id, tipo: 'deuda-entidad', categoria: 'Libre inversión', descripcion, saldoTotal, cuotaMensual, diaPago, tasa, tasaUnidad: 'EA', frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-12-01', ...x });
const ESTADO = estadoBase({
  config: { nivel: 'intermedio' },
  cuentas: [{ id: 'b', nombre: 'Bancolombia', tipo: 'Ahorros', banco: 'Bancolombia', saldo: 3_000_000, activa: true }],
  compromisos: [
    deuda('dv', 'Davivienda', 5_856_000, 410_000, 18, 0.182),
    deuda('tc', 'Bancolombia', 710_000, 162_000, 28, 0.253, { categoria: 'Tarjeta de crédito', cupoTotal: 3_000_000 }),
    { id: 'ma', tipo: 'deuda-personal', descripcion: 'Mi mamá', saldoTotal: 300_000, cuotaMensual: 0, tasa: 0, tasaUnidad: 'mensual', activo: true, fechaCreacion: '2026-12-01' },
  ],
  gastos: [],
});

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

async function abrir(page, estado = ESTADO) {
  await page.clock.setFixedTime(new Date(HOY));
  await sembrar(page, estado);
  await page.goto('/#deudas');
  await expect(page.locator('#sec-compromisos.active')).toBeVisible();
}
async function guardado(page, listo) {
  let st;
  await expect.poll(async () => { st = await page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1'))); return listo(st); }).toBe(true);
  return st;
}
const sec = page => page.locator('#sec-compromisos');
const hoja = page => page.locator('#modal-deuda[data-open]');
const fila = (page, id) => page.locator(`.deu-lista [data-id="${id}"]`);

test('dice cuánto se debe, qué venció, cuál forma conviene y en qué orden pagar', async ({ page }) => {
  await abrir(page);
  await expect(sec(page)).toContainText('$6.866.000');
  await expect(sec(page)).toContainText('Terminas en ');
  await expect(page.locator('.deu-toca')).toContainText('Cuota de Davivienda');
  await expect(page.locator('.deu-toca')).toContainText('Venció el 18');
  await expect(sec(page)).toContainText('Te conviene la avalancha');
  await expect(page.locator('.deu-numero')).toHaveText(['1', '2', '3']);
  await expect(fila(page, 'dv')).toContainText('Este mes: $410.000, para ponerte al día');
  await expect(fila(page, 'ma')).toContainText('Puede esperar');
});

test('"Ya lo pagué" separa el interés, dice qué sigue y se puede deshacer', async ({ page }) => {
  await abrir(page);
  await page.locator('.deu-toca [data-action="deuda-pagar"]').click();
  await expect(page.locator('.fk-toast')).toContainText('Pagaste la cuota de Davivienda');
  await expect(page.locator('.fk-toast__cifra')).toHaveText([/^Te falta por pagar \$[\d.]+$/, 'Te queda en Bancolombia $2.590.000']);
  await expect(page.locator('.deu-nota')).toHaveText('Ya estás al día con Davivienda. Ahora sigue la tarjeta.');
  const st = await guardado(page, s => s.gastos.length === 1);
  const [g] = st.gastos;
  expect(g.monto).toBe(410_000);
  expect(g.interes).toBeGreaterThan(0);
  expect(st.compromisos.find(c => c.id === 'dv').saldoTotal).toBe(5_856_000 - 410_000 + g.interes);
  await page.locator('.fk-toast__accion').click();
  const antes = await guardado(page, s => s.gastos.length === 0);
  expect(antes.compromisos.find(c => c.id === 'dv').saldoTotal).toBe(5_856_000);
  expect(antes.cuentas[0].saldo).toBe(3_000_000);
});

test('lo que cobraron de más se anota aparte', async ({ page }) => {
  await abrir(page);
  await page.locator('.deu-toca [data-action="deuda-pagar"]').click();
  await page.locator('.fk-toast__enlace').click();
  await expect(hoja(page)).toContainText('¿Te cobraron más?');
  await page.fill('#deuda-cargo', '20000');
  await hoja(page).locator('[data-action="deuda-guardar-cargo"]').click();
  const st = await guardado(page, s => s.gastos[0]?.monto === 430_000);
  expect(st.gastos[0].cargo).toEqual({ tipo: 'mora', monto: 20_000 });
  expect(st.cuentas[0].saldo).toBe(2_570_000);
});

test('abonar dice qué pasa antes de guardar y no deja pasarse', async ({ page }) => {
  await abrir(page);
  await fila(page, 'ma').click();
  await hoja(page).locator('[data-action="deuda-abonar"]').click();
  await expect(page.locator('#deuda-hoja-titulo')).toHaveText('¿Cuánto le abonas a tu mamá?');
  await expect(hoja(page).locator('.tino-asomado')).toHaveCount(0);
  await page.fill('#deuda-monto', '400000');
  await expect(page.locator('#deuda-resultado')).toContainText('Es más de lo que debes');
  await page.fill('#deuda-monto', '100000');
  await expect(page.locator('#deuda-resultado')).toContainText('Quedas debiendo $200.000.');
  await expect(page.locator('#deuda-resultado')).toContainText('Bancolombia queda en $2.900.000.');
  await page.locator('#deuda-guardar-pago').click();
  const st = await guardado(page, s => s.gastos.length === 1);
  expect(st.compromisos.find(c => c.id === 'ma').saldoTotal).toBe(200_000);
});

test('terminar una deuda se celebra y dice qué queda libre', async ({ page }) => {
  await abrir(page, { ...ESTADO, compromisos: [deuda('u', 'Falabella', 90_000, 90_000, 24, 0), ESTADO.compromisos[2]] });
  await page.locator('.deu-toca [data-action="deuda-pagar"]').click();
  await expect(hoja(page)).toContainText('Ya no le debes nada a Falabella');
  await expect(hoja(page).locator('.tino-asomado[data-pose="avion"]')).toBeVisible();
  await expect(hoja(page)).toContainText('Cada mes te quedan libres $90.000.');
  await hoja(page).locator('[data-action="deuda-pasar-cuota"]').click();
  await guardado(page, s => s.config.planDeudas?.extra === 90_000);
  await expect(sec(page)).toContainText('Ya las terminaste');
});

test('corregir el interés desde el detalle cambia el dato y devuelve el foco', async ({ page }) => {
  await abrir(page);
  await fila(page, 'dv').click();
  await expect(hoja(page)).toContainText('A dónde va cada cuota');
  await hoja(page).locator('[data-hoja="interes"]').click();
  await page.fill('#deuda-interes', '2,1');
  await page.locator('[data-action="deuda-unidad"][data-valor="mensual"]').click();
  await expect(page.locator('#deuda-interes-dice')).toContainText('cerca de $2.100 al mes');
  await page.locator('[data-action="deuda-guardar-interes"]').click();
  await expect(hoja(page).locator('[data-hoja="interes"]')).toBeFocused();
  const st = await guardado(page, s => s.compromisos.find(c => c.id === 'dv').tasaUnidad === 'mensual');
  expect(st.compromisos.find(c => c.id === 'dv').tasa).toBeCloseTo(0.021, 6);
});

test('elegir la bola de nieve cambia el orden y lo explica', async ({ page }) => {
  await abrir(page);
  await page.locator('[data-action="deuda-forma"][data-forma="bolaNieve"]').click();
  await expect(page.locator('.deu-nota')).toHaveText('Después de Davivienda sigue tu mamá. Tu dinero no se movió.');
  await expect(page.locator('.deu-fila').nth(1)).toContainText('Mi mamá');
  await guardado(page, s => s.config.planDeudas?.forma === 'bolaNieve');
  await page.locator('[data-action="deuda-plan"]').click();
  // ADR 332: Tino piensa por encima del plan, entero en la pantalla, y no en las demás hojas.
  await expect(hoja(page).locator('.tino-asomado[data-pose="piensa"]')).toBeInViewport({ ratio: 1 });
  await hoja(page).locator('[data-action="deuda-extra"][data-valor="200000"]').click();
  await expect(hoja(page).locator('[data-action="deuda-extra"][data-valor="200000"]')).toHaveAttribute('aria-pressed', 'true');
  await guardado(page, s => s.config.planDeudas?.extra === 200_000);
});

test('una compra a cuotas pasa de Fijos a Deudas, y una deuda a Fijos', async ({ page }) => {
  await abrir(page);
  await fila(page, 'dv').click();
  await hoja(page).locator('[data-action="deuda-otra-parte"]').click();
  await hoja(page).locator('[data-action="deuda-a-fijos"]').click();
  await expect(hoja(page)).toContainText('Dejarás de ver los $5.856.000 que te faltan');
  await hoja(page).locator('[data-action="deuda-si-a-fijos"]').click();
  await guardado(page, s => s.compromisos.find(c => c.id === 'dv').tipo === 'fijo');
  await page.locator('.fk-toast__cerrar').click();
  await page.goto('/#fijos');
  await page.locator('#sec-compromisos [data-id="dv"]').first().click();
  await page.locator('#modal-fijo[data-open] [data-action="fijo-a-deudas"]').click();
  const st = await guardado(page, s => s.compromisos.find(c => c.id === 'dv').tipo === 'deuda-entidad');
  expect(st.compromisos.find(c => c.id === 'dv').saldoTotal).toBe(5_856_000);
});

test('sin deudas pregunta a quién se le debe', async ({ page }) => {
  await abrir(page, { ...ESTADO, compromisos: [] });
  await expect(sec(page)).toContainText('¿A quién le debes?');
  await page.locator('[data-quien="persona"]').click();
  await expect(page.locator('#modal-compromiso[data-open]')).toBeVisible();
});

test('en Principiante va una frase con lo que conviene, y el plan completo a un toque', async ({ page }) => {
  await abrir(page, { ...ESTADO, config: { ...ESTADO.config, nivel: 'principiante' } });
  await expect(page.locator('.deu-razon--corta')).toContainText('Te conviene la avalancha');
  await expect(page.locator('.deu-forma')).toHaveCount(0);
  await page.locator('[data-action="deuda-plan"]').click();
  // ADR 332: Tino piensa por encima del plan, entero en la pantalla, y no en las demás hojas.
  await expect(hoja(page).locator('.tino-asomado[data-pose="piensa"]')).toBeInViewport({ ratio: 1 });
  await expect(hoja(page).getByRole('heading', { name: 'Tu plan' })).toBeVisible();
  await expect(hoja(page).locator('.deu-forma')).toHaveCount(1);
  await hoja(page).locator('[data-action="deuda-otra-forma"]').click();
  await expect(hoja(page).locator('.deu-forma')).toHaveCount(2);
});
