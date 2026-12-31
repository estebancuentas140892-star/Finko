/* Ideas para los íconos de Ahorros y Corrientes, en el metal de la billetera.
   node docs/relevo/mis-cuentas-orden/iconos.mjs <carpeta>  ->  iconos.jpg */
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PESO = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})" fill="none" stroke="#000" stroke-width="2.6" stroke-linecap="round"><path d="M3.9-3.3C3-4.9 1.6-5.3 0-5.3c-2.3 0-4 1-4 2.700C-4 .9 4-.9 4 2.600 4 4.300 2.300 5.300 0 5.300c-1.700 0-3.200-.500-4-2M0-7.800v15.600"/></g>`;
const L = (d, w = 4.4) => `<path d="${d}" fill="none" stroke="#000" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
/* Blanco es metal y negro es hueco. */
/* El cheque firmado, que escogió Esteban, con el tejido del vueltiao en el borde. */
const CHEQUE = `<rect x="2" y="11" width="60" height="42" rx="7" fill="#fff"/>${L('M12 15l-5 6 5 6-5 6 5 6-5 6 3 4', 3.600)}<path d="M18 11v42" stroke="#000" stroke-width="3"/>${L('M26 23h15')}<rect x="46" y="19" width="10" height="9" rx="2.500" fill="#000"/>${L('M25 43c5-11 9-10 7-2 4-7 8-6 8 0 4-4 6-3 9 0h6', 4.200)}`;
/* Ninguno es de guardar: es la cuenta de todos los días. */
export const PAREJAS = [
  { a: 'Sin íconos', d: 'Los nombres grabados en el cuero, en dorado', ahorros: '', corrientes: '' },
  { a: 'El recibo del cajero', d: 'Dos papeles del banco: el recibo y el cheque', corrientes: CHEQUE,
    ahorros: `<path d="M12 3h40v55l-6.700-5-6.600 5-6.700-5-6.700 5-6.600-5-6.700 5z" fill="#fff"/>${PESO(32, 19, 1.350)}${L('M21 35h22M21 43h12', 4)}` },
  { a: 'El sombrero vueltiao', d: 'Lo más tuyo y lo más de acá', corrientes: CHEQUE,
    ahorros: `<path d="M1 42c0-4 5-6 13-7l4-19c1-5 5-6 8-4 4 2 8 2 12 0 3-2 7-1 8 4l4 19c8 1 13 3 13 7 0 7-14 12-31 12S1 49 1 42z" fill="#fff"/>${L('M15 35c9 4 25 4 34 0', 3.400)}${L('M18.500 28l4.500-6 4.500 6 4.500-6 4.500 6 4.500-6 4.500 6', 3.200)}${L('M10 44l6 4 6-3 5 5 5-4 5 4 5-5 6 3 6-4', 3)}` },
];
let serie = 0;
export function icono(dibujo, k = 'ic') {
  if (!dibujo) return '';
  const g = `ori${serie++}`;
  return `<svg class="${k}" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0cf"/><stop offset=".45" stop-color="#e7c08a"/><stop offset=".7" stop-color="#f6dcae"/><stop offset="1" stop-color="#c89552"/></linearGradient><mask id="${g}m" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">${dibujo}</mask></defs><rect width="64" height="64" fill="url(#${g})" mask="url(#${g}m)"/></svg>`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const letra = (await readFile(new URL('../../../assets/fonts/onest-variable.woff2', import.meta.url))).toString('base64');
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  const p = await nav.newPage({ viewport: { width: 2200, height: 560 }, deviceScaleFactor: 1.3 });
  const pest = (x, sel) => `<div class="p${x.ahorros ? '' : ' sin'}"><span class="${sel ? '' : 'ya'}">${icono(x.ahorros)}Ahorros</span><span class="${sel ? 'ya' : ''}">${icono(x.corrientes)}Corrientes</span></div>`;
  await p.setContent(`<style>@font-face{font-family:Onest;src:url(data:font/woff2;base64,${letra});font-weight:100 900}
body{margin:0;padding:28px;width:max-content;background:#dfe8e2;color:#0b331d;font-family:Onest}h1{margin:0;font-size:36px}h2{margin:0;font-size:25px}p{margin:3px 0 14px;font-size:20px}
.g{display:grid;grid-template-columns:repeat(3,680px);gap:26px;margin-top:20px}.c{padding:22px;border-radius:26px;background:#fff}.c .r{color:#0b331d;font-size:17px;padding:4px 12px;border-radius:14px;background:#f7cc4d;vertical-align:3px}
.gr{display:flex;gap:14px;margin-bottom:16px}.gr div{flex:1;display:grid;justify-items:center;gap:10px;padding:18px 0 14px;border-radius:18px;color:#fff;font-size:19px;font-weight:600;background:linear-gradient(180deg,#9b6039,#5e3519)}.gr .ic{width:104px;height:104px}.ic{filter:drop-shadow(0 1.5px 1px rgb(0 0 0/.5))}
.dos{display:flex;gap:14px}.f{flex:1;padding:12px 10px 0;border-radius:18px;overflow:hidden;background:#dee6db}.f.n{background:#111816}.f i{display:block;height:22px;border-radius:18px 18px 0 0;background:linear-gradient(#54305a,#33123a);position:relative;margin-top:-12px}
.p{display:flex;gap:4px;align-items:flex-end}.p span{flex:1;display:flex;align-items:center;justify-content:center;gap:7px;height:44px;padding-bottom:12px;border-radius:18px 18px 0 0;color:#ecd9c1;font-size:16px;font-weight:600;background:linear-gradient(180deg,#5b3620,#40240f);outline:1.5px dashed rgb(231 192 138/.45);outline-offset:-6px}.p .ya{height:50px;color:#fff;font-weight:700;background:linear-gradient(180deg,#9b6039,#6b3f22);outline-color:#f0cd97}.sin span{font-size:18.500px;font-weight:700;color:#d9b98c;text-shadow:0 -1px 0 rgb(0 0 0/.7)}.sin .ya{color:#ffe3b3}.sin2 div{height:135px;align-content:center;font-size:32px;font-weight:700;color:#ffe3b3;text-shadow:0 -2px 0 rgb(0 0 0/.6)}.p .ic{width:29px;height:29px}</style>
<h1>Los íconos de Ahorros y Corrientes</h1><p>Arriba, de cerca. Abajo, del tamaño real, de día y de noche</p><div class="g">${PAREJAS.map((x, k) => `<div class="c"><h2>${k + 1}. ${x.a} ${k ? '' : '<span class="r">Recomendada</span>'}</h2><p>${x.d}</p><div class="gr${x.ahorros ? '' : ' sin2'}"><div>${icono(x.ahorros)}Ahorros</div><div>${icono(x.corrientes)}Corrientes</div></div><div class="dos"><div class="f">${pest(x, 0)}<i></i></div><div class="f n">${pest(x, 1)}<i></i></div></div></div>`).join('')}</div>`);
  await p.evaluate(() => document.fonts.ready);
  await (await p.$('body')).screenshot({ path: path.join(path.resolve(process.argv[2]), 'iconos.jpg'), type: 'jpeg', quality: 88 });
  await nav.close();
}
