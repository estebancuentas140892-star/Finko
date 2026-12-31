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
/* El jean, con dos bolsillos. El escogido está abierto, con la billetera adentro; el otro, cerrado con su solapa y su botón. */
#sec-tesoreria{--je1:#4d74b0;--je2:#2c4a7c}#sec-tesoreria:not(.light-theme *){--je1:#34527f;--je2:#1c3053}
.tela{background:repeating-linear-gradient(62deg,rgb(255 255 255/.13) 0 1px,#0000 1px 3px),repeating-linear-gradient(-28deg,rgb(0 10 40/.12) 0 1px,#0000 1px 4px),radial-gradient(90% 70% at 40% 40%,var(--je1),var(--je2))}
.pf{bottom:-128px;box-shadow:0 5px 7px -1px rgb(0 0 0/.45)}.pf::after{content:"";position:absolute;inset:auto 0 5px;height:5px;border:dashed #f0a94e;border-width:1.5px 0}
.or-cu{height:92px;margin:18px 2px 22px}.or-cu button{padding:0 0 24px;color:#dbe6fa;text-shadow:0 1px 1px rgb(0 0 0/.6)}.or-cu .ya{color:#ffe3b3}
.or-cu button span{display:inline-block;padding:9px 14px}
.or-cu button:not(.ya){color:#cfdcf4}.or-cu .ya{color:#fff;font-size:1.3125rem}
.or-cu button:not(.ya){padding:0 0 58px}
/* Sin tarjetas de crédito, el jean va liso: no hay nada que escoger. */
.liso .pf{bottom:0}.liso .pf::after{bottom:6px}
.or-l{margin:14px 6px 12px;font-size:1rem;line-height:1.4;color:var(--fk-text-primary)}.or-l b{font-weight:700}
/* Las pestañas salen de la billetera. */
.or-tipos{display:flex;align-items:flex-end;gap:4px;margin:8px 5px -14px}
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
.zz.w .tj.or-bil{margin-inline:-3px}.or-tipos:has(+.zz-caja .w){margin:8px 12px -4px}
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
.ho{flex:none;display:block}
.or-arch{display:flex;align-items:center;justify-content:space-between;margin:6px 6px 0;font-size:.9375rem;color:var(--fk-text-primary)}
/* Los días van sueltos sobre el fondo y el día de pago son billetes con su fecha. Tres formas, por escoger. */
.su .dias{margin:8px 0 0;padding:4px 2px 10px}.tr.tr.tr{opacity:.8}
.ho.bi{width:112px;height:102px;margin-top:-8px!important;margin:0 -2px 0 4px}.ho.bi svg{display:block;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 3px 3px rgb(0 0 0/.35))}
@container (max-width:18rem){.zz.w .chip{display:none}}
/* En 320 px, los días se juntan y la hoja baja un poco. */
@media (max-width:359px){.dsu{flex-basis:36px}.dsu b{font-size:1.25rem}.ho.bi{width:94px;height:78px}.su .correa{padding:0 24px}.correa .t{font-size:1.0625rem}.correa .v{font-size:1.3125rem}.su .ren{font-size:.9375rem}.su .cu{font-size:1rem}.pts{flex-basis:26px}.or-tipos button{font-size:1.0625rem}}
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
const COSTURA = [5, 41].map((y) => `<line x1="0" x2="100%" y1="${y}" y2="${y}" stroke="#e7c08a" stroke-width="1.5" stroke-dasharray="6 4" opacity=".85"/>`).join('');

/* Un billete pequeño, del color de los del efectivo. */
const mini = (k, x, y, g = 0, w = 88, h = 46) => { const b = BILLETES[k]; return `<g transform="translate(${x} ${y}) rotate(${g} ${w / 2} ${h})"><rect width="${w}" height="${h}" rx="3" fill="${b.p}"/><rect x="2.500" y="2.500" width="${w - 5}" height="${h - 5}" rx="1.500" fill="${b.f[0]}"/><rect x="5" y="5" width="${w - 10}" height="${h - 10}" fill="none" stroke="${b.m}" stroke-width="1"/><path d="M9 10h${w - 18}M9 ${h - 10}h${w - 18}" stroke="${b.v}" stroke-width="2.500" stroke-dasharray="2 1.500"/><circle cx="${w / 2}" cy="${h / 2}" r="${h * 0.3}" fill="${b.o}" stroke="${b.m}"/><text x="${w / 2}" y="${h / 2 + 6}" text-anchor="middle" font-family="Onest,sans-serif" font-weight="800" font-size="17" fill="${b.m}">$</text></g>`; };
const letras = (x, y, t, px, tinta = '#0b3323') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Onest,sans-serif" font-weight="800" font-size="${px}" fill="${tinta}">${t}</text>`;
/* El día de pago: la misma billetera, pequeña, con su marco, su muesca y su surco, llena de billetes. */
const pagoEn = (dia, num) => {
  const tinta = dia === 'HOY' ? '#ffd96b' : '#ffe9c4';
  const borde = 'M2 53H36C43 53 43 63 56 63S69 53 76 53H110V89Q110 101 98 101H14Q2 101 2 89Z', surco = 'M6 57H34.500C41 57 42 67 56 67S71 57 77.500 57H106V88.500Q106 97 97.500 97H14.500Q6 97 6 88.500Z';
  return `<span class="ho bi"><svg viewBox="0 0 112 102" aria-hidden="true"><defs><linearGradient id="mb" x2="0" y2="1"><stop stop-color="#8a5231"/><stop offset="1" stop-color="#4a2917"/></linearGradient></defs><rect x="3" y="33" width="106" height="50" rx="9" fill="url(#mb)" stroke="#28140a" stroke-width="1.500"/><path d="M6.500 60V44Q6.500 36.500 14 36.500H98Q105.500 36.500 105.500 44V60" fill="none" stroke="#000" stroke-opacity=".4" stroke-width="1.200"/>${mini(1, 13, 13, -13, 80, 50)}${mini(2, 14, 10, -6, 80, 50)}${mini(3, 16, 9, 1, 80, 50)}${mini(4, 18, 12, 8, 80, 50)}<path d="${borde}" fill="#000" opacity=".35" transform="translate(0 -1.500)"/><path d="${borde}" fill="url(#mb)" stroke="#28140a" stroke-width="1.500"/><path d="${surco}" transform="translate(0 1)" fill="none" stroke="#fff" stroke-opacity=".2"/><path d="${surco}" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="1.300"/>${letras(33, 90, dia, 15, tinta)}${letras(74, 91, num, 28, tinta)}</svg></span>`;
};

/* Otras ideas para el día de pago, por escoger. 1: el bolsillo del jean. 2: el gancho dorado. 3: el carriel. 4: el cajero. */
const fila3 = (y) => `${mini(1, 13, y + 4, -13, 80, 50)}${mini(2, 14, y + 1, -6, 80, 50)}${mini(3, 16, y, 1, 80, 50)}${mini(4, 18, y + 3, 8, 80, 50)}`;
const otras = (forma, dia, num) => {
  const hoy = dia === 'HOY', dib = {
    1: () => {
      const b = 'M4 42H108V78Q108 84 102 86L60 100Q56 101 52 100L10 86Q4 84 4 78Z', t = hoy ? '#ffd96b' : '#fff';
      return `<defs><linearGradient id="pj" x2="0" y2="1"><stop style="stop-color:var(--je1)"/><stop offset="1" style="stop-color:var(--je2)"/></linearGradient><pattern id="pt" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><path d="M0 0h1v3H0z" fill="#fff" opacity=".16"/></pattern></defs>${fila3(5)}<path d="${b}" fill="url(#pj)" stroke="#14254a"/><path d="${b}" fill="url(#pt)"/><path d="M8 48.500H104M8 48.500V77Q8 81 12 82.500L53 96Q56 97 59 96L100 82.500Q104 81 104 77V48.500" fill="none" stroke="#f0a94e" stroke-width="1.400" stroke-dasharray="4 2.500"/>${[8, 104].map((x) => `<circle cx="${x}" cy="46" r="3.500" fill="#d98a4a" stroke="#6b3a16"/>`).join('')}${letras(32, 76, dia, 15, t)}${letras(74, 78, num, 28, t)}`;
    },
    2: () => `<defs><linearGradient id="gd" x2="1" y2="1"><stop stop-color="#fff0ad"/><stop offset=".45" stop-color="#e2ac28"/><stop offset=".65" stop-color="#ffe07c"/><stop offset="1" stop-color="#a86c0b"/></linearGradient></defs>${mini(2, 6, 14, -9, 98, 62)}${mini(3, 6, 18, -4, 98, 62)}${mini(4, 6, 24, 0, 100, 64)}<path d="M2 57Q2 50 9 50H96Q104 50 104 58V76Q104 84 96 84H9Q2 84 2 77Z" fill="#000" opacity=".28" transform="translate(1 3)"/><path d="M2 57Q2 50 9 50H96Q104 50 104 58V76Q104 84 96 84H9Q2 84 2 77Z" fill="url(#gd)" stroke="#6b4606"/><path d="M6 55H97Q100 55 100 58V76Q100 80 96 80H6" fill="none" stroke="#6b4606" stroke-opacity=".45"/>${letras(30, 73, dia, 16, '#4a3003')}${letras(73, 76, num, 29, '#4a3003')}`,
    3: () => `<defs><linearGradient id="ca" x2="0" y2="1"><stop stop-color="#7d4a2b"/><stop offset="1" stop-color="#3f2212"/></linearGradient></defs><path d="M13 58C6 14 34 3 56 3S106 14 99 58" fill="none" stroke="#1c0e07" stroke-width="6.500"/><path d="M13 58C6 14 34 3 56 3S106 14 99 58" fill="none" stroke="#7d4a2b" stroke-width="3.500"/><g transform="translate(6 11) scale(.9)">${fila3(3)}</g><path d="M8 50H104L107 90Q107 100 97 100H15Q5 100 5 90Z" fill="url(#ca)" stroke="#170b05" stroke-width="2.500"/><path d="M7 48H105V72Q105 90 88 90H24Q7 90 7 72Z" fill="#2a160b" stroke="#120803" stroke-width="1.500"/><g stroke-width="2" stroke-linecap="round">${Array.from({ length: 58 }, (_, k) => { const x = 10 + (k % 29) * 3.25, y = 52 + Math.floor(k / 29) * 5; return `<path d="M${x.toFixed(1)} ${y}l${((k * 7) % 5) - 2} 7" stroke="${['#6b3d1e', '#8e5830', '#4a2812', '#b27a4a'][(k * 5) % 4]}"/>`; }).join('')}</g><path d="M7 65H105V72Q105 90 88 90H24Q7 90 7 72Z" fill="#8a5231"/><path d="M7 65.500H105" stroke="#cf2434" stroke-width="2"/><path d="M7 67.500H105" stroke="#f3c22b" stroke-width="1.500"/>${letras(33, 85, dia, 13, hoy ? '#ffd96b' : '#ffe9c4')}${letras(73, 87, num, 23, hoy ? '#ffd96b' : '#ffe9c4')}`,
    4: () => `<defs><linearGradient id="ac" x2="0" y2="1"><stop stop-color="#f4f7fa"/><stop offset=".5" stop-color="#aab5c0"/><stop offset="1" stop-color="#6c7884"/></linearGradient></defs><rect x="2" y="6" width="108" height="30" rx="9" fill="url(#ac)" stroke="#3b4651"/><rect x="9" y="17" width="94" height="9" rx="4.500" fill="#0c1218"/>${[7, 105].map((x) => `<circle cx="${x}" cy="12" r="1.800" fill="#56616c"/>`).join('')}<circle cx="96" cy="12" r="2.500" fill="${hoy ? '#35e08a' : '#d6a21c'}"/><clipPath id="cj"><path d="M0 22H112V102H0Z"/></clipPath><g clip-path="url(#cj)">${mini(3, 14, 26, -2, 82, 68)}${mini(4, 15, 2, 1, 82, 94)}</g><path d="M13 22H99V28H13Z" fill="#000" opacity=".35"/><rect x="21" y="42" width="70" height="42" rx="8" fill="${hoy ? '#ffd96b' : '#fffdf5'}" stroke="#14593f"/>${letras(56, 55, dia, 12)}${letras(56, 80, num, 27)}`,
  }[forma];
  return `<span class="ho bi"><svg viewBox="0 0 112 102" aria-hidden="true">${dib()}</svg></span>`;
};

/* La fila empieza en hoy. Si falta poco, la hoja del sueldo se corre un puesto cada día; si falta mucho, unos puntos resumen los del medio. */
function sueldo({ faltan = 30, fecha = [2027, 0, 30], valor = 2600000, cada = 'Cada mes, el día 30', idea = 0 } = {}) {
  const dia = (n) => new Date(fecha[0], fecha[1], fecha[2] + n);
  const suelto = (n, k = '') => { const d = dia(n), hoy = n === -faltan; return `<span class="dsu ${hoy ? 'hoy' : ''} ${k}">${hoy ? 'hoy' : DIAS[d.getDay()]}<b>${d.getDate()}</b></span>`; };
  const rotulo = faltan ? DIAS[dia(0).getDay()].toUpperCase() : 'HOY', hoja = idea ? otras(idea, rotulo, fecha[2]) : pagoEn(rotulo, fecha[2]);
  const punto = '<span class="pts"></span>';
  const partes = faltan > 5
    ? [...[0, 1, 2].map((k) => suelto(k - faltan)), punto, suelto(-1), hoja]
    : [...rango(-faltan, -1).map((n) => suelto(n)), hoja, ...rango(1, 5 - faltan).map((n) => suelto(n, 'tr'))];
  const fila = partes.join('');
  const cuanto = faltan > 1 ? `Te llega en ${faltan} días` : faltan ? 'Te llega mañana' : 'Te llega hoy';
  return `<button type="button" class="su"><span class="ren correa"><svg aria-hidden="true">${grano('grc')}${COSTURA}</svg><span class="t">Tu sueldo fijo</span><b class="v">${pesos(valor)}</b>${FLECHA}</span><span class="dias">${fila}</span><span class="ren"><span class="cu">${cuanto}</span><span>${cada}</span></span></button>`;
}

/** Acomoda la sección. `vista`: 'cuentas' o 'credito'. Sin efectivo se ve el forro de la billetera, vacío. */
export function ordenar(S, { vista = 'cuentas', corriente = false, efectivo = 80000, afuera = false, pago = {}, archivadas = 0 } = {}) {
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
  const adorno = (k) => `<svg viewBox="0 0 160 92" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="je${k}" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><path d="M0 0h1v4H0z" fill="#fff" opacity=".16"/></pattern><linearGradient id="jg${k}" x2="0" y2="1"><stop style="stop-color:var(--je1)"/><stop offset="1" style="stop-color:var(--je2)"/></linearGradient><linearGradient id="cu" x2="0" y2="1"><stop stop-color="#8a5231"/><stop offset="1" stop-color="#4a2917"/></linearGradient></defs>${k === vista ? sale[k] + cuero : ''}<g style="filter:drop-shadow(0 2px 2px rgb(0 0 0/.55))"><path d="${BOLSA}" fill="url(#jg${k})"/></g><path d="${BOLSA}" fill="url(#je${k})" stroke="rgb(255 255 255/.25)"/><g fill="none" stroke="#f0a94e" stroke-width="1.5" stroke-dasharray="5 3.500">${hilos}</g>${k !== vista ? solapa(k) : [7, 153].map((x) => `<circle cx="${x}" cy="7" r="4" fill="#d98a4a" stroke="#6b3a16"/><circle cx="${x - 1}" cy="6" r="1.300" fill="#ffe0bd"/>`).join('')}</svg>`;
  const cuadros = nodo(`<div class="or-cu">${[['cuentas', 'Cuentas'], ['credito', 'Crédito']].map(([k, a]) => `<button type="button" class="${k === vista ? 'ya' : ''}">${adorno(k)}<span>${a}</span></button>`).join('')}</div>`);
  if (!tarjetas.length) { s.classList.add('liso'); portada.style.setProperty('padding-bottom', '26px', 'important'); cuadros.className = 'or-nada'; cuadros.textContent = ''; }
  (cu ?? ta).before(cuadros);
  vestir((vista === 'credito' ? ta : cu).querySelector('.zz'));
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
