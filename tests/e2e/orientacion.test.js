/**
 * orientacion.test.js - ORI.1 (ADR 215): la orientación del teléfono.
 *
 * El (?) del encabezado abre "¿Para qué sirve?" con el texto del lugar a la
 * vista; sus filas llevan al lugar correcto y cierran la hoja. La hoja pasa
 * axe y la zona de toque de 44 px en los dos temas (misma vara que
 * a11y-gastos.test.js). En escritorio el (?) no existe. Los vacíos de Ahorro
 * (ORI.1b) son Tino, una frase y la acción, sin desplazar con la letra al 115 %.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';

const CREADO = '2026-01-01T00:00:00.000Z';
const hoy = new Date();
const HOY = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
const NEQUI = { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 850_000, activa: true, fechaCreacion: CREADO };

const CON_DATOS = estadoBase({
  cuentas: [NEQUI],
  gastos: [{ id: 'g1', categoria: 'Café', monto: 9_500, fecha: HOY, cuentaId: 'c1' }],
});
const UNA_CUENTA = estadoBase({ cuentas: [NEQUI] });

/** axe sobre la hoja abierta: solo lo serio y lo crítico. */
async function violaciones(page) {
  await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
  return page.evaluate(async () => {
    const raiz = [...document.querySelectorAll('.modal-overlay[data-open]')].at(-1) ?? document.querySelector('main');
    const r = await window.axe.run(raiz, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } });
    return r.violations.filter(v => v.impact === 'serious' || v.impact === 'critical')
      .map(v => `${v.id}: ${v.nodes.map(n => n.html.slice(0, 90)).join(' | ')}`);
  });
}

/** Los controles de la hoja (o de la sección, o de `sel`) cuya zona de toque real queda bajo 44 px. */
function zonasChicas(sel) {
  const raiz = (sel && document.querySelector(sel)) ?? [...document.querySelectorAll('.modal-overlay[data-open]')].at(-1) ?? document.querySelector('section.section.active');
  const visible = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden], [inert]'); };
  const out = [];
  for (const c of [...raiz.querySelectorAll('button:not(:disabled), a[href]')].filter(visible)) {
    c.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    const r = c.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const es = (x, y) => { const e = document.elementFromPoint(x, y); return Boolean(e && (e === c || c.contains(e))); };
    const nombre = (c.getAttribute('aria-label') || c.textContent || c.className).replace(/\s+/g, ' ').trim().slice(0, 40);
    if (!es(cx, cy)) { out.push(`tapado: ${nombre}`); continue; }
    let up = 0; while (up < 30 && es(cx, cy - up - 1)) up++;
    let dn = 0; while (dn < 30 && es(cx, cy + dn + 1)) dn++;
    let lf = 0; while (lf < 30 && es(cx - lf - 1, cy)) lf++;
    let rt = 0; while (rt < 30 && es(cx + rt + 1, cy)) rt++;
    if (lf + rt + 1 < 44 || up + dn + 1 < 44) out.push(`${lf + rt + 1}x${up + dn + 1}: ${nombre}`);
  }
  return out;
}

/** Cierra lo que se abra solo al entrar (novedades). */
async function despejar(page) {
  for (let i = 0; i < 3 && await page.locator('.modal-overlay[data-open]').count(); i++) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
  }
}

for (const tema of ['dark', 'light']) {
  test.describe(`"¿Para qué sirve?", tema ${tema === 'dark' ? 'oscuro' : 'claro'} (ORI.1a, ADR 215)`, () => {
    test.use({ viewport: { width: 393, height: 740 }, colorScheme: tema });
    test.beforeEach(async ({ page }) => {
      if (tema === 'light') await page.addInitScript(() => localStorage.setItem('fk_theme', 'light'));
    });

    test('el (?) de Gastos abre la hoja de Día a día; una fila lleva a Deudas y la cierra', async ({ page }) => {
      await sembrar(page, CON_DATOS);
      await page.goto('/#gast');
      await expect(page.locator('#sec-gast.active')).toBeVisible({ timeout: 10_000 });
      await despejar(page);
      await page.locator('#sec-gast .bloque-gastos__ayuda').click();
      const hoja = page.locator('#modal-para-que[data-open]');
      await expect(hoja.locator('#para-que-titulo')).toHaveText('¿Para qué sirve Día a día?');
      await expect(hoja.locator('.para-que__texto')).toContainText('en qué se te va el dinero');
      await page.waitForTimeout(250);
      const malos = [...(await violaciones(page)), ...(await page.evaluate(zonasChicas))];
      expect(malos, malos.join('\n')).toEqual([]);
      await hoja.locator('.para-que__fila[href="#deudas"]').click();
      await expect(page).toHaveURL(/#deudas$/);
      await expect(page.locator('#modal-para-que[data-open]')).toHaveCount(0);
    });

    test('en Ahorro el (?) abre la hoja de la pestaña, con los cuatro lugares', async ({ page }) => {
      await sembrar(page, UNA_CUENTA);
      await page.goto('/#apartados');
      await expect(page.locator('#sec-apartados.active')).toBeVisible({ timeout: 10_000 });
      await despejar(page);
      await page.locator('#sec-apartados .bloque-ahorro__ayuda').click();
      const hoja = page.locator('#modal-para-que[data-open]');
      await expect(hoja.locator('#para-que-titulo')).toHaveText('¿Para qué sirve Reservas?');
      await expect(hoja.locator('.para-que__fila--aqui')).toContainText('Reservas · estás aquí');
      await expect(hoja.locator('a.para-que__fila')).toHaveCount(3);
      await page.waitForTimeout(250);
      const malos = [...(await violaciones(page)), ...(await page.evaluate(zonasChicas))];
      expect(malos, malos.join('\n')).toEqual([]);
    });
  });
}

test.describe('la hoja del (?) se desplaza en un teléfono bajo (ADR 260)', () => {
  test.use({ viewport: { width: 320, height: 480 } });

  test('lo de abajo de la hoja se alcanza desplazando su cuerpo', async ({ page }) => {
    await sembrar(page, UNA_CUENTA);
    await page.goto('/#apartados');
    await expect(page.locator('#sec-apartados.active')).toBeVisible({ timeout: 10_000 });
    await despejar(page);
    await page.locator('#sec-apartados .bloque-ahorro__ayuda').click();
    const hoja = page.locator('#modal-para-que[data-open]');
    await expect(hoja.locator('#para-que-titulo')).toBeVisible();
    const cuerpo = hoja.locator('#para-que-body');
    const panel = await hoja.locator('.modal').boundingBox();
    expect(panel.height).toBeLessThanOrEqual(480);
    await cuerpo.evaluate(el => { el.scrollTop = el.scrollHeight; });
    await expect(hoja.locator('.para-que__boton')).toBeInViewport();
  });
});

test.describe('el (?) en las pantallas de Más (ORI.1a)', () => {
  test.use({ viewport: { width: 393, height: 740 } });

  test('Me deben sin préstamos: el (?) sigue en el encabezado y abre su hoja', async ({ page }) => {
    await sembrar(page, UNA_CUENTA);
    await page.goto('/#personales');
    await expect(page.locator('#sec-personales.active')).toBeVisible({ timeout: 10_000 });
    await despejar(page);
    await page.locator('#sec-personales .section__ayuda').click();
    await expect(page.locator('#modal-para-que[data-open] #para-que-titulo')).toHaveText('¿Para qué sirve Me deben?');
  });

  test('Mis cuentas con datos: el (?), el ojo y el + en una fila, sin tapar el título', async ({ page }) => {
    await sembrar(page, CON_DATOS);
    await page.goto('/#tesoreria');
    await expect(page.locator('#sec-tesoreria.active')).toBeVisible({ timeout: 10_000 });
    await despejar(page);
    const caja = async (sel) => page.locator(`#sec-tesoreria > .section__header ${sel}`).boundingBox();
    const [titulo, ayuda, ojo, mas] = await Promise.all(['.section__title', '.section__ayuda', '.section__ojo', '.btn-primary'].map(caja));
    expect(ayuda.y).toBeCloseTo(ojo.y, 0);
    expect(ojo.y).toBeCloseTo(mas.y, 0);
    expect(titulo.x + titulo.width).toBeLessThanOrEqual(ayuda.x);
    expect(ayuda.x + ayuda.width).toBeLessThan(ojo.x);
    expect(ojo.x + ojo.width).toBeLessThan(mas.x);
  });
});

test.describe('escritorio no cambia (ORI.1a)', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('sin (?) en ningún encabezado', async ({ page }) => {
    await sembrar(page, CON_DATOS);
    await page.goto('/#tesoreria');
    await expect(page.locator('#sec-tesoreria.active')).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('.boton-ayuda:visible')).toHaveCount(0);
  });
});

