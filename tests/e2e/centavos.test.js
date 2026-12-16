/**
 * CEN.1 (ADR 221): "Mostrar centavos" en Configuración. Encendido, el saldo
 * con centavos los dice y el teclado de Finko escribe la coma; apagado, todo
 * va redondeado como siempre.
 */
import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';

const CUENTA = { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 150_000.6, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' };

const abrir = (page, accion) => page.evaluate((a) => {
  const b = document.createElement('button');
  b.dataset.action = a;
  document.body.appendChild(b);
  b.click();
  b.remove();
}, accion);

test('escritorio: el interruptor de Configuración repinta el dinero con centavos', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
  await page.goto('/#config');
  const interruptor = page.locator('#toggle-centavos');
  await expect(interruptor).not.toBeChecked();
  await expect(page.locator('.config-section--centavos .form-hint')).toContainText('$5.001');
  await page.locator('label[for="toggle-centavos"]').click();
  await expect.poll(async () => (await leerEstado(page)).config.centavos).toBe(true);
  await expect(page.locator('.config-section--centavos .form-hint')).toContainText('$5.000,60');
  await page.goto('/#cuentas');
  await expect(page.getByText('$150.000,60').first()).toBeVisible();
});

test.describe('teléfono', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('el teclado de Finko escribe la coma y el gasto fijo guarda los centavos', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999, centavos: true } }));
    await page.goto('/#fijos');
    await page.waitForSelector('#sec-compromisos.active', { timeout: 10_000 });
    await abrir(page, 'nuevo-gasto-fijo');
    const form = page.locator('#form-gasto-fijo');
    await expect(form.locator('[data-pregunta-on] [data-tecla="000"]')).toHaveCount(0);
    for (const t of ['8', '5', '0', '0', '0', ',', '5']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    await expect(form.locator('[name="monto"]')).toHaveValue('85.000,5');
    await expect(form.locator('#gfijo-papel-monto .papel__monto')).toHaveText('$85.000,50');
    await expect(form.locator('#gfijo-papel-monto .papel__lee')).toHaveText('ochenta y cinco mil pesos con cincuenta centavos');
    await form.locator('[data-preguntas-seguir]:visible').click();
    await form.locator('.chip-cat', { hasText: 'Arriendo' }).click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'cuando');
    await form.locator('#gfijo-cuando .chip-fecha', { hasText: 'Otra' }).click();
    await form.locator('#gfijo-frecuencia-otra .chip-fecha', { hasText: 'Cada semana' }).click();
    await form.locator('.gfijo-semana__dia').nth(2).click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await form.locator('[type="submit"]:visible, [data-preguntas-guardar]:visible').first().click();
    await expect.poll(async () => (await leerEstado(page)).compromisos[0]?.monto).toBe(85_000.5);
  });
});
