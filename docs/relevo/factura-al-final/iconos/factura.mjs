// 7.9 La factura de Gaste con el aspecto de las otras ocho. A: barra cafe. B: titulo grande, sin barra. C: sin panel, todo sobre el fondo.
import {readFileSync} from 'node:fs';
const D='body.light-theme .fsel.nv',N='body:not(.light-theme) .fsel.nv',X='.modal-overlay.fsel.nv.nv';
const alto=n=>`url(data:image/webp;base64,${readFileSync('/tmp/t/fondo-alto'+n+'.webp').toString('base64')}) center bottom/cover no-repeat`;
// Escogidos el 2026-12-30: 4 y 1 de factura-ideas.mjs.
export const iconos=async L=>{const {IC,pinta}=await import('./factura-ideas.mjs');return[pinta(IC.deshacer.ideas[3][1],IC.deshacer.color,L,64),pinta(IC.otro.ideas[0][1],IC.otro.color,L,64)]};
export const css=()=>`
body ${X}{background:#7fa793!important}${N}.nv.nv{background:#050607!important}
${X} .fsel__hoja{background:none!important}
.nv .nv-arriba{position:relative;z-index:1;display:flex;flex:1 1 0;flex-direction:column;min-height:0;box-sizing:border-box;margin-bottom:9px;border-radius:0 0 28px 28px;overflow:hidden}
${D} .nv-arriba{background:${alto('')};box-shadow:0 5px 12px rgb(13 60 44/.35),inset 0 -16px 20px -14px rgb(255 212 100/.8)}
${N} .nv-arriba{background:${alto('-l')};box-shadow:0 6px 14px rgb(0 0 0/.6),inset 0 -16px 20px -15px rgb(255 200 74/.4)}
.nv .fsel__cab{position:relative;z-index:2}.nv .fsel__cab h2{color:#ffe28c}
.nv .fsel__ranura{width:calc(100% - 24px)!important;margin-top:auto!important;visibility:visible!important}.nv .fsel__boca{flex:0 1 auto!important;margin-bottom:auto!important}
.nv .fsel__papel.fac{margin-bottom:14px!important}
.nv[data-v="A"] .fsel__cab{border-radius:0 0 28px 28px;box-shadow:0 4px 10px rgb(0 0 0/.35),inset 0 -2px 3px rgb(0 0 0/.3);background:radial-gradient(70% 120% at 80% 0,#6e3415,transparent),linear-gradient(180deg,#58280f,#3e1a07)}
.nv[data-v="A"] .nv-arriba{margin-top:-28px;padding-top:28px}
.nv:not([data-v="A"]) .fsel__cab{height:auto!important;min-height:58px;padding:min(22px,2.6dvh) 76px 0!important}
.nv:not([data-v="A"]) .fsel__cab h2{font-size:min(1.75rem,3.9dvh,7.2vw)!important;font-weight:700!important;line-height:1.1!important;background:linear-gradient(180deg,#fff3c4,#f6cb50 48%,#e0a62c);-webkit-background-clip:text;background-clip:text;color:transparent!important;filter:drop-shadow(0 2px 3px rgb(0 0 0/.45))}
${D}:not([data-v="A"]) .fsel__cab h2{background:linear-gradient(180deg,#127a52,#0a4a33);-webkit-background-clip:text;background-clip:text;filter:none}
.nv .ent-punta{background:radial-gradient(70% 120% at 80% 0,#4a2009,transparent),linear-gradient(180deg,#3a1906,#2a1003)!important}
.nv .fsel__botones{gap:6px!important;max-width:none!important;padding:12px 12px calc(14px + env(safe-area-inset-bottom,0px))!important;border-radius:28px 28px 0 0}
${D}:not([data-v="C"]) .fsel__botones{background:linear-gradient(180deg,#d2e5d8,#d9e9de 90px,#e2e9df 260px);box-shadow:inset 0 16px 20px -14px rgb(255 212 100/.8),0 -4px 14px rgb(13 60 44/.3)}
${N}:not([data-v="C"]) .fsel__botones{background:linear-gradient(180deg,#343c44,#15181c);box-shadow:inset 0 16px 20px -15px rgb(255 200 74/.22),0 -6px 16px rgb(0 0 0/.42)}
.nv[data-v="C"] .nv-arriba{margin:0;border-radius:0;box-shadow:none!important}
.nv .fsel__par{gap:6px!important}.nv .fsel__par>button{display:flex!important;align-items:center;justify-content:center;gap:min(10px,2.4vw)!important}.nv .fsel__par>button>svg{flex:none;width:clamp(30px,5dvh,40px)!important;height:clamp(30px,5dvh,40px)!important}
body .fsel.nv .fsel__par>.ini-boton{min-height:min(68px,8.8dvh)!important;font-size:min(1.25rem,2.7dvh,5.2vw)!important;font-weight:600!important}
${D} .fsel__par>.ini-boton{background:linear-gradient(180deg,#fff,#f7faf8 50%,#d6e1db)!important;box-shadow:inset 0 2px 0 #fff,inset 0 -3px 0 rgb(13 74 56/.2),0 0 6px rgb(13 60 44/.2),0 2px 3px rgb(13 60 44/.2),0 10px 18px -3px rgb(13 60 44/.42)!important;color:#0d3327!important}
${N} .fsel__par>.ini-boton{background:linear-gradient(165deg,#4d565f,#3a424a 50%,#2b3239)!important;box-shadow:inset 0 1.5px 0 rgb(255 255 255/.2),inset 0 -2px 0 rgb(0 0 0/.28),0 0 8px rgb(0 0 0/.35),0 7px 14px rgb(0 0 0/.42)!important;color:#f3f7f5!important}
.nv .fsel__par>.ini-boton:first-child{border-radius:28px 14px!important}.nv .fsel__par>.ini-boton:last-child{border-radius:14px 28px!important}
body .fsel.nv .fsel__botones>.ini-boton{min-height:min(66px,8.4dvh)!important;border-radius:14px 14px 28px 28px!important;color:#ffe28c!important;font-size:min(1.375rem,2.9dvh,5.8vw)!important;box-shadow:inset 0 1.5px 0 rgb(255 255 255/.22),inset 0 -3px 0 rgb(0 0 0/.42),0 2px 3px rgb(0 0 0/.3),0 7px 12px rgb(0 0 0/.36)!important}
${D} .fsel__botones>.ini-boton{background:radial-gradient(70% 120% at 80% 0,#2b6657,transparent),linear-gradient(180deg,#17473b,#0c2c25)!important}
${N} .fsel__botones>.ini-boton{background:radial-gradient(70% 120% at 80% 0,#3b8a70,transparent),linear-gradient(180deg,#256552,#133d30)!important}
.nv .fsel__ranura{box-shadow:inset 0 3px 5px rgb(0 0 0/.55),0 1px 0 rgb(255 255 255/.25)!important}
.nv[data-v="A"] .fsel__cab{overflow:hidden;gap:9px}.nv[data-v="A"] .fsel__cab{padding-inline:12px 66px!important}.nv[data-v="A"] .fsel__cab .marca-isotipo{width:auto;height:28px;flex:none}.nv[data-v="A"] .fsel__cab h2{white-space:nowrap;font-size:min(1.25rem,5.6vw)!important}
.nv:not([data-v="A"]) .fsel__cab h2{font-size:min(1.5625rem,6.300vw)!important;white-space:nowrap}
@media(max-height:600px){.nv .fsel__papel.fac{margin-bottom:5px!important}.nv .nv-arriba{margin-bottom:6px}.nv .fsel__botones{gap:5px!important;padding:9px 10px 8px!important}body .fsel.nv .fsel__par>.ini-boton,body .fsel.nv .fsel__botones>.ini-boton{min-height:44px!important;padding-block:4px!important}}
`;
/*mas*/export const poner=([v,ic])=>{const f=document.querySelector('.fsel');f.classList.add('nv');f.dataset.v=v;const r=f.querySelector('.fsel__ranura'),b=f.querySelector('.fsel__boca'),a=document.createElement('div');a.className='nv-arriba';r.before(a);if(v!=='A')a.append(f.querySelector('.fsel__cab'));a.append(r,b);const [cb,pt,iso]=window.__barra,cab=f.querySelector('.fsel__cab'),pon=(e,o)=>{for(const k in o)e.style.setProperty(k==='boxShadow'?'box-shadow':k,o[k],'important')};if(v==='A'){pon(f.querySelector('.ent-punta'),pt);pon(cab,cb);cab.prepend(iso)}
const p=f.querySelector('.fsel__botones');p.append(p.firstElementChild);[...p.querySelectorAll('.fsel__par>button')].forEach((b,i)=>{b.querySelector('svg').outerHTML=ic[i]});if(v==='C')a.append(p);
return[...f.querySelectorAll('button,h2,.fsel__boca')].filter(b=>b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1).map(b=>b.className+' '+b.scrollHeight+'/'+b.clientHeight)};