// ── ORI.1b: los vacíos de Ahorro ──────────────────────────────────

const SIN_FONDO = { fondoEmergencia: { activo: false, metaMeses: 3, montoActual: 0 }, aportes: [], compromisoMensual: 0 };
const conLetra = (page, tam) => page.addInitScript((t) => {
  document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = t; });
}, tam);

for (const tema of ['dark', 'light']) {
  test.describe(`los vacíos de Ahorro, tema ${tema === 'dark' ? 'oscuro' : 'claro'} (ORI.1b, ADR 215 D1)`, () => {
    test.use({ viewport: { width: 393, height: 873 }, colorScheme: tema });
    test.beforeEach(async ({ page }) => {
      if (tema === 'light') await page.addInitScript(() => localStorage.setItem('fk_theme', 'light'));
    });

    test('el Fondo vacío: sin banner, los niveles en barra, la nota y el puente a Fijos; pasa axe y 44 px', async ({ page }) => {
      await sembrar(page, estadoBase({ cuentas: [NEQUI], ahorro: SIN_FONDO }));
      await page.goto('/#fondo');
      await expect(page.locator('#sec-fondo.active')).toBeVisible({ timeout: 10_000 });
      await despejar(page);
      const v = page.locator('#sec-fondo .vacio-corto');
      await expect(v.locator('.vacio-corto__titulo')).toHaveText('Tu colchón para imprevistos');
      await expect(v).toHaveAttribute('data-visita', 'primera');
      await expect(page.locator('#sec-fondo .banner-proposito')).toBeHidden();
      await expect(v.locator('.vacio-fondo__niveles li')).toHaveText(['Un mes', 'Tres meses', 'Seis meses']);
      await expect(v.locator('.vacio-corto__primaria')).toHaveText('Empezar mi fondo');
      await expect(v.locator('.fondo-movil__nota')).toContainText('no descuenta saldo');
      await expect(v.locator('a.puente')).toHaveAttribute('href', '#fijos');
      await expect(v.locator('a.puente')).toContainText('Anótalos en Gastos › Fijos');
      await expect(page.locator('#sec-fondo')).not.toContainText('Por pagar');
      await page.waitForTimeout(250);
      const malos = [...(await violaciones(page)), ...(await page.evaluate(zonasChicas))];
      expect(malos, malos.join('\n')).toEqual([]);
    });
  });
}

test.describe('los vacíos de Ahorro en el teléfono (ORI.1b, ADR 215 D1, D4 y D6)', () => {
  test.use({ viewport: { width: 393, height: 873 } });

  test('Reservas la primera vez: la línea y "Ver para qué sirve"; queda anotada y al volver es más corta', async ({ page }) => {
    await sembrar(page, UNA_CUENTA);
    await page.goto('/#apartados');
    await expect(page.locator('#sec-apartados.active')).toBeVisible({ timeout: 10_000 });
    await despejar(page);
    const v = page.locator('#sec-apartados .vacio-corto');
    await expect(v).toHaveAttribute('data-visita', 'primera');
    await expect(v.locator('.vacio-corto__titulo')).toHaveText('Separa hoy lo que pagarás después');
    await expect(v.locator('.vacio-corto__linea')).toBeVisible();
    await expect(v.locator('a.puente')).toHaveAttribute('href', '#presupuesto');
    await expect(page.locator('#sec-apartados .banner-proposito')).toBeHidden();
    await expect.poll(async () => (await leerEstado(page)).config?.seccionesVistas ?? []).toContain('apartados');

    await v.locator('.ver-para-que').click();
    await expect(page.locator('#modal-para-que[data-open] #para-que-titulo')).toHaveText('¿Para qué sirve Reservas?');
    await page.keyboard.press('Escape');
    await expect(page.locator('#modal-para-que[data-open]')).toHaveCount(0);

    await page.evaluate(() => { location.hash = '#metas'; });
    await expect(page.locator('#sec-metas .vacio-corto')).toHaveAttribute('data-visita', 'primera');
    await page.evaluate(() => { location.hash = '#apartados'; });
    await expect(v).toHaveAttribute('data-visita', 'vuelta');
    await expect(v.locator('.vacio-corto__linea')).toHaveCount(0);
    await expect(v.locator('.ver-para-que')).toHaveCount(0);
  });

  test('Metas: el puente a Reservas reemplaza el aviso de 13 px', async ({ page }) => {
    await sembrar(page, UNA_CUENTA);
    await page.goto('/#metas');
    await expect(page.locator('#sec-metas.active')).toBeVisible({ timeout: 10_000 });
    const v = page.locator('#sec-metas .vacio-corto');
    await expect(v.locator('.vacio-corto__titulo')).toHaveText('Ponle fecha a lo que quieres lograr');
    await expect(v.locator('.vacio-corto__primaria')).toHaveAttribute('data-action', 'nueva-meta');
    await expect(v.locator('a.puente')).toHaveAttribute('href', '#apartados');
    await expect(page.locator('#sec-metas .metas-fondo')).toHaveCount(0);
  });

  test('Inversión sin fondo: la razón es la línea, "Ir a mi fondo" primero y registrar a la mano', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [NEQUI], ahorro: SIN_FONDO }));
    await page.goto('/#inversion');
    await expect(page.locator('#sec-inversion.active')).toBeVisible({ timeout: 10_000 });
    const v = page.locator('#sec-inversion .vacio-corto');
    await expect(v.locator('.vacio-corto__linea')).toHaveText('Antes de invertir, conviene tener tu fondo de emergencia completo.');
    await expect(v.locator('.vacio-corto__primaria')).toHaveAttribute('href', '#fondo');
    await expect(v.locator('.vacio-corto__secundaria')).toHaveAttribute('data-action', 'inversion-nueva');
    await expect(v.locator('.vacio-corto__secundaria')).toBeVisible();
  });

  for (const [ancho, alto] of [[393, 873], [360, 740]]) {
    test(`a ${ancho} con la letra al 115 %: la acción de cada vacío se ve sin desplazar (D6)`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await conLetra(page, '18.4px');
      await sembrar(page, estadoBase({ cuentas: [NEQUI], ahorro: SIN_FONDO }));
      for (const lugar of ['fondo', 'apartados', 'metas', 'inversion']) {
        await page.goto(`/#${lugar}`);
        const accion = page.locator(`#sec-${lugar} .vacio-corto__primaria`);
        await expect(accion).toBeVisible({ timeout: 10_000 });
        await despejar(page);
        const [a, barra, tino] = await Promise.all([accion.boundingBox(), page.locator('#sidebar').boundingBox(), page.locator(`#sec-${lugar} .vacio-corto__tino`).boundingBox()]);
        expect(a.y + a.height, lugar).toBeLessThanOrEqual(barra.y);
        // Tino cede antes que la letra: ya no va a 104.
        expect(tino.width, lugar).toBeLessThanOrEqual(64);
      }
    });
  }
});

