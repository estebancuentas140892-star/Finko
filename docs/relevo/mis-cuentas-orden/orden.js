/* El orden de Mis cuentas que escogió Esteban el 2026-12-31: el jean con Cuentas y Crédito, pestañas de cuero, el billete
   según el efectivo y el sueldo que se acerca. Muestra, no es código de la app: lo monta ../cobros-diseno/pantallas.js. */
import { billete, BILLETES, cualVa } from '../billete/billetes.mjs';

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
/* El jean, con dos bolsillos. Del escogido se asoma un billete o una tarjeta. */
#sec-tesoreria{--je1:#4d74b0;--je2:#2c4a7c}#sec-tesoreria:not(.light-theme *){--je1:#34527f;--je2:#1c3053}
.tela{background:repeating-linear-gradient(62deg,rgb(255 255 255/.13) 0 1px,#0000 1px 3px),repeating-linear-gradient(-28deg,rgb(0 10 40/.12) 0 1px,#0000 1px 4px),radial-gradient(90% 70% at 40% 40%,var(--je1),var(--je2))}
.pf{bottom:-114px;box-shadow:0 5px 7px -1px rgb(0 0 0/.45)}.pf::after{content:"";position:absolute;inset:auto 0 5px;height:5px;border:dashed #f0a94e;border-width:1.5px 0}
.or-cu{height:92px;margin:4px 2px 22px}.or-cu button{padding:0 0 24px;color:#dbe6fa;text-shadow:0 1px 1px rgb(0 0 0/.6)}.or-cu .ya{color:#ffe3b3}
.or-cu button span{display:inline-block;padding:9px 14px}
/* Cómo se nota el escogido, sin parche. Por escoger. 1: jean más claro. 2: el billete se asoma más y el nombre va bordado en dorado. 3: una costura gruesa bajo el nombre y la marquilla roja. */
.or-cu .ya{color:#fff}.or-cu button span{transition:none}
.s1 .ya{--je1:#9dbbe4;--je2:#6d92c8;color:#0d2145;text-shadow:0 1px 0 rgb(255 255 255/.45)}.s1 button:not(.ya){--je1:#3c6099;--je2:#26416e}
:root:not(.light-theme) .s1 .ya,body:not(.light-theme) .s1 .ya{--je1:#8aa9d6;--je2:#5c80b5}
.s2 .ya{color:#ffd98a}.s2 .ya span{font-size:1.3125rem}.s2 button:not(.ya){color:#c6d5f0}
.s3 .ya span{background:linear-gradient(90deg,#ffc266 70%,#0000 0) 14px calc(100% - 2px)/9px 3px repeat-x;background-clip:content-box;padding-bottom:4px;margin-bottom:5px}.s3 .ya::after{content:"";position:absolute;top:22px;left:-3px;width:9px;height:17px;border-radius:1px 2px 2px 1px;background:linear-gradient(90deg,#8f1220,#d4283a);box-shadow:0 1px 2px rgb(0 0 0/.5)}
/* Sin tarjetas de crédito. Por escoger: el jean liso, un bolsillo ancho o el de crédito, vacío. */
.liso .pf{bottom:0}.liso .pf::after{bottom:6px}.or-cu.ancho button{flex:0 0 100%}.or-cu .vacio{font-size:1rem}.or-cu .vacio small{display:block;margin-top:4px;font-size:.8125rem;font-weight:500}
.or-l{margin:14px 6px 12px;font-size:1rem;line-height:1.4;color:var(--fk-text-primary)}.or-l b{font-weight:700}
/* Las pestañas salen de la billetera. */
.or-tipos{display:flex;align-items:flex-end;gap:4px;margin:8px 5px -14px}
.or-tipos button{flex:1;min-width:0;min-height:56px;padding:0 4px 12px;border:0;text-align:center!important;font:700 1.1875rem Onest,sans-serif;white-space:nowrap;color:#d9b98c;text-shadow:0 -1px 0 rgb(0 0 0/.7);border-radius:18px 18px 0 0;background:linear-gradient(180deg,#5b3620,#40240f);box-shadow:inset 0 1px 0 rgb(255 255 255/.18);outline:1.5px dashed rgb(231 192 138/.45);outline-offset:-6px}
.or-tipos .ya{min-height:62px;padding-bottom:14px;color:#ffe3b3;background:linear-gradient(180deg,#9b6039,#6b3f22);box-shadow:inset 0 1.5px 0 rgb(255 255 255/.35),0 -3px 8px rgb(0 0 0/.28);outline-color:#f0cd97}
.or-tipos+*{position:relative;z-index:1}
/* La billetera: el cuero va por detrás y asoma a los lados; costura del mismo tono y borde quemado. Tres formas, por escoger. */
.zz.w{position:relative;isolation:isolate;padding:0 11px;--c1:#7d4a2b;--c2:#4a2917;--hilo:#c08f5f;--filo:#28140a}
.zz.w:not(.light-theme *){--c1:#5f3821;--c2:#2f190e;--hilo:#96683f;--filo:#140904}
.zz.w::before{content:"";position:absolute;z-index:-1;inset:-10px 0 18px;border-radius:20px 20px 26px 26px;background:var(--grano),linear-gradient(90deg,#0000 97%,rgb(0 0 0/.25)),linear-gradient(var(--c1),var(--c2));box-shadow:inset 0 0 0 1.5px var(--filo),inset 0 3px 0 rgb(255 255 255/.16),0 5px 9px rgb(0 0 0/.4)}
.zz.w::after{content:"";position:absolute;z-index:-1;inset:-5px 5px 18px;border:1px dashed var(--hilo);border-bottom:0;border-radius:15px 15px 0 0;opacity:.9}
.zz.w .bols{margin-inline:-11px;filter:drop-shadow(0 -2px 2px rgb(0 0 0/.5)) drop-shadow(0 7px 7px rgb(0 0 0/.35))}.zz.w .bols>div span+span{border-left:0}
.zz.w .bols>div::before{content:"";position:absolute;top:6px;bottom:2px;left:50%;width:2px;margin-left:-1px;background:linear-gradient(90deg,rgb(0 0 0/.5) 50%,rgb(255 255 255/.18) 50%)}
.zz.w .bols>div span{text-shadow:0 -1px 0 rgb(0 0 0/.6),0 1px 0 rgb(255 255 255/.12)}
.zz.w .tj.or-bil{margin-inline:-3px}.or-tipos:has(+.zz-caja .w){margin:8px 12px -4px}
.w2{--c1:#6a2f22!important;--c2:#3a1510!important;--hilo:#a4604a!important}.w2 .esq{position:absolute;bottom:0;width:30px;height:30px;background:linear-gradient(135deg,#fff0ad,#e2ac28 48%,#ffe07c 66%,#a86c0b);box-shadow:inset 0 0 0 1px rgb(80 48 0/.6)}.w2 .esq.i{left:0;border-radius:0 30px 0 26px}.w2 .esq.d{right:0;border-radius:30px 0 26px 0}
.w3 .tira{position:absolute;z-index:2;top:-8px;left:50%;width:32px;height:42px;margin-left:-16px;border-radius:7px 7px 16px 16px;background:var(--grano),linear-gradient(var(--c1),var(--c2));box-shadow:inset 0 0 0 1.5px var(--filo),inset 0 2px 0 rgb(255 255 255/.2),0 3px 4px rgb(0 0 0/.5)}.w3 .tira::before{content:"";position:absolute;inset:5px;border:1px dashed var(--hilo);border-radius:5px 5px 14px 14px}.w3 .tira::after{content:"";position:absolute;bottom:6px;left:6px;width:20px;height:20px;border-radius:50%;background:radial-gradient(circle,#0000 6px,rgb(80 48 0/.6) 6.500px 7px,#0000 7.500px),linear-gradient(135deg,#fff0ad,#e2ac28 48%,#ffe07c 66%,#a86c0b);box-shadow:0 0 0 1px rgb(0 0 0/.5),0 2px 3px rgb(0 0 0/.5)}
/* El efectivo, como un billete detrás del cuero. */
.zz .tj.or-bil{height:136px;margin:-46px -5px 0;padding:0!important;overflow:hidden;border-radius:0;background:none;box-shadow:none}
.zz .tj.ab+.tj.or-bil{margin-top:-14px}.or-bil svg{display:block;width:100%}.zz .tj.or-bil.lleno{height:auto}.zz .or-bil.lleno+.bols{margin-top:-26px}
.or-forro{display:flex;justify-content:space-between;height:100%;margin:26px 12px 0;padding:14px 16px;border-radius:10px 10px 0 0;background:linear-gradient(#2c1a10,#3d2517);box-shadow:inset 0 5px 9px rgb(0 0 0/.6);color:#f3e3cd;font-size:.9375rem;line-height:1.35}.or-forro b{display:block;font-size:1.0625rem}
/* El sueldo: la correa con su título, la fila de días y cuánto falta. */
.or-caja{position:relative;padding-top:11px}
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
.pts{flex:1 1 60px;max-width:66px;height:22px;align-self:flex-end;margin-bottom:28px;background:radial-gradient(circle,var(--fk-text-primary) 2px,#0000 2.500px) center/13px 100%;opacity:.6}
.tr{opacity:.8}.tr~.tr{opacity:.65}.tr~.tr~.tr{opacity:.5}
.ho{position:relative;flex:none;display:block;width:76px;height:84px;margin:0 8px;border-radius:15px;text-align:center;color:#17233f;background:linear-gradient(180deg,#fff,#e6ebf5);box-shadow:inset 0 0 0 1px rgb(20 40 90/.12),2px 3px 0 -1px #cfd8ea,4px 6px 0 -2px #aebbd6,3px 12px 12px -5px rgb(0 0 0/.5)}
.ho i{display:block;height:29px;border-radius:15px 15px 0 0;color:#fff;font:700 .9375rem/32px Onest,sans-serif;letter-spacing:.06em;background:linear-gradient(180deg,#3f6ad0,#1f418f)}.ho.esh i{color:#3f2b03;background:linear-gradient(#ffdf7a,#e0a21c)}
.ho strong{display:block;font-size:2.25rem;line-height:53px;font-weight:800;letter-spacing:-.03em}
.ho::before,.ho::after{content:"";position:absolute;z-index:1;top:-5px;width:6px;height:13px;border-radius:4px;background:linear-gradient(90deg,#8f9aac,#f4f7fb 50%,#7e899c);box-shadow:0 1px 2px rgb(0 0 0/.45)}.ho::before{left:18px}.ho::after{right:18px}
.or-arch{display:flex;align-items:center;justify-content:space-between;margin:6px 6px 0;font-size:.9375rem;color:var(--fk-text-primary)}
/* El almanaque, y el día de pago, billetes. Tres formas, por escoger. 1 y 3: una sola tira de papel que sale de la correa. */
:is(.d1,.d3) .dias{align-items:stretch;margin:0 -16px 12px;padding:0 16px;color:#1b2a4d;background:linear-gradient(rgb(0 0 0/.3),#0000 12px),linear-gradient(#fbf6e8,#efe6cf);mask:linear-gradient(#000 0 0) top/100% calc(100% - 6px) no-repeat,conic-gradient(from -45deg at 50% 100%,#000 90deg,#0000 0) bottom/12px 6.500px repeat-x}
:is(.d1,.d3) .dsu{align-content:center;padding:16px 0 20px;border-right:2px dotted #a99b78}:is(.d1,.d3) .dsu.hoy::after{inset:auto;top:41px;bottom:auto;width:44px;height:33px;border:2.500px solid #c98a08;border-radius:50% 46% 52% 44%;background:none;box-shadow:none;transform:rotate(-7deg)}
:is(.d1,.d3) .dsu:last-child,:is(.d1,.d3) .dsu:has(+.bi){border-right:0}:is(.d1,.d3) .pts{align-self:center;margin:14px 6px 0;background-image:radial-gradient(circle,#1b2a4d 2px,#0000 2.500px)}
.tr.tr.tr{opacity:.8}
.ho.bi{width:106px;height:98px;margin:0 -4px 0 2px;border-radius:0;color:#0b3323;background:none;box-shadow:none}.ho.bi::before,.ho.bi::after{display:none}.ho.bi svg{display:block;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 3px 3px rgb(0 0 0/.35))}
.d3 .ho.bi{margin-left:10px;margin-right:-6px;width:100px}
/* 2: la hoja del almanaque, con los billetes asomados por detrás. */
.d2 .dias{margin:16px 0 0;padding:16px 8px 14px 2px}.d2 .hoja{position:relative;flex:none;width:92px;margin-left:4px;isolation:isolate}.d2 .hoja>svg{position:absolute;z-index:-1;top:-27px;left:-12px;width:118px;height:84px;overflow:visible;filter:drop-shadow(0 2px 2px rgb(0 0 0/.35))}.d2 .hoja .ho{margin:0 8px}
/* En 320 px, los días se juntan y la hoja baja un poco. */
@media (max-width:359px){.dsu{flex-basis:36px}.dsu b{font-size:1.25rem}.ho{width:66px;margin:0 4px}.ho::before{left:14px}.ho::after{right:14px}.su .correa{padding:0 24px}.correa .t{font-size:1.0625rem}.correa .v{font-size:1.3125rem}.su .ren{font-size:.9375rem}.su .cu{font-size:1rem}.pts{flex-basis:26px}.or-tipos button{font-size:1.0625rem}}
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
function vestir(zz, forma) {
  zz.classList.add('w', `w${forma}`);
  zz.style.setProperty('--grano', GRANO);
  const muesca = forma === 1 ? 'H150C166 8 164 25 185.500 25S205 8 221 8' : '';
  const b = zz.querySelector('.bols'), borde = `M0 8${muesca}H371V58Q371 84 345 84H26Q0 84 0 58Z`, id = `w${forma}${zz.querySelector('.credito') ? 'c' : ''}`;
  const hilo = forma === 1 ? 'H147C163 13.500 162 30.500 185.500 30.500S208 13.500 224 13.500' : '';
  b.querySelector('.cuero').innerHTML = `<defs><linearGradient id="${id}" x2="0" y2="1"><stop style="stop-color:var(--c1)"/><stop offset="1" style="stop-color:var(--c2)"/></linearGradient><clipPath id="${id}k"><path d="${borde}"/></clipPath></defs><path d="${borde}" fill="url(#${id})"/><foreignObject width="371" height="84" clip-path="url(#${id}k)"><div xmlns="http://www.w3.org/1999/xhtml" style="height:84px;background:var(--grano)"></div></foreignObject><path d="${borde}" fill="none" stroke="var(--filo)" stroke-width="1.5"/><path d="M4 10.200${muesca.replaceAll(' 8', ' 10.200').replaceAll('25', '27.200')}H367" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.200"/><path d="M5.500 13.500${hilo}H365.500V58Q365.500 78.500 345 78.500H26Q5.500 78.500 5.500 58Z" fill="none" stroke="var(--hilo)" stroke-dasharray="3 2.500" stroke-width="1"/>`;
  b.insertAdjacentHTML('beforeend', ['', '<i class="esq i"></i><i class="esq d"></i>', '<i class="tira"></i>'][forma - 1]);
}
const COSTURA = [5, 41].map((y) => `<line x1="0" x2="100%" y1="${y}" y2="${y}" stroke="#e7c08a" stroke-width="1.5" stroke-dasharray="6 4" opacity=".85"/>`).join('');

/* Un billete pequeño, del color de los del efectivo. */
const mini = (k, x, y, g = 0, w = 88, h = 46) => { const b = BILLETES[k]; return `<g transform="translate(${x} ${y}) rotate(${g} ${w / 2} ${h})"><rect width="${w}" height="${h}" rx="3" fill="${b.p}"/><rect x="2.500" y="2.500" width="${w - 5}" height="${h - 5}" rx="1.500" fill="${b.f[0]}"/><rect x="5" y="5" width="${w - 10}" height="${h - 10}" fill="none" stroke="${b.m}" stroke-width="1"/><path d="M9 10h${w - 18}M9 ${h - 10}h${w - 18}" stroke="${b.v}" stroke-width="2.500" stroke-dasharray="2 1.500"/><circle cx="${w / 2}" cy="${h / 2}" r="${h * 0.3}" fill="${b.o}" stroke="${b.m}"/></g>`; };
const letras = (x, y, t, px, tinta = '#0b3323') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Onest,sans-serif" font-weight="800" font-size="${px}" fill="${tinta}">${t}</text>`;
/* El día de pago: un fajo con su cinta, la hoja con billetes detrás, o los billetes abiertos. */
const pagoEn = (forma, dia, num, hoja) => [
  `<span class="ho bi"><svg viewBox="0 0 106 98" aria-hidden="true">${letras(53, 26, dia, 15, dia === 'HOY' ? '#8a4b00' : '#1b2a4d')}${[9, 6, 3].map((d) => mini(4, 5, 33 + d, 0, 96, 46)).join('')}${mini(4, 5, 33, 0, 96, 46)}<path d="M32 32h42v57H32z" fill="${dia === 'HOY' ? '#ffd96b' : '#fff'}"/><path d="M32 79h42v10H32z" fill="#000" opacity=".12"/>${letras(53, 66, num, 30)}</svg></span>`,
  `<span class="hoja"><svg viewBox="0 0 112 80" aria-hidden="true">${mini(2, 12, 12, -17)}${mini(3, 12, 8, 0)}${mini(4, 12, 12, 17)}</svg>${hoja}</span>`,
  `<span class="ho bi"><svg viewBox="0 0 106 98" aria-hidden="true">${mini(2, 6, 18, -20, 88, 58)}${mini(3, 8, 22, -9, 88, 58)}${mini(4, 10, 27, 3, 90, 60)}<g transform="rotate(3 55 57)"><circle cx="55" cy="57" r="27" fill="${dia === 'HOY' ? '#ffd96b' : '#fff'}" stroke="#14593f" stroke-width="1.500"/>${letras(55, 47, dia, 12)}${letras(55, 73, num, 27)}</g></svg></span>`,
][forma - 1];

/* La fila empieza en hoy. Si falta poco, la hoja del sueldo se corre un puesto cada día; si falta mucho, unos puntos resumen los del medio. */
function sueldo({ faltan = 30, fecha = [2027, 0, 30], valor = 2600000, cada = 'Cada mes, el día 30', dias = 1 } = {}) {
  const dia = (n) => new Date(fecha[0], fecha[1], fecha[2] + n);
  const suelto = (n, k = '') => { const d = dia(n), hoy = n === -faltan; return `<span class="dsu ${hoy ? 'hoy' : ''} ${k}">${hoy ? 'hoy' : DIAS[d.getDay()]}<b>${d.getDate()}</b></span>`; };
  const hoja = pagoEn(dias, faltan ? DIAS[dia(0).getDay()].toUpperCase() : 'HOY', fecha[2], `<span class="ho${faltan ? '' : ' esh'}"><i>${faltan ? DIAS[dia(0).getDay()].toUpperCase() : 'HOY'}</i><strong>${fecha[2]}</strong></span>`);
  const punto = '<span class="pts"></span>';
  const partes = faltan > 5
    ? [...[0, 1, 2].map((k) => suelto(k - faltan)), punto, suelto(-1), hoja]
    : [...rango(-faltan, -1).map((n) => suelto(n)), hoja, ...rango(1, 5 - faltan).map((n) => suelto(n, 'tr'))];
  const fila = partes.join('');
  const cuanto = faltan > 1 ? `Te llega en ${faltan} días` : faltan ? 'Te llega mañana' : 'Te llega hoy';
  return `<button type="button" class="su d${dias}"><span class="ren correa"><svg aria-hidden="true">${grano('grc')}${COSTURA}</svg><span class="t">Tu sueldo fijo</span><b class="v">${pesos(valor)}</b>${FLECHA}</span><span class="dias">${fila}</span><span class="ren"><span class="cu">${cuanto}</span><span>${cada}</span></span></button>`;
}

/** Acomoda la sección. `vista`: 'cuentas' o 'credito'. Sin efectivo se ve el forro de la billetera, vacío. */
export function ordenar(S, { vista = 'cuentas', corriente = false, efectivo = 80000, afuera = false, pago = {}, archivadas = 0, forma = 1, senal = 1, sin = 1 } = {}) {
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
  const BOLSA = 'M3 3H157V62Q157 72 148 75L84 91Q80 92 76 91L12 75Q3 72 3 62Z';
  const b = BILLETES[cualVa(efectivo)];
  const asoma = { cuentas: b ? `<g transform="rotate(-3 80 10)"><path d="M20-15h122v40H20z" fill="${b.f[0]}"/><path d="M25-10h112v30H25z" fill="none" stroke="${b.m}" stroke-width="1.5"/></g>` : '', credito: '<g transform="rotate(3 80 10)"><rect x="24" y="-15" width="116" height="44" rx="9" fill="#a3131f"/><path d="M24-4h116" stroke="#3b0408" stroke-width="7"/></g>' };
  const adorno = (k) => `<svg viewBox="0 0 160 92" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="je${k}" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><path d="M0 0h1v4H0z" fill="#fff" opacity=".16"/></pattern><linearGradient id="jg${k}" x2="0" y2="1"><stop style="stop-color:var(--je1)"/><stop offset="1" style="stop-color:var(--je2)"/></linearGradient></defs>${k === vista ? `<g transform="translate(0 ${senal === 2 ? -11 : 0})">${asoma[k]}</g>` : ''}<g style="filter:drop-shadow(0 2px 2px rgb(0 0 0/.55))"><path d="${BOLSA}" fill="url(#jg${k})"/></g><path d="${BOLSA}" fill="url(#je${k})" stroke="rgb(255 255 255/.25)"/><g fill="none" stroke="#f0a94e" stroke-width="1.5" stroke-dasharray="5 3.500"><path d="M7 11H153M7 63Q7 69 13 71L77 87Q80 88 83 87L147 71Q153 69 153 63V11M7 63V11"/><path d="M8 58Q44 57 80 74Q116 57 152 58M8 63Q44 62 80 79Q116 62 152 63"/></g>${[7, 153].map((x) => `<circle cx="${x}" cy="7" r="4" fill="#d98a4a" stroke="#6b3a16"/><circle cx="${x - 1}" cy="6" r="1.300" fill="#ffe0bd"/>`).join('')}</svg>`;
  const solo = !tarjetas.length;
  const cuadros = nodo(`<div class="or-cu s${senal}${solo && sin === 2 ? ' ancho' : ''}">${[['cuentas', 'Cuentas'], ...(solo && sin === 2 ? [] : [['credito', solo ? 'Crédito<small>Sin tarjetas</small>' : 'Crédito']])].map(([k, a]) => `<button type="button" class="${k === vista ? 'ya' : solo ? 'vacio' : ''}">${adorno(k)}<span>${a}</span></button>`).join('')}</div>`);
  if (solo && sin === 1) { s.classList.add('liso'); portada.style.setProperty('padding-bottom', '26px', 'important'); cuadros.className = 'or-nada'; cuadros.textContent = ''; }
  (cu ?? ta).before(cuadros);
  vestir((vista === 'credito' ? ta : cu).querySelector('.zz'), forma);
  if (vista === 'credito') {
    cuadros.after(nodo(`<p class="or-l">Debes <b>${pesos(tarjetas.reduce((t, x) => t + Number(x.dataset.debe), 0))}</b><br>Es dinero prestado: no suma arriba</p>`));
    cu?.remove();
    return;
  }
  ta?.remove();
  cu.querySelector('.bols').before(nodo(`<article class="tj or-bil${afuera ? ' lleno' : ''}">${efectivo ? billete(efectivo, afuera) : '<div class="or-forro"><span><b>Efectivo</b>No llevas nada encima</span><b>$0</b></div>'}</article>`));
  const esCorriente = (t) => /corriente/.test(t.querySelector('.tj-cab p').textContent), todas = [...cu.querySelectorAll('.tj.cuenta')];
  if (todas.some(esCorriente) && !todas.every(esCorriente)) {
    cuadros.after(nodo(`<div class="or-tipos"><button type="button" class="${corriente ? '' : 'ya'}">Ahorros</button><button type="button" class="${corriente ? 'ya' : ''}">Corrientes</button></div>`));
    todas.forEach((t) => { if (esCorriente(t) !== corriente) t.remove(); });
  } else cu.style.marginTop = '16px';
  cu.after(nodo(`<div class="or-caja">${pago ? sueldo(pago) : ''}${archivadas ? `<div class="or-arch"><span>${cuantas(archivadas, 'cuenta archivada', 'cuentas archivadas')}</span>${FLECHA}</div>` : ''}</div>`));
}
