/**
 * extracto.test.js - el extracto del banco en el navegador de verdad (ADR 264).
 *
 * Un extracto de prueba (datos inventados) se dibuja como tabla y se imprime
 * en PDF con Chromium, así sus celdas llegan a pdf.js como en un extracto
 * real. Se elige en "Elegir imagen o PDF" del lector y:
 * - Finko dice que es un extracto, de qué banco, cuántos movimientos y que
 *   cuadran con los saldos; la cuenta del banco viene elegida.
 * - Lo que ya está anotado se ve y no viene marcado; las transferencias y las
 *   cuotas tampoco.
 * - "Agregar" deja los gastos y los ingresos marcados sin cambiar el saldo
 *   de la cuenta, y "Deshacer" los quita.
 * - A 320 px nada se sale de la hoja.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';
import { abrirHojaDelComputador } from './helpers/registrar.js';

test.use({ viewport: { width: 390, height: 844 } });

const fila = (fecha, cod, detalle, valor, saldo) =>
  `<tr><td>${fecha}</td><td>${cod}</td><td class="d">${detalle}</td><td>Medellin</td><td>000000</td><td class="v">${valor}</td><td class="v">${saldo}</td></tr>`;

const EXTRACTO_HTML = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
body{margin:24px;font:9px/1.4 sans-serif;color:#111}
table{border-collapse:collapse;width:100%}td{padding:2px 4px;vertical-align:top}.d{width:45%}.v{text-align:right}
</style></head><body>
<div>Extracto Cuenta Ahorros - Banco de Bogota</div>
<div>FECHA EXTRACTO Noviembre - Diciembre 2026</div>
<div>Cuenta Numero: 009876543</div>
<div>Saldo Inicial: 500,000.00</div>
<div>Saldo Final: 1,946,500.00</div>
<table>
<tr><td>Fecha</td><td>Cod</td><td>Descripcion del Movimiento</td><td>Ciudad</td><td>Documento</td><td>Valor</td><td>Saldo</td></tr>
${fila('02/11', '0014', 'Compra en establecimiento EXITO COLOMBIA<br>efectuada el 02/11/2026', '-80,000.00', '420,000.00')}
${fila('15/11', '0592', 'Abono dispersion Pago Nomina De Empresa De Prueba Sa', '1,800,000.00', '2,220,000.00')}
${fila('16/11', '0054', 'Debito Transfiya 3000000000', '-200,000.00', '2,020,000.00')}
${fila('20/11', '0014', 'Compra en establecimiento FARMATODO', '-35,500.00', '1,984,500.00')}
${fila('01/12', '0658', 'Pago Automatico Cuota de Credito 9999', '-50,000.00', '1,934,500.00')}
${fila('05/12', '0014', 'Compra en establecimiento JUAN VALDEZ', '-12,000.00', '1,922,500.00')}
${fila('10/12', '0060', 'Abono Transferencia desde 00011112222 PRUEBA PEREZ,ANA', '24,000.00', '1,946,500.00')}
</table>
<p>Te recordamos que contamos con la Defensoria del Consumidor Financiero de lunes a viernes en horario de oficina.</p>
</body></html>`;

async function pdfDelExtracto(browser) {
  const ctx = await browser.newContext();
  const hoja = await ctx.newPage();
  await hoja.setContent(EXTRACTO_HTML);
  const pdf = await hoja.pdf({ format: 'Letter', printBackground: true });
  await ctx.close();
  return pdf;
}

const CUENTA = { id: 'c-bog', nombre: 'Ahorros Bogotá', banco: 'Banco de Bogotá', tipo: 'ahorros', saldo: 1946500, activa: true, fechaCreacion: '2026-01-01' };
/** La compra en Farmatodo ya está anotada (un día después, como pasa con las compras con tarjeta). */
const YA_ANOTADO = { id: 'g-ya', monto: 35500, fecha: '2026-11-21', categoria: 'Salud', cuentaId: 'c-bog', fechaCreacion: '2026-11-21T10:00:00Z' };

