// Leer documento y Pegar mensaje, con el aspecto de Gaste: Tino pide, la persona toca abajo y sale la factura (ADR 381 D50 y D51). Lo llama casos-tres.mjs con CASOS=leer.
import {css} from './casos.mjs';
const P='.mano .preg-panel.casos',L='body.light-theme ',D='body:not(.light-theme) ';
const mas=`${P}.leer .op{min-height:92px}${P}.leer .op svg{width:52px;height:52px;overflow:visible}${P}.leer .op:nth-child(n){border-radius:14px}${P}.leer .op.a{border-radius:28px 28px 14px 14px!important}${P}.leer .op.z{border-radius:14px 14px 28px 28px!important}
${P} .tip{margin:0;padding:2px 8px 4px;text-align:center;font-size:min(1.0625rem,4.4vw);line-height:1.3;font-weight:500;color:#0d3327}${D}${P} .tip{color:#f3f7f5}
${P} .ej{margin:0;padding:16px 18px;border-radius:28px 28px 14px 14px;font:500 min(1.125rem,4.7vw)/1.4 Onest}${P} .ej small{display:block;font-size:1rem;font-weight:400;margin-bottom:4px;opacity:.9}${L}${P} .ej{background:#c9dfd1;box-shadow:inset 0 2px 5px rgb(13 60 44/.22);color:#0d3327}${D}${P} .ej{background:#1d2227;box-shadow:inset 0 2px 5px rgb(0 0 0/.5);color:#f3f7f5}
${P} .campo{min-height:168px;margin:0;padding:18px;border-radius:28px 28px 14px 14px;font:500 1.25rem/1.4 Onest;background:#fff;color:#4a5a53;box-shadow:inset 0 3px 7px rgb(0 0 0/.24),0 0 0 3px #c98a4a}
${P} .solo{border:0;border-radius:14px 14px 28px 28px;min-height:62px;justify-content:center!important;text-align:center!important}
.mano .preg-ella{white-space:pre-line}.mano .foto{display:block;width:92px;height:112px;margin:-2px 0;padding:10px 8px;border-radius:6px;background:linear-gradient(#fff,#ecebe4);box-shadow:0 2px 5px rgb(0 0 0/.35);transform:rotate(-2deg)}.mano .foto i{display:block;height:5px;margin:0 0 7px;border-radius:2px;background:#8b8f94}.mano .foto i:first-child{height:9px;width:60%;margin:0 auto 10px;background:#33373d}.mano .foto i:last-child{height:11px;width:70%;margin:12px 0 0 auto;background:#33373d}`;
export async function leer(q,tema,tag,w){const {IC,pinta}=await import('./mov2.mjs'),{iconos}=await import('./ocho.mjs'),luz=tema==='light',sel=process.env.MOVI.split(',').map(n=>n-1),K=Object.keys(IC),de=k=>pinta(IC[k].ideas[sel[K.indexOf(k)]][1],IC[k].color,luz,56);
 const ic={foto:de('documento'),mano:de('mano'),msj:de('mensaje'),archivo:(await iconos(luz,56)).foto};
 await q.addStyleTag({content:css+mas});
 const op=(i,a,b,c='')=>`<button class="op ${c}">${i}<span>${a}${b?`<small>${b}</small>`:''}</span></button>`,si=t=>`<button class="si">${t}</button>`,TIRA=JSON.parse((await import('node:fs')).readFileSync(`/tmp/t/tira-${tema}.json`));await q.addStyleTag({content:TIRA.css});
 const FOTO='<span class="foto"><i></i><i></i><i></i><i></i><i></i></span>',V={
 'leer':[[],'Muéstrame la\nfactura o el recibo',op(ic.foto,'Tomar una foto','','a')+op(ic.archivo,'Escoger un archivo','','z')+''],
 'leyendo':[[["Muéstrame la\nfactura o el recibo",FOTO]],'Ya la estoy leyendo',TIRA.html+'<button class="op solo z">Cancelar</button>'],
 'no-se-lee':[[["Muéstrame la\nfactura o el recibo",FOTO]],'No alcanzo a leerla\n¿Otra vez?',op(ic.foto,'Tomar otra foto','Con más luz y de cerca','a')+op(ic.archivo,'Escoger un archivo','')+op(ic.mano,'Anotar a mano','','z')],
 'mensaje':[[],'Pega el mensaje\nde tu banco','<p class="ej">“Pagaste $50.000 en Restaurante La Brasa con tu cuenta Nequi”</p><p class="tip">Cópialo antes, desde tus mensajes</p>'+si('Pegar mensaje')],
 'mensaje-pegar':[[],'Pégalo tú aquí abajo','<p class="campo">Deja el dedo aquí y toca Pegar</p>'+si('Seguir')],
 'mensaje-no':[[["Pega el mensaje\nde tu banco",'<span>Tu clave de ingreso cambió</span>']],'Ahí no veo un gasto\n¿Pegamos otro?',op(ic.msj,'Pegar otro mensaje','','a')+op(ic.mano,'Anotar a mano','','z')]};
 for(const [n,[T,p,h]] of Object.entries(V)){
  const e=await q.evaluate(([T,p,h])=>{const s=x=>document.querySelector(x),l=s('#preg-lleva');window.__t??=l.querySelector('.preg-turno').cloneNode(true);l.replaceChildren(...T.map(([a,b])=>{const t=window.__t.cloneNode(true);t.querySelector('.preg-ella').textContent=a;t.querySelector('.preg-yo').innerHTML=b;return t}));s('.preg__q').textContent=p;const n=s('.preg-panel');n.className='preg-panel casos leer';n.innerHTML=h;
   return[...document.querySelectorAll('.casos *,.preg-yo,.preg-ella,.preg__q')].filter(b=>!b.closest('svg')&&(b.scrollWidth>b.clientWidth+1&&b.clientWidth)||b.getBoundingClientRect().right>innerWidth).map(b=>b.className+' '+b.textContent.slice(0,30))},[T,p,h]);
  if(e.length)console.log(n,tema,w,e);await q.waitForTimeout(300);await q.evaluate(()=>{const c=document.querySelector('.preg-charla');if(c)c.scrollTop=1e5});await q.screenshot({path:`/tmp/t/g-${tag}-${n}-${tema}.png`})}}
