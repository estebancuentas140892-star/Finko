// Bocetos de "Tus datos" hechos con las formas ya aprobadas. No es la app. Uso: node armar.mjs <salida>
import { createRequire } from 'node:module';
import fs from 'node:fs';
const raiz = new URL('../../../', import.meta.url);
const { chromium } = createRequire(raiz)('playwright');
const salida = process.argv[2] || '/tmp/idt';
fs.mkdirSync(salida, { recursive: true });
const leer = p => fs.readFileSync(new URL(p, raiz));
const uri = (p, tipo) => `data:${tipo};base64,${leer(p).toString('base64')}`;
const defs = [...leer('index.html').toString().matchAll(/<symbol [\s\S]*?<\/symbol>|<defs>[\s\S]*?<\/defs>/g)].map(m => m[0]).join('');
const tino = n => uri(`assets/tino/tino-${n}.webp`, 'image/webp');
const ico = (id, c) => `<svg class="ic" style="color:var(--${c})"><use href="#${id}"/></svg>`;

// [ícono, color, corto, pregunta]
const P = [
  ['p-celular', 'cafe', 'Dónde se guardan', '¿Dónde se guardan?'],
  ['p-parte-copia', 'morado', 'Qué sale', '¿Qué sale de mi celular?'],
  ['i-users', 'azul', 'Quién los ve', '¿Quién los ve?'],
  ['p-familia', 'rosa', 'Mis hijos', '¿Y mis hijos?'],
  ['p-servicio-domestico', 'turquesa', 'Borrarlos', '¿Cómo los borro?'],
  ['p-seguros', 'verde', 'Mis derechos', '¿Qué derechos tengo?'],
];
const volver = `<b class="volver">‹</b>`;
const titulo = (a, b) => `<header><p>${a}</p><h1>${b}</h1></header>`;
const franja = `<footer>${ico('p-parte-analisis', 'letra')}<span>Ver las 10 preguntas</span><b>›</b></footer>`;
const lineas = [['p-celular', 'cafe', 'Sin cuenta', 'Solo en tu celular'], ['p-parte-copia', 'azul', 'Con cuenta', 'También en la nube, en Brasil'], ['i-lock', 'verde', 'Tu PIN y tus fotos', 'No van a la nube']];
const respuesta = `<ul>${lineas.map(([i, c, a, b]) => `<li>${ico(i, c)}<span><b>${a}</b>${b}</span></li>`).join('')}</ul>`;

// A: como "Anota dónde está tu dinero"
const a1 = volver + titulo('Tus datos son tuyos', '¿Qué quieres saber?') + `<img class="tino ta" src="@@libreta">
<main class="hoja"><div class="rejilla">${P.map(([i, c, t]) => `<button>${ico(i, c)}<span>${t}</span></button>`).join('')}</div></main>${franja}`;
const a2 = volver + titulo('Tus datos', '¿Dónde se guardan?') + `<img class="tino ta2" src="@@escribe">
<main class="hoja resp">${respuesta}<button class="seguir">Otra pregunta</button></main>`;

// B: como "Otro lugar", una pregunta al frente
const tarjeta = n => `<div class="tarj t-${P[n][1]}">${ico(P[n][0], 'blanco')}<h2>${P[n][3]}</h2><button>Ver respuesta</button></div>`;
const fila = sel => `<div class="fila">${P.slice(0, 4).map(([i, c, t], n) => `<button class="${n === sel ? 'sel' : ''}">${ico(i, c)}<span>${t.replace('Dónde se guardan', 'Dónde')}</span></button>`).join('')}</div>`;
const b1 = volver + titulo('Tus datos son tuyos', '¿Qué quieres saber?') + `<img class="tino tb" src="${tino('asomado')}">
<main class="hoja carru"><div class="pista"><div class="lado izq t-verde">${ico('p-seguros', 'blanco')}</div>${tarjeta(0)}<div class="lado der t-morado">${ico('p-parte-copia', 'blanco')}</div></div>${fila(0)}</main>${franja}`;
const b2 = volver + titulo('Tus datos', 'Te lo respondo') + `<img class="tino tb" src="${tino('explica')}">
<main class="hoja carru"><div class="abierta"><div class="cabeza t-cafe">${ico('p-celular', 'blanco')}<h2>¿Dónde se guardan?</h2></div>${respuesta}</div>${fila(0)}</main>${franja}`;

