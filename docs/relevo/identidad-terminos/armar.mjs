// Bocetos de "más identidad Finko" en los términos. No es la app. Uso: node armar.mjs <salida>
import { createRequire } from 'node:module';
import fs from 'node:fs';
const raiz = new URL('../../../', import.meta.url);
const { chromium } = createRequire(raiz)('playwright');
const salida = process.argv[2] || '/tmp/idt';
fs.mkdirSync(salida, { recursive: true });
const leer = p => fs.readFileSync(new URL(p, raiz));
const uri = (p, tipo) => `data:${tipo};base64,${leer(p).toString('base64')}`;
const indice = leer('index.html').toString();
const defs = [...indice.matchAll(/<symbol [\s\S]*?<\/symbol>|<defs>[\s\S]*?<\/defs>/g)].map(m => m[0]).join('');
const tino = n => uri(`assets/tino/tino-${n}.webp`, 'image/webp');
const ico = (id, t) => `<svg class="ic" style="color:var(--${t})"><use href="#${id}"/></svg>`;
const marca = `<svg class="marca" viewBox="0 0 799.26 940.9"><use href="#id-isotipo-metal"/></svg>`;

const DATOS = [
  ['i-archive', 'cafe', 'Qué guarda'], ['i-cloud', 'azul', 'Dónde se guarda'],
  ['i-sale', 'morado', 'Qué sale'], ['i-lightbulb', 'turquesa', 'Para qué'],
  ['i-users', 'azul', 'Quién los ve'], ['c-familia', 'rosa', 'Mis hijos'],
  ['i-download', 'turquesa', 'Descargar o borrar'], ['c-escudo', 'verde', 'Mis derechos'],
  ['i-handshake', 'morado', 'Quién responde'], ['i-clock', 'cafe', 'Hasta cuándo'],
];
const cab = t => `<header class="cab">${marca}<h1>${t}</h1><b class="x">×</b></header>`;
const cielo = (pose, cls = '') => `<div class="cielo"><img class="tino ${cls}" src="${tino(pose)}"></div>`;

const casillas = cielo('asomado', 'a') + `<main class="hoja">${cab('Tus datos')}
  <p class="lema">Toca lo que quieras saber</p>
  <div class="rejilla">${DATOS.map(([i, c, t], n) => `<button class="tile ${n % 2 ? 'der' : 'izq'} ${n < 2 ? 'arr' : ''} ${n > 7 ? 'aba' : ''}">${ico(i, c)}<span>${t}</span></button>`).join('')}</div>
</main>`;

const respuesta = cielo('explica', 'b') + `<main class="hoja">${cab('Tus datos')}
  <div class="burbuja"><div class="tit">${ico('i-cloud', 'azul')}<h2>¿Dónde se guarda?</h2></div>
  <p><b>Sin cuenta:</b> solo en tu celular</p><p><b>Con cuenta:</b> también en la nube, en Brasil</p><p>Tu PIN y tus fotos no van a esa copia</p></div>
  <div class="par"><button class="tile izq arr aba plata">Otra pregunta</button><button class="tile der arr aba claro">Entendido</button></div>
</main>`;

const lista = cielo('asomado', 'a') + `<main class="hoja">${cab('Tus datos')}
  <div class="lista">${DATOS.slice(0, 7).map(([i, c, t], n) => `<button class="fila">${ico(i, c)}<span>¿${t}?</span></button>`).join('')}</div>
  <p class="lema">y 3 más</p></main>`;

const charla = cielo('explica', 'b') + `<main class="hoja">${cab('Tus datos')}
  <div class="globo">Soy Tino. ¿Qué quieres saber de tus datos?</div>
  <div class="globo yo">¿Dónde se guardan?</div>
  <div class="globo">Sin cuenta, solo en tu celular. Con cuenta, también en la nube, en Brasil</div>
  <div class="chips">${DATOS.slice(2, 8).map(([i, c, t]) => `<button class="chip">${ico(i, c)}<span>${t}</span></button>`).join('')}</div></main>`;

const red = `<div class="cielo alto"></div><main class="hoja suelta">${cab('Términos de uso')}
  <div class="aviso"><img src="${tino('catalejo')}"><h2>Estoy buscando señal</h2>
  <p>No pude abrir este texto</p><p>Revisa tu internet y vuelve a intentar</p></div>
  <button class="tile arr aba seguir">Intentar otra vez</button></main>`;

const PANTALLAS = { 'a-casillas': casillas, 'a-respuesta': respuesta, 'b-lista': lista, 'c-charla': charla, 'sin-internet': red };


