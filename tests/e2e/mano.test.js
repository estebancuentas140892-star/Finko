/**
 * mano.test.js - "Llenar a mano" desde el + (ADR 288), en el teléfono: un
 * solo formulario para todo, que se cambia de tipo sin perder lo escrito.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';

test.use({ viewport: { width: 390, height: 844 } });

const cta = (id, nombre, banco, saldo) => ({ id, nombre, banco, tipo: 'Ahorros', saldo, activa: true });
const BASE = {
  cuentas: [cta('a', 'Bancolombia', 'Bancolombia', 1000000), cta('b', 'Nequi', 'Nequi', 200000)],
  compromisos: [{ id: 'd', tipo: 'deuda-entidad', descripcion: 'Davivienda', categoria: 'Libre inversión', saldoTotal: 900000, cuotaMensual: 150000, tasa: 0, diaPago: 18, frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-10-01' }],
};
const datos = page => page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')));

async function abrir(page, { lugar = 'movimientos', ...extra } = {}) {
  await page.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await sembrar(page, estadoBase({ ...BASE, ...extra }));
  await page.goto(`/#${lugar}`);
  await page.waitForSelector('.section.active');
  await page.click('.nav-item--registrar');
  await expect(page.locator('#modal-anotar[data-open]')).toHaveCount(1);
}
const elegir = (page, tipo) => page.click(`#modal-anotar [data-action="mano-abrir"][data-tipo="${tipo}"]`);
const cambiarA = async (page, tipo) => { await page.click('#mano-cambiar'); await page.click(`[data-action="mano-tipo"][data-tipo="${tipo}"]`); };
const guardar = page => page.click('#mano-pie [data-action="mano-guardar"]');

test('un gasto: el valor, el nombre y listo', async ({ page }) => {
  await abrir(page);
  await elegir(page, 'gasto');
  await page.fill('#mano-monto', '22000');
  await page.fill('#mano-nombre', 'Almuerzo');
  await expect(page.locator('#mano-queda')).toContainText('te quedan');
  await guardar(page);
  await expect(page.locator('.modal-overlay[data-open]')).toHaveCount(0);
  await expect(page.getByText('Quedó en Día a día')).toBeVisible();
  await expect.poll(async () => (await datos(page)).gastos.map(g => [g.monto, g.nota])).toEqual([[22000, 'Almuerzo']]);
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await expect.poll(async () => (await datos(page)).gastos.length).toBe(0);
});

test('sin valor no guarda: dice qué falta al lado del campo', async ({ page }) => {
  await abrir(page);
  await elegir(page, 'gasto');
  await guardar(page);
  await expect(page.locator('#mano-error-monto')).toHaveText('Escribe cuánto fue.');
  await expect(page.locator('#mano-monto')).toBeFocused();
  await page.fill('#mano-monto', '5000');
  await expect(page.locator('.mano-error')).toHaveCount(0);
});

test('al cambiar de tipo queda lo que ya se llenó', async ({ page }) => {
  await abrir(page);
  await elegir(page, 'gasto');
  await page.fill('#mano-monto', '55000');
  await page.fill('#mano-nombre', 'Plan del celular');
  await cambiarA(page, 'fijos');
  await page.click('[data-clase="servicio"]');
  await expect(page.locator('#mano-titulo')).toHaveText('Pago fijo');
  await expect(page.locator('#mano-monto')).toHaveValue('55.000');
  await expect(page.locator('#mano-nombre')).toHaveValue('Plan del celular');
  await guardar(page);
  await expect.poll(async () => (await datos(page)).compromisos.filter(c => c.tipo === 'fijo').map(c => [c.descripcion, c.monto])).toEqual([['Plan del celular', 55000]]);
});

test('un abono: si se dice, se elige cuál y se ofrece su cuota', async ({ page }) => {
  await abrir(page);
  await page.fill('#anotar-texto', 'Aboné a la deuda');
  await page.click('[data-action="anotar-formulario"]');
  await expect(page.locator('.mano-cual .mano-opcion')).toContainText('Davivienda');
  await expect(page.locator('#mano-monto')).toHaveValue('150.000');
  await page.fill('#mano-monto', '100000');
  await expect(page.locator('#mano-queda')).toHaveText('Quedas debiendo $800.000.');
  await guardar(page);
  await expect.poll(async () => (await datos(page)).compromisos[0].saldoTotal).toBe(800000);
});

test('"Llenar a mano" no ofrece pagar, abonar ni aportar a lo que ya existe (ADR 298)', async ({ page }) => {
  await abrir(page, {
    metas: [{ id: 'v', nombre: 'Viaje', montoObjetivo: 1000000, montoActual: 200000, fechaCreacion: '2026-12-01' }],
    apartados: [{ id: 'r', nombre: 'SOAT', montoObjetivo: 500000, montoActual: 0, activo: true }],
    personales: [{ id: 'p', persona: 'Luis', monto: 150000, pagado: 0, pagos: [], liquidado: false }],
  });
  await elegir(page, 'gasto');
  for (const tipo of ['fijos', 'deudas', 'metas', 'apartados', 'presto']) {
    await cambiarA(page, tipo);
    await expect(page.locator('#modal-mano')).not.toContainText(/Davivienda|Viaje|SOAT|Luis/);
    await expect(page.locator('#modal-mano :is([data-action="mano-camino"], [data-tipo$="aporte"], [data-tipo="abono"], [data-tipo="pago-fijo"], [data-tipo="me-pagaron"])')).toHaveCount(0);
  }
});

test('lo que no alcanza se corrige con un toque', async ({ page }) => {
  await abrir(page, { gastos: [{ id: 'g', monto: 1000, categoria: 'Otros', nota: 'X', fecha: '2026-12-20', cuentaId: 'b' }] });
  await elegir(page, 'gasto');
  await page.click('#mano-form [data-hoja="cuenta"]');
  await page.click('#mano-mini [data-valor="b"]');
  await page.fill('#mano-monto', '500000');
  await expect(page.locator('.mano-aviso')).toContainText('Te faltan $300.000');
  await page.click('.mano-aviso [data-valor="a"]');
  await expect(page.locator('.mano-aviso')).toHaveCount(0);
  await expect(page.locator('#mano-queda')).toHaveText('En Bancolombia te quedan $500.000.');
});

test('al cerrar a medias, el + ofrece seguir', async ({ page }) => {
  await abrir(page);
  await elegir(page, 'gasto');
  await page.fill('#mano-monto', '100000');
  await page.fill('#mano-nombre', 'Droguería');
  await page.click('#modal-mano [data-action="modal-close"]');
  await expect(page.getByText('Guardamos lo que llevabas')).toBeVisible();
  await expect.poll(async () => (await datos(page)).config.borrador?.nombre).toBe('Droguería');
  await page.click('.nav-item--registrar');
  await page.click('[data-action="mano-seguir-borrador"]');
  await expect(page.locator('#mano-nombre')).toHaveValue('Droguería');
  await guardar(page);
  await expect.poll(async () => [(await datos(page)).gastos.length, (await datos(page)).config.borrador]).toEqual([1, undefined]);
});

test('de la frase a mano, con lo que Finko entendió', async ({ page }) => {
  await abrir(page);
  await page.fill('#anotar-texto', 'Quiero juntar 4 millones para un viaje');
  await page.click('#anotar-caja-pie [data-action="anotar-formulario"]');
  await expect(page.locator('#mano-titulo')).toHaveText('Meta');
  await expect(page.locator('#mano-monto')).toHaveValue('4.000.000');
  await page.click('#mano-form [data-hoja="mes"]');
  await page.click('[data-action="mano-mes"][data-valor="2027-06"]');
  await expect(page.locator('#mano-queda')).toContainText('en junio de 2027 la tienes');
  await guardar(page);
  await expect.poll(async () => (await datos(page)).metas.map(m => [m.montoObjetivo, m.fechaLimite])).toEqual([[4000000, '2027-06-30']]);
});

test('una cuenta que falta se agrega sin perder lo que se llenaba', async ({ page }) => {
  await abrir(page);
  await elegir(page, 'ingreso');
  await page.fill('#mano-monto', '80000');
  await page.click('#mano-form [data-hoja="cuenta"]');
  await page.click('[data-action="mano-agregar-cuenta"]');
  await page.fill('#mano-monto', '0');
  await page.fill('#mano-nombre', 'Daviplata');
  await guardar(page);
  await expect(page.locator('#mano-titulo')).toHaveText('Ingreso');
  await expect(page.locator('#mano-monto')).toHaveValue('80.000');
  await expect(page.locator('#mano-queda')).toHaveText('Daviplata sube a $80.000.');
});

test('entre cuentas: se elige, se voltea y se guarda', async ({ page }) => {
  await abrir(page);
  await elegir(page, 'transferir');
  await page.fill('#mano-monto', '50000');
  const antes = await page.locator('.mano-lado b').allTextContents();
  await page.click('[data-action="mano-voltear"]');
  expect(await page.locator('.mano-lado b').allTextContents()).toEqual(antes.reverse());
  await guardar(page);
  await expect.poll(async () => (await datos(page)).transferencias?.length).toBe(1);
});

/** Lo que se sale de la pantalla o se corta. */
const seSalen = page => page.evaluate(() => [...document.querySelectorAll('#modal-mano :is(button, input, textarea, p)')].filter(e => e.checkVisibility() && (e.getBoundingClientRect().right > window.innerWidth + 0.5 || e.getBoundingClientRect().left < -0.5)).map(e => e.id || e.className));

