// "Escribir que fue": tres maneras. A mensaje, B casilla en el panel, C renglones. K = A con el teclado del celular abierto.
const claro='background:linear-gradient(180deg,#fff,#f7faf8 50%,#d6e1db)!important;box-shadow:inset 0 2px 0 #fff,inset 0 -3px 0 rgb(13 74 56/.2),0 0 6px rgb(13 60 44/.2),0 2px 3px rgb(13 60 44/.2),0 10px 18px -3px rgb(13 60 44/.42)!important;color:#0d3327!important',
piedra='background:linear-gradient(165deg,#4d565f,#3a424a 50%,#2b3239)!important;box-shadow:inset 0 1.5px 0 rgb(255 255 255/.2),inset 0 -2px 0 rgb(0 0 0/.28),0 0 8px rgb(0 0 0/.35),0 7px 14px rgb(0 0 0/.42)!important;color:#f3f7f5!important';
const P='.mano .preg-panel.diez',L='body.light-theme ',D='body:not(.light-theme) ';
export const css=`
${P}{display:flex!important;flex-direction:column!important;gap:8px!important;flex:none!important}
${P} .guia{margin:0;text-align:center;font-size:16px;line-height:22px;font-weight:500;color:#f3f7f5}${L}${P} .guia{color:#0d3327}
${P} .cua{display:grid;grid-template-columns:1fr 1fr;gap:8px}
${P} .op{border:0;height:var(--a,74px);padding:6px 12px;font:600 19px/1.15 Onest!important;border-radius:14px;display:flex;align-items:center;justify-content:center;text-align:center}
${L}${P} .op{${claro}}${D}${P} .op{${piedra}}
${P} .op.i{border-radius:28px 14px 14px 14px}${P} .op.d{border-radius:14px 28px 14px 14px}
${P}[data-v=A] .op{--a:104px;font-size:21px!important}${P}[data-v=B] .op{--a:88px;font-size:20px!important}
${P}[data-v=C] .op{--a:67px;font-size:21px!important}${P}[data-v=C] .op.i{border-radius:28px 28px 14px 14px}
${P} .otra{border:0;height:70px;display:flex;align-items:center;justify-content:center;gap:12px;border-radius:14px 14px 28px 28px;font:600 21px Onest!important;color:#ffe28c!important;background:linear-gradient(180deg,#612d11,#3e1a07);box-shadow:inset 0 1.5px 0 rgb(255 226 140/.25),0 6px 12px rgb(0 0 0/.35)}
${P} .campo{height:74px;border-radius:28px 28px 14px 14px;display:flex;align-items:center;padding:0 22px;font:600 21px Onest;background:#fff;color:#5d6f67;box-shadow:inset 0 3px 7px rgb(13 60 44/.35),inset 0 0 0 1px rgb(13 60 44/.1)}
${D}${P} .campo{background:#15191d;color:#b9c4c0;box-shadow:inset 0 3px 8px #000,inset 0 -1px 0 rgb(255 255 255/.12)}
${P}[data-v=B] .op{border-radius:14px!important}
.cur{display:inline-block;width:2.5px;height:1.15em;margin-right:3px;background:#ffd95e;border-radius:2px;vertical-align:-.2em}${L}${P} .cur{background:#0b5c3f}
.mano:has(.diez) #mano-pie button{border-radius:14px 14px 28px 28px!important}
.mano:has(.diez[data-v=C]) #mano-pie{display:none!important}
.mano:has(.diez[data-v=K]) #mano-pie{display:none!important}
.mano[data-pantalla="preguntas"]:has(.diez):not(:has(.diez[data-v=K])) .mano-arriba{flex:1 1 0!important;height:auto!important;min-height:0!important}
body:not(.kid) .mano[data-pantalla="preguntas"]:has(.diez) .anotar__resto{flex:none!important;padding-bottom:4px!important}
body .mano[data-pantalla="preguntas"]:has(.diez) .anotar__cuerpo{overflow:visible!important}
body .mano[data-pantalla="preguntas"]:has(.diez) #mano-pie{background:none!important;box-shadow:none!important;padding-top:4px!important}.mano:has(.diez) #mano-pie button{width:calc(100% + 4px)!important;margin-inline:-2px!important;min-height:66px!important}
.mano:has(.diez) #preg-sub{display:none!important}
.mano .preg-turno.escribe{display:grid!important;grid-template-columns:minmax(0,1fr) 50px!important;gap:8px;align-items:end;margin-top:10px;width:100%}
.mano .escribe .preg-yo.preg-yo{grid-column:1!important;grid-row:1!important;justify-self:stretch!important;max-width:none!important;min-height:74px;margin:0!important;display:flex;align-items:center;justify-content:flex-start;font-size:21px!important;padding:10px 20px!important;color:#ffe9b0!important}
.mano .escribe .preg-cara--yo{grid-column:2!important;grid-row:1!important;align-self:end}
.kb{position:absolute;left:0;right:0;bottom:0;height:292px;padding:9px 4px 34px;background:#d3d6dc;display:flex;flex-direction:column;gap:10px;z-index:50}${D}.kb{background:#2c2d30}
.kb div{display:flex;gap:6px;justify-content:center;flex:1}.kb i{flex:1;max-width:34px;border-radius:5px;background:#fff;color:#111;font:400 22px system-ui;display:grid;place-items:center;box-shadow:0 1px 0 rgb(0 0 0/.35)}${D}.kb i{background:#6a6b6f;color:#fff}
.kb i.w{max-width:none;flex:1.5;font-size:16px;background:#adb2bd}${D}.kb i.w{background:#46474b}.kb i.sp{flex:5;max-width:none;font-size:16px}.kb i.ok{flex:2.2;max-width:none;font:600 17px system-ui;background:#17473b!important;color:#ffe28c!important}
`;
export const poner=([v])=>{const q=x=>document.querySelector(x),p=q('.preg-panel');p.classList.remove('ocho');p.classList.add('diez');p.dataset.v=v;
const S=['Almuerzo de trabajo','Comida rápida','Domicilio','Cena en familia'],op=(t,c='')=>`<button class="op ${c}">${t}</button>`,cur='<span class="cur"></span>';
const cua=`<div class="cua">${S.map((t,i)=>op(t,['i','d'][i])).join('')}</div>`;
p.innerHTML=v==='A'?`<p class="guia">O escoge uno</p>${cua}`:v==='B'?`<div class="campo">${cur}Almuerzo con Laura</div><p class="guia">O escoge uno</p>${cua}`:v==='C'?`${S.map((t,i)=>op(t,i?'':'i')).join('')}<button class="otra">Escribir otra cosa</button>`:'';
q('.preg__q').textContent='¿Qué fue?';
const a=q('.preg-ahora'),pie=q('#mano-pie button');pie.querySelector('span').textContent='Listo';pie.querySelector('svg')?.remove();
if(v==='A'||v==='K'){const t=document.createElement('div');t.className='preg-turno escribe';t.innerHTML=`<p class="preg-yo"><span>${v==='K'?'Almuerzo con La'+cur.replace('margin','x'):cur+'Escríbelo aquí'}</span></p><span class="preg-cara preg-cara--yo">L</span>`;a.after(t)}
if(v==='K'){p.style.display='none';const m=q('.mano'),k=document.createElement('div');k.className='kb';k.innerHTML=['qwertyuiop','asdfghjklñ'].map(r=>`<div>${[...r].map(x=>`<i>${x}</i>`).join('')}</div>`).join('')+`<div><i class="w">⇧</i>${[...'zxcvbnm'].map(x=>`<i>${x}</i>`).join('')}<i class="w">⌫</i></div><div><i class="w">123</i><i class="sp">espacio</i><i class="ok">Listo</i></div>`;(q('.mano .anotar')||m).append(k);const c=q('.anotar__resto');if(c)c.style.cssText='display:none!important';const w=q('.mano-arriba');w.style.setProperty('flex','none','important');w.style.setProperty('height','429px','important')}
q('.preg-charla').scrollTop=1e5;
return[...document.querySelectorAll('.diez button,.diez .campo,.escribe p')].filter(b=>b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1).map(b=>b.textContent)};
