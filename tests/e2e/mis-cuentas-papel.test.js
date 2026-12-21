/**
 * mis-cuentas-papel.test.js - Mis cuentas y Me deben en papel (MCD.1, ADR 210).
 *
 * MCD.1a (D1, D2, D13): la vista de Mis cuentas en el teléfono. La cabecera
 * con su frase y el "+", el total con bancos y efectivo, "+ Agregar cuenta"
 * al pie de la lista, "Transferir o retirar" que abre "¿A dónde fue el
 * dinero?", las tarjetas bajo las cuentas y antes de tu ingreso, "Solo
 * informativo" al pie y, sin cuentas, los tipos de "Agregar" en la pantalla.
 * A 320 px con la letra al 130 % nada se sale.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';

const CREADA = '2026-01-01T00:00:00.000Z';
const hoyIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const ESTADO = () => estadoBase({
  cuentas: [
    { id: 'c1', nombre: 'Bancolombia Ahorros', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 2_400_000, activa: true, exenta4x1000: true, fechaCreacion: CREADA },
    { id: 'c2', nombre: 'Davivienda Corriente', banco: 'Davivienda', tipo: 'Corriente', saldo: 680_000, activa: true, exenta4x1000: false, aplica4x1000: true, fechaCreacion: CREADA },
    { id: 'c3', nombre: 'Efectivo', banco: 'Efectivo', tipo: 'Efectivo', saldo: 95_000, activa: true, fechaCreacion: CREADA },
  ],
  ingresos: [{ id: 'i1', descripcion: 'Salario', monto: 3_200_000, frecuencia: 'Mensual', diaPago: 28, cuentaId: 'c1', activo: true, fechaCreacion: '2026-01-01' }],
  gastos: [{ id: 'g1', descripcion: 'Mercado', monto: 680_000, categoria: 'Mercado', fecha: hoyIso(), cuentaId: 'c2' }],
  compromisos: [{
    id: 'd1', tipo: 'deuda-entidad', descripcion: 'Tarjeta Bancolombia', categoria: 'Tarjeta de crédito',
    saldoTotal: 1_250_000, cupoTotal: 4_000_000, cuotaMensual: 350_000, tasa: 0.285, tasaUnidad: 'EA',
    frecuencia: 'Mensual', diaPago: 15, activo: true, fechaCreacion: CREADA,
  }],
});

test.describe('MCD.1a - la vista de Mis cuentas (ADR 210 D1)', () => {
  test.use({ viewport: { width: 393, height: 873 }, hasTouch: true });

  test('la cabecera, el total, la lista con "+ Agregar cuenta" y el orden de los bloques', async ({ page }) => {
    await sembrar(page, ESTADO());
    await page.goto('/#tesoreria');
    await expect(page.locator('#sec-tesoreria.active')).toBeVisible({ timeout: 10_000 });

    const cab = page.locator('#sec-tesoreria > .section__header');
    await expect(cab.locator('.section__linea')).toBeVisible();
    await expect(cab.locator('.section__linea')).toHaveText('Dónde está tu dinero y de dónde viene');
    await expect(cab.locator('[data-action="nueva-cuenta"]')).toBeVisible();
    await expect(cab.locator('[data-action="nueva-cuenta"] .btn__texto')).toBeHidden();

    await expect(page.locator('.hero-tesoreria__parte')).toHaveText([/Bancos y billeteras\s*\$3\.080\.000/, /Efectivo\s*\$95\.000/]);
    await expect(page.locator('.tesoreria-sec--cuentas .tesoreria-sec__s')).toHaveText('Suman a tu dinero');
    await expect(page.locator('.cuenta-card[data-id="c2"] .cuenta-card__tipo')).toHaveText('Corriente · paga 4x1000');
    await expect(page.locator('#lista-tesoreria .cuentas-mas')).toBeVisible();

    // Las tarjetas suben bajo las cuentas y antes de tu ingreso; "Solo
    // informativo" va al pie, con el 4x1000 que nombra la cuenta.
    const y = async (sel) => (await page.locator(sel).first().boundingBox()).y;
    const transferir = await y('.transferir-accion');
    const tarjetas = await y('#tesoreria-tarjetas .tesoreria-sec');
    const ingreso = await y('#sec-tesoreria .section__sub-header');
    const informativo = await y('.tesoreria-lb--informativo');
    expect(transferir).toBeLessThan(tarjetas);
    expect(tarjetas).toBeLessThan(ingreso);
    expect(ingreso).toBeLessThan(informativo);
    await expect(page.locator('#tesoreria-tarjetas .cuenta-card__usaste')).toHaveText('Usaste $1.250.000 de $4.000.000');
    await expect(page.locator('#tesoreria-tarjetas .tarjeta-mini')).toBeVisible();
    await expect(page.locator('.tesoreria-lb--informativo')).toBeVisible();
    await expect(page.locator('#tesoreria-gmf .gmf-insight__desc')).toHaveText('Por $680.000 en gastos desde Davivienda.');
    await expect(page.locator('#lista-ingresos .ingreso-fijo__corto')).toHaveText('Llega el 28 · a Bancolombia');
  });

  test('el ojo del encabezado tapa los saldos de Mis cuentas al tocarlo (ADR 166)', async ({ page }) => {
    // Bug: el ojo del teléfono se encendía y la sección no se repintaba, así
    // que el total, las cuentas y el ingreso seguían a la vista.
    await sembrar(page, ESTADO());
    await page.goto('/#tesoreria');
    await expect(page.locator('#sec-tesoreria.active')).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('.hero-tesoreria__valor')).toHaveText('$3.175.000');

    const ojo = page.locator('#sec-tesoreria > .section__header [data-action="bloque-saldo-visibilidad"]');
    await ojo.tap();
    await expect(ojo).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.hero-tesoreria__valor')).toHaveText('$••••••');
    await expect(page.locator('.hero-tesoreria__parte-v')).toHaveText(['••••', '••••']);
    await expect(page.locator('#lista-tesoreria')).not.toContainText('$2.400.000');
    await expect(page.locator('#sec-tesoreria')).not.toContainText('$3.200.000');
    await expect(page.locator('#sec-tesoreria')).not.toContainText('$680.000');

    // Tocarlo de nuevo los vuelve a mostrar.
    await ojo.tap();
    await expect(ojo).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('.hero-tesoreria__valor')).toHaveText('$3.175.000');
  });

  test('"Transferir o retirar" abre "¿A dónde fue el dinero?" y "+ Agregar cuenta", la hoja de agregar', async ({ page }) => {
    await sembrar(page, ESTADO());
    await page.goto('/#tesoreria');
    await expect(page.locator('#sec-tesoreria.active')).toBeVisible({ timeout: 10_000 });

    await expect(page.locator('#tesoreria-transferir .transferir-entradas')).toBeHidden();
    await page.locator('.transferir-accion').click();
    await expect(page.locator('#modal-registrar[data-open]')).toBeVisible();
    await expect(page.locator('#modal-registrar-title')).toHaveText('¿A dónde fue el dinero?');
    await expect(page.locator('#registrar-vista-destino .registrar__destino-nombre').first()).toHaveText('A otra cuenta tuya');
    await page.keyboard.press('Escape');
    await expect(page.locator('#modal-registrar[data-open]')).toHaveCount(0);

    // "Reparte tus $X": la fila entera abre el asistente.
    await page.locator('.distribuir-card--con-boton').click();
    await expect(page.locator('#modal-distribuir[data-open]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#modal-distribuir[data-open]')).toHaveCount(0);

    await page.locator('#lista-tesoreria .cuentas-mas').click();
    await expect(page.locator('#modal-agregar-cuenta[data-open]')).toBeVisible();
  });

  test('sin cuentas: los tipos en la pantalla, y tocar uno abre la hoja en ese tipo (D2; ORI.1c, ADR 215 D1)', async ({ page }) => {
    await sembrar(page, estadoBase());
    await page.goto('/#tesoreria');
    await expect(page.locator('#sec-tesoreria.active')).toBeVisible({ timeout: 10_000 });

    await expect(page.locator('.cuentas-vacio .vacio-corto__titulo')).toHaveText('Empieza por dónde tienes tu dinero');
    await expect(page.locator('#lista-tesoreria > .empty-state')).toBeHidden();
    await expect(page.locator('#sec-tesoreria > .section__header > .btn-primary')).toBeHidden();
    await expect(page.locator('#sec-tesoreria > .section__header > .section__ojo')).toBeHidden();
    await expect(page.locator('.tesoreria-sec--cuentas')).toBeHidden();

    await page.locator('.cuentas-vacio [data-tipo="ahorros"]').click();
    const hoja = page.locator('#modal-agregar-cuenta[data-open]');
    await expect(hoja).toBeVisible();
    await expect(hoja.locator('.agregar-cuenta[data-tipo="ahorros"]')).toBeVisible();
  });
});

test.describe('MCD.1a - nada se sale a 320 px con la letra al 130 % (ADR 210 D13)', () => {
  test.use({ viewport: { width: 320, height: 640 }, hasTouch: true });

  test('sin desplazamiento de lado y sin textos cortados en las filas', async ({ page }) => {
    await sembrar(page, ESTADO());
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '20.8px'; });
    });
    await page.goto('/#tesoreria');
    await expect(page.locator('#sec-tesoreria.active')).toBeVisible({ timeout: 10_000 });

    const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(ancho).toBeLessThanOrEqual(320);
    const cortados = await page.evaluate(() => [...document.querySelectorAll(
      '#sec-tesoreria .cuenta-card__nombre, #sec-tesoreria .cuenta-card__tipo, #sec-tesoreria .cuenta-card__saldo, '
      + '.hero-tesoreria__parte-v, .transferir-accion__t, .distribuir-card__title, #ingresos-altas .btn',
    )].filter(e => e.getBoundingClientRect().width > 0)
      .filter(e => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > 320)
      .map(e => e.textContent.trim()));
    expect(cortados).toEqual([]);
  });
});

test.describe('MCD.1b - la ficha de una cuenta es su papel (ADR 210 D6)', () => {
  test.use({ viewport: { width: 393, height: 873 }, hasTouch: true });

  const conCuota = () => {
    const e = ESTADO();
    e.cuentas[0] = { ...e.cuentas[0], cuotaManejo: { monto: 18_000, diaCobro: 5 }, datosTransferencia: { llaves: [{ tipo: 'Celular', valor: '3001234567' }] } };
    // La cuota de manejo vive también como gasto fijo vinculado (v5).
    e.compromisos.push({
      id: 'cm1', tipo: 'fijo', descripcion: 'Cuota de manejo Bancolombia', categoria: 'Cuota de manejo', monto: 18_000,
      esCuotaManejo: true, cuentaId: 'c1', frecuencia: 'Mensual', diaPago: 5, activo: true, fechaCreacion: CREADA,
    });
    return e;
  };

  test('el papel con sus renglones; "Tienes" abre la pregunta del saldo con el valor puesto', async ({ page }) => {
    await sembrar(page, conCuota());
    await page.goto('/#tesoreria');
    await page.locator('.cuenta-card[data-id="c1"] .list-item__detalle').click({ timeout: 10_000 });
    const hoja = page.locator('#modal-detalle-fila[data-open]');
    await expect(hoja.locator('.ficha-fijo__titulo')).toHaveText('Bancolombia');
    await expect(hoja.locator('.papel__cifra .papel__monto')).toHaveText('$2.400.000');
    await expect(hoja.locator('[data-paso="gmf"] .papel__v-fila')).toHaveText('Exenta hasta $18.330.900 al mes');
    await expect(hoja.locator('[data-paso="Cuota de manejo"] .papel__v-fila')).toHaveText('$18.000 el día 5');
    await expect(hoja.locator('.papel__fila--copia .papel__copiar')).toHaveText('Copiar');
    await expect(hoja.locator('.papel__mas')).toHaveText([/^Número de cuenta/]);

    await hoja.locator('[data-paso="saldo"]').click();
    const form = page.locator('#modal-cuenta[data-open] #form-cuenta');
    await expect(form.locator('[data-pregunta-id="saldo"][data-pregunta-on]')).toBeVisible();
    await expect(form.locator('[name="saldo"]')).toHaveValue('2.400.000');
    await expect(page.locator('#modal-detalle-fila[data-open]')).toHaveCount(0);
  });

  test('la papelera confirma diciendo qué cambia y elimina la cuenta con su cuota', async ({ page }) => {
    await sembrar(page, conCuota());
    await page.goto('/#tesoreria');
    await page.locator('.cuenta-card[data-id="c1"] .list-item__detalle').click({ timeout: 10_000 });
    await page.locator('#modal-detalle-fila[data-open] .ficha-fijo__papelera').click();
    const dialogo = page.locator('.modal--confirm');
    await expect(dialogo.locator('.modal__title')).toHaveText('¿Eliminar Bancolombia?');
    await expect(dialogo.locator('.confirm__efecto')).toHaveText([
      /Tu dinero en cuentas\s*−\$2\.400\.000/,
      'Su cuota de manejo de $18.000 deja de estar en tus gastos fijos',
    ]);
    await dialogo.getByRole('button', { name: 'Eliminar la cuenta' }).click();
    await expect(page.locator('.cuenta-card[data-id="c1"]')).toHaveCount(0);
    const st = await page.evaluate(async () => {
      const { S } = await import('/modules/core/state.js');
      return { cuentas: S.cuentas.map(c => c.id), cuotas: S.compromisos.filter(c => c.esCuotaManejo && c.cuentaId === 'c1').length };
    });
    expect(st.cuentas).not.toContain('c1');
    expect(st.cuotas).toBe(0);
  });
});

test.describe('MCD.1b - la ficha a 320 px con la letra al 130 % (ADR 210 D13)', () => {
  test.use({ viewport: { width: 320, height: 640 }, hasTouch: true });

  test('nada se sale de su caja', async ({ page }) => {
    const e = ESTADO();
    e.cuentas[0] = { ...e.cuentas[0], cuotaManejo: { monto: 18_000, diaCobro: 5 }, datosTransferencia: { llaves: [{ tipo: 'Celular', valor: '3001234567' }] } };
    await sembrar(page, e);
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '20.8px'; });
    });
    await page.goto('/#tesoreria');
    await page.locator('.cuenta-card[data-id="c1"] .list-item__detalle').click({ timeout: 10_000 });
    const hoja = page.locator('#modal-detalle-fila[data-open]');
    await expect(hoja.locator('.ficha-papel')).toBeVisible();
    const cortados = await hoja.evaluate((h) => {
      const borde = h.querySelector('.modal, .detalle-fila')?.getBoundingClientRect().right ?? 320;
      return [...h.querySelectorAll('.ficha-fijo__titulo, .papel__v, .papel__v-fila, .papel__k-chico, .papel__monto, .papel__copiar, .btn')]
        .filter(e => e.getBoundingClientRect().width > 0)
        .filter(e => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > borde + 1)
        .map(e => e.textContent.trim());
    });
    expect(cortados).toEqual([]);
  });
});

test.describe('MCD.1c - agregar una cuenta en papel (ADR 210 D3 a D5)', () => {
  test.use({ viewport: { width: 393, height: 873 }, hasTouch: true });

  const teclear = async (zona, cifra) => { for (const t of cifra) await zona.locator(`[data-tecla="${t}"]`).first().click(); };

  test('ahorros: el papel crece, el 4x1000 con lo que significa y, al guardar, "Guardaste" y la fila "Nueva"', async ({ page }) => {
    await sembrar(page, ESTADO());
    await page.goto('/#tesoreria');
    await page.locator('#sec-tesoreria > .section__header > .btn-primary').click({ timeout: 10_000 });
    const hoja = page.locator('#modal-agregar-cuenta[data-open]');
    await expect(hoja.locator('.modal__title')).toHaveText('Agregar');
    await expect(hoja.locator('.limite-pasos__paso')).toHaveCount(0);
    await hoja.locator('[data-tipo="ahorros"]').click();
    await hoja.locator('[data-banco="Banco de Bogotá"]').click();

    const form = page.locator('#modal-cuenta[data-open] #form-cuenta');
    await expect(page.locator('#modal-cuenta .modal__title')).toHaveText('Cuenta de ahorros');
    await expect(form.locator('[data-papel-hoja] .factura__tipo')).toHaveText('Cuenta de ahorros');
    await expect(form.locator('#cuenta-papel-banco')).toHaveText('Banco de Bogotá');
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cuánto tienes hoy en esta cuenta?');
    await teclear(form.locator('[data-pregunta-on]'), ['1', '5', '0', '0', '000']);
    await expect(form.locator('#cuenta-papel-saldo .papel__monto')).toHaveText('$1.500.000');
    await expect(form.locator('[data-papel-falta-t]')).toHaveText('Falta si está exenta del 4x1000');
    await form.locator('[data-preguntas-seguir]:visible').click();

    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Esta cuenta está exenta del 4x1000 (GMF)?');
    await expect(form.locator('#form-group-4x1000 .cuenta-op__sub')).toHaveText(['No paga 4x1000 hasta $18.330.900 al mes', 'Paga 4x1000 en cada retiro']);
    await form.locator('#form-group-4x1000 .cuenta-op', { hasText: 'Paga 4x1000 en cada retiro' }).click();
    await expect(form.locator('#cuenta-papel-gmf .papel__v-fila')).toHaveText('Paga 4x1000 en cada retiro');
    await expect(form.locator('.papel__mas')).toHaveText([/^Cuota de manejo/, /^Datos para que te consignen/]);
    await form.locator('button[type="submit"]:visible').click();

    await expect(page.locator('#modal-cuenta[data-open]')).toHaveCount(0);
    const aviso = page.locator('.fk-toast');
    await expect(aviso).toContainText('Guardaste Banco de Bogotá');
    await expect(aviso).toContainText('Tu dinero en cuentas sube a $4.675.000');
    const nueva = page.locator('#lista-tesoreria .cuenta-card').first();
    await expect(nueva).toHaveClass(/cuenta-card--nueva/);
    await expect(nueva.locator('.cuenta-card__saldo')).toHaveText('$1.500.000');
    expect(await nueva.locator('.cuenta-card__saldo').evaluate(el => getComputedStyle(el, '::after').content)).toBe('"Nueva"');
    await aviso.getByRole('button', { name: 'Ver' }).click();
    await expect(page.locator('#modal-detalle-fila[data-open] .ficha-fijo__titulo')).toHaveText('Banco de Bogotá');
  });

  test('efectivo: una sola pregunta, sin 4x1000 ni "Agrega si quieres", y "Guardar efectivo"', async ({ page }) => {
    const e = ESTADO();
    e.cuentas = e.cuentas.filter(c => c.banco !== 'Efectivo');
    await sembrar(page, e);
    await page.goto('/#tesoreria');
    await page.locator('#sec-tesoreria > .section__header > .btn-primary').click({ timeout: 10_000 });
    await page.locator('#modal-agregar-cuenta[data-open] [data-tipo="efectivo"]').click();
    const form = page.locator('#modal-cuenta[data-open] #form-cuenta');
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cuánto efectivo tienes hoy?');
    await expect(form.locator('[data-preguntas-s]')).toHaveText('Es la única pregunta: el efectivo no paga 4x1000 ni cuota de manejo.');
    await teclear(form.locator('[data-pregunta-on]'), ['9', '5', '000']);
    await expect(form.locator('[data-papel-falta-linea]')).toBeHidden();
    await expect(form.locator('.papel__mas:visible')).toHaveCount(0);
    // Una sola pregunta: su botón ya guarda.
    const seguir = form.locator('[data-preguntas-seguir]:visible');
    await expect(seguir).toHaveText('Guardar efectivo');
    await seguir.click();
    await expect(page.locator('#modal-cuenta[data-open]')).toHaveCount(0);
    await expect(page.locator('.fk-toast')).toContainText('Guardaste Efectivo');
    await expect(page.locator('.fk-toast')).toContainText('Tu dinero en cuentas sube a $3.175.000');
  });
});

test.describe('MCD.1d - la cuota de manejo y los datos para recibir en el papel (ADR 210 D3)', () => {
  test.use({ viewport: { width: 393, height: 873 }, hasTouch: true });

  const teclear = async (zona, cifra) => { for (const t of cifra) await zona.locator(`[data-tecla="${t}"]`).first().click(); };
  const hastaElPapel = async (page) => {
    await sembrar(page, ESTADO());
    await page.goto('/#tesoreria');
    await page.locator('#sec-tesoreria > .section__header > .btn-primary').click({ timeout: 10_000 });
    const hoja = page.locator('#modal-agregar-cuenta[data-open]');
    await hoja.locator('[data-tipo="ahorros"]').click();
    await hoja.locator('[data-banco="Banco de Bogotá"]').click();
    const form = page.locator('#modal-cuenta[data-open] #form-cuenta');
    await teclear(form.locator('[data-pregunta-on]'), ['9', '0', '0', '000']);
    await form.locator('[data-preguntas-seguir]:visible').click();
    await form.locator('#form-group-4x1000 .cuenta-op', { hasText: 'Paga 4x1000 en cada retiro' }).click();
    await expect(form.locator('.papel__mas')).toHaveText([/^Cuota de manejo/, /^Datos para que te consignen/]);
    return form;
  };

  test('la cuota en dos preguntas, la llave por tipo, y se guardan con el gasto fijo de la cuota', async ({ page }) => {
    const form = await hastaElPapel(page);
    await form.locator('.papel__mas', { hasText: 'Cuota de manejo' }).click();
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cuánto te cobran de cuota de manejo?');
    await teclear(form.locator('[data-pregunta-on]'), ['1', '8', '000']);
    await expect(form.locator('#cuenta-papel-cuota .papel__v-fila')).toHaveText('$18.000');
    await form.locator('[data-preguntas-seguir]:visible').click();
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Qué día te la cobran?');
    await form.locator('[data-pregunta-on] [data-dia="5"]').first().click();
    await expect(form.locator('#cuenta-papel-cuota .papel__v-fila')).toHaveText('$18.000 el día 5');
    // Ya no se ofrece: tiene su renglón.
    await expect(form.locator('.papel__mas')).toHaveText([/^Datos para que te consignen/]);

    await form.locator('.papel__mas', { hasText: 'Datos para que te consignen' }).click();
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Qué llave de Bre‑B compartes?');
    await form.locator('[data-pregunta-on] .chip-fecha', { hasText: 'Correo' }).click();
    // Elegir el tipo no cierra la pregunta.
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Qué llave de Bre‑B compartes?');
    await form.locator('[data-pregunta-on] [name="llaveValor"]').fill('ana@correo.com');
    await expect(form.locator('#cuenta-papel-llaves .papel__k-chico')).toHaveText('Tu llave de correo');
    await form.locator('[data-pregunta-on] [data-action="cuenta-numero-mostrar"]').click();
    await form.locator('[name="numeroCuenta"]').fill('0123456789');
    await form.locator('[data-preguntas-seguir]:visible').click();
    await expect(form.locator('#cuenta-papel-llaves .papel__v-fila')).toHaveText('Correo ana@correo.com · N.° de cuenta 0123456789');
    await expect(form.locator('.papel__mas')).toHaveCount(0);
    await form.locator('button[type="submit"]:visible').click();

    await expect(page.locator('#modal-cuenta[data-open]')).toHaveCount(0);
    const st = await page.evaluate(async () => {
      const { S } = await import('/modules/core/state.js');
      const c = S.cuentas.find(x => x.banco === 'Banco de Bogotá');
      return { cuota: c.cuotaManejo, dt: c.datosTransferencia, fijo: S.compromisos.filter(k => k.esCuotaManejo && k.cuentaId === c.id).map(k => [k.monto, k.diaPago]) };
    });
    expect(st.cuota).toEqual({ monto: 18_000, diaCobro: 5 });
    expect(st.dt).toMatchObject({ numeroCuenta: '0123456789', llaves: [{ tipo: 'Correo', valor: 'ana@correo.com' }] });
    expect(st.fijo).toEqual([[18_000, 5]]);
  });

  test('"Quitar la cuota" la saca y vuelve a "Agrega si quieres"', async ({ page }) => {
    const form = await hastaElPapel(page);
    await form.locator('.papel__mas', { hasText: 'Cuota de manejo' }).click();
    await form.locator('[data-preguntas-saltar]:visible').click();
    await expect(form.locator('#cuenta-papel-cuota')).toBeHidden();
    await expect(form.locator('[data-papel-falta-linea]')).toBeHidden();
    await expect(form.locator('.papel__mas')).toHaveText([/^Cuota de manejo/, /^Datos para que te consignen/]);
    await expect(form.locator('#cuenta-cuota-toggle')).not.toBeChecked();
  });

  test('desde la ficha, el renglón de la cuota abre su pregunta con el valor y "Número de cuenta" la de recibir', async ({ page }) => {
    const e = ESTADO();
    e.cuentas[0] = { ...e.cuentas[0], cuotaManejo: { monto: 18_000, diaCobro: 5 }, datosTransferencia: { llaves: [{ tipo: 'Celular', valor: '3001234567' }] } };
    await sembrar(page, e);
    await page.goto('/#tesoreria');
    await page.locator('.cuenta-card[data-id="c1"] .list-item__detalle').click({ timeout: 10_000 });
    await page.locator('#modal-detalle-fila[data-open] [data-paso="Cuota de manejo"]').click();
    const form = page.locator('#modal-cuenta[data-open] #form-cuenta');
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cuánto te cobran de cuota de manejo?');
    await expect(form.locator('[name="cuotaManejoMonto"]')).toHaveValue('18.000');
    await page.locator('#modal-cuenta [data-action="modal-close"]').first().click();

    await page.locator('.cuenta-card[data-id="c1"] .list-item__detalle').click();
    await page.locator('#modal-detalle-fila[data-open] .papel__mas', { hasText: 'Número de cuenta' }).click();
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Qué llave de Bre‑B compartes?');
    await expect(form.locator('[data-pregunta-on] [name="llaveValor"]').first()).toHaveValue('3001234567');
  });
});

test.describe('MCD.1e - la tarjeta de crédito en su papel (ADR 210 D7)', () => {
  test.use({ viewport: { width: 393, height: 873 }, hasTouch: true });

  const teclear = async (zona, cifra) => { for (const t of cifra) await zona.locator(`[data-tecla="${t}"]`).first().click(); };

  test('agregarla: el cupo primero, lo que debes con el medidor, la cuota y su día, y "Guardar tarjeta"', async ({ page }) => {
    await sembrar(page, ESTADO());
    await page.goto('/#tesoreria');
    await page.locator('#sec-tesoreria > .section__header > .btn-primary').click({ timeout: 10_000 });
    const hoja = page.locator('#modal-agregar-cuenta[data-open]');
    await hoja.locator('[data-tipo="tarjeta"]').click();
    await hoja.locator('[data-banco="Davivienda"]').click();
    await hoja.locator('[data-action="cuenta-agregar-continuar"]').click();

    const form = page.locator('#modal-compromiso[data-open] #form-compromiso');
    await expect(form.locator('[data-papel-hoja] .factura__tipo')).toHaveText('Tarjeta de crédito');
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cuál es el cupo de tu tarjeta?');
    await expect(form.locator('.papel-tarjeta__banco')).toHaveText('Davivienda');
    await teclear(form.locator('[data-pregunta-on]'), ['4', '000', '000']);
    await expect(form.locator('.papel-tarjeta__cupo strong')).toHaveText('$4.000.000');
    await form.locator('[data-preguntas-seguir]:visible').click();

    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cuánto debes hoy en ella?');
    await teclear(form.locator('[data-pregunta-on]'), ['4', '5', '0', '0', '000']);
    // Pasar el cupo se dice en rojo.
    await expect(form.locator('#comp-papel-saldo .papel-medidor--alerta .papel-medidor__ley')).toHaveText('Pasaste el cupo por $500.000');
    for (let i = 0; i < 7; i++) await form.locator('[data-pregunta-on] [data-tecla="borrar"]').first().click();
    await teclear(form.locator('[data-pregunta-on]'), ['1', '2', '5', '0', '000']);
    await expect(form.locator('#comp-papel-saldo .papel-medidor__ley')).toHaveText('Te queda disponible $2.750.000');
    await form.locator('[data-preguntas-seguir]:visible').click();

    await teclear(form.locator('[data-pregunta-on]'), ['3', '5', '0', '000']);
    await form.locator('[data-preguntas-seguir]:visible').click();
    await form.locator('[data-pregunta-on] [data-dia="15"]').first().click();
    await expect(form.locator('.deuda-tarjeta-nota')).toHaveText('Lo que debes también queda en Gastos, en Deudas.');
    await expect(form.locator('.papel__mas')).not.toContainText(['Cuotas que faltan']);
    const guardar = form.locator('button[type="submit"]:visible');
    await expect(guardar).toHaveText('Guardar tarjeta');
    await guardar.click();

    await expect(page.locator('#modal-compromiso[data-open]')).toHaveCount(0);
    const t = await page.evaluate(async () => {
      const { S } = await import('/modules/core/state.js');
      return S.compromisos.find(c => c.categoria === 'Tarjeta de crédito' && /Davivienda/.test(c.descripcion));
    });
    expect(t).toMatchObject({ tipo: 'deuda-entidad', cupoTotal: 4_000_000, saldoTotal: 1_250_000, cuotaMensual: 350_000, diaPago: 15 });
  });

  test('su ficha: la tarjeta dibujada, lo disponible y lo usado, "Pagar" y en par "Sacar un avance" y "Ver en Deudas"', async ({ page }) => {
    await sembrar(page, ESTADO());
    await page.goto('/#tesoreria');
    await page.locator('#tesoreria-tarjetas .cuenta-card--tarjeta[data-id="d1"] .list-item__detalle').click({ timeout: 10_000 });
    const hoja = page.locator('#modal-detalle-fila[data-open]');
    await expect(hoja.locator('.factura__tipo')).toHaveText('Tarjeta de crédito');
    await expect(hoja.locator('.papel-tarjeta__cupo strong')).toHaveText('$4.000.000');
    await expect(hoja.locator('.papel__cifra .papel__k-cifra')).toHaveText('Te queda disponible');
    await expect(hoja.locator('.papel__cifra .papel__monto')).toHaveText('$2.750.000');
    await expect(hoja.locator('.papel-medidor__ley')).toHaveText('Usaste $1.250.000 de tu cupo');
    await expect(hoja.locator('[data-target-action="abrir-abono"]')).toHaveText('Pagar $350.000');
    await expect(hoja.locator('.ficha-papel__par .btn')).toHaveText(['Sacar un avance', 'Ver en Deudas']);
    // El dibujo abre el cupo.
    await hoja.locator('.papel__tarjeta').click();
    await expect(page.locator('#modal-compromiso[data-open] [data-preguntas-t]')).toHaveText('¿Cuál es el cupo de tu tarjeta?');
    await expect(page.locator('#modal-compromiso[data-open] #comp-cupo')).toHaveValue('4.000.000');
  });
});

const HACE = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const ESTADO_MD = () => estadoBase({
  cuentas: ESTADO().cuentas,
  personales: [
    { id: 'p1', persona: 'Andrés Gómez', monto: 500_000, pagado: 200_000, fecha: HACE(29), fechaLimite: HACE(4), motivo: 'Para el arriendo', cuentaId: 'c1', liquidado: false,
      abonos: [{ id: 'a1', fecha: HACE(22), monto: 100_000, aCapital: 100_000, aInteres: 0, cuentaId: 'c1' }, { id: 'a2', fecha: HACE(8), monto: 100_000, aCapital: 100_000, aInteres: 0, cuentaId: 'c1' }] },
    { id: 'p2', persona: 'Tía Marta', monto: 250_000, pagado: 0, fecha: HACE(62), motivo: 'Para el mercado', liquidado: false },
    { id: 'p4', persona: 'Laura', monto: 150_000, pagado: 150_000, fecha: HACE(30), fechaLimite: HACE(2), motivo: 'Para el bus', cuentaId: 'c1', liquidado: true,
      abonos: [{ id: 'a4', fecha: HACE(11), monto: 150_000, aCapital: 150_000, aInteres: 0, cuentaId: 'c1' }] },
  ],
});

test.describe('MCD.1f - la vista de Me deben (ADR 210 D8 y D9)', () => {
  test.use({ viewport: { width: 393, height: 873 }, hasTouch: true });

  test('la cabecera, el total con quiénes te deben, las filas, "+ Registrar un préstamo" y el puente a Deudas', async ({ page }) => {
    await sembrar(page, ESTADO_MD());
    await page.goto('/#personales');
    await expect(page.locator('#sec-personales.active')).toBeVisible({ timeout: 10_000 });
    const cab = page.locator('#sec-personales > .section__header');
    await expect(cab.locator('.section__linea')).toHaveText('Dinero que prestaste y te van a devolver');
    await expect(cab.locator('[data-action="nuevo-personal"]')).toBeVisible();

    await expect(page.locator('.medeben-total__cifra')).toHaveText('$550.000');
    await expect(page.locator('.medeben-total__quienes')).toContainText('2 personas te deben');
    await expect(page.locator('.medeben-total__cara')).toHaveText(['AG', 'TM']);
    await expect(page.locator('.medeben-nota')).toHaveCount(0);

    const andres = page.locator('.medeben-fila', { has: page.locator('[data-id="p1"]') }).first();
    await expect(andres.locator('.medeben-fila__teja--ini')).toHaveText('AG');
    await expect(andres.locator('.medeben-fila__cuando--peligro')).toContainText('Pactó devolver el');
    await expect(andres.locator('.medeben-fila__pago-t')).toHaveText('Me pagó');
    const marta = page.locator('.medeben-fila', { has: page.locator('[data-id="p2"]') }).first();
    await expect(marta.locator('.medeben-fila__detalle')).toHaveText('Prestado hace 2 meses · para el mercado');
    await expect(marta.locator('.medeben-fila__etiqueta')).toHaveText('Solo seguimiento');
    await expect(page.locator('.medeben-fila--pagado .medeben-fila__linea')).toHaveText('$150.000 · te pagó todo');

    await page.locator('.medeben-mas').click();
    await expect(page.locator('#modal-personal[data-open]')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await page.locator('.medeben-puente').click();
    await expect(page).toHaveURL(/#deudas$/);
  });

  test('nadie te debe: el vale vacío, un solo botón y el puente', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: ESTADO().cuentas }));
    await page.goto('/#personales');
    const sec = page.locator('#sec-personales');
    await expect(sec.locator('.medeben-vacio__t')).toHaveText('Nadie te debe dinero', { timeout: 10_000 });
    await expect(sec.locator('.section__header [data-action="nuevo-personal"]')).toBeHidden();
    await expect(sec.locator('[data-action="nuevo-personal"]:visible')).toHaveCount(1);
    await expect(sec.locator('.medeben-vacio .medeben-puente')).toBeVisible();
  });
});

test.describe('MCD.1f - Me deben a 320 px con la letra al 130 % (ADR 210 D13)', () => {
  test.use({ viewport: { width: 320, height: 640 }, hasTouch: true });

  test('sin desplazamiento de lado y sin textos cortados', async ({ page }) => {
    await sembrar(page, ESTADO_MD());
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '20.8px'; });
    });
    await page.goto('/#personales');
    await expect(page.locator('#sec-personales.active')).toBeVisible({ timeout: 10_000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    const cortados = await page.evaluate(() => [...document.querySelectorAll(
      '.medeben-total__cifra, .medeben-total__chip, .medeben-total__quienes, .medeben-fila__nombre, .medeben-fila__linea, '
      + '.medeben-fila__etiqueta, .medeben-fila__pago-t, .medeben-grupo__titulo, .medeben-grupo__suma, .medeben-mas, .medeben-puente__t',
    )].filter(e => e.getBoundingClientRect().width > 0)
      .filter(e => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > 320)
      .map(e => e.textContent.trim()));
    expect(cortados).toEqual([]);
  });
});

test.describe('MCD.1g - el vale: ficha, pagado y borrar (ADR 210 D10)', () => {
  test.use({ viewport: { width: 393, height: 873 }, hasTouch: true });

  test('el vale con su talón; un renglón abre su pregunta; "Me pagó" abajo', async ({ page }) => {
    await sembrar(page, ESTADO_MD());
    await page.goto('/#personales');
    await page.locator('.medeben-fila__abrir[data-id="p1"]').click({ timeout: 10_000 });
    const hoja = page.locator('#modal-detalle-fila[data-open]');
    await expect(hoja.locator('.factura__tipo')).toHaveText('Préstamo');
    await expect(hoja.locator('.vale__prestado')).toHaveText('$500.000');
    await expect(hoja.locator('.papel__fila--quieta .papel__k-chico')).toContainText('salió de');
    await expect(hoja.locator('[data-paso="Fecha pactada"]')).toHaveClass(/papel__fila--alerta/);
    await expect(hoja.locator('[data-paso="Fecha pactada"] .papel__v-fila')).toContainText('hace 4 días');
    await expect(hoja.locator('.vale__talon-monto')).toHaveText('$300.000');
    await expect(hoja.locator('.vale__talon-pct')).toHaveText('Te devolvió el 40%');
    await expect(hoja.locator('.vale__pago')).toHaveCount(2);
    await expect(hoja.locator('[data-target-action="pagar-personal"]')).toHaveText('Me pagó');

    await hoja.locator('[data-paso="monto"]').click();
    const form = page.locator('#modal-personal[data-open] #form-personal');
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cuánto le prestaste?');
    await expect(form.locator('[name="monto"]')).toHaveValue('500.000');
  });

  test('pagado: el talón en verde con el sello y cuánto tardó, sin "Me pagó"', async ({ page }) => {
    await sembrar(page, ESTADO_MD());
    await page.goto('/#personales');
    await page.locator('.medeben-fila__abrir[data-id="p4"]').click({ timeout: 10_000 });
    const hoja = page.locator('#modal-detalle-fila[data-open]');
    await expect(hoja.locator('.vale__talon--pagado .vale__sello')).toHaveText('Pagado');
    await expect(hoja.locator('.vale__talon-s')).toHaveText(/^Te pagó en 19 días, antes del .+ que acordaron$/);
    await expect(hoja.locator('[data-target-action="pagar-personal"]')).toHaveCount(0);
  });

  test('borrar dice qué vuelve a la cuenta y la deja como si no hubiera existido', async ({ page }) => {
    await sembrar(page, ESTADO_MD());
    await page.goto('/#personales');
    await page.locator('.medeben-fila__abrir[data-id="p1"]').click({ timeout: 10_000 });
    await page.locator('#modal-detalle-fila[data-open] .ficha-fijo__papelera').click();
    const dialogo = page.locator('.modal--confirm');
    await expect(dialogo.locator('.modal__title')).toHaveText('¿Borrar el préstamo a Andrés Gómez?');
    await expect(dialogo.locator('.confirm__sub')).toHaveText('Queda como si no hubiera existido, también sus 2 pagos.');
    await expect(dialogo.locator('.confirm__efecto')).toHaveText([/Vuelven a Bancolombia Ahorros\s*\+\$300\.000/]);
    await expect(dialogo.locator('.confirm__nota')).toHaveText('Le prestaste $500.000 de ahí y te devolvió $200.000 a la misma cuenta.');
    await dialogo.getByRole('button', { name: 'Borrar el préstamo' }).click();
    await expect(page.locator('.medeben-fila__abrir[data-id="p1"]')).toHaveCount(0);
    const saldo = await page.evaluate(async () => (await import('/modules/core/state.js')).S.cuentas.find(c => c.id === 'c1').saldo);
    expect(saldo).toBe(2_700_000);
  });
});

test.describe('MCD.1h - registrar un préstamo en el vale (ADR 210 D11)', () => {
  test.use({ viewport: { width: 393, height: 873 }, hasTouch: true });

  const teclear = async (zona, cifra) => { for (const t of cifra) await zona.locator(`[data-tecla="${t}"]`).first().click(); };

  test('a quién (con sus fichas), cuánto, de dónde salió y el vale completo con su talón', async ({ page }) => {
    await sembrar(page, ESTADO_MD());
    await page.goto('/#personales');
    await page.locator('#sec-personales > .section__header [data-action="nuevo-personal"]').click({ timeout: 10_000 });
    const form = page.locator('#modal-personal[data-open] #form-personal');
    await expect(form.locator('[data-papel-hoja] .factura__tipo')).toHaveText('Préstamo');
    await expect(form.locator('.pers-ficha')).toHaveText(['AGAndrés Gómez', 'TMTía Marta', 'LLaura']);
    // Una ficha escribe a quién y sigue.
    await form.locator('.pers-ficha', { hasText: 'Tía Marta' }).click();
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cuánto le prestaste?');
    await expect(form.locator('#pers-papel-teja')).toHaveText('TM');
    await teclear(form.locator('[data-pregunta-on]'), ['5', '0', '0', '000']);
    await expect(form.locator('#pers-papel-monto .papel__monto')).toHaveText('$500.000');
    await expect(form.locator('#pers-papel-talon .vale__talon-monto')).toHaveText('$500.000');
    await form.locator('[data-preguntas-seguir]:visible').click();

    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿De dónde salió el dinero?');
    await expect(form.locator('[data-pregunta-on] .pers-cuenta__no')).toContainText('No salió de una cuenta');
    await form.locator('[data-pregunta-on] .cuenta-sel__row', { hasText: 'Bancolombia' }).first().click();
    await expect(form.locator('#pers-papel-cuenta .papel__sub')).toHaveText('Te quedan $1.900.000');
    await expect(form.locator('.papel__mas')).toHaveText([/^Cuándo te lo devuelve/, /^Para qué fue/, /^Le cobras interés/]);
    const guardar = form.locator('button[type="submit"]:visible');
    await expect(guardar).toHaveText('Guardar préstamo');
    await guardar.click();

    await expect(page.locator('#modal-personal[data-open]')).toHaveCount(0);
    const st = await page.evaluate(async () => {
      const { S } = await import('/modules/core/state.js');
      const nuevos = S.personales.filter(p => p.persona === 'Tía Marta');
      return { prestamo: nuevos.at(-1), saldo: S.cuentas.find(c => c.id === 'c1').saldo };
    });
    expect(st.prestamo).toMatchObject({ monto: 500_000, cuentaId: 'c1' });
    expect(st.saldo).toBe(1_900_000);
  });

  test('"No salió de una cuenta": solo seguimiento, no mueve saldos', async ({ page }) => {
    await sembrar(page, ESTADO_MD());
    await page.goto('/#personales');
    await page.locator('#sec-personales > .section__header [data-action="nuevo-personal"]').click({ timeout: 10_000 });
    const form = page.locator('#modal-personal[data-open] #form-personal');
    await form.locator('[name="persona"]').fill('Sebas');
    await form.locator('[data-preguntas-seguir]:visible').click();
    await teclear(form.locator('[data-pregunta-on]'), ['8', '0', '000']);
    await form.locator('[data-preguntas-seguir]:visible').click();
    await form.locator('[data-pregunta-on] .pers-cuenta__no').click();
    await expect(form.locator('#pers-papel-cuenta .papel__v-fila')).toHaveText('No salió de una cuenta');
    await form.locator('button[type="submit"]:visible').click();
    const st = await page.evaluate(async () => {
      const { S } = await import('/modules/core/state.js');
      return { p: S.personales.find(x => x.persona === 'Sebas'), saldo: S.cuentas.find(c => c.id === 'c1').saldo };
    });
    expect(st.p.monto).toBe(80_000);
    expect(st.p.cuentaId ?? null).toBeNull();
    expect(st.saldo).toBe(2_400_000);
  });
});

test.describe('MCD.1i - "Me pagó" en el talón (ADR 210 D12)', () => {
  test.use({ viewport: { width: 393, height: 873 }, hasTouch: true });

  const teclear = async (zona, cifra) => { for (const t of cifra) await zona.locator(`[data-tecla="${t}"]`).first().click(); };

  test('el talón baja con lo que te paga; "Todo lo que falta"; de más lo dice; el botón dice la cifra', async ({ page }) => {
    await sembrar(page, ESTADO_MD());
    await page.goto('/#personales');
    await page.locator('.medeben-fila__pago[data-id="p1"]').click({ timeout: 10_000 });
    const pago = page.locator('#modal-pago-personal[data-open]');
    await expect(pago.locator('#modal-pago-personal-title')).toHaveText('Me pagó');
    const form = pago.locator('#form-pago-personal');
    await expect(form.locator('[data-papel-hoja] .factura__tipo')).toHaveText('Devolución');
    await expect(form.locator('.vale__ya')).toHaveText('Ya te pagó $200.000 en 2 pagos');
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cuánto te pagó?');
    await expect(form.locator('.atajo-monto')).toContainText('Todo lo que falta');

    for (let i = 0; i < 6; i++) await form.locator('[data-pregunta-on] [data-tecla="borrar"]').first().click();
    await teclear(form.locator('[data-pregunta-on]'), ['2', '0', '0', '000']);
    await expect(form.locator('#pago-papel-queda')).toHaveText('Después te debe $100.000');
    await teclear(form.locator('[data-pregunta-on]'), ['0']);
    await expect(form.locator('#pago-papel-queda')).toHaveText('Solo te debe $300.000');
    await form.locator('.atajo-monto').click();
    await expect(form.locator('#pago-papel-queda')).toHaveText('Con esto te pagó todo');
    for (let i = 0; i < 6; i++) await form.locator('[data-pregunta-on] [data-tecla="borrar"]').first().click();
    await teclear(form.locator('[data-pregunta-on]'), ['2', '0', '0', '000']);
    await form.locator('[data-preguntas-seguir]:visible').click();

    await expect(form.locator('#pago-papel-cuenta .papel__sub')).toHaveText('Tendrás $2.600.000');
    await expect(form.locator('#pago-papel-habra')).toHaveText('Te habrá devuelto el 80%');
    await expect(form.locator('#pago-papel-previos .vale__pago-d')).toHaveText('2 pagos');
    await expect(form.locator('#pago-papel-previos .vale__pago-f')).toHaveText(/^\d+ (y \d+ de \w+|de \w+ y \d+ de \w+)$/);
    const registrar = form.locator('button[type="submit"]:visible');
    await expect(registrar).toHaveText('Registrar $200.000');
    await registrar.click();
    await expect(page.locator('#modal-pago-personal[data-open]')).toHaveCount(0);
    const st = await page.evaluate(async () => {
      const { S } = await import('/modules/core/state.js');
      return { pagado: S.personales.find(p => p.id === 'p1').pagado, saldo: S.cuentas.find(c => c.id === 'c1').saldo };
    });
    expect(st).toEqual({ pagado: 400_000, saldo: 2_600_000 });
  });
});
