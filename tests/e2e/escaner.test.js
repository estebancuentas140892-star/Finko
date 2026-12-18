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
 * - El service worker guarda el lector en su propio caché y lo entrega sin
 *   conexión.
 * - A 320, 360, 375, 393 y 430 px nada se sale de la hoja y los botones miden
 *   al menos 44 px de alto.
 *
 * El recibo es sintético: lo dibuja la prueba, no es un documento real. La
 * precisión con recibos reales se mide aparte (Etapa 6).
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
    await expect(form.locator('#gasto-papel-nota')).toContainText('SUPERMERCADO DE PRUEBA S.A.S');
    expect((await leerEstado(page)).gastos ?? []).toEqual([]);

    await form.locator('button[type="submit"]').click();
    await expect.poll(async () => (await leerEstado(page)).gastos?.length ?? 0).toBe(1);
    const [gasto] = (await leerEstado(page)).gastos;
    expect(gasto).toMatchObject({ monto: 33100, categoria: 'Mercado', fecha: '2026-12-15', nota: 'SUPERMERCADO DE PRUEBA S.A.S', cuentaId: 'c-lec' });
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
    test(`a ${ancho} px nada se sale de la hoja, ni al empezar, ni con el texto de un PDF, ni al pagar un fijo`, async ({ page, browser }) => {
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
