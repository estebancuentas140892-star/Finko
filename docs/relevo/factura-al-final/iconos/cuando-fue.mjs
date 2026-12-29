import { createRequire } from 'module';
const {chromium}=createRequire('/home/user/Finko/')('playwright');
const {estadoBase,sembrar}=await import('/home/user/Finko/tests/e2e/helpers/estado.js');
const [,,tag='hoy',size='393x787',zoom='1',hasta='7']=process.argv;const [W,H]=size.split('x').map(Number);
const cta=(nombre,saldo,i)=>({id:'c'+i,nombre,banco:nombre,tipo:'Ahorros',saldo,activa:true});
const b=await chromium.launch();
for(const tema of ['light','dark']){const x=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:2});const q=await x.newPage();q.setDefaultTimeout(9000);q.on('pageerror',e=>console.log('ERR',e.message));
await q.clock.setFixedTime(new Date('2026-12-22T10:00:00'));await q.addInitScript(t=>localStorage.setItem('fk_theme',t),tema);
await sembrar(q,estadoBase({perfil:{nombre:'Laura'},config:{nivel:'principiante'},cuentas:[['Bancolombia',1e6],['Nequi',2e5],['Efectivo',8e4]].map(([n,s],i)=>cta(n,s,i))}));
await q.goto('http://localhost:8081/');await q.waitForTimeout(900);if(process.env.NOCHE)await q.addStyleTag({content:`body:not(.light-theme) .mano .preg-lista>button:not(.preg-otra),body:not(.light-theme) .mano .preg-plata{background:linear-gradient(165deg,#4d565f,#3a424a 50%,#2b3239)!important;box-shadow:inset 0 1.5px 0 rgb(255 255 255/.2),inset 0 -2px 0 rgb(0 0 0/.28),0 0 8px rgb(0 0 0/.35),0 7px 14px rgb(0 0 0/.42)!important;color:#f3f7f5!important}
body:not(.light-theme) .mano .preg-lista>button:not(.preg-otra) small{color:#dbe3e0!important}
body:not(.light-theme) .mano .preg-hoja{--es-1:#bb6e3c;--es-2:#8a4a22}`+(process.env.NOCHE==='2'?`body:not(.light-theme) .mano .preg-panel{background:linear-gradient(180deg,#343c44,#15181c)!important}`:'')});if(zoom!=='1')await q.addStyleTag({content:`html{font-size:${zoom*100}%!important}`});
await q.click('.nav-item--registrar');await q.click('.ent [data-tipo="gasto"]');await q.waitForTimeout(400);await q.click('.ent [data-action="apunte-escribir"]');await q.waitForTimeout(400);await q.click('.preg-panel [data-valor="Restaurantes"]');await q.waitForTimeout(400);await q.click('.preg-opciones [data-valor="gusto"]');await q.waitForTimeout(400);
for(const t of ['5','0','000'])await q.click(`#mano-teclas [data-tecla="${t}"]`);await q.click('#mano-pie button');await q.waitForTimeout(500);await q.click('.preg-panel [data-valor="c1"]');await q.waitForTimeout(700);
if(process.env.NOCHE)await q.evaluate(()=>{const a=document.querySelector('.preg-yo > .bank-avatar');if(!a)return;const sb=document.querySelector(a.querySelector('use').getAttribute('href'));a.outerHTML=`<svg viewBox="2.9 3.6 17.900 17" style="width:27px;height:27px;flex:none;margin-left:-4px;filter:drop-shadow(0 1px 1px rgb(0 0 0/.35))">${[...sb.querySelectorAll('path')].map(p=>p.outerHTML).join('')}</svg>`});await q.screenshot({path:`/tmp/t/77-${tag}-${tema}.png`});
if(hasta==='8'){await q.click('.preg-lista [data-campo="fecha"]');await q.waitForTimeout(700);await q.screenshot({path:`/tmp/t/78-${tag}-${tema}.png`});}
if(hasta==='cal'){await q.click('.preg-lista [data-hoja="fecha"], [data-hoja="fecha"]');await q.waitForTimeout(700);await q.screenshot({path:`/tmp/t/cal-${tag}-${tema}.png`});}
await x.close()}await b.close();
