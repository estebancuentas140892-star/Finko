const {chromium}=require('playwright');
const base=`
html[data-teclado] .primer-uso .modal__body:has(.pu--saludo){padding-bottom:0}
html[data-teclado] .pu--saludo.pu--nombre{position:relative;gap:0;margin:calc(-1*var(--pu-arriba)) calc(-1*var(--pu-borde)) -8px;border-radius:0 0 28px 28px;background:linear-gradient(90deg,var(--fk-portada-inicio-1),color-mix(in srgb,var(--fk-portada-inicio-1) 45%,var(--fk-portada-inicio-2)))}
html[data-teclado] .pu--saludo::after{position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 -2px 0 var(--fk-pz-girasol);clip-path:inset(calc(100% - 29px) 0 0);pointer-events:none;content:''}
html[data-teclado] .pu--saludo>.pu-llegada{flex:1 1 0!important;justify-content:center;margin:0;padding:20px 14px 6px;background:none}
html[data-teclado] .pu--saludo>.pu-llegada::after{content:none}
html[data-teclado] body:not(.kid) .pu--saludo>.pu-cuadro{margin:0;padding:0 12px 14px;background:none}
html[data-teclado] .pu--saludo .pu-cuadro .pu__pie{padding-bottom:0;margin-top:0;background:none}
html[data-teclado] .pu--saludo .pu-cuadro>.pu__pie>.pu-boton{border-radius:var(--pu-punta) var(--pu-punta) var(--pu-curva) var(--pu-curva)!important}
`;
const base2='html[data-teclado] .pu--saludo.pu--nombre .pu-globo>b[data-largo]{font-size:min(3rem,12.6vw)!important;line-height:1.15!important}html[data-teclado] .pu--saludo .pu-globo>span{font-size:min(1.25rem,5.2vw)!important}';
const T=(a,b,t,g,s)=>`body.light-theme .primer-uso{--fk-portada-inicio-1:${a};--fk-portada-inicio-2:${b};--fk-portada-tinta:${t};--fk-saludo-oro:${g}} body.light-theme .primer-uso .pu-globo>b{filter:${s}}`;
const P=`
html[data-teclado] .primer-uso .modal__body:has(.pu--saludo){padding-bottom:0}
html[data-teclado] .pu--saludo.pu--nombre{gap:0;margin-bottom:-8px}
html[data-teclado] .pu--saludo>.pu-llegada{flex:1 1 0!important;justify-content:center;padding:20px 14px 6px;background:none!important}
html[data-teclado] .pu--saludo>.pu-llegada::after{content:none}
html[data-teclado] body:not(.kid) .pu--saludo>.pu-cuadro{margin-bottom:0;padding-top:0;padding-bottom:12px}
html[data-teclado] .pu--saludo .pu-cuadro .pu__pie{padding-bottom:0;margin-top:0;background:none}
html[data-teclado] .pu--saludo .pu-cuadro>.pu__pie>.pu-boton{border-radius:var(--pu-punta) var(--pu-punta) var(--pu-curva) var(--pu-curva)!important}
html[data-teclado] .pu--saludo .pu-nombre:focus-within{box-shadow:var(--fk-metal-plata-borde)!important}
body.light-theme .primer-uso .pu-llegada{background:linear-gradient(180deg,#fff,#f7faf8 50%,#d6e1db)}
`;

const A=P+T('#fff','#d6e1db','#0d3327','linear-gradient(180deg,#127a52,#0a4a33)','none');
const H='.pu-casilla__marca{background:linear-gradient(180deg,#e3ebe6,#fff)!important;box-shadow:inset 0 2px 4px rgba(13,60,44,.38),0 0 0 2.5px #17714d!important}body:not(.light-theme) .pu-casilla__marca{background:linear-gradient(180deg,#07201b,#123a32)!important;box-shadow:inset 0 2px 4px rgba(0,0,0,.6),0 0 0 2px #8fd0b5!important}';
const OK='.pu-aceptar :checked+.pu-casilla__marca{background:var(--fk-metal-esmeralda)!important;box-shadow:var(--fk-metal-cuadro-borde)!important;color:#fff!important}';
const op={redondo:A+H+'.pu-casilla__marca{border-radius:50%!important;margin-left:4px;width:40px;height:40px}'+OK,
esquina:A+'.pu-aceptar{padding-left:78px!important;overflow:hidden}.pu-casilla__marca{position:absolute;left:0;top:0;bottom:0;width:64px!important;height:auto!important;border-radius:0 26px 26px 0!important;background:linear-gradient(180deg,#e3ebe6,#fff)!important;box-shadow:inset 0 2px 5px rgba(13,60,44,.35),0 0 0 2px #17714d!important}body:not(.light-theme) .pu-casilla__marca{background:linear-gradient(180deg,#07201b,#123a32)!important;box-shadow:inset 0 2px 4px rgba(0,0,0,.6),0 0 0 2px #8fd0b5!important}'+OK,
cuadro:A+H+'.pu-casilla__marca{border-radius:12px!important;margin-left:3px;width:38px;height:38px}'+OK};
(async()=>{const b=await chromium.launch();for(const [k,css] of Object.entries(op)){for(const est of ['v','m','vo','mo']){
const c=await b.newContext({viewport:{width:393,height:787},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block'});const p=await c.newPage();
await p.goto('http://localhost:8081/');await p.waitForSelector('#onboarding[data-open] #onboarding-nombre');
await p.evaluate(t=>{document.body.classList.toggle('light-theme',t);document.documentElement.dataset.theme=t?'light':'dark'},!est.includes('o'));
await p.addStyleTag({content:css.trim()?css+base2:' '});
if(est[0]==='m')await p.click('#onboarding .pu-casilla__marca');if(0){await p.fill('#onboarding-nombre','Laura');await p.focus('#onboarding-nombre');await p.evaluate(()=>{const r=document.documentElement;r.dataset.teclado='abierto';r.style.setProperty('--fk-vv-alto','487px');const t=document.createElement('div');t.style.cssText='position:fixed;left:0;right:0;bottom:0;height:300px;z-index:9999;background:#d5d8dd;padding:10px 4px;box-sizing:border-box;font:400 22px Onest,sans-serif;color:#111';
if(document.documentElement.dataset.theme==='dark'){t.style.background='#2b2d31';t.style.color='#fff'}
const f=document.documentElement.dataset.theme==='dark'?'#5a5d63':'#fff';t.innerHTML=['qwertyuiop','asdfghjklñ','⇧zxcvbnm⌫'].map(l=>'<div style="display:flex;gap:5px;margin-bottom:10px;justify-content:center">'+[...l].map(x=>`<span style="flex:1;height:46px;border-radius:6px;background:${f};display:grid;place-items:center">${x}</span>`).join('')+'</div>').join('')+`<div style="display:flex;gap:5px"><span style="flex:1.3;height:46px;border-radius:6px;background:${f};display:grid;place-items:center;font-size:16px">123</span><span style="flex:5;border-radius:6px;background:${f};display:grid;place-items:center;font-size:16px">espacio</span><span style="flex:1.7;border-radius:6px;background:${f};display:grid;place-items:center;font-size:16px">listo</span></div>`;document.body.append(t)})}
if(0)await p.evaluate(()=>{document.querySelector('#onboarding .pu-globo > span').textContent='Finko te ayuda con tu dinero'});await p.waitForTimeout(700);await p.screenshot({path:`ca-${k}-${est}.png`});await c.close()}}await b.close()})()