for (const ancho of [320, 390, 430]) {
  test(`a ${ancho}px todo cabe en los 12 formularios`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 780 });
    await abrir(page, { config: { nivel: 'avanzado', semanaVista: '2099-01-01' } });
    await page.click('#modal-anotar [data-action="mano-abrir"][data-tipo=""]');
    const tipos = await page.locator('[data-action="mano-tipo"]').evaluateAll(l => l.map(b => b.dataset.tipo));
    expect(tipos).toHaveLength(12);
    for (const tipo of tipos) {
      await page.click(`[data-action="mano-tipo"][data-tipo="${tipo}"]`);
      const camino = page.locator('#modal-mano :is([data-action="mano-camino"], [data-clase])');
      // Un pago fijo se escoge en dos toques: qué es y cuál.
      while (await camino.count()) {
        expect(await seSalen(page), `${tipo}, antes`).toEqual([]);
        await camino.first().click();
      }
      await page.fill('#mano-monto', '123456789');
      expect(await seSalen(page), tipo).toEqual([]);
      await page.click('#mano-cambiar');
    }
  });
}

for (const [lugar, boton, sugerido] of [['metas', 'Crear mi primera meta', 'metas'], ['apartados', 'Crear mi primera reserva', 'apartados'], ['personales', 'Registrar un préstamo', 'presto'], ['inversion', 'Registrar una inversión', 'inversion']]) {
  test(`#${lugar} vacío: su botón abre el mismo +, con lo suyo primero`, async ({ page }) => {
    await sembrar(page, estadoBase(BASE));
    await page.goto(`/#${lugar}`);
    await page.getByRole('button', { name: boton }).click();
    await expect(page.locator('#anotar-titulo')).toHaveText('¿Qué anotamos?');
    await expect(page.locator('.mano-sugerido')).toHaveAttribute('data-tipo', sugerido);
  });
}

