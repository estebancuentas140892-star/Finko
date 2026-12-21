/**
 * escaner.test.js - el lector de recibos en el navegador de verdad (ADR 228).
 *
 * Cubre lo que las pruebas unitarias no pueden: Tesseract.js, pdf.js y el
 * service worker corriendo en Chromium.
 * - La hoja abre desde Registrar con sus dos caminos y el aviso de la primera
 *   descarga.
 * - Una foto de un recibo de prueba se lee con la misma CSP de producción
 *   (vercel.json), que es la que exige 'wasm-unsafe-eval'.
 * - Un PDF con texto se lee sin descargar el lector de fotos, y la hoja
 *   muestra lo que Finko encontró: el total arriba, el lugar y la fecha.
 * - Un archivo que no es foto ni PDF se rechaza con un mensaje claro.
 * - "Registrar como gasto" abre el gasto con lo leído y solo guarda cuando la
 *   persona confirma (LEC.4a); "Es un abono a una deuda" pregunta a cuál y
 *   abre su abono con lo leído (LEC.4b).
 * - "Guardar el documento" (LEC.5a) lo deja en el teléfono sin registrar
 *   nada: aparece en "Tus documentos", se ve, se descarga igual al original
 *   y se borra con confirmación. Una foto se guarda comprimida en JPEG, con
 *   la CSP de producción.
 * - Al registrar desde el recibo (LEC.5b), "Guardar también el documento"
 *   viene marcada: el gasto queda unido a su documento, que se abre desde
 *   la hoja del gasto y se va cuando el gasto se deshace. Desmarcada, no se
 *   guarda nada; si el gasto no se confirma, el documento queda guardado solo.
 * - Lo entregado y el cambio (LEC.7): con la casilla "El cambio quedó en
 *   otra cuenta" marcada, al guardar el gasto se abre la transferencia del
 *   cambio desde la cuenta del gasto; nada se mueve hasta confirmarla.
 * - El service worker guarda el lector en su propio caché y lo entrega sin
 *   conexión.
 * - A 320, 360, 375, 393 y 430 px nada se sale de la hoja y los botones miden
 *   al menos 44 px de alto.
 *
 * - Una foto difícil (LEC.6a): el mismo recibo en tinta morada desteñida,
 *   sobre un fondo oscuro con textura, torcido y cruzado por un esfero, da
 *   su total, su lugar y su fecha.
 * - Una cuenta por pagar en PDF (LEC.6a) que cita su contrato y una cláusula
 *   se lee como cuenta: empresa, pague hasta, fecha y referencia, con el
 *   texto plegado; no como contrato.
 *
 * El recibo y la cuenta son sintéticos: los dibuja la prueba, no son
 * documentos reales. La precisión con recibos reales se mide aparte.
 */

import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';

test.use({ viewport: { width: 390, height: 844 } });

/** Leer una foto la primera vez incluye bajar el lector: más que los 30 s de siempre. */
const TIEMPO_LECTURA = 120_000;

