// "Cambiar una respuesta": tres maneras. 1 tocas tu globo, 2 en casillas, 3 en renglones.
const claro='background:linear-gradient(180deg,#fff,#f7faf8 50%,#d6e1db)!important;box-shadow:inset 0 2px 0 #fff,inset 0 -3px 0 rgb(13 74 56/.2),0 0 6px rgb(13 60 44/.2),0 2px 3px rgb(13 60 44/.2),0 10px 18px -3px rgb(13 60 44/.42)!important;color:#0d3327!important',
piedra='background:linear-gradient(165deg,#4d565f,#3a424a 50%,#2b3239)!important;box-shadow:inset 0 1.5px 0 rgb(255 255 255/.2),inset 0 -2px 0 rgb(0 0 0/.28),0 0 8px rgb(0 0 0/.35),0 7px 14px rgb(0 0 0/.42)!important;color:#f3f7f5!important';
const P='.mano .preg-panel.doce',L='body.light-theme ',D='body:not(.light-theme) ',M='.mano[data-pantalla="preguntas"]:has(.doce)';
export const css=`
${P}{display:flex!important;flex-direction:column!important;gap:8px!important;flex:none!important}
${P} .guia{margin:2px 0;text-align:center;font-size:17px;line-height:24px;font-weight:600;color:#f3f7f5}${L}${P} .guia{color:#0d3327}
${P} .cua{display:grid;grid-template-columns:1fr 1fr;gap:8px}
${P} .op{border:0;border-radius:14px;padding:6px 12px;font:600 20px/1.15 Onest!important;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;height:88px;text-align:center}
${L}${P} .op{${claro}}${D}${P} .op{${piedra}}
${P} .op small{font-size:15px;font-weight:400;opacity:.86}
${P} .op.i{border-radius:28px 14px 14px 14px}${P} .op.d{border-radius:14px 28px 14px 14px}${P} .op.w{grid-column:1/-1;height:70px}
${P}[data-w="3"] .op{flex-direction:row;height:62px;justify-content:space-between;padding:0 18px 0 22px}${P}[data-w="3"] .op.i{border-radius:28px 28px 14px 14px}${P}[data-w="3"] .op small{font-size:17px}${P}[data-w="3"] .op b{margin-left:auto;font-weight:600}
${P}[data-w="3"] .op svg{width:20px;height:20px;margin-left:12px;opacity:.8;flex:none}
${M} .mano-arriba{flex:1 1 0!important;height:auto!important;min-height:0!important}
body:not(.kid) ${M} .anotar__resto{flex:none!important;padding-bottom:4px!important}
body ${M} .anotar__cuerpo{overflow:visible!important}
body ${M} #mano-pie{background:none!important;box-shadow:none!important;padding-top:4px!important}.mano:has(.doce) #mano-pie button{width:calc(100% + 4px)!important;margin-inline:-2px!important;min-height:62px!important;border-radius:14px 14px 28px 28px!important}
.mano:has(.doce[data-w="1"]) #mano-pie button{border-radius:28px!important}
.mano:has(.doce) #preg-sub{display:none!important}
.mano:has(.doce[data-w="1"]) .preg-ahora{display:none!important}
.mano .preg-cara--yo svg{width:24px;height:24px}
.mano:has(.doce[data-w="1"]) .preg-yo,.mano:has(.doce[data-w="1"]) .preg-cara--yo{box-shadow:inset 0 1.5px 0 rgb(255 226 140/.45),0 7px 14px rgb(0 0 0/.38)!important}`;
const lapiz='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14.800 4.200 19.800 9.200 8.600 20.400 3 21.500l1.100-5.600zM16.200 2.800a1.900 1.900 0 0 1 2.700 0l2.300 2.300a1.900 1.900 0 0 1 0 2.700l-.6.6-5-5z"/></svg>';
export const poner=([w,lap])=>{const q=x=>document.querySelector(x),p=q('.preg-panel');p.classList.remove('ocho');p.classList.add('doce');p.dataset.w=w;
const R=[['Para qué','Restaurantes'],['Fue','Un deseo'],['Cuánto','$50.000'],['Con qué','Nequi'],['Cuándo','Hoy']];
const pie=q('#mano-pie button');pie.querySelector('svg')?.remove();pie.querySelector('span').textContent='Dejar todo así';
if(w==='1'){p.innerHTML='<p class="guia">Toca lo que quieras cambiar</p>';
const T=[...document.querySelectorAll('.preg-turno')],t=T[0].cloneNode(true);T[0].querySelectorAll('.preg-yo :is(img,i,b,.preg-pegado,[class*=sticker],[class*=sello])').forEach(x=>x.remove());
t.querySelector('.preg-ella').textContent='¿Necesidad o deseo?';t.querySelector('.preg-yo').innerHTML='<span>Un deseo</span>';T[0].after(t);
document.querySelectorAll('.preg-cara--yo').forEach(c=>c.innerHTML=lap)}
else{q('.preg__q').textContent='¿Qué quieres cambiar?';
p.innerHTML=w==='2'?`<div class="cua">${R.map(([a,b],i)=>`<button class="op ${['i','d','','','w'][i]}"><small>${a}</small>${b}</button>`).join('')}</div>`:R.map(([a,b],i)=>`<button class="op ${i?'':'i'}"><small>${a}</small><b>${b}</b>${lap}</button>`).join('')}
q('.preg-charla').scrollTop=1e5;return[...document.querySelectorAll('.doce button,.preg-yo')].filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.textContent)};
export const LAP=lapiz;
