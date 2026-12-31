/* El Efectivo como un billete de verdad, y uno distinto según cuánto hay: papel con margen, trenzas de línea fina arriba y
   abajo, medallón de grabado, sello, serie, hilo de seguridad, doblez y otros billetes detrás.
   Es de Finko: no copia ninguno real ni nombra a quien los emite. Guardado y afuera es el mismo billete. */
import { sombrero } from './colombiano.mjs';
export const W = 361, H = 172;
const n = (x) => x.toFixed(1), rad = (g) => (g * Math.PI) / 180;
/** De menos a más. `desde` es el valor en que empieza cada uno, y desde 100.000 no cambia más. */
export const BILLETES = [
  { id: 'ballena', desde: 1, nombre: 'La ballena del Pacífico', p: '#f1f3ee', f: ['#b4d3ea', '#dcebec', '#a6c8e4'], m: '#1d4d80', t: '#0c2946', v: '#3f7fb0', o: '#e3f0f5' },
  { id: 'cafe', desde: 10000, nombre: 'La rama de café', p: '#f8f0ea', f: ['#efc3bb', '#f8e2d2', '#e6b0b0'], m: '#8c2f3c', t: '#45101a', v: '#b9606a', o: '#fbeee6' },
  { id: 'sombrero', desde: 20000, nombre: 'El sombrero vueltiao', p: '#f8f1e2', f: ['#f5cc9a', '#fae7bd', '#efb78c'], m: '#94480f', t: '#431d05', v: '#c57a35', o: '#fdf1da' },
  { id: 'orquidea', desde: 50000, nombre: 'La orquídea', p: '#f7f1ea', f: ['#dccdea', '#f4dde6', '#c9d0ee'], m: '#5b2a86', t: '#2a1248', v: '#8a5cb4', o: '#efe2f4' },
  { id: 'cocora', desde: 100000, nombre: 'Las palmas del Cocora', p: '#f3f3e6', f: ['#bfdfc0', '#e9efc6', '#a9d5c4'], m: '#14593f', t: '#07301f', v: '#3f9468', o: '#e6f2dc' },
];
export const cualVa = (valor) => BILLETES.findLastIndex((b) => valor >= b.desde);
const linea = (pts) => `M${pts.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}`;
function roseta(cx, cy, r, a, picos, vueltas) {
  let d = '';
  for (let v = 0; v < vueltas; v++) {
    const p = [];
    for (let g = 0; g <= 360; g += 3) { const q = r + a * Math.sin(rad(g * picos) + (v * 2 * Math.PI) / vueltas); p.push([cx + q * Math.cos(rad(g)), cy + q * Math.sin(rad(g))]); }
    d += linea(p);
  }
  return d;
}
/** Ondas cruzadas: la trama del papel. */
function trama() {
  let d = '';
  for (let k = 0; k < 44; k++) for (const s of [1, -1]) {
    const p = [];
    for (let x = 8; x <= W - 8; x += 6) p.push([x, k * 3.8 + 6 * Math.sin(x / 30 + s * k * 0.17) + 3 * Math.sin(x / 12 + s * 1.4 + k * 0.1)]);
    d += linea(p);
  }
  return d;
}
/** La trenza oscura del borde. */
function trenza(y, a, veces = 7) {
  let d = '';
  for (let v = 0; v < veces; v++) for (const s of [1, -1]) {
    const p = [];
    for (let x = 9; x <= W - 9; x += 1.5) p.push([x, y + s * a * Math.sin((x / 19) * Math.PI + (v * Math.PI) / veces)]);
    d += linea(p);
  }
  return d;
}
/** Un pétalo con sus venas, como en un grabado. */
function petalo(cx, cy, g, largo, ancho, rizo, fill, tinta) {
  const c = Math.cos(rad(g)), s = Math.sin(rad(g));
  const pt = (t, k) => { const w = ancho * Math.sin(Math.PI * t ** 0.85) ** 0.75 * (1 + (Math.abs(k) > 0.8 ? rizo * Math.sin(t * 34) : 0)), x = t * largo * (1 - 0.06 * k * k), y = k * w; return [cx + x * c - y * s, cy + x * s + y * c]; };
  const T = Array.from({ length: 33 }, (_, i) => 0.02 + (i / 32) * 0.97);
  const borde = [...T.map((t) => pt(t, 1)), ...T.reverse().map((t) => pt(t, -1))]; T.reverse();
  let v = '';
  for (let k = -0.84; k < 0.9; k += 0.14) v += linea(T.filter((t) => t < 0.93).map((t) => pt(t, k)));
  return `<path d="${linea(borde)}Z" fill="${fill}" stroke="${tinta}" stroke-width=".9"/><path d="${v}" fill="none" stroke="${tinta}" stroke-width=".4" opacity=".75"/>`;
}
function orquidea(x, y, e, t) {
  const p = (...a) => petalo(0, 0, ...a);
  let labio = '';
  for (let g = 40; g <= 140; g += 7) labio += `M0 2L${n(25 * Math.cos(rad(g)))} ${n(4 + 25 * Math.sin(rad(g)))}`;
  return `<g transform="translate(${x} ${y}) scale(${e})">${p(-90, 58, 11, 0, 'url(#bq1)', t)}${p(38, 54, 10, 0, 'url(#bq1)', t)}${p(142, 54, 10, 0, 'url(#bq1)', t)}${p(-24, 58, 23, 0.06, 'url(#bq2)', t)}${p(204, 58, 23, 0.06, 'url(#bq2)', t)}
<path d="M-7-6C-12 8-27 14-25 27c2 8 9 5 12 9 4 5 9 1 13 5 4-4 9 0 13-5 3-4 10-1 12-9C27 14 12 8 7-6 4-11-4-11-7-6Z" fill="#8a2a78" stroke="${t}" stroke-width=".9"/><path d="${labio}" stroke="#f3c6e2" stroke-width=".5" opacity=".8"/><path d="M-5-5C-7 5-6 13 0 17 6 13 7 5 5-5 3-9-3-9-5-5Z" fill="#f2b632" stroke="${t}" stroke-width=".6"/></g>`;
}
function palma(x, y, alto, e, t) {
  let hojas = '';
  for (const g of [-172, -152, -130, -108, -88, -68, -46, -26, -6, 14, 166]) {
    const L = 15 * e, c = Math.cos(rad(g)), s = Math.sin(rad(g)), q = (u) => [L * u * c, L * u * s + 9 * e * u * u];
    hojas += linea([0, 0.2, 0.4, 0.6, 0.8, 1].map(q));
    for (let u = 0.25; u <= 1; u += 0.1) { const [a, b] = q(u); hojas += `M${n(a)} ${n(b)}l${n(c * 1.6)} ${n(3.6 * e)}`; }
  }
  let anillos = ''; for (let k = 6; k < alto; k += 4) anillos += `M${n(-1.5 * e)} ${k}h${n(3 * e)}`;
  return `<g transform="translate(${x} ${y - alto})"><path d="M0 0C1 ${alto / 3} -.6 ${alto / 2} 0 ${alto}" stroke="${t}" stroke-width="${n(2.3 * e)}" fill="none"/><path d="${anillos}" stroke="#cfe3c0" stroke-width=".7"/><path d="${hojas}" stroke="${t}" stroke-width="${n(0.62 * e)}" fill="none" stroke-linecap="round"/></g>`;
}
function montes(t) {
  const cima = (k, x) => [66, 88, 112][k] - [24, 17, 9][k] * Math.sin(x / [31, 24, 40][k] + [0.4, 2.2, 4][k]) - 6 * Math.sin(x / 11 + k);
  return [0, 1, 2].map((k) => {
    const pts = (b) => Array.from({ length: 43 }, (_, i) => { const x = 158 + i * 5; return [x, cima(k, x) + b * (1 + 0.012 * (x % 40))]; });
    let r = ''; for (let b = 3; b < 62; b += 3 + k * 0.5) r += linea(pts(b));
    return `<path d="${linea(pts(0))}L372 170H158Z" fill="${['#bfe0cd', '#8cc3a2', '#5b9f78'][k]}"/><path d="${linea(pts(0))}" stroke="${t}" stroke-width=".9" fill="none"/><path d="${r}" stroke="${t}" stroke-width=".45" opacity=".5" fill="none"/>`;
  }).join('');
}
/** La cola de la ballena sobre el mar. */
function ballena(c) {
  const cola = 'M0 -9C7 -18 24 -25 40 -23C34 -11 23 -3 12 3C7 9 7 20 11 38H-11C-7 20 -7 9 -12 3C-23 -3 -34 -11 -40 -23C-24 -25 -7 -18 0 -9Z';
  let v = ''; for (const s of [1, -1]) for (let k = 0; k < 7; k++) v += `M${n(s * (1 + k * 1.1))} 34C${n(s * (0.6 + k * 0.7))} 14 ${n(s * (2 + k))} ${n(-4 + k)} ${n(s * (34 - k * 2.6))} ${n(-21 + k * 2.3)}`;
  let mar = ''; for (let k = 0; k < 10; k++) { const p = []; for (let x = -46; x <= 46; x += 2) p.push([x, 27 + k * 3.4 + (2.6 - k * 0.12) * Math.sin(x / 5 + k * 1.3)]); mar += linea(p); }
  let gotas = ''; for (const [x, y] of [[-20, 12], [-27, 5], [22, 10], [29, 3], [17, 17], [-15, 19]]) gotas += `<circle cx="${x}" cy="${y}" r="1.3" fill="${c.m}"/>`;
  return `<path d="${roseta(0, -30, 13, 2.5, 14, 5)}" stroke="${c.v}" stroke-width=".5" fill="none"/><path d="${cola}" fill="${c.m}" stroke="${c.t}" stroke-width=".9"/><path d="${v}" stroke="#a9d0e6" stroke-width=".5" fill="none"/><path d="M-46 29Q-34 23 -23 28T0 28T23 28T46 28V62H-46Z" fill="#8fbfdc"/><path d="${mar}" stroke="${c.m}" stroke-width=".8" fill="none"/>${gotas}`;
}
/** Hojas de café con sus granos maduros. */
function cafe(c) {
  const h = (x, y, g, l) => petalo(x, y, g, l, l * 0.21, 0.05, '#7fa77a', '#1f4a2c');
  const gr = (x, y) => `<circle cx="${x}" cy="${y}" r="6.6" fill="url(#bqc)" stroke="${c.t}" stroke-width=".8"/><path d="M${x - 3.5} ${y + 3}a5 5 0 0 0 7 -.6M${x - 2} ${y + 4.6}a5 5 0 0 0 4 -.4" stroke="${c.t}" stroke-width=".5" fill="none"/><circle cx="${x + 2}" cy="${y - 4.2}" r="1.1" fill="${c.t}"/>`;
  return `<path d="M-4 52C-9 24 6 -6 -1 -44" stroke="#4d3620" stroke-width="2.6" fill="none"/>${h(-1, -20, -140, 38)}${h(0, -20, -38, 38)}${h(-1, -36, -92, 16)}${h(-3, 12, 168, 38)}${h(-2, 12, 8, 40)}${h(-5, 36, 140, 28)}${h(-4, 36, 36, 30)}${gr(-10, -13)}${gr(9, -11)}${gr(0, -8)}${gr(-13, 20)}${gr(9, 22)}${gr(-3, 17)}${gr(-2, 27)}`;
}
const ARTE = {
  ballena, cafe,
  sombrero: (c) => `<path d="${roseta(0, 0, 34, 7, 12, 6)}" stroke="${c.v}" stroke-width=".5" fill="none"/><g fill="none" transform="translate(-228 -68) scale(.78)">${sombrero(c.t, c.o)}</g>`,
  orquidea: (c) => orquidea(0, 1, 0.8, c.t),
  cocora: (c) => `<g transform="translate(-200 -83) scale(.78)"><circle cx="284" cy="55" r="12" fill="#f6d467"/><path d="${roseta(284, 55, 17, 3, 12, 5)}" stroke="#a8862a" stroke-width=".6" fill="none"/>${montes(c.t)}${palma(218, 172, 88, 0.95, c.t)}${palma(242, 176, 122, 1.2, c.t)}${palma(272, 172, 98, 1.05, c.t)}${palma(298, 178, 118, 1.15, c.t)}</g>`,
};
const S = "font-family=\"Georgia,'Liberation Serif',serif\"", F = 'font-family="Onest,Arial,sans-serif"';
const txt = (x, y, s, t, c, o = '') => `<text x="${x}" y="${y}" font-size="${s}" fill="${c}" ${o}>${t}</text>`;
/** El papel impreso, sin letras. */
function papel(c, id) {
  return `<linearGradient id="${id}">${c.f.map((x, i) => `<stop offset="${i / 2}" stop-color="${x}"/>`).join('')}</linearGradient><rect width="${W}" height="${H}" rx="2.5" fill="${c.p}"/><rect x="7" y="7" width="${W - 14}" height="${H - 14}" fill="url(#${id})"/><path d="${trama()}" clip-path="url(#boc)" fill="none" stroke="${c.v}" stroke-width=".5" opacity=".42"/>
<rect x="7" y="7" width="${W - 14}" height="13" fill="${c.m}"/><rect x="7" y="${H - 20}" width="${W - 14}" height="13" fill="${c.m}"/><path d="${trenza(13.5, 5)}${trenza(H - 13.5, 5)}" fill="none" stroke="${c.p}" stroke-width=".55" opacity=".9"/><rect x="7" y="7" width="${W - 14}" height="${H - 14}" fill="none" stroke="${c.m}" stroke-width="1.3"/>`;
}
const sello = (x, y, r, c) => `<path d="${roseta(x, y, r + 3, 3, 16, 5)}" stroke="${c.m}" stroke-width=".6" fill="none"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c.m}"/>${txt(x, y + r * 0.42, r * 1.3, '$', c.p, `${S} font-weight="700" text-anchor="middle"`)}`;
const sombra = 'filter="drop-shadow(0 -1px 1.6px rgb(0 0 0/.38))"';
export function billete(cuanto = 80000, abierto = false, letra = true) {
  const k0 = cualVa(cuanto), c = BILLETES[k0], valor = `$${cuanto.toLocaleString('es-CO')}`, detras = BILLETES.slice(Math.max(0, k0 - 2), k0).reverse(), x = 214, y = 88;
  let rayos = ''; for (let g = 0; g < 360; g += 4) rayos += `M${n(x + 18 * Math.cos(rad(g)))} ${n(y + 22 * Math.sin(rad(g)))}L${n(x + 46 * Math.cos(rad(g)))} ${n(y + 56 * Math.sin(rad(g)))}`;
  let hilo = ''; for (let k = 22; k < 150; k += 21) hilo += `<rect x="158" y="${k}" width="5" height="14" fill="url(#boh)"/>`;
  const letras = !letra ? `${sello(300, 88, 24, c)}${sello(72, 88, 24, c)}` : `${txt(18, 41, 17, 'Efectivo', c.t, `${F} font-weight="700"`)}${txt(18, 58, 13.5, 'Lo que llevas encima', c.t, `${F} font-weight="500" class="lle"`)}`
    + (abierto
      ? `${txt(18, 84, 13.5, 'Tienes', c.t, `${F} font-weight="500"`)}${txt(17, 113, valor.length > 10 ? 21 : valor.length > 8 ? 26 : 31, valor, c.t, `${F} font-weight="800" letter-spacing="-1"`)}${txt(18, 142, 10, 'COLOMBIA', c.m, `${S} font-weight="700" letter-spacing="2.2"`)}${sello(300, 48, 15, c)}<g transform="translate(340 88) rotate(-90)">${txt(0, 0, valor.length > 9 ? 17 : 21, valor, c.m, `${S} font-weight="700" text-anchor="middle"`)}</g>${txt(296, 140, 11, 'FK 2026', '#b3202c', `${S} font-weight="700" letter-spacing="1" text-anchor="middle"`)}<path d="M276 116c6-14 11-13 9-3 7-10 10-7 9 0 5-5 9-4 13 0 4-7 8-5 11-1" fill="none" stroke="${c.t}" stroke-width="1.1" stroke-linecap="round"/>`
      : `${txt(343, 48, 18, valor, c.t, `${F} font-weight="800" letter-spacing="-.4" text-anchor="end"`)}${sello(300, 100, 15, c)}`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-7 -21 ${W + 14} ${H + 21}" class="bil" aria-hidden="true"><defs><clipPath id="bom"><ellipse cx="${x}" cy="${y}" rx="42" ry="53"/></clipPath><radialGradient id="bqc" cx=".35" cy=".3"><stop stop-color="#f0857a"/><stop offset="1" stop-color="#b3222f"/></radialGradient><clipPath id="boc"><rect x="7" y="7" width="${W - 14}" height="${H - 14}"/></clipPath><linearGradient id="boh" x2="1" y2="1"><stop stop-color="#67808f"/><stop offset=".5" stop-color="#e3eeec"/><stop offset="1" stop-color="#577585"/></linearGradient><radialGradient id="bq1"><stop stop-color="#fff"/><stop offset="1" stop-color="#e2b8e6"/></radialGradient><radialGradient id="bq2"><stop stop-color="#fbeaf8"/><stop offset="1" stop-color="#cf93d8"/></radialGradient><linearGradient id="bod"><stop stop-color="#000" stop-opacity="0"/><stop offset=".48" stop-color="#000" stop-opacity=".13"/><stop offset=".52" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
${detras[1] ? `<g transform="translate(4 -15) rotate(.9 180 86)" ${sombra}>${papel(detras[1], 'bo1')}</g>` : ''}${detras[0] ? `<g transform="translate(-3 -7) rotate(-.8 180 86)" ${sombra}>${papel(detras[0], 'bo2')}</g>` : ''}
<g ${sombra}>${papel(c, 'bo3')}${hilo}<ellipse cx="${x}" cy="${y}" rx="46" ry="57" fill="${c.o}" stroke="${c.m}" stroke-width="2.4"/><path d="${rayos}" stroke="${c.m}" stroke-width=".5" opacity=".6"/><ellipse cx="${x}" cy="${y}" rx="42" ry="53" fill="none" stroke="${c.m}" stroke-width=".7"/><g clip-path="url(#bom)"><g transform="translate(${x} ${y})">${ARTE[c.id](c)}</g></g><ellipse cx="${x}" cy="${y}" rx="42" ry="53" fill="none" stroke="${c.m}" stroke-width="1"/>${letras}<rect x="112" width="14" height="${H}" fill="url(#bod)"/></g></svg>`;
}
/** Un solo billete sin letras, para dibujarlo pequeño dentro de otro dibujo: mide W x H. `id` lo distingue de los demás de la página. */
export function suelto(k, id) {
  const uno = billete(BILLETES[k].desde, false, false).replace(/<svg[^>]*>/, '').replace('</svg>', '').replace(/<g transform="translate\((4 -15|-3 -7)\)[^>]*>[\s\S]*?<\/g>/g, '');
  return `<g>${uno.replace(/id="(\w+)"/g, `id="$1${id}"`).replace(/url\(#(\w+)\)/g, `url(#$1${id})`)}</g>`;
}
