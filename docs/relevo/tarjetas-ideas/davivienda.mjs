/* Los colores de la casa de Davivienda, juntos. Con la app servida: node docs/relevo/tarjetas-ideas/davivienda.mjs <archivo.jpg> */
import { createRequire } from 'node:module';
import { sembrar, estadoBase } from '../../../tests/e2e/helpers/estado.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const URL_ = process.env.FK_URL ?? 'http://localhost:8123', NOMBRES = { vino: '1. Roja, tarjeta vino', perla: '2. Roja, tarjeta perla', oro: '3. Dorada', plata: '4. Plateada (la de antes)' };
const dv = { tipo: 'credito', banco: 'Davivienda', que: 'Tarjeta de crédito', pago: 85000, debe: 620000, cupo: 3000000 };
const bc = { tipo: 'credito', banco: 'Bancolombia', que: 'Tarjeta de crédito', debe: 1944000, cupo: 4000000 };
const nav = await chromium.launch(), fotos = {};
await Promise.all(Object.keys(NOMBRES).flatMap((k) => ['light', 'dark'].map(async (tema) => {
  const c = await nav.newContext({ viewport: { width: 393, height: 1000 }, deviceScaleFactor: 2, locale: 'es-CO', colorScheme: tema, serviceWorkers: 'block' }), p = await c.newPage();
  await sembrar(p, estadoBase({ config: { nombre: 'Laura', nivel: 'intermedio', tema }, cuentas: [{ id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'billetera', saldo: 420000, activa: true }],
    compromisos: [{ id: 't1', tipo: 'deuda', subtipo: 'entidad', categoria: 'Tarjeta de crédito', descripcion: 'Tarjeta Bancolombia', acreedor: 'Bancolombia', cupoTotal: 4000000, saldoTotal: 1944000, valorCuota: 162000, monto: 162000, diaPago: 10, frecuencia: 'Mensual', activo: true, tasa: 2.1 }] }));
  await p.goto(`${URL_}/#tesoreria`); await p.waitForSelector('#sec-tesoreria.active .cuenta-card--tarjeta', { state: 'attached' }); await p.waitForTimeout(500);
  await p.evaluate(async ([cu, ta, k]) => (await import('/docs/relevo/tarjetas-ideas/ideas.js')).pintar(cu, ta, k), [[{ tipo: 'cuenta', banco: 'Nequi', que: 'Billetera digital', saldo: 420000 }], [bc, { ...dv, abierta: true }], k]);
  await p.waitForTimeout(200);
  const y = await p.evaluate(() => document.querySelectorAll('.zz-caja')[1].getBoundingClientRect().top);
  fotos[k + tema] = (await p.screenshot({ clip: { x: 0, y: y - 12, width: 393, height: 405 } })).toString('base64'); await c.close();
})));
const p = await nav.newPage({ viewport: { width: 1700, height: 1000 }, deviceScaleFactor: 1.4 });
await p.goto(`${URL_}/docs/relevo/tarjetas-ideas/`);
await p.setContent(`<style>@font-face{font-family:Onest;src:url(/assets/fonts/onest-variable.woff2);font-weight:100 900}</style><body style="margin:0;padding:20px;background:#dfe8e2;color:#0b331d;font-family:Onest;width:max-content;display:grid;grid-template-columns:repeat(4,393px);gap:12px 18px">${Object.values(NOMBRES).map((n) => `<h2 style="margin:0;font-size:25px">${n}</h2>`).join('')}${['light', 'dark'].map((t) => Object.keys(NOMBRES).map((k) => `<img width="393" style="border-radius:22px" src="data:image/png;base64,${fotos[k + t]}">`).join('')).join('')}</body>`);
await p.evaluate(() => document.fonts.ready); await (await p.$('body')).screenshot({ path: process.argv[2], type: 'jpeg', quality: 90 });
await nav.close();