test.describe('escritorio no cambia en Ahorro (ORI.1b)', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('Reservas vacía sigue con el banner y su vacío de siempre', async ({ page }) => {
    await sembrar(page, UNA_CUENTA);
    await page.goto('/#apartados');
    await expect(page.locator('#sec-apartados.active')).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('#sec-apartados .banner-proposito')).toBeVisible();
    await expect(page.locator('#sec-apartados .vacio-corto')).toHaveCount(0);
  });
});

// ── ORI.1c: Mis cuentas y Me deben ────────────────────────────────

for (const tema of ['dark', 'light']) {
  test.describe(`Mis cuentas y Me deben vacías, tema ${tema === 'dark' ? 'oscuro' : 'claro'} (ORI.1c, ADR 215 D1)`, () => {
    test.use({ viewport: { width: 393, height: 873 }, colorScheme: tema });
    test.beforeEach(async ({ page }) => {
      if (tema === 'light') await page.addInitScript(() => localStorage.setItem('fk_theme', 'light'));
    });

    test('Mis cuentas: sin banner, Tino al lado del título y los cuatro tipos en 2 x 2; pasa axe y 44 px', async ({ page }) => {
      await sembrar(page, estadoBase());
      await page.goto('/#tesoreria');
      await expect(page.locator('#sec-tesoreria.active')).toBeVisible({ timeout: 10_000 });
      await despejar(page);
      const v = page.locator('#sec-tesoreria .vacio-corto');
      await expect(v.locator('.vacio-corto__titulo')).toHaveText('Empieza por dónde tienes tu dinero');
      await expect(v).toHaveAttribute('data-visita', 'primera');
      await expect(page.locator('#sec-tesoreria .banner-proposito')).toBeHidden();
      await expect(v.locator('.vacio-corto__tino')).toBeVisible();
      const tejas = v.locator('.vacio-cuentas__tipo');
      await expect(tejas).toHaveCount(4);
      const cajas = await tejas.evaluateAll(els => els.map(e => {
        const r = e.getBoundingClientRect();
        return [Math.round(r.x), Math.round(r.y)];
      }));
      expect(cajas[0][1]).toBe(cajas[1][1]);
      expect(cajas[2][1]).toBe(cajas[3][1]);
      expect(cajas[0][0]).toBe(cajas[2][0]);
      expect(cajas[1][0]).toBeGreaterThan(cajas[0][0]);
      await expect(v.locator('.vacio-cuentas__grupo')).toHaveText(['Tuyo', 'Tuyo', 'Tuyo', 'Prestado']);
      await expect(v.locator('.ver-para-que')).toBeVisible();
      await page.waitForTimeout(250);
      const malos = [...(await violaciones(page)), ...(await page.evaluate(zonasChicas))];
      expect(malos, malos.join('\n')).toEqual([]);
    });

    test('Me deben: un título, el vale con Tino y el puente a Deudas; sin banner; pasa axe y 44 px', async ({ page }) => {
      await sembrar(page, UNA_CUENTA);
      await page.goto('/#personales');
      await expect(page.locator('#sec-personales.active')).toBeVisible({ timeout: 10_000 });
      await despejar(page);
      const v = page.locator('#sec-personales .medeben-vacio');
      await expect(v.locator('.medeben-vacio__t')).toHaveText('Nadie te debe dinero');
      await expect(page.locator('#sec-personales .banner-proposito')).toBeHidden();
      await expect(v.locator('.medeben-vacio__tino')).toBeVisible();
      await expect(v.locator('.medeben-vacio__s')).toHaveText('Cuando le prestes a alguien, anótalo: verás cuánto te ha devuelto y cuánto falta.');
      await expect(v.locator('a.medeben-puente')).toHaveAttribute('href', '#deudas');
      await page.waitForTimeout(250);
      const malos = [...(await violaciones(page)), ...(await page.evaluate(zonasChicas))];
      expect(malos, malos.join('\n')).toEqual([]);
    });
  });
}

