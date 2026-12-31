/* El orden de Mis cuentas que escogió Esteban el 2026-12-31: Cuentas y Crédito, pestañas de cuero, el billete
   según el efectivo y el sueldo que se acerca. Muestra, no es código de la app: lo monta ../cobros-diseno/pantallas.js. */
import { billete } from '../billete/billetes.mjs';

export const CSS = `
#sec-tesoreria .oc{display:none!important}
#sec-tesoreria{--ti:var(--fk-text-primary);--az1:#34549f;--az2:#1e3474;--az3:#142350;--hilo:#e7c08a}
#sec-tesoreria:not(.light-theme *){--az1:#263f7d;--az2:#182a5b;--az3:#0f1b3e}
/* La parte de arriba. */
#sec-tesoreria.section::before,#sec-tesoreria.section::after,#sec-tesoreria .portada::before,#sec-tesoreria .portada::after{display:none!important}
.pt.pt{position:relative;overflow:visible!important;isolation:isolate;background:none!important;box-shadow:none!important}
.pf{position:absolute;inset:-60px -16px 0;z-index:-1}.pf svg{position:absolute;inset:0;width:100%;height:100%}
.a1 .pf{background:linear-gradient(170deg,var(--az1),var(--az2) 55%,var(--az3))}
/* Cuentas y Crédito, en la correa; una trabilla café abraza el escogido. */
.or-cu{position:relative;z-index:2;display:flex}.or-cu button{position:relative;flex:1;min-width:0;padding:0;border:0;background:none;text-align:center!important;white-space:nowrap;color:#d5def5;font:600 1.1875rem/1 Onest,sans-serif;text-shadow:0 -1px 0 rgb(0 0 0/.75)}
.or-cu .ya{color:#ffe9c4;font-weight:800}
.or-cu.correa{height:46px;margin:0 -16px;padding:0 26px;background:linear-gradient(var(--az1),var(--az3));box-shadow:inset 0 1px 0 rgb(255 255 255/.3),0 4px 5px rgb(0 0 0/.35)}
.or-cu.correa .ya::before{content:"";position:absolute;z-index:-1;inset:-5px 10px;border-radius:9px;background:linear-gradient(180deg,#9b6039,#5f361c);box-shadow:inset 0 1.5px 0 rgb(255 255 255/.35),0 3px 5px rgb(0 0 0/.5)}
.or-cu.correa .ya::after{content:"";position:absolute;z-index:-1;inset:0 15px;border:1.5px dashed #f0cd97;border-radius:6px}
/* Sin bloque: el valor va sobre el fondo. */
#sec-tesoreria.a2 :is(.hero-tesoreria__label,.hero-tesoreria__valor){color:var(--ti)!important;-webkit-text-fill-color:var(--ti)!important;background:none!important;text-shadow:none!important}
#sec-tesoreria.a2 .hero-tesoreria__ojo .icon{stroke:var(--ti)!important;color:var(--ti)!important;filter:none!important}
.a1 .or-cu.correa{margin-top:-14px}
.pf em{position:absolute;bottom:13%;left:50%;width:28px;height:28px;margin-left:-14px;border-radius:50%;background:radial-gradient(circle,#0000 8px,#5b6673 8.500px 9.500px,#0000 10px),linear-gradient(135deg,#fff,#aeb8c4 45%,#eef2f6 70%,#7d8896);box-shadow:0 0 0 1px rgb(0 0 0/.45),0 2px 4px rgb(0 0 0/.5)}
.a3 .or-cu{height:44px;margin:-102px 8px 48px;justify-content:space-between}.a3 .or-cu button{flex:0 0 132px}.a3 .or-cu .ya{font-size:1.3125rem}.a3 .or-cu button:not(.ya){color:#b7c6ea}
.or-l{margin:14px 6px 12px;font-size:1rem;line-height:1.4;color:var(--fk-text-primary)}.or-l b{font-weight:700}
/* Las pestañas salen de la billetera. */
.or-tipos{display:flex;align-items:flex-end;gap:4px;margin:8px 5px -14px}
.or-tipos button{flex:1;min-width:0;min-height:56px;padding:0 4px 12px;border:0;text-align:center!important;font:700 1.1875rem Onest,sans-serif;white-space:nowrap;color:#d9b98c;text-shadow:0 -1px 0 rgb(0 0 0/.7);border-radius:18px 18px 0 0;background:linear-gradient(180deg,#5b3620,#40240f);box-shadow:inset 0 1px 0 rgb(255 255 255/.18);outline:1.5px dashed rgb(231 192 138/.45);outline-offset:-6px}
.or-tipos .ya{min-height:62px;padding-bottom:14px;color:#ffe3b3;background:linear-gradient(180deg,#9b6039,#6b3f22);box-shadow:inset 0 1.5px 0 rgb(255 255 255/.35),0 -3px 8px rgb(0 0 0/.28);outline-color:#f0cd97}
.or-tipos+*{position:relative;z-index:1}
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
/* Tres aspectos de la fila de días, por escoger. 1: ojales en la correa. */
.su.d1 .correa{height:144px;padding-bottom:98px}.d1 .correa::before,.d1 .correa::after{display:none}
.d1 .dias{position:relative;margin:-97px 0 24px;padding:0 6px;color:#ffe9c4;text-shadow:0 -1px 0 rgb(0 0 0/.75)}
.d1 .dsu{gap:4px}.d1 .dsu b{order:3;font-size:1.25rem}.d1 .dsu::before{content:"";order:2;width:24px;height:24px;border-radius:50%;background:radial-gradient(circle,#070c1b 6px,#4b5563 6.500px 7.500px,#0000 8px),linear-gradient(135deg,#fff,#aeb8c4 45%,#eef2f6 70%,#7d8896);box-shadow:0 0 0 1px rgb(0 0 0/.5),0 2px 3px rgb(0 0 0/.5)}
.d1 .dsu.hoy::after{display:none}.d1 .dsu.hoy::before{background:radial-gradient(circle at 38% 30%,#fff6cf,#f3c445 45%,#a86f0c)}
.d1 .pts{align-self:center;margin:0;background-image:radial-gradient(circle,#ffe9c4 2px,#0000 2.500px)}
.d1 .ho{width:78px;height:78px;margin:0 2px 0 6px;border-radius:50%;color:#3f2b03;text-shadow:0 1px 0 rgb(255 255 255/.55);background:radial-gradient(circle,#0000 31px,#8f5f0a 31.500px 32.500px,#0000 33px),linear-gradient(135deg,#fff2b8,#eebf3f 45%,#ffe38a 65%,#b67a12);box-shadow:0 0 0 1px rgb(0 0 0/.5),0 4px 6px rgb(0 0 0/.55)}
.d1 .ho::before,.d1 .ho::after,.d2 .ho::before,.d2 .ho::after,.d3 .ho::before,.d3 .ho::after{display:none}.d1 .ho i{height:27px;padding-top:9px;color:inherit;line-height:20px;background:none!important}.d1 .ho strong{font-size:1.875rem;line-height:34px}
/* 2: una sola tira de papel que sale de la correa, con sus cortes punteados. */
.d2 .dias{align-items:stretch;margin:0 -16px 12px;padding:0 16px;color:#1b2a4d;background:linear-gradient(rgb(0 0 0/.3),#0000 12px),linear-gradient(#fbf6e8,#efe6cf);mask:linear-gradient(#000 0 0) top/100% calc(100% - 6px) no-repeat,conic-gradient(from -45deg at 50% 100%,#000 90deg,#0000 0) bottom/12px 6.500px repeat-x}
.d2 .dsu{align-content:center;padding:16px 0 20px;border-right:2px dotted #a99b78}.d2 .dsu.hoy::after{inset:auto;top:38px;bottom:auto;width:44px;height:33px;border:2.500px solid #c98a08;border-radius:50% 46% 52% 44%;background:none;box-shadow:none;transform:rotate(-7deg)}
.d2 .pts{align-self:center;margin:14px 8px 0;background-image:radial-gradient(circle,#1b2a4d 2px,#0000 2.500px)}
.d2 .ho{width:88px;height:auto;margin:0;padding:12px 0 18px;border-radius:0;color:#fff;background:linear-gradient(rgb(0 0 0/.3),#0000 12px),linear-gradient(#2f58b5,#1f418f);box-shadow:none}.d2 .ho.esh{color:#3f2b03;background:linear-gradient(rgb(0 0 0/.3),#0000 12px),linear-gradient(#ffdf7a,#e9b233)}.d2 .ho i{height:24px;color:inherit;line-height:26px;background:none!important}.d2 .ho strong{line-height:44px;font-size:2.5rem}
.d2 .dsu:last-child{border:0}
/* 3: el hilo de la correa cuelga hasta el sobre del sueldo. */
.d3 .dias{position:relative;display:block;height:122px;margin:0;padding:0}.d3 .dias>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.d3 .dsu{position:absolute;width:44px;margin-left:-22px;gap:4px}.d3 .dsu::before{content:"";width:16px;height:16px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#8fb0ff,#34549f 55%,#142350);box-shadow:0 2px 3px rgb(0 0 0/.45)}.d3 .dsu.hoy::before{width:22px;height:22px;margin:-3px 0;background:radial-gradient(circle at 35% 30%,#fff6cf,#f3c445 50%,#a86f0c)}.d3 .dsu.hoy::after{display:none}.d3 .dsu b{font-size:1.375rem}
.d3 .ho{position:absolute;width:92px;height:auto;margin:0 0 0 -46px;border-radius:0;background:none;box-shadow:none;color:var(--fk-text-primary)}.d3 .ho svg{display:block;width:92px;filter:drop-shadow(0 4px 4px rgb(0 0 0/.4))}.d3 .ho i{display:inline;color:inherit;font-size:1rem;letter-spacing:0;background:none!important}.d3 .ho strong{display:inline;font-size:1.5rem;line-height:28px}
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
const costura = (...ys) => ys.map((y) => `<line x1="0" x2="100%" y1="${y}" y2="${y}" stroke="#e7c08a" stroke-width="1.5" stroke-dasharray="6 4" opacity=".85"/>`).join('');
const COSTURA = costura(5, 41);

/* El sobre del sueldo, con un billete asomado, y el hilo del que cuelgan los días. */
const SOBRE = '<svg viewBox="0 0 92 62" aria-hidden="true"><path d="M15 4h62v34H15z" fill="#2f8f63"/><path d="M19 8h54v28H19z" fill="none" stroke="#bfe8cf" stroke-width="1.5"/><circle cx="46" cy="18" r="8" fill="#bfe8cf"/><text x="46" y="22.500" text-anchor="middle" font-size="12" font-weight="800" fill="#1b6243">$</text><path d="M5 24h82a4 4 0 0 1 4 4v29a5 5 0 0 1-5 5H6a5 5 0 0 1-5-5V28a4 4 0 0 1 4-4z" fill="#e2bd80"/><path d="M1 28l39 20q6 3 12 0l39-20v29a5 5 0 0 1-5 5H6a5 5 0 0 1-5-5z" fill="#f1d5a1"/><path d="M1 28l39 20q6 3 12 0l39-20" fill="none" stroke="#b98d49" stroke-width="1.5"/></svg>';
function colgar(partes) {
  const n = partes.length - 1, y = (t) => 8 + 4 * 30 * t * (1 - t);
  const pone = (h, k) => { const t = n ? k / n : 1, x = n ? 7 + t * 77 : 50; return h.includes('class="ho') ? h.replace('<span', `<span style="left:${x}%;top:2px"`).replace('<i>', `${SOBRE}<i>`).replace('</i><strong>', '</i> <strong>') : h.replace('<span', `<span style="left:${x}%;top:${y(t)}px"`); };
  const hilo = n ? `<svg viewBox="0 0 100 122" preserveAspectRatio="none" aria-hidden="true"><path d="M7 16Q45.500 76 84 16" fill="none" stroke="#c58f3f" stroke-width="2.500" stroke-dasharray="7 4" vector-effect="non-scaling-stroke"/></svg>` : '';
  return hilo + partes.map(pone).join('');
}

/* La fila empieza en hoy. Si falta poco, la hoja del sueldo se corre un puesto cada día; si falta mucho, unos puntos resumen los del medio. */
function sueldo({ faltan = 30, fecha = [2027, 0, 30], valor = 2600000, cada = 'Cada mes, el día 30', dias = 0 } = {}) {
  const dia = (n) => new Date(fecha[0], fecha[1], fecha[2] + n);
  const suelto = (n, k = '') => { const d = dia(n), hoy = n === -faltan; return `<span class="dsu ${hoy ? 'hoy' : ''} ${k}">${hoy ? 'hoy' : DIAS[d.getDay()]}<b>${d.getDate()}</b></span>`; };
  const hoja = `<span class="ho${faltan ? '' : ' esh'}"><i>${faltan ? DIAS[dia(0).getDay()].toUpperCase() : 'HOY'}</i><strong>${fecha[2]}</strong></span>`;
  const punto = '<span class="pts"></span>';
  const partes = faltan > 5
    ? [...[0, 1, 2].map((k) => suelto(k - faltan)), punto, suelto(-1), hoja]
    : [...rango(-faltan, -1).map((n) => suelto(n)), hoja, ...rango(1, 5 - faltan).map((n) => suelto(n, 'tr'))];
  const fila = dias === 3 ? colgar(partes.filter((x) => x !== punto && !x.includes(' tr"'))) : partes.join('');
  const cuanto = faltan > 1 ? `Te llega en ${faltan} días` : faltan ? 'Te llega mañana' : 'Te llega hoy';
  return `<button type="button" class="su d${dias}"><span class="ren correa"><svg aria-hidden="true">${grano('grc')}${dias === 1 ? costura(5, 41, 139) : COSTURA}</svg><span class="t">Tu sueldo fijo</span><b class="v">${pesos(valor)}</b>${FLECHA}</span><span class="dias">${fila}</span><span class="ren"><span class="cu">${cuanto}</span><span>${cada}</span></span></button>`;
}

/** Acomoda la sección. `vista`: 'cuentas' o 'credito'. Sin efectivo se ve el forro de la billetera, vacío. */
export function ordenar(S, { vista = 'cuentas', corriente = false, efectivo = 80000, afuera = false, pago = {}, archivadas = 0, arriba = 1 } = {}) {
  const s = document.getElementById('sec-tesoreria'), hero = document.getElementById('tesoreria-hero');
  const caja = (k) => s.querySelector(`.tj.${k}`)?.closest('.zz-caja');
  const cu = caja('cuenta'), ta = caja('credito'), cuentas = S.cuentas.filter((c) => c.activa), tarjetas = [...s.querySelectorAll('.tj.credito')];
  s.querySelector('.hero-tesoreria__valor').textContent = pesos(cuentas.reduce((t, c) => t + c.saldo, efectivo));
  const queda = [cu, ta, hero, s.querySelector('.section__header')].filter(Boolean);
  s.querySelectorAll(':scope *').forEach((e) => { if (!queda.some((g) => g === e || g.contains(e) || e.contains(g)) && e.offsetParent) e.classList.add('oc'); });
  const portada = hero.offsetHeight > 60 ? hero.firstElementChild : s.querySelector('.portada');
  portada.classList.add('pt');
  s.classList.add(`a${arriba}`);
  /* La solapa de la billetera, con su broche. */
  const solapa = (d) => `M${d} -4V${152 - d}Q${d} ${176 - d} ${34 + d / 2} ${178 - d}C110 ${182 - d} 126 ${212 - d} 196.500 ${212 - d}S283 ${182 - d} ${359 - d / 2} ${178 - d}Q${393 - d} ${176 - d} ${393 - d} ${152 - d}V-4`;
  if (arriba === 1) portada.insertAdjacentHTML('afterbegin', `<span class="pf"><svg aria-hidden="true">${grano('grp')}</svg></span>`);
  if (arriba === 3) portada.insertAdjacentHTML('afterbegin', `<span class="pf"><svg viewBox="0 0 393 216" preserveAspectRatio="none" style="filter:drop-shadow(0 5px 5px rgb(0 0 0/.4))" aria-hidden="true"><defs><linearGradient id="sg" x2="0" y2="1"><stop style="stop-color:var(--az1)"/><stop offset="1" style="stop-color:var(--az3)"/></linearGradient><linearGradient id="sm" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".45" stop-color="#aeb8c4"/><stop offset=".7" stop-color="#eef2f6"/><stop offset="1" stop-color="#7d8896"/></linearGradient>${grano('gso').replace('</filter>', '<feComposite in2="SourceGraphic" operator="in"/></filter>').replace(/<rect.*$/, '')}</defs><path d="${solapa(0)}Z" fill="url(#sg)"/><path d="${solapa(0)}Z" filter="url(#gso)" opacity=".5"/><path d="${solapa(7)}" fill="none" stroke="#e7c08a" stroke-width="1.5" stroke-dasharray="6 4" opacity=".85"/></svg><em></em></span>`);
  portada.style.setProperty('padding-bottom', arriba === 3 ? '88px' : '14px', 'important');
  const cuadros = nodo(`<div class="or-cu ${arriba === 3 ? '' : 'correa'}">${arriba === 3 ? '' : `<svg aria-hidden="true" style="z-index:-1">${grano('gra')}${COSTURA}</svg>`}${[['cuentas', 'Cuentas'], ['credito', 'Crédito']].map(([k, a]) => `<button type="button" class="${k === vista ? 'ya' : ''}">${a}</button>`).join('')}</div>`);
  (cu ?? ta).before(cuadros);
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
