/* El Efectivo como un billete de verdad: fondo de líneas finas, dibujo de grabado, hilo de seguridad
   y franja lateral. Es un billete de Finko: no copia ninguno del Banco de la República.
   billete(cual, valor, abierto) devuelve el SVG completo; cerrado, el dibujo sigue detrás de la billetera. */
import { sombrero } from './colombiano.mjs';
export const W = 361, H = 168;
const n = (x) => x.toFixed(1), rad = (g) => (g * Math.PI) / 180;
const TONOS = {
  paisaje: { f: ['#d9ebcb', '#f3efc4', '#bfe0d2'], l: ['#2f8a5c', '#b08a2a', '#1f7f86'], t: '#0a3a2a', m: '#14614a', s: '#dff0dc' },
  sombrero: { f: ['#fbdcb8', '#fbeecb', '#f3c4ac'], l: ['#c2662a', '#b88a1e', '#a83f3a'], t: '#4a1c0c', m: '#8a3a18', s: '#fdeedb' },
  orquidea: { f: ['#e3d5ee', '#f8e3ea', '#cfd6f0'], l: ['#7d4fa6', '#c25a88', '#4f5fae'], t: '#2f1650', m: '#6a3a94', s: '#f4e9f8' },
};
const linea = (pts) => `M${pts.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}`;
/** Dos familias de ondas que se cruzan: la trama de un billete. */
function trama() {
  let d = '';
  for (let k = -4; k < 48; k++) for (const s of [1, -1]) {
    const p = [];
    for (let x = 0; x <= W; x += 6) p.push([x, k * 3.8 + 7 * Math.sin(x / 34 + s * k * 0.16) + 3 * Math.sin(x / 13 + s * 1.4 + k * 0.1)]);
    d += linea(p);
  }
  return d;
}
function roseta(cx, cy, r, a, picos, vueltas) {
  let d = '';
  for (let v = 0; v < vueltas; v++) {
    const p = [];
    for (let g = 0; g <= 360; g += 3) { const q = r + a * Math.sin(rad(g * picos) + (v * 2 * Math.PI) / vueltas); p.push([cx + q * Math.cos(rad(g)), cy + q * Math.sin(rad(g))]); }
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
const F = "font-family=\"Onest,Arial,sans-serif\"", S = "font-family=\"Georgia,'Liberation Serif',serif\"";
const txt = (x, y, s, t, c, o = '') => `<text x="${x}" y="${y}" font-size="${s}" fill="${c}" ${o}>${t}</text>`;
export function billete(cual = 'paisaje', valor = '$80.000', abierto = false) {
  const c = TONOS[cual], id = `b${cual[0]}`, baja = abierto ? 0 : 40;
  const arte = {
    paisaje: `<g clip-path="url(#${id}c)"><circle cx="292" cy="46" r="17" fill="#f6d467"/><path d="${roseta(292, 46, 23, 5, 12, 5)}" stroke="#b08a2a" stroke-width=".5" fill="none"/>${montes(c.t)}${palma(236, 150, 74, 0.9, c.t)}${palma(262, 160, 104, 1.15, c.t)}${palma(296, 156, 82, 1, c.t)}${palma(322, 164, 112, 1.2, c.t)}</g>`,
    sombrero: `<path d="${roseta(272, 84, 58, 11, 14, 7)}${roseta(272, 84, 36, 9, 10, 6)}" stroke="${c.m}" stroke-width=".45" opacity=".6" fill="none"/><ellipse cx="272" cy="84" rx="50" ry="56" fill="${c.s}" stroke="${c.m}" stroke-width="1.4"/><g fill="none" transform="translate(-20 4)">${sombrero(c.t, c.s)}</g>`,
    orquidea: `<path d="${roseta(272, 84, 60, 12, 12, 7)}${roseta(272, 84, 34, 10, 8, 6)}" stroke="${c.m}" stroke-width=".45" opacity=".6" fill="none"/>${orquidea(272, 86, 1.12, c.t)}`,
  }[cual];
  let greca = ''; for (let y = -6; y < H; y += 12) greca += `M346 ${y}l7.500 6-7.500 6 0-3 3.700-3-3.700-3ZM361 ${y}v12l-6-6Z`;
  const X = abierto ? 196 : 212; let hilo = ''; for (let y = 4; y < H; y += 26) hilo += `<rect x="${X}" y="${y}" width="7" height="17" rx="1" fill="url(#${id}h)"/><path d="M${X + 1.500} ${y + 4}h4m-4 4.500h4m-4 4.500h4" stroke="#fff" stroke-width=".9" opacity=".85"/>`;
  const letras = abierto
    ? `${txt(18, 32, 18, 'Efectivo', c.t, `${F} font-weight="700"`)}${txt(18, 49, 14, 'Lo que llevas encima', c.t, F)}${txt(18, 80, 14, 'Tienes', c.t, F)}${txt(17, 114, valor.length > 9 ? 27 : 35, valor, c.t, `${F} font-weight="800" letter-spacing="-1.2"`)}${txt(18, 148, 9.500, 'PESOS COLOMBIANOS', c.m, `${S} font-weight="700" letter-spacing="1.3"`)}`
    : `${txt(62, 27, 17, 'Efectivo', c.t, `${F} font-weight="700"`)}${txt(62, 45, 14, 'Lo que llevas encima', c.t, F)}${txt(337, 38, 18, valor, c.t, `${F} font-weight="800" letter-spacing="-.4" text-anchor="end"`)}<circle cx="34" cy="32" r="13" fill="${c.m}"/><path d="${roseta(34, 32, 17, 3, 12, 4)}" stroke="${c.m}" stroke-width=".7" fill="none"/>${txt(34, 38.500, 18, '$', c.s, `${S} font-weight="700" text-anchor="middle"`)}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" class="bil" aria-hidden="true"><defs><linearGradient id="${id}f">${c.f.map((x, i) => `<stop offset="${i / 2}" stop-color="${x}"/>`).join('')}</linearGradient><linearGradient id="${id}l" gradientUnits="userSpaceOnUse" x2="${W}">${c.l.map((x, i) => `<stop offset="${i / 2}" stop-color="${x}"/>`).join('')}</linearGradient><linearGradient id="${id}h" x2="1" y2="1"><stop stop-color="#5f7f8c"/><stop offset=".5" stop-color="#c9dcd8"/><stop offset="1" stop-color="#4d6f7a"/></linearGradient><radialGradient id="bq1"><stop stop-color="#fff"/><stop offset="1" stop-color="#e2b8e6"/></radialGradient><radialGradient id="bq2"><stop stop-color="#fbeaf8"/><stop offset="1" stop-color="#cf93d8"/></radialGradient><linearGradient id="${id}v"><stop offset=".02" stop-color="#000"/><stop offset=".3" stop-color="#fff"/></linearGradient><mask id="${id}m" maskUnits="userSpaceOnUse" x="158" y="-60" width="203" height="260"><rect x="158" y="-60" width="203" height="260" fill="url(#${id}v)"/></mask><clipPath id="${id}c"><rect x="158" width="188" height="${H}"/></clipPath></defs>
<rect width="${W}" height="${H}" fill="url(#${id}f)"/><path d="${trama()}" fill="none" stroke="url(#${id}l)" stroke-width=".5" opacity=".42"/><path d="${roseta(100, 84 + baja, 52, 14, 9, 7)}" fill="none" stroke="${c.m}" stroke-width=".5" opacity=".3"/>
<g transform="translate(0 ${baja})" ${cual === 'paisaje' ? `mask="url(#${id}m)"` : ''}>${arte}</g>
<rect x="345" width="16" height="${H}" fill="${c.s}"/><path d="${greca}" fill="${c.m}"/><path d="M345 0V${H}" stroke="${c.m}" stroke-width="1"/>${hilo}${letras}</svg>`;
}