test.describe('Mis cuentas y Me deben en el teléfono (ORI.1c, ADR 215 D1, D4 y D6)', () => {
  test.use({ viewport: { width: 393, height: 873 } });

  test('Mis cuentas: la tarjeta abre "Agregar" en la tarjeta; al volver, sin la línea ni "Ver para qué sirve"', async ({ page }) => {
    await sembrar(page, estadoBase());
    await page.goto('/#tesoreria');
    const v = page.locator('#sec-tesoreria .vacio-corto');
    await expect(v).toHaveAttribute('data-visita', 'primera', { timeout: 10_000 });
    await despejar(page);
    await v.locator('[data-tipo="tarjeta"]').click();
    const hoja = page.locator('#modal-agregar-cuenta[data-open]');
    await expect(hoja.locator('.agregar-cuenta[data-tipo="tarjeta"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(hoja).toHaveCount(0);

    await page.evaluate(() => { location.hash = '#personales'; });
    await expect(page.locator('#sec-personales.active')).toBeVisible();
    await page.evaluate(() => { location.hash = '#tesoreria'; });
    await expect(v).toHaveAttribute('data-visita', 'vuelta');
    await expect(v.locator('.vacio-corto__linea')).toHaveCount(0);
    await expect(v.locator('.ver-para-que')).toHaveCount(0);
  });

  test('Mis cuentas: al cruzar 1024 px vuelve el vacío de escritorio', async ({ page }) => {
    await sembrar(page, estadoBase());
    await page.goto('/#tesoreria');
    await expect(page.locator('#sec-tesoreria .vacio-corto')).toBeVisible({ timeout: 10_000 });
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(page.locator('#sec-tesoreria .vacio-corto')).toHaveCount(0);
    await expect(page.locator('#lista-tesoreria > .empty-state')).toBeVisible();
  });

  for (const [ancho, alto, letra, pct] of [[393, 873, '18.4px', 115], [360, 740, '18.4px', 115], [320, 640, '20.8px', 130]]) {
    test(`a ${ancho} con la letra al ${pct} %: los cuatro tipos y el botón de Me deben se ven sin desplazar (D6)`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await conLetra(page, letra);
      await sembrar(page, estadoBase());
      await page.goto('/#tesoreria');
      const tarjeta = page.locator('#sec-tesoreria .vacio-cuentas__tipo[data-tipo="tarjeta"]');
      await expect(tarjeta).toBeVisible({ timeout: 10_000 });
      await despejar(page);
      const barra = await page.locator('#sidebar').boundingBox();
      const t = await tarjeta.boundingBox();
      expect(t.y + t.height).toBeLessThanOrEqual(barra.y);
      if (pct === 130) {
        // Sin ancho, cada teja queda en su dibujo y su nombre corto, y Tino en 48.
        await expect(page.locator('#sec-tesoreria [data-tipo="ahorros"] .vacio-cuentas__corto')).toBeVisible();
        await expect(page.locator('#sec-tesoreria .vacio-cuentas__sub').first()).toBeHidden();
        await expect(page.locator('#sec-tesoreria .vacio-cuentas__grupo').first()).toBeHidden();
        const tino = await page.locator('#sec-tesoreria .vacio-corto__tino').boundingBox();
        expect(tino.width).toBeLessThanOrEqual(48);
      }

      await page.goto('/#personales');
      const boton = page.locator('#sec-personales .medeben-vacio__boton');
      await expect(boton).toBeVisible({ timeout: 10_000 });
      await despejar(page);
      const b = await boton.boundingBox();
      expect(b.y + b.height).toBeLessThanOrEqual(barra.y);
    });
  }
});

test.describe('escritorio no cambia en Mis cuentas y Me deben (ORI.1c)', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('Mis cuentas vacía sigue con el banner y su vacío de siempre; Me deben, igual', async ({ page }) => {
    await sembrar(page, estadoBase());
    await page.goto('/#tesoreria');
    await expect(page.locator('#sec-tesoreria.active')).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('#sec-tesoreria .banner-proposito')).toBeVisible();
    await expect(page.locator('#lista-tesoreria > .empty-state')).toBeVisible();
    await expect(page.locator('#sec-tesoreria .vacio-corto')).toHaveCount(0);
    await page.goto('/#personales');
    await expect(page.locator('#sec-personales .banner-proposito')).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('#sec-personales .medeben-vacio')).toBeHidden();
  });
});

// ── ORI.1d: los puentes de Gastos ─────────────────────────────────

const disparar = (page, accion, datos = {}) => page.evaluate(([a, d]) => {
  const b = document.createElement('button');
  b.dataset.action = a;
  Object.assign(b.dataset, d);
  document.body.appendChild(b);
  b.click();
  b.remove();
}, [accion, datos]);

test.describe('los puentes de Gastos (ORI.1d, ADR 215 D3 y D4)', () => {
  test.use({ viewport: { width: 393, height: 873 } });

  test('Día a día la primera vez: "Anótalo en Gastos › Fijos" y "Ver para qué sirve"; al volver, sin él', async ({ page }) => {
    await sembrar(page, UNA_CUENTA);
    await page.goto('/#gast');
    const v = page.locator('.dia-nuevo');
    await expect(v.locator('.dia-nuevo__pista')).toContainText('Anótalo en Gastos › Fijos', { timeout: 10_000 });
    await despejar(page);
    await v.locator('.ver-para-que').click();
    await expect(page.locator('#modal-para-que[data-open] #para-que-titulo')).toHaveText('¿Para qué sirve Día a día?');
    await page.keyboard.press('Escape');
    await expect(page.locator('#modal-para-que[data-open]')).toHaveCount(0);
    await page.evaluate(() => { location.hash = '#fijos'; });
    await expect(page.locator('.fijos-vacio')).toBeVisible();
    await page.evaluate(() => { location.hash = '#gast'; });
    await expect(v.locator('.dia-nuevo__pista')).toBeVisible();
    await expect(v.locator('.ver-para-que')).toHaveCount(0);
  });

  test('Fijos vacío lleva a Deudas; en el fijo, "¿Es la cuota de un crédito?" abre la deuda con lo que pagas como cuota', async ({ page }) => {
    await sembrar(page, UNA_CUENTA);
    await page.goto('/#fijos');
    const puente = page.locator('.fijos-vacio a.puente');
    await expect(puente).toHaveAttribute('href', '#deudas', { timeout: 10_000 });
    await expect(puente).toContainText('¿Es la cuota de un crédito? Va en Gastos › Deudas');
    await despejar(page);

    await disparar(page, 'nuevo-gasto-fijo');
    const f = page.locator('#modal-gasto-fijo[data-open] #form-gasto-fijo');
    for (const t of ['8', '5', '000']) await f.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    await f.locator('[data-preguntas-seguir]').click();
    const alFijo = f.locator('.gfijo-puente');
    await expect(alFijo).toBeVisible();
    await expect(alFijo).toContainText('Anótala como deuda y verás cuánto te falta');
    await alFijo.click();

    const hoja = page.locator('#modal-compromiso[data-open]');
    await expect(hoja.locator('.modal__title')).toHaveText('Deuda con una entidad');
    await expect(page.locator('#modal-gasto-fijo[data-open]')).toHaveCount(0);
    await expect(hoja.locator('[name="cuotaMensual"]')).toHaveValue('85.000');
  });

  test('Deudas vacía: el puente a Me deben reemplaza la calma', async ({ page }) => {
    await sembrar(page, UNA_CUENTA);
    await page.goto('/#deudas');
    const v = page.locator('.deudas-vacio');
    await expect(v.locator('a.puente')).toHaveAttribute('href', '#personales', { timeout: 10_000 });
    await expect(v.locator('a.puente')).toContainText('¿Alguien te debe a ti? Eso va en Más › Me deben');
    await expect(page.locator('.deudas-vacio__calma')).toHaveCount(0);
    await expect(page).not.toHaveURL(/personales/);
  });

  test('la deuda con una persona dice la dirección y, al revés, abre el préstamo con el nombre', async ({ page }) => {
    await sembrar(page, UNA_CUENTA);
    await page.goto('/#deudas');
    await expect(page.locator('.deudas-vacio')).toBeVisible({ timeout: 10_000 });
    await despejar(page);
    await page.locator('.deudas-vacio .vacio-caminos__fila', { hasText: 'Con una persona' }).click();
    const form = page.locator('#modal-compromiso[data-open] #form-compromiso');
    await expect(form.locator('.deuda-direccion')).toHaveText('Tú le debes a esta persona');
    const alReves = form.locator('.deuda-puente');
    await expect(alReves).toBeVisible();
    await form.locator('#comp-descripcion').fill('Tía Marta');
    await alReves.click();

    const prestamo = page.locator('#modal-personal[data-open] #form-personal');
    await expect(prestamo).toBeVisible();
    await expect(page.locator('#modal-compromiso[data-open]')).toHaveCount(0);
    await expect(prestamo.locator('[name="persona"]')).toHaveValue('Tía Marta');
    await expect(prestamo.locator('.deuda-direccion')).toHaveText('Esta persona te debe');
  });

  test('Límites sin gastos: el puente a Día a día y "Ver para qué sirve"', async ({ page }) => {
    await sembrar(page, UNA_CUENTA);
    await page.goto('/#presupuesto');
    const v = page.locator('.estilo-limites--primera');
    await expect(v.locator('a.puente')).toHaveAttribute('href', '#gast', { timeout: 10_000 });
    await expect(v.locator('a.puente')).toContainText('Un límite se mide con lo que anotas en Gastos › Día a día');
    await expect(v.locator('.ver-para-que')).toBeVisible();
    await expect(v.locator('.limites-vacio__texto')).toBeVisible();
  });

  test('Límites con gastos y sin topes: Tino pequeño, solo el título y sin puente', async ({ page }) => {
    await sembrar(page, CON_DATOS);
    await page.goto('/#presupuesto');
    const v = page.locator('.estilo-limites--primera');
    await expect(v.locator('.limites-empieza')).toBeVisible({ timeout: 10_000 });
    await expect(v.locator('a.puente')).toHaveCount(0);
    await expect(v.locator('.limites-vacio__texto')).toHaveCount(0);
    const tino = await v.locator('.limites-vacio__tino').boundingBox();
    expect(tino.width).toBeLessThanOrEqual(56);
  });
});

