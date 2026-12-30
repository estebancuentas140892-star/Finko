// 7.8 "Quieres agregar algo mas": iconos y tres maneras de ordenarla. Blanco = metal, negro = recorte. Lienzo 64x64.
import {pinta} from './anotar-ideas.mjs';
const W='fill="#fff"',K='fill="#000"',k=n=>`fill="none" stroke="#000" stroke-width="${n}" stroke-linecap="round" stroke-linejoin="round"`,w=n=>`fill="none" stroke="#fff" stroke-width="${n}" stroke-linecap="round" stroke-linejoin="round"`;
const lapiz=t=>`<g transform="${t}"><path d="M-6-27H6a2.500 2.500 0 0 1 2.500 2.500V13L0 29-8.500 13v-37.500A2.500 2.500 0 0 1-6-27z" ${W}/><path d="M-8.500-17H8.500M-8.500 13H8.500" ${k(2.600)}/></g>`;
export const ICO={
detalle:['pizarra',`<path d="M10 13h44a5 5 0 0 1 5 5v26L43 61H10a5 5 0 0 1-5-5V18a5 5 0 0 1 5-5z" ${W}/><path d="M59 44H47a4 4 0 0 0-4 4v13" ${k(2.800)}/><path d="M15 31h34M15 40h20M15 49h14" ${k(3.200)}/><circle cx="32" cy="12" r="12" ${K}/><circle cx="32" cy="10" r="9" ${W}/><path d="M32 19v7" ${w(3.600)}/><circle cx="29" cy="7" r="2.400" ${K}/>`],
foto:['ocre',`<path d="M8 11h9l3.500-6a4 4 0 0 1 3.500-2h16a4 4 0 0 1 3.500 2l3.500 6h9a6 6 0 0 1 6 6v18a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6V17a6 6 0 0 1 6-6z" ${W}/><circle cx="32" cy="20" r="11" ${K}/><circle cx="32" cy="20" r="7.500" ${W}/><circle cx="29.500" cy="17.500" r="2.200" ${K}/><circle cx="53" cy="18.500" r="2.600" ${K}/><path d="M10 34.500h44v7H10z" ${K}/><path d="M15 37h34v22l-4.250 4-4.250-4-4.250 4-4.250-4-4.250 4-4.250-4-4.250 4L15 59z" ${W}/><path d="M22 44.500h20M22 51.500h12" ${k(3)}/>`],
cambiar:['cobre',`<path d="M57.500 37A26 26 0 1 1 49.500 13.500" ${w(6.500)}/><path d="M59.500 2.500v18a2.500 2.500 0 0 1-2.500 2.500H39z" ${W} stroke="#fff" stroke-width="2.500" stroke-linejoin="round"/>${lapiz('translate(31 36) rotate(-45) scale(.62)')}`]};
// Escogidos el 2026-12-30: 3 y 5 de algo-mas-ideas.mjs, y 22 (mochila) de recibo-ideas.mjs.
const ELEGIDOS={detalle:2,foto:16,cambiar:4};
export const iconos=async(L,z=96)=>{const {IC}=await import('./algo-mas-ideas.mjs'),{IC:F}=await import('./recibo-ideas.mjs');return Object.fromEntries(Object.entries(ELEGIDOS).map(([n,i])=>[n,pinta((n==='foto'?F:IC)[n].ideas[i][1],IC[n].color,L,z)]))};
const claro='background:linear-gradient(180deg,#fff,#f7faf8 50%,#d6e1db)!important;box-shadow:inset 0 2px 0 #fff,inset 0 -3px 0 rgb(13 74 56/.2),0 0 6px rgb(13 60 44/.2),0 2px 3px rgb(13 60 44/.2),0 10px 18px -3px rgb(13 60 44/.42)!important;color:#0d3327!important',
piedra='background:linear-gradient(165deg,#4d565f,#3a424a 50%,#2b3239)!important;box-shadow:inset 0 1.5px 0 rgb(255 255 255/.2),inset 0 -2px 0 rgb(0 0 0/.28),0 0 8px rgb(0 0 0/.35),0 7px 14px rgb(0 0 0/.42)!important;color:#f3f7f5!important';
const P='.mano .preg-panel.ocho.ocho';
export const css=`
body.light-theme ${P} button{${claro}}body:not(.light-theme) ${P} button{${piedra}}
${P} button{font-size:min(1.375rem,2.9dvh,5.8vw)!important;line-height:1.15!important}
${P} small{display:block;margin-top:3px;color:inherit!important;opacity:.86;font-size:min(1rem,2.3dvh,4vw)!important;font-weight:400!important}
${P} svg{flex:none;width:var(--z)!important;height:var(--z)!important}
${P} .preg-piezas>button{--z:clamp(44px,10.4dvh,84px)}
${P} .preg-piezas>button:nth-child(1){border-radius:28px 14px!important}${P} .preg-piezas>button:nth-child(2){border-radius:14px 28px!important}
${P}>.preg-plata{--z:clamp(38px,6.8dvh,54px);gap:14px!important;border-radius:14px!important;min-height:min(72px,10.4dvh)!important}
${P}[data-v="B"] .preg-piezas{grid-template-columns:1fr!important}
${P}[data-v="B"] button{flex-direction:row!important;justify-content:flex-start!important;gap:min(20px,4.6vw)!important;padding:8px min(26px,6vw)!important;text-align:left!important;--z:clamp(38px,8.200dvh,66px)!important}
${P}[data-v="B"] .preg-piezas>button:nth-child(1){border-radius:28px 28px 14px 14px!important}${P}[data-v="B"] .preg-piezas>button:nth-child(2){border-radius:14px!important}
${P}[data-v="B"]>.preg-plata{flex:1 1 0!important;min-height:0!important;padding-block:0!important}${P}[data-v="B"] .preg-piezas{flex:2 1 6px!important;grid-auto-rows:1fr!important}
body ${P}[data-v="C"] .preg-piezas{grid-template-columns:repeat(3,minmax(0,1fr))!important}
${P}[data-v="C"] button{font-size:min(1.1875rem,2.6dvh,4.700vw)!important}${P}[data-v="C"] small{display:none}
${P}[data-v="C"] .preg-piezas>button:nth-child(2){border-radius:28px!important}${P}[data-v="C"] .preg-piezas>button:nth-child(3){grid-column:auto!important;border-radius:14px 28px!important}
${P}[data-v="A"],${P}[data-v="A"] .preg-piezas{flex:none!important}
${P}[data-v="A"] .preg-piezas{grid-auto-rows:clamp(92px,18.6dvh,150px)!important}
${P}[data-v="A"] .preg-piezas>button{gap:min(7px,.9dvh)!important;padding:6px!important;--z:clamp(38px,8.4dvh,66px)}
.mano[data-pantalla="preguntas"]:has(.ocho[data-v="A"]) .mano-arriba{flex:1 1 0!important;height:auto!important;min-height:0!important}
body:not(.kid) .mano[data-pantalla="preguntas"]:has(.ocho[data-v="A"]) .anotar__resto{flex:none!important}
.mano:has(.ocho[data-v="A"]) #mano-pie button{min-height:min(66px,8.4dvh)!important}
body .mano[data-pantalla="preguntas"]:has(.ocho[data-v="A"]) .anotar__cuerpo{overflow:visible!important}
body .mano[data-pantalla="preguntas"]:has(.ocho) #mano-pie{background:none!important;box-shadow:none!important}.mano:has(.ocho) #mano-pie button{width:calc(100% + 4px)!important;margin-inline:-2px!important}
body.light-theme .mano #mano-queda{color:#0d3327!important}.mano #mano-queda{font-size:min(1.1875rem,4.900vw)!important;font-weight:600!important}
.mano[data-pantalla="preguntas"]:has(.ocho) .anotar__resto{padding-bottom:3px!important}.mano[data-pantalla="preguntas"]:has(.ocho) .anotar__pie{padding-top:3px!important}
.mano:has(.ocho) #mano-pie button{border-radius:14px 14px 28px 28px!important}`;
export const poner=([ic,v])=>{const p=document.querySelector('.preg-piezas').parentElement;p.classList.add('ocho');p.dataset.v=v;const z=[...p.querySelectorAll('.preg-piezas>button')],pl=p.querySelector('.preg-plata');
const t=(b,i,a,c)=>{b.innerHTML=i+`<span>${a}${c?`<small>${c}</small>`:''}</span>`};t(z[0],ic.detalle,'Escribir qué fue','Si quieres recordarlo');t(z[1],ic.foto,'Guardar recibo','Foto o archivo');t(pl,ic.cambiar,v==='C'?'Cambiar algo':'Cambiar una respuesta',v==='B'?'Lo demás queda igual':'');
if(v==='C')p.querySelector('.preg-piezas').append(pl),pl.classList.remove('preg-plata');
const q=x=>document.querySelector(x),a=q('.preg-yo > .bank-avatar');if(a){const sb=q(a.querySelector('use').getAttribute('href'));a.outerHTML=`<svg viewBox="2.9 3.6 17.900 17" style="width:30px;height:30px;flex:none;margin-left:-4px;filter:drop-shadow(0 1px 1px rgb(0 0 0/.35))">${[...sb.querySelectorAll('path')].map(p=>p.outerHTML).join('')}</svg>`}
const ch=q('.preg-charla');ch.scrollTop=1e5;return[...document.querySelectorAll('.ocho button,#mano-pie button,.preg__q')].filter(b=>b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1).map(b=>b.textContent.trim().slice(0,22)+' '+b.scrollWidth+'/'+b.clientWidth+' '+b.scrollHeight+'/'+b.clientHeight)};
