// Bocetos de "Tus datos" como la conversación aprobada de Gasté. No es la app. Uso: node armar.mjs <salida>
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

// [ícono, color, corto]
const P = [
  ['p-celular', 'cafe', 'Dónde se guardan'], ['p-parte-copia', 'morado', 'Qué sale'], ['i-users', 'azul', 'Quién los ve'],
  ['p-familia', 'rosa', 'Mis hijos'], ['p-servicio-domestico', 'turquesa', 'Borrarlos'], ['p-seguros', 'verde', 'Mis derechos'],
];
const barra = `<div class="barra"><b class="volver">‹</b>${ico('p-seguros', 'barraletra')}<span>Tus datos</span><b class="cerrar">×</b></div>`;
const cara = `<i class="cara"><img src="${tino('asomado')}"></i>`;
const dice = t => `<div class="fila tn">${cara}<div class="globo">${t}</div></div>`;
const yo = (i, t) => `<div class="fila yo"><div class="mio">${ico(i, 'blanco')}<span>${t}</span></div><i class="letra">L</i></div>`;
const linea = (i, c, a, b) => `<li>${ico(i, c)}<span><b>${a}</b>${b}</span></li>`;
const guardan = `<ul>${linea('p-celular', 'cafe', 'Sin cuenta', 'Solo en tu celular')}${linea('p-parte-copia', 'azul', 'Con cuenta', 'También en la nube, en Brasil')}${linea('i-lock', 'verde', 'Tu PIN y tus fotos', 'No van a esa copia')}</ul>`;
const op = (i, c, t, s) => `<button class="op">${ico(i, c)}<span><b>${t}</b>${s}</span><em>›</em></button>`;

const uno = `<div class="alto">${barra}<div class="pregunta">¿Qué quieres saber?</div><img class="tino" src="${tino('asomado')}"></div>
<div class="casillas">${P.map(([i, c, t]) => `<button>${ico(i, c)}<span>${t}</span></button>`).join('')}<button class="mas">${ico('p-parte-analisis', 'letra')}<span>Ver las 10 preguntas</span></button></div>`;
const dos = `<div class="alto charla">${barra}<div class="hilo">${dice('¿Qué quieres saber?')}${yo('p-celular', 'Dónde se guardan')}${dice(guardan)}${dice('¿Quieres saber algo más?')}</div></div>
<div class="ops">${op('i-users', 'azul', 'Quién puede verlos', 'Ninguna otra cuenta')}${op('p-servicio-domestico', 'turquesa', 'Cómo borrarlos', 'Cuando quieras')}${op('p-parte-analisis', 'morado', 'Otra pregunta', 'Ver las 10')}<button class="listo">✓ No, estoy listo</button></div>`;
const tres = `<div class="alto charla">${barra}<div class="hilo">${yo('p-celular', 'Dónde se guardan')}${dice(guardan)}${yo('p-servicio-domestico', 'Cómo borrarlos')}${dice('Dime qué quieres borrar')}</div></div>
<div class="ops">${op('p-celular', 'cafe', 'Lo de este celular', 'Se borra solo aquí')}${op('p-parte-copia', 'azul', 'Mi cuenta y la copia', 'Se borra de la nube')}${op('p-parte-copia', 'verde', 'Primero descargarlos', 'Guarda tu copia')}</div>`;

