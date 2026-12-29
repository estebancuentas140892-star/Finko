// "¿Cuando fue?" (7.7): fondo sin azul, conversacion clara, letras grandes, iconos de Hoy y Otro dia.
// node cf.mjs etiqueta charla(a|b) hoy(1|2|3) otro(A|B|C) temas ancho alto zoom fecha
import { createRequire } from 'module';
const {chromium}=createRequire('/home/user/Finko/')('playwright');
const {estadoBase,sembrar}=await import('/home/user/Finko/tests/e2e/helpers/estado.js');
const [,,tag='x',CH='a',H='1',O='A',temas='light,dark',w='393',h='787',zoom='1',fecha='2026-12-22']=process.argv;
const css=`
.mano .preg-lista--dias>button{gap:min(20px,4.6vw)!important}
.mano .preg-lista--dias > button > span:not(.preg-hoja){font-size:min(2.5rem,5.3dvh,10.6vw)!important;line-height:1.05!important}
.mano .preg-lista--dias small{font-size:min(1.5rem,3.3dvh,6.4vw)!important;font-weight:var(--fk-font-medium)!important;margin-top:5px;line-height:1.15}
.preg-hoja{width:clamp(56px,12.2dvh,98px)!important}.preg-hoja[data-arrancada]>b{font-size:clamp(28px,5.9dvh,49px)!important}
.hoy{flex:none!important;width:clamp(56px,12.2dvh,98px)!important;height:clamp(56px,12.2dvh,98px)!important;overflow:visible;filter:drop-shadow(0 3px 2.5px rgb(0 0 0/.3))}
.hoy text{font-family:Onest,var(--fk-font-display);font-weight:800;letter-spacing:-.03em;text-anchor:middle}
.mano .preg-panel>.preg-otra{font-size:min(1.5rem,6.6vw)!important;min-height:min(72px,10.4dvh)!important}.od{flex:none;width:min(42px,6.4dvh);height:min(42px,6.4dvh);filter:drop-shadow(0 1.5px 1px rgb(0 0 0/.4))}
.mano .preg-ella,.mano .preg-yo{font-size:min(1.3125rem,5.8vw)!important}.mano .preg__q,.mano .preg-ahora>label{font-size:min(1.75rem,3.9dvh,7.2vw)!important}
body:not(.light-theme) .mano .preg-lista>button:not(.preg-otra){background:linear-gradient(165deg,#4d565f,#3a424a 50%,#2b3239)!important;box-shadow:inset 0 1.5px 0 rgb(255 255 255/.2),inset 0 -2px 0 rgb(0 0 0/.28),0 0 8px rgb(0 0 0/.35),0 7px 14px rgb(0 0 0/.42)!important;color:#f3f7f5!important}
body:not(.light-theme) .mano .preg-lista>button small{color:#dbe3e0!important}body:not(.light-theme) .mano .preg-hoja{--es-1:#bb6e3c;--es-2:#8a4a22}
body .mano .preg-charla:not([data-tino]){padding-bottom:12px!important}.mano[data-pantalla="preguntas"] .mano-arriba{padding-bottom:4px!important}
/* claro: el fondo aprobado de la app, no el de las teclas */
body.light-theme:not(.kid) .mano[data-pantalla="preguntas"]:not([data-paso="2"]) .anotar__resto{background:linear-gradient(180deg,#e9ede3,#e2e9df)!important;box-shadow:none!important}
body.light-theme .mano[data-pantalla="preguntas"] .anotar__cuerpo{background:#c3cdbc!important}
body.light-theme .mano .preg-lista>button:not(.preg-otra){background:linear-gradient(180deg,#fff,#fdfdfa 55%,#eceee6)!important;box-shadow:inset 0 2px 0 #fff,inset 0 -3px 0 rgb(70 72 52/.16),0 0 5px rgb(60 62 42/.14),0 8px 14px -3px rgb(60 62 42/.3)!important}
body.light-theme .mano[data-pantalla="preguntas"] .mano-arriba{background:linear-gradient(180deg,#f3efe2,#faf7ee)!important;box-shadow:0 5px 12px rgb(60 62 42/.24)!important}
body.light-theme .mano :is(.preg-ella,.preg__q,.preg-ahora>label){${CH==='a'?'background:#fff!important;box-shadow:inset 0 -2px 2px rgb(70 72 52/.1),0 1px 2px rgb(60 62 42/.18),0 5px 12px rgb(60 62 42/.22)!important':'background:linear-gradient(170deg,#1f7a58,#145a42 60%,#0f4936)!important;color:#fff!important;box-shadow:inset 0 2px 2px -1px rgb(255 255 255/.4),inset 0 -2.5px 2px -1px rgb(0 0 0/.3),0 4px 9px rgb(60 62 42/.32)!important'}}
body.light-theme .mano .preg-yo{box-shadow:inset 0 2px 2px -1px rgb(255 255 255/.4),inset 0 -2.5px 2px -1px rgb(0 0 0/.35),0 4px 9px rgb(60 62 42/.32)!important}
body.light-theme .mano .preg-cara{box-shadow:inset 0 1.5px 1px rgb(255 255 255/.4),inset 0 -2.5px 2px rgb(0 0 0/.2),0 3px 7px rgb(60 62 42/.35)!important}`;
const poner=([H,O])=>{const L=document.body.classList.contains('light-theme'),q=s=>document.querySelector(s),a=q('.preg-lista--dias .preg-hoja'),n=a.textContent.trim();
const c=L?['#a85a30','#7f3d19','#5c260c','#8a4520','#431b08']:['#e0a071','#bb6e3c','#8a4a22','#c57c49','#5f2f12'],mes='DIC';
const g=`<defs><linearGradient id="h1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".34" stop-color="${c[1]}"/><stop offset=".58" stop-color="${c[2]}"/><stop offset=".78" stop-color="${c[3]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient><linearGradient id="h2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf6"/><stop offset="1" stop-color="#eadfc8"/></linearGradient><linearGradient id="h3" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#ffeaa6"/><stop offset=".5" stop-color="#f3bf45"/><stop offset="1" stop-color="#b97f1c"/></linearGradient></defs>`;
const S={
// taco de pared: hojas debajo, lomo dorado y ojal
1:`<path d="M9 20h46v34a6 6 0 0 1-6 6H15a6 6 0 0 1-6-6z" fill="${c[4]}"/><path d="M8 18h48v31.500a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6z" fill="#e9dcc2"/><path d="M7 17h50v28.500a6 6 0 0 1-6 6H13a6 6 0 0 1-6-6z" fill="url(#h1)" stroke="${L?'#fff':'#3a424a'}" stroke-width="1"/><path fill-rule="evenodd" d="M12 6h40a7 7 0 0 1 7 7v5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-5a7 7 0 0 1 7-7zM32 9.200a3.300 3.300 0 1 0 .01 0z" fill="url(#h3)"/><text x="31.500" y="45" font-size="27" fill="#fff">${n}</text>`,
// almanaque: el mes arriba y la hoja de papel
2:`<rect x="6" y="9" width="52" height="50" rx="8" fill="${c[4]}"/><rect x="6" y="6" width="52" height="50" rx="8" fill="url(#h2)"/><path d="M14 6h36a8 8 0 0 1 8 8v8H6v-8a8 8 0 0 1 8-8z" fill="url(#h1)"/><text x="32" y="18.700" font-size="12.500" fill="#fff" style="letter-spacing:.06em">${mes}</text><text x="31.500" y="49" font-size="29" fill="#6b2f10">${n}</text>`,
// hoja entera, colgada de una puntilla
3:`<path d="M14 21L32 6l18 15" fill="none" stroke="url(#h3)" stroke-width="2.800" stroke-linejoin="round" stroke-linecap="round"/><circle cx="32" cy="5.500" r="4.300" fill="url(#h3)"/><rect x="6" y="18" width="52" height="42" rx="8" fill="url(#h1)"/><rect x="6" y="18" width="52" height="8" rx="4" fill="url(#h3)"/><text x="31.500" y="52.500" font-size="28" fill="#fff">${n}</text>`};
const t=document.createElement('template');t.innerHTML=`<svg class="preg-hoja hoy" viewBox="0 0 64 64">${g}${S[H]}</svg>`;a.replaceWith(t.content);
const f='fill="url(#ho)"',pt=(l,r=1.500)=>l.map(([x,y])=>`<rect x="${x-r}" y="${y-r}" width="${2*r}" height="${2*r}" rx=".7" ${f}/>`).join('');
const cab='<path fill-rule="evenodd" d="M6.500 5h19a4 4 0 0 1 4 4v17.500a4 4 0 0 1-4 4h-19a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4zM5.500 12.500v13.600a1.500 1.500 0 0 0 1.500 1.500h18a1.500 1.500 0 0 0 1.500-1.500V12.500z" fill="url(#ho)"/><rect x="8.300" y="1.800" width="3.200" height="6.200" rx="1.600" fill="url(#ho)" stroke="#6b2c0d" stroke-width="1"/><rect x="20.500" y="1.800" width="3.200" height="6.200" rx="1.600" fill="url(#ho)" stroke="#6b2c0d" stroke-width="1"/>';
const Q={
A:'<path fill-rule="evenodd" d="M6 4h20a4 4 0 0 1 4 4v18.500a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4zM2 10.200v1.800h28v-1.800z" fill="url(#ho)"/><g fill="#6b2c0d"><rect x="5.400" y="14.800" width="4" height="4" rx="1"/><rect x="5.400" y="22" width="4" height="4" rx="1"/></g><path d="M22.500 15.100a6 6 0 1 0 3.200 3.900" fill="none" stroke="#6b2c0d" stroke-width="2.200" stroke-linecap="round"/><rect x="17.800" y="18.700" width="4.400" height="4.400" rx="1.100" fill="#6b2c0d"/><rect x="8" y="1.400" width="3.400" height="6" rx="1.700" fill="url(#ho)" stroke="#6b2c0d" stroke-width="1.100"/><rect x="20.600" y="1.400" width="3.400" height="6" rx="1.700" fill="url(#ho)" stroke="#6b2c0d" stroke-width="1.100"/>',
B:cab+'<path d="M12.300 15.200l-4 4 4 4M9 19.200h9.200a3.300 3.300 0 0 1 0 6.600" transform="translate(1.200 -.8)" fill="none" stroke="url(#ho)" stroke-width="2.700" stroke-linecap="round" stroke-linejoin="round"/>',
C:'<g>'+cab+pt([[9,16.500],[14,16.500],[9,21.500]],1.400)+'</g><circle cx="20.500" cy="20" r="8" fill="#7a3614"/><path fill-rule="evenodd" d="M20.500 13a7 7 0 0 1 5.700 11l4.500 4.500a1.700 1.700 0 0 1-2.400 2.400l-4.500-4.500a7 7 0 1 1-3.300-13.400zm0 2.800a4.200 4.200 0 1 0 0 8.400 4.200 4.200 0 0 0 0-8.400z" fill="url(#ho)"/>'};
q('.preg-otra .anota-dibujo').outerHTML=`<svg class="od" viewBox="0 0 32 32"><defs><linearGradient id="ho" gradientUnits="userSpaceOnUse" x1="4" y1="2" x2="24" y2="31"><stop offset="0" stop-color="#fff3c4"/><stop offset=".5" stop-color="#ffd95e"/><stop offset="1" stop-color="#eab43a"/></linearGradient></defs>${Q[O]}</svg>`;
const v=q('.preg-yo > .bank-avatar');if(v){const sb=q(v.querySelector('use').getAttribute('href'));v.outerHTML=`<svg viewBox="2.9 3.6 17.900 17" style="width:30px;height:30px;flex:none;margin-left:-4px;filter:drop-shadow(0 1px 1px rgb(0 0 0/.35))">${[...sb.querySelectorAll('path')].map(p=>p.outerHTML).join('')}</svg>`}
q('.preg-charla').scrollTop=9999;
return[...document.querySelectorAll('.preg-lista--dias>button,.preg-otra,.preg__q,.preg-ahora>label,.anotar__cuerpo')].filter(b=>b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1).map(b=>b.className+' '+b.scrollHeight+'/'+b.clientHeight)};
const cta=(nombre,saldo,i)=>({id:'c'+i,nombre,banco:nombre,tipo:'Ahorros',saldo,activa:true});
const b=await chromium.launch();
await Promise.all(temas.split(',').map(async tema=>{const x=await b.newContext({viewport:{width:+w,height:+h},deviceScaleFactor:2});const q=await x.newPage();q.setDefaultTimeout(12000);await x.route(u=>!/localhost/.test(u.host),r=>r.abort());q.on('pageerror',e=>console.log('ERR',e.message));
await q.clock.setFixedTime(new Date(fecha+'T10:00:00'));await q.addInitScript(t=>localStorage.setItem('fk_theme',t),tema);
await sembrar(q,estadoBase({perfil:{nombre:'Laura'},config:{nivel:'principiante'},cuentas:[['Bancolombia',1e6],['Nequi',2e5],['Efectivo',8e4]].map(([n,s],i)=>cta(n,s,i))}));
await q.goto('http://localhost:8081/');await q.waitForTimeout(900);await q.addStyleTag({content:css+(zoom==='1'?'':`html{font-size:${zoom*100}%!important}`)});
const c=async s=>{await q.click(s);await q.waitForTimeout(400)};
for(const s of ['.nav-item--registrar','.ent [data-tipo="gasto"]','.ent [data-action="apunte-escribir"]','.preg-panel [data-valor="Restaurantes"]','.preg-opciones [data-valor="gusto"]'])await c(s);
for(const t of ['5','0','000'])await q.click(`#mano-teclas [data-tecla="${t}"]`);await c('#mano-pie button');await c('.preg-panel [data-valor="c1"]');await q.waitForTimeout(400);
const r=await q.evaluate(poner,[H,O]);if(r.length)console.log(tag,tema,w,r);await q.waitForTimeout(250);await q.screenshot({path:`/tmp/t/cf-${tag}-${tema}.png`});await x.close()}));await b.close();
