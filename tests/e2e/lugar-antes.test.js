/**
 * lugar-antes.test.js - sin un lugar con dinero no hay de dónde descontar
 * (ADR 364), en el teléfono.
 *
 * - El + pregunta primero dónde está el dinero y sigue con lo que se iba a
 *   anotar, en los tres niveles. Volver no guarda nada.
 * - Un mensaje del banco se lee antes, y se pregunta cuánto queda: el gasto no
 *   se descuenta dos veces.
 * - Pagar un fijo o una deuda lo pide; crear un fijo, no.
 * - Con una cuenta o una tarjeta con cupo, el + abre como siempre.
 */

import { test, expect } from '@playwright/test';
import { estadoBase, leerEstado, sembrar } from './helpers/estado.js';
import { cerrarFactura, guardarAMano, llenarAMano, nombrar } from './helpers/registrar.js';

test.use({ viewport: { width: 393, height: 787 }, hasTouch: true });

const NIVELES = ['principiante', 'intermedio', 'avanzado'];
const cuenta = (extra = {}) => ({ id: 'a', nombre: 'Nequi', banco: 'Nequi', tipo: 'Billetera digital', saldo: 100_000, activa: true, ...extra });
const ARRIENDO = { id: 'f', tipo: 'fijo', descripcion: 'Arriendo', categoria: 'Arriendo', monto: 90_000, frecuencia: 'Mensual', diaPago: 26, activo: true, fechaCreacion: '2026-12-01' };
const DEUDA = { id: 'd', tipo: 'deuda-entidad', descripcion: 'Crédito', categoria: 'Crédito de libre inversión', saldoTotal: 900_000, cuotaMensual: 100_000, monto: 100_000, frecuencia: 'Mensual', diaPago: 26, activo: true, fechaCreacion: '2026-11-01' };
const TARJETA = { id: 't', tipo: 'deuda-entidad', descripcion: 'Tarjeta Bancolombia', categoria: 'Tarjeta de crédito', saldoTotal: 0, cupoTotal: 2_000_000, activo: true, fechaCreacion: '2026-11-01' };

const onb = page => page.locator('#onboarding[data-open]');
const mano = page => page.locator('#modal-mano[data-open]');
const registrar = page => page.click('.nav-item--registrar');
const listo = page => page.locator('.bandeja--flotante .kp__accion');
/** Dos toques seguidos en el mismo sitio cuentan como uno (ADR 378 D2). */
const pausa = page => page.waitForTimeout(410);
/** Abre un lugar desde "Ver todos", para escribir cuánto hay (ADR 411). */
async function abrirLugar(page, id) {
  await pausa(page);
  await onb(page).locator('[data-action="lugar-todos"]').click();
  await pausa(page);
  await onb(page).locator(`.tl-todo[data-lugar="${id}"]`).click();
}
/** La tecla grande guarda y deja ver el botón. */
async function seguir(page) {
  await listo(page).click();
  await pausa(page);
  await page.locator('#form-lugares [type="submit"]').click();
}
const guardado = async (page) => { const s = await leerEstado(page); return { cuentas: s.cuentas.map(c => [c.nombre, c.saldo]), gastos: s.gastos.map(g => [g.monto, s.cuentas.find(c => c.id === g.cuentaId)?.nombre ?? null]) }; };

async function abrir(page, extra = {}, hash = '#dash') {
  await page.clock.setFixedTime(new Date('2026-12-28T10:00:00'));
  await sembrar(page, estadoBase({ perfil: { nombre: 'Laura' }, cuentas: [], ...extra }));
  await page.goto(`/${hash}`);
  await expect(page.locator('.section.active')).toBeVisible();
}
const accion = (page, action, datos = {}) => page.evaluate(({ a, d }) => {
  const b = document.createElement('button');
  Object.assign(b.dataset, { action: a, ...d });
  document.querySelector('.section.active').append(b);
  b.click();
  b.remove();
}, { a: action, d: datos });

