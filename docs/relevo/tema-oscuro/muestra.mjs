/* FK_OTRA=<copia de otra rama> usa la app de esa rama. Saca las opciones sobre la app real: node docs/relevo/tema-oscuro/muestra.mjs <carpeta> [opcion,opcion] [pantalla,pantalla] */
import { chromium } from '@playwright/test';
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TELEFONO, HOY, ESCENARIO, APROBADAS, SIN_DISENO, levantarServidor, asentar } from '../../../scripts/capturas.mjs';
import { sembrar } from '../../../tests/e2e/helpers/estado.js';
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const [salida, ops = '1-azul-y-piedra,2-todo-azul,3-verde-noche,4-gris-piedra', cuales = 'inicio-intermedio,dia-a-dia,recibo,gaste-cuanto'] = process.argv.slice(2);
const TODAS = [...APROBADAS, ...SIN_DISENO, { nombre: 'recibo', ruta: '#fijos', listo: '.modal-overlay[data-open]', antes: (p) => p.locator('#lista-compromisos button:has-text("Arriendo"), #lista-compromisos [data-action]:has-text("Arriendo")').first().click() }];
await mkdir(salida, { recursive: true });
const srv = await levantarServidor(process.env.FK_OTRA || undefined);
const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
try {
  const cola = ops.split(',').flatMap((op) => cuales.split(',').map((n) => [op, n]));
  await Promise.all([1, 2, 3, 4].map(async () => { for (let t = cola.shift(); t; t = cola.shift()) {
    const [op, n] = t;
    const claro = op === 'claro';
    const pant = TODAS.find((p) => p.nombre === n);
    const ctx = await nav.newContext({ ...TELEFONO, viewport: { width: 393, height: 970 }, baseURL: srv.url, deviceScaleFactor: 2, colorScheme: claro ? 'light' : 'dark', serviceWorkers: 'block' });
    await ctx.addInitScript((t) => localStorage.setItem('fk_theme', t), claro ? 'light' : 'dark');
    const page = await ctx.newPage(); page.setDefaultTimeout(8000);
    try {
      await page.clock.setFixedTime(HOY);
      if (pant.estado !== null) await sembrar(page, pant.estado?.(ESCENARIO) ?? ESCENARIO);
      await page.goto(`/${pant.ruta}`);
      if (!['hoy', 'claro'].includes(op)) await page.addStyleTag({ content: await readFile(`${AQUI}/comun.css`, 'utf8') + await readFile(`${AQUI}/${op}.css`, 'utf8') });
      if (pant.antes) await pant.antes(page);
      await page.locator(pant.listo).first().waitFor();
      await asentar(page);
      await page.screenshot({ path: `${salida}/${n}--${op}.png`, animations: 'disabled', caret: 'hide' });
    } catch (e) { console.log(op, n, String(e.message).split('\n')[0]); }
    await ctx.close();
  } }));
} finally { await nav.close(); srv.cerrar(); }