// C2: la charla mejorada. Tino habla desde arriba, respuestas por líneas y pocas preguntas a la vez.
const barra = t => `<div class="barra">${marca}<span>${t}</span><b class="x">×</b></div>`;
const sig = (i, c, t) => `<button class="preg">${ico(i, c)}<span>${t}</span></button>`;
const escena = (pose, cls) => `<div class="cielo grande">${barra('Tus datos')}<img class="tino ${cls}" src="${tino(pose)}"></div>`;
const c2inicio = escena('asomado', 'g').replace('cielo grande', 'cielo grande alto2') + `<main class="hoja charla">
  <div class="dice"><h2>Hola, soy Tino</h2><p>¿Qué quieres saber de tus datos?</p></div>
  <div class="pregs">${sig('i-cloud', 'azul', '¿Dónde se guardan?')}${sig('i-sale', 'morado', '¿Qué sale de mi celular?')}${sig('i-download', 'turquesa', '¿Cómo los borro?')}<button class="todas">Ver las 10 preguntas</button></div></main>`;
const dato = (i, c, a, b) => `<li>${ico(i, c)}<span><b>${a}</b>${b}</span></li>`;
const c2respuesta = escena('explica', 'e') + `<main class="hoja charla">
  <div class="dice"><h2>¿Dónde se guardan?</h2><ul>${dato('i-celular', 'cafe', 'Sin cuenta', 'Solo en tu celular')}${dato('i-cloud', 'azul', 'Con cuenta', 'También en la nube, en Brasil')}${dato('i-lock', 'verde', 'Tu PIN y tus fotos', 'No van a la nube')}</ul></div>
  <div class="pregs">${sig('i-users', 'azul', '¿Quién puede verlos?')}${sig('i-download', 'turquesa', '¿Cómo los borro?')}<button class="todas">Ver las 10 preguntas</button></div></main>`;
const c2todas = `<main class="hoja todo">${cab('Tus datos')}<div class="lista">${DATOS.map(([i, c, t]) => sig(i, c, `¿${t}?`).replace('class="preg"', 'class="fila"')).join('')}</div></main>`;
const C2 = { 'd-inicio': c2inicio, 'd-respuesta': c2respuesta, 'd-todas': c2todas };

const css = tema => `
@font-face{font-family:Onest;src:url(${uri('assets/fonts/onest-variable.woff2', 'font/woff2')});font-weight:100 900}
:root{${tema === 'claro'
  ? `--hoja:#eed8ba;--pieza:linear-gradient(#fffefb,#fffaf3 55%,#f1e3cd);--letra:#0d3327;--sombra:0 5px 10px -3px rgba(92,54,18,.38),inset 0 1px 0 #fff;--cab:linear-gradient(#bfe3b6,#97c78f);--titulo:#0a4a33;--cafe:#5a3310;--azul:#0e34b9;--morado:#441476;--turquesa:#005859;--rosa:#680835;--verde:#1c7f4e;--cielo:url(${uri('assets/paisaje/sin-astro-dia.webp', 'image/webp')});--burbuja:#fffaf3`
  : `--hoja:#17273c;--pieza:linear-gradient(165deg,#64707c,#47525c);--letra:#f3f7f5;--sombra:0 6px 12px -3px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.18);--cab:linear-gradient(#1c7350,#0d5039);--titulo:#ffd667;--cafe:#f0b889;--azul:#b7c8ff;--morado:#e0b7f3;--turquesa:#6ff0de;--rosa:#ffb7c8;--verde:#9dfda1;--cielo:url(${uri('assets/paisaje/sin-astro-noche.webp', 'image/webp')});--burbuja:#47525c`}}
