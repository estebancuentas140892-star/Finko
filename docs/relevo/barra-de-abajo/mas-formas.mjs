// Dibuja las barras A1 a A4 sobre la app. Uso: node docs/relevo/barra-de-abajo/mas-formas.mjs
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
// relieve: luz en el filo de arriba, grano suave, grueso abajo del hueco y reflejo del +
const rel=(p,c1,c2,luz,grano,oro,hondo)=>{const una=`<g clip-path='url(#k)'><path d='${p}' fill='url(#g)'/><path d='${p}' fill='url(#o)'/><rect width='${W}' height='94' filter='url(#n)' opacity='${grano}'/><path d='${p}' fill='none' stroke='${hondo}' stroke-width='7' stroke-opacity='.35' filter='url(#b)'/><path d='${p}' fill='none' stroke='${luz}' stroke-width='3.4' stroke-opacity='.6' mask='url(#mm)'/></g>`;
return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='94' viewBox='0 0 ${W} 94'><defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='${c1}'/><stop offset='1' stop-color='${c2}'/></linearGradient><radialGradient id='o' gradientUnits='userSpaceOnUse' cx='${m}' cy='${cy}' r='${r+34}'><stop offset='.5' stop-color='#ffc64a' stop-opacity='${oro}'/><stop offset='1' stop-color='#ffc64a' stop-opacity='0'/></radialGradient><linearGradient id='ml' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#fff'/><stop offset='.45' stop-color='#333'/><stop offset='1' stop-color='#000'/></linearGradient><mask id='mm' maskUnits='userSpaceOnUse' x='0' y='0' width='${W}' height='94'><rect width='${W}' height='94' fill='url(#ml)'/></mask><filter id='b'><feGaussianBlur stdDeviation='2.5'/></filter><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' seed='3'/><feColorMatrix values='0 0 0 0 .1 0 0 0 0 .07 0 0 0 0 .03 0 0 0 1.4 -.45'/></filter><clipPath id='k'><path d='${p}'/></clipPath></defs>${una}<g transform='matrix(-1 0 0 1 ${W} 0)'>${una}</g></svg>`)}")`};
const r2=chico?35:42, a2=(y)=>Math.sqrt(r2*r2-(y-cy)**2);
const pR=`M-9 1 H${m-t-16} Q${m-t-1} 1 ${m-a2(13)} 13 A${r2} ${r2} 0 0 0 ${chico?`${m-r2} ${cy} V104`:`${m-4} ${cy+Math.sqrt(r2*r2-16)} V104`} H-9 Z`;
const relieve=piso+`${S}::before{content:"";position:absolute;inset:0;z-index:-1;background:${rel(pR,'#3a5978','#182840','#bcd8f2','.12','.15','#050d18')} center/100% 100% no-repeat;filter:drop-shadow(0 -3px 7px rgba(0,4,8,.75))} ${LS}::before{background-image:${rel(pR,'#fff6e6','#ebd6b3','#ffffff','.05','.16','#a87a42')};filter:drop-shadow(0 -3px 7px rgba(92,54,18,.42))}`;
const metal=`${I}${IC}{fill:url(#barra-plata-viva)!important;filter:drop-shadow(0 1px 0 rgba(0,0,0,.35)) drop-shadow(0 2.5px 2px var(--fk-barra-sombra-icono))!important} ${LS} .nav-item:not(.nav-item--registrar)${IC}{fill:url(#barra-plata-viva)!important} ${I}${AB}${IC},${LS} .nav-item:not(.nav-item--registrar)${AB}${IC}{fill:url(#barra-oro-viva)!important}`;
const verdemetal=`html.light-theme:not(#x){--fk-barra-viva-plata-1:#2f7d5f!important;--fk-barra-viva-plata-2:#1f5c44!important;--fk-barra-viva-plata-3:#0e3a29!important;--fk-barra-viva-plata-4:#23634a!important;--fk-barra-viva-plata-5:#0b3022!important}`;
const color=`${I}{color:#eef4f9!important;gap:5px!important} ${LS} .nav-item:not(.nav-item--registrar){color:#0f3d2b!important} ${I}${IC}{--fk-icon-size:39px!important;margin-block:-2px!important}`+[['dash','v'],['gast','c'],['ahorro','z'],['mas','g']].map(([k,q])=>`${S} .nav-item[data-section=${k}]:not(.x)${IC}{fill:url(#bx-${q}n)!important;filter:drop-shadow(0 1px 0 rgba(0,0,0,.4)) drop-shadow(0 3px 2px rgba(0,4,14,.6))!important} ${LS} .nav-item[data-section=${k}]:not(.x)${IC}{fill:url(#bx-${q}d)!important;filter:drop-shadow(0 1px 0 rgba(0,0,0,.35)) drop-shadow(0 3px 2px rgba(146,100,44,.55))!important}`).join(' ');
const aw=chico?52:64;
const lleno=(n,d,sn,sd)=>`${I}{position:relative;isolation:isolate} ${I}${AB}::before{content:""!important;position:absolute!important;z-index:-1;left:calc(50% - ${aw/2}px)!important;top:7px!important;width:${aw}px!important;height:69px!important;transform:none!important;translate:none!important;opacity:1!important;border-radius:18px!important;background:${n}!important;box-shadow:${sn}!important} ${LS} .nav-item:not(.nav-item--registrar)${AB}::before{background:${d}!important;box-shadow:${sd}!important}`;
const verde=lleno(LGN,'linear-gradient(135deg,#b9e2a2,#84c68b)','inset 0 1.5px 0 rgba(225,255,240,.6),0 3px 7px rgba(0,4,14,.6)','inset 0 1.5px 0 rgba(255,255,255,.75),0 3px 6px rgba(92,54,18,.32)')+`${I}${AB},${LS} .nav-item:not(.nav-item--registrar)${AB}{color:#06281c!important}`;
const verdeicono=`${I}${AB}${IC},${LS} .nav-item:not(.nav-item--registrar)${AB}${IC}{fill:#06281c!important;filter:none!important}`;
const bas=tinta+cols(chico?82:92)+mas(70,2,54);
const V={
a:bas+relieve+metal+verdemetal+raya,
b:bas+fondo(pA)+color+raya,
c:bas+fondo(pA)+verde+verdeicono,
d:bas+relieve+color+raya,
};
const GR=Object.entries({vd:['#3fae80','#17694a','#0a4631','#2a8a63'],cd:['#d98449','#a04d18','#6f2f08','#b9652b'],zd:['#4f86c9','#1f4f8f','#123562','#356cae'],gd:['#6d7480','#3c434e','#22272f','#565d69'],vn:['#c9ffe2','#6fd3a4','#3f9f75','#93e6bd'],cn:['#ffd9b3','#f0a163','#bd6a2c','#f7b47d'],zn:['#d9ecff','#8dbdf3','#5585c4','#a9cffa'],gn:['#ffffff','#c3ccd8','#8d9bab','#dbe4ec']}).map(([k,c])=>`<linearGradient id="bx-${k}" gradientUnits="userSpaceOnUse" x1="5" y1="2" x2="18" y2="22">${c.map((x,i)=>`<stop offset="${[0,.4,.62,1][i]}" stop-color="${x}"/>`).join('')}</linearGradient>`).join('');
const ruta=process.env.R||'gast', niv=process.env.N||'intermedio', out=process.env.O||'/tmp/barra-formas';fs.mkdirSync(out,{recursive:true});
const srv=await levantarServidor(), b=await chromium.launch({executablePath:process.env.CHROMIUM});
try{await Promise.all(['light','dark'].map(async t=>{const c=await b.newContext({...TELEFONO,viewport:{width:W,height:H},baseURL:srv.url,deviceScaleFactor:2,colorScheme:t,serviceWorkers:'block'});await c.addInitScript(x=>localStorage.setItem('fk_theme',x),t);const p=await c.newPage();await p.clock.setFixedTime(HOY);await sembrar(p,process.env.E?estadoBase({perfil:{nombre:'Laura'},cuentas:[],config:{nivel:niv}}):{...ESCENARIO,config:{...ESCENARIO.config,nivel:niv}});await p.goto('/#'+ruta);await p.locator('.sidebar .nav-item').first().waitFor();await asentar(p);await p.addStyleTag({content:base});await p.evaluate(g=>document.body.insertAdjacentHTML('beforeend','<svg width="0" height="0" style="position:absolute"><defs>'+g+'</defs></svg>'),GR);
for(const[k,css]of Object.entries(V)){const h=css?await p.addStyleTag({content:css}):null;await p.waitForTimeout(450);await p.screenshot({path:`${out}/${k}-${t}.png`});if(h)await h.evaluate(e=>e.remove());}}))}finally{await b.close();srv.cerrar()}
