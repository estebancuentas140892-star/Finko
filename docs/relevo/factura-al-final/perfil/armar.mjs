// Uso: node armar.mjs carpeta-de-salida. Las fotos de perfil del chat: dibujos de Tino que ya estan en la app, sin tocarlos, delante de un lugar.
import { createRequire } from 'module';import { readFileSync } from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const RAIZ = new URL('../../../../', import.meta.url).pathname, sal = process.argv[2];
const T = n => 'data:image/webp;base64,' + readFileSync(`${RAIZ}assets/tino/tino-${n}.webp`).toString('base64');
const cielo = (a, b) => `<defs><linearGradient id="c" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="100" height="100" fill="url(#c)"/>`;
/* x, y, w: donde va el dibujo, en una foto de 100 por 100. */
export const FOTOS = {
  penol: { t: 'asomado', x: -23, y: 8, w: 126, fondo: cielo('#5cc0ec', '#d3f0fa') + '<path d="M58 62C58 30 62 10 76 8s22 20 23 54z" fill="#8d9096"/><path d="M70 10c-4 14-6 32-5 52M80 9c2 16 3 32 2 53M91 24c1 12 2 24 2 38" stroke="#6b6f77" stroke-width="2" fill="none"/><path d="M74 16l6 6-7 7 8 7-8 7 8 8-7 9" stroke="#f3f1ea" stroke-width="2.6" fill="none"/><path d="M0 60c14-8 30-6 46-1s36 4 54-2v43H0z" fill="#3f9b57"/><path d="M0 74c20-5 40 3 60 0s28-3 40-1v27H0z" fill="#2f8fc4"/>' },
  // Las gafas son un boceto encima del dibujo, para escoger: el definitivo lo dibuja Astrid.
  gafas: { t: 'asomado', x: -23, y: 8, w: 126, gafas: true, fondo: cielo('#5cc0ec', '#d3f0fa') + '<path d="M58 62C58 30 62 10 76 8s22 20 23 54z" fill="#8d9096"/><path d="M70 10c-4 14-6 32-5 52M80 9c2 16 3 32 2 53M91 24c1 12 2 24 2 38" stroke="#6b6f77" stroke-width="2" fill="none"/><path d="M74 16l6 6-7 7 8 7-8 7 8 8-7 9" stroke="#f3f1ea" stroke-width="2.6" fill="none"/><path d="M0 60c14-8 30-6 46-1s36 4 54-2v43H0z" fill="#3f9b57"/><path d="M0 74c20-5 40 3 60 0s28-3 40-1v27H0z" fill="#2f8fc4"/>' },
  flequillo: { t: 'melena', x: -14, y: 5, w: 150, corte: 'polygon(13.6% 0, 74% 0, 74% 26%, 69.5% 26.5%, 69% 36%, 75% 38%, 75% 100%, 13.6% 100%)', fondo: cielo('#5cc0ec', '#d3f0fa') + '<path d="M58 62C58 30 62 10 76 8s22 20 23 54z" fill="#8d9096"/><path d="M70 10c-4 14-6 32-5 52M80 9c2 16 3 32 2 53M91 24c1 12 2 24 2 38" stroke="#6b6f77" stroke-width="2" fill="none"/><path d="M74 16l6 6-7 7 8 7-8 7 8 8-7 9" stroke="#f3f1ea" stroke-width="2.6" fill="none"/><path d="M0 60c14-8 30-6 46-1s36 4 54-2v43H0z" fill="#3f9b57"/><path d="M0 74c20-5 40 3 60 0s28-3 40-1v27H0z" fill="#2f8fc4"/>' },
  salon: { t: 'melena', x: -18, y: 2, w: 124, fondo: cielo('#ff8fb6', '#ffd9c2') + '<g fill="#fff6d8">' + [[8, 14], [8, 38], [8, 62], [92, 14], [92, 38], [92, 62], [30, 6], [50, 4], [70, 6]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="5"/>`).join('') + '</g>' },
  antojo: { t: 'antojo', x: -17, y: 4, w: 126, fondo: cielo('#ffd45c', '#ffb03a') + '<path d="M0 0h100v16H0z" fill="#fff"/><path d="M0 0h14v20a7 7 0 0 1-14 0zM28 0h14v20a7 7 0 0 1-14 0zM56 0h14v20a7 7 0 0 1-14 0zM84 0h14v20a7 7 0 0 1-14 0z" fill="#d9402f"/>' },
  tinto: { t: 'despertando', x: -24, y: -1, w: 138, fondo: cielo('#ffb27a', '#ffe7b0') + '<circle cx="82" cy="40" r="15" fill="#fff3b8"/><path d="M0 70l26-26 22 22 22-20 30 28v26H0z" fill="#5e9c74"/><path d="M0 84l34-18 30 14 36-14v34H0z" fill="#2f7a53"/>' },
  fiesta: { t: 'festeja', x: -4, y: 6, w: 108, fondo: cielo('#4aa8e8', '#bfe7fb') },
};
/* En la medida del dibujo asomado a 740 de ancho. */
const GAFAS = f => `<svg viewBox="0 0 740 734" style="position:absolute;left:${f.x * 3.12}px;top:${f.y * 3.12}px;width:${f.w * 3.12}px;overflow:visible"><defs><linearGradient id="g" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="#454b57"/><stop offset=".45" stop-color="#14161c"/><stop offset="1" stop-color="#050608"/></linearGradient></defs>
<path d="M340 186L262 168" stroke="#0b0c10" stroke-width="20" stroke-linecap="round"/><path d="M462 196c14-14 34-14 50-3" stroke="#0b0c10" stroke-width="18" fill="none"/>
<path d="M330 172c40-14 100-12 146 2 6 44-4 92-30 118-24 20-72 14-92-10-20-26-28-70-24-110z" fill="url(#g)" stroke="#0b0c10" stroke-width="13" stroke-linejoin="round"/><path d="M503 172c26-12 58-12 78 0 14 34 20 72 14 102-16 16-52 12-68-8-16-24-24-60-24-94z" fill="url(#g)" stroke="#0b0c10" stroke-width="13" stroke-linejoin="round"/>
<path d="M352 192l40-6-34 62c-6-18-8-38-6-56zM408 186l18 1-50 88-10-12zM521 190l24-6-18 48c-4-14-6-28-6-42z" fill="#fff" opacity=".5"/></svg>`;
if (sal) {
  const b = await chromium.launch(), q = await b.newPage({ viewport: { width: 312, height: 312 } });
  for (const [n, f] of Object.entries(FOTOS)) {
    await q.setContent(`<body style="margin:0;width:312px;height:312px;overflow:hidden;position:relative"><svg viewBox="0 0 100 100" width="312" height="312" style="position:absolute">${f.fondo}</svg><img src="${T(f.t)}" style="position:absolute;left:${f.x * 3.12}px;top:${f.y * 3.12}px;width:${f.w * 3.12}px;${f.corte ? `clip-path:${f.corte}` : ''}">${f.gafas ? GAFAS(f) : ''}</body>`);
    await q.waitForTimeout(150); await q.screenshot({ path: `${sal}/foto-${n}.png` });
  }
  await b.close();
}