test('con algo guardado, la sección no repite el +', async ({ page }) => {
  await sembrar(page, estadoBase({
    ...BASE,
    compromisos: [{ id: 'f', tipo: 'fijo', descripcion: 'Arriendo', categoria: 'Arriendo', monto: 900000, frecuencia: 'Mensual', diaPago: 5, activo: true }],
    metas: [{ id: 'm', nombre: 'Viaje', montoObjetivo: 1000000, montoActual: 0, completada: false }],
    apartados: [{ id: 'r', nombre: 'SOAT', montoObjetivo: 600000, montoActual: 0, completado: false }],
    personales: [{ id: 'p', persona: 'Camila', monto: 80000, pagado: 0, fecha: '2026-12-01', liquidado: false }],
    inversiones: [{ id: 'i', tipo: 'CDT', nombre: 'CDT', monto: 500000, tasaEA: 10, fechaInicio: '2026-11-01', plazoMeses: 6 }],
  }));
  for (const [lugar, seccion, nombre, accion] of [['fijos', 'compromisos', 'Arriendo', 'fijo-agregar'], ['metas', 'metas', 'Viaje', 'nueva-meta'], ['apartados', 'apartados', 'SOAT', 'nuevo-apartado'], ['personales', 'personales', 'Camila', 'nuevo-personal'], ['inversion', 'inversion', 'CDT', 'inversion-nueva']]) {
    await page.goto(`/#${lugar}`);
    await expect(page.locator(`#sec-${seccion}`)).toContainText(nombre);
    await expect(page.locator(`#sec-${seccion} [data-action="${accion}"]:visible`)).toHaveCount(0);
  }
});

