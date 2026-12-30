/* Las láminas de las ideas. Con la app servida en FK_URL: node docs/relevo/tarjetas-ideas/fotos.mjs <carpeta> [idea,idea] */
import { createRequire } from 'node:module';
import path from 'node:path';
import { sembrar, estadoBase } from '../../../tests/e2e/helpers/estado.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const sale = path.resolve(process.argv[2]), URL_ = process.env.FK_URL ?? 'http://localhost:8123';
const IDEAS = { metal: 'Logo en metal', paisaje: 'El paisaje de tu banco', tejida: 'Tejida', tiquete: 'Tiquete con la fecha', actual: 'La tarjeta actual, con el logo en metal' };
const pedidas = process.argv[3]?.split(',') ?? Object.keys(IDEAS).slice(0, 4);
const nequi = { tipo: 'cuenta', banco: 'Nequi', que: 'Billetera digital', saldo: 420000, gmf: 'Exenta' };
const ahorros = { tipo: 'cuenta', banco: 'Bancolombia', que: 'Cuenta de ahorros', saldo: 1350000, gmf: 'Exenta' };
const bc = { tipo: 'credito', banco: 'Bancolombia', que: 'Tarjeta de crédito', pago: 162000, debe: 1944000, cupo: 4000000 };
const dv = { tipo: 'credito', banco: 'Davivienda', que: 'Tarjeta de crédito', pago: 85000, debe: 620000, cupo: 3000000 };
const nu = { tipo: 'credito', banco: 'Nubank', nombre: 'Nu', que: 'Tarjeta de crédito', pago: 1210000, debe: 11850000, cupo: 12000000 };
const a = (x, o = {}) => ({ ...x, abierta: true, ...o });
const CASOS = [
  ['De día: cuánto pagar', 'light', 393, [nequi, ahorros], [a(bc), dv]],
  ['De día: abre su cuenta', 'light', 393, [a(nequi), ahorros], [bc]],
  ['De noche: faltan datos', 'dark', 393, [nequi, ahorros], [dv, a(bc, { cara: 1, falta: 1 })]],
  ['De noche: otro banco', 'dark', 393, [nequi, ahorros], [bc, a(dv)]],
  ['Celular pequeño, vencida', 'light', 320, [nequi, ahorros], [a(nu, { vencida: true })]],
];
const todas = {};
const nav = await chromium.launch();
async function foto(idea, [, tema, w, cuentas, tarjetas], letra) {
  const c = await nav.newContext({ viewport: { width: w, height: 852 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'es-CO', colorScheme: tema, serviceWorkers: 'block' });
  const p = await c.newPage(); p.on('pageerror', (e) => console.log('ERROR', idea, e.message));
  await sembrar(p, estadoBase({ config: { nombre: 'Laura', nivel: 'intermedio', tema },
    cuentas: [{ id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'billetera', saldo: 420000, activa: true }, { id: 'c2', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'ahorros', saldo: 1350000, activa: true }],
    compromisos: [{ id: 't1', tipo: 'deuda', subtipo: 'entidad', categoria: 'Tarjeta de crédito', descripcion: 'Tarjeta Bancolombia', acreedor: 'Bancolombia', cupoTotal: 4000000, saldoTotal: 1944000, valorCuota: 162000, monto: 162000, diaPago: 10, frecuencia: 'Mensual', activo: true, tasa: 2.1 }] }));
  await p.goto(`${URL_}/#tesoreria`); await p.waitForSelector('#sec-tesoreria.active .cuenta-card--tarjeta', { state: 'attached' }); await p.waitForTimeout(700);
  if (letra) await p.addStyleTag({ content: `html{font-size:${letra}%!important}` });
  await p.evaluate(async ([i, cu, ta]) => (await import('/docs/relevo/tarjetas-ideas/ideas.js')).pintar(i, cu, ta), [idea, cuentas, tarjetas]);
  await p.waitForTimeout(250);
  const corte = await p.evaluate(() => [...document.querySelectorAll('.zz b,.zz h3,.zz p,.zz i,.zz em')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map((e) => e.textContent));
  const alto = await p.evaluate(() => Math.round(document.querySelector('.zz .ab').getBoundingClientRect().height));
  console.log(idea, tema, w, 'alto', alto, corte.length ? `CORTA ${corte}` : '');
  /* Contraste: se quita la letra y se mira el fondo que queda detrás de cada texto. */
  const textos = await p.evaluate(() => { const w = document.createTreeWalker(document.querySelector('#sec-tesoreria'), 4), l = []; while (w.nextNode()) { const e = w.currentNode.parentElement; if (!e.closest('.zz') || !w.currentNode.data.trim() || e.closest('svg')) continue; const g = document.createRange(); g.selectNodeContents(w.currentNode); const b = g.getBoundingClientRect(); if (b.bottom < 700) l.push([w.currentNode.data, getComputedStyle(e).color, b.x, b.y, b.width, b.height]); } return l; });
  const limpia = await p.addStyleTag({ content: '.zz *{color:transparent!important;text-decoration-color:transparent!important}' });
  const fondo = (await p.screenshot({ scale: 'css' })).toString('base64'); await limpia.evaluate((e) => e.remove());
  const peor = await p.evaluate(async ([b64, ts]) => { const im = new Image(); im.src = `data:image/png;base64,${b64}`; await im.decode(); const k = document.createElement('canvas'); k.width = im.width; k.height = im.height; const x = k.getContext('2d'); x.drawImage(im, 0, 0); const L = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    return ts.map(([t, col, a, b, w, h]) => { const lt = L(col.match(/[\d.]+/g).slice(0, 3).map(Number)), d = x.getImageData(a, b, Math.max(1, w), Math.max(1, h)).data, cs = []; for (let i = 0; i < d.length; i += 4) { const lf = L([d[i], d[i + 1], d[i + 2]]); cs.push((Math.max(lt, lf) + 0.05) / (Math.min(lt, lf) + 0.05)); } cs.sort((m, n) => m - n); return [Math.round(cs[Math.floor(cs.length * 0.03)] * 10) / 10, t]; }).sort((m, n) => m[0] - n[0])[0]; }, [fondo, textos]);
  console.log('   contraste', idea, tema, w, peor.join(' '));
  const src = `data:image/png;base64,${(await p.screenshot()).toString('base64')}`; await c.close(); return { src, w };
}
await Promise.all(pedidas.map(async (idea) => {
  const f = []; for (const x of CASOS) f.push(await foto(idea, x));
  todas[idea] = f;
  if (process.env.FK_LETRA) { const g = await foto(idea, [0, 'light', 360, [nequi, ahorros], [a(bc)]], 130); await (await import('node:fs/promises')).writeFile(path.join(sale, `letra-${idea}.png`), Buffer.from(g.src.split(',')[1], 'base64')); }
  const n = Object.keys(IDEAS).indexOf(idea) + 1, p = await nav.newPage({ viewport: { width: 2100, height: 1000 }, deviceScaleFactor: 1.5 });
  await p.goto(`${URL_}/docs/relevo/tarjetas-ideas/`);
  await p.setContent(`<style>@font-face{font-family:Onest;src:url(/assets/fonts/onest-variable.woff2);font-weight:100 900}</style><body style="margin:0;padding:24px 28px;background:#dfe8e2;color:#0b331d;font-family:Onest,Arial;width:max-content"><h1 style="margin:0 0 14px;font-size:40px">${n}. ${IDEAS[idea]}</h1><div style="display:flex;gap:22px">${f.map((x, i) => `<div style="width:${x.w}px"><p style="margin:0 0 8px;font-size:21px;font-weight:600">${CASOS[i][0]}</p><img src="${x.src}" style="width:${x.w}px;display:block;border-radius:30px;box-shadow:0 4px 14px #0005"></div>`).join('')}</div></body>`);
  await p.evaluate(() => document.fonts.ready);
  await (await p.$('body')).screenshot({ path: path.join(sale, `${n}-${idea}.jpg`), type: 'jpeg', quality: 88 });
}));
/* La comparación: la misma pantalla en las cuatro ideas, de día y de noche. */
if (pedidas.length === 4) {
  const p = await nav.newPage({ viewport: { width: 1700, height: 1200 }, deviceScaleFactor: 1.5 });
  await p.goto(`${URL_}/docs/relevo/tarjetas-ideas/`);
  await p.setContent(`<style>@font-face{font-family:Onest;src:url(/assets/fonts/onest-variable.woff2);font-weight:100 900}</style><body style="margin:0;padding:24px 28px;background:#dfe8e2;color:#0b331d;font-family:Onest,Arial;width:max-content"><div style="display:grid;grid-template-columns:repeat(4,393px);gap:14px 22px">${pedidas.map((i, n) => `<h2 style="margin:0;font-size:27px">${n + 1}. ${IDEAS[i]}</h2>`).join('')}${[0, 3].map((k) => pedidas.map((i) => `<div style="height:${k ? 550 : 545}px;overflow:hidden;border-radius:28px;box-shadow:0 4px 14px #0005"><img src="${todas[i][k].src}" style="width:393px;margin-top:-128px;display:block"></div>`).join('')).join('')}</div></body>`);
  await p.evaluate(() => document.fonts.ready);
  await (await p.$('body')).screenshot({ path: path.join(sale, '0-las-cuatro.jpg'), type: 'jpeg', quality: 88 });
}
await nav.close();
