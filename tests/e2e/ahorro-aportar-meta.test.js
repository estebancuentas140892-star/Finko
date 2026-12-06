/**
 * ahorro-aportar-meta.test.js - AHO.4a (ADR 216): en el teléfono, aportar a
 * una meta es la tarjeta viva (antes la libreta de AHO.1e): la figura de la
 * meta, "Aportas" grande y una línea de consecuencia; abajo "Sale de" ya
 * elegido, las fichas y el teclado. Un toque guarda ("Aportar $X"); si la
 * cuenta no alcanza, el botón lleva a elegir otra. El aviso trae
 * "Deshacer" y la meta lograda se celebra en la hoja.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const CUENTAS = [
  { id: 'c1', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 3_000_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
  { id: 'c2', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 342_500, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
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

const META = {
  id: 'm1', nombre: 'Viaje a Cartagena', montoObjetivo: 2_500_000, montoActual: 2_010_000, fechaLimite: enDias(200),
  categoria: 'Viajes', nota: '', completada: false, planAportes: [], aportes: [],
  guardadoEn: { cuentaId: 'c2', bolsillo: 'Viaje' }, fechaCreacion: '2026-01-01T00:00:00.000Z',
};

const estado = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')));

async function abrir(page, extra = {}) {
  await sembrar(page, estadoBase({ cuentas: CUENTAS, ingresos: INGRESOS, metas: [META], ...extra }));
  await page.goto('/#metas');
  await page.waitForSelector('#sec-metas.active', { timeout: 10_000 });
  await page.locator('[data-action="abonar-meta"][data-id="m1"]:visible').first().click();
  return page.locator('#modal-abono-meta #form-abono-meta');
}

const teclear = async (form, teclas) => {
  for (let i = 0; i < 9; i++) await form.locator('[data-pregunta-on] [data-tecla="borrar"]').click();
  for (const t of teclas) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
};

test.describe('AHO.4a (ADR 216): aportar a una meta con la tarjeta viva', () => {
  test('la cuota viene puesta y un toque guarda; el aviso trae "Deshacer"', async ({ page }) => {
    const form = await abrir(page);
    await expect(page.locator('#modal-abono-meta .modal__title')).toHaveText('Aportar a una meta');
    await expect(form).toHaveAttribute('data-papel-viva', 'metas');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
    await expect(form.locator('.tviva__titulo')).toHaveText('Viaje a Cartagena');
    await expect(form.locator('#aporte-meta-fig .tviva-fig')).toHaveAttribute('aria-label', /^Viaje a Cartagena: llevas el 80 % y con este aporte llegas al 8\d %$/);
    await expect(form.locator('[data-pregunta-on] .atajo-monto__k')).toHaveText(['Tu cuota', 'Lo que falta']);
    await expect(form.locator('#aporte-meta-sale .tviva-sale__t')).toHaveText('Sale de Nequi');
    await expect(form.locator('#aporte-meta-sale .tviva-sale__s')).toHaveText(/^Te quedan \$[\d.]+ · es donde la guardas$/);
    const cuota = await form.locator('.tviva__big').textContent();
    await expect(form.locator('[data-preguntas-seguir]')).toHaveText(`Aportar ${cuota}`);

    // Con el teclado: la consecuencia en una línea y el botón con la cifra.
    await teclear(form, ['2', '4', '5', '000']);
    await expect(form.locator('.tviva__big')).toHaveText('$245.000');
    await expect(form.locator('.tviva__sub')).toHaveText('doscientos cuarenta y cinco mil pesos');
    await expect(form.locator('.tviva__pill')).toHaveText('80 % → 90 %');
    await expect(form.locator('.tviva__consec-t')).toHaveText('Después te faltan $245.000');
    await expect(form.locator('#aporte-meta-sale .tviva-sale__s')).toHaveText('Te quedan $97.500 · es donde la guardas');
    await form.locator('[data-preguntas-seguir]').click();

    await expect(page.locator('#modal-abono-meta[data-open]')).toHaveCount(0);
    await expect.poll(async () => (await estado(page)).metas[0].montoActual).toBe(2_255_000);
    expect((await estado(page)).cuentas.find(c => c.id === 'c2').saldo).toBe(97_500);
    const aviso = page.locator('.fk-toast').last();
    await expect(aviso).toContainText('Aportaste $245.000 a Viaje a Cartagena');
    await expect(aviso).toContainText('Llevas el 90 % · te faltan $245.000');

    await aviso.locator('.fk-toast__accion').click();
    await expect.poll(async () => (await estado(page)).metas[0].montoActual).toBe(2_010_000);
    const s = await estado(page);
    expect(s.cuentas.find(c => c.id === 'c2').saldo).toBe(342_500);
    expect(s.metas[0].aportes).toEqual([]);
  });

  test('sin cifra el botón se ve apagado y, tocado, dice lo que falta en el campo', async ({ page }) => {
    const form = await abrir(page);
    await teclear(form, []);
    await expect(form.locator('.tviva__big')).toHaveText('$0');
    await expect(form.locator('.tviva__sub')).toHaveText('Escribe la cifra o toca una ficha');
    await expect(form.locator('#aporte-meta-consec')).toHaveText('Falta cuánto aportas');
    const boton = form.locator('[data-preguntas-seguir]');
    await expect(boton).toHaveText('Aportar');
    await expect(boton).toHaveClass(/preguntas__seguir--apagado/);
    await boton.click();
    await expect(form.locator('[data-pregunta-on] > .form-error')).toHaveText('Escribe cuánto aportas. Por ejemplo: 100.000');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
  });

  test('si la cuenta no alcanza, "Elegir otra cuenta"; la meta lograda se celebra en la hoja', async ({ page }) => {
    const form = await abrir(page);
    await form.locator('[data-pregunta-on] .atajo-monto', { hasText: 'Lo que falta' }).click();
    await expect(form).toHaveAttribute('data-viva-logro', '');
    await expect(form.locator('.tviva__pill')).toHaveText('100 %');
    await expect(form.locator('.tviva__consec-t')).toHaveText('Con este aporte logras tu meta');
    await expect(form.locator('#aporte-meta-sale .tviva-sale')).toHaveClass(/tviva-sale--aviso/);
    await expect(form.locator('#aporte-meta-sale .tviva-sale__s')).toHaveText('Tiene $342.500, faltan $147.500');
    const boton = form.locator('[data-preguntas-seguir]');
    await expect(boton).toHaveText('Elegir otra cuenta');
    await boton.click();

    await expect(form).toHaveAttribute('data-pregunta-actual', 'cuenta');
    await form.locator('[data-pregunta-on] .cuenta-sel__row', { hasText: 'Bancolombia' }).click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('#aporte-meta-papel-cuenta .papel__sub')).toHaveText('Te quedan $2.510.000');
    await form.locator('button[type="submit"]').click();

    const celebra = page.locator('#modal-abono-meta [data-celebra-meta]');
    await expect(celebra.locator('.tviva-celebra__t')).toHaveText('Lograste tu meta');
    await expect(celebra.locator('.tviva-celebra__s')).toHaveText('Reuniste $2.500.000 para Viaje a Cartagena.');
    await expect(celebra.locator('.tino-sol')).toHaveAttribute('data-pose', 'meta-cumplida');
    await expect.poll(async () => (await estado(page)).metas[0].completada).toBe(true);
    // El logro no se celebra dos veces: no llega el aviso de celebraciones.
    await page.waitForTimeout(400);
    await expect(page.locator('.fk-toast', { hasText: 'Lograste tu meta' })).toHaveCount(0);
    await celebra.locator('[data-action="modal-close"]').click();
    await expect(page.locator('#modal-abono-meta[data-open]')).toHaveCount(0);
  });

  test('con el ojo cerrado no se dicen los pesos que ya existen; el avance y la cifra sí', async ({ page }) => {
    const form = await abrir(page, { config: { ocultarSaldo: true } });
    await teclear(form, ['2', '4', '5', '000']);
    await expect(form.locator('.tviva__big')).toHaveText('$245.000');
    await expect(form.locator('.tviva__pill')).toHaveText('80 % → 90 %');
    await expect(form.locator('.tviva__consec-t')).toHaveText('Después te faltan ••••');
    await expect(form.locator('#aporte-meta-sale .tviva-sale__s')).toHaveText('Te quedan •••• · es donde la guardas');
  });
});
