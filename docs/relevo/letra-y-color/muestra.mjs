/* Saca Fondo, Me deben y Ajustes como están hoy y con cada opción de muestra.css.
   Uso: node docs/relevo/letra-y-color/muestra.mjs <carpeta> [fondo,me-deben,ajustes] [320x640] */
import { chromium } from '@playwright/test';
import { readFile, mkdir } from 'node:fs/promises';
import { levantarServidor, ESCENARIO, HOY, TELEFONO, SIN_DISENO, asentar } from '../../../scripts/capturas.mjs';
import { sembrar } from '../../../tests/e2e/helpers/estado.js';

const [, , carpeta, solo = 'fondo,me-deben,ajustes', medida = '393x873'] = process.argv;
const [width, height] = medida.split('x').map(Number);
const css = await readFile(new URL('./muestra.css', import.meta.url), 'utf8');
await mkdir(carpeta, { recursive: true });
const servidor = await levantarServidor();
const navegador = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
try {
  await Promise.all(solo.split(',').flatMap((nombre) => ['light', 'dark'].map(async (tema) => {
    const p = SIN_DISENO.find((x) => x.nombre === nombre);
    const c = await navegador.newContext({ ...TELEFONO, viewport: { width, height }, baseURL: servidor.url, serviceWorkers: 'block', deviceScaleFactor: 2, colorScheme: tema });
    await c.addInitScript((t) => localStorage.setItem('fk_theme', t), tema);
    const page = await c.newPage();
    await page.clock.setFixedTime(HOY);
    await sembrar(page, ESCENARIO);
    await page.goto(`/${p.ruta}`);
    await page.locator(p.listo).first().waitFor();
    for (const op of ['0', '1', '2', '3']) {
      if (op === '1') await page.addStyleTag({ content: css });
      await page.evaluate((o) => {
        document.documentElement.dataset.op = o;
        if (o !== '2') { if (o === '3') document.querySelector('.m-portada, .medeben-total')?.insertAdjacentHTML('afterend', '<div class="m-separa"></div>'); return; }
        const f = document.querySelector('.section.active .fondo-movil');
        if (!f) return;
        const caja = document.createElement('div');
        caja.className = 'm-portada';
        f.prepend(caja);
        caja.append(...f.querySelectorAll(':scope > :is(.fondo-movil__rotulo, .fondo-movil__cifra, .fondo-movil__tramos, .fondo-movil__frase)'));
      }, op);
      const alto = await page.evaluate(() => document.documentElement.scrollHeight);
      await page.setViewportSize({ width, height: Math.max(alto, height) });
      await asentar(page);
      await page.screenshot({ path: `${carpeta}/${nombre}-${tema}-${op}.png`, animations: 'disabled' });
    }
    await c.close();
  })));
} finally { await navegador.close(); servidor.cerrar(); }
