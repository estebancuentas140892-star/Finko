// Bocetos de "Tus datos" tres diseños de "El viaje". No es la app. Uso: node viaje.mjs <salida>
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

const ic = (id, c, cls = '') => ico(id, c).replace('class="ic"', `class="ic ${['i-camara', 'i-micro'].includes(id) ? 'trazo ' : ''}${cls}"`);
const barra = `<div class="barra"><b class="volver">‹</b><span>Tus datos</span><b class="cerrar">×</b></div>`;
const par = con => `<div class="par ${con ? 'dos' : 'una'}"><button>Sin cuenta</button><button>Con cuenta</button></div>`;
const NUBE = 'M52 118C22 118 6 100 8 80c2-18 17-28 33-27C44 27 67 10 94 12c24 2 40 16 45 34 6-6 15-9 25-8 20 2 32 18 30 36 15 2 24 12 23 23-1 13-13 21-30 21Z';
const nube = (con, cls = '') => `<div class="nube ${cls} ${con ? '' : 'no'}"><svg viewBox="0 0 224 122" preserveAspectRatio="none"><path d="${NUBE}"/></svg><div><b>${con ? 'Tu copia' : 'Sin copia'}</b><small>${con ? 'En Brasil' : 'No tienes cuenta'}</small></div></div>`;

// 1. El camino: el recorrido sale del celular y sube por el paisaje
const parada = (cls, i, c, t, s, off) => `<div class="parada ${cls} ${off ? 'no' : ''}">${ic(i, c)}<b>${t}</b><small>${s}</small></div>`;
const via = con => 'M104 560C104 480 60 450 100 390S320 340 300 240' + (con ? ' 120 170 196 70' : '');
const camino = con => barra + `<h1>El viaje de tus datos</h1>${par(con)}
<div class="mapa">
<svg class="via" viewBox="0 0 393 560" preserveAspectRatio="none"><path class="borde" d="${via(con)}"/><path class="pasos" d="${via(con)}"/></svg>
${nube(con, 'arriba')}
${parada('p-der', 'i-camara', 'morado', 'Foto de recibo', 'A Estados Unidos', false)}
${parada('p-izq', 'i-micro', 'rosa', 'Tu voz', 'A Google o Apple', false)}
<img class="tino tv" src="${tino('catalejo')}">
<div class="casa">${ic('p-celular', 'cafe')}<b>Tu celular</b></div></div>`;

// 2. El celular por dentro: lo que se queda adentro y lo que sale
const queda = (i, c, t) => `<div class="cosa">${ic(i, c)}<span>${t}</span></div>`;
const sale = (cls, i, c, t, s) => `<div class="burb ${cls}">${ic(i, c)}<b>${t}</b><small>${s}</small></div>`;
const dentro = con => barra + `<h1>¿Qué sale de tu celular?</h1>${par(con)}
<div class="mapa">${nube(con, 'arriba2')}<div class="flecha">${con ? '▲ ▲ ▲' : ''}</div>
${sale('s-izq', 'i-camara', 'morado', 'Foto', 'Si la lees')}${sale('s-der', 'i-micro', 'rosa', 'Voz', 'Si hablas')}
<div class="cel"><i></i><h3>${con ? 'Nunca van a la copia' : 'Aquí se queda'}</h3>${con ? '' : queda('p-parte-tesoreria', 'cafe', 'Tus cuentas')}${queda('i-lock', 'azul', 'Tu PIN')}${queda('p-parte-apartados', 'verde', 'Las fotos que guardas')}</div></div>`;

// 3. Pasabordo: cada viaje es un tiquete con su destino
const tiq = (cls, i, c, que, donde, cuando, off) => `<div class="tiq ${cls} ${off ? 'no' : ''}"><div class="talon">${ic(i, 'blanco')}<span>${que}</span></div><div class="dest"><small>${off ? 'No viaja' : 'Viaja a'}</small><b>${donde}</b><small>${cuando}</small></div></div>`;
const pasa = con => barra + `<h1>¿A dónde viajan?</h1>${par(con)}
<div class="tiqs">${tiq('t-azul', 'i-cloud', '', 'Tu copia', con ? 'Brasil' : 'Ningún lado', con ? 'Mientras tengas la cuenta' : 'Sin cuenta no hay copia', !con)}
${tiq('t-morado', 'i-camara', '', 'Un recibo', 'Estados Unidos', 'Solo si lees la foto', false)}
${tiq('t-rosa', 'i-micro', '', 'Tu voz', 'Google o Apple', 'Solo si usas Hablar', false)}</div>
<img class="tino tp" src="${tino('asomado')}">
<div class="hoja">${ic('p-celular', 'cafe')}<div><b>Lo demás se queda aquí</b><small>En tu celular</small></div></div>`;

