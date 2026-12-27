/** El aspecto del teléfono (ADR 285): la portada de cada sección y la barra del sistema. */
import { test, expect } from '@playwright/test';
import { estadoBase, sembrar } from './helpers/estado.js';

test.use({ hasTouch: true, isMobile: true });

const barra = page => page.locator('meta[name="theme-color"]').first();
const color = (page, nombre) => page.evaluate(n => getComputedStyle(document.body).getPropertyValue(n).trim(), nombre);

for (const width of [320, 393]) {
  test(`cada sección trae su portada y nada se sale, a ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await sembrar(page, estadoBase());
    for (const [hash, parte] of [['dash', 'inicio'], ['gast', 'gast'], ['fijos', 'fijos'], ['deudas', 'deudas'], ['presupuesto', 'presupuesto'], ['mas', 'mas'],
      ...['fondo', 'apartados', 'metas', 'inversion', 'tesoreria', 'movimientos', 'personales', 'agenda', 'analisis', 'config'].map(s => [s, s])]) {
      await page.goto(`/#${hash}`);
      await expect(page.locator('.section.active :is(.portada, .bloque-ahorro__cab):visible').first()).toBeVisible();
      await expect(barra(page)).toHaveAttribute('content', await color(page, `--fk-portada-${parte}-1`));
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    }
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

test('el nombre, las pestañas y la cifra llevan el mismo color, sin una línea entre ellos (ADR 321)', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 800 });
  await sembrar(page, estadoBase({ cuentas: [{ id: 'a', nombre: 'Nequi', tipo: 'Nequi', banco: 'Nequi', saldo: 200_000, activa: true }] }));
  for (const [hash, partes] of [
    ['gast', ['.bloque-gastos__cab', '.bloque-tabs', '.dia-cabeza::before']],
    ['fondo', ['.bloque-ahorro__cab', '.bloque-tabs', '.bloque-tabs::before']],
    ['tesoreria', ['.section__header::before', '.hero-tesoreria::before']],
  ]) {
    await page.goto(`/#${hash}`);
    await expect(page.locator(`.section.active ${partes[0].split('::')[0]}`)).toBeVisible();
    const vistas = await page.evaluate(ps => ps.map(p => {
      const [sel, pseudo] = p.split('::');
      const el = document.querySelector(`.section.active ${sel}`);
      const pintado = getComputedStyle(el, pseudo && `::${pseudo}`).backgroundImage;
      // La sombra del metal (ADR 331) se apaga antes de llegar al bloque de arriba.
      // Se mira en el último, que es el que se ve: tapa la portada del nombre.
      const sombra = pintado.startsWith('linear-gradient(0deg') ? parseFloat(/rgba\(0, 0, 0, 0\) ?([\d.]*)/.exec(pintado)[1]) || 0 : 0;
      return { fondo: pintado.slice(pintado.indexOf('linear-gradient(90deg')), cabe: sombra <= el.getBoundingClientRect().height, ancho: pseudo ? parseFloat(getComputedStyle(el, `::${pseudo}`).width) : el.getBoundingClientRect().width };
    }), partes);
    expect(vistas.filter((_, i) => !partes[i].endsWith('.bloque-tabs::before')).at(-1).cabe, hash).toBe(true);
    // De izquierda a derecha y del mismo ancho: a cualquier altura el color es igual.
    for (const v of vistas) {
      expect(v.fondo).toContain('linear-gradient(90deg');
      expect({ ...v, cabe: true }).toEqual({ ...vistas[0], cabe: true });
    }
  }
});

test('Registrar pone su color en la barra del sistema y al cerrar vuelve el de la sección', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 800 });
  await sembrar(page, estadoBase());
  await page.goto('/#dash');
  const inicio = await color(page, '--fk-portada-inicio-1');
  await expect(barra(page)).toHaveAttribute('content', inicio);
  await page.locator('.nav-item--registrar, [data-action="registrar"]').locator('visible=true').first().click();
  await expect(page.locator('#modal-mano[data-open]')).toBeVisible();
  await expect(barra(page)).toHaveAttribute('content', await color(page, '--fk-portada-registrar-1'));
  await page.locator('#modal-mano [data-action="modal-close"]').first().click();
  await expect(barra(page)).toHaveAttribute('content', inicio);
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