const RECIBO_HTML = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
body{margin:0;background:#fff}
.r{width:300px;padding:18px 16px;font:13px/1.45 "DejaVu Sans Mono",monospace;color:#111;background:#fff}
.c{text-align:center}.f{display:flex;justify-content:space-between}.b{font-weight:bold}
hr{border:0;border-top:1px dashed #333}
</style></head><body><div class="r" id="r">
<div class="c b">SUPERMERCADO DE PRUEBA S.A.S</div>
<div class="c">NIT 900.123.456-7</div>
<div class="c">Tel: 604 444 5566</div>
<hr>
<div>FACTURA ELECTRONICA DE VENTA</div>
<div>No. FE-12345</div>
<div>Fecha: 15/12/2026  Hora: 18:42</div>
<hr>
<div class="f"><span>ARROZ 1KG</span><span>4.500</span></div>
<div class="f"><span>LECHE ENTERA 1L</span><span>3.900</span></div>
<div class="f"><span>PAN TAJADO</span><span>6.800</span></div>
<div class="f"><span>HUEVOS X30</span><span>17.900</span></div>
<hr>
<div class="f"><span>SUBTOTAL</span><span>27.647</span></div>
<div class="f"><span>IVA 19%</span><span>5.253</span></div>
<div class="f b"><span>TOTAL A PAGAR</span><span>$33.100</span></div>
<div class="f"><span>EFECTIVO</span><span>$50.000</span></div>
<div class="f"><span>CAMBIO</span><span>$16.900</span></div>
<hr>
<div class="c">GRACIAS POR SU COMPRA</div>
</div></body></html>`;

/** Las cabeceras de seguridad de producción, leídas de vercel.json (no copiadas). */
function cabecerasDeProduccion() {
  const config = JSON.parse(readFileSync(join(process.cwd(), 'vercel.json'), 'utf8'));
  const todas = config.headers.find(h => h.source === '/(.*)').headers;
  const elegir = ['Content-Security-Policy', 'X-Content-Type-Options', 'Permissions-Policy'];
  return Object.fromEntries(todas.filter(h => elegir.includes(h.key)).map(h => [h.key.toLowerCase(), h.value]));
}

/** El recibo de prueba como foto (PNG) y como PDF con texto. */
async function dibujarRecibo(browser) {
  const ctx = await browser.newContext({ deviceScaleFactor: 2 });
  const hoja = await ctx.newPage();
  await hoja.setContent(RECIBO_HTML);
  const png = await hoja.locator('#r').screenshot();
  const pdf = await hoja.pdf({ width: '90mm', height: '170mm', printBackground: true });
  await ctx.close();
  return { png, pdf };
}

/**
 * LEC.6a: el recibo de prueba como una foto difícil: tinta morada que se
 * destiñe hacia abajo, fondo oscuro con textura, torcido 1,5 grados, una
 * sombra y un trazo de esfero que lo cruza. Determinista (sin azar real).
 */
async function fotoDificil(browser, png) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const b64 = await page.evaluate(async (pngB64) => {
    const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${pngB64}`)).blob());
    const W = 1200;
    const H = 1600;
    const lienzo = (ancho, alto) => Object.assign(document.createElement('canvas'), { width: ancho, height: alto });
    const c = lienzo(W, H);
    const x = c.getContext('2d');
    let semilla = 7;
    const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
    x.fillStyle = '#2a2622';
    x.fillRect(0, 0, W, H);
    for (let i = 0; i < 6000; i++) {
      const g = 20 + azar() * 50;
      x.fillStyle = `rgb(${g},${g * 0.95},${g * 0.9})`;
      x.fillRect(azar() * W, azar() * H, 2 + azar() * 6, 2 + azar() * 6);
    }
    const rw = 640;
    const rh = Math.round(img.height * rw / img.width);
    const r = lienzo(rw, rh);
    const rx = r.getContext('2d');
    rx.drawImage(img, 0, 0, rw, rh);
    rx.globalCompositeOperation = 'lighten';
    const tinta = rx.createLinearGradient(0, 0, 0, rh);
    tinta.addColorStop(0, 'rgb(110,90,190)');
    tinta.addColorStop(1, 'rgb(175,160,225)');
    rx.fillStyle = tinta;
    rx.fillRect(0, 0, rw, rh);
    x.save();
    x.translate(W / 2, H / 2);
    x.rotate(1.5 * Math.PI / 180);
    x.fillStyle = '#f1efe9';
    x.fillRect(-rw / 2 - 20, -rh / 2 - 30, rw + 40, rh + 60);
    x.globalCompositeOperation = 'multiply';
    x.drawImage(r, -rw / 2, -rh / 2);
    x.restore();
    const sombra = x.createLinearGradient(0, 0, W, H);
    sombra.addColorStop(0, 'rgba(0,0,0,0)');
    sombra.addColorStop(0.6, 'rgba(0,0,0,0.18)');
    sombra.addColorStop(1, 'rgba(0,0,0,0.05)');
    x.fillStyle = sombra;
    x.fillRect(0, 0, W, H);
    x.strokeStyle = '#141414';
    x.lineWidth = 5;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(560, 300);
    x.bezierCurveTo(640, 320, 520, 900, 560, 1250);
    x.lineTo(700, 1200);
    x.stroke();
    return c.toDataURL('image/jpeg', 0.85).split(',')[1];
  }, png.toString('base64'));
  await ctx.close();
  return Buffer.from(b64, 'base64');
}

/**
 * LEC.6a: una cuenta de internet en PDF, con datos inventados. Cita su
 * contrato y una cláusula, como las reales, y trae el código de barras de
 * pago con su línea de números.
 */
