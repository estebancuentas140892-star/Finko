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
/* El bolsillo "Me llegó": buscador y el recibo largo, por mes y por día. */
.rc-busca{display:flex;align-items:center;gap:10px;min-height:50px;margin:18px 0 0;padding:0 16px;border-radius:25px;background:#fbe9cf;box-shadow:inset 0 2px 5px rgb(74 46 13/.3);color:#4e4637}.rc-busca .ya{font-weight:600;color:#26231e}.rc-busca .icon{flex:none;--fk-icon-size:22px;width:22px;height:22px}
.rc-t{margin:16px 4px 0;padding:12px 18px 18px;color:#26231e;background:linear-gradient(90deg,rgb(0 0 0/.07),#0000 6% 94%,rgb(0 0 0/.07)),#fffdf7;filter:drop-shadow(0 5px 6px rgb(74 46 13/.35));-webkit-mask:conic-gradient(from -45deg at bottom,#0000,#000 1deg 89deg,#0000 90deg) 50%/12px 100%}
body:not(.light-theme) .rc-busca{background:#22344a;color:#c9d6e4;box-shadow:inset 0 2px 5px rgb(0 0 0/.5)}body:not(.light-theme) .rc-busca .ya{color:#fff}body:not(.light-theme) .rc-t{filter:drop-shadow(0 5px 6px rgb(0 0 0/.5))}
.rc-m{display:flex;align-items:center;gap:8px;justify-content:space-between;margin:0;padding:6px 0 10px;border-bottom:2px dashed #26231e;font-size:1.1875rem}.rc-m strong,.rc-m b{font-weight:700}.rc-m b{flex:1;min-width:0}.rc-t .icon{flex:none;--fk-icon-size:20px;width:20px;height:20px}.rc-t .rc-foto{--fk-icon-size:24px;width:24px;height:24px;color:#1f7a4d}.rc-t2 .rc-m{padding:12px 0;font-size:1rem;border-bottom:1px dashed #8d877b}.rc-t2 .rc-m:last-child{border:0}.rc-d{margin:12px 0 2px;font-size:.9375rem;font-weight:600;color:#7a4a1c}
.rc-r{display:flex;align-items:center;gap:10px;width:100%;min-height:54px;padding:4px 0;border:0;border-bottom:1px dashed #b8b1a3;background:none;color:inherit;font:inherit;font-size:1rem;text-align:left}.rc-r span{flex:1;min-width:0}.rc-r b{display:block;font-weight:600;line-height:1.25;overflow-wrap:break-word}.rc-r small{display:block;font-size:.875rem;color:#57524a}.rc-r strong{font-weight:700;white-space:nowrap}.rc-r:last-child{border:0}
.rc-no{margin:0;padding:18px 0 10px;text-align:center;font-size:1rem}.rc-no b{display:block;margin-bottom:4px;font-size:1.125rem}
.pl{display:flex;align-items:center;gap:10px;width:100%;min-height:58px;margin:0 0 9px;padding:7px 14px;border:0;border-radius:16px;background:#fffdf7;box-shadow:inset 0 1.5px 0 #fff,0 1px 2px rgb(74 46 13/.2),0 7px 12px -4px rgb(74 46 13/.4);color:#26231e;font:inherit;font-size:1rem;text-align:left}.pl span{flex:1;min-width:0}.pl b{display:block;font-weight:600;line-height:1.25}.pl small{display:block;font-size:.875rem;color:#57524a}.pl strong{font-weight:700;white-space:nowrap}.pl .icon{flex:none;--fk-icon-size:20px;width:20px;height:20px}.pl .rc-foto{--fk-icon-size:24px;width:24px;height:24px;color:#1f7a4d}
.ml-t{margin:16px 6px 9px;font-size:1.0625rem;font-weight:700;color:var(--fk-text-primary)}
.al{position:relative;margin:16px 0 0;border-radius:24px;padding:10px 10px 14px}.al-m{display:flex;align-items:center;justify-content:space-between}.al-m p,.al-m b,.al-m strong{color:inherit!important}.al-cuero .al-m b,.al-cuero .al-m strong,.al-jean .al-m b,.al-jean .al-m strong{color:#fff!important}.al-m p{margin:0;text-align:center;font-size:1rem;line-height:1.3}.al-m b{display:block;font-size:1.375rem;font-weight:800;line-height:1.15}.al-m strong{font-weight:700}.al-m button{display:grid;place-items:center;width:44px;height:44px;padding:0;border:0;background:none;color:inherit}.al-m .no{opacity:.4}.al-m .icon{--fk-icon-size:24px;width:24px;height:24px}.al-m .iz{transform:scaleX(-1)}
.al-g{display:grid;grid-template-columns:repeat(7,1fr);gap:3px 0;margin-top:8px;justify-items:center}.al-g i{font:600 .875rem Onest,sans-serif;opacity:.85;padding-bottom:2px}.al-g button{position:relative;width:40px;height:40px;padding:0;border:0;border-radius:50%;background:none;color:inherit;text-align:center!important;font:500 1rem Onest,sans-serif}.al-g .con{font-weight:800}
/* 1. Monedero de cuero: cada día con dinero es una moneda. */
.al-cuero{background:var(--grano),linear-gradient(#7d4a2b,#4a2917);box-shadow:inset 0 0 0 1.5px #28140a,inset 0 3px 0 rgb(255 255 255/.18),0 6px 12px rgb(0 0 0/.4);color:#f3d9b4;text-shadow:0 -1px 0 rgb(0 0 0/.6)}.al-cuero::before{content:"";position:absolute;inset:6px;border:1.5px dashed #c98e54;border-radius:18px;pointer-events:none;opacity:.75}
.al-cuero .con{color:#2b2f33;text-shadow:0 1px 0 rgb(255 255 255/.7);background:radial-gradient(circle,#eef1f3 0 56%,#a9b1b8 57% 60%,#dfe4e8 61% 78%,#9aa3ab 100%);box-shadow:0 1px 0 #6e767d,0 3px 4px rgb(0 0 0/.55)}.al-cuero .ya{background:radial-gradient(circle,#dff3e2 0 56%,#3f8f5e 57% 61%,#5fb37e 62% 80%,#1f6b40 100%);color:#0b3b22;transform:translateY(-3px) scale(1.12);box-shadow:0 1px 0 #14502e,0 7px 8px rgb(0 0 0/.55)}
/* 2. Almanaque de pared: los días con dinero van encerrados con lapicero. */
.al-pared{margin-top:22px;padding:0 10px 12px;border-radius:6px 6px 10px 10px;background:#fffdf7;color:#26231e;box-shadow:0 2px 0 #e9e2d2,0 4px 0 #fffdf7,0 6px 0 #e0d8c6,0 14px 18px -4px rgb(74 46 13/.5)}.al-pared>svg{display:block;width:calc(100% + 20px);max-width:none;height:46px;margin:0 -10px 6px;border-radius:6px 6px 0 0}.al-aros{position:absolute;z-index:1;left:18px;right:18px;top:-9px;display:flex;justify-content:space-between}.al-aros i{width:7px;height:20px;border-radius:4px;background:linear-gradient(90deg,#6f7880,#f1f4f6 45%,#7b848c);box-shadow:0 1px 2px rgb(0 0 0/.4)}.al-pared .al-g i:nth-child(7),.al-pared .al-g button:nth-child(7n){color:#a3131f}
.al-pared .con::before,.al-pared .con::after{content:"";position:absolute;inset:2px 0 3px;border:2px solid #1c5fae;border-radius:48% 52% 55% 45%/55% 48% 52% 45%;transform:rotate(var(--v))}.al-pared .con::after{inset:3px 1px 2px 2px;border-color:#1c5fae transparent transparent #1c5fae;transform:rotate(calc(var(--v) + 40deg))}.al-pared .ya{background:#1c5fae;color:#fff!important}.al-pared .al-g{gap:0;margin-top:2px}.al-pared .al-g button{height:37px}.al-pared+.ml-t{margin-top:18px}
/* 3. Cosido en el jean: los días con dinero son botones de cobre. */
.al-jean{background:repeating-linear-gradient(62deg,rgb(255 255 255/.12) 0 1px,#0000 1px 3px),radial-gradient(90% 90% at 40% 30%,var(--je1),var(--je2));box-shadow:inset 0 1px 0 rgb(255 255 255/.3),0 6px 10px rgb(0 0 0/.4);color:#e6eefb;text-shadow:0 1px 1px rgb(0 0 0/.6)}.al-jean::before,.al-jean::after{content:"";position:absolute;inset:5px;border:1.5px dashed #f0a94e;border-radius:19px;pointer-events:none}.al-jean::after{inset:9px;border-radius:15px}.al-jean{padding:14px 14px 18px}.al-jean .al-g button{width:38px;height:38px}
.al-jean .con{color:#34190a;text-shadow:0 1px 0 rgb(255 255 255/.35);background:radial-gradient(circle at 38% 30%,#ffe2c2,#e3a067 45%,#c67b40 72%,#8a4a20);box-shadow:inset 0 0 0 2px rgb(107 58 22/.55),inset 0 0 0 4px rgb(255 226 194/.35),0 2px 3px rgb(0 0 0/.55)}.al-jean .ya{background:#fffdf7;color:#12305f;outline:2px dashed #f0a94e;outline-offset:-5px;border-radius:12px;box-shadow:0 3px 5px rgb(0 0 0/.5)}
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
/* El bolsillo "Me llegó" (Esteban, 2026-12-31). Cada caso: buscado, título, total, días y meses anteriores. */
const FOTO = '<svg class="icon rc-foto" role="img" aria-label="Tiene foto"><use href="#i-camara"/></svg>', ABAJO = '<svg class="icon" aria-hidden="true"><use href="#i-chevron-down"/></svg>';
const LLEGO = {
  sueldo: ['', 'Diciembre', 2950000, [['Ayer', [['Tu sueldo', 'A Bancolombia', 2600000], ['Clases de inglés', 'A Nequi', 200000, 1]]], ['Martes 15', [['Vendí una bicicleta', 'De Julián, en efectivo', 150000, 1]]]], [['Noviembre', 2780000], ['Octubre', 2600000]]],
  dia: ['', 'Diciembre', 1240000, [['Hoy', [['Domicilios', 'A Nequi', 35000]]], ['Ayer', [['Arreglé una nevera', 'De Marta, a Nequi', 120000, 1]]], ['Martes 29', [['Domicilios', 'A Nequi', 45000]]]], [['Noviembre', 1085000], ['Octubre', 970000]]],
  busca: ['Marta', 'Te pagó 3 veces', 290000, [['30 de diciembre', [['Arreglé una nevera', 'A Nequi', 120000, 1]]], ['14 de noviembre', [['Arreglé una lavadora', 'A Nequi', 90000, 1]]], ['3 de octubre', [['Arreglé una estufa', 'En efectivo', 80000]]]], []],
  nada: ['Marcos', '', 0, [], []],
  primero: ['', 'Diciembre', 35000, [['Hoy', [['Domicilios', 'A Nequi', 35000]]]], []],
  largo: ['', 'Diciembre', 128750000, [['Hoy', [['Diseño de la fachada y los planos de la casa de Santa Elena', 'De María del Pilar Rodríguez Santamaría, a Bancolombia', 125000000, 1]]], ['Ayer', [['Sin nombre', 'En efectivo', 3750000]]]], [['Noviembre', 98400000]]],
};
const tiquete = (cual) => {
  const [q, titulo, total, dias, meses] = LLEGO[cual];
  const renglon = ([a, b, v, f]) => `<button type="button" class="rc-r" data-ir="${f ? 'H-recibo' : 'H-sin'}"><span><b>${a}</b><small>${b}</small></span>${f ? FOTO : ''}<strong>${pesos(v)}</strong></button>`;
  const resto = cual === 'dia' ? `<button type="button" class="rc-r"><span><b>Los demás días</b><small>22 más en diciembre</small></span><strong>$1.040.000</strong>${ABAJO}</button>` : '';
  return `${cual === 'primero' ? '' : `<div class="rc-busca"><svg class="icon" aria-hidden="true"><use href="#i-search"/></svg><span class="${q ? 'ya' : ''}">${q || 'Quién te pagó o por qué'}</span></div>`}<div class="rc-t">${titulo ? `<p class="rc-m"><b>${titulo}</b><strong>${pesos(total)}</strong></p>` : `<p class="rc-no"><b>No hay nada con "${q}"</b>Prueba con otra palabra</p>`}${dias.map(([d, l]) => `<p class="rc-d">${d}</p>${l.map(renglon).join('')}`).join('')}${resto}</div>${meses.length ? `<div class="rc-t rc-t2">${meses.map(([m, v]) => `<p class="rc-m"><b>${m}</b><strong>${pesos(v)}</strong>${ABAJO}</p>`).join('')}</div>` : ''}`;
};

/* Tres maneras de ver lo de adentro (Esteban, 2026-12-31: el recibo largo parecía una sola factura y obligaba a deslizar). */
const busca = '<div class="rc-busca"><svg class="icon" aria-hidden="true"><use href="#i-search"/></svg><span>Quién te pagó o por qué</span></div>';
const papelito = ([a, b, v, f]) => `<button type="button" class="pl"><span><b>${a}</b><small>${b}</small></span>${f ? FOTO : ''}<strong>${pesos(v)}</strong></button>`;
const IZQ = '<svg class="icon iz" aria-hidden="true"><use href="#i-chevron-right"/></svg>';
const mes = (t, v, flechas = true) => `<div class="ml-m">${flechas ? `<button type="button" aria-label="Mes anterior">${IZQ}</button>` : ''}<b>${t}</b><strong>${pesos(v)}</strong>${flechas ? `<button type="button" class="no" aria-label="Mes siguiente">${FLECHA}</button>` : ''}</div>`;
/* El calendario del mes (Esteban, 2026-12-31), en tres diseños. */
const CON = [2, 3, 5, 7, 9, 10, 12, 14, 15, 16, 18, 19, 21, 22, 23, 26, 28, 29, 30, 31];
const PALMA = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0Q1.500 -22 0 -44" fill="none" stroke="#6d5a45" stroke-width="2.200"/><g fill="none" stroke="#1f6b43" stroke-width="3" stroke-linecap="round"><path d="M0 -44Q-9 -52 -16 -44M0 -44Q9 -52 16 -44M0 -44Q-7 -58 -13 -55M0 -44Q7 -58 13 -55M0 -44V-57"/></g></g>`;
const PAISAJE = `<svg viewBox="0 14 361 62" preserveAspectRatio="none" aria-hidden="true"><rect width="361" height="76" fill="#bfe3ee"/><circle cx="296" cy="24" r="13" fill="#ffe08a"/><path d="M0 52L52 20 96 46 150 10 214 48 262 26 361 56V76H0Z" fill="#7fb7a2"/><path d="M0 62Q70 38 150 58T361 52V76H0Z" fill="#4f9a6c"/><path d="M0 70Q120 54 220 68T361 66V76H0Z" fill="#2f7a4c"/>${PALMA(38, 70, 0.95)}${PALMA(66, 72, 0.7)}${PALMA(322, 72, 0.85)}</svg>`;
const almanaque = (clase, techo = '') => () => `${busca}<div class="al ${clase}">${techo}<div class="al-m"><button type="button" aria-label="Mes anterior">${IZQ}</button><p><b>Diciembre</b>Te llegaron <strong>$1.240.000</strong></p><button type="button" class="no" aria-label="Mes siguiente">${FLECHA}</button></div><div class="al-g">${[...'LMMJVSD'].map((d) => `<i>${d}</i>`).join('')}<span></span>${Array.from({ length: 31 }, (_, k) => `<button type="button" class="${CON.includes(k + 1) ? 'con' : ''}${k === 29 ? ' ya' : ''}" style="--v:${(k * 47) % 40 - 20}deg">${k + 1}</button>`).join('')}</div></div><p class="ml-t">Ayer, miércoles 30</p>${papelito(['Arreglé una nevera', 'De Marta, a Nequi', 120000, 1])}`;
const MANERAS = {
  monedas: almanaque('al-cuero'),
  pared: almanaque('al-pared', `<span class="al-aros">${'<i></i>'.repeat(9)}</span>${PAISAJE}`),
  jean: almanaque('al-jean'),
};

/** Acomoda la sección. `vista`: 'cuentas', 'credito' o 'ingresos'. `ingresos`: el caso de LLEGO, o null si nunca le ha llegado nada. Sin efectivo se ve el forro de la billetera, vacío. */
export function ordenar(S, { vista = 'cuentas', corriente = false, efectivo = 80000, afuera = false, pago = {}, archivadas = 0, vacia = false, avanzado = false, ingresos = 'sueldo' } = {}) {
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
  const bolsillos = [['cuentas', 'Cuentas'], ...(tarjetas.length ? [['credito', 'Crédito']] : []), ...(ingresos ? [['ingresos', 'Me llegó']] : [])];
  sale.ingresos = [[24, -13, -4], [32, -10, 3]].map(([x, y, g]) => `<g transform="translate(${x} ${Y + y}) rotate(${g} 50 40)"><path d="M0 4L5 0 10 4 15 0 20 4 25 0 30 4 35 0 40 4 45 0 50 4 55 0 60 4 65 0 70 4 75 0 80 4 85 0 90 4 95 0 100 4V60H0Z" fill="#fffdf7" stroke="#b8b1a3"/><path d="M10 13H60M72 13H90M10 21H48M72 21H90" stroke="#57524a" stroke-width="2.500"/></g>`).join('');
  const cuadros = nodo(`<div class="or-cu${bolsillos.length > 2 ? ' tres' : ''}">${bolsillos.map(([k, a]) => `<button type="button" class="${k === vista ? 'ya' : ''}">${adorno(k)}<span>${a}</span></button>`).join('')}</div>`);
  if (bolsillos.length < 2) { s.classList.add('liso'); portada.style.setProperty('padding-bottom', '26px', 'important'); cuadros.className = 'or-nada'; cuadros.textContent = ''; }
  (cu ?? ta).before(cuadros);
  vestir((vista === 'credito' ? ta : cu).querySelector('.zz'));
  if (vista === 'ingresos') { cuadros.after(nodo(`<div>${(MANERAS[ingresos] ?? tiquete)(ingresos)}</div>`)); cu?.remove(); ta?.remove(); return; }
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
  cu.after(nodo(`<div class="or-caja">${pago ? sueldo(pago) : ''}${avanzado ? ['Cómo se reparte tu dinero', 'Lo que te cobraron este año'].map((x) => `<div class="or-arch or-mas"><b>${x}</b>${FLECHA}</div>`).join('') : ''}${archivadas ? `<div class="or-arch"><span>${cuantas(archivadas, 'cuenta que ya no usas', 'cuentas que ya no usas')}</span>${FLECHA}</div>` : ''}</div>`));
}
