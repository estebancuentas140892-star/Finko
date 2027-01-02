/** El aspecto del teléfono (ADR 285): la portada de cada sección y la barra del sistema. */
import { test, expect } from '@playwright/test';
import { estadoBase, sembrar } from './helpers/estado.js';
import { escogerQue } from './helpers/registrar.js';

test.use({ hasTouch: true, isMobile: true });

const barra = page => page.locator('meta[name="theme-color"]').first();
/** La franja del celular y la primera fila de la pantalla, en [r, g, b]. */
const franja = async page => (await barra(page).getAttribute('content')).match(/\d+/g).map(Number);
async function primeraFila(page, x) {
  const png = (await page.screenshot({ clip: { x, y: 0, width: 1, height: 1 }, animations: 'disabled' })).toString('base64');
  return page.evaluate(async (b64) => {
    const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
    const c = document.createElement('canvas').getContext('2d'); c.drawImage(img, 0, 0);
    return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3);
  }, png);
}
/** Lo que más se aparta la primera fila de la franja, en las dos puntas y al centro (ADR 342).
 * Hasta 24 es el brillo dorado de la sección abierta. */
async function salto(page) {
  const f = await franja(page);
  let peor = 0;
  for (const x of [2, 300, 390].filter(v => v < page.viewportSize().width)) (await primeraFila(page, x)).forEach((v, i) => { peor = Math.max(peor, Math.abs(v - f[i])); });
  return peor;
}

for (const width of [320, 393]) {
  test(`cada sección trae su portada y nada se sale, a ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await sembrar(page, estadoBase());
    for (const hash of ['dash', 'gast', 'fijos', 'deudas', 'presupuesto', 'mas', 'fondo', 'apartados', 'metas', 'inversion', 'tesoreria', 'movimientos', 'personales', 'agenda', 'analisis', 'config']) {
      await page.goto(`/#${hash}`);
      await expect(page.locator('.section.active :is(.portada, .bloque-tabs):visible').first()).toBeVisible();
      await expect.poll(() => salto(page), { message: hash }).toBeLessThanOrEqual(24);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    }
  });
}

for (const colorScheme of ['dark', 'light']) {
  test(`con paisaje, la franja del celular lleva el color del cielo: la primera vez e Inicio sin cuentas, ${colorScheme} (ADR 410)`, async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 800 });
    await page.emulateMedia({ colorScheme });
    const cielo = async () => { const [f, p] = [await franja(page), await primeraFila(page, 200)]; return Math.max(...f.map((v, i) => Math.abs(v - p[i]))); };
    await page.goto('/');
    await expect(page.locator('.pu--saludo')).toBeVisible();
    await expect.poll(cielo).toBeLessThanOrEqual(24);
    await sembrar(page, estadoBase({ perfil: { nombre: 'Laura' }, cuentas: [] }));
    await page.goto('/#dash');
    await page.reload();
    await expect(page.locator('#hero-lugares .pu-sitio').first()).toBeVisible();
    await expect.poll(cielo).toBeLessThanOrEqual(24);
  });
}

test('la portada va lisa, con la curva de abajo y su cifra a la izquierda (ADR 321)', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 800 });
  await sembrar(page, estadoBase());
  for (const hash of ['gast', 'fijos', 'tesoreria', 'agenda', 'movimientos']) {
    await page.goto(`/#${hash}`);
    const portada = page.locator('.section.active .portada:visible').last();
    await expect(portada).toBeVisible();
    const vista = await portada.evaluate(el => {
      const antes = getComputedStyle(el, '::before');
      return { fondo: antes.backgroundImage, curva: parseFloat(antes.borderBottomLeftRadius), despues: getComputedStyle(el, '::after').content, texto: getComputedStyle(el).textAlign };
    });
    expect(vista.fondo).toMatch(/^linear-gradient/);
    expect(vista.fondo).not.toContain('url(');
    expect(vista.curva).toBeGreaterThan(0);
    expect(vista.despues).toBe('none');
    expect(vista.texto).not.toBe('center');
  }
});

