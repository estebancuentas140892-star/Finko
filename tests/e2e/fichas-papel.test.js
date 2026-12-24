/**
 * fichas-papel.test.js - las fichas son el mismo papel (GAS.20g, ADR 209 D13).
 *
 * La ficha de un gasto: su papel "Comprobante" con todo puesto; tocar la
 * cifra vuelve al teclado con el valor y, al seguir, el papel con el cambio
 * guardado. Abajo, "Toca un renglón para cambiarlo." y "Repetir este gasto";
 * la papelera, junto a la ✕.
 *
 * La ficha de una deuda: su papel "Deuda" con quién, "Te falta", la cuota
 * con su vencimiento, cuándo se paga y la tasa; tocar "Se paga" abre "Editar
 * deuda" en "¿Qué día pagas la cuota?". Abajo, "Abonar $410.000" y "Ver sus
 * pagos". A 320 x 568 nada se sale de su caja.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';
import { abrirFichaDeLaDeuda } from './helpers/registrar.js';

const CREADA = '2026-01-01T00:00:00.000Z';
const CUENTA = { id: 'c1', nombre: 'Efectivo', banco: '', tipo: 'Efectivo', saldo: 95_000, activa: true, fechaCreacion: CREADA };
const DEUDA = {
  id: 'd1', tipo: 'deuda-entidad', descripcion: 'Libre inversión Davivienda', categoria: 'Libre inversión',
  saldoTotal: 6_200_000, cuotaMensual: 410_000, diaPago: 27, tasa: 0.22, tasaUnidad: 'EA', frecuencia: 'Mensual',
  activo: true, fechaCreacion: CREADA,
};

const abrir = (page, accion, datos = {}) => page.evaluate(([a, d]) => {
  const b = document.createElement('button');
  b.dataset.action = a;
  Object.assign(b.dataset, d);
  document.body.appendChild(b);
  b.click();
  b.remove();
}, [accion, datos]);

/** Los textos que se salen de su caja o que el borde de la hoja corta. */
const fueraDeCaja = (raiz) => raiz.evaluate((hoja) => {
  const ancho = hoja.getBoundingClientRect();
  return [...hoja.querySelectorAll('.papel__v, .papel__v-fila, .papel__sub, .papel__k-chico, .papel__monto, .btn, .ficha__pista, .modal__title')]
    .filter(e => e.getBoundingClientRect().width > 0)
    .filter(e => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > ancho.right + 1)
    .map(e => e.textContent.trim().slice(0, 40));
});

async function fichaDelGasto(page) {
  await page.clock.setFixedTime(new Date('2026-11-20T10:00:00'));
  await sembrar(page, estadoBase({
    cuentas: [CUENTA],
    gastos: [{ id: 'g1', categoria: 'Café', subcategoriaId: 'cafe-tinto', caracter: 'necesidad', nota: '', monto: 9_500, fecha: '2026-11-20', cuentaId: 'c1' }],
  }));
  await page.goto('/#gast');
  await page.waitForSelector('#sec-gast.active', { timeout: 10_000 });
  await abrir(page, 'editar-gasto', { id: 'g1' });
  const hoja = page.locator('#modal-gasto[data-open]');
  await expect(hoja.locator('#form-gasto[data-ficha]')).toBeVisible();
  return hoja;
}

async function fichaDeLaDeuda(page) {
  await page.clock.setFixedTime(new Date('2026-11-28T10:00:00'));
  await sembrar(page, estadoBase({
    cuentas: [CUENTA],
    compromisos: [DEUDA],
    gastos: [{ id: 'p1', compromisoId: 'd1', categoria: 'Deudas', monto: 410_000, fecha: '2026-10-27', cuentaId: 'c1' }],
  }));
  await page.goto('/#deudas');
  await page.waitForSelector('#sec-compromisos.active', { timeout: 10_000 });
  await abrirFichaDeLaDeuda(page, 'd1');
  const hoja = page.locator('#modal-detalle-fila[data-open]');
  await expect(hoja.locator('.ficha-papel')).toBeVisible();
  return hoja;
}

