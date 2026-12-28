/**
 * regreso.test.js - "Qué bueno verte" y la hoja "Ponte al día" (REG.1, ADR 268 y 337).
 *
 * Cubre en el navegador, en el teléfono:
 * - La ventana sube tras varios días sin anotar, una vez al día hasta ponerse
 *   al día (ADR 341), y nunca sobre otra. Si la hoja no se termina, Inicio guarda "Sigue donde ibas".
 * - Corregir el saldo y marcar un pago explica la diferencia, y "Listo" deja
 *   el pago, el ajuste y la cuenta como la persona dijo.
 * - Salir a contar un gasto conserva lo escrito.
 * - 320 px con la letra al 130 %: nada se desborda.
 * - Quien anotó hace poco, y escritorio, no la ven.
 * - ADR 295: el pago queda en el día en que vencía (o en el que se diga), el
 *   sueldo que debió llegar se pregunta.
 */

import { test, expect } from '@playwright/test';
import { sembrarSiVacio, estadoBase, leerEstado } from './helpers/estado.js';

const HOY = new Date('2026-12-22T10:00:00');
const CREADO = '2026-12-01T15:00:00.000Z';

const estado = (fechaGasto = '2026-12-10') => estadoBase({
  config: { regresoVisto: null },
  perfil: { nombre: 'Laura', smmlv: 1750905 },
  cuentas: [
    { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 842_000, activa: true, fechaCreacion: CREADO },
    { id: 'c2', nombre: 'Efectivo', tipo: 'Efectivo', saldo: 120_000, activa: true, fechaCreacion: CREADO },
  ],
  gastos: [{ id: 'g1', monto: 42_000, categoria: 'Mercado', fecha: fechaGasto, cuentaId: 'c1' }],
  compromisos: [
    { id: 'k1', descripcion: 'EPM', tipo: 'fijo', categoria: 'Servicios', monto: 180_000, frecuencia: 'Mensual', diaPago: 18, activo: true, fechaCreacion: CREADO },
    { id: 'k2', descripcion: 'Claro', tipo: 'fijo', categoria: 'Servicios', monto: 95_000, frecuencia: 'Mensual', diaPago: 24, activo: true, fechaCreacion: CREADO },
  ],
});

async function abrir(page, st = estado()) {
  await page.clock.setFixedTime(HOY);
  await sembrarSiVacio(page, st);
  await page.goto('/#dash');
  await page.waitForSelector('#sec-dash.active');
}

const ventana = (page) => page.locator('#modal-verte[data-open]');
const tarjeta = (page) => page.locator('#panel-regreso');
const nequi = (page) => page.locator('[data-regreso-cuenta="c1"]');

