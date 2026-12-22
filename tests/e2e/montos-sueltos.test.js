/**
 * montos-sueltos.test.js - ENT.4 (ADR 218 D8): los montos sueltos de
 * "Revisar" en una mini-hoja con la bandeja del teclado de Finko.
 *
 *  - Retirar efectivo: "Comisión · Sin escribir" es una fila; tocarla abre
 *    "¿Te cobraron por el retiro?" con la cifra, su lectura, la bandeja (el
 *    ícono del teléfono, sin "Ocultar") y "Listo". La fila dice lo escrito y
 *    el retiro descuenta la comisión como siempre.
 *  - Sacar un avance de una tarjeta sin tasa: "Tasa" y "Comisión" en el mismo
 *    recibo; la tasa con el teclado de porcentaje y el aviso de 0,25 % E.A.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';
import { abrirFichaDeLaDeuda } from './helpers/registrar.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const CREADA = '2025-01-01T00:00:00.000Z';
const BANCOLOMBIA = {
  id: 'c1', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 1_000_000,
  activa: true, exenta4x1000: false, fechaCreacion: CREADA,
};
const VISA_SIN_TASA = {
  id: 't1', descripcion: 'Visa Bancolombia', tipo: 'deuda-entidad', categoria: 'Tarjeta de crédito',
  saldoTotal: 800_000, cuotaMensual: 120_000, cupoTotal: 3_000_000,
  frecuencia: 'Mensual', diaPago: 25, activo: true, fechaCreacion: CREADA,
};

/** axe sobre la hoja abierta: solo lo serio y lo crítico. */
async function violaciones(page) {
  await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
  return page.evaluate(async () => {
    const raiz = [...document.querySelectorAll('.modal-overlay[data-open]')].at(-1);
    const r = await window.axe.run(raiz, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } });
    return r.violations.filter(v => v.impact === 'serious' || v.impact === 'critical')
      .map(v => `${v.id}: ${v.nodes.map(n => n.html.slice(0, 90)).join(' | ')}`);
  });
}

/** Los botones de la mini-hoja abierta cuya zona de toque queda bajo 44 px. */
function zonasChicasMini() {
  const mini = [...document.querySelectorAll('.mini-hoja')].find(m => !m.hidden);
  const visible = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const out = [];
  for (const c of [...mini.querySelectorAll('.bandeja button')].filter(visible)) {
    const r = c.getBoundingClientRect();
    if (r.width < 44 || r.height < 44) out.push(`${Math.round(r.width)}x${Math.round(r.height)}: ${(c.getAttribute('aria-label') || c.textContent).trim()}`);
  }
  return out;
}

/** El monto con el teclado de Finko de la etapa "Monto". */
async function teclearMonto(form, teclas) {
  for (const t of teclas) await form.locator('[data-etapa="monto"] [data-tecla="' + t + '"]').click();
}

async function abrirRetiro(page) {
  await sembrar(page, estadoBase({ cuentas: [BANCOLOMBIA] }));
  await page.goto('/#tesoreria');
  await page.waitForSelector('#sec-tesoreria.active', { timeout: 10_000 });
  await page.locator('#tesoreria-transferir .transferir-accion').click();
  await page.locator('#registrar-vista-destino .registrar__destino-item', { hasText: 'Lo saqué en efectivo' }).click();
  const form = page.locator('#modal-transferencia[data-open] #form-transferencia[data-modo="retiro"]');
  await teclearMonto(form, ['2', '0', '0', '000']);
  await form.locator('[data-etapa-seguir]').click();
  await expect(form.locator('[data-etapa="revisar"]')).toBeVisible();
  return form;
}

