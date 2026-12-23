/**
 * boton-central.test.js - el "+" del teléfono según la sección (ADR 293). En
 * Día a día, Fijos, Deudas y Límites pregunta lo de ahí; en Inicio abre
 * "Apunte rápido" (apunte.test.js) y en las demás
 * "¿Qué anotamos?", con lo del lugar primero (ADR 288).
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';

test.use({ viewport: { width: 390, height: 844 } });

const CUENTA = { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 500000, activa: true, fechaCreacion: '2026-07-01T00:00:00.000Z' };

const LUGARES = [
  ['movimientos', 'Gasto', 'Algo que pagaste'], ['agenda', 'Gasto', 'Algo que pagaste'],
  ['analisis', 'Gasto', 'Algo que pagaste'], ['config', 'Gasto', 'Algo que pagaste'],
  ['fondo', 'Fondo', 'Estás en Fondo'],
  ['apartados', 'Reserva', 'Estás en Reservas'], ['metas', 'Meta', 'Estás en Metas'], ['inversion', 'Inversión', 'Estás en Inversión'],
  ['personales', 'Me deben', 'Estás en Me deben'], ['tesoreria', 'Cuenta', 'Estás en Mis cuentas'],
];

for (const [hash, nombre, donde] of LUGARES) {
  test(`en #${hash} abre "¿Qué anotamos?" y sugiere ${nombre}`, async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
    await page.goto(`/#${hash}`);
    await page.waitForSelector(`#sec-${hash}.active`, { timeout: 10_000 });
    const central = page.locator('.nav-item--registrar');
    await expect(central).toHaveAttribute('aria-label', 'Registrar: gasto, ingreso, pago o ahorro');
    await central.click();
    await expect(page.locator('.modal-overlay[data-open]')).toHaveCount(1);
    await expect(page.locator('#anotar-titulo')).toHaveText('¿Qué anotamos?');
    await expect(page.locator('.mano-sugerido b')).toHaveText(nombre);
    await expect(page.locator('.mano-sugerido')).toContainText(donde);
    await page.click('.mano-sugerido');
    await expect(page.locator('#modal-mano[data-open] #mano-titulo')).toHaveText(nombre);
    await expect(page.locator('.modal-overlay[data-open]')).toHaveCount(1);
  });
}

// ── EL + SEGÚN LA SECCIÓN (ADR 293) ──────────────────────────────

const HOY = '2026-12-22';
const DEUDA = { id: 'd', tipo: 'deuda-entidad', descripcion: 'Davivienda', categoria: 'Libre inversión', saldoTotal: 900000, cuotaMensual: 150000, tasa: 0, diaPago: 18, frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-12-01' };
const ARRIENDO = { id: 'f', tipo: 'fijo', descripcion: 'Arriendo', categoria: 'Arriendo', monto: 300000, frecuencia: 'Mensual', diaPago: 26, activo: true, fechaCreacion: '2026-12-01' };
const datos = page => page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')));

async function abrirEn(page, hash, extra = {}, detalle = '') {
  await page.clock.setFixedTime(new Date(`${HOY}T10:00:00`));
  await sembrar(page, estadoBase({ cuentas: [CUENTA], compromisos: [DEUDA, ARRIENDO], ...extra }));
  await page.goto(`/#${hash}`);
  await page.reload();
  await page.waitForSelector('.section.active');
  if (detalle) {
    await page.locator(detalle).first().click();
    await page.click('.sidebar--hoja .nav-item--registrar');
  } else await page.click('.nav-item--registrar');
  await expect(page.locator('#modal-anotar[data-open]')).toHaveCount(1);
  await expect(page.locator('.modal-overlay[data-open]')).toHaveCount(1);
}
const guardar = page => page.click('#mano-pie [data-action="mano-guardar"]');

for (const [hash, titulo, formas] of [
  ['gast', '¿En qué gastaste?', ['Hablar', 'Tomar foto', 'Subir foto o PDF', 'Pegar mensaje']],
  ['fijos', '¿Qué pago fijo es?', ['Foto o PDF de la factura', 'Hablar', 'Pegar mensaje']],
  ['deudas', '¿Qué deuda es?', ['Hablar', 'Extracto o comprobante', 'Pegar mensaje']],
  ['presupuesto', '¿Cuál es tu límite?', ['Hablar']],
]) {
  test(`en #${hash} pregunta "${titulo}"`, async ({ page }) => {
    await page.addInitScript(() => { window.SpeechRecognition ??= class {}; });
    await abrirEn(page, hash);
    await expect(page.locator('#anotar-titulo')).toHaveText(titulo);
    await expect(page.locator('#modal-anotar')).toHaveAttribute('data-parte', hash);
    await expect(page.locator('.ano-forma')).toHaveText(formas);
    await page.click('[data-action="anotar-otra-cosa"]');
    await expect(page.locator('#modal-mano[data-open] #mano-titulo')).toHaveText('¿Qué es?');
  });
}

test('en Día a día, tocar con qué se pagó abre el gasto con esa cuenta', async ({ page }) => {
  await abrirEn(page, 'gast');
  await page.click('.ano-cuenta');
  await expect(page.locator('#mano-titulo')).toHaveText('Gasto');
  await expect(page.locator('#mano-form [data-hoja="cuenta"]')).toContainText('Nequi');
});

test('en Fijos se paga el que falta con dos toques', async ({ page }) => {
  await abrirEn(page, 'fijos');
  await page.click('[data-action="mano-abrir"][data-id="f"]');
  await expect(page.locator('#mano-monto')).toHaveValue('300.000');
  await guardar(page);
  await expect(page.getByText('Quedó en Fijos')).toBeVisible();
  await expect.poll(async () => (await datos(page)).gastos.map(g => [g.compromisoId, g.monto])).toEqual([['f', 300000]]);
  // Sin nada por pagar, lo que se ofrece es crear.
  await page.click('.nav-item--registrar');
  await expect(page.locator('#anotar-cuerpo')).toContainText('¿Qué quieres crear?');
  await expect(page.locator('.ano-caminos')).toHaveCount(0);
});

test('en Fijos se crea uno por lo que es', async ({ page }) => {
  await abrirEn(page, 'fijos');
  await page.click('[data-action="anotar-opcion"][data-valor="fijos"]');
  await page.click('[data-clase="servicio"]');
  await expect(page.locator('label[for="mano-nombre"]')).toHaveText('¿Qué servicio es?');
  await page.fill('#mano-monto', '48000');
  await page.fill('#mano-nombre', 'Gas');
  await page.click('[data-campo="cada"][data-valor="Bimestral"]');
  await guardar(page);
  await expect.poll(async () => (await datos(page)).compromisos.filter(c => c.id !== 'f' && c.tipo === 'fijo').map(c => [c.descripcion, c.frecuencia, c.categoria])).toEqual([['Gas', 'Bimestral', 'Servicios públicos']]);
});

test('en Deudas se agrega lo que se le debe a una persona, con su fecha', async ({ page }) => {
  await abrirEn(page, 'deudas');
  await page.click('[data-action="anotar-opcion"][data-valor="deudas"]');
  await page.click('[data-clase="persona"]');
  await page.fill('#mano-monto', '200000');
  await page.fill('#mano-nombre', 'Ana');
  await page.click('#mano-form [data-hoja="dia"]');
  await page.click('#mano-mini [data-campo="diaPago"][data-valor="30"]');
  await expect(page.locator('#mano-form [data-hoja="dia"]')).toContainText('El 30 de diciembre');
  await guardar(page);
  await expect.poll(async () => (await datos(page)).compromisos.filter(c => c.tipo === 'deuda-personal').map(c => [c.saldoTotal, c.fechaInicio])).toEqual([[200000, '2026-12-30']]);
});

test('en Límites se pone uno de una sola parte', async ({ page }) => {
  await abrirEn(page, 'presupuesto', { gastos: [{ id: 'g', monto: 46000, categoria: 'Restaurantes', subcategoriaId: 'rest-domicilio', nota: 'Pizza', fecha: '2026-12-10', cuentaId: 'c1' }] });
  await page.click('[data-solo="parte"]');
  await page.fill('#mano-monto', '80000');
  await page.click('#mano-form [data-campo="categoria"][data-valor="Restaurantes"]');
  await guardar(page);
  await expect(page.locator('#mano-error-parte')).toHaveText('Elige cuál parte.');
  await page.click('[data-campo="subcategoriaId"][data-valor="rest-domicilio"]');
  await expect(page.locator('#mano-queda')).toContainText('Te quedan $34.000');
  await guardar(page);
  await expect.poll(async () => (await datos(page)).presupuestos.map(p => [p.categoria, p.soloParte, p.subcategorias])).toEqual([['Restaurantes', true, { 'rest-domicilio': 80000 }]]);
});

test('lo que no es de la sección lo dice, y se queda donde estaba', async ({ page }) => {
  await abrirEn(page, 'deudas');
  await page.fill('#anotar-texto', 'Almuerzo 18 mil');
  await expect(page.locator('.ano-parece')).toContainText('Esto parece un gasto');
  await expect(page.locator('.ano-parece')).toContainText('Se guarda en Día a día. Tú sigues en Deudas.');
  await page.click('#anotar-pie .ini-boton--dinero');
  await expect(page.getByText('Quedó en Día a día')).toBeVisible();
  await expect(page).toHaveURL(/#deudas$/);
  await expect.poll(async () => (await datos(page)).gastos.map(g => g.monto)).toEqual([18000]);
});

test('"No, es una deuda" pregunta cuál, con el valor puesto', async ({ page }) => {
  await abrirEn(page, 'deudas');
  await page.fill('#anotar-texto', 'Almuerzo 18 mil');
  await page.click('[data-action="anotar-no-es"]');
  await expect(page.locator('#mano-arriba')).toHaveText('¿Qué deuda es?');
  await page.click('[data-clase="persona"]');
  await expect(page.locator('#mano-monto')).toHaveValue('18.000');
});

test('dentro de una deuda, el + la trae elegida', async ({ page }) => {
  await abrirEn(page, 'deudas', {}, '[data-action="deuda-ver"][data-id="d"]');
  await expect(page.locator('#anotar-titulo')).toHaveText('¿Cuánto abonaste?');
  await expect(page.locator('.ano-elegido')).toContainText('Davivienda');
  await page.fill('#anotar-texto', '500 mil');
  await expect(page.locator('#anotar-cuerpo')).toContainText('Davivienda');
  await page.fill('#anotar-texto', '');
  await page.click('.ano-elegido [data-valor="150000"]');
  await expect(page.locator('#mano-queda')).toHaveText('Quedas debiendo $750.000.');
  await guardar(page);
  await expect.poll(async () => (await datos(page)).compromisos.find(c => c.id === 'd').saldoTotal).toBe(750000);
  // La copia de la barra se fue con la hoja: queda un solo botón de Registrar.
  await expect(page.locator('.nav-item--registrar')).toHaveCount(1);
});

test('dentro de un pago fijo, la barra también lleva a otra sección', async ({ page }) => {
  await abrirEn(page, 'fijos', {}, '[data-action="fijo-ver"][data-id="f"]');
  await expect(page.locator('#anotar-titulo')).toHaveText('¿Cuánto pagaste?');
  await page.click('#modal-anotar [data-action="modal-close"]');
  await page.locator('[data-action="fijo-ver"][data-id="f"]').first().click();
  await page.click('.sidebar--hoja a[href="#dash"]');
  await expect(page.locator('.modal-overlay[data-open]')).toHaveCount(0);
  await expect(page).toHaveURL(/#dash$/);
});

test('la primera foto avisa a dónde va antes de abrir la cámara', async ({ page }) => {
  await abrirEn(page, 'gast');
  await page.click('[data-action="anotar-archivo"][data-fuente="archivo"]');
  await expect(page.locator('#anotar-mini')).toContainText('Antes de la primera foto');
  const [elegir] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-action="anotar-aviso-visto"]')]);
  expect(elegir).toBeTruthy();
});

for (const ancho of [320, 360, 430]) {
  test(`a ${ancho}px caben las cuatro secciones`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 780 });
    for (const hash of ['gast', 'fijos', 'deudas', 'presupuesto']) {
      await abrirEn(page, hash, { compromisos: [{ ...DEUDA, descripcion: 'Cooperativa de ahorro y crédito de los trabajadores del departamento' }, ARRIENDO] });
      const seSale = await page.evaluate(() => [...document.querySelectorAll('#modal-anotar :is(button, p, b, span)')].filter(e => e.checkVisibility() && (e.getBoundingClientRect().right > window.innerWidth + 0.5 || e.getBoundingClientRect().left < -0.5 || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline')).map(e => e.className || e.textContent));
      expect(seSale, hash).toEqual([]);
    }
  });
}
