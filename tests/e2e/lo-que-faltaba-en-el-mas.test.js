/**
 * lo-que-faltaba-en-el-mas.test.js - los datos nuevos del + en el teléfono
 * (ADR 376): deudas, tarjeta con cupo, "¿Ya te llegó?" y los meses del fondo,
 * en los tres niveles.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';

test.use({ viewport: { width: 390, height: 844 } });

const HOY = '2026-12-22';
const cta = (id, nombre, banco, saldo) => ({ id, nombre, banco, tipo: 'Ahorros', saldo, activa: true });
const DEUDA = { id: 'd', tipo: 'deuda-entidad', descripcion: 'Davivienda', categoria: 'Libre inversión', saldoTotal: 900000, cuotaMensual: 150000, tasa: 0, diaPago: 28, frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-12-01' };
const FIJO = { id: 'f', tipo: 'fijo', descripcion: 'Arriendo', monto: 500000, frecuencia: 'Mensual', diaPago: 28, activo: true, fechaCreacion: '2026-12-01' };
const NIVELES = ['principiante', 'intermedio', 'avanzado'];
const datos = page => page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')));

async function abrir(page, lugar, { nivel = 'intermedio', ...extra } = {}) {
  await page.clock.setFixedTime(new Date(`${HOY}T10:00:00`));
  const base = estadoBase({ cuentas: [cta('a', 'Bancolombia', 'Bancolombia', 1000000), cta('b', 'Nequi', 'Nequi', 200000)], compromisos: [DEUDA, FIJO], ...extra });
  await sembrar(page, { ...base, config: { ...base.config, nivel } });
  await page.goto(`/#${lugar}`);
  await page.waitForSelector('.section.active');
}
const elMas = page => page.locator('.sidebar [data-action="registrar-segun-seccion"]:visible').first().click();
const hoja = (page, nombre) => page.click(`#mano-form [data-hoja="${nombre}"]`);
const escribir = async (page, nombre, valor) => { await hoja(page, nombre); await page.fill('#mano-casilla', valor); await page.click('#mano-mini [data-action="mano-casilla"]'); };
const guardar = page => page.click('#mano-pie [data-action="mano-guardar"]');
const mas = page => page.click('.mano-mas__ver');

async function aDeudas(page, clase, opciones) {
  await abrir(page, 'compromisos', opciones);
  await page.locator('[data-lente="deuda"]:visible, [data-filtro="deuda"]:visible, a[href="#deudas"]:visible').first().click();
  await elMas(page);
  await page.click(`#modal-anotar [data-clase="${clase}"]`);
}

for (const nivel of NIVELES) {
  test(`una deuda con un banco: interés al mes, se paga sola y datos para pagar (${nivel})`, async ({ page }) => {
    await aDeudas(page, 'banco', { nivel });
    await page.fill('#mano-monto', '5200000');
    await page.fill('#mano-nombre', 'Banco de Bogotá');
    await hoja(page, 'interes');
    await expect(page.locator('#mano-mini [data-valor="mensual"]')).toHaveAttribute('aria-pressed', 'true');
    await page.fill('#mano-casilla', '1,4');
    await page.click('#mano-mini [data-action="mano-casilla"]');
    await expect(page.locator('#mano-form [data-hoja="interes"]')).toContainText('1,4 % al mes');
    await mas(page);
    await page.click('[data-campo="automatico"]');
    await guardar(page);
    await expect(page.locator('#mano-error-como')).toHaveText('Para que se pague sola, escribe la cuota.');
    await escribir(page, 'cuota', '280000');
    await hoja(page, 'dia');
    await page.click('#mano-mini [data-campo="diaPago"][data-valor="28"]');
    await expect(page.locator('#mano-si')).toContainText('El 28 de cada mes sale de Bancolombia');
    await hoja(page, 'pago');
    await page.fill('#mano-casilla', '4111 1111 1111 1111');
    await page.click('#mano-mini [data-action="mano-casilla"]');
    await expect(page.locator('#mano-error-casilla')).toContainText('Finko no lo guarda');
    await page.fill('#mano-casilla', '310 456 7890');
    await page.click('#mano-mini [data-action="mano-casilla"]');
    await guardar(page);
    await expect(page.getByText('Quedó en Deudas')).toBeVisible();
    await expect.poll(async () => (await datos(page)).compromisos.find(c => c.descripcion === 'Banco de Bogotá')).toMatchObject({ tasa: 0.014, tasaUnidad: 'mensual', debitoAutomatico: true, cuentaDebitoId: 'a', cuotaMensual: 280000, diaPago: 28, datosPago: { llave: { tipo: 'Celular', valor: '3104567890' } } });
    expect((await datos(page)).cuentas.map(c => c.saldo)).toEqual([1000000, 200000]);
    await page.locator('.fk-toast').getByRole('button', { name: 'Ver' }).click();
    await expect(page.locator('#modal-deuda [data-action="pago-copiar"]')).toBeVisible();
    await expect(page.locator('#modal-deuda')).toContainText('310 456 7890');
  });

  test(`una tarjeta con su cupo se crea desde Cuenta (${nivel})`, async ({ page }) => {
    await abrir(page, 'tesoreria', { nivel });
    await elMas(page);
    await page.locator('#modal-mano [data-action="mano-cambiar"]:visible').click();
    await page.click('[data-action="mano-tipo"][data-tipo="cuenta"]');
    await page.click('[data-action="mano-camino"][data-tipo="tarjeta"]');
    await page.fill('#mano-monto', '640000');
    await page.fill('#mano-nombre', 'Davivienda Oro');
    await guardar(page);
    await expect(page.locator('#modal-mano').getByText('Escribe el cupo de la tarjeta.')).toBeVisible();
    await escribir(page, 'cupo', '2500000');
    await expect(page.locator('#mano-queda')).toContainText('En total debes $1.540.000');
    await guardar(page);
    await expect.poll(async () => (await datos(page)).compromisos.at(-1)).toMatchObject({ categoria: 'Tarjeta de crédito', cupoTotal: 2500000, saldoTotal: 640000 });
    await page.getByRole('button', { name: 'Deshacer' }).click();
    await expect.poll(async () => (await datos(page)).compromisos.length).toBe(2);
  });

  test(`un ingreso que no ha llegado no suma, e Inicio pregunta ese día (${nivel})`, async ({ page }) => {
    await abrir(page, 'dash', { nivel });
    await elMas(page);
    await page.click('#modal-mano [data-action="apunte-opcion"][data-tipo="ingreso"]');
    await page.click('[data-action="apunte-por-llegar"]');
    await page.fill('#mano-monto', '250000');
    await page.fill('#mano-nombre', 'Trabajo extra');
    await guardar(page);
    await expect(page.locator('#modal-mano').getByText('Elige qué día llega.')).toBeVisible();
    await hoja(page, 'llegaEl');
    await page.click(`#mano-mini [data-calf-dia="${HOY}"]`);
    await expect(page.locator('#mano-queda')).toContainText('No suma a tu dinero');
    await guardar(page);
    await expect.poll(async () => (await datos(page)).ingresos.length).toBe(1);
    expect((await datos(page)).cuentas[0].saldo).toBe(1000000);
    const pregunta = page.locator('[data-clave^="llega:"]').first();
    await expect(pregunta).toContainText('¿Ya te llegó?');
    await pregunta.locator('[data-action="ingreso-llego"]').click();
    await expect.poll(async () => (await datos(page)).cuentas[0].saldo).toBe(1250000);
    await expect.poll(async () => (await datos(page)).ingresosPuntuales.length).toBe(1);
  });

  test(`el fondo empieza desde su sección, con los meses que se eligen (${nivel})`, async ({ page }) => {
    await abrir(page, 'fondo', { nivel });
    await page.getByRole('button', { name: 'Empezar mi fondo' }).click();
    await page.click('#modal-anotar[data-open] [data-action="mano-abrir"][data-tipo="fondo"]');
    await page.fill('#mano-monto', '50000');
    await mas(page);
    await hoja(page, 'meses');
    await expect(page.locator('#mano-mini')).toContainText('$1.500.000');
    await page.click('#mano-mini [data-campo="meses"][data-valor="1"]');
    await expect(page.locator('#mano-queda')).toContainText('Llevas $50.000 de $500.000');
    await guardar(page);
    await expect.poll(async () => (await datos(page)).ahorro.fondoEmergencia).toMatchObject({ activo: true, metaMeses: 1 });
  });
}

test('lo que fió la tienda no pide cuotas ni interés', async ({ page }) => {
  await aDeudas(page, 'tienda');
  await page.fill('#mano-monto', '40000');
  await page.fill('#mano-nombre', 'Donde Rosa');
  await expect(page.locator('#mano-form [data-hoja="interes"], #mano-form [data-hoja="cuota"]')).toHaveCount(0);
  await expect(page.locator('#mano-si')).toContainText('sin cuotas ni interés');
  await guardar(page);
  await expect.poll(async () => (await datos(page)).compromisos.at(-1)).toMatchObject({ tipo: 'deuda-personal', cuotaMensual: 0, diaPago: null });
});

test('en un almacén, las cuotas que faltan dicen cuándo termina', async ({ page }) => {
  await aDeudas(page, 'almacen');
  await page.fill('#mano-monto', '600000');
  await escribir(page, 'cuotasRestantes', '6');
  await hoja(page, 'dia');
  await page.click('#mano-mini [data-campo="diaPago"][data-valor="28"]');
  await expect(page.locator('#mano-si')).toContainText('Terminas en mayo de 2027');
});

test('las secciones ya no repiten el +: ni "Agregar una deuda" ni "Ingreso fijo"', async ({ page }) => {
  await abrir(page, 'tesoreria', { ingresos: [{ id: 'i', descripcion: 'Sueldo', monto: 1500000, frecuencia: 'Mensual', diaPago: 30, activo: true, fechaCreacion: '2026-12-01' }] });
  await expect(page.locator('#ingresos-altas')).toBeHidden();
  await page.goto('/#deudas');
  await expect(page.getByRole('button', { name: 'Agregar una deuda' })).toHaveCount(0);
});