const PANTALLAS = { a1: camino(true), a2: camino(false), b1: dentro(true), b2: dentro(false), c1: pasa(true), c2: pasa(false) };
const T = {
  claro: `--cielo:url(${uri('assets/paisaje/sin-astro-dia.webp', 'image/webp')});--fondo:linear-gradient(#d3e8f2,#eef6e8 55%,#f6e8cc);--pieza:linear-gradient(#fffefb,#fbf2e3);--letra:#0d3327;--barra:linear-gradient(#d5e2fb,#b9cdf5);--barraletra:#102f7c;--sombra:0 6px 12px -4px rgba(92,54,18,.4),inset 0 1px 0 #fff;--cafe:#6b3d12;--azul:#163fb5;--morado:#521c88;--rosa:#8a0f45;--verde:#146c41;--blanco:#fff;--nube:#fff;--via:#e8c48d;--huella:#7a4a17;--cel:#0d3327`,
  oscuro: `--cielo:url(${uri('assets/paisaje/sin-astro-noche.webp', 'image/webp')});--fondo:linear-gradient(#17273c,#14202f);--pieza:linear-gradient(165deg,#5d6975,#434e59);--letra:#f3f7f5;--barra:linear-gradient(#2c4a86,#1d3362);--barraletra:#dce6ff;--sombra:0 7px 13px -4px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.17);--cafe:#f3c094;--azul:#c0d0ff;--morado:#e5bff7;--rosa:#ffbccd;--verde:#a6fca6;--blanco:#fff;--nube:#55647c;--via:#6d5a45;--huella:#ffd667;--cel:#8794a6`,
};
const css = tema => `
@font-face{font-family:Onest;src:url(${uri('assets/fonts/onest-variable.woff2', 'font/woff2')});font-weight:100 900}
:root{${T[tema]}}
*{box-sizing:border-box;margin:0;padding:0;border:0;font:inherit;color:inherit;font-style:normal}
body{font-family:Onest;width:393px;height:812px;overflow:hidden;display:flex;flex-direction:column;color:var(--letra);background:var(--cielo) center bottom/cover}
button{background:none}small{display:block;font-size:13px;line-height:1.3}b{font-weight:800}
.ic{width:40px;height:40px;flex:none;fill:currentColor}.trazo{fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.barra{position:relative;flex:none;height:58px;display:flex;align-items:center;justify-content:center;background:var(--barra);color:var(--barraletra);border-radius:0 0 22px 22px;font-size:17px;font-weight:800;box-shadow:0 4px 8px -4px rgba(0,0,0,.35)}
.volver,.cerrar{position:absolute;top:0;width:58px;height:58px;display:grid;place-items:center;font-size:30px;box-shadow:inset 0 2px 5px rgba(0,0,0,.18);background:rgba(0,0,0,.08)}.volver{left:0;border-radius:0 0 24px 0}.cerrar{right:0;border-radius:0 0 0 24px}
h1{flex:none;text-align:center;font-size:26px;font-weight:800;margin:20px 20px 0}
.par{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:14px 54px 0;flex:none}
.par button{min-height:46px;font-size:15px;font-weight:800;background:var(--pieza);box-shadow:var(--sombra);border-radius:24px 10px 10px 24px}.par button+button{border-radius:10px 24px 24px 10px}
.par.una button:first-child,.par.dos button+button{background:linear-gradient(100deg,#7cc28a,#a9db98);color:#0b3527}
.mapa{flex:1;position:relative;min-height:0}
.nube{position:absolute;display:grid;place-items:center;text-align:center;filter:drop-shadow(0 8px 8px rgba(0,0,0,.22))}.nube svg{position:absolute;inset:0;width:100%;height:100%;fill:var(--nube)}.nube div{position:relative;padding-top:18px}.nube b{font-size:20px}.nube.no{filter:none;opacity:.55}.nube.no svg{fill:none;stroke:var(--letra);stroke-width:2.5;stroke-dasharray:5 7}
.arriba{left:84px;top:14px;width:224px;height:122px}
.via{position:absolute;inset:40px 0 0;width:100%;height:calc(100% - 40px);fill:none;stroke-linecap:round}.borde{stroke:var(--via);stroke-width:34}.pasos{stroke:var(--huella);stroke-width:9;stroke-dasharray:1 24}
.parada{position:absolute;width:150px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:3px;padding:12px 8px 12px;border-radius:75px 75px 24px 24px;background:var(--pieza);box-shadow:var(--sombra);font-size:15px}.parada .ic{width:46px;height:46px}
.p-der{right:14px;top:166px}.p-izq{left:14px;top:290px}
.tv{position:absolute;right:10px;bottom:0;height:204px}
.casa{position:absolute;left:28px;bottom:18px;width:150px;height:126px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border-radius:40px 14px 40px 14px;background:var(--pieza);box-shadow:var(--sombra);font-size:18px}.casa .ic{width:58px;height:58px}
.arriba2{left:64px;top:12px;width:264px;height:136px}
.flecha{position:absolute;top:154px;left:0;right:0;text-align:center;letter-spacing:10px;font-size:18px}
.cel{position:absolute;left:92px;right:92px;bottom:-34px;height:372px;border:9px solid var(--cel);border-radius:42px;background:var(--fondo);box-shadow:0 14px 24px -8px rgba(0,0,0,.45);display:flex;flex-direction:column;align-items:center;padding:12px 10px;gap:16px;text-align:center}
.cel i{width:66px;height:16px;border-radius:9px;background:var(--cel);flex:none}.cel h3{font-size:16px;line-height:1.25;font-weight:800}
.cosa{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:14px;font-weight:700;line-height:1.2}.cosa .ic{width:46px;height:46px}
.burb{position:absolute;width:96px;height:118px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;text-align:center;border-radius:48px;background:var(--pieza);box-shadow:var(--sombra);font-size:15px}.burb small{font-size:12px}
.s-izq{left:8px;top:232px;border-bottom-right-radius:8px}.s-der{right:8px;top:232px;border-bottom-left-radius:8px}
.tiqs{flex:none;display:flex;flex-direction:column;gap:12px;margin:22px 18px 0}
.tiq{height:112px;display:flex;border-radius:22px;filter:drop-shadow(0 6px 7px rgba(0,0,0,.25))}
.talon{width:112px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:#fff;font-size:14px;font-weight:800;border-radius:22px 0 0 22px;-webkit-mask:radial-gradient(11px at 100% 0,#0000 98%,#000) top/100% 51% no-repeat,radial-gradient(11px at 100% 100%,#0000 98%,#000) bottom/100% 51% no-repeat}.talon .ic{width:46px;height:46px}
.tiq .dest{flex:1;display:flex;flex-direction:column;justify-content:center;padding-left:24px;background:${tema === 'claro' ? '#fffaf1' : '#4d5864'};border-radius:0 22px 22px 0;-webkit-mask:radial-gradient(11px at 0 0,#0000 98%,#000) top/100% 51% no-repeat,radial-gradient(11px at 0 100%,#0000 98%,#000) bottom/100% 51% no-repeat}.tiq .dest b{font-size:23px;line-height:1.3}
.t-azul .talon{background:linear-gradient(160deg,#3f63c4,#162d72)}.t-morado .talon{background:linear-gradient(160deg,#9a37a6,#57135f)}.t-rosa .talon{background:linear-gradient(160deg,#c93a6c,#7c1238)}
.tiq.no{opacity:.6}.tiq.no .talon{background:#7c8288}
.tp{align-self:center;height:178px;margin-top:auto;margin-bottom:-26px;position:relative;z-index:1}
.hoja{flex:none;position:relative;z-index:2;min-height:104px;display:flex;align-items:center;justify-content:center;gap:18px;border-radius:34px 34px 0 0;background:var(--pieza);box-shadow:var(--sombra)}.hoja .ic{width:56px;height:56px}.hoja b{font-size:19px}.hoja small{font-size:15px}`;

