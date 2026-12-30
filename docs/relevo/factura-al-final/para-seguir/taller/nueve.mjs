// node armar.mjs <grupo> <carpeta>: hoja del grupo para escoger, en claro y oscuro, grande y en pequeno.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { GRUPOS } from './dibujos.mjs';
const AQUI = import.meta.dirname, RAIZ = '/home/user/Finko';
const { chromium } = createRequire(join(RAIZ, 'package.json'))('playwright');
const { tonosDeMarca } = await import(join(RAIZ, 'modules/infra/tonos.js'));
const APROBADOS = JSON.parse(readFileSync(join(AQUI, 'aprobados.json')));
const COLOR = { Mercado: '#ce6404', Restaurantes: '#b8451f', 'Café': '#603a23', Antojos: '#b07a18', Bus: '#1998cb', Moto: '#16426b', Carro: '#1e59cd', Salud: '#067974' };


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
const VIVA = { '#78204f': [.42], '#d13d91': [.85], '#8a5e80': [.2], '#4527b9': [.95, -10], '#8b46df': [.85, 2], '#842b98': [.55, 2], '#8784d5': [.26], '#a3631c': [.5, 6], '#7a5a3c': [.18], '#08797c': [.36], '#a23ab0': [.46] };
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
  const t = tonos(color, L), u = `i${++id}`, a = z / 64;
  const m = dibujo.startsWith('<') ? dibujo : `<path transform="scale(2.6667)" d="${dibujo}" fill="#fff" fill-rule="evenodd"/>`;
  return `<svg width="${z}" height="${z}" viewBox="0 0 64 64" style="overflow:visible;filter:drop-shadow(0 ${a}px 0 ${t[5]}) drop-shadow(0 ${a}px 0 ${t[5]}) drop-shadow(0 ${3 * a}px ${2.5 * a}px rgb(20 18 10/.35))"><defs><linearGradient id="g${u}" gradientUnits="userSpaceOnUse" x1="6" y1="4" x2="58" y2="60">${[0, .3, .5, .7, 1].map((o, i) => `<stop offset="${o}" stop-color="${t[i]}"/>`).join('')}</linearGradient><mask id="k${u}" maskUnits="userSpaceOnUse" x="-4" y="-4" width="72" height="72">${m}</mask></defs><rect x="-4" y="-4" width="72" height="72" fill="url(#g${u})" mask="url(#k${u})"/></svg>`;
};

const O=['Educación','Entretenimiento','Ropa','Hogar','Mascotas','Cuidado personal','Familia','Tecnología','Otros'],K=Object.assign({},...GRUPOS.map(g=>g.categorias));
console.error(O.map(k=>k+':'+(K[k]?K[k].lista??'sin lista':'NO')).join(' '),Object.keys(K).join());
writeFileSync('/tmp/t/vermas.json',JSON.stringify([true,false].map(L=>O.map(k=>[k,icono(typeof K[k].lista==='number'?K[k].ideas[K[k].lista-1][1]:`<path transform="scale(2.6667)" d="${APROBADOS[k]}" fill="#fff" fill-rule="evenodd"/>`,K[k].color,L,72)]))));
