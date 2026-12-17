/**
 * primera-cuenta-e-ingresos.test.js - Etapa 2 (MEJ.2, ADR 227): primera
 * cuenta e ingresos.
 *
 * Lo que los unitarios no cubren:
 * - D1: en el teléfono, el "+" de Mis cuentas abre "Agregar" con "Dinero
 *   que entra"; cada fila cierra la hoja y abre su formulario de siempre.
 * - D2: el botón central dice lo que abre.
 * - D3: al empezar, Tino pregunta dónde manejas tu dinero; "Cuenta de
 *   nómina" abre "Agregar" ya en ese tipo y, guardada la cuenta, ofrece
 *   anotar el salario con lo que ya se sabe puesto. "Lo hago después" entra
 *   a Inicio (lo cubre smoke.test.js).
 * - D4: los tipos de ingreso en grupos, en el navegador de verdad.
 * - D5: el ingreso de una vez que parece el salario pregunta si es ese.
 * - D6: archivar una cuenta desde su ficha, deshacerlo, verla en "Cuentas
 *   archivadas" y reactivarla; la cuota de manejo se apaga y se prende con
 *   ella, y la exención del 4x1000 no se duplica al volver.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';

const CREADA = '2026-01-01T00:00:00.000Z';
const CUENTA = { id: 'c1', nombre: 'Bancolombia Ahorros', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 2_400_000, activa: true, fechaCreacion: CREADA };

test.describe('ADR 227 D1: el "+" de Mis cuentas también agrega ingresos', () => {
  test.use({ viewport: { width: 393, height: 873 }, hasTouch: true });

  for (const [fila, modal] of [['Un ingreso', '#modal-ingreso-puntual'], ['Un ingreso que se repite', '#modal-ingreso']]) {
    test(`"${fila}" cierra la hoja y abre su formulario`, async ({ page }) => {
      await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
      await page.goto('/#tesoreria');
      await expect(page.locator('#sec-tesoreria.active')).toBeVisible({ timeout: 10_000 });

      const mas = page.locator('#sec-tesoreria > .section__header > .btn-primary');
      await expect(mas).toHaveAttribute('aria-label', 'Agregar una cuenta o un ingreso');
      await expect(page.locator('.nav-item--registrar')).toHaveAttribute('aria-label', 'Agregar una cuenta o un ingreso');
      await mas.click();

      const hoja = page.locator('#modal-agregar-cuenta[data-open]');
      await expect(hoja.locator('#agregar-entra')).toHaveText('Dinero que entra');
      await hoja.locator('.agregar-cuenta__titulo').getByText(fila, { exact: true }).click();

      await expect(page.locator('#modal-agregar-cuenta[data-open]')).toHaveCount(0);
      await expect(page.locator(`${modal}[data-open]`)).toBeVisible();
    });
  }
});

test.describe('ADR 227 D1: nada se sale a 320 px con la letra al 130 %', () => {
  test.use({ viewport: { width: 320, height: 640 }, hasTouch: true });

  test('la hoja "Agregar" con ingresos cabe sin desplazamiento de lado', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '20.8px'; });
    });
    await page.goto('/#tesoreria');
    await expect(page.locator('#sec-tesoreria.active')).toBeVisible({ timeout: 10_000 });
    await page.locator('#sec-tesoreria > .section__header > .btn-primary').click();
    const hoja = page.locator('#modal-agregar-cuenta[data-open]');
    await expect(hoja.locator('#agregar-entra')).toBeVisible();
    const sobra = await hoja.locator('.modal__body').evaluate(el => el.scrollWidth - el.clientWidth);
    expect(sobra).toBeLessThanOrEqual(0);
  });
});

test.describe('ADR 227 D3: la primera cuenta al empezar', () => {
  test.use({ viewport: { width: 393, height: 873 }, hasTouch: true });

  const teclear = async (zona, cifra) => { for (const t of cifra) await zona.locator(`[data-tecla="${t}"]`).first().click(); };

  test('"Cuenta de nómina" lleva a su entidad y, al guardarla, ofrece anotar el salario', async ({ page }) => {
    await page.goto('/');
    await page.locator('#onboarding [data-action="onboarding-adulto"]').click();
    await page.locator('#onboarding input[name="nombre"]').fill('Camilo');
    await page.locator('#onboarding button[type="submit"]').click();
    await page.locator('#form-onboarding-legal input[name="acepto"]').check();
    await page.locator('#form-onboarding-legal button[type="submit"]').click();
    // NIV.1 (ADR 230 D4): el nivel va antes de la primera cuenta.
    await page.locator('#onboarding [data-action="onboarding-nivel"][data-nivel="intermedio"]').click();

    const paso = page.locator('#onboarding[data-open] .onboarding-cuenta');
    await expect(paso.locator('.onboarding__tino')).toBeVisible();
    await expect(paso.locator('.onboarding-quien__t')).toHaveText(['Cuenta de nómina', 'Cuenta de ahorros', 'Cuenta corriente', 'Efectivo', 'Otra']);
    await paso.locator('[data-nomina="1"]').click();

    await expect(page.locator('#onboarding[data-open]')).toHaveCount(0);
    await expect(page.locator('#sec-tesoreria.active')).toBeVisible();
    const hoja = page.locator('#modal-agregar-cuenta[data-open]');
    await expect(hoja.locator('.agregar-cuenta__nombre')).toHaveText('Cuenta de nómina');
    await hoja.locator('[data-banco="Bancolombia"]').click();

    const form = page.locator('#modal-cuenta[data-open] #form-cuenta');
    await teclear(form.locator('[data-pregunta-on]'), ['1', '5', '0', '0', '000']);
    await form.locator('[data-preguntas-seguir]:visible').click();
    await form.locator('#form-group-4x1000 .cuenta-op').first().click();
    await form.locator('button[type="submit"]:visible').click();

    const oferta = page.locator('.modal-overlay[data-open]').filter({ has: page.locator('#confirm-title') });
    await expect(oferta.locator('#confirm-title')).toHaveText('¿Anotamos tu salario?');
    await expect(oferta.locator('.confirm__tarjeta')).toContainText('Guardaste Bancolombia');
    await oferta.getByRole('button', { name: 'Anotar mi salario' }).click();

    const ingreso = page.locator('#modal-ingreso[data-open] #form-ingreso');
    await expect(ingreso).toBeVisible();
    await expect(ingreso.locator('input[name="categoria"][value="Salario"]')).toBeChecked();
    await expect(ingreso.locator('[name="descripcion"]')).toHaveValue('Salario');
    await expect(ingreso.locator('[data-preguntas-t]')).toHaveText('¿Cuánto recibes?');
    // save() espera 200 ms antes de escribir: se lee cuando la cuenta ya está.
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1'))?.cuentas?.[0]?.id ?? ''))
      .not.toBe('');
    const cuentaId = await page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')).cuentas[0].id);
    await expect(ingreso.locator('[name="cuentaId"]')).toHaveValue(cuentaId);
  });

  test('el efectivo se guarda sin ofrecer el salario', async ({ page }) => {
    await page.goto('/');
    await page.locator('#onboarding [data-action="onboarding-adulto"]').click();
    await page.locator('#onboarding input[name="nombre"]').fill('Camilo');
    await page.locator('#onboarding button[type="submit"]').click();
    await page.locator('#form-onboarding-legal input[name="acepto"]').check();
    await page.locator('#form-onboarding-legal button[type="submit"]').click();
    await page.locator('#onboarding [data-action="onboarding-nivel"][data-nivel="principiante"]').click();
    await page.locator('#onboarding [data-action="onboarding-primera-cuenta"][data-tipo="efectivo"]').click();

    const form = page.locator('#modal-cuenta[data-open] #form-cuenta');
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cuánto efectivo tienes hoy?');
    await teclear(form.locator('[data-pregunta-on]'), ['9', '5', '000']);
    await form.locator('[data-preguntas-seguir]:visible').click();
    // El efectivo no es la cuenta de nómina: no ofrece el salario.
    await expect(page.locator('.fk-toast')).toContainText('Guardaste Efectivo');
    await expect(page.locator('#confirm-title')).toHaveCount(0);
    await expect(page.locator('#modal-ingreso[data-open]')).toHaveCount(0);
  });
});

test.describe('ADR 227 D4: los tipos de ingreso en tres grupos', () => {
  test('en escritorio, el selector va en grupos y elige un tipo nuevo', async ({ page }) => {
    await sembrar(page, estadoBase({
      cuentas: [CUENTA],
      ingresos: [{ id: 'i1', descripcion: 'Arriendo local', monto: 900_000, frecuencia: 'Mensual', diaPago: 5, categoria: 'Arriendo', cuentaId: 'c1', activo: true, fechaCreacion: '2026-01-01' }],
    }));
    await page.goto('/#tesoreria');
    await page.locator('[data-action="nuevo-ingreso"]').first().click({ timeout: 10_000 });
    const sel = page.locator('#modal-ingreso[data-open] select[name="categoria"]');
    await expect(sel.locator('optgroup')).toHaveCount(3);
    expect(await sel.locator('optgroup').evaluateAll(gs => gs.map(g => g.label))).toEqual(['Fijos', 'Variables', 'Adicionales']);
    await sel.selectOption('Horas extras');
    await expect(sel).toHaveValue('Horas extras');
  });
});

test.describe('ADR 227 D4: las tejas en grupos caben a 320 px con la letra al 130 %', () => {
  test.use({ viewport: { width: 320, height: 640 }, hasTouch: true });

  test('sin desplazamiento de lado', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '20.8px'; });
    });
    await page.goto('/#tesoreria');
    await page.locator('#sec-tesoreria > .section__header > .btn-primary').click({ timeout: 10_000 });
    await page.locator('#modal-agregar-cuenta[data-open] .agregar-cuenta__titulo').getByText('Un ingreso que se repite', { exact: true }).click();
    const form = page.locator('#modal-ingreso[data-open] #form-ingreso');
    await expect(form.locator('.ingreso-tejas__grupo')).toHaveCount(3);
    const sobra = await form.evaluate(el => el.scrollWidth - el.clientWidth);
    expect(sobra).toBeLessThanOrEqual(0);
  });
});

test.describe('ADR 227 D5: el ingreso de una vez que parece tu salario', () => {
  const SALARIO = { id: 'i1', descripcion: 'Salario', monto: 3_000_000, frecuencia: 'Mensual', diaPago: 30, categoria: 'Salario', cuentaId: 'c1', activo: true, fechaCreacion: '2026-01-01' };

  async function anotar(page, monto) {
    await sembrar(page, estadoBase({ cuentas: [CUENTA], ingresos: [SALARIO] }));
    await page.goto('/#tesoreria');
    await page.waitForSelector('#sec-tesoreria.active', { timeout: 10_000 });
    await page.click('[data-action="nuevo-ingreso-puntual"]');
    await page.waitForSelector('#modal-ingreso-puntual[data-open]');
    await page.fill('#ingreso-p-monto', String(monto));
    await page.locator('#ingreso-p-cat').selectOption('Salario');
    await page.click('#form-ingreso-puntual button[type="submit"]');
  }

  test('"Sí, es ese" lo une al fijo', async ({ page }) => {
    await anotar(page, 2_950_000);
    const hoja = page.locator('.modal-overlay[data-open]').filter({ has: page.locator('#confirm-title') });
    await expect(hoja.locator('#confirm-title')).toHaveText(/^¿Es tu Salario de [a-z]+\?$/);
    await hoja.getByRole('button', { name: 'Sí, es ese' }).click();
    await expect(page.locator('#modal-ingreso-puntual[data-open]')).toHaveCount(0);
    await expect.poll(async () => (await leerEstado(page)).ingresosPuntuales?.[0]?.ingresoId ?? null).toBe('i1');
  });

  test('"No, es otro" lo guarda suelto', async ({ page }) => {
    await anotar(page, 3_000_000);
    const hoja = page.locator('.modal-overlay[data-open]').filter({ has: page.locator('#confirm-title') });
    await hoja.getByRole('button', { name: 'No, es otro' }).click();
    await expect.poll(async () => (await leerEstado(page)).ingresosPuntuales?.length ?? 0).toBe(1);
    expect((await leerEstado(page)).ingresosPuntuales[0].ingresoId).toBeUndefined();
  });
});

test.describe('ADR 227 D6: archivar una cuenta', () => {
  test.use({ viewport: { width: 393, height: 873 }, hasTouch: true });

  const C = (o) => ({ fechaCreacion: CREADA, activa: true, ...o });
  const ESTADO = () => estadoBase({
    cuentas: [
      C({ id: 'c1', nombre: 'Bancolombia Ahorros', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 2_400_000 }),
      C({ id: 'c2', nombre: 'Davivienda Ahorros', banco: 'Davivienda', tipo: 'Ahorros', saldo: 80_000, exenta4x1000: true, cuotaManejo: { monto: 15_000, diaCobro: 5 } }),
    ],
    compromisos: [{ id: 'k1', tipo: 'fijo', descripcion: 'Cuota de manejo Davivienda Ahorros', monto: 15_000, frecuencia: 'Mensual', diaPago: 5, activo: true, cuentaId: 'c2', esCuotaManejo: true, fechaCreacion: CREADA }],
  });

  async function archivarDesdeLaFicha(page) {
    await page.locator('#lista-tesoreria .cuenta-card[data-id="c2"] .list-item__detalle').click();
    await page.locator('#modal-detalle-fila[data-open] [data-target-action="archivar-cuenta"]').click();
    const hoja = page.locator('.modal-overlay[data-open]').filter({ has: page.locator('#confirm-title') });
    await expect(hoja.locator('#confirm-title')).toHaveText('¿Archivar Davivienda?');
    await expect(hoja.locator('.confirm__efecto-t')).toContainText(['Su cuota de manejo de $15.000 se apaga mientras esté archivada']);
    await hoja.getByRole('button', { name: 'Archivar la cuenta' }).click();
  }

  test('se archiva, se deshace, se archiva otra vez y se reactiva desde la lista', async ({ page }) => {
    await sembrar(page, ESTADO());
    await page.goto('/#tesoreria');
    await expect(page.locator('#sec-tesoreria.active')).toBeVisible({ timeout: 10_000 });

    await archivarDesdeLaFicha(page);
    await expect(page.locator('#lista-tesoreria .cuenta-card[data-id="c2"]')).toHaveCount(0);
    await expect(page.locator('.cuentas-archivadas')).toHaveText('1 cuenta archivada');
    await expect.poll(async () => (await leerEstado(page)).compromisos.find(c => c.id === 'k1').activo).toBe(false);

    await page.locator('.fk-toast').getByRole('button', { name: 'Deshacer' }).click();
    await expect(page.locator('#lista-tesoreria .cuenta-card[data-id="c2"]')).toHaveCount(1);
    await expect(page.locator('.cuentas-archivadas')).toHaveCount(0);

    await archivarDesdeLaFicha(page);
    await page.locator('.cuentas-archivadas').click();
    const hoja = page.locator('#modal-detalle-fila[data-open]');
    await expect(hoja.locator('.archivadas__nombre')).toHaveText(['Davivienda']);
    await hoja.getByRole('button', { name: 'Reactivar Davivienda' }).click();
    await expect(page.locator('#modal-detalle-fila[data-open]')).toHaveCount(0);
    await expect(page.locator('#lista-tesoreria .cuenta-card[data-id="c2"]')).toHaveCount(1);
    await expect.poll(async () => (await leerEstado(page)).compromisos.find(c => c.id === 'k1').activo).toBe(true);
    const st = await leerEstado(page);
    expect(st.cuentas.find(c => c.id === 'c2')).toMatchObject({ activa: true, exenta4x1000: true });
  });

  test('al reactivarla, si otra ya es la exenta del 4x1000, esta deja de serlo', async ({ page }) => {
    const e = ESTADO();
    e.cuentas[1].activa = false;
    e.cuentas[0].exenta4x1000 = true;
    await sembrar(page, e);
    await page.goto('/#tesoreria');
    await page.locator('.cuentas-archivadas').click({ timeout: 10_000 });
    await page.locator('#modal-detalle-fila[data-open]').getByRole('button', { name: 'Reactivar Davivienda' }).click();
    await expect.poll(async () => (await leerEstado(page)).cuentas.find(c => c.id === 'c2').activa).toBe(true);
    const st = await leerEstado(page);
    expect(st.cuentas.find(c => c.id === 'c2')).toMatchObject({ exenta4x1000: false, aplica4x1000: true });
    expect(st.cuentas.find(c => c.id === 'c1').exenta4x1000).toBe(true);
  });
});