test.describe('REG.1 - volver a Finko (ADR 268)', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('saluda sin contar los días; "Ahora no" la cierra por hoy y vuelve al día siguiente', async ({ page }) => {
    await abrir(page);
    await expect(ventana(page)).toContainText('Qué bueno verte, Laura');
    await expect(ventana(page)).toContainText('Revisemos cuánto tienes hoy y un pago.');
    await expect(ventana(page)).not.toContainText(/\d+ días/);
    await ventana(page).getByRole('button', { name: 'Ahora no' }).tap();
    await expect(ventana(page)).toHaveCount(0);
    await expect(tarjeta(page)).toBeHidden();
    // Lo pendiente sigue en Inicio.
    await expect(page.locator('#panel-atencion-hoy')).toContainText('EPM');
    await expect.poll(async () => (await leerEstado(page)).config?.regresoVisto).toBe('2026-12-22');
    await page.reload();
    await page.waitForSelector('#sec-dash.active');
    await page.waitForTimeout(500);
    await expect(ventana(page)).toHaveCount(0);

    await page.clock.setFixedTime(new Date('2026-12-23T10:00:00'));
    await page.reload();
    await page.getByRole('button', { name: 'Ponerme al día' }).tap();
    await page.getByRole('button', { name: 'Listo, estoy al día' }).tap();
    await expect.poll(async () => (await leerEstado(page)).config?.regresoDesde).toBeNull();
    await page.clock.setFixedTime(new Date('2026-12-24T10:00:00'));
    await page.reload();
    await page.waitForSelector('#sec-dash.active');
    await page.waitForTimeout(500);
    await expect(ventana(page)).toHaveCount(0);
  });

  test('con otra ventana abierta o en otra sección espera a la próxima (ADR 337)', async ({ page }) => {
    await abrir(page, { ...estado(), config: { ...estado().config, ultimaVersionVista: 0 } });
    await expect(page.locator('.modal--novedades')).toBeVisible();
    await expect(ventana(page)).toHaveCount(0);
    await page.locator('.modal--novedades [data-role="cerrar"]').tap();
    await expect.poll(async () => (await leerEstado(page)).config?.ultimaVersionVista).toBeGreaterThan(0);
    await page.goto('/#gast');
    await page.reload();
    await page.waitForSelector('#sec-gast.active');
    await page.waitForTimeout(500);
    await expect(ventana(page)).toHaveCount(0);
    await page.evaluate(() => { location.hash = '#dash'; });
    await page.waitForSelector('#sec-dash.active');
    await page.reload();
    await expect(ventana(page)).toBeVisible();
  });

  test('pasa axe en claro y en oscuro, y si se cierra a medias queda "Sigue donde ibas"', async ({ page }) => {
    await abrir(page);
    await expect(ventana(page)).toBeVisible();
    await page.waitForTimeout(400);
    await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
    for (const tema of ['claro', 'oscuro']) {
      if (tema === 'oscuro') await page.evaluate(() => document.body.classList.remove('light-theme'));
      const faltas = await page.evaluate(async () => (await window.axe.run('#modal-verte')).violations.map(v => v.id));
      expect(faltas, tema).toEqual([]);
    }
    await page.getByRole('button', { name: 'Ponerme al día' }).tap();
    await page.locator('#modal-regreso .modal__close').tap();
    await expect(tarjeta(page)).toContainText('Falta confirmar cuánto tienes hoy.');
    await tarjeta(page).getByRole('button', { name: 'Ahora no' }).tap();
    await expect(tarjeta(page)).toBeHidden();
  });

  test('corregir el saldo y marcar EPM: lo explica y queda anotado', async ({ page }) => {
    await abrir(page);
    await page.getByRole('button', { name: 'Ponerme al día' }).tap();
    await expect(nequi(page)).toHaveValue('842.000');
    await nequi(page).tap();
    const bandeja = page.locator('.bandeja--flotante');
    await expect(bandeja).toBeVisible();
    await nequi(page).fill('610000');
    await bandeja.locator('[data-kp-listo]').tap();
    await expect(page.locator('#regreso-diferencia')).toContainText('$232.000 menos, sin detalle');
    await page.locator('.regreso__opcion', { hasText: 'Sí' }).tap();
    await expect(page.locator('#regreso-diferencia')).toContainText('$180.000 son de EPM y $52.000 quedan sin detalle');
    await page.getByRole('button', { name: 'Listo, estoy al día' }).tap();
    await expect(page.locator('.regreso-fin')).toContainText('Ya estás al día');
    await expect(page.locator('.regreso-fin')).toContainText('$730.000');
    await expect(page.locator('.regreso-fin')).toContainText('Claro, $95.000, el jueves 24');

    await expect.poll(async () => (await leerEstado(page)).cuentas.find(c => c.id === 'c1').saldo).toBe(610_000);
    const st = await leerEstado(page);
    expect(st.gastos.find(g => g.compromisoId === 'k1')).toMatchObject({ monto: 180_000, cuentaId: 'c1', fecha: '2026-12-18' });
    expect(st.ajustesSaldo).toHaveLength(1);
    expect(st.ajustesSaldo[0]).toMatchObject({ cuentaId: 'c1', monto: -52_000, saldoDespues: 610_000 });

    await page.getByRole('button', { name: 'Ver mi Inicio' }).tap();
    await expect(tarjeta(page)).toBeHidden();
    await expect(page.locator('#panel-atencion-hoy')).not.toContainText('EPM');
  });

  test('borrar el saldo de una cuenta y no escribir otro la deja como estaba', async ({ page }) => {
    await abrir(page);
    await page.getByRole('button', { name: 'Ponerme al día' }).tap();
    await nequi(page).fill('');
    await expect(page.locator('#regreso-diferencia')).toBeEmpty();
    await page.getByRole('button', { name: 'Listo, estoy al día' }).tap();
    await expect.poll(async () => (await leerEstado(page)).config.regresoDesde).toBeNull();
    expect((await leerEstado(page)).cuentas[0].saldo).toBe(842_000);
  });

  test('salir a contar un gasto no pierde lo escrito', async ({ page }) => {
    await abrir(page);
    await page.getByRole('button', { name: 'Ponerme al día' }).tap();
    await nequi(page).fill('610000');
    await page.locator('.regreso__opcion', { hasText: 'Sí' }).tap();
    await page.locator('[data-destino="gasto-elegir-forma"]').tap();
    await expect(page.locator('#modal-regreso')).not.toHaveAttribute('data-open', '');
    await expect(page.locator('.modal-overlay[data-open]')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(tarjeta(page)).toContainText('Sigue donde ibas');
    await tarjeta(page).getByRole('button', { name: 'Seguir' }).tap();
    await expect(nequi(page)).toHaveValue('610.000');
    await expect(page.locator('#regreso-diferencia')).toContainText('$180.000 son de EPM');
  });

  test('tras un mes o más empieza desde hoy, sin pedir recordar', async ({ page }) => {
    const st = estado('2026-10-10');
    for (const x of [...st.cuentas, ...st.compromisos]) x.fechaCreacion = '2026-10-01T15:00:00.000Z';
    await abrir(page, st);
    await page.getByRole('button', { name: 'Empezar desde hoy' }).tap();
    await expect(page.locator('#form-regreso')).toContainText('¿Tienes esto hoy?');
    await expect(page.locator('#form-regreso')).not.toContainText('Si recuerdas algo más');
  });

  test('pregunta por el sueldo que debió llegar y deja cambiar el día del pago (ADR 295 D4)', async ({ page }) => {
    const st = estado();
    st.ingresos = [{ id: 'i1', descripcion: 'Sueldo', monto: 2_000_000, frecuencia: 'Mensual', diaPago: 15, categoria: 'Salario', cuentaId: 'c1', activo: true, fechaCreacion: CREADO }];
    await abrir(page, st);
    await page.getByRole('button', { name: 'Ponerme al día' }).tap();
    const cobro = page.locator('[data-regreso-cobro]');
    await expect(cobro).toContainText('Sueldo$2.000.000, el 15 de dic');
    await nequi(page).fill('2600000');
    await cobro.locator('.regreso__opcion', { hasText: 'Sí' }).tap();
    const pago = page.locator('[data-regreso-pago="k1"]');
    await expect(pago.locator('[data-regreso-fecha]')).toBeHidden();
    await pago.locator('.regreso__opcion', { hasText: 'Sí' }).tap();
    await expect(pago.locator('[data-regreso-fecha]')).toHaveValue('2026-12-18');
    await pago.locator('[data-regreso-fecha]').fill('2026-12-20');
    await expect(page.locator('#regreso-diferencia')).toHaveText('Contando $2.000.000 de Sueldo, hay $242.000 menos: $180.000 son de EPM y $62.000 quedan sin detalle. No pasa nada si no te acuerdas.');
    await page.getByRole('button', { name: 'Listo, estoy al día' }).tap();
    await expect.poll(async () => (await leerEstado(page)).cuentas.find(c => c.id === 'c1').saldo).toBe(2_600_000);
    const fin = await leerEstado(page);
    expect(fin.ingresosPuntuales).toHaveLength(1);
    expect(fin.ingresosPuntuales[0]).toMatchObject({ ingresoId: 'i1', fecha: '2026-12-15', monto: 2_000_000, cuentaId: 'c1' });
    expect(fin.gastos.find(g => g.compromisoId === 'k1').fecha).toBe('2026-12-20');
    expect(fin.ajustesSaldo.map(a => a.monto)).toEqual([-62_000]);
  });

  test('con un solo gasto anotado también saluda, y al cerrar siguen los primeros pasos (ADR 295 D5)', async ({ page }) => {
    await abrir(page, { ...estado(), compromisos: [] });
    await expect(page.locator('#sec-dash')).toHaveAttribute('data-llegada', 'primer-gasto');
    await ventana(page).getByRole('button', { name: 'Ahora no' }).tap();
    await expect(ventana(page)).toHaveCount(0);
    await expect(page.locator('#panel-primeros-pasos')).toBeVisible();
  });

  test('quien anotó hace poco no la ve', async ({ page }) => {
    await abrir(page, estado('2026-12-20'));
    await expect(page.locator('#panel-atencion-hoy')).toBeVisible();
    await expect(ventana(page)).toHaveCount(0);
  });

  test('a 320 px con la letra al 130 % nada se desborda', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await abrir(page);
    await page.addStyleTag({ content: 'html { font-size: 20.8px !important; }' });
    const desborda = (sel) => page.evaluate((s) => [...document.querySelectorAll(`${s}, ${s} *`)]
      .filter(e => !e.closest('.sr-only, svg') && e.clientWidth > 0 && getComputedStyle(e).display !== 'inline' && e.scrollWidth > e.clientWidth + 1)
      .map(e => e.className), sel);
    expect(await desborda('#modal-verte')).toEqual([]);
    // Los dos botones y Tino entero caben sin desplazar.
    for (const s of ['.verte__tino', '.verte__si', '.verte__no']) await expect(page.locator(s)).toBeInViewport({ ratio: 1 });
    await page.getByRole('button', { name: 'Ponerme al día' }).tap();
    await nequi(page).fill('610000');
    expect(await desborda('#form-regreso')).toEqual([]);
    await page.getByRole('button', { name: 'Listo, estoy al día' }).tap();
    expect(await desborda('.regreso-fin')).toEqual([]);
  });
});

test('escritorio no la muestra', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await abrir(page);
  await page.waitForTimeout(500);
  await expect(ventana(page)).toHaveCount(0);
});
