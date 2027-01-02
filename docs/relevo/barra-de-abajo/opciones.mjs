/* Cuatro formas nuevas de la barra de abajo, para comparar con la moneda. Se pintan sobre la app.
   node docs/relevo/barra-de-abajo/opciones.mjs <carpeta>
   T=320x568 tamano, N=principiante nivel, R=dash,gast rutas, V=arco,ranura opciones, TEMA=light, L=130 letra
   Deja <opcion>-<ruta>-<tema>.jpg, y <opcion>-toca-<tema>.jpg con el + apretado. */
import { chromium } from '@playwright/test';
import { mkdir, readFile } from 'node:fs/promises';
import { asentar, ESCENARIO, HOY, levantarServidor, TELEFONO } from '../../../scripts/capturas.mjs';
import { sembrar } from '../../../tests/e2e/helpers/estado.js';

const sale = process.argv[2];
const [W, H] = (process.env.T ?? '393x852').split('x').map(Number);
const M = W / 2, SUBE = 40, ALTO = 94;
const COLOR = {
  light: { a: '#fffbf3', b: '#fdf3e2', c: '#e9d2ad', lengua: ['#fffaf0', '#efdcbc'], mancha: '#7a4a26', sombra: 'drop-shadow(0 -3px 7px rgba(92,54,18,.5))', ranura: '#3b2208', labio: '#fff' },
  dark: { a: '#44668a', b: '#395978', c: '#17273e', lengua: ['#4c6f94', '#223a57'], mancha: '#101d30', sombra: 'drop-shadow(0 -3px 7px rgba(0,4,8,.8))', ranura: '#050b14', labio: '#7d9cba' },
};
const uri = (s) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
/* El dibujo mide el alto de la barra y 40 px mas arriba, para lo que sobresale. */
const lamina = (k, camino, encima = '') => uri(`<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${ALTO + SUBE}' viewBox='0 -${SUBE} ${W} ${ALTO + SUBE}'><defs><linearGradient id='g' gradientUnits='userSpaceOnUse' x1='0' y1='0' x2='0' y2='${ALTO}'><stop offset='0' stop-color='${k.a}'/><stop offset='.14' stop-color='${k.b}'/><stop offset='1' stop-color='${k.c}'/></linearGradient><linearGradient id='l' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='${k.lengua[0]}'/><stop offset='1' stop-color='${k.lengua[1]}'/></linearGradient><filter id='s' x='-30%' y='-30%' width='160%' height='170%'><feDropShadow dx='0' dy='3' stdDeviation='3' flood-color='#1a0c00' flood-opacity='.5'/></filter></defs><path d='${camino}V${ALTO}H0Z' fill='url(#g)'/>${encima}</svg>`);

const CURVA = `M0 26Q0 0 26 0H${W - 26}Q${W} 0 ${W} 26`;
const arco = `M0 26Q0 0 26 0H${M - 84}C${M - 56} 0 ${M - 46} -27 ${M} -27C${M + 46} -27 ${M + 56} 0 ${M + 84} 0H${W - 26}Q${W} 0 ${W} 26`;
/* La tapa del carriel: redonda abajo, con piel de vaca. */
const tapa = (x, y) => `M${M - x} 0H${M + x}V${y - x}A${x} ${x} 0 0 1 ${M - x} ${y - x}Z`;
const lengua = (k) => `<clipPath id='t'><path d='${tapa(47, 88)}'/></clipPath><path d='${tapa(47, 88)}' fill='url(#l)' filter='url(#s)'/><g clip-path='url(#t)' fill='${k.mancha}'><path d='M${M - 50} -2h30c5 9-4 13-11 13s-5 12-19 13zM${M + 50} 30c-10-3-17 5-14 13s-5 11-1 18s15 0 15-8zM${M - 30} 66c8-5 13 2 20 4s6 12 0 20l-30-8c-2-8 4-12 10-16z'/></g>`;