const PANTALLAS = { uno, dos, tres };
const T = {
  claro: `--alto:linear-gradient(#d3e8f2,#eaf4ec 60%,#fbf3e2);--bajo:#f2e2c6;--pieza:linear-gradient(#fffefb,#fbf2e3);--letra:#0d3327;--barra:linear-gradient(#d5e2fb,#b9cdf5);--barraletra:#102f7c;--sombra:0 5px 11px -3px rgba(92,54,18,.38),inset 0 1px 0 #fff;--mio:linear-gradient(#2b55c4,#193a92);--cafe:#6b3d12;--azul:#163fb5;--morado:#521c88;--turquesa:#00605f;--rosa:#8a0f45;--verde:#146c41`,
  oscuro: `--alto:#17273c;--bajo:#101c2e;--pieza:linear-gradient(165deg,#5d6975,#434e59);--letra:#f3f7f5;--barra:linear-gradient(#2c4a86,#1d3362);--barraletra:#dce6ff;--sombra:0 6px 12px -3px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.17);--mio:linear-gradient(#4a72d8,#2a4ba8);--cafe:#f3c094;--azul:#c0d0ff;--morado:#e5bff7;--turquesa:#79f3e2;--rosa:#ffbccd;--verde:#a6fca6`,
};
const css = tema => `
@font-face{font-family:Onest;src:url(${uri('assets/fonts/onest-variable.woff2', 'font/woff2')});font-weight:100 900}
:root{${T[tema]};--blanco:#fff}
*{box-sizing:border-box;margin:0;padding:0;border:0;font:inherit;color:inherit;list-style:none;font-style:normal}
body{font-family:Onest;width:393px;height:812px;overflow:hidden;display:flex;flex-direction:column;color:var(--letra);background:var(--bajo)}
.barra{position:relative;z-index:5;flex:none;height:58px;display:flex;align-items:center;justify-content:center;gap:8px;background:var(--barra);color:var(--barraletra);border-radius:0 0 22px 22px;font-size:17px;font-weight:800;box-shadow:0 4px 8px -4px rgba(0,0,0,.35)}
.barra .ic{width:24px;height:24px}
.volver,.cerrar{position:absolute;top:0;width:58px;height:58px;display:grid;place-items:center;font-size:30px;font-weight:700;background:rgba(0,0,0,.08);box-shadow:inset 0 2px 5px rgba(0,0,0,.18)}.volver{left:0;border-radius:0 0 24px 0}.cerrar{right:0;border-radius:0 0 0 24px}
.alto{flex:1;min-height:0;display:flex;flex-direction:column;background:var(--alto);border-radius:0 0 28px 28px;box-shadow:0 8px 14px -8px rgba(0,0,0,.35);position:relative;z-index:2}
.pregunta{align-self:center;margin-top:24px;position:relative;padding:14px 24px;border-radius:24px;background:var(--pieza);box-shadow:var(--sombra);font-size:21px;font-weight:800}
.pregunta::after{content:'';position:absolute;left:50%;bottom:-11px;margin-left:-11px;border:11px solid transparent;border-bottom:0;border-top-color:${tema === 'claro' ? '#fbf2e3' : '#434e59'}}
.tino{align-self:center;height:272px;margin-top:auto;margin-bottom:-34px;position:relative;z-index:3}
button{cursor:pointer}
.ic{width:40px;height:40px;flex:none;fill:currentColor}
.casillas{flex:none;display:grid;grid-template-columns:repeat(3,1fr);gap:7px;padding:14px 14px 18px}
.casillas button{height:104px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;border-radius:14px;background:var(--pieza);box-shadow:var(--sombra);font-size:13px;font-weight:750;line-height:1.2;text-align:center;padding:4px}
.casillas button:nth-child(1){border-radius:30px 14px 30px 14px}.casillas button:nth-child(3){border-radius:14px 30px 14px 30px}.casillas button:nth-child(2){border-radius:30px 30px 14px 14px}
.casillas .mas{grid-column:1/-1;height:60px;flex-direction:row;gap:12px;font-size:16px;border-radius:14px 14px 30px 30px}.casillas .mas .ic{width:28px;height:28px}
.hilo{flex:1;min-height:0;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;gap:12px;padding:12px 14px 16px;-webkit-mask-image:linear-gradient(transparent,#000 34px)}
.fila{display:flex;align-items:flex-end;gap:8px;flex:none}.yo{justify-content:flex-end}
.cara,.letra{width:34px;height:34px;flex:none;border-radius:50%;box-shadow:var(--sombra)}
.cara{overflow:hidden;position:relative;background:#f6dfae}.cara img{position:absolute;width:62px;left:-16px;top:-3px}
.letra{display:grid;place-items:center;background:var(--mio);color:#fff;font-size:14px;font-weight:800}
.globo{max-width:300px;padding:12px 16px;border-radius:20px 20px 20px 6px;background:var(--pieza);box-shadow:var(--sombra);font-size:16px;font-weight:650;line-height:1.3}
.mio{display:flex;align-items:center;gap:9px;padding:11px 16px;border-radius:20px 20px 6px 20px;background:var(--mio);color:#fff;font-size:15px;font-weight:750;box-shadow:var(--sombra)}.mio .ic{width:22px;height:22px}
ul{display:flex;flex-direction:column;gap:11px;font-weight:500;font-size:14px}li{display:flex;gap:11px;align-items:center}li span,.op span{display:flex;flex-direction:column}li b{font-weight:800}li .ic{width:28px;height:28px}
.ops{flex:none;display:flex;flex-direction:column;gap:7px;padding:14px 14px 16px}
.op{display:flex;align-items:center;gap:16px;min-height:66px;padding:8px 20px;border-radius:14px;background:var(--pieza);box-shadow:var(--sombra);text-align:left;font-size:13px}.op b{font-size:16px;font-weight:800}.op .ic{width:34px;height:34px}.op em{margin-left:auto;font-size:24px;font-weight:700}
.ops .op:first-child{border-radius:30px 30px 14px 14px}.ops .op:last-child{border-radius:14px 14px 30px 30px}
.listo{min-height:58px;border-radius:30px;background:linear-gradient(100deg,#7cc28a,#a9db98);color:#0b3527;font-size:17px;font-weight:800;box-shadow:var(--sombra)}`;

const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 393, height: 812 }, deviceScaleFactor: 2 })).newPage();
for (const tema of ['claro', 'oscuro']) {
  for (const [n, h] of Object.entries(PANTALLAS)) {
    await p.setContent(`<!doctype html><style>${css(tema)}</style><svg style="display:none">${defs}</svg>${h}`);
    await p.evaluate(() => document.fonts.ready);
    const sobra = await p.evaluate(() => document.body.scrollHeight - 812);
    if (sobra > 0) console.log('no cabe', n, tema, sobra);
    await p.screenshot({ path: `${salida}/${n}-${tema}.png` });
  }
  const img = n => `<img src="data:image/png;base64,${fs.readFileSync(`${salida}/${n}-${tema}.png`).toString('base64')}">`;
  const hoja = await (await b.newContext({ viewport: { width: 1060, height: 100 }, deviceScaleFactor: 1.5 })).newPage();
  await hoja.setContent(`<style>body{margin:0;padding:20px;background:#d8d2c4;display:grid;grid-template-columns:repeat(3,1fr);gap:20px}img{width:100%;display:block;border-radius:22px}</style>` + ['uno', 'dos', 'tres'].map(img).join(''));
  await hoja.screenshot({ path: `${salida}/como-gaste-${tema}.jpg`, quality: 88, fullPage: true });
}
await b.close();
