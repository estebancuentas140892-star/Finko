// La factura abierta despues: 1 tocas el dato, 2 Corregir y Borrar, 3 Corregir manda. Usa la muestra de hablar (para-seguir/hablar).
import {createRequire} from 'node:module';import {readFileSync} from 'node:fs';import {iconos} from './ocho.mjs';import {IC as VER,pinta as pintaVer} from './ver-ideas.mjs';
const {chromium}=createRequire('/home/user/Finko/')('playwright'),b=await chromium.launch();
const U=process.env.MUESTRA||'/home/user/hablar-muestra',VS=process.argv[2]||'123';
const TR='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9.500 7V4.500h5V7M6 7l1 13h10l1-13M10 11v5.500M14 11v5.500"/></svg>';
const css=`
#px{position:absolute;z-index:7;left:0;right:0;bottom:0;height:var(--h,166px);padding:14px 12px;display:flex;flex-direction:column;gap:8px;border-radius:28px 28px 0 0;background:linear-gradient(180deg,#d2e5d8,#d9e9de 90px,#e2e9df 260px);box-shadow:inset 0 16px 20px -14px rgb(255 212 100/.8),0 0 0 14px #7fa793}
[data-t=dark] #px{background:linear-gradient(180deg,#343c44,#15181c);box-shadow:inset 0 16px 20px -15px rgb(255 200 74/.22),0 0 0 14px #050607}
#px .par{display:grid;grid-template-columns:1fr 1fr;gap:8px}#px button{position:static;height:66px;border-radius:14px;display:flex;align-items:center;justify-content:center;gap:10px;font:600 20px Onest;opacity:1}
#px .c{background:linear-gradient(180deg,#fff,#f7faf8 50%,#d6e1db);box-shadow:inset 0 2px 0 #fff,inset 0 -3px 0 rgb(13 74 56/.2),0 2px 3px rgb(13 60 44/.2),0 8px 14px -3px rgb(13 60 44/.42);color:#0d3327}
[data-t=dark] #px .c{background:linear-gradient(165deg,#4d565f,#3a424a 50%,#2b3239);box-shadow:inset 0 1.5px 0 rgb(255 255 255/.2),inset 0 -2px 0 rgb(0 0 0/.28),0 7px 14px rgb(0 0 0/.42);color:#f3f7f5}
#px :is(.v,.r){color:#ffe28c;box-shadow:inset 0 1.5px 0 rgb(255 255 255/.22),inset 0 -3px 0 rgb(0 0 0/.42),0 7px 12px rgb(0 0 0/.36)}
#px .v{background:radial-gradient(70% 120% at 80% 0,#2b6657,transparent),linear-gradient(180deg,#17473b,#0c2c25)}[data-t=dark] #px .v{background:radial-gradient(70% 120% at 80% 0,#3b8a70,transparent),linear-gradient(180deg,#256552,#133d30)}
#px .r{background:radial-gradient(70% 120% at 80% 0,#b04a3c,transparent),linear-gradient(180deg,#8c2a22,#5e1611)}
#px .i{border-radius:28px 14px 14px 14px}#px .d{border-radius:14px 28px 14px 14px}#px .b{border-radius:14px 14px 28px 28px;font-size:22px}
#px .tres{grid-template-columns:repeat(3,1fr)}#px .tres button{height:86px;flex-direction:column;gap:3px;font-size:17px;white-space:nowrap}#px svg{width:38px;height:38px;flex:none}#px .r svg{width:26px;height:26px}#queda{display:none!important}#mes{border-top:1.5px dashed rgb(37 40 45/.5)!important}
.toca button.fila b{background:#e3efe6!important;box-shadow:inset 0 0 0 1px rgb(11 61 43/.1),0 1px 2px rgb(11 61 43/.2)!important}`;
await Promise.all(['light','dark'].map(async c=>{const ic=await iconos(c==='light',76);ic.ver=pintaVer(VER.ver.ideas[1][1],'ocre',c==='light',76);const p=await b.newPage({viewport:{width:1000,height:820},colorScheme:c,deviceScaleFactor:2,reducedMotion:'reduce'});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(`file://${U}/index.html`);await p.waitForTimeout(300);await p.click('#b1');await p.waitForTimeout(3300);await p.click('#b1');await p.waitForTimeout(700);await p.click('#b1');await p.waitForTimeout(700);await p.addStyleTag({content:css});
for(const v of VS){const e=await p.evaluate(([v,ic,TR])=>{document.getElementById('px')?.remove();const d=document.createElement('div');d.id='px';const B=(k,i,t)=>`<button class="${k}">${i}<span>${t}</span></button>`;
d.style.setProperty('--h',v==='2'?'186px':'166px');
d.innerHTML=v==='1'?`<div class="par">${B('c i',ic.ver,'Ver recibo')}${B('r d',TR,'Borrar')}</div>${B('v b','','Listo')}`:v==='2'?`<div class="par tres">${B('c i',ic.ver,'Ver recibo')}${B('c',ic.cambiar,'Corregir')}${B('r d',TR,'Borrar')}</div>${B('v b','','Listo')}`:`<div class="par">${B('c i',ic.ver,'Ver recibo')}${B('r d',TR,'Borrar')}</div>${B('v b','','Corregir')}`;
document.getElementById('cel').append(d);document.getElementById('papel').classList.toggle('toca',v==='1');document.querySelector('#tit span').textContent='Tu gasto';
const g=document.getElementById('guia');g.style.opacity=v==='1'?1:0;
return[...d.querySelectorAll('button')].filter(b=>b.scrollWidth>b.clientWidth).map(b=>b.textContent)},[v,ic,TR]);if(e.length)console.log(v,e);await p.waitForTimeout(250);await p.locator('#cel').screenshot({path:`/tmp/t/g-t13-${v}-${c}.png`})}}));await b.close();