const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 393, height: 812 }, deviceScaleFactor: 2 })).newPage();
for (const tema of ['claro', 'oscuro']) {
  for (const [n, h] of Object.entries(PANTALLAS)) {
    await p.setContent(`<!doctype html><style>${css(tema)}</style><svg style="display:none">${defs.replaceAll('fill-opacity=".22"', 'fill-opacity=".7"')}</svg>${h}`);
    await p.evaluate(() => document.fonts.ready);
    const sobra = await p.evaluate(() => document.body.scrollHeight - 812);
    if (sobra > 0) console.log('no cabe', n, tema, sobra);
    await p.screenshot({ path: `${salida}/${n}-${tema}.png` });
  }
  const img = n => `<img src="data:image/png;base64,${fs.readFileSync(`${salida}/${n}-${tema}.png`).toString('base64')}">`;
  const hoja = await (await b.newContext({ viewport: { width: 1060, height: 100 }, deviceScaleFactor: 1.5 })).newPage();
  await hoja.setContent(`<style>body{margin:0;padding:20px;background:#d8d2c4;font:800 24px sans-serif;color:#222;display:grid;grid-template-columns:repeat(3,1fr);gap:20px;text-align:center}img{width:100%;display:block;border-radius:22px}div{display:flex;flex-direction:column;gap:14px}</style>` +
    [['a', '1. El camino'], ['b', '2. Por dentro'], ['c', '3. Tiquetes']].map(([k, t]) => `<div><span>${t}</span>${img(k + '1')}${img(k + '2')}</div>`).join(''));
  await hoja.screenshot({ path: `${salida}/viaje-${tema}.jpg`, quality: 88, fullPage: true });
}
await b.close();
