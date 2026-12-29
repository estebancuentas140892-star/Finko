const {chromium}=require('playwright');
const HOJA=`body:not(.kid) .pu-hoja.pu-hoja--codigo{box-shadow:inset 0 16px 20px -16px rgba(255,255,255,.42),0 -10px 30px rgba(0,0,0,.42)!important}`;
const X='body:not(.kid) .pu-hoja--codigo .pu-hoja__cerrar.pu-hoja__cerrar';
const M='.pu-casilla .pu-casilla__marca', L='.pu-aceptar :checked + .pu-casilla__marca';
const OK=`${L}{background:var(--fk-metal-esmeralda)!important;box-shadow:var(--fk-metal-cuadro-borde)!important;color:var(--fk-metal-tinta)!important}`;
const F='.pu-casilla--falta .pu-casilla__marca';

const HUN=`${X}{background:rgba(0,0,0,.3)!important;box-shadow:inset 0 6px 12px rgba(0,0,0,.5),inset 7px -7px 12px -6px rgba(0,0,0,.45)!important}`;
const PLX=`${X}{background:var(--fk-metal-plata)!important;box-shadow:var(--fk-metal-plata-borde)!important}${X}::after{filter:brightness(0) opacity(.8)}`;
const REL=`${M}{background:var(--fk-metal-plata);box-shadow:var(--fk-metal-plata-borde)}
${M}::before{content:'';position:absolute;top:50%;left:50%;width:36px;height:36px;translate:-50% -50%;border-radius:12px;background:#66776f;box-shadow:inset 0 4px 7px rgba(0,25,18,.6),0 1.5px 0 rgba(255,255,255,.75)}
body.light-theme ${M}::before{background:#879a91} body ${F}{background:linear-gradient(var(--pu-cuidado),var(--pu-cuidado)),var(--fk-metal-plata)!important} body:not(.kid) ${F}.pu-casilla__marca::before{background:#ab8c48;box-shadow:inset 0 4px 7px rgba(50,35,0,.6),0 1.5px 0 rgba(255,255,255,.6)}
${OK} ${L}::before{display:none}`;
const HON=`${M}{background:rgba(0,0,0,.4);box-shadow:inset 0 5px 9px rgba(0,0,0,.5),inset 0 -2px 3px rgba(255,255,255,.12)}
body.light-theme ${M}{background:#7fab96;box-shadow:inset 0 5px 9px rgba(8,50,35,.6),inset 0 -2px 3px rgba(255,255,255,.6)}
body ${F}{background:linear-gradient(var(--pu-cuidado),var(--pu-cuidado)),var(--fk-metal-plata)!important;box-shadow:inset 0 5px 9px rgba(60,40,0,.5)!important}${OK}`;
const O={0:' ',1:HOJA+REL+HUN,2:HOJA+HON+HUN,3:HOJA+REL+PLX};
module.exports={O};
if(require.main===module)(async()=>{const b=await chromium.launch();
for(const t of ['light','dark'])await Promise.all([0,1,2,3].map(async k=>{const c=await b.newContext({viewport:{width:393,height:787},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block'});const p=await c.newPage();await p.addInitScript(t=>localStorage.setItem('fk_theme',t),t);await p.goto('http://localhost:8081/');await p.waitForSelector('#onboarding-nombre');await p.addStyleTag({content:O[k]});await p.waitForTimeout(500);
const f=n=>p.screenshot({path:`/tmp/w/l-${t}-${k}-${n}.png`});await f('vacia');await p.click('.pu-leer-uno');await p.waitForTimeout(500);await f('hoja');await p.click('.pu-hoja__cerrar');await p.fill('#onboarding-nombre','Laura');await p.click('.pu-boton');await p.waitForTimeout(400);await f('falta');await p.click('.pu-casilla__marca');await p.waitForTimeout(400);await f('si');await c.close()}));await b.close()})()