for (const tema of ['dark', 'light']) {
  test.describe(`los puentes de Gastos, tema ${tema === 'dark' ? 'oscuro' : 'claro'} (ORI.1d)`, () => {
    test.use({ viewport: { width: 393, height: 873 }, colorScheme: tema });
    test.beforeEach(async ({ page }) => {
      if (tema === 'light') await page.addInitScript(() => localStorage.setItem('fk_theme', 'light'));
    });

    for (const lugar of ['deudas', 'presupuesto']) {
      test(`${lugar === 'deudas' ? 'Deudas' : 'Límites'} vacía pasa axe y 44 px`, async ({ page }) => {
        await sembrar(page, UNA_CUENTA);
        await page.goto(`/#${lugar}`);
        await expect(page.locator('.puente').first()).toBeVisible({ timeout: 10_000 });
        await despejar(page);
        await page.waitForTimeout(250);
        const malos = [...(await violaciones(page)), ...(await page.evaluate(zonasChicas))];
        expect(malos, malos.join('\n')).toEqual([]);
      });
    }
  });
}

test.describe('escritorio no cambia en los formularios (ORI.1d)', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('el fijo y la deuda con una persona no muestran puentes ni la dirección', async ({ page }) => {
    await sembrar(page, UNA_CUENTA);
    await page.goto('/#compromisos');
    await expect(page.locator('#sec-compromisos.active')).toBeVisible({ timeout: 10_000 });
    await disparar(page, 'nuevo-gasto-fijo');
    await expect(page.locator('#modal-gasto-fijo[data-open]')).toBeVisible();
    await expect(page.locator('#modal-gasto-fijo .gfijo-puente')).toBeHidden();
    await page.keyboard.press('Escape');
    await disparar(page, 'comp-elegir-tipo-nuevo-ir', { tipo: 'deuda-personal' });
    await expect(page.locator('#modal-compromiso[data-open]')).toBeVisible();
    await expect(page.locator('#modal-compromiso .deuda-direccion')).toBeHidden();
    await expect(page.locator('#modal-compromiso .deuda-puente')).toBeHidden();
  });
});

// ── ORI.1e: lo que se llena solo dice de dónde se llena ───────────

const abrirMas = async (page) => {
  await despejar(page);
  await page.locator('.nav-item[data-modal="modal-mas"]').click();
  await expect(page.locator('#modal-mas[data-open]')).toHaveCount(1);
};

