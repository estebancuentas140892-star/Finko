// Dibuja las barras 16A a 16D sobre la app. Uso: node docs/relevo/barra-de-abajo/mas-formas.mjs
// T=320x568 tamano, R=dash ruta, E=1 sin cuentas, N=principiante nivel, O=carpeta, CHROMIUM=navegador
import { chromium } from '@playwright/test';
import { sembrar, estadoBase } from '../../../tests/e2e/helpers/estado.js';
import { ESCENARIO, HOY, TELEFONO, levantarServidor, asentar } from '../../../scripts/capturas.mjs';
import fs from 'node:fs';
const base=fs.readFileSync(new URL('./barra.css',import.meta.url),'utf8');
const S='html body:not(.kid) .sidebar', G=S+' .nav-group:first-child > [role="group"]', A=S+' .nav-item:is(.active,.nav-item--bloque-activo)', F=S+' .nav-item__fab';
const W=+(process.env.T||'393x873').split('x')[0], H=+(process.env.T||'393x873').split('x')[1], m=W/2;
const LS='html body.light-theme:not(.kid) .sidebar', AB=':is(.active,.nav-item--bloque-activo)', I=S+' .nav-item:not(.nav-item--registrar)', R=S+' .nav-item--registrar', IC=' .nav-item__icon.icon';
const nomarca=`${G}::after{display:none!important} ${S} .nav-group:first-child > [role="group"]{--barra-corre:0px!important} ${A} .nav-item__icon.icon{translate:none!important}`;
// suelta: la barra no pinta; un piso del color del fondo tapa la lista
const suelta=(alto,ab)=>`${S}{left:10px!important;right:10px!important;bottom:${ab}px!important;width:auto!important;height:${alto}px!important;padding:0!important;background:none!important;box-shadow:none!important} ${S} .sidebar__nav{position:static!important} ${S} .sidebar__nav::before{content:"";position:absolute;z-index:-3;inset:-26px -10px -${ab}px;background:linear-gradient(rgba(22,38,58,0),#16263a 48%)} ${LS} .sidebar__nav::before{background:linear-gradient(rgba(236,213,181,0),#ecd5b5 48%)}`;
const pieza=(sel,sello,r,d,n)=>`${sel}{content:""!important;display:block!important;position:absolute!important;z-index:-1!important;transform:none!important;translate:none!important;opacity:1!important;border-radius:${r}!important;background:${n};box-shadow:inset 0 1.5px 0 rgba(165,198,228,.28),0 5px 12px rgba(0,4,8,.7)!important} ${sello}{background:${d}!important;box-shadow:inset 0 1.5px 0 #fff,0 4px 12px rgba(92,54,18,.3)!important}`;
const lisos=(d,n,ed,en)=>`${I}${IC}{fill:${n}!important;filter:none!important} ${I}{color:${n}!important} ${LS} .nav-item:not(.nav-item--registrar)${IC}{fill:${d}!important} ${LS} .nav-item:not(.nav-item--registrar){color:${d}!important} ${I}${AB}${IC}{fill:${en}!important} ${I}${AB}{color:${en}!important} ${LS} .nav-item:not(.nav-item--registrar)${AB}${IC}{fill:${ed}!important} ${LS} .nav-item:not(.nav-item--registrar)${AB}{color:${ed}!important}`;
const MD='linear-gradient(#fffdf8,#fbf1e0)', MN='linear-gradient(#37475a,#2a3747)', EM='linear-gradient(160deg,#1c8a60,#0b5a3e)';
const mitad=(s)=>'calc(50% '+s+' 41px)';
const g5=`${S} .nav-group:first-child > [role="group"]`;
const SD='linear-gradient(#f0dfc4,#e6cda6)', SN='linear-gradient(#22374f,#131f33)', LG='linear-gradient(135deg,#d3e7ad,#a3d08b)', LGN='linear-gradient(135deg,#7fd0a8,#4f9f7d)';
const raya=`${A} .nav-item__label::after{content:"";display:block;width:24px;height:4px;margin:3px auto -7px;border-radius:4px;background:currentColor}`;
const lado=(x)=>`calc(50% ${x} 45px)`;

