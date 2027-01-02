/* Saca las piezas de la barra de la moneda para "viva.html": la pantalla sin barra, la barra
   transparente con cada lugar abierto y la moneda sin el +.
   node docs/relevo/barra-de-abajo/piezas.mjs <carpeta> */
import { chromium } from '@playwright/test';
import { mkdir, readFile } from 'node:fs/promises';
import { asentar, ESCENARIO, HOY, levantarServidor, TELEFONO } from '../../../scripts/capturas.mjs';
import { sembrar } from '../../../tests/e2e/helpers/estado.js';

const sale = process.argv[2];
await mkdir(sale, { recursive: true });
const servidor = await levantarServidor(), nav = await chromium.launch({ executablePath: process.env.CHROMIUM });
const base = await readFile(new URL('./barra.css', import.meta.url), 'utf8');
const clip = { x: 0, y: 852 - 120, width: 393, height: 120 };
const SOLO = 'html,body{background:none!important}body::before,body::after{display:none!important}body *{visibility:hidden!important}.sidebar,.sidebar::before,.sidebar::after,.sidebar *{visibility:visible!important}.sidebar .sidebar__nav::before{display:none!important}';
try {
  for (const tema of ['light', 'dark']) {
    const c = await nav.newContext({ ...TELEFONO, baseURL: servidor.url, viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, colorScheme: tema, serviceWorkers: 'block' });
    await c.addInitScript((t) => localStorage.setItem('fk_theme', t), tema);
    const p = await c.newPage();
    await p.clock.setFixedTime(HOY);
    await sembrar(p, { ...ESCENARIO, config: { ...ESCENARIO.config, nivel: 'intermedio' } });
    for (const ruta of ['dash', 'gast', 'fondo', 'mas']) {
      await p.goto(`/#${ruta}`);
      await p.locator('.sidebar .nav-item').first().waitFor();
      await p.evaluate(() => scrollTo(0, 0));
      await asentar(p);
      const con = async (css, hace) => { const h = await p.addStyleTag({ content: css }); await p.waitForTimeout(200); await hace(); await h.evaluate((e) => e.remove()); };
      await con('.sidebar{visibility:hidden!important}.sidebar *{visibility:hidden!important}', () => p.screenshot({ path: `${sale}/pantalla-${ruta}-${tema}.jpg`, type: 'jpeg', quality: 82 }));
      await con(`${base}${SOLO}.sidebar .nav-item--registrar *{visibility:hidden!important}`, () => p.screenshot({ path: `${sale}/barra-${ruta}-${tema}.png`, clip, omitBackground: true }));
      if (ruta === 'dash' && tema === 'light') await con(`${base}${SOLO}.sidebar::before,.sidebar::after,.sidebar .nav-item:not(.nav-item--registrar) *{visibility:hidden!important}.sidebar .nav-item__fab svg.icon{opacity:0!important}`, async () => {
        const b = await p.locator('.nav-item__fab').boundingBox();
        console.log(JSON.stringify(b));
        await p.screenshot({ path: `${sale}/moneda.png`, clip: { x: b.x - 6, y: b.y - 6, width: b.width + 12, height: b.height + 18 }, omitBackground: true });
      });
    }
    await c.close();
  }
} finally { await nav.close(); servidor.cerrar(); }