async function elegirExtracto(page, browser) {
  await sembrar(page, estadoBase({ cuentas: [CUENTA], gastos: [YA_ANOTADO], ingresosPuntuales: [] }));
  await page.goto('/#dash');
  await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
  await abrirHojaDelComputador(page, 'escanear');
  await expect(page.locator('#modal-escaner [data-escaner-estado="inicio"]')).toBeVisible();
  await page.setInputFiles('#escaner-input-archivo', { name: 'extracto.pdf', mimeType: 'application/pdf', buffer: await pdfDelExtracto(browser) });
  const hoja = page.locator('#modal-escaner [data-escaner-estado="extracto"]');
  await expect(hoja).toBeVisible({ timeout: 30_000 });
  return hoja;
}

test.describe('El extracto del banco (ADR 264)', () => {
  test('lee el extracto, marca lo que falta y lo agrega sin mover el saldo', async ({ page, browser }) => {
    const hoja = await elegirExtracto(page, browser);
    await expect(hoja.locator('.escaner__lead')).toContainText('Extracto de Banco de Bogotá');
    await expect(hoja).toContainText('7 movimientos');
    await expect(hoja.locator('[data-extracto-cuadra="si"]')).toBeVisible();
    await expect(hoja.locator('[data-extracto-cuenta]')).toHaveValue('c-bog');

    // Exito, Juan Valdez, la nómina y la transferencia de Ana; no Farmatodo (ya está), ni Transfiya ni la cuota.
    await expect(hoja.locator('[data-extracto-mov]:checked')).toHaveCount(4);
    await expect(hoja.locator('.extracto__fila--ya')).toContainText('Farmatodo');
    await expect(hoja.locator('[data-extracto-grupo="otros"] [data-extracto-mov]:checked')).toHaveCount(0);
    await expect(hoja.locator('[data-extracto-agregar-texto]')).toHaveText('Agregar 4 movimientos');

    // Quitar uno cambia el botón.
    await hoja.locator('.extracto__fila', { hasText: 'Juan Valdez' }).locator('input').uncheck();
    await expect(hoja.locator('[data-extracto-agregar-texto]')).toHaveText('Agregar 3 movimientos');

    await hoja.locator('[data-action="extracto-agregar"]').click();
    await expect(page.locator('#modal-escaner[data-open]')).toHaveCount(0);
    // save() escribe a los 200 ms.
    await expect.poll(async () => (await leerEstado(page)).gastos.length).toBe(2);
    const estado = await leerEstado(page);
    const nuevos = estado.gastos.filter(g => g.id !== 'g-ya');
    expect(nuevos.map(g => [g.fecha, g.monto, g.nota, g.categoria, g.cuentaId, g.sinEfectoSaldo])).toEqual([
      ['2026-11-02', 80000, 'Exito Colombia', 'Mercado', 'c-bog', true],
    ]);
    expect(estado.ingresosPuntuales.map(i => [i.fecha, i.monto, i.descripcion, i.categoria, i.sinEfectoSaldo])).toEqual([
      ['2026-11-15', 1800000, 'Nómina de Empresa De Prueba Sa', 'Salario', true],
      ['2026-12-10', 24000, 'De Prueba Perez Ana', 'Otro', true],
    ]);
    expect(estado.cuentas[0].saldo).toBe(1946500);

    // Deshacer quita lo agregado y deja lo que ya estaba.
    await page.locator('.fk-toast', { hasText: 'del extracto' }).getByRole('button', { name: 'Deshacer' }).click();
    await expect.poll(async () => {
      const e = await leerEstado(page);
      return [e.gastos.length, e.ingresosPuntuales.length];
    }).toEqual([1, 0]);
  });

  test('a 320 px nada se sale de la hoja', async ({ page, browser }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const hoja = await elegirExtracto(page, browser);
    const desborde = await hoja.evaluate(el => el.scrollWidth - el.clientWidth);
    expect(desborde).toBeLessThanOrEqual(0);
    const alto = await hoja.locator('[data-action="extracto-agregar"]').evaluate(b => b.getBoundingClientRect().height);
    expect(alto).toBeGreaterThanOrEqual(44);
  });
});