const piezas=(p,c1,c2,filo)=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='94' viewBox='0 0 ${W} 94'><defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='${c1}'/><stop offset='1' stop-color='${c2}'/></linearGradient></defs><g fill='url(#g)' stroke='${filo}' stroke-opacity='.28'><path d='${p}'/><path d='${p}' transform='matrix(-1 0 0 1 ${W} 0)'/></g></svg>`)}")`;
const nom=`${R}:has(> .nav-item__label:not([hidden]))`;
const piso=`${S}{background:none!important;box-shadow:none!important;border-radius:0!important} ${S} .sidebar__nav{position:static!important} ${S} .sidebar__nav::before{content:"";position:absolute;z-index:-3;inset:-16px 0 0;background:linear-gradient(rgba(22,38,58,0),#142134 45%)} ${LS} .sidebar__nav::before{background:linear-gradient(rgba(231,207,172,0),#dfc49b 45%)}`;
const fondo=(p)=>piso+`${S}::before{content:"";position:absolute;inset:0;z-index:-1;background:${piezas(p,'#2f4b68','#1b2d46','#7f9fc0')} center/100% 100% no-repeat;filter:drop-shadow(0 -2px 5px rgba(0,4,8,.6))} ${LS}::before{background-image:${piezas(p,'#fdf3e1','#f0dfc1','#ffffff')};filter:drop-shadow(0 -2px 5px rgba(92,54,18,.34))}`;
const tinta=nomarca+lisos('#1a4a35','#dfe8f0','#0b5a3e','#8fe0b8');
const cols=(c)=>`${g5}{grid-template-columns:1fr 1fr ${c}px 1fr 1fr!important}`;
const mas=(d,y,n)=>`${F}{width:${d}px!important;height:${d}px!important;border-radius:50%!important;margin:0!important} ${R}{justify-content:flex-start!important;padding:${y}px 0 0!important;gap:5px!important} ${nom} .nav-item__fab{width:${n}px!important;height:${n}px!important}`;
const chico=process.env.N==='principiante';
// A: el borde sigue al + a la misma distancia
const r=chico?36:44, cy=chico?27:37, t=chico?27:33;
const ang=(y)=>Math.sqrt(r*r-(y-cy)**2);
const pA=`M-2 1 H${m-t-15} Q${m-t-1} 1 ${m-ang(13)} 13 A${r} ${r} 0 0 0 ${chico?`${m-r} ${cy} V96`:`${m-5} ${cy+ang2()} V96`} H-2 Z`;
function ang2(){return Math.sqrt(r*r-25)}
// B: una curva larga que baja hasta el fondo
const pB=`M-2 1 H${m-76} C${m-40} 1 ${m-50} 62 ${m-17} 96 H-2 Z`;
const ladc=(x)=>`calc(50% ${x} ${chico?41:45}px)`;
const V={
a:tinta+fondo(pA)+cols(chico?82:92)+mas(70,2,54)+raya,
b:tinta+fondo(pB)+cols(chico?82:88)+mas(70,0,54)+raya,
c:tinta+suelta(74,12)+`${S}::before{left:0;right:${ladc('+')};top:0;bottom:0} ${S}::after{right:0;left:${ladc('+')};top:0;bottom:0}`+pieza(S+'::before',LS+'::before','12px 36px 12px 36px','linear-gradient(#fdf3e1,#f0dfc1)','linear-gradient(#2f4b68,#1b2d46)')+pieza(S+'::after',LS+'::after','36px 12px 36px 12px','linear-gradient(#fdf3e1,#f0dfc1)','linear-gradient(#2f4b68,#1b2d46)')+cols(chico?86:88)+`${g5}{padding:0 ${chico?3:6}px!important}`+mas(72,1,54)+`${I}{padding:0!important} ${I}${IC}{--fk-icon-size:31px!important}`,
d:tinta+piso+`${S}::before{left:0;right:${lado('+')};top:0;bottom:0} ${S}::after{right:0;left:${lado('+')};top:0;bottom:0} ${S}::before,${S}::after{content:"";position:absolute;z-index:-1;background:linear-gradient(#2c4661,#1a2b42);box-shadow:0 -3px 12px rgba(0,4,8,.6)} ${LS}::before,${LS}::after{background:linear-gradient(#fdf3e1,#f0dfc1);box-shadow:0 -3px 12px rgba(92,54,18,.32)} ${S}::before{border-radius:0 34px 0 0} ${S}::after{border-radius:34px 0 0 0}`+cols(90)+mas(70,2,54)+`${I}{position:relative;isolation:isolate} ${I}${AB}::before{content:""!important;position:absolute!important;z-index:-1;inset:0!important;width:auto!important;height:auto!important;transform:none!important;translate:none!important;opacity:1!important;box-shadow:inset 0 1.5px 0 rgba(255,255,255,.4)!important;background:${LGN}!important} ${LS} .nav-item:not(.nav-item--registrar)${AB}::before{background:linear-gradient(135deg,#a9db98,#83c58a)!important} ${S} .nav-item[data-section=dash]::before{border-radius:0 18px 0 0!important} ${S} .nav-item[data-section=gast]::before{border-radius:18px 34px 0 0!important} ${S} .nav-item[data-section=ahorro]::before{border-radius:34px 18px 0 0!important} ${S} .nav-item[data-section=mas]::before{border-radius:18px 0 0 0!important} ${I}${AB},${LS} .nav-item:not(.nav-item--registrar)${AB}{color:#06281c!important} ${I}${AB}${IC},${LS} .nav-item:not(.nav-item--registrar)${AB}${IC}{fill:#06281c!important} ${I}${AB}::before{bottom:calc(-1*var(--barra-pie))!important}`,
};
const ruta=process.env.R||'gast', niv=process.env.N||'intermedio', out=process.env.O||'/tmp/barra-formas';fs.mkdirSync(out,{recursive:true});
const srv=await levantarServidor(), b=await chromium.launch({executablePath:process.env.CHROMIUM});
try{await Promise.all(['light','dark'].map(async t=>{const c=await b.newContext({...TELEFONO,viewport:{width:W,height:H},baseURL:srv.url,deviceScaleFactor:2,colorScheme:t,serviceWorkers:'block'});await c.addInitScript(x=>localStorage.setItem('fk_theme',x),t);const p=await c.newPage();await p.clock.setFixedTime(HOY);await sembrar(p,process.env.E?estadoBase({perfil:{nombre:'Laura'},cuentas:[],config:{nivel:niv}}):{...ESCENARIO,config:{...ESCENARIO.config,nivel:niv}});await p.goto('/#'+ruta);await p.locator('.sidebar .nav-item').first().waitFor();await asentar(p);await p.addStyleTag({content:base});
for(const[k,css]of Object.entries(V)){const h=css?await p.addStyleTag({content:css}):null;await p.waitForTimeout(450);await p.screenshot({path:`${out}/${k}-${t}.png`});if(h)await h.evaluate(e=>e.remove());}}))}finally{await b.close();srv.cerrar()}