const S = 'html body:not(.kid) .sidebar', G = `${S} .nav-group:first-child > [role="group"]`;
const AQUI = `${S} .nav-item:is(.active, [aria-current="page"], .nav-item--bloque-activo)`, FAB = `${S} .nav-item__fab`, MAS = `${S} .nav-item--registrar`;
const forma = (k, img) => `${S}::after{display:none!important}${S}::before{inset:-${SUBE}px 0 0!important;background:${img} 0 0 no-repeat!important;filter:${k.sombra}!important}${S} .sidebar__nav::before{display:none!important}`;
const SIEMPRE = `${MAS}{position:relative}${MAS} .nav-item__label{display:block!important;visibility:visible!important;opacity:1!important;color:var(--fk-barra-letra)}`;
const abajo = (y) => `${MAS} .nav-item__label{position:absolute!important;left:0;right:0;top:${y}px;text-align:center}`;
const chico = W < 360;
const R = chico ? 96 : 108;
const OPCIONES = {
  moneda: () => '',
  /* 1. Una sola pieza que sube y abraza la moneda por arriba. */
  arco: (k) => forma(k, lamina(k, arco)) + `${S},body.con-nombre-registrar .sidebar{--barra-moneda:66px!important;--barra-hueco:84px!important}${FAB}{margin-top:-22px!important}${SIEMPRE}${abajo(56)}`,
  /* 2. Una alcancia: la moneda va entrando por la ranura. */
  ranura: (k) => forma(k, lamina(k, CURVA, `<rect x='${M - 44}' y='33' width='88' height='9' rx='4.5' fill='${k.ranura}'/><rect x='${M - 41}' y='41.6' width='82' height='1.8' rx='.9' fill='${k.labio}' opacity='.75'/>`))
    + `${S},body.con-nombre-registrar .sidebar{--barra-moneda:80px!important;--barra-hueco:92px!important}${MAS}{overflow:visible}${FAB}{margin-top:-28px!important;clip-path:inset(-14px -14px 13px -14px)!important;box-shadow:inset 0 2px 1px #fff8dc,0 0 0 2px #a86f14,0 -2px 8px 2px rgba(40,20,0,.35)!important}${FAB} .icon{--fk-icon-size:34px!important;translate:0 -8px}${MAS}:active .nav-item__fab{transform:translateY(16px)!important;clip-path:inset(-14px -14px 29px -14px)!important}${SIEMPRE}${abajo(56)}`,
  /* 3. El broche del carriel de Tino. */
  broche: (k) => forma(k, lamina(k, CURVA, lengua(k))) + `${S},body.con-nombre-registrar .sidebar{--barra-moneda:62px!important;--barra-hueco:${chico ? 96 : 104}px!important}${FAB}{margin-top:10px!important}${MAS} .nav-item__label{display:none!important}`,
  /* 4. Un sol que sale: la moneda grande, con su palabra adentro. */
  sol: (k) => forma(k, lamina(k, CURVA)) + `${MAS}{position:relative}${S}{overflow:visible}${S},body.con-nombre-registrar .sidebar{--barra-moneda:${R}px!important;--barra-hueco:${R + 2}px!important}${FAB}{margin-top:-14px!important;flex:none}${G}{height:94px;clip-path:inset(-40px 0 0 0)}${S}{padding-bottom:0!important}${S} .nav-item:not(.nav-item--registrar){padding-bottom:12px!important}${FAB} .icon{--fk-icon-size:42px!important;translate:0 -15px}${MAS} .nav-item__label{display:block!important;position:absolute!important;left:0;right:0;top:54px;text-align:center;color:#4a2c02!important;font-weight:800;z-index:1;transition:transform .12s}${MAS}:active .nav-item__label{transform:translateY(3px)}`,
};
const pide = (v, todo) => (v ? v.split(',') : todo);
const rutas = pide(process.env.R, ['dash', 'gast', 'fondo', 'mas', 'toca']);
await mkdir(sale, { recursive: true });
const servidor = await levantarServidor(), nav = await chromium.launch({ executablePath: process.env.CHROMIUM });
const base = await readFile(new URL('./barra.css', import.meta.url), 'utf8');
try {
  await Promise.all(pide(process.env.TEMA, ['light', 'dark']).map(async (tema) => {
    const c = await nav.newContext({ ...TELEFONO, baseURL: servidor.url, viewport: { width: W, height: H }, deviceScaleFactor: +(process.env.DPR ?? 2), colorScheme: tema, serviceWorkers: 'block' });
    await c.addInitScript((t) => localStorage.setItem('fk_theme', t), tema);
    const p = await c.newPage();
    await p.clock.setFixedTime(HOY);
    await sembrar(p, { ...ESCENARIO, config: { ...ESCENARIO.config, nivel: process.env.N ?? 'intermedio' } });
    for (const ruta of rutas) {
      await p.goto(`/#${ruta === 'toca' ? 'dash' : ruta}`);
      await p.locator('.sidebar .nav-item').first().waitFor();
      await p.evaluate(() => scrollTo(0, 0));
      await asentar(p);
      if (!await p.locator('style[data-barra]').count()) await p.evaluate((css) => { const s = document.createElement('style'); s.dataset.barra = ''; s.textContent = css; document.head.append(s); }, base + (process.env.L ? `html{font-size:${process.env.L}%!important}` : ''));
      if (ruta === 'toca') {
        await p.evaluate(() => { const b = document.querySelector('.nav-item--registrar'); b.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); }, true); });
      }
      for (const o of pide(process.env.V, Object.keys(OPCIONES))) {
        if (o !== 'moneda') await p.evaluate(() => { document.querySelector('.nav-item--registrar .nav-item__label').hidden = false; });
        const h = await p.addStyleTag({ content: OPCIONES[o](COLOR[tema]) || '/**/' });
        await p.waitForTimeout(200);
        if (ruta === 'toca') { await p.mouse.move(W / 2, H - 70); await p.mouse.down(); await p.waitForTimeout(250); }
        await p.screenshot({ path: `${sale}/${o}-${ruta}-${tema}.jpg`, type: 'jpeg', quality: 86 });
        if (ruta === 'toca') await p.mouse.up();
        await h.evaluate((e) => e.remove());
      }
    }
    await c.close();
  }));
} finally { await nav.close(); servidor.cerrar(); }
