const {chromium}=require('playwright');
const palma=(x,y,h,c,t)=>`<g transform="translate(${x} ${y})" fill="none" stroke="${c}" stroke-linecap="round"><path d="M0 0Q${t} ${-h/2} 0 ${-h}" stroke-width="${h/34+.8}"/>${[-100,-62,-28,8,42,80,118].map(a=>{const r=a*Math.PI/180,l=h*.2;return `<path d="M0 ${-h}q${Math.sin(r)*l*.7} ${-Math.cos(r)*l*.9-3} ${Math.sin(r)*l} ${-Math.cos(r)*l*.5+5}" stroke-width="${h/42+1}"/>`}).join('')}</g>`;
const paisaje=(n)=>{const k=n?{a:'#0a2830',b:'#17464a',c:'#2b6660',s:'#f4ecc8',m:['#1d4f4c','#174541','#113a35','#0c2f2a'],p:'#0c2f2a',h:.12}:{a:'#cfe9ea',b:'#eaf5e6',c:'#fff0cd',s:'#ffe08f',m:['#cfe6da','#aed6c1','#88c2a4','#63aa87'],p:'#4b9472',h:.5};
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 393 420" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k.a}"/><stop offset=".5" stop-color="${k.b}"/><stop offset=".85" stop-color="${k.c}"/></linearGradient><radialGradient id="s"><stop offset="0" stop-color="${k.s}" stop-opacity="${k.h}"/><stop offset="1" stop-color="${k.s}" stop-opacity="0"/></radialGradient></defs><rect y="-600" width="393" height="1020" fill="${k.a}"/><rect width="393" height="420" fill="url(#c)"/><circle cx="318" cy="205" r="120" fill="url(#s)"/><circle cx="318" cy="205" r="${n?20:26}" fill="${k.s}"/>
<path d="M0 270 42 232 78 256 128 196 176 246 214 222 262 262 312 226 356 258 393 236V420H0Z" fill="${k.m[0]}" stroke="${k.m[0]}" stroke-width="10" stroke-linejoin="round"/>
<path d="M0 306Q50 262 100 288T206 280 310 284 393 262V420H0Z" fill="${k.m[1]}"/>
<path d="M0 330Q70 300 150 326T300 318 393 306V420H0Z" fill="${k.m[2]}"/>${palma(380,350,96,k.p,-3)}${palma(358,356,58,k.p,2)}${palma(24,352,88,k.p,3)}
<path d="M0 362Q90 334 190 356T393 342V420H0Z" fill="${k.m[3]}"/></svg>`};
const url=n=>`url("data:image/svg+xml,${encodeURIComponent(paisaje(n))}")`;
const PA=`.primer-uso .pu--saludo .pu-llegada{background:var(--pais) center bottom/cover no-repeat!important}`;
const PT=`html[data-teclado] .primer-uso .pu--saludo.pu--nombre{margin:calc(-1*var(--pu-arriba)) calc(-1*var(--pu-borde)) -8px;padding:0 var(--pu-borde);background:var(--pais) center bottom/cover no-repeat!important}html[data-teclado] .primer-uso .pu--saludo .pu-llegada{margin:0!important;background:none!important}html[data-teclado] body:not(.kid) .pu--saludo>.pu-cuadro{background:none!important}`;
const UNA=`.primer-uso .pu--saludo>.pu-cuadro{gap:0!important}.X .pu-nombre,.X .pu-aceptar,.X .pu-leer button{background:none!important;box-shadow:none!important}`;
// una sola tarjeta blanca: el nombre, aceptar y Continuar, sin huecos entre ellos
const TAR=`.primer-uso .pu--saludo{--pu-curva:26px}
.tarjeta{display:flex;flex-direction:column;gap:5px;border-radius:32px;padding:6px;background:linear-gradient(180deg,#c9e6d6,#b4d6c4);box-shadow:inset 0 2px 0 #fff,0 14px 26px -6px rgba(13,60,44,.45)}
body:not(.light-theme) .tarjeta{background:linear-gradient(180deg,#22564b,#123a32);box-shadow:inset 0 2px 0 rgba(255,255,255,.25),0 12px 24px rgba(0,0,0,.45)}
.tarjeta .pu__pie{margin:0!important;padding:0!important;background:none!important}.tarjeta .pu__salidas{margin:0!important}
.tarjeta .pu-boton{border-radius:var(--pu-punta)!important}
.tarjeta .pu-enlace:first-child{border-radius:var(--pu-punta) var(--pu-punta) var(--pu-punta) var(--pu-curva)!important}.tarjeta .pu-enlace:last-child{border-radius:var(--pu-punta) var(--pu-punta) var(--pu-curva) var(--pu-punta)!important}
html[data-teclado] .tarjeta{display:contents}html[data-teclado] .pu--saludo .pu-boton{border-radius:var(--pu-punta) var(--pu-punta) var(--pu-curva) var(--pu-curva)!important}
html[data-teclado] .pu--saludo .pu-nombre{margin-bottom:5px}`;
const EXT=`html[data-teclado] .primer-uso .pu--saludo.pu--nombre{margin-bottom:-22px!important}html[data-teclado] .pu--saludo>.pu-cuadro{padding-bottom:26px!important}`;
const MEN=`.pu-leer{display:none!important}.pu-aceptar{padding:8px 78px 8px 74px!important;font-size:.97rem!important}.leer{position:absolute;top:0;right:0;bottom:0;width:62px;display:grid;place-items:center;border-radius:26px var(--pu-punta) var(--pu-punta) 26px;background:var(--fk-metal-plata);color:var(--fk-metal-plata-tinta);box-shadow:var(--fk-metal-plata-borde);font-weight:700;font-size:1rem}`;
const X=PA+PT+TAR+EXT+MEN;
const SUEL=`body.light-theme .tarjeta{background:none!important;box-shadow:none!important;padding:0!important}
.pu-casilla__marca{box-shadow:inset 0 3px 7px var(--fk-aceptar-hondo), 2px 0 0 0 var(--fk-aceptar-borde)!important}
.leer{width:72px!important;border-radius:26px var(--pu-punta) var(--pu-punta) 26px!important}.pu-aceptar{padding-right:84px!important}`;
const K='html[data-teclado] .pu--saludo ';
// A: las piezas del logo. El nombre baja en una cola curva y Continuar encaja debajo, con la punta arriba a la derecha.
const FA=K+`.pu-nombre{position:relative;border-radius:46px 14px 14px 0!important;box-shadow:none!important;filter:drop-shadow(0 3px 3px rgba(9,46,33,.28))}
`+K+`.pu-nombre::after{content:'';position:absolute;left:0;top:calc(100% - 1px);width:52px;height:50px;background:#d9e3de;-webkit-mask:radial-gradient(circle 0 at 0 0,#000,#000);clip-path:path('M0 0 H52 C28 1 11 17 1 49 Q0 51 0 47 Z')}
body:not(.light-theme) .pu--saludo .pu-nombre::after{background:#c6cfcb}
`+K+`.pu-boton{border-radius:46px 5px 46px 5px!important}`;
// B: el paisaje termina como en 1.1, con las puntas hacia arriba y la linea dorada.
const FB=`html[data-teclado] .primer-uso .pu--saludo.pu--nombre{border-radius:0 0 28px 28px!important;box-shadow:0 2.5px 0 #f3c13c;margin-bottom:4px!important;padding-bottom:0!important}`;
// C: Continuar con la curva arriba.
const FC=K+`.pu-nombre{border-radius:var(--pu-curva)!important}`+K+`.pu-boton{border-radius:var(--pu-curva) var(--pu-curva) var(--pu-punta) var(--pu-punta)!important}`;
const ops={logo:{css:X+SUEL+FA,una:1,leer:1},logoosc:{css:X+SUEL+FA,una:1,leer:1,osc:1},borde:{css:X+SUEL+FB,una:1,leer:1},arriba:{css:X+SUEL+FC,una:1,leer:1}};
(async()=>{const b=await chromium.launch();for(const [k,o] of Object.entries(ops)){if(process.argv[2]&&!process.argv[2].split(',').includes(k))continue;for(const e of 'ab'){
const c=await b.newContext({viewport:{width:393,height:787},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block'});const p=await c.newPage();
await p.goto('http://localhost:8081/');await p.waitForSelector('#onboarding[data-open] #onboarding-nombre');
await p.evaluate(t=>{document.body.classList.toggle('light-theme',t);document.documentElement.dataset.theme=t?'light':'dark'},!o.osc);
await p.addStyleTag({content:`:root{--pais:${url(!!o.osc)}}`+o.css});
await p.evaluate(({o})=>{const q=s=>document.querySelector('#onboarding '+s);
if(o.una){const t=document.createElement('div');t.className='tarjeta';q('.pu-cuadro').insertBefore(t,q('.pu-nombre'));t.append(q('.pu-nombre'),q('.pu-casilla'),q('.pu__pie'),q('.pu__salidas'))}
if(o.leer)q('.pu-aceptar').insertAdjacentHTML('beforeend','<span class="leer">Leer</span>')},{o});
if(e==='b'){await p.fill('#onboarding-nombre','Laura');await p.focus('#onboarding-nombre');await p.evaluate(({o})=>{const osc=o.osc,q=s=>document.querySelector('#onboarding '+s);const r=document.documentElement;r.dataset.teclado='abierto';r.style.setProperty('--fk-vv-alto','475px');
if(0){q('.tarjeta').insertAdjacentHTML('afterbegin','<p class="dentro"><b>¡Hola, Laura!</b></p>');q('.pu-globo').style.display='none'}
const f=osc?'#5a5d63':'#fff';const t=document.createElement('div');t.style.cssText=`position:fixed;left:0;right:0;bottom:0;height:312px;z-index:9999;background:${osc?'#2b2d31':'#d5d8dd'};padding:10px 4px;box-sizing:border-box;font:400 22px Onest,sans-serif;color:${osc?'#fff':'#111'}`;
t.innerHTML=['qwertyuiop','asdfghjklñ','⇧zxcvbnm⌫'].map(l=>'<div style="display:flex;gap:5px;margin-bottom:12px;justify-content:center">'+[...l].map(x=>`<span style="flex:1;height:52px;border-radius:6px;background:${f};display:grid;place-items:center">${x}</span>`).join('')+'</div>').join('')+`<div style="display:flex;gap:5px">${[['123',1.3],['espacio',5],['listo',1.7]].map(([x,w])=>`<span style="flex:${w};height:52px;border-radius:6px;background:${f};display:grid;place-items:center;font-size:16px">${x}</span>`).join('')}</div>`;document.body.append(t);
if(o.tino){const card=q('.tarjeta').getBoundingClientRect();const im=new Image();im.alt='';im.src='/assets/tino/tino-balcon.webp';const w=278;im.style.cssText=`position:fixed;left:${(393-w)/2-6}px;top:12px;width:${w}px;z-index:0`;q('.pu-llegada').prepend(im);q('.pu-cuadro').style.position='relative';q('.pu-cuadro').style.zIndex=2;console.log('libre',card.top)}},{o})}
await p.waitForTimeout(700);await p.screenshot({path:`pr-${k}-${e}.png`});await c.close()}}await b.close()})()