test.describe('GAS.20g - las fichas son el mismo papel (ADR 209 D13)', () => {
  test.use({ viewport: { width: 393, height: 873 }, hasTouch: true });

  test('la ficha del gasto: el papel completo, la cifra se cambia en el teclado y se guarda sola', async ({ page }) => {
    const hoja = await fichaDelGasto(page);
    await expect(hoja.locator('.modal__title')).toHaveText('Tinto');
    await expect(hoja.locator('.modal__header [data-gasto-papelera]')).toBeVisible();
    const papel = hoja.locator('#form-gasto .papel');
    await expect(papel.locator('.factura__tipo')).toHaveText('Comprobante');
    await expect(papel.locator('#gasto-papel-monto .papel__monto')).toHaveText('$9.500');
    await expect(papel.locator('#gasto-papel-categoria')).toHaveText('Café');
    await expect(papel.locator('#gasto-papel-detalle .papel__pastilla')).toHaveText('Necesidad');
    await expect(papel.locator('#gasto-papel-cuenta .papel__sub')).toHaveText('Te quedan $95.000');
    await expect(papel.locator('#gasto-papel-fecha .papel__v-fila')).toHaveText('Hoy');
    await expect(hoja.locator('.ficha__pista')).toHaveText('Toca un renglón para cambiarlo.');
    await expect(hoja.locator('.ficha__repetir')).toBeInViewport();
    expect(await fueraDeCaja(hoja)).toEqual([]);

    await papel.locator('#gasto-papel-monto').click();
    const form = hoja.locator('#form-gasto');
    await expect(form).toHaveAttribute('data-etapa-actual', 'monto');
    await expect(form.locator('#gasto-monto')).toHaveValue('9.500');
    // $9.500 pasa a $95.000: un cero más, y "Listo" vuelve al papel, no a la categoría.
    await form.locator('[data-etapa="monto"] [data-tecla="0"]').click();
    await expect(papel.locator('#gasto-papel-monto .papel__monto')).toHaveText('$95.000');
    await form.locator('[data-gasto-seguir="monto"]').click();
    await expect(form).toHaveAttribute('data-etapa-actual', 'revisar');
    await expect(page.locator('.fk-toast__accion')).toHaveText('Deshacer');
    await expect(papel.locator('#gasto-papel-monto .papel__monto')).toHaveText('$95.000');
    await expect(hoja.locator('.ficha__repetir')).toBeVisible();
  });

  test('la ficha de la deuda: su papel, "Se paga" abre su pregunta y "Abonar" con la cifra', async ({ page }) => {
    const hoja = await fichaDeLaDeuda(page);
    await expect(hoja.locator('.detalle-fila__titulo')).toHaveText('Libre inversión Davivienda');
    await expect(hoja.locator('.ficha-fijo__papelera')).toHaveAttribute('aria-label', 'Eliminar esta deuda');
    const papel = hoja.locator('.papel');
    await expect(papel.locator('.factura__tipo')).toHaveText('Deuda');
    await expect(papel.locator('.papel__quien .papel__v')).toHaveText(['Libre inversión', 'Davivienda']);
    await expect(papel.locator('.papel__cifra .papel__monto')).toHaveText('$6.200.000');
    const cuota = papel.locator('[data-paso="cuota"]');
    await expect(cuota.locator('.papel__k-chico')).toHaveText('Cuota de noviembre');
    await expect(cuota.locator('.papel__sub')).toHaveText('Venció el viernes 27');
    await expect(cuota).toHaveClass(/papel__fila--alerta/);
    await expect(papel.locator('[data-paso="dia"] .papel__v-fila')).toHaveText('El 27 de cada mes');
    await expect(papel.locator('[data-paso="Tasa de interés"] .papel__v-fila')).toHaveText('22 % EA');
    // 2026-12-16: lo pagado y las cuotas que salen de la cuota y la tasa.
    await expect(papel.locator('.papel__cifra .papel-medidor__ley')).toHaveText('Llevas pagado $410.000 de $6.610.000 en 1 pago');
    await expect(papel.locator('[data-paso="Cuotas que faltan"] .papel__v-fila')).toHaveText('Unas 18 cuotas');
    await expect(papel.locator('.papel__mas')).toHaveText(['NotaAlgo que quieras recordar']);
    const acciones = hoja.locator('.ficha-papel__acciones .btn');
    await expect(acciones).toHaveText(['Abonar $410.000', 'Ver sus pagos']);
    expect(await fueraDeCaja(hoja)).toEqual([]);

    await papel.locator('[data-paso="dia"]').click();
    const editar = page.locator('#modal-compromiso[data-open]');
    await expect(editar).toBeVisible();
    await expect(editar.locator('#form-compromiso')).toHaveAttribute('data-pregunta-actual', /.+/);
    await expect(editar.locator('[data-pregunta-id="dia"]')).toHaveAttribute('data-pregunta-on', '');
  });

  test('a 320 x 568 nada se sale de su caja', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    const gasto = await fichaDelGasto(page);
    expect(await fueraDeCaja(gasto)).toEqual([]);
    await page.goto('about:blank');
    const deuda = await fichaDeLaDeuda(page);
    expect(await fueraDeCaja(deuda)).toEqual([]);
  });
});
