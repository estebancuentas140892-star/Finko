// Bocetos de "Tus datos" tres aspectos del primer "El viaje", el que prefirió. No es la app. Uso: node viaje-aspecto.mjs <salida>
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

const titulo = `<h1>¿Hasta dónde llegan?</h1>`;
const va = (con) => [['i-cloud', 'azul', 'Copia', con ? 'En Brasil' : 'No hay', con], ['i-camara', 'morado', 'Foto de recibo', 'Solo si la lees', true], ['i-micro', 'rosa', 'Tu voz', 'Solo si hablas', true]];
const huellas = (si, c) => `<div class="sube ${si ? '' : 'no'}" style="--c:var(--${c})"><i></i><i></i><i></i></div>`;

// A. Color: cada destino con su color, y puntos del mismo color que suben desde el celular
const a = con => barra + titulo + par(con) + `<div class="tres">${va(con).map(([i, c, t, s, si]) => `<div class="col"><div class="torre t-${c} ${si ? '' : 'no'}">${ic(i, '', '')}<b>${t}</b><small>${s}</small></div>${huellas(si, c)}</div>`).join('')}</div>
<div class="aire"></div><img class="tino ta" src="${tino('asomado')}"><div class="base cobre">${ic('p-celular', '')}<div><b>Tu celular</b><small>${con ? 'Aquí vive y se copia' : 'Aquí vive todo'}</small></div></div>`;

// B. Cielo: los destinos flotan a distinta altura, la copia es una nube de verdad
const globo = (cls, i, c, t, s) => `<div class="globo ${cls}">${ic(i, c)}<b>${t}</b><small>${s}</small></div>`;
const b_ = con => barra + titulo + par(con) + `<div class="cieloB">${nube(con, 'nb')}${globo('g-izq', 'i-camara', 'morado', 'Foto', 'Si la lees')}${globo('g-der', 'i-micro', 'rosa', 'Tu voz', 'Si hablas')}
<img class="tino tbb" src="${tino('catalejo')}"></div><div class="franja">${ic('p-celular', 'cafe')}<div><b>Tu celular</b><small>${con ? 'Aquí vive y se copia' : 'Aquí vive todo'}</small></div></div>`;

// C. Una sola pieza: los destinos unidos y, abajo, la hoja de Finko con Tino detrás
const c_ = con => barra + titulo + par(con) + `<div class="unidas">${va(con).map(([i, c, t, s, si]) => `<div class="fila ${si ? '' : 'no'}">${ic(i, c)}<span><b>${t}</b><small>${s}</small></span><em class="t-${c}">${si ? 'Sale' : 'No sale'}</em></div>`).join('')}</div>
<div class="aire"></div><img class="tino tcc" src="${tino(con ? 'explica' : 'tranquilo')}"><div class="base hojaC">${ic('p-celular', 'cafe')}<div><b>Tu celular</b><small>${con ? 'Aquí vive y se copia' : 'Aquí vive todo'}</small></div></div>`;

const PANTALLAS = { a1: a(false), a2: a(true), b1: b_(false), b2: b_(true), c1: c_(false), c2: c_(true) };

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
.nube{position:absolute;display:grid;place-items:center;text-align:center;filter:drop-shadow(0 8px 8px rgba(0,0,0,.22))}.nube svg{position:absolute;inset:0;width:100%;height:100%;fill:var(--nube)}.nube div{position:relative;padding-top:18px}.nube b{font-size:20px}.nube.no{filter:none;opacity:.55}.nube.no svg{fill:none;stroke:var(--letra);stroke-width:2.5;stroke-dasharray:5 7}
.aire{flex:1}.tino{align-self:center;position:relative;flex:none}.tbb{position:absolute!important}
.t-azul{background:linear-gradient(165deg,#4a72d4,#1a3272)}.t-morado{background:linear-gradient(165deg,#a43fb0,#57135f)}.t-rosa{background:linear-gradient(165deg,#d24274,#7c1238)}
.tres{flex:none;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:20px 16px 0}.col{display:flex;flex-direction:column;align-items:center}
.torre{width:100%;height:178px;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;padding:8px;font-size:14px;line-height:1.2;border-radius:60px 60px 16px 16px;box-shadow:var(--sombra)}.torre .ic{width:52px;height:52px}
.torre.no{background:var(--pieza);color:var(--letra);opacity:.5}
.sube{height:74px;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly}.sube i{display:block;border-radius:50%;background:var(--c);width:9px;height:9px}.sube i:first-child{width:15px;height:15px}.sube i:nth-child(2){width:12px;height:12px}.sube.no{visibility:hidden}
.ta{height:216px;margin-bottom:-36px;z-index:1}
.base{position:relative;z-index:2;flex:none;min-height:128px;display:flex;align-items:center;justify-content:center;gap:22px;border-radius:40px 40px 0 0;box-shadow:var(--sombra)}.base .ic{width:66px;height:66px}.base b{font-size:23px}.base small{font-size:16px}
.cobre{background:linear-gradient(170deg,#a9571f,#6a2e0d);color:#fff}
.cieloB{flex:1;position:relative;min-height:0}
.nb{left:66px;top:18px;width:262px;height:148px}
.globo{position:absolute;width:128px;height:128px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;text-align:center;background:var(--pieza);box-shadow:var(--sombra);font-size:16px}.globo .ic{width:44px;height:44px}
.g-izq{left:20px;top:184px}.g-der{right:20px;top:184px}
.tbb{position:absolute;left:110px;bottom:-4px;height:206px}
.franja{flex:none;position:relative;z-index:2;min-height:112px;display:flex;align-items:center;justify-content:center;gap:20px;background:var(--pieza);border-radius:36px 36px 0 0;box-shadow:var(--sombra)}.franja .ic{width:60px;height:60px}.franja b{font-size:22px}.franja small{font-size:16px}
.unidas{flex:none;display:flex;flex-direction:column;gap:5px;margin:20px 18px 0}
.fila{display:flex;align-items:center;gap:16px;min-height:86px;padding:8px 14px 8px 20px;background:var(--pieza);box-shadow:var(--sombra);border-radius:12px;font-size:17px}.fila:first-child{border-radius:38px 38px 12px 12px}.fila:last-child{border-radius:12px 12px 38px 38px}.fila .ic{width:46px;height:46px}.fila span{flex:1}.fila em{width:76px;min-height:36px;display:grid;place-items:center;border-radius:18px;color:#fff;font-size:13px;font-weight:800}
.fila.no .ic,.fila.no span{opacity:.5}.fila.no em{background:transparent;color:var(--letra);box-shadow:inset 0 2px 6px rgba(0,0,0,.22)}
.tcc{height:232px;margin-bottom:-26px;z-index:1}
.hojaC{background:var(--pieza)}`;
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
    [['a', 'A. Color (recomendada)'], ['b', 'B. Cielo'], ['c', 'C. Una sola pieza']].map(([k, t]) => `<div><span>${t}</span>${img(k + '1')}${img(k + '2')}</div>`).join(''));
  await hoja.screenshot({ path: `${salida}/aspecto-${tema}.jpg`, quality: 88, fullPage: true });
}
await b.close();