test.describe('las pantallas de consulta en el teléfono (ORI.1e, ADR 215 D1 y D6)', () => {
  test.use({ viewport: { width: 393, height: 873 } });

  test('Más sin datos: cada grupo dice su regla y cada destino para qué sirve', async ({ page }) => {
    await sembrar(page, estadoBase());
    await page.goto('/#dash');
    await expect(page.locator('#sec-dash.active')).toBeVisible({ timeout: 10_000 });
    await abrirMas(page);
    const hoja = page.locator('#modal-mas');
    await expect(hoja.locator('#mas-label-consultar .mas-sheet__group-nota')).toHaveText('se llena solo');
    await expect(hoja.locator('#mas-label-tu-dinero .mas-sheet__group-nota')).toHaveText('aquí anotas');
    const linea = s => hoja.locator(`.mas-tile[data-section="${s}"] .mas-tile__estado`);
    await expect(linea('agenda')).toHaveText('Tus pagos e ingresos con fecha');
    await expect(linea('movimientos')).toHaveText('Todo lo que mueve tu dinero, por fecha');
    await expect(linea('analisis')).toHaveText('Qué pasa con tu dinero y por qué');
    await expect(linea('tesoreria')).toHaveText('Dónde está tu dinero y de dónde viene');
    await expect(linea('personales')).toHaveText('Dinero que prestaste y te van a devolver');
    // Nada cortado: la línea del propósito toma dos renglones si hace falta.
    const cortadas = await hoja.locator('.mas-tile__estado--proposito').evaluateAll(els => els.filter(e => e.scrollWidth > e.clientWidth + 1).length);
    expect(cortadas).toBe(0);
  });

  test('Más con una cuenta: Mis cuentas vuelve a decir cuánto tienes', async ({ page }) => {
    await sembrar(page, UNA_CUENTA);
    await page.goto('/#dash');
    await expect(page.locator('#sec-dash.active')).toBeVisible({ timeout: 10_000 });
    await abrirMas(page);
    const linea = page.locator('#modal-mas .mas-tile[data-section="tesoreria"] .mas-tile__estado');
    await expect(linea).toHaveText(/\$850\.000 en 1/);
    await expect(linea).not.toHaveClass(/mas-tile__estado--proposito/);
  });

  test('Movimientos sin cuentas: se llena solo, registrar y el puente a Mis cuentas; con una cuenta, sin puente', async ({ page }) => {
    await sembrar(page, estadoBase());
    await page.goto('/#movimientos');
    const v = page.locator('#lista-movimientos .mov-vacio--telefono');
    await expect(v.locator('.empty-state__title')).toHaveText('Aquí queda todo lo que registras', { timeout: 10_000 });
    await expect(v.locator('.empty-state__desc')).toHaveText('Se llena solo con tus gastos, ingresos, pagos y transferencias. Después podrás buscar cualquiera.');
    await expect(v.locator('.tino-sol')).toHaveAttribute('data-pose', 'con-lupa');
    await expect(v.locator('[data-action="registrar-abrir-hoja"]')).toHaveText('Registrar un movimiento');
    await expect(v.locator('a.puente')).toHaveAttribute('href', '#tesoreria');
    await expect(v.locator('a.puente')).toContainText('Primero agrega dónde tienes tu dinero: Más › Mis cuentas');
    await expect(v.locator('.mov-vacio__nota')).toHaveCount(0);
  });

  test('Movimientos con una cuenta y sin registros: sin puente', async ({ page }) => {
    await sembrar(page, UNA_CUENTA);
    await page.goto('/#movimientos');
    const v = page.locator('#lista-movimientos .mov-vacio--telefono');
    await expect(v).toBeVisible({ timeout: 10_000 });
    await expect(v.locator('.puente')).toHaveCount(0);
  });

  test('Movimientos: al cruzar 1024 px vuelve el vacío de escritorio', async ({ page }) => {
    await sembrar(page, estadoBase());
    await page.goto('/#movimientos');
    await expect(page.locator('#lista-movimientos .mov-vacio--telefono')).toBeVisible({ timeout: 10_000 });
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(page.locator('#lista-movimientos .empty-state__title')).toHaveText('Todavía no hay movimientos');
    await expect(page.locator('#lista-movimientos .mov-vacio--telefono')).toHaveCount(0);
  });

  test('Calendario sin nada con fecha: dice de dónde se llena y la rejilla es la semana de hoy', async ({ page }) => {
    await sembrar(page, UNA_CUENTA);
    await page.goto('/#agenda');
    const v = page.locator('#sec-agenda .cal-vacio');
    await expect(v.locator('.cal-vacio__s')).toHaveText('Se llena solo con tus fijos, cuotas, ingresos y el plan de tus metas.', { timeout: 10_000 });
    const semana = page.locator('#sec-agenda .cal-mes--semana');
    await expect(semana.locator('.cal-rejilla > .cal-d')).toHaveCount(7);
    await expect(semana.locator('.cal-d--hoy')).toHaveText(String(hoy.getDate()));
    await expect(semana.locator('.cal-mes__nota')).toHaveText('El mes completo aparece cuando haya algo con fecha.');
    await expect(page.locator('#sec-agenda .cal-mes__nav')).toHaveCount(0);
    const alto = await semana.evaluate(e => e.getBoundingClientRect().height);
    expect(alto).toBeLessThan(170);
  });

  test('Análisis sin gastos: Tino lee (interina pensando), la línea dice de dónde se arma', async ({ page }) => {
    await sembrar(page, UNA_CUENTA);
    await page.goto('/#analisis');
    const v = page.locator('#sec-analisis .ana-vacio--nunca');
    await expect(v.locator('.ana-vacio__texto')).toHaveText('Se arma solo con tus gastos. Registra el primero y vuelve en unos días.', { timeout: 10_000 });
    await expect(v.locator('.tino-sol')).toHaveAttribute('data-pose', 'pensando');
    await expect(v.locator('[data-lente="situacion"]')).toBeVisible();
  });

  for (const [ancho, alto, letra, pct] of [[393, 873, '18.4px', 115], [360, 740, '18.4px', 115], [320, 640, '20.8px', 130]]) {
    test(`a ${ancho} con la letra al ${pct} %: la acción de Movimientos, Calendario y Análisis se ve sin desplazar (D6)`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await conLetra(page, letra);
      await sembrar(page, UNA_CUENTA);
      for (const [hash, sel] of [['movimientos', '.mov-vacio__boton'], ['agenda', '.cal-vacio__btn'], ['analisis', '.ana-vacio--nunca .ana-vacio__boton']]) {
        await page.goto(`/#${hash}`);
        const boton = page.locator(`#sec-${hash} ${sel}`);
        await expect(boton).toBeVisible({ timeout: 10_000 });
        await despejar(page);
        const barra = await page.locator('#sidebar').boundingBox();
        const b = await boton.boundingBox();
        expect(b.y + b.height, hash).toBeLessThanOrEqual(barra.y);
      }
    });
  }
});

for (const tema of ['dark', 'light']) {
  test.describe(`las pantallas de consulta vacías, tema ${tema === 'dark' ? 'oscuro' : 'claro'} (ORI.1e)`, () => {
    test.use({ viewport: { width: 393, height: 873 }, colorScheme: tema });
    test.beforeEach(async ({ page }) => {
      if (tema === 'light') await page.addInitScript(() => localStorage.setItem('fk_theme', 'light'));
    });

    for (const [hash, sel] of [['movimientos', '.mov-vacio--telefono'], ['agenda', '.cal-vacio'], ['analisis', '.ana-vacio--nunca']]) {
      test(`${hash} vacía pasa axe y 44 px`, async ({ page }) => {
        await sembrar(page, estadoBase());
        await page.goto(`/#${hash}`);
        await expect(page.locator(`#sec-${hash} ${sel}`)).toBeVisible({ timeout: 10_000 });
        await despejar(page);
        await page.waitForTimeout(250);
        const malos = [...(await violaciones(page)), ...(await page.evaluate(zonasChicas))];
        expect(malos, malos.join('\n')).toEqual([]);
      });
    }

    test('la hoja Más sin datos pasa axe y 44 px', async ({ page }) => {
      await sembrar(page, estadoBase());
      await page.goto('/#dash');
      await expect(page.locator('#sec-dash.active')).toBeVisible({ timeout: 10_000 });
      await abrirMas(page);
      await page.waitForTimeout(250);
      const malos = [...(await violaciones(page)), ...(await page.evaluate(zonasChicas))];
      expect(malos, malos.join('\n')).toEqual([]);
    });
  });
}

// ── ORI.1f: Inicio no celebra antes de tiempo ─────────────────────