// C: como "¿Qué quieres anotar?", casillas con curvas y puntas
const casillas = `<div class="casillas">${P.map(([i, c, t], n) => `<button class="t-${c} k${n}">${ico(i, 'blanco')}<span>${t}</span></button>`).join('')}</div>`;
const c1 = volver + titulo('Tus datos son tuyos', '¿Qué quieres saber?') + `<div class="aire"></div><img class="tino tc" src="${tino('asomado')}">
<main class="hoja sola">${casillas}</main>${franja}`;
const c2 = volver + titulo('Tus datos', '¿Dónde se guardan?') + `<img class="tino ta2" src="${tino('explica')}">
<main class="hoja resp">${respuesta}<div class="par"><button class="noche">Otra pregunta</button><button class="seguir">Entendido</button></div></main>`;

const PANTALLAS = { a1, a2, b1, b2, c1, c2 };
const T = {
  claro: `--cielo:url(${uri('assets/paisaje/sin-astro-dia.webp', 'image/webp')});--hoja:#f2e2c6;--franja:#e7cca5;--letra:#0d3327;--saludo:#1c6a4a;--tec:linear-gradient(#fffefb,#f6ead7);--sombra:0 6px 12px -4px rgba(92,54,18,.4),inset 0 1px 0 #fff;--cafe:#6b3d12;--azul:#163fb5;--morado:#521c88;--turquesa:#00605f;--rosa:#8a0f45;--verde:#146c41`,
  oscuro: `--cielo:url(${uri('assets/paisaje/sin-astro-noche.webp', 'image/webp')});--hoja:#2a4263;--franja:#121f33;--letra:#f3f7f5;--saludo:#ffd667;--tec:linear-gradient(#3b567d,#314a6d);--sombra:0 8px 14px -4px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.16);--cafe:#f3c094;--azul:#c0d0ff;--morado:#e5bff7;--turquesa:#79f3e2;--rosa:#ffbccd;--verde:#a6fca6`,
};
const css = tema => `
@font-face{font-family:Onest;src:url(${uri('assets/fonts/onest-variable.woff2', 'font/woff2')});font-weight:100 900}
:root{${T[tema]};--blanco:#fff}
*{box-sizing:border-box;margin:0;padding:0;border:0;font:inherit;color:inherit;list-style:none}
body{font-family:Onest;width:393px;height:852px;overflow:hidden;display:flex;flex-direction:column;color:var(--letra);background:var(--cielo) center/cover;position:relative}
.volver{position:absolute;top:0;left:0;width:64px;height:62px;border-radius:0 0 26px 0;background:var(--hoja);display:grid;place-items:center;font-size:32px;font-weight:800;box-shadow:var(--sombra)}
header{text-align:center;padding:76px 24px 0;flex:none}header p{font-size:18px;font-weight:700;color:var(--saludo)}header h1{font-size:28px;font-weight:800;line-height:1.15;margin-top:4px}
.tino{align-self:center;flex:none;position:relative;z-index:1;margin-top:auto;object-fit:contain;object-position:bottom}
.ta{height:320px;margin-bottom:-26px}.ta2{height:330px;margin-bottom:-26px}.tb{height:206px;margin-bottom:-30px}.tc{height:290px;margin-bottom:-34px;z-index:3;margin-top:0}
.aire{margin-top:auto}
.hoja{position:relative;z-index:2;flex:none;border-radius:34px 34px 0 0;background:var(--hoja);box-shadow:0 -10px 18px -10px rgba(0,0,0,.35);padding:24px 18px 22px}
.ic{width:48px;height:48px;flex:none;fill:currentColor}
button{background:none;cursor:pointer}
.rejilla{display:grid;grid-template-columns:repeat(3,1fr);gap:22px 6px;padding:8px 0}
.rejilla button{display:flex;flex-direction:column;align-items:center;gap:8px;font-size:14px;font-weight:650;line-height:1.2;text-align:center}.rejilla .ic{width:58px;height:58px}
.rejilla span{min-height:34px}
footer{position:relative;z-index:4;flex:none;height:86px;background:var(--franja);display:flex;align-items:center;justify-content:center;gap:12px;font-size:17px;font-weight:750;box-shadow:0 -6px 12px -8px rgba(0,0,0,.35)}footer .ic{width:30px;height:30px}
ul{display:flex;flex-direction:column;gap:20px}li{display:flex;gap:18px;align-items:center;font-size:17px;line-height:1.35}li span{display:flex;flex-direction:column}li b{font-weight:800}li .ic{width:44px;height:44px}
.resp{padding:32px 26px 26px;display:flex;flex-direction:column;gap:30px}
.seguir,.noche{min-height:60px;border-radius:30px;font-size:18px;font-weight:800;background:linear-gradient(100deg,#7cc28a,#a9db98);color:#0b3527;box-shadow:var(--sombra)}
.par{display:grid;grid-template-columns:1fr 1.15fr;gap:8px}.noche{background:linear-gradient(#2c4a78,#1b3054);color:#fff;border-radius:30px 12px 12px 30px}.par .seguir{border-radius:12px 30px 30px 12px}
.t-cafe{background:linear-gradient(160deg,#a8541c,#6e2f0c)}.t-morado{background:linear-gradient(160deg,#9a37a6,#57135f)}.t-azul{background:linear-gradient(160deg,#3f63c4,#162d72)}.t-rosa{background:linear-gradient(160deg,#c93a6c,#7c1238)}.t-turquesa{background:linear-gradient(160deg,#128b88,#064a4c)}.t-verde{background:linear-gradient(160deg,#23945c,#0a5232)}
.carru{padding:22px 0 16px}
.pista{display:flex;align-items:center;justify-content:center;gap:16px;height:262px}
.tarj{flex:none;width:236px;height:260px;border-radius:30px;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;box-shadow:0 14px 22px -8px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.35)}
.tarj .ic{width:88px;height:88px}.tarj h2{font-size:21px;font-weight:800;text-align:center;line-height:1.2;padding:0 18px}.tarj button{background:rgba(255,255,255,.2);border-radius:18px;padding:10px 22px;font-size:15px;font-weight:700}
.lado{flex:none;width:90px;height:180px;display:grid;place-items:center;border-radius:22px;opacity:.92}.lado.izq{margin-left:-46px}.lado.der{margin-right:-46px}
.fila{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:18px 12px 0}
.fila button{display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 2px;border-radius:20px;font-size:13px;font-weight:700}.fila .ic{width:38px;height:38px}.fila .sel{background:var(--tec);box-shadow:var(--sombra)}
.abierta{margin:0 18px;height:262px;border-radius:30px;background:var(--tec);box-shadow:var(--sombra);overflow:hidden}
.cabeza{color:#fff;display:flex;align-items:center;gap:14px;padding:14px 20px}.cabeza h2{font-size:19px;font-weight:800}.cabeza .ic{width:36px;height:36px}
.abierta ul{padding:18px 20px;gap:14px}.abierta li{font-size:15px}.abierta li .ic{width:32px;height:32px}
.sola{padding:16px 14px 18px}
.casillas{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.casillas button{height:106px;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;font-size:15px;font-weight:750;border-radius:14px;box-shadow:var(--sombra)}.casillas .ic{width:46px;height:46px}
.casillas .k0{border-radius:32px 14px 32px 14px}.casillas .k1{border-radius:14px 32px 14px 32px}.casillas .k2{border-radius:32px 14px 14px 32px}.casillas .k3{border-radius:14px 32px 32px 14px}.casillas .k4{border-radius:14px 32px 14px 32px}.casillas .k5{border-radius:32px 14px 32px 14px}`;

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
for (const tema of ['claro', 'oscuro']) {
  for (const [n, h] of Object.entries(PANTALLAS)) {
    await p.setContent(`<!doctype html><style>${css(tema)}</style><svg style="display:none">${defs}</svg>${h.replace(/@@(\w+)/g, (_, n) => tino(n + (tema === 'claro' ? '-dia' : '-noche')))}`);
    await p.evaluate(() => document.fonts.ready);
    const sobra = await p.evaluate(() => document.body.scrollHeight - 852);
    if (sobra > 0) console.log('no cabe', n, tema, sobra);
    await p.screenshot({ path: `${salida}/${n}-${tema}.png` });
  }
  const img = n => `<img src="data:image/png;base64,${fs.readFileSync(`${salida}/${n}-${tema}.png`).toString('base64')}">`;
  const hoja = await (await b.newContext({ viewport: { width: 1060, height: 100 }, deviceScaleFactor: 1.5 })).newPage();
  await hoja.setContent(`<style>body{margin:0;padding:20px;background:#d8d2c4;font:800 24px sans-serif;color:#222;display:grid;grid-template-columns:repeat(3,1fr);gap:20px;text-align:center}img{width:100%;display:block;border-radius:22px}div{display:flex;flex-direction:column;gap:14px}</style>` +
    [['a', 'A (recomendada)'], ['b', 'B'], ['c', 'C']].map(([k, t]) => `<div><span>${t}</span>${img(k + '1')}${img(k + '2')}</div>`).join(''));
  await hoja.screenshot({ path: `${salida}/tus-datos-${tema}.jpg`, quality: 88, fullPage: true });
}
await b.close();
