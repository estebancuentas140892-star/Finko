// node armar.mjs <grupo> <carpeta>: hoja del grupo para escoger, en claro y oscuro, grande y en pequeno.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { GRUPOS } from './dibujos.mjs';
const AQUI = import.meta.dirname, RAIZ = join(AQUI, '../../..');
const { chromium } = createRequire(join(RAIZ, 'package.json'))('playwright');
const { tonosDeMarca } = await import(join(RAIZ, 'modules/infra/tonos.js'));
const APROBADOS = JSON.parse(readFileSync(join(AQUI, 'aprobados.json')));
const COLOR = { Mercado: '#ce6404', Restaurantes: '#b8451f', 'Café': '#603a23', Antojos: '#b07a18', Bus: '#1998cb', Moto: '#16426b', Carro: '#1e59cd', Salud: '#067974' };
const [n, salida] = process.argv.slice(2);
mkdirSync(salida, { recursive: true });
const mz = (h, q, a = 255) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - q / 100) + a * q / 100).toString(16).padStart(2, '0')).join('');
const tonos = (color, L) => {
  const { base, hondo } = tonosDeMarca(color);
  return L ? [mz(base, 38), mz(base, 6), hondo, mz(base, 14), hondo, mz(hondo, 45, 0)] : [mz(base, 74), mz(base, 50), mz(base, 34), mz(base, 62), mz(base, 32), mz(base, 35, 0)];
};
let id = 0;
export const icono = (dibujo, color, L, z) => {
  const t = tonos(color, L), u = `i${++id}`, a = z / 64;
  const m = dibujo.startsWith('<') ? dibujo : `<path transform="scale(2.6667)" d="${dibujo}" fill="#fff" fill-rule="evenodd"/>`;
  return `<svg width="${z}" height="${z}" viewBox="0 0 64 64" style="overflow:visible;filter:drop-shadow(0 ${a}px 0 ${t[5]}) drop-shadow(0 ${a}px 0 ${t[5]}) drop-shadow(0 ${3 * a}px ${2.5 * a}px rgb(20 18 10/.35))"><defs><linearGradient id="g${u}" gradientUnits="userSpaceOnUse" x1="6" y1="4" x2="58" y2="60">${[0, .3, .5, .7, 1].map((o, i) => `<stop offset="${o}" stop-color="${t[i]}"/>`).join('')}</linearGradient><mask id="k${u}" maskUnits="userSpaceOnUse" x="-4" y="-4" width="72" height="72">${m}</mask></defs><rect x="-4" y="-4" width="72" height="72" fill="url(#g${u})" mask="url(#k${u})"/></svg>`;
};
// La página para escoger: <carpeta>/escoger.html
const par = (c) => [tonos(c, true), tonos(c, false)], envuelto = (d) => `<path transform="scale(2.6667)" d="${d}" fill="#fff" fill-rule="evenodd"/>`;
const datos = GRUPOS.filter((g) => g.id === +n).flatMap((g) => Object.entries(g.categorias).filter(([, v]) => !v.lista).map(([k, v]) => ({ id: k, nombre: k, rec: v.rec, nuevas: v.nuevas ?? 0, por: v.por, tonos: par(v.color), op: v.ideas.map((i) => i[0]), d: v.ideas.map((i) => i[1]) })));
// Las ya escogidas van arriba: `lista` es el número de la idea, o un texto si el dibujo está en aprobados.json
const escogidas = GRUPOS.flatMap((g) => Object.entries(g.categorias).filter(([, v]) => v.lista).map(([k, v]) => ({ nombre: k, tonos: par(v.color), d: [typeof v.lista === 'number' ? v.ideas[v.lista - 1][1] : envuelto(APROBADOS[k])] })));
const hermanosPagina = [...['Mercado', 'Café', 'Moto', 'Salud'].map((k) => ({ nombre: k, tonos: par(COLOR[k]), d: [envuelto(APROBADOS[k])] })), ...escogidas];
writeFileSync(join(salida, 'escoger.html'), readFileSync(join(AQUI, 'escoger.html'), 'utf8').replace('/*DATOS*/[]', () => JSON.stringify(datos)).replace('/*HERMANOS*/[]', () => JSON.stringify(hermanosPagina)));
const G = GRUPOS.find((g) => g.id === +n);
const casilla = (L, svg, txt, extra = '') => `<div class="c ${L ? 'l' : 'd'}" style="${extra}">${svg}<b>${txt}</b></div>`;
const hermanos = (L) => ['Mercado', 'Café', 'Moto', 'Salud'].map((k) => casilla(L, icono(APROBADOS[k], COLOR[k], L, 58), k)).join('');
const lado = (L) => `<section class="${L ? 'L' : 'D'}"><h2>${L ? 'De día' : 'De noche'}</h2><h3>Los que ya escogiste</h3><div class="f">${hermanos(L)}</div>${Object.entries(G.categorias).map(([k, v]) => `<h3>${k}</h3><div class="f tres">${v.ideas.map(([nom, d], i) => `<div class="c ${L ? 'l' : 'd'}"><i>${i + 1}</i>${icono(d, v.color, L, 72)}<b>${nom}</b><span>${icono(d, v.color, L, 24)}</span></div>`).join('')}</div>`).join('')}</section>`;
const fuente = readFileSync(join(RAIZ, 'assets/fonts/onest-variable.woff2')).toString('base64');
const html = `<!DOCTYPE html><meta charset=utf-8><style>@font-face{font-family:Onest;src:url(data:font/woff2;base64,${fuente});font-weight:100 900}*{box-sizing:border-box;margin:0}body{font-family:Onest;background:#fff}#z{display:flex;gap:16px;padding:16px;width:1120px}section{flex:1;border-radius:24px;padding:18px}.L{background:#e6ebe0;color:#0d3527}.D{background:#143c32;color:#f3f7f5}h2{font-size:24px}h3{font-size:19px;margin:16px 0 8px}.f{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.tres{grid-template-columns:repeat(3,1fr)}.c{position:relative;border-radius:16px;padding:16px 6px 10px;display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center}.c b{font-size:14px;line-height:1.2}.c i{position:absolute;left:10px;top:8px;font-style:normal;font-weight:800;font-size:17px}.c span{height:26px}.l{background:linear-gradient(180deg,#fff,#fdfdfa 55%,#eceee6);box-shadow:inset 0 -3px 0 rgb(70 72 52/.16),0 6px 10px -3px rgb(60 62 42/.3)}.d{background:linear-gradient(165deg,#4d565f,#3a424a 50%,#2b3239);box-shadow:inset 0 1.5px 0 rgb(255 255 255/.2),0 6px 12px rgb(0 0 0/.4)}</style><div id="z">${lado(true)}${lado(false)}</div>`;
const exe = '/opt/pw-browsers/chromium';
const b = await chromium.launch(existsSync(exe) ? { executablePath: exe } : {});
const q = await b.newPage({ viewport: { width: 1120, height: 900 }, deviceScaleFactor: 2 });
await q.setContent(html); await q.waitForTimeout(400);
await (await q.$('#z')).screenshot({ path: join(salida, `grupo-${n}.png`) });
await b.close();