const RELOJ = new Date('2026-11-16T10:00:00');
const FIJO = { id: 'k9', descripcion: 'Seguro', tipo: 'fijo', categoria: 'Servicios', monto: 90_000, frecuencia: 'Mensual', diaPago: 28, activo: true, fechaCreacion: '2026-11-01T15:00:00.000Z' };
const GASTO = { id: 'g1', categoria: 'Mercado', monto: 42_000, fecha: '2026-11-14', cuentaId: 'c1' };
const conVistas = (st, vistas) => ({ ...st, config: { ...st.config, seccionesVistas: vistas } });
const EXPLICA = 'Aquí te avisaremos qué pagar hoy y esta semana, cuando anotes tus fijos y deudas.';

async function abrirInicio(page, st) {
  await page.clock.setFixedTime(RELOJ);
  await sembrar(page, st);
  await page.goto('/#dash');
  await expect(page.locator('#sec-dash.active')).toBeVisible({ timeout: 10_000 });
  await despejar(page);
}

test.describe('Inicio en el teléfono: la guía hasta completarla (ORI.1f, ADR 215 D5)', () => {
  test.use({ viewport: { width: 393, height: 873 } });

  test('sin cuentas: el hero dice 0 de 3, Tino de 56 y los pasos cortos; no hay tarjeta', async ({ page }) => {
    await abrirInicio(page, estadoBase());
    const guia = page.locator('#sec-dash .hero-guia__movil');
    await expect(guia.locator('.hero-guia__cuenta')).toHaveText('0 de 3');
    const tino = await guia.locator('.hero-guia__bienvenida--fila .hero-guia__tino').boundingBox();
    expect(Math.round(tino.width)).toBe(56);
    await expect(guia.locator('.hero-guia__hito-t').last()).toHaveText('Anota lo que pagas cada mes');
    await expect(guia.locator('.hero-guia__hito-d').last()).toHaveText('Fijos y deudas: Inicio te avisa antes de que venzan.');
    await expect(page.locator('#panel-primeros-pasos')).toBeHidden();
  });

  test('con una cuenta: 1 de 3 y el gasto abierto con Tino; Atención hoy explica y no hay hamaca', async ({ page }) => {
    await abrirInicio(page, UNA_CUENTA);
    const card = page.locator('#panel-primeros-pasos');
    await expect(card).toBeVisible();
    await expect(card.locator('.primeros-pasos__cuenta')).toHaveText('1 de 3');
    await expect(card.locator('#primeros-pasos-t')).toHaveText('Tus primeros pasos');
    await expect(card.locator('.primeros-pasos__paso--hecho')).toHaveText('Agregaste Nequi');
    await expect(card.locator('.primeros-pasos__abierto .tino-sol')).toHaveAttribute('data-pose', 'anima');
    await expect(card.locator('.primeros-pasos__paso').last()).toContainText('Gastos › Fijos y Deudas');
    await expect(page.locator('#panel-atencion-hoy .atencion-hoy__explica')).toHaveText(EXPLICA);
    await expect(page.locator('#panel-atencion-hoy')).toHaveAttribute('data-sin-hamaca', '');
    await expect(page.locator('#panel-todo-al-dia')).toBeHidden();
    // La tarjeta va antes de "Atención hoy".
    const [t, a] = await Promise.all([card.boundingBox(), page.locator('#panel-atencion-hoy').boundingBox()]);
    expect(t.y).toBeLessThan(a.y);
    // El paso abierto abre el gasto.
    await card.locator('[data-action="nuevo-gasto"]').click();
    await expect(page.locator('#modal-gasto[data-open]')).toHaveCount(1);
  });

  test('con cuenta y gasto: 2 de 3, y el paso abierto lleva a Fijos', async ({ page }) => {
    await abrirInicio(page, estadoBase({ cuentas: [NEQUI], gastos: [GASTO] }));
    const card = page.locator('#panel-primeros-pasos');
    await expect(card.locator('.primeros-pasos__cuenta')).toHaveText('2 de 3');
    await expect(card.locator('.primeros-pasos__paso--hecho')).toHaveText(['Agregaste Nequi', 'Registraste tu primer gasto']);
    await card.locator('a.primeros-pasos__abierto').click();
    await expect(page).toHaveURL(/#fijos$/);
  });

  test('con fijos y sin gasto: la guía sigue y la hamaca espera; "Nada pendiente hoy" vuelve', async ({ page }) => {
    await abrirInicio(page, estadoBase({ cuentas: [NEQUI], compromisos: [FIJO] }));
    await expect(page.locator('#panel-primeros-pasos .primeros-pasos__cuenta')).toHaveText('2 de 3');
    await expect(page.locator('#panel-todo-al-dia')).toBeHidden();
    await expect(page.locator('#panel-atencion-hoy .atencion-hoy__frase')).toHaveText('Nada pendiente hoy');
    await expect(page.locator('#panel-atencion-hoy .atencion-hoy__explica')).toHaveCount(0);
  });

  test('con los tres pasos y la guía vista: el cierre sale una vez; "Listo" lo quita y no vuelve', async ({ page }) => {
    await abrirInicio(page, conVistas(estadoBase({ cuentas: [NEQUI], gastos: [GASTO], compromisos: [FIJO] }), ['guia-inicio']));
    const card = page.locator('#panel-primeros-pasos');
    await expect(card.locator('.primeros-pasos__cuenta')).toHaveText('3 de 3');
    await expect(card.locator('#primeros-pasos-t')).toHaveText('Completaste tus primeros pasos');
    await expect(card.locator('.tino-sol')).toHaveAttribute('data-pose', 'tino');
    await card.locator('[data-action="primeros-pasos-listo"]').click();
    await expect(card).toBeHidden();
    await expect.poll(async () => (await leerEstado(page)).config?.seccionesVistas ?? []).toContain('guia-inicio-cerrada');
    await page.goto('/#gast');
    await page.goto('/#dash');
    await expect(page.locator('#sec-dash.active')).toBeVisible();
    await expect(card).toBeHidden();
  });

  test('quien ya tenía todo anotado no ve la guía ni el cierre, y con el pago al día cuelga la hamaca', async ({ page }) => {
    await abrirInicio(page, estadoBase({ cuentas: [NEQUI], gastos: [GASTO], compromisos: [FIJO] }));
    await expect(page.locator('#panel-todo-al-dia')).toBeVisible();
    await expect(page.locator('#panel-primeros-pasos')).toBeHidden();
    await expect(page.locator('#panel-atencion-hoy')).not.toHaveAttribute('data-sin-hamaca', '');
  });

  test('en escritorio no hay tarjeta', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await abrirInicio(page, UNA_CUENTA);
    await expect(page.locator('#panel-primeros-pasos')).toBeHidden();
  });

  for (const [ancho, alto, letra, pct] of [[360, 740, '18.4px', 115], [320, 640, '20.8px', 130]]) {
    test(`a ${ancho} con la letra al ${pct} %: la tarjeta cabe a lo ancho y nada se corta`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await conLetra(page, letra);
      await abrirInicio(page, UNA_CUENTA);
      const card = page.locator('#panel-primeros-pasos');
      await expect(card).toBeVisible();
      const m = await card.evaluate(e => ({
        ancho: e.getBoundingClientRect().right,
        desborda: [...e.querySelectorAll('*')].filter(x => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).overflow !== 'visible').length,
      }));
      expect(m.ancho).toBeLessThanOrEqual(ancho);
      expect(m.desborda).toBe(0);
    });
  }
});

