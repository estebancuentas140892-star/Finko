/**
 * ahorro-nueva-meta.test.js - AHO.1d (ADR 212 D7): en el teléfono, la meta
 * nueva se arma en su libreta: el nombre se escribe en el papel, "¿Qué es?"
 * en tejas con silueta, cuánto con el teclado de Finko y para cuándo en el
 * calendario, con "Sin fecha". La libreta de una meta abre el formulario en
 * la pregunta del renglón tocado.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';

test.use({ viewport: { width: 390, height: 844 } });

const CUENTAS = [
  { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 500_000, activa: true, fechaCreacion: '2026-07-01T00:00:00.000Z' },
];
const INGRESOS = [
  { id: 'i1', descripcion: 'Salario', monto: 4_000_000, frecuencia: 'Quincenal', diaPago: 15, activo: true, fechaCreacion: '2026-01-01' },
];

/** Fecha local a N días de hoy (no UTC: ver pruebas con fecha). */
function enDias(n) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const metasGuardadas = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')).metas ?? []);

test.describe('AHO.1d (ADR 212 D7): nueva meta en papel y teclado', () => {
  test('el nombre en el papel, qué es en tejas, cuánto con el teclado, cuándo en el calendario y "Guardar meta"', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: CUENTAS, ingresos: INGRESOS, metas: [] }));
    await page.goto('/#metas');
    await page.waitForSelector('#sec-metas.active', { timeout: 10_000 });
    await page.locator('[data-action="nueva-meta"]:visible').first().click();
    const form = page.locator('#form-meta');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'nombre');
    await expect(page.locator('#modal-meta .modal__title')).toHaveText('Nueva meta');
    await expect(form.locator('[data-papel-ranura="nombre"] #meta-nombre')).toBeVisible();
    await form.locator('#meta-nombre').fill('Vacaciones en San Andrés');
    await form.locator('[data-preguntas-seguir]').click();

    // "¿Qué es?": quién entero es lo de ahora (si el papel no cabe, va en su tira).
    await expect(form).toHaveAttribute('data-pregunta-actual', 'categoria');
    await expect(form.locator('.meta-papel')).toHaveAttribute('data-papel-actual', 'categoria');
    await expect(form.locator('#meta-papel-teja .meta-papel__teja--vacia')).toBeAttached();
    await expect(form.locator('[data-papel-falta-t]')).toHaveText('Falta cuánto necesitas y para cuándo');
    await form.locator('.meta-teja', { hasText: 'Viajes' }).click();

    // "¿Cuánto necesitas reunir?": la cifra grande en el papel, sin el campo abajo.
    await expect(form).toHaveAttribute('data-pregunta-actual', 'objetivo');
    await expect(form.locator('#meta-papel-que')).toHaveText('Viajes');
    await expect(form.locator('#meta-objetivo')).toBeHidden();
    for (const t of ['2', '8', '0', '0', '000']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    await expect(form.locator('#meta-papel-objetivo .meta-papel__grande .papel__monto')).toHaveText('$2.800.000');
    await form.locator('[data-preguntas-seguir]').click();

    // "¿Para cuándo la quieres?": un día del calendario lleva al papel completo.
    await expect(form).toHaveAttribute('data-pregunta-actual', 'fecha');
    const fecha = enDias(60);
    for (let i = 0; i < 4 && !(await form.locator(`[data-calf-dia="${fecha}"]`).count()); i++) {
      await form.locator('[data-calf-mover="1"]').click();
    }
    await form.locator(`[data-calf-dia="${fecha}"]`).click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('.meta-papel__hero-s')).toHaveText('Viajes · empieza en $0');
    await expect(form.locator('#meta-papel-objetivo .meta-papel__fila')).toContainText('$2.800.000');
    await expect(form.locator('#meta-papel-fecha .meta-papel__fila')).toContainText('En 60 días');
    await expect(form.locator('#meta-papel-plan')).toContainText('Tu plan:');
    await expect(form.locator('[data-papel-extra] .papel__mas-t')).toHaveText([
      'Dónde lo guardasLa cuenta y el bolsillo',
      'Sé más específicoVuelos, hospedaje, plan o pasaporte',
      'Nota',
    ]);
    await expect(form.locator('button[type="submit"]')).toHaveText('Guardar meta');
    await form.locator('button[type="submit"]').click();
    await expect.poll(async () => (await metasGuardadas(page)).length).toBe(1);
    const [meta] = await metasGuardadas(page);
    expect(meta).toMatchObject({ nombre: 'Vacaciones en San Andrés', categoria: 'Viajes', montoObjetivo: 2_800_000, fechaLimite: fecha });
  });

  test('"Otra" pide su ícono antes de seguir', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: CUENTAS, ingresos: INGRESOS, metas: [] }));
    await page.goto('/#metas');
    await page.waitForSelector('#sec-metas.active', { timeout: 10_000 });
    await page.locator('[data-action="nueva-meta"]:visible').first().click();
    const form = page.locator('#form-meta');
    await form.locator('#meta-nombre').fill('Bicicleta de ruta');
    await form.locator('[data-preguntas-seguir]').click();
    await form.locator('.meta-teja--otra').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'icono');
    await form.locator('[data-pregunta-on] .icono-picker__btn').first().click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'objetivo');
    await expect(form.locator('#meta-papel-que')).toHaveText('Otra');
  });

  test('desde la libreta, "Para el" abre su pregunta; "Sin fecha" y "Prefiero no elegir" se guardan', async ({ page }) => {
    const META = { id: 'm1', nombre: 'Viaje', montoObjetivo: 1_000_000, montoActual: 200_000, fechaLimite: enDias(40), categoria: 'Viajes', fechaCreacion: '2026-06-01', aportes: [] };
    await sembrar(page, estadoBase({ cuentas: CUENTAS, ingresos: INGRESOS, metas: [META] }));
    await page.goto('/#metas');
    await page.waitForSelector('#sec-metas.active', { timeout: 10_000 });
    await page.locator('[data-action="meta-detalle"][data-id="m1"]').first().click();
    await page.locator('#modal-detalle-fila .libreta [data-paso="fecha"]').click();
    const form = page.locator('#form-meta');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'fecha');
    await form.locator('[data-meta-sin-fecha]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('#meta-papel-fecha .meta-papel__fila')).toContainText('Sin fecha');
    await expect(form.locator('#meta-papel-plan')).toBeHidden();
    await expect(form.locator('.meta-papel__hero-s')).toHaveText('Viajes · lleva $200.000');
    // Qué es, desde el héroe: "Prefiero no elegir" vuelve al papel.
    await form.locator('.meta-papel__hero-s').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'categoria');
    await form.locator('.meta-que__saltar').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('.meta-papel__hero-s')).toHaveText('Lleva $200.000');
    await form.locator('button[type="submit"]').click();
    await expect.poll(async () => (await metasGuardadas(page))[0].fechaLimite ?? null).toBeNull();
    const [meta] = await metasGuardadas(page);
    expect(meta.categoria ?? null).toBeNull();
    expect(meta.montoActual).toBe(200_000);
  });
});
