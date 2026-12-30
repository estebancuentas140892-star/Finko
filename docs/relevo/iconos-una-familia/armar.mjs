// node armar.mjs <grupo> <carpeta>: hoja del grupo para escoger, en claro y oscuro, grande y en pequeno.
// node armar.mjs juntos <carpeta>: todos los escogidos en una sola lamina, para ver si alguno se confunde.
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
// De noche, el mismo color con mas luz y sin apagarlo: la formula de las nueve de "¿Para que fue?" (ADR 396, D4)
export const noche = (h, mas = 0, viva, giro = 0) => {
  const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), M = Math.max(...v), d = M - Math.min(...v), l = M - d / 2;
  const s = Math.min(.68, Math.max(d ? d / (1 - Math.abs(2 * l - 1)) : 0, d > .02 ? .52 : 0) * .95), L = Math.min(.86, .4 + mas + l * .62);
  const S = viva ?? s;
  const H = !d ? 0 : M === v[0] ? ((v[1] - v[2]) / d + 6) % 6 : M === v[1] ? (v[2] - v[0]) / d + 2 : (v[0] - v[1]) / d + 4, a = S * Math.min(L, 1 - L);
  return '#' + [0, 8, 4].map((n) => { const k = (n + H * 2 + giro / 30 + 12) % 12; return Math.round(255 * (L - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }).join('');
};
// Los nuevos suben otro poco si alguna parte no llega a 3 a 1 sobre la casilla de noche; los que ya le gustaron, no
const luz = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)).reduce((a, c, i) => a + c * [.2126, .7152, .0722][i], 0);
// Si con la formula dos vecinos quedan iguales de noche, cada uno lleva su viveza y, si hace falta, un giro corto del tono
const VIVA = { '#78204f': [.42], '#d13d91': [.85], '#8a5e80': [.2], '#4527b9': [.95, -10], '#8b46df': [.85, 2], '#842b98': [.55, 2], '#8784d5': [.26], '#a3631c': [.5, 6], '#7a5a3c': [.18], '#08797c': [.36], '#a23ab0': [.46], '#655c4a': [.1], '#1d2fac': [.9, -14], '#3f4c63': [.2], '#6e6d00': [.5, 6], '#395005': [.42, 12] };
const deNoche = (color, dia) => {
  let mas = 0;
  while (!Object.values(COLOR).includes(color) && mas < .3 && dia.some((h) => (luz(noche(h, mas, ...(VIVA[color] ?? []))) + .05) / (luz('#3a424a') + .05) < 3)) mas += .01;
  return dia.map((h) => noche(h, mas, ...(VIVA[color] ?? [])));
};
const tonos = (color, L) => {
  const { base, hondo } = tonosDeMarca(color);
  return L ? [mz(base, 38), mz(base, 6), hondo, mz(base, 14), hondo, mz(hondo, 45, 0)] : deNoche(color, [mz(base, 38), mz(base, 6), hondo, mz(base, 14), hondo]).concat(mz(base, 35, 0));
};
let id = 0;
export const icono = (dibujo, color, L, z) => {
  const t = Array.isArray(color) ? color : tonos(color, L), u = `i${++id}`, a = z / 64;
  const m = dibujo.startsWith('<') ? dibujo : `<path transform="scale(2.6667)" d="${dibujo}" fill="#fff" fill-rule="evenodd"/>`;
  return `<svg width="${z}" height="${z}" viewBox="0 0 64 64" style="overflow:visible;filter:drop-shadow(0 ${a}px 0 ${t[5]}) drop-shadow(0 ${a}px 0 ${t[5]}) drop-shadow(0 ${3 * a}px ${2.5 * a}px rgb(20 18 10/.35))"><defs><linearGradient id="g${u}" gradientUnits="userSpaceOnUse" x1="6" y1="4" x2="58" y2="60">${[0, .3, .5, .7, 1].map((o, i) => `<stop offset="${o}" stop-color="${t[i]}"/>`).join('')}</linearGradient><mask id="k${u}" maskUnits="userSpaceOnUse" x="-4" y="-4" width="72" height="72">${m}</mask></defs><rect x="-4" y="-4" width="72" height="72" fill="url(#g${u})" mask="url(#k${u})"/></svg>`;
};
// La página para escoger: <carpeta>/escoger.html. Trae también lo que quedó por escoger de los grupos anteriores
const par = (c) => [tonos(c, true), tonos(c, false)], envuelto = (d) => `<path transform="scale(2.6667)" d="${d}" fill="#fff" fill-rule="evenodd"/>`;
// `ver`: solo esas ideas, en ese orden, con el numero que ya tenian
const datos = GRUPOS.filter((g) => g.id <= +n).flatMap((g) => Object.entries(g.categorias).filter(([, v]) => !v.lista).map(([k, v]) => ({ id: k, nombre: k, rec: v.rec, nuevas: v.nuevas ?? 0, por: v.por, tonos: par(v.color), num: v.ver ?? v.ideas.map((_, i) => i + 1), op: v.ideas.map((i) => i[0]), d: v.ideas.map((i) => i[1]) })));
// Las ya escogidas van arriba: `lista` es el número de la idea, o un texto si el dibujo está en aprobados.json
const escogidas = GRUPOS.flatMap((g) => Object.entries(g.categorias).filter(([, v]) => v.lista).map(([k, v]) => ({ nombre: k, tonos: par(v.color), d: [typeof v.lista === 'number' ? v.ideas[v.lista - 1][1] : envuelto(APROBADOS[k])] })));
const hermanosPagina = [...['Mercado', 'Café', 'Moto', 'Salud'].map((k) => ({ nombre: k, tonos: par(COLOR[k]), d: [envuelto(APROBADOS[k])] })), ...escogidas];
if (n !== 'juntos') writeFileSync(join(salida, 'escoger.html'), readFileSync(join(AQUI, 'escoger.html'), 'utf8').replace('/*DATOS*/[]', () => JSON.stringify(datos)).replace('/*HERMANOS*/[]', () => JSON.stringify(hermanosPagina)));
const G = GRUPOS.find((g) => g.id === +n);
// Todos juntos. Los nueve de Registrar vienen de registrar.json, con sus tonos
const cat = Object.fromEntries(GRUPOS.flatMap((g) => Object.entries(g.categorias)).map(([k, v]) => [k, () => [typeof v.lista === 'number' ? v.ideas[v.lista - 1][1] : APROBADOS[k], v.color]]));
const reg = JSON.parse(readFileSync(join(AQUI, 'registrar.json')));
const nombres = (i, f) => Object.keys(GRUPOS.find((g) => g.id === i).categorias).slice(...f);
const JUNTOS = { 'Para qué fue el gasto': [...Object.keys(COLOR), ...[1, 2, 3, 4, 5, 6].flatMap((i) => nombres(i, [0]))], 'La barra': nombres(8, [0, 3]), 'Gastos y Ahorro': nombres(8, [3]), 'Más': nombres(7, [0]), 'Registrar': Object.keys(reg) };
const PLATA = ['#ffffff', '#dfe5e2', '#a9b5b0', '#f3f6f5', '#b9c4bf', '#5d6a65'];
const saca = (g, k, L) => g === 'La barra' ? [cat[k]()[0], PLATA] : g === 'Registrar' ? [reg[k].d, L ? reg[k].L : reg[k].D] : COLOR[k] ? [APROBADOS[k], COLOR[k]] : cat[k]();
const ladoJuntos = (L) => `<section class="${L ? 'L' : 'D'}"><h2>${L ? 'De día' : 'De noche'}</h2>${Object.entries(JUNTOS).map(([g, ks]) => `<h3>${g}</h3><div class="f j ${g === 'La barra' ? 'barra' : ''}">${ks.map((k) => { const [d, col] = saca(g, k, L); return `<div class="c ${L ? 'l' : 'd'}${k === 'Gasté' ? ' cacao' : ''}">${icono(d, col, L, 46)}<b>${k === 'Bus' ? 'Transporte' : k}</b><span>${icono(d, col, L, 24)}</span></div>`; }).join('')}</div>`).join('')}</section>`;
const casilla = (L, svg, txt, extra = '') => `<div class="c ${L ? 'l' : 'd'}" style="${extra}">${svg}<b>${txt}</b></div>`;
const hermanos = (L) => ['Mercado', 'Café', 'Moto', 'Salud'].map((k) => casilla(L, icono(APROBADOS[k], COLOR[k], L, 58), k)).join('');
const lado = (L) => `<section class="${L ? 'L' : 'D'}"><h2>${L ? 'De día' : 'De noche'}</h2><h3>Los que ya escogiste</h3><div class="f">${hermanos(L)}</div>${[...GRUPOS.filter((g) => g.id < +n).flatMap((g) => Object.entries(g.categorias).filter(([, v]) => !v.lista)), ...Object.entries(G.categorias)].map(([k, v]) => `<h3>${k}</h3><div class="f tres">${(v.ver ?? v.ideas.map((_, i) => i + 1)).map((i) => [...v.ideas[i - 1], i - 1]).map(([nom, d, i]) => `<div class="c ${L ? 'l' : 'd'}"><i>${i + 1}</i>${icono(d, v.color, L, 72)}<b>${nom}</b><span>${icono(d, v.color, L, 24)}</span></div>`).join('')}</div>`).join('')}</section>`;
const fuente = readFileSync(join(RAIZ, 'assets/fonts/onest-variable.woff2')).toString('base64');
const html = `<!DOCTYPE html><meta charset=utf-8><style>@font-face{font-family:Onest;src:url(data:font/woff2;base64,${fuente});font-weight:100 900}*{box-sizing:border-box;margin:0}body{font-family:Onest;background:#fff}#z{display:flex;gap:16px;padding:16px;width:1120px}section{flex:1;border-radius:24px;padding:18px}.L{background:#e6ebe0;color:#0d3527}.D{background:#143c32;color:#f3f7f5}h2{font-size:24px}h3{font-size:19px;margin:16px 0 8px}.f{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.tres{grid-template-columns:repeat(3,1fr)}.j{grid-template-columns:repeat(5,1fr);gap:6px}.j .c{padding:10px 2px 8px;gap:7px}.j .c b{font-size:12px;min-height:28px;display:grid;place-items:center}.barra .c{background:linear-gradient(180deg,#1a5a45,#0a2e23);color:#fff}.j .cacao{background:linear-gradient(180deg,#6d3218,#3a170a);color:#fff}.c{position:relative;border-radius:16px;padding:16px 6px 10px;display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center}.c b{font-size:14px;line-height:1.2}.c i{position:absolute;left:10px;top:8px;font-style:normal;font-weight:800;font-size:17px}.c span{height:26px}.l{background:linear-gradient(180deg,#fff,#fdfdfa 55%,#eceee6);box-shadow:inset 0 -3px 0 rgb(70 72 52/.16),0 6px 10px -3px rgb(60 62 42/.3)}.d{background:linear-gradient(165deg,#4d565f,#3a424a 50%,#2b3239);box-shadow:inset 0 1.5px 0 rgb(255 255 255/.2),0 6px 12px rgb(0 0 0/.4)}</style><div id="z">${n === 'juntos' ? ladoJuntos(true) + ladoJuntos(false) : lado(true) + lado(false)}</div>`;
const exe = '/opt/pw-browsers/chromium';
const b = await chromium.launch(existsSync(exe) ? { executablePath: exe } : {});
const q = await b.newPage({ viewport: { width: 1120, height: 900 }, deviceScaleFactor: 2 });
await q.setContent(html); await q.waitForTimeout(400);
await (await q.$('#z')).screenshot({ path: join(salida, n === 'juntos' ? 'juntos.png' : `grupo-${n}.png`) });
await b.close();