test.describe('ENT.4 - los montos sueltos en una mini-hoja', () => {
  test('la comisión del retiro: fila, mini-hoja con la bandeja y "Listo"; se descuenta como siempre', async ({ page }) => {
    const form = await abrirRetiro(page);
    const fila = form.locator('.recibo--sueltos .recibo__fila');
    await expect(fila).toHaveCount(1);
    await expect(fila.locator('.recibo__k')).toHaveText('Comisión');
    await expect(fila.locator('.recibo__v')).toHaveText('Sin escribir');
    await expect(form.locator('#transferencia-comision')).toBeHidden();

    await fila.click();
    const mini = form.locator('.mini-hoja:not([hidden])');
    await expect(mini.locator('.mini-hoja__t')).toHaveText('¿Te cobraron por el retiro?');
    await expect(mini.locator('#transferencia-comision')).toBeFocused();
    await expect(mini.locator('.kp__cab .kp__sistema--icono')).toBeVisible();
    await expect(mini.locator('[data-kp-ocultar]')).toHaveCount(0);
    expect(await mini.locator('[data-tecla="5"]').evaluate(el => Math.round(el.getBoundingClientRect().height))).toBe(52);
    for (const t of ['7', '2', '0', '0']) await mini.locator(`[data-tecla="${t}"]`).click();
    await expect(mini.locator('#transferencia-comision')).toHaveValue('7.200');
    await expect(mini.locator('.kp-cifra__lee')).toHaveText('Siete mil doscientos pesos');
    expect(await violaciones(page)).toEqual([]);
    expect(await page.evaluate(zonasChicasMini)).toEqual([]);
    await mini.getByRole('button', { name: 'Listo' }).click();
    await expect(form.locator('.mini-hoja:not([hidden])')).toHaveCount(0);
    await expect(fila).toBeFocused();
    await expect(fila.locator('.recibo__v')).toHaveText('$7.200');

    await expect(form.locator('#transferencia-gmf-hint')).toContainText('Se descontarán $800 de 4x1000');
    await form.locator('button[type="submit"]').click();
    await expect(page.locator('#modal-transferencia[data-open]')).toHaveCount(0);
    await expect.poll(async () => (await leerEstado(page)).transferencias?.length).toBe(1);
    const st = await leerEstado(page);
    expect(st.transferencias[0]).toMatchObject({ monto: 200_000, comision: 7_200 });
    expect(st.cuentas.find(c => c.id === 'c1').saldo).toBe(1_000_000 - 200_000 - 800 - 7_200);
  });

  test('el avance sin tasa: "Tasa" y "Comisión" en un recibo; la tasa con su teclado y el aviso de 0,25 %', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [BANCOLOMBIA], compromisos: [VISA_SIN_TASA] }));
    await page.goto('/#compromisos');
    await page.waitForSelector('#sec-compromisos.active', { timeout: 10_000 });
    await abrirFichaDeLaDeuda(page, 't1');
    await page.locator('#modal-detalle-fila [data-target-action="abrir-avance"]').click();
    const form = page.locator('#form-avance');
    await teclearMonto(form, ['5', '0', '0', '000']);
    await form.locator('[data-etapa-seguir]').click();

    const filas = form.locator('.recibo--sueltos .recibo__fila');
    await expect(form.locator('.recibo--sueltos')).toHaveCount(1);
    await expect(filas.locator('.recibo__k')).toHaveText(['Tasa', 'Comisión']);

    await filas.nth(0).click();
    const mini = form.locator('.mini-hoja:not([hidden])');
    await expect(mini.locator('.mini-hoja__t')).toHaveText('¿Qué tasa tiene tu tarjeta?');
    await expect(mini.locator('[data-tecla=","]')).toBeVisible();
    for (const t of ['0', ',', '2', '5']) await mini.locator(`[data-tecla="${t}"]`).click();
    await expect(mini.locator('#avance-tasa')).toHaveValue('0,25');
    await expect(mini.locator('.kp-cifra__u')).toHaveText('% E.A.');
    await expect(mini.locator('#avance-tasa-baja-t')).toHaveText('0,25 % E.A. es muy bajo para un crédito. ¿Es 25 %?');
    expect(await violaciones(page)).toEqual([]);
    await mini.locator('[data-tasa-baja="usar"]').click();
    await expect(mini.locator('#avance-tasa')).toHaveValue('25');
    await expect(mini.locator('#avance-tasa-lee')).toHaveText('Veinticinco por ciento efectivo anual');
    await mini.getByRole('button', { name: 'Listo' }).click();
    await expect(filas.nth(0).locator('.recibo__v')).toHaveText('25 % E.A.');

    await filas.nth(1).click();
    for (const t of ['9', '8', '7', '0']) await form.locator(`.mini-hoja:not([hidden]) [data-tecla="${t}"]`).click();
    await form.locator('.mini-hoja:not([hidden])').getByRole('button', { name: 'Listo' }).click();
    await expect(filas.nth(1).locator('.recibo__v')).toHaveText('$9.870');

    await form.locator('.chip-fecha', { hasText: '24 cuotas' }).click();
    await expect(form.locator('[data-avance-costo]')).toContainText('$9.870 de comisión');
    await form.getByRole('button', { name: 'Guardar avance' }).click();
    await expect(form).toBeHidden();
    await expect.poll(async () => (await leerEstado(page)).compromisos?.find(c => c.id === 't1')?.avances?.length).toBe(1);
    const visa = (await leerEstado(page)).compromisos.find(c => c.id === 't1');
    expect(visa).toMatchObject({ tasa: 0.25, tasaUnidad: 'EA' });
    expect(visa.avances[0]).toMatchObject({ monto: 500_000, comision: 9_870, cuotas: 24 });
  });
});
