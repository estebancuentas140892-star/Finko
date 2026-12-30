// "Quieres agregar algo mas" con algo ya puesto. 1 visto en la casilla, 2 lo hecho sale del panel, 3 casilla hundida. T = la 1 con las dos.
const P='.mano .preg-panel.ocho.ocho',L='body.light-theme ',D='body:not(.light-theme) ';
export const css=`
${P} .preg-piezas{grid-auto-rows:164px!important}${P} .hecho svg{--z:54px}
${P} .hecho{position:relative!important;overflow:visible!important}
${P} .hecho>i{position:absolute;top:-6px;right:10px;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:#0f7a55;box-shadow:0 2px 5px rgb(0 0 0/.35)}
${P} .hecho>i svg{width:16px!important;height:16px!important}
${L}${P}[data-w="3"] .hecho{background:#c3d6ca!important;box-shadow:inset 0 3px 7px rgb(13 60 44/.35)!important}${D}${P}[data-w="3"] .hecho{background:#14181c!important;box-shadow:inset 0 3px 8px #000,inset 0 -1px 0 rgb(255 255 255/.12)!important}
${P}[data-w="2"] .preg-piezas{grid-template-columns:1fr!important}${P}[data-w="2"] .preg-piezas>button{border-radius:28px 28px 14px 14px!important;flex-direction:row!important;gap:16px!important;--z:62px!important}
${P}[data-w="2"] .preg-piezas>button span{text-align:left}
.mano .rec{width:64px;height:78px;border-radius:5px;background:repeating-linear-gradient(180deg,transparent 0 7px,rgb(40 44 50/.55) 7px 9px) 8px 12px/36px 40px no-repeat,linear-gradient(#25282d 0 0) 8px 60px/48px 7px no-repeat,#fbfaf5;box-shadow:0 2px 5px rgb(0 0 0/.35);transform:rotate(-3deg)}`;
export const poner=([w])=>{const q=x=>document.querySelector(x),p=q('.preg-panel');p.dataset.w=w;const z=[...p.querySelectorAll('.preg-piezas>button')],
turno=(a,b)=>`<div class="preg-turno"><span class="preg-cara"></span>${a?`<p class="preg-ella">${a}</p>`:''}<p class="preg-yo">${b}</p><span class="preg-cara preg-cara--yo">L</span></div>`;
const ult=[...document.querySelectorAll('.preg-turno')].pop();
ult.insertAdjacentHTML('afterend',turno('¿Qué fue?','<span>Almuerzo con Laura</span>')+(w==='T'?turno('¿Tienes el recibo?','<span class="rec"></span>'):''));
const chulo='<i><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.500 10 18 20 6.500"/></svg></i>',
hecho=(b,a,c)=>{b.classList.add('hecho');b.querySelector('span').innerHTML=`${a}<small>${c}</small>`;if(w!=='3')b.insertAdjacentHTML('beforeend',chulo)};
if(w==='2')z[0].remove();else hecho(z[0],'Almuerzo con Laura','Cambiar');
if(w==='T'){hecho(z[1],'Recibo listo','Ver o quitar');q('.preg__q').textContent='Ya está todo'}
q('#mano-pie button span').textContent=w==='T'?'Generar la factura':'No, generar la factura';
return[...document.querySelectorAll('.ocho button,#mano-pie button,.preg__q')].filter(b=>b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+4).map(b=>b.textContent.trim()+b.scrollHeight+'/'+b.clientHeight)};