for (const nivel of NIVELES) {
  test(`${nivel}: el + pide el lugar, sigue a la factura y descuenta`, async ({ page }) => {
    await abrir(page, { config: { nivel } });
    await registrar(page);
    await expect(onb(page).locator('.pu-globo')).toHaveText('Antes de anotar, Laura');
    await expect(page.locator('#lugares-titulo')).toHaveText('¿De dónde descuento lo que gastas?');
    await expect(onb(page).locator('.pu-despues')).toHaveCount(0);
    await abrirLugar(page, 'nequi');
    await expect(page.locator('#lugar-nota')).toHaveText('Un valor aproximado sirve');
    await page.fill('#lugar-monto', '420000');
    await seguir(page);
    await expect(onb(page)).toHaveCount(0);
    await expect(mano(page).locator('#mano-titulo')).toHaveText('¿Qué quieres anotar?');
    await llenarAMano(page);
    for (const t of ['1', '8', '000']) await page.click(`#mano-teclas [data-tecla="${t}"]`);
    await nombrar(page, 'Almuerzo');
    await page.click('.preg__una:last-child');
    await expect(page.locator('#mano-queda')).toContainText('$402.000');
    await guardarAMano(page);
    await expect(mano(page)).toHaveCount(0);
    await expect.poll(() => guardado(page)).toEqual({ cuentas: [['Nequi', 402_000]], gastos: [[18_000, 'Nequi']] });
  });

  test(`${nivel}: un mensaje del banco pregunta cuánto queda y no descuenta dos veces`, async ({ page }) => {
    await abrir(page, { config: { nivel } });
    await accion(page, 'mensaje-compartido', { texto: 'Bancolombia: Compraste $18.500,00 en RAPPI COLOMBIA con tu T.Deb *1234, el 28/12/2026 a las 09:30.' });
    await expect(page.locator('#anotar-si')).toContainText('Falta cuánto tienes en Bancolombia.');
    await page.click('#anotar-pie [data-action="anotar-guardar"]');
    await expect(onb(page).locator('.pu-globo')).toHaveText('¿Cuánto te queda en');
    await expect(page.locator('#lugares-titulo')).toHaveText('Bancolombia?');
    await expect(page.locator('#lugar-nota')).toHaveText('Lo que ves hoy en tu banco');
    // Volver conserva lo leído.
    await page.click('.pu__volver');
    await expect(page.locator('#modal-anotar[data-open]')).toContainText('$18.500');
    await page.click('#anotar-pie [data-action="anotar-guardar"]');
    await page.fill('#lugar-monto', '300000');
    await seguir(page);
    await cerrarFactura(page, '$18.500');
    await expect(page.locator('.modal-overlay[data-open]')).toHaveCount(0);
    await expect.poll(() => guardado(page)).toEqual({ cuentas: [['Bancolombia', 300_000]], gastos: [[18_500, 'Bancolombia']] });
  });
}

test('volver, o el atrás, deja todo como estaba', async ({ page }) => {
  await abrir(page);
  await registrar(page);
  await page.click('.pu__volver');
  await expect(page.locator('.modal-overlay[data-open]')).toHaveCount(0);
  await registrar(page);
  await expect(onb(page).locator('#form-lugares')).toBeVisible(); // antes de abrir no hay de dónde volver
  await page.keyboard.press('Escape');
  await expect(page.locator('.modal-overlay[data-open]')).toHaveCount(0);
  expect(await guardado(page)).toEqual({ cuentas: [], gastos: [] });
});

test('con cero avisa, y con varios lugares todos quedan', async ({ page }) => {
  await abrir(page);
  await registrar(page);
  await abrirLugar(page, 'efectivo');
  await page.fill('#lugar-monto', '0');
  await expect(page.locator('#lugar-nota')).toContainText('Con $0 no hay de dónde descontar');
  await page.fill('#lugar-monto', '50000');
  await expect(page.locator('#lugar-nota')).toHaveText('Un valor aproximado sirve');
  await listo(page).click();
  await pausa(page);
  await onb(page).locator('[data-action="lugar-todos"]').click(); // vuelve a las tarjetas
  await abrirLugar(page, 'nequi');
  await page.fill('#lugar-monto', '20000');
  await seguir(page);
  await expect(mano(page)).toHaveCount(1);
  await expect.poll(async () => (await guardado(page)).cuentas).toEqual([['Efectivo', 50_000], ['Nequi', 20_000]]);
});

