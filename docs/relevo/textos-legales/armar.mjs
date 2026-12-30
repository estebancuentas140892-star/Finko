/**
 * Arma muestra.html (se toca) y las imágenes, con los textos de esta carpeta.
 *   node docs/relevo/textos-legales/armar.mjs <carpeta para las imágenes>
 */
import { chromium } from '@playwright/test';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const SALIDA = process.argv[2] ?? path.join(AQUI, 'imagenes');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const linea = (s) => esc(s)
  .replace(/`\[([^\]]+)\]`/g, '<mark>$1</mark>')
  .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');

function cuerpo(md) {
  return md.trim().split(/\n\n+/).map((b) => (b.startsWith('- ')
    ? `<ul>${b.split('\n').map((l) => `<li>${linea(l.slice(2))}</li>`).join('')}</ul>`
    : `<p>${linea(b)}</p>`)).join('');
}
function documento(md) {
  const [cabeza, ...partes] = md.split(/^## /m);
  const [titulo, ...resto] = cabeza.trim().split('\n');
  return {
    titulo: titulo.replace('# ', ''),
    resumen: cuerpo(resto.join('\n')),
    preguntas: partes.map((p) => {
      const i = p.indexOf('\n');
      return { q: p.slice(0, i), r: cuerpo(p.slice(i)) };
    }),
  };
}
const docs = {};
for (const id of ['tus-datos', 'terminos']) docs[id] = documento(await readFile(path.join(AQUI, `${id}.md`), 'utf8'));
const letra = (await readFile(path.join(AQUI, '../../../assets/fonts/onest-variable.woff2'))).toString('base64');

const CSS = `
@font-face{font-family:Onest;src:url(data:font/woff2;base64,${letra}) format('woff2');font-weight:100 900}
*{box-sizing:border-box}
body{margin:0;font-family:Onest,sans-serif;background:#0b2a21;--texto:#eef3f0;--suave:#d5e2dc;--fuerte:#7be3bd;--hoja:linear-gradient(90deg,#2b3239,#242a30);--titulo:linear-gradient(#fff3c4,#f6cb50 48%,#e0a62c);--pieza:linear-gradient(165deg,#4d565f,#3a424a 50%,#2b3239);--sombra:inset 0 1.5px rgba(255,255,255,.2),inset 0 -2px rgba(0,0,0,.28),0 0 8px rgba(0,0,0,.35),0 7px 14px rgba(0,0,0,.42);--x:rgba(0,0,0,.3);--llena:linear-gradient(165deg,#249a63,#17804f 50%,#0f6640);--hondo:rgba(0,0,0,.24);--hondo-luz:inset 0 3px 7px rgba(0,0,0,.4);--marca:rgba(246,203,80,.2)}
body.claro{--texto:#0d3327;--suave:#17392c;--fuerte:#0a5439;--hoja:linear-gradient(#d2e5d8,#d9e9de 90px,#e2e9df 260px);--titulo:linear-gradient(#127a52,#0a4a33);--pieza:linear-gradient(#fff,#f7faf8 50%,#e3ebe6);--sombra:inset 0 2px #fff,inset 0 -3px rgba(13,74,56,.16),0 0 6px rgba(13,60,44,.16),0 8px 14px -4px rgba(13,60,44,.34);--x:#2f6b59;--llena:linear-gradient(165deg,#1a7049,#115c3a 50%,#08432a);--hondo:rgba(13,74,56,.07);--hondo-luz:inset 0 2px 5px rgba(13,60,44,.18);--marca:#ffe9a8}
.hoja{position:relative;max-width:430px;height:100dvh;margin:0 auto;padding-top:14px;display:flex;flex-direction:column}
.papel{flex:1;min-height:0;display:flex;flex-direction:column;border-radius:30px 30px 0 0;background:var(--hoja);color:var(--texto);box-shadow:inset 0 16px 20px -16px rgba(255,255,255,.42);overflow:hidden;position:relative}
.cab{flex:none;min-height:62px;display:flex;align-items:center;justify-content:center;padding:6px 62px}
h1{margin:0;font-size:26px;line-height:1.15;font-weight:700;letter-spacing:-.02em;background:var(--titulo);-webkit-background-clip:text;background-clip:text;color:transparent;text-align:center}
.x{position:absolute;top:0;right:0;width:62px;height:54px;border:0;border-radius:0 30px 0 32px;background:var(--x);box-shadow:inset 0 6px 12px rgba(0,0,0,.5),inset 7px -7px 12px -6px rgba(0,0,0,.45);color:#fff;font:700 26px Onest}
.lee{flex:1;min-height:0;overflow:auto;padding:4px 12px 20px;font-size:17px;line-height:1.5}
.lee p{margin:0 0 12px}.lee ul{margin:0 0 12px;padding:0;list-style:none}.lee li{position:relative;padding-left:20px;margin-bottom:8px}
.lee li::before{content:"";position:absolute;left:3px;top:.55em;width:8px;height:8px;border-radius:50%;background:var(--fuerte)}
.lee :is(p,ul):last-child,.lee li:last-child{margin-bottom:0}
.lee b{font-weight:700;color:var(--fuerte)}
mark{background:var(--marca);color:inherit;border-radius:5px;padding:0 4px}
.resumen{padding:4px 10px 14px}.resumen ul{font-weight:500}.resumen li{margin-bottom:4px;line-height:1.35;font-size:16px}
.g{display:flex;flex-direction:column;gap:5px}
.p{border-radius:7px;background:var(--pieza);box-shadow:var(--sombra)}
.p:first-child{border-radius:24px 24px 7px 7px}.p:last-child{border-radius:7px 7px 24px 24px}
summary{display:flex;align-items:center;gap:10px;min-height:46px;padding:6px 16px;font-weight:600;line-height:1.25;cursor:pointer;list-style:none}
summary::-webkit-details-marker{display:none}
summary::after{content:"";margin-left:auto;flex:none;width:9px;height:9px;border:solid var(--fuerte);border-width:0 2.5px 2.5px 0;transform:translateY(-3px) rotate(45deg)}
[open]>summary{color:var(--fuerte);font-weight:700}[open]>summary::after{transform:translateY(3px) rotate(225deg)}
.r{padding:4px 16px 18px;color:var(--suave)}
.b{padding:16px 16px 18px}.b h2,.u h2{margin:0 0 10px;font-size:20px;line-height:1.25;color:var(--fuerte)}.b .r,.u .r{padding:0}
.u{min-height:100%;display:flex;flex-direction:column;justify-content:center;padding:10px 12px;font-size:19px;line-height:1.55}.u h2{font-size:27px}
.u .resumen{padding:0}.u .resumen li{font-size:19px;margin-bottom:12px}
.pie{flex:none;padding:8px 12px 16px;text-align:center;font-weight:600}.pie div{display:flex;gap:5px;margin-top:8px}
.pie button{flex:1;min-height:56px;border:0;font:700 17px Onest;background:var(--pieza);box-shadow:var(--sombra);color:inherit;border-radius:26px 7px 7px 26px}
.pie button+button{background:var(--llena);color:#fff;border-radius:7px 26px 26px 7px}.pie button:only-child{border-radius:26px;background:var(--llena);color:#fff}
.menu{position:fixed;left:0;right:0;bottom:0;z-index:5;display:flex;flex-wrap:wrap;gap:6px;justify-content:center;padding:8px;background:#06211a}.menu button{min-height:44px;padding:0 12px;border:0;border-radius:12px;background:#1d4b41;color:#fff;font:600 14px Onest}.menu [aria-pressed=true]{background:#f6cb50;color:#0d3327}
body:not(.foto) .hoja{height:calc(100dvh - 112px)}body.foto .menu{display:none}`;

const JS = `
const D=${JSON.stringify(docs)};
const h=new URLSearchParams(location.hash.slice(1));
const e={doc:h.get('doc')||'tus-datos',forma:h.get('forma')||'a',tema:h.get('tema')||'claro',abre:+(h.get('abre')??-1),paso:+(h.get('paso')||0)};
if(h.get('foto'))document.body.classList.add('foto');
function pinta(){const d=D[e.doc];document.body.classList.toggle('claro',e.tema==='claro');
const res='<div class="resumen">'+d.resumen+'</div>';let c='',pie='';
if(e.forma==='a')c=res+'<div class="g">'+d.preguntas.map((p,i)=>'<details class="p" name="q"'+(i===e.abre?' open':'')+'><summary>'+p.q+'</summary><div class="r">'+p.r+'</div></details>').join('')+'</div>';
if(e.forma==='b')c=res+'<div class="g">'+d.preguntas.map(p=>'<section class="p b"><h2>'+p.q+'</h2><div class="r">'+p.r+'</div></section>').join('')+'</div>';
if(e.forma==='c'){const n=d.preguntas.length,p=d.preguntas[e.paso-1];c='<div class="u">'+(p?'<h2>'+p.q+'</h2><div class="r">'+p.r+'</div>':'<h2>Lo más importante</h2>'+res)+'</div>';
pie='<div class="pie">'+(p?e.paso+' de '+n:'')+'<div>'+(p?'<button data-paso="-1">Anterior</button>':'')+'<button data-paso="1">'+(e.paso===n?'Terminar':p?'Siguiente':'Ver las preguntas')+'</button></div></div>'}
document.querySelector('.hoja').innerHTML='<div class="papel"><div class="cab"><h1>'+d.titulo+'</h1></div><button class="x" aria-label="Cerrar">×</button><div class="lee">'+c+'</div>'+pie+'</div>';
document.querySelectorAll('.menu button').forEach(b=>b.setAttribute('aria-pressed',e[b.dataset.k]===b.dataset.v));}
document.addEventListener('click',(v)=>{const b=v.target.closest('button');if(!b)return;if(b.dataset.k){e[b.dataset.k]=b.dataset.v;e.paso=0;e.abre=-1;pinta()}
if(b.dataset.paso){e.paso+=+b.dataset.paso;if(e.paso>D[e.doc].preguntas.length)e.paso=0;pinta()}});
pinta();`;
const boton = (k, v, t) => `<button data-k="${k}" data-v="${v}">${t}</button>`;
const html = `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Privacidad y términos, para tocar</title><meta name="claude:search" content="Muestra de cómo se leerían la privacidad y los términos de Finko en el celular. Tiene tres formas de lectura, dos documentos y tema claro u oscuro, que se cambian con botones."><style>${CSS}</style><body class="claro"><main class="hoja"></main><nav class="menu">${boton('forma', 'a', '1 Preguntas')}${boton('forma', 'b', '2 De corrido')}${boton('forma', 'c', '3 Una a la vez')}${boton('doc', 'tus-datos', 'Tus datos')}${boton('doc', 'terminos', 'Términos')}${boton('tema', 'claro', 'Claro')}${boton('tema', 'oscuro', 'Oscuro')}</nav><script>${JS}</script></body></html>`;
await writeFile(path.join(AQUI, 'muestra.html'), html);

await mkdir(SALIDA, { recursive: true });
const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const foto = async (nombre, hash, [width, height] = [393, 873], ajuste = '') => {
  const p = await nav.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
  await p.goto(`file://${AQUI}/muestra.html#foto=1&${hash}`);
  if (ajuste) await p.addStyleTag({ content: ajuste });
  await p.evaluate(() => document.fonts.ready);
  const m = await p.evaluate(() => { const l = document.querySelector('.lee'); return { pantallas: +(l.scrollHeight / l.clientHeight).toFixed(2), sale: l.scrollWidth > l.clientWidth }; });
  await p.screenshot({ path: path.join(SALIDA, `${nombre}.png`) });
  await p.close();
  console.log(nombre, JSON.stringify(m));
};
for (const tema of ['claro', 'oscuro']) {
  for (const [f, extra] of [['a', ''], ['a', '&abre=2'], ['b', ''], ['c', '&paso=2']]) await foto(`${f}${extra ? '-abierta' : ''}-${tema}`, `tema=${tema}&forma=${f}${extra}`);
  await foto(`terminos-${tema}`, `tema=${tema}&forma=a&doc=terminos`);
}
for (const t of [[320, 568], [360, 740], [430, 932]]) await foto(`ancho-${t[0]}`, 'forma=a&abre=2', t);
await foto('letra-130', 'forma=a&abre=7', [360, 740], '.lee,.lee li,.lee summary{font-size:22px!important}');
await nav.close();
