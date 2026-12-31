/* Ideas para los íconos de Ahorros y Corrientes, en el metal de la billetera.
   node docs/relevo/mis-cuentas-orden/iconos.mjs <carpeta>  ->  iconos.jpg */
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PESO = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})" fill="none" stroke="#000" stroke-width="2.6" stroke-linecap="round"><path d="M3.9-3.3C3-4.9 1.6-5.3 0-5.3c-2.3 0-4 1-4 2.700C-4 .9 4-.9 4 2.600 4 4.300 2.300 5.300 0 5.300c-1.700 0-3.200-.500-4-2M0-7.800v15.600"/></g>`;
const L = (d, w = 4.4) => `<path d="${d}" fill="none" stroke="#000" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
/* Blanco es metal y negro es hueco. */
export const PAREJAS = [
  { a: 'Marranito', c: 'Chequera con esfero',
    ahorros: `<circle cx="27" cy="10" r="9" fill="#fff"/><path d="M8 36C1 35 1 26 7 25" fill="none" stroke="#fff" stroke-width="4.500" stroke-linecap="round"/><rect x="13" y="46" width="10" height="15" rx="3.500" fill="#fff"/><rect x="35" y="46" width="10" height="15" rx="3.500" fill="#fff"/><ellipse cx="29" cy="38" rx="22" ry="17" fill="#fff" stroke="#000" stroke-width="4" paint-order="stroke"/><path d="M36 26L49 16v16z" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><rect x="44" y="32" width="17" height="14" rx="5" fill="#fff"/>${L('M19 27h16', 4.600)}<circle cx="42" cy="34" r="2.800" fill="#000"/>${L('M55 37v4', 3.200)}`,
    corrientes: `<rect x="2" y="15" width="54" height="38" rx="6" fill="#fff"/>${L('M11 26h20M11 36h11')}<path d="M0 0L10-6H37a6 6 0 0 1 0 12H10z" transform="translate(28 49) rotate(-52)" fill="#fff" stroke="#000" stroke-width="7" stroke-linejoin="round" paint-order="stroke"/>` },
  { a: 'Moneda que se guarda', c: 'Cheque firmado',
    ahorros: `<circle cx="32" cy="24" r="21" fill="#fff"/>${PESO(32, 21, 2)}<rect x="4" y="40" width="56" height="21" rx="7" fill="#fff" stroke="#000" stroke-width="6" paint-order="stroke"/>${L('M17 49h30', 4.600)}`,
    corrientes: `<rect x="2" y="11" width="60" height="42" rx="7" fill="#fff"/>${L('M11 23h22')}<rect x="42" y="19" width="12" height="9" rx="2.500" fill="#000"/>${L('M11 43c6-12 11-11 8-2 5-8 10-7 10 0 4-4 8-3 11 0h13', 4.200)}` },
  { a: 'Libreta de ahorros', c: 'Talonario',
    ahorros: `<rect x="8" y="2" width="48" height="60" rx="7" fill="#fff"/>${L('M19 2v60', 4)}${PESO(38, 27, 2.100)}${L('M29 51h18', 4)}`,
    corrientes: `<path d="M8 5h40a5 5 0 0 1 5 5v6H3v-6a5 5 0 0 1 5-5z" fill="#fff"/><rect x="3" y="20" width="58" height="39" rx="6" fill="#fff"/>${L('M12 31h1M22 31h1M32 31h1M42 31h1M52 31h1', 4)}${L('M12 42h22M12 51h12M40 50c4-7 7-6 6 0 3-3 5-3 7 0', 4)}` },
  { a: 'Moneda que crece', c: 'Maletín de los pagos',
    ahorros: `<path d="M32 38V20" fill="none" stroke="#fff" stroke-width="5"/><path d="M31 27C15 29 7 19 6 8c14-2 25 5 25 19z" fill="#fff"/><path d="M34 21C34 9 44 2 58 2c0 13-9 21-24 19z" fill="#fff"/><circle cx="32" cy="46" r="17" fill="#fff" stroke="#000" stroke-width="5" paint-order="stroke"/>${PESO(32, 46, 1.550)}`,
    corrientes: `<path d="M21 20v-6a6 6 0 0 1 6-6h10a6 6 0 0 1 6 6v6" fill="none" stroke="#fff" stroke-width="5.500"/><rect x="2" y="18" width="60" height="41" rx="7" fill="#fff"/>${L('M2 37h60', 4.200)}<rect x="25" y="31" width="14" height="13" rx="3.500" fill="#fff" stroke="#000" stroke-width="6" paint-order="stroke"/>` },
];
let serie = 0;
export function icono(dibujo, k = 'ic') {
  const g = `ori${serie++}`;
  return `<svg class="${k}" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0cf"/><stop offset=".45" stop-color="#e7c08a"/><stop offset=".7" stop-color="#f6dcae"/><stop offset="1" stop-color="#c89552"/></linearGradient><mask id="${g}m" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">${dibujo}</mask></defs><rect width="64" height="64" fill="url(#${g})" mask="url(#${g}m)"/></svg>`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const letra = (await readFile(new URL('../../../assets/fonts/onest-variable.woff2', import.meta.url))).toString('base64');
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  const p = await nav.newPage({ viewport: { width: 1500, height: 900 }, deviceScaleFactor: 1.6 });
  const pest = (x, sel) => `<div class="p"><span class="${sel ? '' : 'ya'}">${icono(x.ahorros)}Ahorros</span><span class="${sel ? 'ya' : ''}">${icono(x.corrientes)}Corrientes</span></div>`;
  await p.setContent(`<style>@font-face{font-family:Onest;src:url(data:font/woff2;base64,${letra});font-weight:100 900}
body{margin:0;padding:28px;width:max-content;background:#dfe8e2;color:#0b331d;font-family:Onest}h1{margin:0;font-size:36px}h2{margin:0;font-size:25px}p{margin:3px 0 14px;font-size:20px}
.g{display:grid;grid-template-columns:repeat(2,680px);gap:26px;margin-top:20px}.c{padding:22px;border-radius:26px;background:#fff}.c .r{color:#0b331d;font-size:17px;padding:4px 12px;border-radius:14px;background:#f7cc4d;vertical-align:3px}
.gr{display:flex;gap:14px;margin-bottom:16px}.gr div{flex:1;display:grid;justify-items:center;gap:10px;padding:18px 0 14px;border-radius:18px;color:#fff;font-size:19px;font-weight:600;background:linear-gradient(180deg,#9b6039,#5e3519)}.gr .ic{width:104px;height:104px}.ic{filter:drop-shadow(0 1.5px 1px rgb(0 0 0/.5))}
.dos{display:flex;gap:14px}.f{flex:1;padding:12px 10px 0;border-radius:18px;overflow:hidden;background:#dee6db}.f.n{background:#111816}.f i{display:block;height:22px;border-radius:18px 18px 0 0;background:linear-gradient(#54305a,#33123a);position:relative;margin-top:-12px}
.p{display:flex;gap:4px;align-items:flex-end}.p span{flex:1;display:flex;align-items:center;justify-content:center;gap:7px;height:44px;padding-bottom:12px;border-radius:18px 18px 0 0;color:#ecd9c1;font-size:16px;font-weight:600;background:linear-gradient(180deg,#5b3620,#40240f);outline:1.5px dashed rgb(231 192 138/.45);outline-offset:-6px}.p .ya{height:50px;color:#fff;font-weight:700;background:linear-gradient(180deg,#9b6039,#6b3f22);outline-color:#f0cd97}.p .ic{width:29px;height:29px}</style>
<h1>Los íconos de Ahorros y Corrientes</h1><p>Arriba, de cerca. Abajo, del tamaño real, de día y de noche</p><div class="g">${PAREJAS.map((x, k) => `<div class="c"><h2>${k + 1}. ${x.a} y ${x.c.toLowerCase()} ${k ? '' : '<span class="r">Recomendada</span>'}</h2><p></p><div class="gr"><div>${icono(x.ahorros)}Ahorros</div><div>${icono(x.corrientes)}Corrientes</div></div><div class="dos"><div class="f">${pest(x, 0)}<i></i></div><div class="f n">${pest(x, 1)}<i></i></div></div></div>`).join('')}</div>`);
  await p.evaluate(() => document.fonts.ready);
  await (await p.$('body')).screenshot({ path: path.join(path.resolve(process.argv[2]), 'iconos.jpg'), type: 'jpeg', quality: 88 });
  await nav.close();
}