test('quien borró sus cuentas: se le pregunta otra vez y lo anotado sigue igual', async ({ page }) => {
  await abrir(page, { gastos: [1, 2].map(n => ({ id: `g${n}`, categoria: 'Restaurantes', nota: 'Almuerzo', monto: 20_000, fecha: '2026-12-27', cuentaId: 'zz' })) });
  await expect(page.locator('#hero-lugares .pu__titulo')).toHaveText('¿Dónde tienes tu dinero?');
  await expect(page.locator('#hero-lugares .pu-sitio')).toHaveCount(6);
  await registrar(page);
  await expect(onb(page).locator('.pu-globo')).toContainText('Hola otra vez, Laura');
  await abrirLugar(page, 'nequi');
  await page.fill('#lugar-monto', '70000');
  await seguir(page);
  await expect.poll(() => guardado(page)).toEqual({ cuentas: [['Nequi', 70_000]], gastos: [[20_000, null], [20_000, null]] });
});

for (const [que, dato, action, monto] of [['un fijo', ARRIENDO, 'fijo-pagar', 90_000], ['una cuota', DEUDA, 'deuda-pagar', 100_000]]) {
  test(`pagar ${que} lo pide, y el pago sale de ahí`, async ({ page }) => {
    await abrir(page, { compromisos: [dato] }, '#compromisos');
    await accion(page, action, { id: dato.id });
    await expect(page.locator('#lugares-titulo')).toHaveText('Dime cuánto te queda y anoto tu pago');
    await abrirLugar(page, 'nequi');
    await page.fill('#lugar-monto', '10000');
    await seguir(page);
    await expect.poll(() => guardado(page)).toEqual({ cuentas: [['Nequi', 10_000]], gastos: [[monto, 'Nequi']] });
  });
}

test('guardar en el fondo lo pide, y no descuenta nada', async ({ page }) => {
  await abrir(page, {}, '#fondo');
  await registrar(page);
  await page.click('#modal-anotar [data-action="mano-abrir"]');
  await page.fill('#mano-monto', '40000');
  await page.click('#mano-pie [data-action="mano-guardar"]');
  await expect(page.locator('#lugares-titulo')).toHaveText('Dime dónde lo guardas y cuánto hay');
  await abrirLugar(page, 'nequi');
  await page.fill('#lugar-monto', '90000');
  await seguir(page);
  await expect.poll(async () => { const s = await leerEstado(page); return [s.cuentas[0]?.saldo, s.ahorro.aportes[0]?.monto]; }).toEqual([90_000, 40_000]);
});

test('crear un fijo no pide lugar', async ({ page }) => {
  await abrir(page, {}, '#compromisos');
  await registrar(page);
  await expect(onb(page)).toHaveCount(0);
  await expect(page.locator('#modal-anotar[data-open]')).toHaveCount(1);
});
for (const [con, extra] of [['una cuenta', { cuentas: [cuenta()] }], ['una tarjeta con cupo', { compromisos: [TARJETA] }]]) {
  test(`con ${con}, el + abre directo`, async ({ page }) => {
    await abrir(page, extra);
    await registrar(page);
    await expect(mano(page)).toHaveCount(1);
  });
}

for (const nivel of NIVELES) {
  test(`${nivel}: Inicio pregunta dónde está el dinero, aguanta toques al azar y se va al anotar un lugar (ADR 410)`, async ({ page }) => {
    const errores = [];
    page.on('pageerror', e => errores.push(e.message));
    await abrir(page, { config: { nivel } });
    const ventana = page.locator('#hero-lugares');
    await expect(ventana.locator('.pu-globo')).toHaveText('¡Hola, Laura!');
    await expect(ventana.locator('.pu-sitio')).toHaveCount(6);
    for (const [x, y] of [[30, 130], [200, 300], [196, 420], [380, 500], [196, 745]]) { await page.mouse.click(x, y); await page.mouse.click(x, y); }
    await page.keyboard.press('Escape');
    await page.goto('/#dash');
    await page.reload();
    await ventana.locator('.pu-sitio').nth(1).dblclick();
    await expect(onb(page)).toHaveCount(1);
    await page.goBack();
    await page.reload();
    await ventana.locator('[data-lugar="nequi"]').click();
    await page.fill('#lugar-monto', '0');
    await seguir(page);
    await expect(onb(page)).toHaveCount(0);
    await expect(ventana).toBeHidden();
    expect((await guardado(page)).cuentas).toEqual([['Nequi', 0]]);
    expect(errores).toEqual([]);
  });
}