const CUENTA_HTML = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
body{margin:0;font:12px/1.5 sans-serif;color:#111}.p{padding:24px}
</style></head><body><div class="p">
<div>COMCEL S.A.</div>
<div>ESTRATO: 3</div>
<div>FECHA DE FACTURA: Dic 01/26</div>
<div>REFERENCIA DE PAGO: 11112222</div>
<div>INTERNET 500 MB $ 69.900</div>
<div>DESCUENTO INTERNET $ -7.767</div>
<div>CLARO VIDEO Incluido sin costo adicional</div>
<div>PAGAR ANTES DE: Dic 15/26</div>
<div>TOTAL A PAGAR: $ 64.990</div>
<div>Con app Mi Claro puedes pagar tu factura.</div>
<div>Contrato de Condiciones Uniformes, cláusula 12: el no pago da lugar a la suspensión.</div>
<div>(415)7700000000024(8020)1000000001000011112222(3900)00064990(96)20261215</div>
</div></body></html>`;

/** El valor de una fila de "lo que Finko encontró" (Lugar, Fecha, NIT...). */
const campo = (resultado, rotulo) => resultado.locator('.escaner__campo', { has: resultado.page().locator('dt', { hasText: rotulo }) }).locator('dd');

/**
 * Espera a que la hoja termine de abrir (las animaciones infinitas no
 * cuentan): medir a mitad de la animación da botones de 43,99 px.
 */
const quieta = page => page.waitForFunction(() => document.getAnimations()
  .every(a => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity));

/** Un gasto fijo por pagar este mes, para pagarlo con un recibo (LEC.4c). */
const FIJO_LEC = { id: 'f-lec', descripcion: 'Energía de prueba', tipo: 'fijo', monto: 120000, frecuencia: 'Mensual', diaPago: 20, fechaCreacion: '2026-12-01', activo: true };

async function abrirEscaner(page, estado = estadoBase()) {
  await sembrar(page, estado);
  await page.goto('/#dash');
  await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
  await page.click('.nav-item--registrar');
  await page.click('.registrar__tile[data-kind="escanear"]');
  await expect(page.locator('#modal-escaner[data-open]')).toHaveCount(1);
  await expect(page.locator('#modal-escaner [data-escaner-estado="inicio"]')).toBeVisible();
}

test.describe('Escanear un recibo (ADR 228)', () => {

  test('abre desde Registrar con cámara, archivo y el aviso de la primera descarga', async ({ page }) => {
    await abrirEscaner(page);
    const hoja = page.locator('#modal-escaner');
    await expect(hoja.locator('[data-action="escanear-elegir"][data-fuente="camara"]')).toBeVisible();
    await expect(hoja.locator('[data-action="escanear-elegir"][data-fuente="archivo"]')).toBeVisible();
    await expect(hoja.locator('[data-escaner-primera-vez]')).toBeVisible();
    await expect(hoja.locator('#escaner-input-camara')).toHaveAttribute('capture', 'environment');
    await expect(hoja.locator('#escaner-input-archivo')).toHaveAttribute('accept', /application\/pdf/);

    // Cada opción da su consejo antes de abrir la cámara o los archivos.
    await hoja.locator('[data-action="escanear-elegir"][data-fuente="camara"]').click();
    await expect(hoja.locator('[data-escaner-estado="antes"] [data-escaner-consejo]')).toContainText('luz');
    await expect(hoja.getByRole('button', { name: 'Abrir la cámara' })).toBeVisible();
    await hoja.getByRole('button', { name: 'Volver' }).click();
    await hoja.locator('[data-action="escanear-elegir"][data-fuente="archivo"]').click();
    await expect(hoja.locator('[data-escaner-estado="antes"] [data-escaner-consejo]')).toContainText('PDF');
  });

  test('un PDF con texto se lee sin descargar el lector de fotos', async ({ page, browser }) => {
    const { pdf } = await dibujarRecibo(browser);
    const pedidosOcr = [];
    page.on('request', r => { if (r.url().includes('/vendor/ocr/')) pedidosOcr.push(r.url()); });
    await abrirEscaner(page);

    await page.setInputFiles('#escaner-input-archivo', { name: 'factura.pdf', mimeType: 'application/pdf', buffer: pdf });
    const resultado = page.locator('#modal-escaner [data-escaner-estado="resultado"]');
    await expect(resultado).toBeVisible({ timeout: 30_000 });
    await expect(resultado.locator('details:has(pre) > summary')).toHaveText('Texto del PDF');
    const texto = await resultado.locator('.escaner__pre').textContent();
    expect(texto).toContain('TOTAL A PAGAR');
    expect(texto).toContain('$33.100');
    await expect(resultado.locator('.escaner__total-valor')).toHaveText('$33.100');
    await expect(campo(resultado, 'Lugar')).toHaveText('SUPERMERCADO DE PRUEBA S.A.S');
    await expect(campo(resultado, 'Fecha')).toContainText('15 de dic');
    await expect(resultado.locator('.escaner__productos li')).toHaveCount(4);
    expect(pedidosOcr).toEqual([]);
  });

  test('una foto difícil (fondo oscuro, tinta desteñida, torcida, con un esfero encima) da su total, lugar y fecha', async ({ page, browser }) => {
    test.setTimeout(TIEMPO_LECTURA + 30_000);
    const { png } = await dibujarRecibo(browser);
    const foto = await fotoDificil(browser, png);
    await abrirEscaner(page);
    await page.setInputFiles('#escaner-input-archivo', { name: 'foto.jpg', mimeType: 'image/jpeg', buffer: foto });

    const resultado = page.locator('#modal-escaner [data-escaner-estado="resultado"]');
    await expect(resultado).toBeVisible({ timeout: TIEMPO_LECTURA });
    await expect(resultado.locator('.escaner__total-valor')).toHaveText('$33.100');
    await expect(campo(resultado, 'Lugar')).toContainText('SUPERMERCADO DE PRUEBA');
    await expect(campo(resultado, 'Fecha')).toContainText('15 de dic');
  });

  test('una cuenta por pagar en PDF se lee como cuenta y no como contrato, con el texto plegado', async ({ page, browser }) => {
    const ctx = await browser.newContext();
    const hoja = await ctx.newPage();
    await hoja.setContent(CUENTA_HTML);
    const pdf = await hoja.pdf({ width: '150mm', height: '120mm' });
    await ctx.close();
    await abrirEscaner(page);

    await page.setInputFiles('#escaner-input-archivo', { name: 'cuenta.pdf', mimeType: 'application/pdf', buffer: pdf });
    const resultado = page.locator('#modal-escaner [data-escaner-estado="resultado"]');
    await expect(resultado).toBeVisible({ timeout: 30_000 });
    await expect(resultado).not.toContainText('Parece un contrato');
    await expect(resultado.locator('.escaner__total-valor')).toHaveText('$64.990');
    await expect(campo(resultado, 'Empresa')).toHaveText('Claro');
    await expect(campo(resultado, 'Pague hasta')).toContainText('15 de dic');
    await expect(campo(resultado, 'Referencia de pago')).toHaveText('11112222');
    await expect(resultado.locator('.escaner__campo dt', { hasText: 'NIT' })).toHaveCount(0);
    await expect(resultado.locator('.escaner__productos li')).toHaveCount(0);
    await expect(resultado.locator('details:has(pre)')).not.toHaveAttribute('open', /.*/);
  });

  test('"Registrar como gasto" abre el papel con lo leído y guarda solo al confirmar', async ({ page, browser }) => {
    const { pdf } = await dibujarRecibo(browser);
    await abrirEscaner(page, estadoBase({
      cuentas: [{ id: 'c-lec', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 500000, activa: true }],
    }));
    await page.setInputFiles('#escaner-input-archivo', { name: 'factura.pdf', mimeType: 'application/pdf', buffer: pdf });
    const resultado = page.locator('#modal-escaner [data-escaner-estado="resultado"]');
    await expect(resultado).toBeVisible({ timeout: 30_000 });

    await resultado.getByRole('button', { name: 'Registrar como gasto' }).click();
    await expect(page.locator('#modal-escaner[data-open]')).toHaveCount(0);
    const form = page.locator('#modal-gasto[data-open] #form-gasto');
    await expect(form).toHaveAttribute('data-etapa-actual', 'revisar');
    await expect(form.locator('#gasto-papel-monto .papel__monto')).toHaveText('$33.100');
    // ADR 262: el lugar va arriba en la factura y no se repite en la nota.
    await expect(form.locator('#gasto-papel-negocio')).toHaveText('SUPERMERCADO DE PRUEBA S.A.S');
    await expect(form.locator('#gasto-papel-nota.papel__fila')).toHaveCount(0);
    expect((await leerEstado(page)).gastos ?? []).toEqual([]);

    await form.locator('button[type="submit"]').click();
    await expect.poll(async () => (await leerEstado(page)).gastos?.length ?? 0).toBe(1);
    const [gasto] = (await leerEstado(page)).gastos;
    expect(gasto).toMatchObject({ monto: 33100, categoria: 'Mercado', fecha: '2026-12-15', nota: '', cuentaId: 'c-lec' });
    expect(gasto.compra.negocio).toBe('SUPERMERCADO DE PRUEBA S.A.S');
  });

  test('la colilla: tocar un dato lo abre, "Listo" lo cambia y el gasto sale con lo escrito', async ({ page, browser }) => {
    const { pdf } = await dibujarRecibo(browser);
    await abrirEscaner(page, estadoBase({
      cuentas: [{ id: 'c-lec', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 500000, activa: true }],
    }));
    await page.setInputFiles('#escaner-input-archivo', { name: 'factura.pdf', mimeType: 'application/pdf', buffer: pdf });
    const resultado = page.locator('#modal-escaner [data-escaner-estado="resultado"]');
    await expect(resultado).toBeVisible({ timeout: 30_000 });

    await resultado.getByRole('button', { name: 'Cambiar lugar' }).click();
    const casilla = resultado.locator('#fk-escaner-editar');
    await expect(casilla).toBeFocused();
    await expect(casilla).toHaveValue('SUPERMERCADO DE PRUEBA S.A.S');
    await casilla.fill('Mi tienda');
    await resultado.getByRole('button', { name: 'Listo' }).click();
    await expect(campo(resultado, 'Lugar')).toHaveText('Mi tienda');
    await expect(resultado.getByRole('button', { name: 'Cambiar lugar' })).toBeFocused();

    await resultado.getByRole('button', { name: 'Cambiar total' }).click();
    await resultado.locator('#fk-escaner-editar').fill('30.000');
    await resultado.locator('#fk-escaner-editar').press('Enter');
    await expect(resultado.locator('.escaner__total-valor')).toHaveText('$30.000');

    // Escape cierra la casilla sin cambiar nada y sin cerrar la hoja.
    await resultado.getByRole('button', { name: 'Cambiar fecha' }).click();
    await resultado.locator('#fk-escaner-editar').press('Escape');
    await expect(page.locator('#modal-escaner[data-open]')).toHaveCount(1);
    await expect(campo(resultado, 'Fecha')).toContainText('15 de dic');

    await resultado.getByRole('button', { name: 'Registrar como gasto' }).click();
    const form = page.locator('#modal-gasto[data-open] #form-gasto');
    await expect(form.locator('#gasto-papel-monto .papel__monto')).toHaveText('$30.000');
    await expect(form.locator('#gasto-papel-negocio')).toHaveText('Mi tienda');
  });

  test('"Es un abono a una deuda": elige la deuda, vuelve si quiere y abre el abono con lo leído', async ({ page, browser }) => {
    const { pdf } = await dibujarRecibo(browser);
    await abrirEscaner(page, estadoBase({
      cuentas: [{ id: 'c-lec', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 500000, activa: true }],
      compromisos: [{ id: 'd-lec', descripcion: 'Tarjeta de prueba', tipo: 'deuda-entidad', saldoTotal: 900000, cuotaMensual: 100000, activo: true }],
    }));
    await page.setInputFiles('#escaner-input-archivo', { name: 'factura.pdf', mimeType: 'application/pdf', buffer: pdf });
    const hoja = page.locator('#modal-escaner');
    await expect(hoja.locator('[data-escaner-estado="resultado"]')).toBeVisible({ timeout: 30_000 });

    await hoja.getByRole('button', { name: 'Es un abono a una deuda' }).click();
    await expect(hoja.locator('.escaner__lead')).toHaveText('¿A qué deuda abonas $33.100?');
    await hoja.getByRole('button', { name: 'Volver' }).click();
    await expect(hoja.locator('[data-escaner-estado="resultado"] .escaner__total-valor')).toHaveText('$33.100');
    await hoja.getByRole('button', { name: 'Es un abono a una deuda' }).click();
    await hoja.getByRole('button', { name: /Tarjeta de prueba/ }).click();

    await expect(page.locator('#modal-escaner[data-open]')).toHaveCount(0);
    const abono = page.locator('#modal-abono[data-open]');
    await expect(abono.locator('#abono-monto')).toHaveValue('33.100');
    await expect(abono.locator('#abono-fecha')).toHaveValue('2026-12-15');
    await expect(abono.locator('#abono-nota')).toHaveValue('SUPERMERCADO DE PRUEBA S.A.S');
    const estado = await leerEstado(page);
    expect(estado.gastos ?? []).toEqual([]);
    expect(estado.compromisos[0].saldoTotal).toBe(900000);
  });

  test('"Es el pago de un gasto fijo": elige el fijo, corrige el valor y paga sin cambiar el fijo', async ({ page, browser }) => {
    const { pdf } = await dibujarRecibo(browser);
    await abrirEscaner(page, estadoBase({
      cuentas: [{ id: 'c-lec', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 500000, activa: true }],
      compromisos: [FIJO_LEC],
    }));
    await page.setInputFiles('#escaner-input-archivo', { name: 'factura.pdf', mimeType: 'application/pdf', buffer: pdf });
    const hoja = page.locator('#modal-escaner');
    await expect(hoja.locator('[data-escaner-estado="resultado"]')).toBeVisible({ timeout: 30_000 });

    await hoja.getByRole('button', { name: 'Es el pago de un gasto fijo' }).click();
    await expect(hoja.locator('.escaner__lead')).toHaveText('¿Qué gasto fijo pagaste con $33.100?');
    await hoja.getByRole('button', { name: /Energía de prueba/ }).click();
    await expect(hoja.locator('.escaner__lead')).toHaveText('Pago de Energía de prueba');
    const valor = hoja.getByLabel('¿Cuánto pagaste?');
    await expect(valor).toHaveValue('33.100');
    await valor.fill('33500');
    await expect(valor).toHaveValue('33.500');
    expect((await leerEstado(page)).gastos ?? []).toEqual([]);

    await hoja.getByRole('button', { name: 'Pagar $33.500' }).click();
    await expect(page.locator('#modal-escaner[data-open]')).toHaveCount(0);
    await expect.poll(async () => (await leerEstado(page)).gastos?.length ?? 0).toBe(1);
    const estado = await leerEstado(page);
    expect(estado.gastos[0]).toMatchObject({ compromisoId: 'f-lec', monto: 33500, fecha: '2026-12-15', categoria: 'Gastos fijos', cuentaId: 'c-lec' });
    expect(estado.compromisos[0].monto).toBe(120000);
  });

  test('"Guardar el documento": queda en Tus documentos sin registrar nada, se ve, se descarga y se borra', async ({ page, browser }) => {
    const { pdf } = await dibujarRecibo(browser);
    await abrirEscaner(page);
    const hoja = page.locator('#modal-escaner');
    await expect(hoja.locator('[data-escaner-guardados]')).toBeHidden();
    await page.setInputFiles('#escaner-input-archivo', { name: 'factura.pdf', mimeType: 'application/pdf', buffer: pdf });
    const resultado = hoja.locator('[data-escaner-estado="resultado"]');
    await expect(resultado).toBeVisible({ timeout: 30_000 });

    await resultado.getByRole('button', { name: 'Solo guardar el documento' }).click();
    const guardado = hoja.locator('[data-escaner-estado="guardado"]');
    await expect(guardado).toBeVisible();
    await expect(guardado).toContainText('SUPERMERCADO DE PRUEBA S.A.S queda en Tus documentos');
    const st = await leerEstado(page);
    expect(st.gastos ?? []).toEqual([]);
    expect(JSON.stringify(st)).not.toContain('SUPERMERCADO');

    await guardado.getByRole('button', { name: 'Ver tus documentos' }).click();
    const lista = hoja.locator('[data-escaner-estado="documentos"]');
    const fila = lista.locator('[data-action="escanear-ver-documento"]');
    await expect(fila).toHaveCount(1);
    await expect(fila.locator('.registrar__destino-nombre')).toHaveText('SUPERMERCADO DE PRUEBA S.A.S');
    await expect(fila.locator('.registrar__destino-desc')).toHaveText('15 de dic · $33.100');

    await fila.click();
    const documento = hoja.locator('[data-escaner-estado="documento"]');
    await expect(documento.locator('.escaner__vista')).toHaveAttribute('src', /^data:image\/jpeg/);
    await expect(campo(documento, 'Total')).toHaveText('$33.100');
    await expect(campo(documento, 'Archivo')).toHaveText(/^PDF, \d+ KB$/);
    const [descarga] = await Promise.all([page.waitForEvent('download'), documento.getByRole('link', { name: 'Descargar' }).click()]);
    expect(descarga.suggestedFilename()).toBe('factura.pdf');
    expect(readFileSync(await descarga.path()).equals(pdf)).toBe(true);

    // Cerrar y volver a abrir: el inicio lo cuenta.
    await hoja.locator('[data-action="modal-close"]').click();
    await page.click('.nav-item--registrar');
    await page.click('.registrar__tile[data-kind="escanear"]');
    await expect(hoja.locator('[data-escaner-guardados] [data-action="escanear-documentos"]')).toHaveText('Tus documentos (1)');

    await hoja.locator('[data-action="escanear-documentos"]').click();
    await lista.locator('[data-action="escanear-ver-documento"]').click();
    await documento.getByRole('button', { name: 'Borrar el documento' }).click();
    const confirmar = page.locator('.modal--confirm');
    await expect(confirmar).toContainText('no se puede recuperar');
    await confirmar.locator('[data-role="confirmar"]').click();
    await expect(lista).toContainText('Aún no tienes documentos guardados');
    await lista.getByRole('button', { name: 'Volver' }).click();
    await expect(hoja.locator('[data-escaner-guardados]')).toBeHidden();
  });

  test('LEC.7: el cambio que quedó en otra cuenta se ofrece como transferencia al guardar el gasto', async ({ page, browser }) => {
    const { pdf } = await dibujarRecibo(browser);
    await abrirEscaner(page, estadoBase({
      cuentas: [
        { id: 'c-efe', nombre: 'Efectivo', banco: 'efectivo', tipo: 'Efectivo', saldo: 200000, activa: true },
        { id: 'c-alc', nombre: 'Alcancía', banco: 'efectivo', tipo: 'Efectivo', saldo: 10000, activa: true },
      ],
    }));
    const hoja = page.locator('#modal-escaner');
    await page.setInputFiles('#escaner-input-archivo', { name: 'factura.pdf', mimeType: 'application/pdf', buffer: pdf });
    const resultado = hoja.locator('[data-escaner-estado="resultado"]');
    await expect(resultado).toBeVisible({ timeout: 30_000 });
    await expect(campo(resultado, 'Entregaste')).toHaveText('$50.000');
    await expect(campo(resultado, 'Cambio')).toHaveText('$16.900');
    const casilla = resultado.getByLabel('El cambio ($16.900) quedó en otra cuenta');
    await expect(casilla).not.toBeChecked();
    await casilla.check();

    await resultado.getByRole('button', { name: 'Registrar como gasto' }).click();
    await page.locator('#modal-gasto[data-open] #form-gasto button[type="submit"]').click();
    const transferencia = page.locator('#modal-transferencia[data-open]');
    await expect(transferencia).toHaveCount(1);
    await expect(page.locator('#modal-gasto[data-open]')).toHaveCount(0);
    const form = transferencia.locator('#form-transferencia');
    await expect(form.locator('.modal__intro')).toHaveText('Pasa el cambio a la cuenta donde quedó.');
    await expect(form.locator('[name="monto"]')).toHaveValue('16.900');
    await expect(form.locator('[name="cuentaOrigenId"]')).toHaveValue('c-efe');
    await expect(form.locator('[name="cuentaDestinoId"]')).toHaveValue('c-alc');
    await expect.poll(async () => (await leerEstado(page)).gastos?.length ?? 0).toBe(1);
    let estado = await leerEstado(page);
    expect(estado.gastos[0]).toMatchObject({ monto: 33100, cuentaId: 'c-efe' });
    expect(estado.transferencias ?? []).toHaveLength(0);

    await form.evaluate(f => f.requestSubmit());
    await expect.poll(async () => (await leerEstado(page)).transferencias?.length ?? 0).toBe(1);
    estado = await leerEstado(page);
    expect(estado.cuentas.find(c => c.id === 'c-efe').saldo).toBe(200000 - 33100 - 16900);
    expect(estado.cuentas.find(c => c.id === 'c-alc').saldo).toBe(10000 + 16900);
  });

  test('"Guardar también el documento": el gasto queda unido a su documento, que se ve desde el gasto y se va con él', async ({ page, browser }) => {
    const { pdf } = await dibujarRecibo(browser);
    await abrirEscaner(page, estadoBase({
      cuentas: [{ id: 'c-lec', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 500000, activa: true }],
    }));
    const hoja = page.locator('#modal-escaner');
    await page.setInputFiles('#escaner-input-archivo', { name: 'factura.pdf', mimeType: 'application/pdf', buffer: pdf });
    const resultado = hoja.locator('[data-escaner-estado="resultado"]');
    await expect(resultado).toBeVisible({ timeout: 30_000 });
    await expect(resultado.getByLabel('Guardar también el documento en tu teléfono')).toBeChecked();

    await resultado.getByRole('button', { name: 'Registrar como gasto' }).click();
    const form = page.locator('#modal-gasto[data-open] #form-gasto');
    await form.locator('button[type="submit"]').click();
    await expect.poll(async () => (await leerEstado(page)).gastos?.length ?? 0).toBe(1);
    const [gasto] = (await leerEstado(page)).gastos;
    expect(gasto.adjuntoId).toEqual(expect.any(String));

    // La hoja del gasto (desde Movimientos) abre su documento.
    await page.evaluate(() => { location.hash = '#movimientos'; });
    await page.locator(`#lista-movimientos .list-item[data-id="${gasto.id}"] .list-item__detalle`).click();
    const detalle = page.locator('#modal-detalle-fila');
    await detalle.getByRole('button', { name: /Ver el documento/ }).click();
    const documento = hoja.locator('[data-escaner-estado="documento"]');
    await expect(documento).toBeVisible();
    await expect(documento.locator('.escaner__lead')).toHaveText('SUPERMERCADO DE PRUEBA S.A.S');
    await expect(campo(documento, 'Registrado')).toHaveText('Mercado, $33.100');
    await hoja.locator('[data-action="modal-close"]').click();

    // Deshacer el gasto: el documento se va la próxima vez que se abre la lista.
    await page.locator(`#lista-movimientos .list-item[data-id="${gasto.id}"] .list-item__detalle`).click();
    await detalle.locator('[data-target-action="deshacer-movimiento"]').click();
    await page.locator('.modal--confirm [data-role="confirmar"]').click();
    await expect.poll(async () => (await leerEstado(page)).gastos?.length ?? 0).toBe(0);
    await page.click('.nav-item--registrar');
    await page.click('.registrar__tile[data-kind="escanear"]');
    await expect(hoja.locator('[data-escaner-estado="inicio"]')).toBeVisible();
    await expect.poll(() => page.evaluate(async () => (await (await import('/modules/infra/adjuntos.js')).listarAdjuntos()).length)).toBe(0);
    await expect(hoja.locator('[data-escaner-guardados]')).toBeHidden();
  });

  test('sin confirmar el gasto el documento queda guardado solo; desmarcada la casilla, no se guarda', async ({ page, browser }) => {
    const { pdf } = await dibujarRecibo(browser);
    await abrirEscaner(page, estadoBase({
      cuentas: [{ id: 'c-lec', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 500000, activa: true }],
    }));
    const hoja = page.locator('#modal-escaner');
    const resultado = hoja.locator('[data-escaner-estado="resultado"]');
    await page.setInputFiles('#escaner-input-archivo', { name: 'factura.pdf', mimeType: 'application/pdf', buffer: pdf });
    await expect(resultado).toBeVisible({ timeout: 30_000 });
    await resultado.getByRole('button', { name: 'Registrar como gasto' }).click();
    await page.locator('#modal-gasto[data-open] [data-action="modal-close"]').first().click();
    const descartar = page.locator('.modal--confirm [data-role="confirmar"]');
    if (await descartar.isVisible().catch(() => false)) await descartar.click();
    await expect(page.locator('#modal-gasto[data-open]')).toHaveCount(0);
    expect((await leerEstado(page)).gastos ?? []).toEqual([]);

    await page.click('.nav-item--registrar');
    await page.click('.registrar__tile[data-kind="escanear"]');
    await expect(hoja.locator('[data-action="escanear-documentos"]')).toHaveText('Tus documentos (1)');
    await hoja.locator('[data-action="escanear-documentos"]').click();
    await hoja.locator('[data-action="escanear-ver-documento"]').click();
    await expect(hoja.locator('[data-escaner-estado="documento"]')).toBeVisible();
    await expect(campo(hoja.locator('[data-escaner-estado="documento"]'), 'Registrado')).toHaveCount(0);
    await hoja.locator('[data-escaner-estado="documento"]').getByRole('button', { name: 'Volver' }).click();
    await hoja.locator('[data-escaner-estado="documentos"]').getByRole('button', { name: 'Volver' }).click();

    await page.setInputFiles('#escaner-input-archivo', { name: 'factura.pdf', mimeType: 'application/pdf', buffer: pdf });
    await expect(resultado).toBeVisible({ timeout: 30_000 });
    await resultado.getByLabel('Guardar también el documento en tu teléfono').uncheck();
    await resultado.getByRole('button', { name: 'Registrar como gasto' }).click();
    await page.locator('#modal-gasto[data-open] #form-gasto button[type="submit"]').click();
    await expect.poll(async () => (await leerEstado(page)).gastos?.length ?? 0).toBe(1);
    expect('adjuntoId' in (await leerEstado(page)).gastos[0]).toBe(false);
    expect(await page.evaluate(async () => (await (await import('/modules/infra/adjuntos.js')).listarAdjuntos()).length)).toBe(1);
  });

  test('un archivo que no es foto ni PDF se rechaza con un mensaje claro', async ({ page }) => {
    await abrirEscaner(page);
    await page.setInputFiles('#escaner-input-archivo', { name: 'notas.txt', mimeType: 'text/plain', buffer: Buffer.from('hola') });
    const error = page.locator('#modal-escaner [data-escaner-estado="error"]');
    await expect(error).toHaveAttribute('data-codigo', 'formato');
    await error.locator('[data-action="escanear-otra-vez"]').click();
    await expect(page.locator('#modal-escaner [data-escaner-estado="inicio"]')).toBeVisible();
  });
});

