/* Tres ideas para el ícono del seguro de vida deudor, vistas en su lista. Se borra cuando Esteban escoja.
   FK_NOCHE=... CHROMIUM=... node docs/relevo/cobros-diseno/seguro-ideas.mjs <carpeta> */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { levantarServidor } from '../../../scripts/capturas.mjs';
import { sembrar, estadoBase } from '../../../tests/e2e/helpers/estado.js';

const CORAZON = (x, y, e) => `<path transform="translate(${x} ${y}) scale(${e})" d="M0 4.2C-5-.2-4.2-4-2.1-4 -1-4-.3-3.3 0-2.5 .3-3.3 1-4 2.1-4 4.2-4 5-.2 0 4.2z" fill="currentColor" stroke="none"/>`;
const IDEAS = [
  '<path d="M2 13a10 10 0 0 1 20 0c-1.6-1.7-5-1.7-6.7 0-1.7-1.7-4.9-1.7-6.6 0-1.7-1.7-5.1-1.7-6.7 0z" fill="currentColor" fill-opacity=".22"/><path d="M12 3V1.5M12 12.5v7a2.6 2.6 0 0 1-5.2 0"/>',
  `<path d="M12 1.8 20.5 5v6.3c0 5.2-3.4 8.9-8.5 11-5.1-2.1-8.5-5.8-8.5-11V5z" fill="currentColor" fill-opacity=".22"/>${CORAZON(12, 11.8, 1.15)}`,
  `<path d="M5 2h9.5L19 6.5V22H5z" fill="currentColor" fill-opacity=".22"/><path d="M14 2v5h5"/>${CORAZON(12, 14.2, 1.05)}`,
];
const sale = path.resolve(process.argv[2]);
const noche = process.env.FK_NOCHE ? await readFile(process.env.FK_NOCHE, 'utf8') : '';
const servidor = await levantarServidor();
const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
const vistas = await Promise.all(['light', 'dark'].map(async (tema) => {
  const c = await nav.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, deviceScaleFactor: 2, locale: 'es-CO', colorScheme: tema, serviceWorkers: 'block' });
  const p = await c.newPage();
  await sembrar(p, estadoBase({ config: { nombre: 'Laura', nivel: 'intermedio', tema }, cuentas: [{ id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'billetera', saldo: 420000, activa: true }] }));
  await p.goto(`${servidor.url}/#tesoreria`);
  await p.waitForSelector('#sec-tesoreria.active');
  if (tema === 'dark' && noche) await p.addStyleTag({ content: noche });
  await p.waitForTimeout(600);
  await p.evaluate(async () => (await import('/docs/relevo/cobros-diseno/pantallas.js')).encima('C'));
  await p.evaluate(() => { if (!document.getElementById('zz-sombrilla')) document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute"><symbol id="zz-sombrilla" viewBox="0 0 24 24"></symbol></svg>'); });
  const r = [];
  for (const d of IDEAS) {
    await p.evaluate((x) => { document.getElementById('zz-sombrilla').innerHTML = x; }, d);
    await p.waitForTimeout(300);
    r.push(`data:image/png;base64,${(await p.locator('#zz .mini-hoja__panel').screenshot()).toString('base64')}`);
  }
  await c.close();
  return r;
}));
for (let i = 0; i < IDEAS.length; i++) {
  const p = await nav.newPage({ viewport: { width: 850, height: 600 }, deviceScaleFactor: 2 });
  const dib = (n, col) => `<svg viewBox="0 0 24 24" width="${n}" height="${n}" fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:${col}">${IDEAS[i]}</svg>`;
  const lado = (src, fondo, tinta) => `<div style="padding:16px;background:${fondo};width:393px"><div style="display:flex;align-items:center;justify-content:center;gap:40px;height:150px">${dib(110, tinta)}${dib(24, tinta)}</div><img src="${src}" style="width:393px;display:block"></div>`;
  await p.setContent(`<body style="margin:0"><div id="h" style="display:inline-flex">${lado(vistas[0][i], '#E9ECE6', '#12382c')}${lado(vistas[1][i], '#0E1927', '#F3F7F5')}</div></body>`);
  await p.locator('#h').screenshot({ path: path.join(sale, `seguro-${i + 1}.jpg`), type: 'jpeg', quality: 88 });
  await p.close();
}
await nav.close();
servidor.cerrar();
