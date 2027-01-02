// Bocetos de "Tus datos" tres ideas distintas (sin chat). No es la app. Uso: node ideas.mjs <salida>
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

const ic = (id, c) => ico(id, c).replace('class="ic"', ['i-camara', 'i-micro'].includes(id) ? 'class="ic trazo"' : 'class="ic"');
const barra = `<div class="barra"><b class="volver">‹</b><span>Tus datos</span><b class="cerrar">×</b></div>`;

// A. El viaje de tus datos: se cambia entre sin y con cuenta y se ve a dónde llega cada cosa
const dest = (i, c, t, s, va) => `<div class="dest ${va ? 'va' : 'no'}"><em>${va ? '▲' : ''}</em>${ic(i, c)}<b>${t}</b><small>${s}</small></div>`;
const viaje = con => barra + `<h1>¿Hasta dónde llegan?</h1><div class="par ${con ? 'dos' : 'una'}"><button>Sin cuenta</button><button>Con cuenta</button></div>
<div class="cielo"><div class="destinos">${dest('i-cloud', 'azul', 'Copia', con ? 'En Brasil' : 'No hay', con)}${dest('i-camara', 'morado', 'Foto de recibo', 'Solo si la lees', true)}${dest('i-micro', 'rosa', 'Tu voz', 'Solo si hablas', true)}</div>
<img class="tino ta" src="${tino('asomado')}"></div>
<div class="fono">${ico('p-celular', 'cafe')}<div><b>Tu celular</b><small>${con ? 'Aquí vive y se copia' : 'Aquí vive todo'}</small></div></div>`;

// B. Tú mandas: la privacidad son los botones, no el texto
const tecla = (k, i, c, t, s) => `<button class="tec ${k}">${ic(i, c)}<b>${t}</b><small>${s}</small></button>`;
const mando = barra + `<h1>Tú mandas aquí</h1><div class="aire"></div><img class="tino tb" src="${tino('explica')}">
<div class="hoja"><div class="rej">${tecla('k0', 'p-parte-copia', 'verde', 'Descargar', 'Tu respaldo')}${tecla('k1', 'i-lock', 'azul', 'Poner PIN', 'Para abrir Finko')}${tecla('k2', 'p-celular', 'rojo', 'Borrar aquí', 'Este celular')}${tecla('k3', 'i-cloud', 'rojo', 'Borrar copia', 'La de la nube')}</div><button class="ancho">${ico('p-parte-analisis', 'letra')}<span>Leer todo el detalle</span></button></div>`;
const confirma = barra + `<h1>Borrar la copia</h1><div class="aire"></div><img class="tino tb" src="${tino('pensando')}">
<div class="hoja"><div class="queda"><div class="se">${ic('i-cloud', 'rojo')}<b>Se borra</b><small>La copia en la nube</small></div><div class="no">${ico('p-celular', 'verde')}<b>Se queda</b><small>Lo de tu celular</small></div></div><div class="dos"><button class="no">Cancelar</button><button class="si">Borrar copia</button></div></div>`;

// C. Historias: una idea por pantalla, se pasa con un toque
const historia = (n, cls, i, c, t, s, pose, pie) => `<div class="hist ${cls}"><div class="pasos">${[0, 1, 2, 3].map(k => `<i class="${k <= n ? 'on' : ''}"></i>`).join('')}</div><b class="x">×</b>
${ic(i, c).replace('class="ic', 'class="gigante ic')}<h2>${t}</h2><p>${s}</p><img class="tino tc" src="${tino(pose)}">${pie}</div>`;
const h1 = historia(0, 'h-cafe', 'p-celular', 'cafe', 'Tus cuentas viven en tu celular', 'Sin cuenta, no salen de ahí', 'asomado', `<div class="toca">Toca para seguir ›</div>`);
const h2 = historia(1, 'h-morado', 'i-camara', 'morado', 'La foto de un recibo sí sale', 'La lee una inteligencia artificial<br>Si no quieres, anota a mano', 'explica', `<div class="toca">Toca para seguir ›</div>`);