*{box-sizing:border-box;margin:0;padding:0;border:0;font:inherit;color:inherit}
body{font-family:Onest;width:393px;height:852px;overflow:hidden;background:var(--hoja);color:var(--letra);display:flex;flex-direction:column}
.cielo{height:150px;flex:none;background:var(--cielo) center 62%/cover;display:flex;justify-content:center;align-items:flex-end;position:relative}
.cielo.alto{height:250px}
.tino{height:160px;position:relative;top:30px}
.tino.b{height:150px;top:28px}
.hoja{position:relative;z-index:2;flex:1;margin-top:-6px;padding:16px 18px 24px;border-radius:32px 32px 0 0;background:var(--hoja);display:flex;flex-direction:column;gap:14px;box-shadow:0 -8px 14px -8px rgba(0,0,0,.3)}
.hoja.suelta{justify-content:flex-start;gap:20px}
.cab{position:relative;display:flex;align-items:center;justify-content:center;min-height:64px;border-radius:24px;background:var(--cab);box-shadow:var(--sombra)}
h1{font-size:25px;font-weight:800;color:var(--titulo)}
.marca{position:absolute;left:18px;width:24px;height:30px}
.x{position:absolute;right:18px;font-size:30px;line-height:1;font-weight:600;color:var(--titulo)}
.lema{text-align:center;font-size:15px}
.ic{width:34px;height:34px;flex:none;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.rejilla .tile.izq:not(.arr):not(.aba){border-radius:14px 28px 28px 14px}.rejilla .tile.der:not(.arr):not(.aba){border-radius:28px 14px 14px 28px}
button{cursor:pointer}
.rejilla{display:grid;grid-template-columns:1fr 1fr;gap:10px;flex:1;grid-auto-rows:1fr}
.tile{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;border-radius:14px;background:var(--pieza);box-shadow:var(--sombra);font-size:16px;font-weight:650;text-align:center;padding:6px}
.tile.izq.arr{border-radius:28px 14px 28px 14px}.tile.der.arr{border-radius:14px 28px 14px 28px}
.tile.izq.aba{border-radius:14px 28px 14px 28px}.tile.der.aba{border-radius:28px 14px 28px 14px}
.par{display:grid;grid-template-columns:1fr 1.2fr;gap:10px;margin-top:auto}
.par .tile{min-height:58px;border-radius:28px 14px 14px 28px}.par .tile+.tile{border-radius:14px 28px 28px 14px}
.claro{background:linear-gradient(100deg,#83c58a,#a9db98);color:#0b3527}
.seguir{min-height:60px;border-radius:30px;background:linear-gradient(100deg,#83c58a,#a9db98);color:#0b3527;font-size:19px;font-weight:800;margin-top:auto}
.burbuja{padding:22px 20px;border-radius:32px 14px 32px 14px;background:var(--pieza);box-shadow:var(--sombra);display:flex;flex-direction:column;gap:16px;font-size:18px;line-height:1.35}
.tit{display:flex;align-items:center;gap:12px}h2{font-size:21px;font-weight:800}
.lista{display:flex;flex-direction:column;gap:9px}
.fila{display:flex;align-items:center;gap:14px;min-height:56px;padding:8px 18px;border-radius:14px;background:var(--pieza);box-shadow:var(--sombra);font-size:17px;font-weight:650;text-align:left}
.fila:first-child{border-radius:28px 28px 14px 14px}.fila:last-child{border-radius:14px 14px 28px 28px}.fila .ic{width:28px;height:28px}
.globo{align-self:flex-start;max-width:86%;padding:14px 18px;border-radius:24px 24px 24px 8px;background:var(--pieza);box-shadow:var(--sombra);font-size:17px;line-height:1.35}
.globo.yo{align-self:flex-end;border-radius:24px 24px 8px 24px;background:var(--cab)}
.chips{margin-top:auto;display:grid;grid-template-columns:1fr 1fr;gap:9px}
.chip{display:flex;align-items:center;gap:9px;min-height:52px;padding:6px 12px;border-radius:16px;background:var(--pieza);box-shadow:var(--sombra);font-size:15px;font-weight:650;text-align:left}
.chip .ic{width:25px;height:25px}
.aviso{display:flex;flex-direction:column;align-items:center;gap:12px;padding:26px 22px 28px;border-radius:32px;background:var(--pieza);box-shadow:var(--sombra);text-align:center;font-size:17px;line-height:1.35}
.aviso img{height:190px}
.cielo.grande{height:330px}.barra{position:absolute;top:14px;left:18px;right:18px;display:flex;align-items:center;justify-content:center;min-height:52px;border-radius:26px;background:var(--cab);box-shadow:var(--sombra);font-size:19px;font-weight:800;color:var(--titulo)}.barra .x{right:18px}
.cielo.grande.alto2{height:410px}.tino.g{height:330px;top:42px}.tino.e{height:260px;top:18px}
.hoja.charla{gap:18px;padding-top:26px}
.dice{padding:20px 22px;border-radius:14px 32px 32px 32px;background:var(--pieza);box-shadow:var(--sombra);font-size:18px;line-height:1.35;display:flex;flex-direction:column;gap:10px}
.dice ul{list-style:none;display:flex;flex-direction:column;gap:14px}.dice li{display:flex;gap:14px;align-items:center}.dice li span{display:flex;flex-direction:column}.dice li b{font-weight:800}.dice li .ic{width:30px;height:30px}
.pregs{margin-top:auto;display:flex;flex-direction:column;gap:9px}
.preg{display:flex;align-items:center;gap:14px;min-height:56px;padding:8px 20px;border-radius:14px;background:var(--pieza);box-shadow:var(--sombra);font-size:17px;font-weight:700;text-align:left}.preg .ic{width:28px;height:28px}
.pregs .preg:first-child{border-radius:28px 28px 14px 14px}
.todas{min-height:56px;border-radius:14px 14px 28px 28px;background:linear-gradient(100deg,#83c58a,#a9db98);color:#0b3527;box-shadow:var(--sombra);font-size:17px;font-weight:800}
.hoja.todo{margin-top:0;border-radius:0;padding-top:18px}.todo .lista{gap:8px;flex:1}.todo .fila{min-height:0;flex:1}`;

const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2 })).newPage();
const SOLO = process.argv[3] === 'charla' ? C2 : { ...PANTALLAS, ...C2 };
for (const tema of ['claro', 'oscuro']) for (const [n, h] of Object.entries(SOLO)) {
  await p.setContent(`<!doctype html><style>${css(tema)}</style><svg style="display:none">${defs}</svg>${h}`);
  await p.evaluate(() => document.fonts.ready);
  const sobra = await p.evaluate(() => { const m = document.querySelector('.hoja'); return Math.max(m.scrollHeight - m.clientHeight, document.body.scrollHeight - 852); });
  if (sobra > 0) console.log('no cabe', n, tema, sobra);
  await p.screenshot({ path: `${salida}/${n}-${tema}.png` });
}
await b.close();