test('lo de arriba lleva el color de la sección: la placa, más oscura; el nombre y la cifra, el mismo (ADR 321 y 335)', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 800 });
  await sembrar(page, estadoBase({ cuentas: [{ id: 'a', nombre: 'Nequi', tipo: 'Nequi', banco: 'Nequi', saldo: 200_000, activa: true }],
    compromisos: [{ id: 'f1', tipo: 'fijo', descripcion: 'Arriendo', monto: 900_000, frecuencia: 'Mensual', diaPago: new Date().getDate(), activo: true }] }));
  for (const hash of ['gast', 'fondo']) {
    await page.goto(`/#${hash}`);
    const placa = page.locator('.section.active .bloque-tabs');
    await expect(placa).toBeVisible();
    const vista = await placa.evaluate(el => {
      const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
      const abierta = getComputedStyle(el.querySelector('[aria-current], .active'));
      return { fondo: cs.backgroundImage, x: r.x, y: Math.round(r.y), ancho: r.width, abierta: abierta.backgroundImage };
    });
    // De borde a borde y pegada arriba: sin una franja de otro color alrededor.
    expect(vista, hash).toMatchObject({ x: 0, y: 0, ancho: 393 });
    expect(vista.fondo).toContain('gradient');
    expect(vista.abierta).toContain('gradient');
  }
  await page.goto('/#agenda');
  await expect(page.locator('#sec-agenda .cal-banda')).toBeVisible();
  const [nombre, cifra] = await page.evaluate(() => ['.section__header', '.cal-banda'].map(sel => {
    const v = getComputedStyle(document.querySelector(`#sec-agenda ${sel}`), '::before');
    return { fondo: v.backgroundImage.slice(v.backgroundImage.indexOf('linear-gradient(90deg')), ancho: v.width };
  }));
  expect(nombre.fondo).toContain('linear-gradient(90deg');
  expect(cifra).toEqual(nombre);
});

test('Registrar pone su color en la barra del sistema y al cerrar vuelve el de la sección', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 800 });
  await sembrar(page, estadoBase({ cuentas: [{ id: 'a', nombre: 'Nequi', tipo: 'Nequi', banco: 'Nequi', saldo: 200_000, activa: true }] }));
  await page.goto('/#dash');
  await expect.poll(() => salto(page)).toBeLessThanOrEqual(24);
  const inicio = await barra(page).getAttribute('content');
  await page.locator('.nav-item--registrar, [data-action="registrar"]').locator('visible=true').first().click();
  await expect(page.locator('#modal-mano[data-open]')).toBeVisible();
  await expect.poll(() => salto(page)).toBeLessThanOrEqual(24);
  // Cada cosa que se anota trae el color de su sección (ADR 381 D17).
  for (const tipo of ['gasto', 'presto']) {
    await escogerQue(page, tipo);
    await expect.poll(() => salto(page), { message: tipo }).toBeLessThanOrEqual(24);
    await page.click('.ent [data-action="mano-atras"]');
  }
  await page.locator('#modal-mano [data-action="modal-close"]').first().click();
  await expect(barra(page)).toHaveAttribute('content', inicio);
});

test('la franja se oscurece con una ventana encima y toma el fondo al bajar (ADR 342)', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 500 });
  await sembrar(page, estadoBase({ cuentas: [{ id: 'a', nombre: 'Nequi', tipo: 'Nequi', banco: 'Nequi', saldo: 200_000, activa: true }] }));
  await page.goto('/#mas');
  await expect.poll(() => salto(page)).toBeLessThanOrEqual(24);
  const antes = await franja(page);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const fondo = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await expect(barra(page)).toHaveAttribute('content', fondo);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(() => franja(page)).toEqual(antes);
  await page.goto('/#tesoreria');
  await expect(page.locator('#sec-tesoreria.active')).toBeVisible();
  await page.locator('#sec-tesoreria [data-action="cuenta-agregar"], #sec-tesoreria [data-action="nueva-cuenta"]').locator('visible=true').first().click();
  await expect(page.locator('.modal-overlay[data-open]')).toBeVisible();
  await expect.poll(async () => (await franja(page)).reduce((a, b) => a + b)).toBeLessThan(150);
});

test('la luz del metal no estorba al tocar y se apaga donde la portada es solo el nombre (ADR 331)', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 800 });
  await sembrar(page, estadoBase());
  for (const hash of ['movimientos', 'gast']) {
    await page.goto(`/#${hash}`);
    await expect(page.locator(`#sec-${hash}.active`)).toBeVisible();
    const luz = await page.evaluate(() => { const v = getComputedStyle(document.querySelector('.section.active'), '::before'); return { alto: parseFloat(v.height) / 2, toca: v.pointerEvents }; });
    expect(luz).toEqual({ alto: hash === 'gast' ? 190 : 80, toca: 'none' });
  }
});

test('en el computador no hay portadas', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await sembrar(page, estadoBase());
  await page.goto('/#dash');
  await expect(page.locator('#sec-dash.active')).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('#sec-dash .portada'), '::before').content)).toBe('none');
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('#sec-dash'), '::before').content)).toBe('none');
});
