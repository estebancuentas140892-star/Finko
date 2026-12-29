/**
 * meta-viaje.test.js - la meta de un viaje con el avión que avanza (ADR 369).
 *
 * El camino entero en los tres niveles: empieza en 0, aportar mueve el avión,
 * deshacer lo devuelve, y al completarla llega y se puede usar.
 */

import { test, expect } from '@playwright/test';
import { estadoBase, sembrar } from './helpers/estado.js';

test.use({ viewport: { width: 393, height: 787 } });

const VIAJE = (extra = {}) => ({
  id: 'v', nombre: 'Viaje a San Andrés', categoria: 'Viajes', montoObjetivo: 3_000_000, montoActual: 0,
  fechaLimite: null, completada: false, aportes: [], planAportes: [], fechaCreacion: '2026-01-01', ...extra,
});
const abrir = async (page, metas, nivel = 'intermedio') => {
  await sembrar(page, estadoBase({
    config: { nivel },
    cuentas: [{ id: 'c1', nombre: 'Nequi', tipo: 'Nequi', banco: 'Nequi', saldo: 5_000_000, activa: true }],
    metas,
  }));
  await page.goto('/#metas');
};
const avance = (ruta) => ruta.evaluate(r => Number(r.style.getPropertyValue('--p')));

for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
  test(`${nivel}: sale de 0, avanza al aportar, se deshace y llega`, async ({ page }) => {
    const en = (dias) => new Date(Date.now() + dias * 86_400_000).toISOString().slice(0, 10);
    await abrir(page, [VIAJE({ fechaLimite: en(170) })], nivel);
    const tarjeta = page.locator('.meta-sig--viaje');
    const ruta = tarjeta.locator('.ruta-viaje');
    await expect(tarjeta.locator('.viaje__pct')).toHaveText('0%');
    expect(await avance(ruta)).toBe(0);

    await tarjeta.locator('.meta-sig__aportar').click();
    const form = page.locator('#modal-abono-meta form');
    const enTira = form.locator('.papel-tira .ruta-viaje');
    await expect(enTira).toBeVisible();
    await form.locator('[data-pregunta-on] .atajo-monto', { hasText: 'Lo que falta' }).click();
    expect(await avance(enTira)).toBe(100);
    // Todo cabe: si la bandeja se desliza, el botón queda cortado abajo.
    await expect.poll(() => form.locator('.papel-teclado').evaluate(e => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(1);
    await expect(form.locator('[data-preguntas-seguir]')).toBeInViewport({ ratio: 1 });
    await form.locator('[data-preguntas-seguir]').click();

    await expect(tarjeta.locator('.viaje__pct')).toHaveText('¡Llegaste!');
    await page.locator('#modal-abono-meta').getByRole('button', { name: 'Listo' }).click();
    await expect(tarjeta.getByRole('button', { name: /^Ya usé/ })).toBeVisible();
    await tarjeta.getByRole('button', { name: /^Ya usé/ }).click();
    await page.getByRole('button', { name: 'Sí, ya lo usé' }).click();
    await expect(tarjeta).toHaveCount(0);
    await page.getByRole('button', { name: 'Deshacer' }).click();
    await expect(tarjeta.locator('.viaje__pct')).toHaveText('¡Llegaste!');
  });
}

test('un aporte a medias se deshace y el avión vuelve', async ({ page }) => {
  await abrir(page, [VIAJE({ montoActual: 1_200_000, fechaLimite: '2099-01-01' })]);
  const tarjeta = page.locator('.meta-sig--viaje');
  await expect(tarjeta.locator('.viaje__pct')).toHaveText('40%');
  await tarjeta.locator('.meta-sig__aportar').click();
  const form = page.locator('#modal-abono-meta form');
  await form.locator('[name="monto"]').evaluate((i) => { i.value = '300.000'; i.dispatchEvent(new Event('input', { bubbles: true })); });
  await form.locator('[data-preguntas-seguir]').click();
  await expect(tarjeta.locator('.viaje__pct')).toHaveText('50%');
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await expect(tarjeta.locator('.viaje__pct')).toHaveText('40%');
});

test('en 320 px, con letra grande y nombre largo, nada se sale', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await abrir(page, [
    VIAJE({ nombre: 'Viaje a Cartagena de Indias con toda la familia', montoObjetivo: 128_500_000, montoActual: 3_855_000, fechaLimite: '2099-01-01' }),
    VIAJE({ id: 'w', nombre: 'Viaje a Leticia', montoActual: 900_000 }),
  ]);
  await page.evaluate(() => { document.documentElement.style.fontSize = '130%'; });
  await expect(page.locator('.meta-linea .ruta-viaje--fila')).toBeVisible();
  const sale = await page.evaluate(() => [...document.querySelectorAll('.meta-sig--viaje, .meta-linea')]
    .flatMap(c => [...c.querySelectorAll('p, b, .ruta-viaje')].filter(e => e.getBoundingClientRect().right > c.getBoundingClientRect().right + 0.5).map(e => e.className)));
  expect(sale).toEqual([]);
});