const PANTALLAS = { a1: viaje(false), a2: viaje(true), b1: mando, b2: confirma, c1: h1, c2: h2 };
const T = {
  claro: `--cielo:url(${uri('assets/paisaje/sin-astro-dia.webp', 'image/webp')});--hoja:#f2e2c6;--pieza:linear-gradient(#fffefb,#fbf2e3);--letra:#0d3327;--barra:linear-gradient(#d5e2fb,#b9cdf5);--barraletra:#102f7c;--sombra:0 6px 12px -4px rgba(92,54,18,.4),inset 0 1px 0 #fff;--cafe:#6b3d12;--azul:#163fb5;--morado:#521c88;--rosa:#8a0f45;--verde:#146c41;--rojo:#a8161f;--h-cafe:linear-gradient(#fdf3e4,#f6dcbc);--h-morado:linear-gradient(#f7effd,#e7d3f6);--apagado:.5`,
  oscuro: `--cielo:url(${uri('assets/paisaje/sin-astro-noche.webp', 'image/webp')});--hoja:#17273c;--pieza:linear-gradient(165deg,#5d6975,#434e59);--letra:#f3f7f5;--barra:linear-gradient(#2c4a86,#1d3362);--barraletra:#dce6ff;--sombra:0 7px 13px -4px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.17);--cafe:#f3c094;--azul:#c0d0ff;--morado:#e5bff7;--rosa:#ffbccd;--verde:#a6fca6;--rojo:#ffb3b3;--h-cafe:linear-gradient(#33251c,#1d1610);--h-morado:linear-gradient(#31204a,#190f2a);--apagado:.5`,
};
const css = tema => `
@font-face{font-family:Onest;src:url(${uri('assets/fonts/onest-variable.woff2', 'font/woff2')});font-weight:100 900}
:root{${T[tema]}}
*{box-sizing:border-box;margin:0;padding:0;border:0;font:inherit;color:inherit;font-style:normal}
body{font-family:Onest;width:393px;height:812px;overflow:hidden;display:flex;flex-direction:column;color:var(--letra);background:var(--cielo) center/cover}
button{cursor:pointer;background:none}small{display:block;font-size:13px}b{font-weight:800}
.trazo{fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.ic{width:40px;height:40px;flex:none;fill:currentColor}
.barra{position:relative;flex:none;height:58px;display:flex;align-items:center;justify-content:center;background:var(--barra);color:var(--barraletra);border-radius:0 0 22px 22px;font-size:17px;font-weight:800;box-shadow:0 4px 8px -4px rgba(0,0,0,.35)}
.volver,.cerrar{position:absolute;top:0;width:58px;height:58px;display:grid;place-items:center;font-size:30px;box-shadow:inset 0 2px 5px rgba(0,0,0,.18);background:rgba(0,0,0,.08)}.volver{left:0;border-radius:0 0 24px 0}.cerrar{right:0;border-radius:0 0 0 24px}
h1{flex:none;text-align:center;font-size:27px;font-weight:800;margin:24px 20px 0}
.tino{position:relative;align-self:center;flex:none}
.par{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:18px 34px 0;flex:none}
.par button{min-height:50px;font-size:16px;font-weight:800;background:var(--pieza);box-shadow:var(--sombra);border-radius:26px 10px 10px 26px}.par button+button{border-radius:10px 26px 26px 10px}
.par.una button:first-child,.par.dos button+button{background:linear-gradient(100deg,#7cc28a,#a9db98);color:#0b3527}
.cielo{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:space-between}
.destinos{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;margin:26px 16px 0}
.dest{position:relative;height:150px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;text-align:center;padding:8px;border-radius:60px 60px 18px 18px;background:var(--pieza);box-shadow:var(--sombra);font-size:14px;line-height:1.2}
.dest em{position:absolute;bottom:-30px;font-size:17px;color:var(--letra)}.dest .ic{width:46px;height:46px}
.dest.no{background:transparent;box-shadow:inset 0 3px 9px rgba(0,0,0,.2)}.dest.no .ic,.dest.no b,.dest.no small{opacity:var(--apagado)}
.ta{height:250px;margin-bottom:-28px;z-index:1}
.fono{position:relative;z-index:2;flex:none;margin:0 16px 22px;min-height:126px;display:flex;align-items:center;justify-content:center;gap:22px;border-radius:38px;background:var(--pieza);box-shadow:var(--sombra)}.fono .ic{width:70px;height:70px}.fono b{font-size:23px}.fono small{font-size:16px}
.aire{flex:1}
.tb{height:236px;margin-bottom:-30px}
.hoja{position:relative;z-index:2;flex:none;background:var(--hoja);border-radius:34px 34px 0 0;padding:22px 16px 20px;display:flex;flex-direction:column;gap:10px;box-shadow:0 -10px 18px -10px rgba(0,0,0,.35)}
.rej{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.tec{height:142px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;background:var(--pieza);box-shadow:var(--sombra);font-size:17px;border-radius:14px}.tec .ic{width:52px;height:52px}
.k0{border-radius:38px 14px 38px 14px}.k1{border-radius:14px 38px 14px 38px}.k2{border-radius:14px 38px 14px 38px}.k3{border-radius:38px 14px 38px 14px}
.ancho{min-height:58px;display:flex;align-items:center;justify-content:center;gap:12px;border-radius:14px 14px 30px 30px;background:var(--pieza);box-shadow:var(--sombra);font-size:16px;font-weight:800}.ancho .ic{width:28px;height:28px}
.queda{display:grid;grid-template-columns:1fr 1fr;gap:9px}.queda div{height:188px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;background:var(--pieza);box-shadow:var(--sombra);border-radius:38px 14px 14px 38px;padding:10px;font-size:19px}.queda div+div{border-radius:14px 38px 38px 14px}.queda .ic{width:60px;height:60px}
.dos{display:grid;grid-template-columns:1fr 1.15fr;gap:8px;margin-top:8px}.dos button{min-height:60px;font-size:17px;font-weight:800;box-shadow:var(--sombra);border-radius:30px 12px 12px 30px;background:var(--pieza)}.dos .si{border-radius:12px 30px 30px 12px;background:linear-gradient(#c62d35,#93141c);color:#fff}
.hist{flex:1;display:flex;flex-direction:column;align-items:center;text-align:center;padding:18px 26px 0;position:relative}
.h-cafe{background:var(--h-cafe)}.h-morado{background:var(--h-morado)}
.pasos{align-self:stretch;display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.pasos i{height:6px;border-radius:3px;background:var(--letra);opacity:.18}.pasos i.on{opacity:.9}
.x{align-self:flex-end;font-size:34px;line-height:1;margin-top:10px}
.gigante{width:150px;height:150px;margin-top:8px}
h2{font-size:32px;line-height:1.15;font-weight:800;margin-top:22px;text-wrap:balance}p{font-size:18px;line-height:1.5;margin-top:14px;font-weight:600}
.tc{height:232px;margin-top:auto}
.toca{align-self:stretch;margin:0 -26px;min-height:82px;display:grid;place-items:center;font-size:18px;font-weight:800;background:var(--pieza);border-radius:34px 34px 0 0;box-shadow:var(--sombra);position:relative;z-index:2}`;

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
    [['a', 'A. El viaje (recomendada)'], ['b', 'B. Tú mandas'], ['c', 'C. Historias']].map(([k, t]) => `<div><span>${t}</span>${img(k + '1')}${img(k + '2')}</div>`).join(''));
  await hoja.screenshot({ path: `${salida}/distintas-${tema}.jpg`, quality: 88, fullPage: true });
}
await b.close();