test.describe('La hoja del escáner en cada ancho de teléfono', () => {
  for (const ancho of [320, 360, 375, 393, 430]) {
    test(`a ${ancho} px nada se sale de la hoja, ni al empezar, ni con el texto de un PDF, ni al pagar un fijo, ni en tus documentos`, async ({ page, browser }) => {
      const { pdf } = await dibujarRecibo(browser);
      await page.setViewportSize({ width: ancho, height: 740 });
      await abrirEscaner(page, estadoBase({ compromisos: [FIJO_LEC] }));
      const desbordes = () => page.evaluate(() => {
        const hoja = document.querySelector('#modal-escaner');
        const fuera = [...hoja.querySelectorAll('.escaner *')].filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && (r.right > window.innerWidth + 0.5 || r.left < -0.5);
        });
        return { pagina: document.documentElement.scrollWidth - window.innerWidth, fuera: fuera.map(el => el.className || el.tagName) };
      });
      await quieta(page);
      expect(await desbordes()).toEqual({ pagina: 0, fuera: [] });
      const botones = page.locator('#modal-escaner [data-action="escanear-elegir"]');
      for (const caja of await botones.evaluateAll(els => els.map(e => e.getBoundingClientRect().height))) {
        expect(caja).toBeGreaterThanOrEqual(44);
      }

      await page.setInputFiles('#escaner-input-archivo', { name: 'factura.pdf', mimeType: 'application/pdf', buffer: pdf });
      await expect(page.locator('#modal-escaner [data-escaner-estado="resultado"]')).toBeVisible({ timeout: 30_000 });
      await quieta(page);
      expect(await desbordes()).toEqual({ pagina: 0, fuera: [] });

      await page.locator('#modal-escaner [data-action="escanear-elegir-fijo"]').click();
      await page.locator('#modal-escaner [data-action="escanear-revisar-fijo"]').click();
      await expect(page.locator('#modal-escaner [data-escaner-estado="revisar-fijo"]')).toBeVisible();
      await quieta(page);
      expect(await desbordes()).toEqual({ pagina: 0, fuera: [] });
      for (const caja of await page.locator('#modal-escaner .escaner__boton').evaluateAll(els => els.map(e => e.getBoundingClientRect().height))) {
        expect(caja).toBeGreaterThanOrEqual(44);
      }

      // LEC.5a: guardar el documento, la lista y el documento guardado.
      await page.locator('#modal-escaner [data-action="escanear-elegir-fijo"]').click();
      await page.locator('#modal-escaner [data-action="escanear-volver"]').click();
      await page.locator('#modal-escaner [data-action="escanear-guardar"]').click();
      await expect(page.locator('#modal-escaner [data-escaner-estado="guardado"]')).toBeVisible();
      await page.locator('#modal-escaner [data-action="escanear-documentos"]').click();
      await expect(page.locator('#modal-escaner [data-escaner-estado="documentos"]')).toBeVisible();
      await quieta(page);
      expect(await desbordes()).toEqual({ pagina: 0, fuera: [] });
      await page.locator('#modal-escaner [data-action="escanear-ver-documento"]').click();
      await expect(page.locator('#modal-escaner [data-escaner-estado="documento"]')).toBeVisible();
      await quieta(page);
      expect(await desbordes()).toEqual({ pagina: 0, fuera: [] });
      for (const caja of await page.locator('#modal-escaner .escaner__boton').evaluateAll(els => els.map(e => e.getBoundingClientRect().height))) {
        expect(caja).toBeGreaterThanOrEqual(44);
      }
    });
  }
});