for (const tema of ['dark', 'light']) {
  test.describe(`Inicio con la guía abierta, tema ${tema === 'dark' ? 'oscuro' : 'claro'} (ORI.1f)`, () => {
    test.use({ viewport: { width: 393, height: 873 }, colorScheme: tema });
    test.beforeEach(async ({ page }) => {
      if (tema === 'light') await page.addInitScript(() => localStorage.setItem('fk_theme', 'light'));
    });

    test('la tarjeta y "Atención hoy" pasan axe y 44 px', async ({ page }) => {
      await abrirInicio(page, UNA_CUENTA);
      await expect(page.locator('#panel-primeros-pasos')).toBeVisible();
      await page.waitForTimeout(250);
      const malos = [
        ...(await violaciones(page)),
        ...(await page.evaluate(zonasChicas, '#panel-primeros-pasos')),
      ];
      expect(malos, malos.join('\n')).toEqual([]);
    });

    test('el cierre pasa axe y 44 px', async ({ page }) => {
      await abrirInicio(page, conVistas(estadoBase({ cuentas: [NEQUI], gastos: [GASTO], compromisos: [FIJO] }), ['guia-inicio']));
      await expect(page.locator('#panel-primeros-pasos .primeros-pasos__listo')).toBeVisible();
      await page.waitForTimeout(250);
      const malos = [
        ...(await violaciones(page)),
        ...(await page.evaluate(zonasChicas, '#panel-primeros-pasos')),
      ];
      expect(malos, malos.join('\n')).toEqual([]);
    });
  });
}

// ── ORI.1g: el error, las poses y el riel ─────────────────────────

test.describe('el error de saldo, las poses y el riel (ORI.1g, ADR 215 D5 a D7)', () => {
  test.use({ viewport: { width: 393, height: 873 } });

  test('cada pose cuenta lo que se hace en su lugar: la lupa no está en Deudas ni el paraguas en Límites', async ({ page }) => {
    await sembrar(page, UNA_CUENTA);
    await page.goto('/#deudas');
    // ORI.2: las poses de Esteban, sin interinas.
    await expect(page.locator('#sec-compromisos .deudas-vacio__tino')).toHaveAttribute('data-pose', 'separa', { timeout: 10_000 });
    await page.goto('/#fijos');
    await expect(page.locator('#sec-compromisos .fijos-vacio__tino')).toHaveAttribute('data-pose', 'factura');
    await page.goto('/#presupuesto');
    await expect(page.locator('#sec-presupuesto .limites-vacio__tino')).toHaveAttribute('data-pose', 'ataja');
    await page.goto('/#gast');
    await expect(page.locator('#lista-gastos .dia-nuevo__tino')).toHaveAttribute('data-pose', 'anota');
  });

  for (const [ancho, alto, letra, pct] of [[320, 640, '20.8px', 130], [360, 740, '18.4px', 115]]) {
    test(`a ${ancho} con la letra al ${pct} %: las pestañas son un riel de una fila con la activa a la vista`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await conLetra(page, letra);
      await sembrar(page, UNA_CUENTA);
      for (const hash of ['presupuesto', 'inversion']) {
        await page.goto(`/#${hash}`);
        const riel = page.locator('section.section.active .bloque-tabs');
        await expect(riel.locator('.bloque-tabs__tab.active')).toBeVisible({ timeout: 10_000 });
        await page.waitForTimeout(150);
        const m = await riel.evaluate((r) => {
          const tabs = [...r.querySelectorAll('.bloque-tabs__tab')];
          const caja = r.getBoundingClientRect();
          const a = r.querySelector('.bloque-tabs__tab.active').getBoundingClientRect();
          return {
            filas: new Set(tabs.map(t => Math.round(t.getBoundingClientRect().top))).size,
            activaDentro: a.left >= caja.left - 1 && a.right <= caja.right + 1,
            salen: tabs.filter(t => t.scrollWidth > t.clientWidth + 1).length,
            desplaza: r.scrollWidth > r.clientWidth + 1,
            sigue: r.hasAttribute('data-sigue'),
            final: r.scrollLeft + r.clientWidth >= r.scrollWidth - 1,
          };
        });
        expect(m.filas, hash).toBe(1);
        expect(m.activaDentro, hash).toBe(true);
        expect(m.salen, hash).toBe(0);
        // El desvanecido dice que hay más a la derecha, y solo entonces.
        expect(m.sigue, hash).toBe(m.desplaza && !m.final);
      }
    });
  }

  for (const [ancho, alto, letra, pct] of [[320, 640, '18.4px', 115], [320, 640, '20.8px', 130], [360, 740, '20.8px', 130]]) {
    test(`a ${ancho} x ${alto} con la letra al ${pct} %: Deudas y Fijos vacíos dejan la acción sobre la barra, Tino al lado del título`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await conLetra(page, letra);
      await sembrar(page, UNA_CUENTA);
      await page.goto('/#deudas');
      const agregar = page.locator('#sec-compromisos .deudas-camino__agregar').first();
      await expect(agregar).toBeVisible({ timeout: 10_000 });
      const barra = await page.locator('#sidebar').evaluate(e => e.getBoundingClientRect().top);
      expect((await agregar.boundingBox()).y + (await agregar.boundingBox()).height).toBeLessThanOrEqual(barra);
      // Tino deja de ir encima del título: los dos en la misma fila.
      const [tino, titulo] = await page.locator('#sec-compromisos .deudas-vacio__cab').evaluate(c => [
        c.querySelector('.deudas-vacio__tino').getBoundingClientRect(), c.querySelector('.dia-nuevo__titulo').getBoundingClientRect(),
      ].map(r => ({ top: r.top, bottom: r.bottom, right: r.right, left: r.left })));
      expect(tino.right).toBeLessThanOrEqual(titulo.left);
      expect(tino.bottom).toBeGreaterThan(titulo.top);
      await page.goto('/#fijos');
      const chip = page.locator('#sec-compromisos .fijos-vacio__chip').first();
      await expect(chip).toBeVisible({ timeout: 10_000 });
      const caja = await chip.boundingBox();
      expect(caja.y + caja.height).toBeLessThanOrEqual(barra);
    });
  }
});
