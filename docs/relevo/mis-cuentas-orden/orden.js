/* El orden de Mis cuentas que escogió Esteban el 2026-12-31: el jean con Cuentas y Crédito, pestañas de cuero, el billete
   según el efectivo y el sueldo que se acerca. Muestra, no es código de la app: lo monta ../cobros-diseno/pantallas.js. */
import { billete, BILLETES, cualVa, suelto as papel } from '../billete/billetes.mjs';

export const CSS = `
#sec-tesoreria .oc{display:none!important}
#sec-tesoreria{--ti:var(--fk-text-primary);--az1:#34549f;--az2:#1e3474;--az3:#142350;--hilo:#e7c08a}
#sec-tesoreria:not(.light-theme *){--az1:#263f7d;--az2:#182a5b;--az3:#0f1b3e}
/* La parte de arriba. */
#sec-tesoreria.section::before,#sec-tesoreria.section::after,#sec-tesoreria .portada::before,#sec-tesoreria .portada::after{display:none!important}
.pt.pt{position:relative;overflow:visible!important;isolation:isolate;background:none!important;box-shadow:none!important}
.pf{position:absolute;inset:-60px -16px 0;z-index:-1}.pf svg{position:absolute;inset:0;width:100%;height:100%}
.or-cu{position:relative;z-index:2;display:flex;gap:12px}.or-cu button{position:relative;flex:1;min-width:0;padding:0;border:0;background:none;text-align:center!important;white-space:nowrap;font:600 1.1875rem/1 Onest,sans-serif}.or-cu .ya{font-weight:800}
.or-cu button svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.or-cu button span{position:relative}
/* El jean, con dos bolsillos. El escogido está abierto, con la billetera adentro; el otro, cerrado con su solapa y su botón. */
#sec-tesoreria{--je1:#4d74b0;--je2:#2c4a7c}#sec-tesoreria:not(.light-theme *){--je1:#34527f;--je2:#1c3053}
.tela{background:repeating-linear-gradient(62deg,rgb(255 255 255/.13) 0 1px,#0000 1px 3px),repeating-linear-gradient(-28deg,rgb(0 10 40/.12) 0 1px,#0000 1px 4px),radial-gradient(90% 70% at 40% 40%,var(--je1),var(--je2))}
.pf{bottom:-122px;box-shadow:0 5px 7px -1px rgb(0 0 0/.45)}.pf::after{content:"";position:absolute;inset:auto 0 5px;height:5px;border:dashed #f0a94e;border-width:1.5px 0}
.or-cu{height:92px;margin:8px 2px 16px}.or-cu button{padding:0 0 24px;color:#dbe6fa;text-shadow:0 1px 1px rgb(0 0 0/.6)}.or-cu .ya{color:#ffe3b3}
.or-cu button span{display:inline-block;padding:9px 14px}
.or-cu button:not(.ya){color:#cfdcf4}.or-cu .ya{color:#fff;font-size:1.3125rem}
.or-cu button:not(.ya){padding:0 0 58px}
/* Sin tarjetas de crédito, el jean va liso: no hay nada que escoger. */
.liso .pf{bottom:0}.liso .pf::after{bottom:6px}
.or-l{margin:14px 6px 22px;font-size:1rem;line-height:1.4;color:var(--fk-text-primary)}.or-l b{font-weight:700}
/* Las pestañas salen de la billetera. */
.or-tipos{display:flex;align-items:flex-end;gap:4px;margin:2px 5px -14px}
.or-tipos button{flex:1;min-width:0;min-height:56px;padding:0 4px 12px;border:0;text-align:center!important;font:700 1.1875rem Onest,sans-serif;white-space:nowrap;color:#d9b98c;text-shadow:0 -1px 0 rgb(0 0 0/.7);border-radius:18px 18px 0 0;background:linear-gradient(180deg,#5b3620,#40240f);box-shadow:inset 0 1px 0 rgb(255 255 255/.18)}
.or-tipos button{position:relative}.or-tipos button::before{content:"";position:absolute;inset:5px 5px 0;border:1.5px solid rgb(0 0 0/.34);border-bottom:0;border-radius:13px 13px 0 0;box-shadow:inset 0 1px 0 rgb(255 255 255/.16),0 -1px 0 rgb(255 255 255/.1)}
.or-tipos .ya{min-height:62px;padding-bottom:14px;color:#ffe3b3;background:linear-gradient(180deg,#9b6039,#6b3f22);box-shadow:inset 0 1.5px 0 rgb(255 255 255/.35),0 -3px 8px rgb(0 0 0/.28)}
.or-tipos+*{position:relative;z-index:1}
/* La billetera: el cuero va por detrás y asoma a los lados; sin puntadas, para que no parezca jean: un surco repujado y el borde quemado. */
.zz.w{position:relative;isolation:isolate;padding:0 11px;--c1:#7d4a2b;--c2:#4a2917;--filo:#28140a}
.zz.w:not(.light-theme *){--c1:#5f3821;--c2:#2f190e;--filo:#140904}
.zz.w::before{content:"";position:absolute;z-index:-1;inset:-10px 0 18px;border-radius:20px 20px 26px 26px;background:var(--grano),linear-gradient(90deg,#0000 97%,rgb(0 0 0/.25)),linear-gradient(var(--c1),var(--c2));box-shadow:inset 0 0 0 1.5px var(--filo),inset 0 3px 0 rgb(255 255 255/.16),0 5px 9px rgb(0 0 0/.4)}
.zz.w::after{content:"";position:absolute;z-index:-1;inset:-5px 5px 18px;border:1.5px solid rgb(0 0 0/.42);border-bottom:0;border-radius:15px 15px 0 0;box-shadow:inset 0 1px 0 rgb(255 255 255/.16),0 -1px 0 rgb(255 255 255/.1)}
.zz.w .bols{margin-inline:-11px;filter:drop-shadow(0 -2px 2px rgb(0 0 0/.5)) drop-shadow(0 7px 7px rgb(0 0 0/.35))}.zz.w .bols>div span+span{border-left:0}
.zz.w .bols>div::before{content:"";position:absolute;top:6px;bottom:2px;left:50%;width:2px;margin-left:-1px;background:linear-gradient(90deg,rgb(0 0 0/.5) 50%,rgb(255 255 255/.18) 50%)}
.zz.w .bols>div span{text-shadow:0 -1px 0 rgb(0 0 0/.6),0 1px 0 rgb(255 255 255/.12)}
.zz.w .tj.or-bil{margin-inline:-3px}.or-tipos:has(+.zz-caja .w){margin:2px 12px -4px}
/* El efectivo, como un billete detrás del cuero. */
.zz .tj.or-bil{height:125px;margin:-46px -5px 0;padding:0!important;overflow:hidden;border-radius:0;background:none;box-shadow:none}
.zz .tj.ab+.tj.or-bil{margin-top:-14px}.or-bil svg{display:block;width:100%}.zz .tj.or-bil.lleno{height:auto}.zz .or-bil.lleno+.bols{margin-top:-26px}
.or-forro{display:flex;justify-content:space-between;height:100%;margin:26px 12px 0;padding:8px 16px;border-radius:10px 10px 0 0;background:linear-gradient(#2c1a10,#3d2517);box-shadow:inset 0 5px 9px rgb(0 0 0/.6);color:#f3e3cd;font-size:.9375rem;line-height:1.35}.or-forro b{display:block;font-size:1.0625rem}
/* El sueldo: la correa con su título, la fila de días y cuánto falta. */
.or-caja{position:relative;padding-top:2px}
.su{box-sizing:border-box;display:block;width:100%;padding:0;border:0;font:inherit;text-align:left;color:var(--fk-text-primary);background:none}
.su .icon,.or-arch .icon{flex:none;width:18px;height:18px;--fk-icon-size:18px}
.su .ren{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 6px;font-size:1rem}.su .cu{font-size:1.125rem;font-weight:700}
.su .correa{position:relative;height:46px;margin:0 -16px;padding:0 30px;color:#ffe9c4;text-shadow:0 -1px 0 rgb(0 0 0/.75),0 1px 0 rgb(255 255 255/.12);background:linear-gradient(var(--az1),var(--az3));box-shadow:inset 0 1px 0 rgb(255 255 255/.3),0 4px 5px rgb(0 0 0/.35)}
.correa svg:not(.icon){position:absolute;inset:0;width:100%;height:100%}
.correa .t{position:relative;flex:1;font-size:1.1875rem;font-weight:700;white-space:nowrap}.correa .v{position:relative;font-size:1.5rem;font-weight:800;letter-spacing:-.03em}.correa .icon{position:relative}
.correa::before,.correa::after{content:"";position:absolute;top:17px;width:12px;height:12px;border-radius:50%;background:radial-gradient(circle,#0000 2.500px,#5b6673 3px 3.500px,#0000 4px),linear-gradient(135deg,#fff,#aeb8c4 45%,#eef2f6 70%,#7d8896);box-shadow:0 0 0 1px rgb(0 0 0/.45)}.correa::before{left:6px}.correa::after{right:6px}
.dias{display:flex;align-items:center;margin:1px 0 -5px;padding:8px 2px 14px}
.dsu{position:relative;flex:1 0 44px;display:grid;justify-items:center;gap:5px;font-size:.875rem}.dsu b{font-size:1.5rem;line-height:1;font-weight:700}
.dsu.hoy{font-weight:700}.dsu.hoy::after{content:"";position:absolute;bottom:-11px;width:26px;height:5px;border-radius:3px;background:linear-gradient(#ffdf7a,#e0a21c);box-shadow:0 1px 2px rgb(0 0 0/.35)}
.pts{flex:1 1 60px;max-width:66px;height:22px;align-self:flex-end;margin-bottom:9px;background:radial-gradient(circle,var(--fk-text-primary) 2px,#0000 2.500px) center/13px 100%;opacity:.6}
.tr{opacity:.8}.tr~.tr{opacity:.65}.tr~.tr~.tr{opacity:.5}
.ho{flex:none;display:block}
.or-arch{display:flex;align-items:center;justify-content:space-between;margin:6px 6px 0;font-size:.9375rem;color:var(--fk-text-primary)}
/* Los días van sueltos sobre el fondo. Antes del pago, una pila de billetes; ese día, el billete sale de la correa. */
.su .dias{margin:4px 0 0;padding:4px 2px 15px}.tr.tr.tr{opacity:.8}
.ho.bi{width:84px;height:60px;margin:-4px 0 0 6px}.ho.saq{position:relative;z-index:1;align-self:flex-start;width:122px;height:52px;margin:0 6px 0 0}.ho.saq svg{position:absolute;inset:-28px 0 auto;height:70px!important}.su .correa.abre{height:62px;padding-bottom:15px}.ho svg{display:block;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 3px 3px rgb(0 0 0/.35))}
/* En 320 px, los días se juntan y la hoja baja un poco. */
@media (max-width:359px){.zz.w .chip{display:none}.dsu{flex-basis:36px}.dsu b{font-size:1.25rem}.ho.bi{width:74px;height:53px}.ho.saq{width:108px}.ho.saq svg{height:62px!important}.su .correa{padding:0 24px}.correa .t{font-size:1.0625rem}.correa .v{font-size:1.3125rem}.su .ren{font-size:.9375rem}.su .cu{font-size:1rem}.su .ren:not(.correa){flex-wrap:wrap;gap:0 8px}.su .ren:not(.correa)>*{white-space:nowrap}.or-bil .lle{font-size:15px}.pts{flex-basis:26px}.or-tipos button{font-size:1.0625rem}}
/* De día, mezcla de crema y durazno (Esteban, 2026-12-31). Lo blanco va en marfil; bancos, billetes y jean no cambian. De noche sigue el azul. */
body.light-theme.light-theme:not(.kid){--fk-ini-papel:#eed8ba;--fk-ini-hoja:#eed8ba;--fk-ini-hoja-ficha:#fffaf3;--fk-bg-base:#eed8ba;--fk-pz-sombra:inset 0 2px 0 #fff,0 1px 2px rgb(74 46 13/.16),0 14px 26px -8px rgb(74 46 13/.36);--fondo:var(--grano),radial-gradient(130% 55% at 50% 0,rgb(255 252 245/.5),transparent),#eed8ba}
body.light-theme:not(.kid) #zz .con-mini .mini-hoja__panel{--fk-pz-neutra:#fffaf3;--fk-pz-suave:#f4e6d1}
.or-arch.or-mas{min-height:44px;margin-top:4px;font-size:1rem}.or-mas b{font-weight:600}.su+.or-mas{margin-top:12px}
.su .su-otro{margin-top:8px;font-size:.9375rem}.su-otro span{text-decoration:underline;text-underline-offset:3px}
/* Lo que ha llegado: los últimos días, los últimos ingresos o barras. */
.lle-d{display:flex;margin:4px 0 0;padding:6px 0 12px}.lle-d span{flex:1 1 0;min-width:0;display:grid;justify-items:center;gap:6px;font-size:.875rem}.lle-d b{font-size:1rem;line-height:1.1;font-weight:700;letter-spacing:-.02em}.lle-d .hoy{font-weight:700}.lle-d .no b{opacity:.55;font-weight:500}
.lle-f{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 6px;font-size:1rem}.lle-f small{display:block;margin-top:1px;font-size:.875rem;color:var(--fk-text-secondary)}.lle-f b{font-weight:700;white-space:nowrap}.lle-f span{font-weight:600}
.lle-b{display:flex;align-items:flex-end;gap:10px;height:74px;margin:8px 6px 10px}.lle-b span{flex:1;display:grid;justify-items:center;gap:4px;font-size:.875rem}.lle-b i{display:block;width:100%;border-radius:6px 6px 3px 3px;background:linear-gradient(#3f9a5c,#1f6b3f);box-shadow:inset 0 1px 0 rgb(255 255 255/.4),0 2px 3px rgb(0 0 0/.25)}.lle-b .hoy{font-weight:700}
.hs{margin:16px 0 0}.hs-t{margin:0 6px 8px;font-size:1.125rem;color:var(--fk-text-primary)}.hs-c{padding:2px 16px;border-radius:26px;background:var(--fk-ini-hoja-ficha);box-shadow:0 1px 2px rgb(74 46 13/.16),0 14px 26px -8px rgb(74 46 13/.36)}
.hs-f{display:flex;align-items:center;gap:10px;min-height:56px;padding:7px 0;color:var(--fk-text-primary);font-size:1rem}.hs-f+.hs-f{border-top:1px solid color-mix(in srgb,var(--fk-text-primary) 14%,transparent)}.hs-f span{flex:1;min-width:0}.hs-f b{display:block;font-weight:600;line-height:1.25}.hs-f small{display:block;font-size:.875rem;color:var(--fk-text-secondary)}.hs-f strong{font-weight:700;white-space:nowrap}.hs-f .icon{flex:none;--fk-icon-size:20px;width:20px;height:20px}.hs-f .hs-foto{--fk-icon-size:24px;width:24px;height:24px;color:#1f7a4d}body:not(.light-theme) .hs-f .hs-foto{color:#7fd6a6}
.rc{position:relative;margin:26px 0 0;color:#26231e}.rc .icon{flex:none;--fk-icon-size:20px;width:20px;height:20px}.rc .hs-foto,.rc-t .hs-foto{--fk-icon-size:24px;width:24px;height:24px;color:#1f7a4d!important}
.rc-p{position:relative;display:flex;align-items:center;gap:10px;height:64px;margin:0 20px -8px;padding:0 14px 6px;background:linear-gradient(#fffefa,#f3efe4);box-shadow:0 -1px 4px rgb(0 0 0/.3);transform:rotate(var(--g));font-size:1rem;--z:7px;clip-path:polygon(0 4px,2% 0,4% 4px,6% 0,8% 4px,10% 0,12% 4px,14% 0,16% 4px,18% 0,20% 4px,22% 0,24% 4px,26% 0,28% 4px,30% 0,32% 4px,34% 0,36% 4px,38% 0,40% 4px,42% 0,44% 4px,46% 0,48% 4px,50% 0,52% 4px,54% 0,56% 4px,58% 0,60% 4px,62% 0,64% 4px,66% 0,68% 4px,70% 0,72% 4px,74% 0,76% 4px,78% 0,80% 4px,82% 0,84% 4px,86% 0,88% 4px,90% 0,92% 4px,94% 0,96% 4px,98% 0,100% 4px,100% 100%,0 100%)}
.rc-p+.rc-p{background:linear-gradient(rgb(0 0 0/.16),#0000 9px),linear-gradient(#fffefa,#f3efe4)}
.rc-p span,.rc-r span{flex:1;min-width:0}.rc-p b,.rc-r b{display:block;font-weight:600;line-height:1.25}.rc-p small,.rc-r small{display:block;font-size:.875rem;color:#57524a}.rc-p strong,.rc-r strong{font-weight:700;white-space:nowrap}
.rc-cuero{isolation:isolate;padding:14px 0 0}.rc-cuero::before{content:"";position:absolute;z-index:-1;inset:0 0 14px;border-radius:20px 20px 26px 26px;background:var(--grano),linear-gradient(#7d4a2b,#4a2917);box-shadow:inset 0 0 0 1.5px #28140a,inset 0 3px 0 rgb(255 255 255/.16),0 5px 9px rgb(0 0 0/.4)}
.rc-f{position:relative;z-index:1;display:flex;align-items:center;justify-content:space-between;height:62px;padding:0 22px;border-radius:0 0 26px 26px;background:var(--grano),linear-gradient(#7d4a2b,#4a2917);box-shadow:inset 0 0 0 1.5px #28140a,inset 0 3px 0 rgb(255 255 255/.2),0 -3px 4px rgb(0 0 0/.45),0 6px 8px rgb(0 0 0/.35);color:#ffe3b3;font-size:1.125rem;font-weight:700;text-shadow:0 -1px 0 rgb(0 0 0/.6)}.rc-f::after{content:"";position:absolute;inset:6px;border:1.5px solid rgb(0 0 0/.42);border-radius:4px 4px 20px 20px;box-shadow:inset 0 1px 0 rgb(255 255 255/.16)}
.rc-b{position:relative;z-index:1;display:flex;align-items:center;justify-content:space-between;height:96px;padding:0 24px 12px;color:#fff;font-size:1.1875rem;font-weight:700;text-shadow:0 1px 1px rgb(0 0 0/.6);filter:drop-shadow(0 -2px 2px rgb(0 0 0/.4)) drop-shadow(0 5px 5px rgb(0 0 0/.35))}.rc-b::before{content:"";position:absolute;z-index:-1;inset:0;clip-path:polygon(0 0,100% 0,100% 72%,98% 79%,50% 99%,2% 79%,0 72%);background:repeating-linear-gradient(62deg,rgb(255 255 255/.13) 0 1px,#0000 1px 3px),radial-gradient(90% 90% at 40% 40%,var(--je1),var(--je2))}.rc-b svg:not(.icon){position:absolute;inset:0;width:100%;height:100%}
.rc-busca{display:flex;align-items:center;gap:10px;min-height:50px;margin:18px 0 0;padding:0 16px;border-radius:25px;background:#fbe9cf;box-shadow:inset 0 2px 5px rgb(74 46 13/.3);color:#4e4637}.rc-busca .icon{--fk-icon-size:22px;width:22px;height:22px}
.rc-t{margin:16px 4px 0;padding:12px 18px 18px;color:#26231e;background:linear-gradient(90deg,rgb(0 0 0/.07),#0000 6% 94%,rgb(0 0 0/.07)),#fffdf7;filter:drop-shadow(0 5px 6px rgb(74 46 13/.35));-webkit-mask:conic-gradient(from -45deg at bottom,#0000,#000 1deg 89deg,#0000 90deg) 50%/12px 100%}
.rc-m{display:flex;justify-content:space-between;margin:0;padding:6px 0 10px;border-bottom:2px dashed #26231e;font-size:1.1875rem}.rc-m strong,.rc-m b{font-weight:700}.rc-t2 .rc-m{padding:12px 0;font-size:1rem;border-bottom:1px dashed #8d877b}.rc-t2 .rc-m:last-child{border:0}.rc-d{margin:12px 0 2px;font-size:.9375rem;font-weight:600;color:#7a4a1c}
.rc-r{display:flex;align-items:center;gap:10px;min-height:52px;border-bottom:1px dashed #b8b1a3;font-size:1rem}.rc-r:last-child{border:0}
.or-cu.tres{gap:8px}.or-cu.tres circle{transform-box:fill-box;transform-origin:center;transform:scaleX(1.4)}.or-cu.tres button{font-size:1.0625rem!important}.or-cu.tres button span{padding-inline:2px}
/* Sin cuentas: la billetera abierta y su único botón. */
.zz .tj.or-bil:has(.or-sola){height:150px;margin-top:0}.or-forro.or-sola{margin-top:8px;padding:22px 16px;text-align:center;justify-content:center}.or-sola b{margin-bottom:4px;font-size:1.1875rem}
.or-pon{position:absolute;inset:auto 8px 9px;display:flex;align-items:center;justify-content:center;gap:10px;min-height:54px;padding:0;border:0;background:none;color:#ffe3b3;font:700 1.125rem Onest,sans-serif;text-shadow:0 -1px 0 rgb(0 0 0/.6)}.or-pon .icon{--fk-icon-size:24px;width:24px;height:24px}
`;
const pesos = (n) => `$${n.toLocaleString('es-CO')}`;
const nodo = (h) => { const t = document.createElement('template'); t.innerHTML = h; return t.content.firstElementChild; };
const FLECHA = '<svg class="icon ch" aria-hidden="true"><use href="#i-chevron-right"/></svg>';
const rango = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, k) => a + k);
const cuantas = (n, una, varias) => `${n} ${n === 1 ? una : varias}`;
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
/* El grano del cuero. */
const grano = (id) => `<filter id="${id}" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.5 0 0 0 -.62"/></filter><rect width="100%" height="100%" filter="url(#${id})" opacity=".5"/>`;
const GRANO = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.5 0 0 0 -.62"/></filter><rect width="200" height="200" filter="url(#g)" opacity=".45"/></svg>')}")`;
/* El bolsillo de adelante, recto y con la muesca del dedo. */
function vestir(zz) {
  zz.classList.add('w');
  const muesca = 'H150C166 8 164 25 185.500 25S205 8 221 8';
  const b = zz.querySelector('.bols'), borde = `M0 8${muesca}H371V58Q371 84 345 84H26Q0 84 0 58Z`, id = `w${zz.querySelector('.credito') ? 'c' : ''}`;
  const surco = 'M5.500 13.500H147C163 13.500 162 30.500 185.500 30.500S208 13.500 224 13.500H365.500V58Q365.500 78.500 345 78.500H26Q5.500 78.500 5.500 58Z';
  b.querySelector('.cuero').innerHTML = `<defs><linearGradient id="${id}" x2="0" y2="1"><stop style="stop-color:var(--c1)"/><stop offset="1" style="stop-color:var(--c2)"/></linearGradient><clipPath id="${id}k"><path d="${borde}"/></clipPath></defs><path d="${borde}" fill="url(#${id})"/><foreignObject width="371" height="84" clip-path="url(#${id}k)"><div xmlns="http://www.w3.org/1999/xhtml" style="height:84px;background:var(--grano)"></div></foreignObject><path d="${borde}" fill="none" stroke="var(--filo)" stroke-width="1.5"/><path d="M4 10.200${muesca.replaceAll(' 8', ' 10.200').replaceAll('25', '27.200')}H367" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.200"/><path d="${surco}" transform="translate(0 1.200)" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="1.200"/><path d="${surco}" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="1.500"/>`;
}
const costura = (abajo) => [5, abajo].map((y) => `<line x1="0" x2="100%" y1="${y}" y2="${y}" stroke="#e7c08a" stroke-width="1.5" stroke-dasharray="6 4" opacity=".85"/>`).join('');

/* Un billete pequeño, del color de los del efectivo. */
const mini = (k, x, y, g = 0, w = 88, h = 46) => { const b = BILLETES[k]; return `<g transform="translate(${x} ${y}) rotate(${g} ${w / 2} ${h})"><rect width="${w}" height="${h}" rx="3" fill="${b.p}"/><rect x="2.500" y="2.500" width="${w - 5}" height="${h - 5}" rx="1.500" fill="${b.f[0]}"/><rect x="5" y="5" width="${w - 10}" height="${h - 10}" fill="none" stroke="${b.m}" stroke-width="1"/><path d="M9 10h${w - 18}M9 ${h - 10}h${w - 18}" stroke="${b.v}" stroke-width="2.500" stroke-dasharray="2 1.500"/><circle cx="${w / 2}" cy="${h / 2}" r="${h * 0.3}" fill="${b.o}" stroke="${b.m}"/><text x="${w / 2}" y="${h / 2 + 6}" text-anchor="middle" font-family="Onest,sans-serif" font-weight="800" font-size="17" fill="${b.m}">$</text></g>`; };
const letras = (x, y, t, px, tinta = '#0b3323') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Onest,sans-serif" font-weight="800" font-size="${px}" fill="${tinta}">${t}</text>`;
/* El día de pago, sin fecha: ya la dicen la fila y el renglón de abajo. Son los billetes de Finko, los mismos del efectivo. */
/* Antes: la pila pequeña, un billete sobre otro. */
const pila = () => `<span class="ho bi"><svg viewBox="0 0 84 60" aria-hidden="true">${[[2, 10, 9], [3, 7.5, 13], [4, 5, 17]].map(([k, x, y]) => `<g transform="translate(${x} ${y}) scale(.2)" style="filter:drop-shadow(0 3px 3px rgb(0 0 0/.4))">${papel(k, `p${k}`)}</g>`).join('')}</svg></span>`;
/* El día de pago: el billete sale de una abertura cortada en la correa. */
const cajero = () => `<span class="ho saq"><svg viewBox="0 0 160 92" aria-hidden="true"><defs><clipPath id="ran"><path d="M-10 6H170V120H-10Z"/></clipPath><linearGradient id="ras" x2="0" y2="1"><stop stop-opacity=".85"/><stop offset="1" stop-opacity="0"/></linearGradient></defs><path d="M-3.500 16V5Q-3.500 -5 6 -5H154Q163.500 -5 163.500 5V16" fill="none" stroke="#e7c08a" stroke-width="1.500" stroke-dasharray="6 4" opacity=".85"/><rect x="1" y="0" width="158" height="13" rx="6.500" fill="#03060f" stroke="#0a1330"/><path d="M7 13.700H153" stroke="#fff" stroke-opacity=".35"/><g clip-path="url(#ran)"><g transform="translate(7.800 -1) rotate(1.500 72 -200) scale(.4)">${papel(3, 'c3')}</g><g transform="translate(7.800 -1) scale(.4)">${papel(4, 'c4')}</g><path d="M6 6H154V27H6Z" fill="url(#ras)"/></g></svg></span>`;

/* La fila empieza en hoy. Si falta poco, la hoja del sueldo se corre un puesto cada día; si falta mucho, unos puntos resumen los del medio. */
function sueldo({ faltan = 30, fecha = [2027, 0, 30], valor = 2600000, cada = 'Cada mes, el día 30', nombre = 'Tu sueldo fijo', otro = '' } = {}) {
  const dia = (n) => new Date(fecha[0], fecha[1], fecha[2] + n);
  const suelto = (n, k = '') => { const d = dia(n), hoy = n === -faltan; return `<span class="dsu ${hoy ? 'hoy' : ''} ${k}">${hoy ? 'hoy' : DIAS[d.getDay()]}<b>${d.getDate()}</b></span>`; };
  const hoja = faltan ? pila() : cajero();
  const punto = '<span class="pts"></span>';
  const partes = faltan > 5
    ? [...[0, 1, 2].map((k) => suelto(k - faltan)), punto, suelto(-1), hoja]
    : [...rango(-faltan, -1).map((n) => suelto(n)), hoja, ...rango(1, 5 - faltan).map((n) => suelto(n, 'tr'))];
  const fila = partes.join('');
  const cuanto = faltan > 1 ? `Te llega en ${faltan} días` : faltan ? 'Te llega mañana' : 'Te llega hoy';
  return `<button type="button" class="su"><span class="ren correa${faltan ? '' : ' abre'}"><svg aria-hidden="true">${grano('grc')}${costura(faltan ? 41 : 57)}</svg><span class="t">${nombre}</span><b class="v">${pesos(valor)}</b>${FLECHA}</span><span class="dias">${fila}</span><span class="ren"><span class="cu">${cuanto}</span><span>${cada}</span></span>${otro ? `<span class="ren su-otro"><span>${otro}</span></span>` : ''}</button>`;
}

/* Lo que entra sin fecha: quien se rebusca (sin sueldo fijo) o quien hace algo extra. `op` 1, 2 o 3. */
const ULTIMOS = [['Domicilios', 'Hoy, a Nequi', 35000], ['Arreglé una nevera', 'Ayer, en efectivo', 120000], ['Domicilios', 'Martes, a Nequi', 45000]];
const renglones = (l) => l.map(([a, b, v]) => `<div class="lle-f"><span>${a}<small>${b}</small></span><b>${pesos(v)}</b></div>`).join('');
const correa = (t, v) => `<span class="ren correa"><svg aria-hidden="true">${grano('grl')}${costura(41)}</svg><span class="t">${t}</span><b class="v">${pesos(v)}</b>${FLECHA}</span>`;
/* El historial, en la misma pantalla: lo último y la entrada al resto. */
const FOTO = '<svg class="icon hs-foto" aria-hidden="true"><use href="#i-camara"/></svg>';
const historial = (fijo) => `<div class="hs"><p class="hs-t"><b>Lo último que te llegó</b></p><div class="hs-c">${(fijo
  ? [['Tu sueldo', 'Ayer, a Bancolombia', 2600000], ['Clases de inglés', 'Ayer, a Nequi', 200000, 1], ['Vendí una bicicleta', 'Martes 15, de Julián', 150000, 1]]
  : [['Domicilios', 'Hoy, a Nequi', 35000], ['Arreglé una nevera', 'Ayer, de Marta', 120000, 1], ['Domicilios', 'Martes 29, a Nequi', 45000]]).map(([a, b, v, f]) => `<div class="hs-f"><span><b>${a}</b><small>${b}</small></span>${f ? FOTO : ''}<strong>${pesos(v)}</strong></div>`).join('')}<div class="hs-f hs-v"><span><b>Ver todo el historial</b></span>${FLECHA}</div></div></div>`;
/* Tres maneras de guardar los recibos de lo que llega (Esteban, 2026-12-31: aparte del sueldo y con el estilo de la sección). */
const RECIBOS = [['Clases de inglés', 'Ayer', 200000, 1], ['Vendí una bicicleta', '15 de diciembre', 150000, 1], ['Tu sueldo', 'Ayer', 2600000]];
const recibo = ([a, b, v, f], k = 0) => `<div class="rc-p" style="--g:${[-0.7, 0.6, -0.3][k % 3]}deg"><span><b>${a}</b><small>${b}</small></span>${f ? FOTO : ''}<strong>${pesos(v)}</strong></div>`;
const carpeta = () => `<div class="rc rc-cuero">${RECIBOS.map(recibo).join('')}<div class="rc-f"><span>Lo que te ha llegado</span>${FLECHA}</div></div>`;
const bolsillo = () => `<div class="rc rc-jean">${RECIBOS.slice(0, 2).map(recibo).join('')}<div class="rc-b"><svg viewBox="0 0 361 96" preserveAspectRatio="none" aria-hidden="true"><path d="M1 1H360V66Q360 74 351 77L189 94Q180 95 172 94L10 77Q1 74 1 66Z" fill="none" stroke="rgb(255 255 255/.25)"/><path d="M7 9H354M7 14H354M7 14V64Q7 70 14 72L173 88Q180 89 188 88L347 72Q354 70 354 64V14" fill="none" stroke="#f0a94e" stroke-width="1.5" stroke-dasharray="5 3.500"/></svg><span>Lo que te ha llegado</span>${FLECHA}</div></div>`;
/* Adentro del tercer bolsillo: el tiquete largo, por día. */
const tiquete = () => `<div class="rc-busca"><svg class="icon" aria-hidden="true"><use href="#i-search"/></svg>Quién te pagó o por qué</div><div class="rc-t"><p class="rc-m"><b>Diciembre</b><strong>$2.950.000</strong></p>${[['Ayer', [['Tu sueldo', 'A Bancolombia', 2600000], ['Clases de inglés', 'A Nequi', 200000, 1]]], ['Martes 15', [['Vendí una bicicleta', 'De Julián, en efectivo', 150000, 1]]]].map(([d, l]) => `<p class="rc-d">${d}</p>${l.map(([a, b, v, f]) => `<div class="rc-r"><span><b>${a}</b><small>${b}</small></span>${f ? FOTO : ''}<strong>${pesos(v)}</strong></div>`).join('')}`).join('')}</div><div class="rc-t rc-t2">${[['Noviembre', 2780000], ['Octubre', 2600000]].map(([m, v]) => `<p class="rc-m"><b>${m}</b><strong>${pesos(v)}</strong></p>`).join('')}</div>`;
function llegado({ op = 1, fijo = false, hist = false, est = 0 }) {
  if (est) return sueldo({}) + [,'', carpeta(), bolsillo()][est];
  if (hist) return (fijo ? sueldo({}) : llegado({ op }).replace('<span>Ver todo</span>', '')) + historial(fijo);
  if (fijo) {
    const linea = `<div class="or-arch or-mas"><b>Extra este mes</b><span style="display:flex;align-items:center;gap:6px"><b>$350.000</b>${FLECHA}</span></div>`;
    if (op === 1) return sueldo({}) + linea;
    if (op === 2) return sueldo({}) + renglones([['Clases de inglés', 'Ayer, a Nequi', 200000]]) + linea;
    return `<button type="button" class="su">${correa('Te llegó este mes', 2950000)}</button>${renglones([['Tu sueldo fijo', 'El próximo llega en 30 días', 2600000], ['Extra', 'Dos veces este mes', 350000]])}`;
  }
  const dias = [['lun', 60000], ['mar', 45000], ['mié', 120000], ['hoy', 35000]], pie = '<span class="ren"><span class="cu">Unos $40.000 al día</span><span>Ver todo</span></span>';
  const cuerpo = op === 1 ? `<span class="lle-d">${dias.map(([d, v]) => `<span class="${d === 'hoy' ? 'hoy' : ''}${v ? '' : ' no'}">${d}<b>${v ? pesos(v) : 'nada'}</b></span>`).join('')}</span>${pie}`
    : op === 2 ? renglones(ULTIMOS.slice(0, 2))
      : `<span class="lle-b">${[['vie', 30000], ['sáb', 90000], ['dom', 0], ...dias].map(([d, v]) => `<span class="${d === 'hoy' ? 'hoy' : ''}"><i style="height:${Math.max(3, v / 2400)}px"></i>${d}</span>`).join('')}</span>${pie}`;
  return `<button type="button" class="su">${correa('Te llegó este mes', 1240000)}${cuerpo}</button>`;
}

/** Acomoda la sección. `vista`: 'cuentas' o 'credito'. Sin efectivo se ve el forro de la billetera, vacío. */
export function ordenar(S, { vista = 'cuentas', corriente = false, efectivo = 80000, afuera = false, pago = {}, archivadas = 0, vacia = false, avanzado = false, llega = null } = {}) {
  const s = document.getElementById('sec-tesoreria'), hero = document.getElementById('tesoreria-hero');
  const caja = (k) => s.querySelector(`.tj.${k}`)?.closest('.zz-caja');
  const cu = caja('cuenta'), ta = caja('credito'), cuentas = S.cuentas.filter((c) => c.activa), tarjetas = [...s.querySelectorAll('.tj.credito')];
  s.querySelector('.hero-tesoreria__valor').textContent = pesos(cuentas.reduce((t, c) => t + c.saldo, efectivo));
  const queda = [cu, ta, hero, s.querySelector('.section__header')].filter(Boolean);
  s.querySelectorAll(':scope *').forEach((e) => { if (!queda.some((g) => g === e || g.contains(e) || e.contains(g)) && e.offsetParent) e.classList.add('oc'); });
  const portada = hero.offsetHeight > 60 ? hero.firstElementChild : s.querySelector('.portada');
  portada.classList.add('pt');
  portada.insertAdjacentHTML('afterbegin', '<span class="pf tela"></span>');
  portada.style.setProperty('padding-bottom', '14px', 'important');
  s.style.setProperty('--grano', GRANO);
  const va = cualVa(efectivo), Y = -13;
  const BOLSA = `M3 3H157V62Q157 72 148 75L84 91Q80 92 76 91L12 75Q3 72 3 62Z`;
  /* Lo que sale de la billetera: billetes en Cuentas, tarjetas en Crédito. */
  const sale = {
    cuentas: va < 0 ? '' : [[(va + 3) % 5, 24, -13, -5], [(va + 4) % 5, 28, -15, -1], [va, 32, -13, 3]].map(([k, x, y, g]) => mini(k, x, Y + y, g, 100, 50)).join(''),
    credito: [['#123a7a', 24, -11, -3], ['#a3131f', 34, -9, 3]].map(([t, x, y, g]) => `<g transform="translate(${x} ${Y + y}) rotate(${g} 50 40)"><rect width="100" height="50" rx="7" fill="${t}"/><path d="M0 6.500H100" stroke="#000" stroke-opacity=".55" stroke-width="5"/><rect x=".5" y=".5" width="99" height="49" rx="6.500" fill="none" stroke="#fff" stroke-opacity=".3"/></g>`).join(''),
  };
  const cuero = `<g style="filter:drop-shadow(0 -1px 2px rgb(0 0 0/.45))"><path d="M14 60V${Y + 9}Q14 ${Y} 23 ${Y}H62C70 ${Y} 70 ${Y + 8} 80 ${Y + 8}S90 ${Y} 98 ${Y}H137Q146 ${Y} 146 ${Y + 9}V60Z" fill="url(#cu)" stroke="#28140a" stroke-width="1.500"/></g><path d="M18.500 60V${Y + 11}Q18.500 ${Y + 4.5} 25 ${Y + 4.5}H60C68 ${Y + 4.5} 69 ${Y + 12.5} 80 ${Y + 12.5}S92 ${Y + 4.5} 100 ${Y + 4.5}H135Q141.500 ${Y + 4.5} 141.500 ${Y + 11}V60" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="1.300"/>`;
  const hilos = '<path d="M7 11H153M7 63Q7 69 13 71L77 87Q80 88 83 87L147 71Q153 69 153 63V11M7 63V11"/><path d="M8 58Q44 57 80 74Q116 57 152 58M8 63Q44 62 80 79Q116 62 152 63"/>';
  const solapa = (k) => `<g style="filter:drop-shadow(0 2px 2px rgb(0 0 0/.55))"><path d="M0 2H160V28Q160 32 156 33L84 49Q80 50 76 49L4 33Q0 32 0 28Z" fill="url(#jg${k})"/></g><path d="M0 2H160V28Q160 32 156 33L84 49Q80 50 76 49L4 33Q0 32 0 28Z" fill="url(#je${k})" stroke="rgb(255 255 255/.25)"/><path d="M4.500 3V27Q4.500 29 7 29.500L78 45Q80 45.500 82 45L153 29.500Q155.500 29 155.500 27V3" fill="none" stroke="#f0a94e" stroke-width="1.500" stroke-dasharray="5 3.500"/><circle cx="80" cy="36" r="6" fill="#d98a4a" stroke="#6b3a16"/><circle cx="80" cy="36" r="3" fill="none" stroke="#6b3a16" stroke-opacity=".7"/><circle cx="78" cy="34" r="1.500" fill="#ffe0bd"/>`;
  const adorno = (k) => `<svg viewBox="0 0 160 92" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="je${k}" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><path d="M0 0h1v4H0z" fill="#fff" opacity=".16"/></pattern><linearGradient id="jg${k}" x2="0" y2="1"><stop style="stop-color:var(--je1)"/><stop offset="1" style="stop-color:var(--je2)"/></linearGradient><linearGradient id="cu" x2="0" y2="1"><stop stop-color="#8a5231"/><stop offset="1" stop-color="#4a2917"/></linearGradient></defs>${k === vista ? sale[k] + (k === 'ingresos' ? '' : cuero) : ''}<g style="filter:drop-shadow(0 2px 2px rgb(0 0 0/.55))"><path d="${BOLSA}" fill="url(#jg${k})"/></g><path d="${BOLSA}" fill="url(#je${k})" stroke="rgb(255 255 255/.25)"/><g fill="none" stroke="#f0a94e" stroke-width="1.5" stroke-dasharray="5 3.500">${hilos}</g>${k !== vista ? solapa(k) : [7, 153].map((x) => `<circle cx="${x}" cy="7" r="4" fill="#d98a4a" stroke="#6b3a16"/><circle cx="${x - 1}" cy="6" r="1.300" fill="#ffe0bd"/>`).join('')}</svg>`;
  const tres = llega?.est === 1;
  sale.ingresos = [[24, -13, -4], [32, -10, 3]].map(([x, y, g]) => `<g transform="translate(${x} ${Y + y}) rotate(${g} 50 40)"><path d="M0 4L5 0 10 4 15 0 20 4 25 0 30 4 35 0 40 4 45 0 50 4 55 0 60 4 65 0 70 4 75 0 80 4 85 0 90 4 95 0 100 4V60H0Z" fill="#fffdf7" stroke="#b8b1a3"/><path d="M10 13H60M72 13H90M10 21H48M72 21H90" stroke="#57524a" stroke-width="2.500"/></g>`).join('');
  const cuadros = nodo(`<div class="or-cu${tres ? ' tres' : ''}">${[['cuentas', 'Cuentas'], ['credito', 'Crédito'], ...(tres ? [['ingresos', 'Me llegó']] : [])].map(([k, a]) => `<button type="button" class="${k === vista ? 'ya' : ''}">${adorno(k)}<span>${a}</span></button>`).join('')}</div>`);
  if (!tarjetas.length) { s.classList.add('liso'); portada.style.setProperty('padding-bottom', '26px', 'important'); cuadros.className = 'or-nada'; cuadros.textContent = ''; }
  (cu ?? ta).before(cuadros);
  vestir((vista === 'credito' ? ta : cu).querySelector('.zz'));
  if (vista === 'ingresos') { cuadros.after(nodo(`<div>${tiquete()}</div>`)); cu?.remove(); ta?.remove(); return; }
  if (vista === 'credito') {
    cuadros.after(nodo(`<p class="or-l">Debes <b>${pesos(tarjetas.reduce((t, x) => t + Number(x.dataset.debe), 0))}</b><br>Es dinero prestado: no suma arriba</p>`));
    cu?.remove();
    return;
  }
  ta?.remove();
  cu.querySelector('.bols').before(nodo(`<article class="tj or-bil${afuera ? ' lleno' : ''}">${efectivo ? billete(efectivo, afuera) : '<div class="or-forro"><span><b>Efectivo</b>No llevas nada encima</span><b>$0</b></div>'}</article>`));
  if (vacia) {
    cu.querySelectorAll('.tj.cuenta').forEach((t) => t.remove());
    cu.querySelector('.or-forro').outerHTML = '<div class="or-forro or-sola"><span><b>Tu billetera está vacía</b>Empieza por la cuenta que más usas</span></div>';
    cu.querySelector('.bols>div').outerHTML = `<button type="button" class="or-pon"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>Poner mi primera cuenta</button>`;
    cu.style.marginTop = '22px';
    return;
  }
  const esCorriente = (t) => /corriente/.test(t.querySelector('.tj-cab p').textContent), todas = [...cu.querySelectorAll('.tj.cuenta')];
  if (todas.some(esCorriente) && !todas.every(esCorriente)) {
    cuadros.after(nodo(`<div class="or-tipos"><button type="button" class="${corriente ? '' : 'ya'}">Ahorros</button><button type="button" class="${corriente ? 'ya' : ''}">Corrientes</button></div>`));
    todas.forEach((t) => { if (esCorriente(t) !== corriente) t.remove(); });
  } else cu.style.marginTop = '16px';
  cu.after(nodo(`<div class="or-caja">${llega ? llegado(llega) : pago ? sueldo(pago) : ''}${avanzado ? ['Cómo se reparte tu dinero', 'Lo que te cobraron este año'].map((x) => `<div class="or-arch or-mas"><b>${x}</b>${FLECHA}</div>`).join('') : ''}${archivadas ? `<div class="or-arch"><span>${cuantas(archivadas, 'cuenta que ya no usas', 'cuentas que ya no usas')}</span>${FLECHA}</div>` : ''}</div>`));
}