test.describe('Escanear con la CSP de producción', () => {
  // Sin service worker: así cada pedido pasa por page.route y lleva la cabecera.
  test.use({ serviceWorkers: 'block' });

  test('lee la foto de un recibo: el total, el lugar y la fecha', async ({ page, browser }) => {
    test.setTimeout(TIEMPO_LECTURA + 30_000);
    const cabeceras = cabecerasDeProduccion();
    expect(cabeceras['content-security-policy']).toContain("'wasm-unsafe-eval'");
    await page.route('http://localhost:8081/**', async (route) => {
      const respuesta = await route.fetch();
      await route.fulfill({ response: respuesta, headers: { ...respuesta.headers(), ...cabeceras } });
    });
    const erroresCsp = [];
    page.on('console', m => { if (/Content Security Policy/i.test(m.text())) erroresCsp.push(m.text()); });

    const { png } = await dibujarRecibo(browser);
    await abrirEscaner(page);
    await page.setInputFiles('#escaner-input-archivo', { name: 'recibo.png', mimeType: 'image/png', buffer: png });

    await expect(page.locator('#modal-escaner [data-escaner-estado="leyendo"]')).toBeVisible();
    const resultado = page.locator('#modal-escaner [data-escaner-estado="resultado"]');
    await expect(resultado).toBeVisible({ timeout: TIEMPO_LECTURA });
    await expect(resultado.locator('details:has(pre) > summary')).toHaveText('Texto leído');
    await expect(resultado.locator('.escaner__vista--mini')).toHaveAttribute('src', /^data:image\/jpeg/);
    const texto = await resultado.locator('.escaner__pre').textContent();
    expect(texto).toMatch(/TOTAL/);
    expect(texto).toMatch(/33[.,]100/);
    expect(texto).toMatch(/15\/12\/2026/);
    await expect(resultado.locator('.escaner__total-valor')).toHaveText('$33.100');
    await expect(campo(resultado, 'Lugar')).toContainText('SUPERMERCADO DE PRUEBA');
    await expect(campo(resultado, 'Fecha')).toContainText('15 de dic');

    // LEC.5a: la foto se guarda comprimida en JPEG y se ve y se descarga con la CSP.
    await resultado.getByRole('button', { name: 'Solo guardar el documento' }).click();
    await page.locator('#modal-escaner [data-action="escanear-documentos"]').click();
    await page.locator('#modal-escaner [data-action="escanear-ver-documento"]').click();
    const documento = page.locator('#modal-escaner [data-escaner-estado="documento"]');
    await expect(documento.locator('.escaner__vista')).toHaveAttribute('src', /^data:image\/jpeg/);
    await expect(campo(documento, 'Archivo')).toHaveText(/^Foto, /);
    expect(await documento.locator('.escaner__vista').evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
    const [descarga] = await Promise.all([page.waitForEvent('download'), documento.getByRole('link', { name: 'Descargar' }).click()]);
    expect(descarga.suggestedFilename()).toBe('recibo.jpg');
    expect(readFileSync(await descarga.path()).subarray(0, 3).toString('hex')).toBe('ffd8ff');
    expect(erroresCsp).toEqual([]);
  });
});

test.describe('El lector sin conexión (ADR 228 D5)', () => {
  test('el service worker guarda el lector en su caché y lo entrega sin red', async ({ page, context }) => {
    test.setTimeout(60_000);
    await sembrar(page, estadoBase());
    await page.goto('/#dash');
    await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
    // En localhost la app no registra el service worker (sw-register.js): la
    // prueba lo registra a mano para ejercitar el mismo archivo de producción.
    await page.evaluate(async () => {
      await navigator.serviceWorker.register('./service-worker.js');
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) {
        await new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }));
      }
    });

    const idioma = '/vendor/ocr/lang/spa.traineddata.gz';
    const enLinea = await page.evaluate(async (ruta) => (await fetch(ruta)).status, idioma);
    expect(enLinea).toBe(200);
    const guardado = await page.evaluate(async (ruta) => {
      const nombres = await caches.keys();
      const lector = nombres.filter(n => n.startsWith('fk-lector-'));
      const enCache = lector.length ? !!(await (await caches.open(lector[0])).match(ruta)) : false;
      return { lector, enCache };
    }, idioma);
    expect(guardado.lector).toEqual(['fk-lector-1']);
    expect(guardado.enCache).toBe(true);

    await context.setOffline(true);
    const sinRed = await page.evaluate(async (ruta) => {
      const r = await fetch(ruta);
      return { status: r.status, bytes: (await r.arrayBuffer()).byteLength };
    }, idioma);
    await context.setOffline(false);
    expect(sinRed.status).toBe(200);
    expect(sinRed.bytes).toBeGreaterThan(1_000_000);
  });
});