test('un servicio con su nombre corto queda completo, y se puede devolver (ADR 291)', async ({ page }) => {
  await abrir(page);
  await elegir(page, 'fijos');
  await page.click('[data-clase="suscripcion"]');
  await page.click('#modal-mano .cuadro--otra');
  await page.fill('#mano-monto', '40000');
  await page.fill('#mano-nombre', 'Win+');
  await page.locator('#mano-nombre').press('Enter');
  await expect(page.locator('#mano-nombre')).toHaveValue('Win+ Fútbol');
  await page.fill('#mano-nombre', 'Win+');
  await page.locator('#mano-nombre').press('Enter');
  await expect(page.locator('#mano-nombre')).toHaveValue('Win+');
  await page.fill('#mano-nombre', 'max');
  // Se guarda sin salir del campo: también se completa.
  await guardar(page);
  await expect.poll(async () => (await datos(page)).compromisos.filter(c => c.tipo === 'fijo').map(c => [c.descripcion, c.marcaId, c.categoria])).toEqual([['HBO Max', 'hbomax', 'Streaming']]);
});

test('al cambiar qué pago es, lo que se había escogido no queda de nombre', async ({ page }) => {
  await abrir(page);
  await elegir(page, 'fijos');
  await page.click('[data-clase="arriendo"]');
  await expect(page.locator('#mano-nombre')).toHaveValue('Arriendo');
  await cambiarA(page, 'fijos');
  await page.click('[data-clase="servicio"]');
  await expect(page.locator('#mano-titulo')).toHaveText('¿Qué servicio es?');
  await page.click('#modal-mano .cuadro--otra');
  await expect(page.locator('#mano-nombre')).toHaveValue('');
  // Lo que escribió la persona sí queda.
  await page.fill('#mano-nombre', 'Vigilancia');
  await cambiarA(page, 'fijos');
  await page.click('[data-clase="otro"]');
  await page.click('#modal-mano .cuadro--otra');
  await expect(page.locator('#mano-nombre')).toHaveValue('Vigilancia');
});

/** Los nombres de los logos a la vista. */
const logos = page => page.locator('#modal-mano .cuadricula__uno:visible').allTextContents().then(l => l.map(t => t.trim()));

test('el banco de una deuda: primero el que ya tiene, y el resto en "8 más" (ADR 315)', async ({ page }) => {
  await abrir(page);
  await elegir(page, 'deudas');
  await page.click('[data-clase="banco"]');
  await expect(page.locator('#mano-titulo')).toHaveText('¿Cuál banco es?');
  expect(await logos(page)).toEqual(['Nequi', 'Bancolombia', 'Daviplata', 'Davivienda', 'Nu', '8 más']);
  await page.locator('#modal-mano').getByRole('button', { name: /8 más/ }).click();
  const todos = await logos(page);
  expect(todos).toContain('Mercado Pago');
  expect(todos).not.toContain('Colpatria');
  await page.locator('#modal-mano').getByRole('button', { name: 'Lulo Bank' }).click();
  await expect(page.locator('#mano-nombre')).toHaveValue('Lulo Bank');
  await page.fill('#mano-monto', '700000');
  await guardar(page);
  await expect.poll(async () => (await datos(page)).compromisos.map(c => [c.descripcion, c.saldoTotal])).toContainEqual(['Lulo Bank', 700000]);
});

test('una cuenta en Mercado Pago toma su nombre y su logo (ADR 315)', async ({ page }) => {
  await abrir(page, { lugar: 'tesoreria' });
  await elegir(page, 'cuenta');
  await page.click('#mano-form [data-hoja="banco"]');
  await expect(page.locator('#mano-mini')).not.toContainText('Colpatria');
  await page.locator('#mano-mini').getByRole('button', { name: /8 más/ }).click();
  await page.locator('#mano-mini').getByRole('button', { name: 'Mercado Pago' }).click();
  await expect(page.locator('#mano-nombre')).toHaveValue('Mercado Pago');
  await page.fill('#mano-monto', '90000');
  await guardar(page);
  await expect.poll(async () => (await datos(page)).cuentas.map(c => [c.nombre, c.banco, c.saldo]).at(-1)).toEqual(['Mercado Pago', 'Mercado Pago', 90000]);
});
