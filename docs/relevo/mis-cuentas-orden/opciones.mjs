/* Mis cuentas en dos cuadros, "Cuentas" y "Crédito", y tres formas de distinguir la cuenta
   corriente de la de ahorros.
   Con la app servida en FK_URL: node docs/relevo/mis-cuentas-orden/opciones.mjs <carpeta> */
import { createRequire } from 'node:module';
import path from 'node:path';
import { sembrar, estadoBase } from '../../../tests/e2e/helpers/estado.js';
import { billete, BILLETES } from '../billete/billetes.mjs';
import { icono, PAREJAS } from './iconos.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const sale = path.resolve(process.argv[2]), URL_ = process.env.FK_URL ?? 'http://localhost:8082';
const CSS = `
#sec-tesoreria .oc{display:none!important}
.or-cu{position:relative;z-index:2;display:flex;gap:5px;margin:-40px 0 0}
.or-cu button{flex:1;min-width:0;height:64px;padding:4px 6px;border:0;text-align:center!important;border-radius:12px;color:#fff;font:600 .9375rem/1.2 Onest,sans-serif;background:linear-gradient(170deg,#3c4a6e,#1b2442);box-shadow:inset 0 1px 0 rgb(255 255 255/.25),0 6px 10px -4px rgb(0 0 0/.55)}
.or-cu button:first-child{border-bottom-left-radius:26px}.or-cu button:last-child{border-bottom-right-radius:26px}
.or-cu button b{display:block;margin-top:3px;font-size:1.0625rem;font-weight:700;white-space:nowrap}
.or-cu button{position:relative;align-self:flex-end;height:60px;color:#d5def5}.or-cu .ya{height:66px;color:#fff}.or-cu{align-items:flex-end;height:66px;margin-top:-42px}
.or-cu button{color:#c3d0ee}.or-cu .ya{color:#fff}
:is(.q2,.q3) button{background:linear-gradient(180deg,#22366b,#131f45)}.q2 .ya{background:linear-gradient(180deg,#9b6039,#6b3f22)}.q3 .ya{background:linear-gradient(180deg,#3f62b4,#24407f)}
:is(.q2,.q3) button::after{content:"";position:absolute;inset:5px;border:1.5px dashed rgb(231 192 138/.4);border-radius:8px;pointer-events:none}:is(.q2,.q3) .ya::after{border-color:#e7c08a}
:is(.q2,.q3) button:first-child::after{border-bottom-left-radius:21px}:is(.q2,.q3) button:last-child::after{border-bottom-right-radius:21px}
.or-cu.q1{gap:0;overflow:hidden;border-radius:18px 18px 30px 30px;background:#131f45;box-shadow:inset 0 1px 0 rgb(255 255 255/.3),0 7px 10px -3px rgb(0 0 0/.5);filter:none}.q1 button{height:66px!important;border-radius:0!important;box-shadow:none!important;background:linear-gradient(180deg,#22366b,#131f45)}.q1 .ya{background:linear-gradient(180deg,#4468b8,#25427f)}
.q1::after{content:"";position:absolute;inset:6px;border:1.5px dashed #e7c08a;border-radius:13px 13px 25px 25px;pointer-events:none;opacity:.85}.q1::before{content:"";position:absolute;z-index:1;top:7px;bottom:7px;left:50%;border-left:1.5px dashed #e7c08a;opacity:.85}
.pt{position:relative;overflow:visible!important;isolation:isolate}.pt>.pf{position:absolute;inset:-60px -16px -7px;z-index:-1;border-radius:0 0 42px 42px;overflow:hidden}.pt.pt{background:none!important}
.pf{--p1:#34549f;--p2:#1e3474;--p3:#142350}.pf:not(.light-theme *){--p1:#263f7d;--p2:#182a5b;--p3:#0f1b3e}.pf .cz{position:absolute;inset:0;border-radius:inherit;overflow:hidden;background:linear-gradient(170deg,var(--p1),var(--p2) 55%,var(--p3));box-shadow:inset 0 -1.5px 0 rgb(255 255 255/.22)}
.pf svg{position:absolute;left:0;bottom:0;width:100%;height:100%}.pf u{position:absolute;inset:-20px 7px 7px;border:1.5px dashed #e7c08a;border-radius:0 0 34px 34px;opacity:.75}
.pt2 .pf{background:linear-gradient(#7d4a2a,#54301b)}.pt2 .pf .cz{inset:0 0 13px;border-radius:0 0 34px 34px;box-shadow:0 2px 4px rgb(0 0 0/.5)}.pt2 .pf u{inset:-20px 5px 5px;border-radius:0 0 37px 37px;opacity:1}
.pf svg.te{top:auto;bottom:42px;height:11px;filter:drop-shadow(0 1.5px 1.5px rgb(0 0 0/.5))}
.or-l{margin:14px 6px 12px;font-size:1rem;line-height:1.4;color:var(--fk-text-primary)}
.or-l b{font-weight:700}
.zz .tj.or-bil{height:136px;margin:-46px -5px 0;padding:0!important;overflow:hidden;border-radius:0;background:none;box-shadow:none}.zz .tj.ab+.tj.or-bil{margin-top:-14px}.or-bil svg{display:block;width:100%}.zz .tj.or-bil.lleno{height:auto}.zz .or-bil.lleno+.bols{margin-top:-26px}
.or-forro{display:flex;justify-content:space-between;height:100%;margin:26px 12px 0;padding:14px 16px;border-radius:10px 10px 0 0;background:linear-gradient(#2c1a10,#3d2517);box-shadow:inset 0 5px 9px rgb(0 0 0/.6);color:#f3e3cd;font-size:.9375rem;line-height:1.35}.or-forro b{display:block;font-size:1.0625rem}
.or-tipos{display:flex;margin:14px 0}.or-tipos button{display:flex;align-items:center;justify-content:center;flex:1;min-width:0;min-height:50px;padding:0 4px;border:0;text-align:center!important;font:600 1rem Onest,sans-serif;white-space:nowrap}.or-tipos .icon{width:24px;height:24px;--fk-icon-size:24px;vertical-align:-6px;margin-right:7px}
.t2{gap:4px;margin:8px 5px -14px!important;align-items:flex-end}.t2 button{min-height:56px;padding-bottom:12px;border-radius:18px 18px 0 0;color:#ecd9c1;background:linear-gradient(180deg,#5b3620,#40240f);box-shadow:inset 0 1px 0 rgb(255 255 255/.18);outline:1.5px dashed rgb(231 192 138/.45);outline-offset:-6px}.t2 .ya{min-height:62px;padding-bottom:14px;color:#fff;font-weight:700;background:linear-gradient(180deg,#9b6039,#6b3f22);box-shadow:inset 0 1.5px 0 rgb(255 255 255/.35),0 -3px 8px rgb(0 0 0/.28);outline-color:#f0cd97}.t2+*{position:relative;z-index:1}
.or-tipos .ic{width:29px;height:29px;margin:-4px 7px -4px 0;filter:drop-shadow(0 1.5px 1px rgb(0 0 0/.5))}
.or-tit{margin:20px 6px 8px;font-size:1.1875rem;font-weight:700;color:var(--fk-text-primary)}.or-tit+.or-ing{margin-top:0}
.su{box-sizing:border-box;display:block;width:100%;padding:12px 16px 12px 12px;border:0;border-radius:26px;font:inherit;text-align:left;color:var(--fk-text-primary);background:var(--fk-pz-neutra);box-shadow:var(--fk-pz-sombra)}
.su-f{display:flex;align-items:center;gap:14px}.su-f>span:not(.ho){flex:1;min-width:0}.su b.v{display:block;font-size:1.625rem;line-height:1.15;font-weight:800;letter-spacing:-.03em}.su .k{display:block;margin-top:2px;font-size:.9375rem;line-height:1.35}.su .icon{flex:none;width:18px;height:18px;--fk-icon-size:18px}
.ho{position:relative;flex:none;display:block;width:66px;height:72px;overflow:visible;border-radius:13px;text-align:center;color:#17233f;background:linear-gradient(180deg,#fff,#e6ebf5);box-shadow:inset 0 0 0 1px rgb(20 40 90/.14),0 4px 7px -2px rgb(0 0 0/.42),3px 4px 0 -1px #b9c5dd}
.ho i{display:block;height:25px;border-radius:13px 13px 0 0;color:#fff;font:700 .8125rem/27px Onest,sans-serif;letter-spacing:.06em;background:linear-gradient(180deg,#3f6ad0,#1f418f)}.ho strong{display:block;font-size:1.875rem;line-height:45px;font-weight:800;letter-spacing:-.03em}.ho::before,.ho::after{content:"";position:absolute;z-index:1;top:-5px;width:6px;height:13px;border-radius:4px;background:linear-gradient(90deg,#8f9aac,#f4f7fb 50%,#7e899c);box-shadow:0 1px 2px rgb(0 0 0/.45)}.ho::before{left:15px}.ho::after{right:15px}
.su.su{padding:0;border-radius:0;background:none;box-shadow:none}
.su .ren{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 6px}.su .ren .t{flex:1;font-size:1.1875rem;font-weight:700}.su .ren b.v{font-size:1.5rem}.su .ren .k{margin:0;font-size:1rem}
.ho{width:76px;height:84px;border-radius:15px;box-shadow:inset 0 0 0 1px rgb(20 40 90/.12),2px 3px 0 -1px #cfd8ea,4px 6px 0 -2px #aebbd6,3px 12px 12px -5px rgb(0 0 0/.5)}.ho i{height:29px;border-radius:15px 15px 0 0;font-size:.9375rem;line-height:32px}.ho strong{font-size:2.25rem;line-height:53px}.ho::before{left:18px}.ho::after{right:18px}
.fila{display:flex;align-items:center;justify-content:center;margin:12px -11px 13px}
.su .ren .cu{font-size:1.125rem;font-weight:700}.dsu{position:relative;flex:none;display:grid;justify-items:center;gap:5px;width:47px;font-size:.875rem;color:var(--fk-text-primary)}.dsu b{font-size:1.5rem;line-height:1;font-weight:700}
.dsu.hoy{font-weight:700}.dsu.hoy::after{content:"";position:absolute;bottom:-11px;width:26px;height:5px;border-radius:3px;background:linear-gradient(#ffdf7a,#e0a21c);box-shadow:0 1px 2px rgb(0 0 0/.35)}
.pts{flex:1;max-width:66px;height:22px;align-self:flex-end;margin-bottom:28px;background:radial-gradient(circle,var(--fk-text-primary) 2px,#0000 2.500px) center/13px 100%;opacity:.6}
.f1{justify-content:flex-start;margin:-1px 0 -5px;padding:8px 2px 14px}.f1 .ho{margin:0 8px}.f1 .dsu{flex:1 0 44px}.f1 .pts{flex:1 1 60px}.f1 .tr{opacity:.55}.f1 .tr~.tr{opacity:.35}.f1 .tr~.tr~.tr{opacity:.2}
.ho.esh i{color:#3f2b03;background:linear-gradient(#ffdf7a,#e0a21c)}
.t2.sin button{font-size:1.1875rem;font-weight:700;color:#d9b98c;text-shadow:0 -1px 0 rgb(0 0 0/.7)}.t2.sin .ya{color:#ffe3b3}
.or-tipos .ic{filter:drop-shadow(0 1.5px 1px rgb(0 0 0/.5))}
.or-ing{margin-top:14px}
.or-caja{position:relative;z-index:0;padding-top:1px}.sep{position:absolute;z-index:-1;left:-16px;right:-16px;pointer-events:none}
.co{top:9px;filter:drop-shadow(0 4px 4px rgb(0 0 0/.35));--k1:#8f5733;--k2:#4c2a16}.co:not(.light-theme *){--k1:#6d4229;--k2:#371e11}.co svg{display:block;width:100%;overflow:visible}
.or-caja .or-ing{margin-top:11px}.su .ren:first-child{height:44px;padding:0 8px}.su .ren:first-child :is(.t,b.v){color:#ffe9c4;text-shadow:0 -1px 0 rgb(0 0 0/.75),0 1px 0 rgb(255 255 255/.12)}.su .ren:first-child .icon{color:#ffe9c4}.f1.f1{margin-top:1px}
.con1 .co{--k1:#34549f;--k2:#142350}.con1 .co:not(.light-theme *){--k1:#263f7d;--k2:#0f1b3e}.con1 .su .ren:first-child{padding:0 14px}
.con2 .su .ren:first-child{padding:0 42px 0 4px}.con2 .ren:first-child .icon{display:none}
.con3 .or-ing{margin-top:14px}.con3 .co{top:4px}.con3 .su .ren:first-child :is(.t,b.v,.icon){visibility:hidden}.con3 .co text{font-family:Onest,sans-serif;font-weight:700;fill:#ffe9c4}.con3 .f1.f1{margin-top:3px}
.or-arch{display:flex;align-items:center;justify-content:space-between;margin:6px 6px 0;font-size:.9375rem;color:var(--fk-text-primary)}.or-arch .icon{width:18px;height:18px;--fk-icon-size:18px}`;
/* Sin efectivo se ve el forro de la billetera, vacío. */
const FORRO = '<div class="or-forro"><span><b>Efectivo</b>No llevas nada encima</span><b>$0</b></div>';
const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--no-proxy-server'] });
async function foto([rotulo, tema, vista, abre = '', efectivo = 80000, corta, faltan = 30], forma = 1, cual = 1) {
  const c = await nav.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'es-CO', colorScheme: tema, serviceWorkers: 'block' });
  const p = await c.newPage(); p.on('pageerror', (e) => console.log('ERROR', rotulo, e.message));
  await sembrar(p, estadoBase({ config: { nombre: 'Laura', nivel: 'intermedio', tema },
    cuentas: [{ id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'billetera', saldo: 420000, activa: true, exenta4x1000: false, sinCuotaManejo: true, datosTransferencia: { llaves: [{ tipo: 'Celular', valor: '3001234567' }] } }, { id: 'c2', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 1350000, activa: true, sinCuotaManejo: true, exenta4x1000: true }, { id: 'c4', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Corriente', saldo: 600000, sobregiro: 500000, activa: true, sinCuotaManejo: true }],
    compromisos: [['t3', 'Davivienda', 3000000, 85000, 620000], ['t1', 'Bancolombia', 4000000, 162000, 1944000]].map(([i, n, cupoTotal, v, saldoTotal]) => ({ id: i, tipo: 'deuda', subtipo: 'entidad', categoria: 'Tarjeta de crédito', descripcion: n, acreedor: n, cupoTotal, saldoTotal, valorCuota: v, cuotaMensual: v, monto: v, diaPago: 10, diaCorte: 20, frecuencia: 'Mensual', activo: true, tasa: 2.1, cuotaManejo: 0, fechaCreacion: '2026-12-20' })) }));
  await p.goto(`${URL_}/#tesoreria`); await p.waitForSelector('#sec-tesoreria.active .cuenta-card--tarjeta'); await p.waitForTimeout(700);
  /* Se abre la que se pide y se cierra lo demás. */
  await p.evaluate((a) => document.querySelectorAll('#sec-tesoreria .cuenta-card').forEach((x) => { if (x.dataset.id === a && !x.classList.contains('cuenta-card--abierta')) x.querySelector('.list-item__detalle').click(); }), abre);
  await p.waitForTimeout(500);
  await p.evaluate(async ([css, bil, v, a, total, forma, IC, faltan, cual]) => {
    document.querySelectorAll('.cuenta-card--abierta').forEach((x) => { if (x.dataset.id !== a) x.classList.remove('cuenta-card--abierta'); });
    await (await import('/docs/relevo/cobros-diseno/pantallas.js')).pintar('mis');
    const st = document.createElement('style'); st.textContent = css; document.head.append(st);
    const s = document.getElementById('sec-tesoreria'), [cu, ta] = s.querySelectorAll('.zz-caja'), $ = (h) => { const t = document.createElement('template'); t.innerHTML = h; return t.content.firstElementChild; };
    const i = (n, k = '') => `<svg class="icon ${k}" aria-hidden="true"><use href="#${n}"/></svg>`;
    s.querySelector('.hero-tesoreria__valor').textContent = total;
    cu.querySelector('.bols').before($(`<article class="tj or-bil${a === 'efectivo' ? ' lleno' : ''}">${bil}</article>`));
    const hoja = (m, d) => `<span class="ho"><i>${m}</i><strong>${d}</strong></span>`, ir = i('i-chevron-right', 'ch');
    const cuanto = faltan > 1 ? `Te llega en ${faltan} días` : faltan ? 'Te llega mañana' : 'Te llega hoy';
    const arriba = `<span class="ren"><span class="t">Tu sueldo fijo</span><b class="v">$2.600.000</b>${ir}</span>`, abajo = `<span class="ren"><span class="cu">${cuanto}</span><span class="k">Cada mes, el día 30</span></span>`;
    /* n: días desde el sueldo, que cae el sábado 30 de enero de 2027. */
    const dia = (n) => { const d = new Date(2027, 0, 30 + n); return [['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'][d.getDay()], d.getDate()]; };
    const suelto = (n, k = '') => { const [a, d] = dia(n), h = n === -faltan; return `<span class="dsu ${h ? 'hoy' : ''} ${k}">${h ? 'hoy' : a}<b>${d}</b></span>`; };
    const paga = faltan ? hoja('SÁB', 30) : hoja('HOY', 30).replace('"ho"', '"ho esh"');
    const rango = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, k) => a + k);
    const lejos = faltan > 5;
    const palma = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})" fill="none" stroke="var(--c)" stroke-linecap="round"><path d="M0 0V-30" stroke-width="2"/><path d="M0-30Q-8-38-14-28M0-30Q-10-32-12-21M0-30Q-5-42-12-39M0-30Q8-38 14-28M0-30Q10-32 12-21M0-30Q5-42 12-39" stroke-width="2.200"/></g>`;
    const defs = (k) => `<defs><linearGradient id="ck${k}" x2="0" y2="1"><stop style="stop-color:var(--k1)"/><stop offset="1" style="stop-color:var(--k2)"/></linearGradient><linearGradient id="cm${k}" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".45" stop-color="#aeb8c4"/><stop offset=".7" stop-color="#eef2f6"/><stop offset="1" stop-color="#7d8896"/></linearGradient><filter id="cf${k}" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.5 0 0 0 -.62"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs>`;
    const HILO = 'fill="none" stroke="#e7c08a" stroke-width="1.5" stroke-dasharray="6 4" opacity=".85"';
    const cinta = (k, y, h) => `<rect y="${y}" width="393" height="${h}" fill="url(#ck${k})"/><rect y="${y}" width="393" height="${h}" filter="url(#cf${k})" opacity=".5"/><path d="M0 ${y + 0.6}H393" stroke="#fff" stroke-opacity=".3" stroke-width="1.2"/>`;
    const remache = (x, k) => `<circle cx="${x}" cy="23" r="6.500" fill="url(#cm${k})" stroke="#000" stroke-opacity=".45"/><circle cx="${x}" cy="23" r="3" fill="none" stroke="#5b6673" stroke-opacity=".6"/>`;
    const punta = (d) => `M-4 ${d}H346C368 ${d} ${381 - d} ${12 + d / 2} ${381 - d} 23S368 ${46 - d} 346 ${46 - d}H-4`;
    const SEPARA = {
      1: `<span class="sep co"><svg viewBox="0 0 393 46" aria-hidden="true">${defs(1)}${cinta(1, 0, 46)}<path d="M0 5H393M0 41H393" ${HILO}/>${remache(12, 1)}${remache(381, 1)}</svg></span>`,
      2: `<span class="sep co"><svg viewBox="0 0 393 46" aria-hidden="true">${defs(2)}<path d="${punta(0)}Z" fill="url(#ck2)"/><path d="${punta(0)}Z" filter="url(#cf2)" opacity=".5"/><path d="${punta(1)}" fill="none" stroke="#fff" stroke-opacity=".25"/><path d="${punta(5)}" ${HILO}/>${remache(359, 2)}</svg></span>`,
      3: `<span class="sep co"><svg viewBox="0 0 393 60" aria-hidden="true">${defs(3)}<path id="cv" d="M0 25Q196.500 45 393 25" fill="none"/><path d="M0 0Q196.500 20 393 0V46Q196.500 66 0 46Z" fill="url(#ck3)"/><path d="M0 0Q196.500 20 393 0V46Q196.500 66 0 46Z" filter="url(#cf3)" opacity=".5"/><path d="M0 5Q196.500 25 393 5M0 41Q196.500 61 393 41" ${HILO}/><text font-size="19" dy="5.500"><textPath href="#cv" startOffset="24">Tu sueldo fijo</textPath></text><text font-size="23.500" dy="6.500" text-anchor="end" style="font-weight:800" letter-spacing="-.5"><textPath href="#cv" startOffset="370">$2.600.000</textPath></text></svg></span>`,
    };
    const FIJO = {
      1: `<span class="fila f1">${lejos ? `${[0, 1, 2].map((k) => suelto(k - faltan)).join('')}<span class="pts"></span>${suelto(-1)}` : rango(-faltan, -1).map((n) => suelto(n)).join('')}${paga}${lejos ? '' : rango(1, 5 - faltan).map((n) => suelto(n, 'tr')).join('')}</span>`,
    };
    const arch = `<div class="or-arch"><span>1 cuenta archivada</span>${i('i-chevron-right', 'ch')}</div>`;
    const hero = document.getElementById('tesoreria-hero');
    /* Todo lo demás de la sección sale de la vista. */
    const guarda = [cu, ta, hero, s.querySelector('.section__header')];
    const caja = $('<div class="or-caja"></div>');
    s.querySelectorAll(':scope *').forEach((e) => { if (!guarda.some((g) => g && (g === e || g.contains(e) || e.contains(g))) && e.offsetParent) e.classList.add('oc'); });
    ta.after(caja);
    const cuero = '<span class="cz"><svg aria-hidden="true"><filter id="ptf" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.5 0 0 0 -.62"/></filter><rect width="100%" height="100%" filter="url(#ptf)" opacity=".5"/></svg></span><u></u>';
    /* La trenza del sombrero vueltiao. */
    const tejido = '<svg class="te" viewBox="0 0 393 13" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="tej" width="18" height="13" patternUnits="userSpaceOnUse"><path fill="#f1e2c0" d="M0 0h18v13H0z"/><path fill="#33190c" d="M0 11 9 2l9 9V7L9-2 0 7zM5.500 13 9 9.500l3.500 3.500zM0 0h18v1H0zM0 12h18v1H0z"/></pattern></defs><path fill="url(#tej)" d="M0 0h393v13H0z"/></svg>';
    const FONDO = { 1: cuero, 2: cuero, 3: cuero + tejido };
    const cuadros = (l, n) => { const portada = hero.offsetHeight > 60 ? hero.firstElementChild : s.querySelector('.portada'); portada.classList.add('pt', `pt${cual}`); portada.insertAdjacentHTML('afterbegin', `<span class="pf">${FONDO[cual]}</span>`); portada.style.setProperty('padding-bottom', `${parseFloat(getComputedStyle(portada).paddingBottom) + 26}px`, 'important'); const d = $(`<div class="or-cu q${cual}">${l.map(([a, b], k) => `<button class="${k === n ? 'ya' : ''}">${a}<b>${b}</b></button>`).join('')}</div>`); cu.before(d); return d; };
    const linea = (d, t) => d.after($(`<p class="or-l">${t}</p>`));
    const P = 'Debes <b>$2.964.000</b><br>Es dinero prestado: no suma arriba';
    const par = [['Cuentas', '3 y efectivo'], ['Crédito', '2 tarjetas']];
    if (v === 'mio' || v === 'corriente') {
      const cor = v === 'corriente', d = cuadros(par, 0);
      d.after($(`<div class="or-tipos t2${IC[0] ? '' : ' sin'}"><button class="${cor ? '' : 'ya'}">${IC[0]}Ahorros</button><button class="${cor ? 'ya' : ''}">${IC[1]}Corrientes</button></div>`));
      cu.querySelectorAll('.tj.cuenta').forEach((t) => { if (/corriente/.test(t.querySelector('.tj-cab p').textContent) !== cor) t.remove(); });
      ta.remove(); cu.after(caja); caja.className = `or-caja con${forma}`; caja.innerHTML = `${SEPARA[forma]}<div class="or-ing"><button class="su">${arriba}${FIJO[1]}${abajo}</button></div>${arch}`; }
    if (v === 'prestado') { linea(cuadros(par, 1), P); cu.remove(); }
    scrollTo(0, 0);
  }, [CSS, efectivo ? billete(efectivo, abre === 'efectivo') : FORRO, vista, abre, `$${(2370000 + efectivo).toLocaleString('es-CO')}`, forma, [icono(PAREJAS[0].ahorros), icono(PAREJAS[0].corrientes)], faltan, cual]);
  await p.waitForTimeout(400);
  const src = `data:image/png;base64,${(await p.screenshot(corta ? { clip: await p.evaluate(() => { const a = document.querySelector('.or-bil').getBoundingClientRect(), b = document.querySelector('.bols').getBoundingClientRect(); return { x: 0, y: a.top - 62, width: 393, height: b.bottom - a.top + 74 }; }) } : undefined)).toString('base64')}`; await c.close(); return { rotulo, src };
}
const cuando = (r, tema, n) => [r, tema, 'mio', '', 80000, false, n];
const SUELDO = [cuando('Falta un mes', 'light', 30), cuando('Faltan 3 días', 'light', 3), cuando('El mismo día', 'light', 0), cuando('De noche', 'dark', 30)];
const DOS = [['Cuentas', 'light', 'mio'], ['Crédito', 'light', 'prestado', 't1'], ['Cuentas, de noche', 'dark', 'mio'], ['Crédito, de noche', 'dark', 'prestado', 't1']];
const OPC = {
  'arriba-1': ['1. Un solo bolsillo', 'Cuentas y Crédito en una sola pieza cosida, como Transferir y Retirar', DOS, false, true],
  'arriba-2': ['2. Azul con borde café', 'El borde y el cuadro escogido, del cuero de la billetera', DOS],
  'arriba-3': ['3. Con la trenza del vueltiao', 'Una cinta tejida cruza el cuero azul', DOS],
  billete: ['El billete de la orquídea', 'El mismo, guardado y afuera', [['Guardado', 'light', 'mio'], ['Afuera', 'light', 'mio', 'efectivo'], ['Afuera, de noche', 'dark', 'mio', 'efectivo']], true],
  'sueldo-1': ['1. Correa azul con remaches', 'Del mismo cuero de arriba: así no se confunde con la billetera', SUELDO, false, true],
  'sueldo-2': ['2. Correa con punta y broche', 'Entra por la izquierda y se cierra con su broche', SUELDO],
  'sueldo-3': ['3. Correa con caída', 'Se curva como una correa de verdad, y las letras con ella', SUELDO],
  credito: ['Cuentas y Crédito', 'Con el ícono de la derecha en el borde', [['Cuentas', 'light', 'mio'], ['Crédito', 'light', 'prestado', 't1'], ['De noche', 'dark', 'prestado', 't1']]],
};
const solo = (process.env.FK_SOLO ?? '').split(',').filter(Boolean);
for (const [n, [t, s, casos, grande, la]] of Object.entries(OPC).filter(([k]) => !solo.length || solo.some((x) => k.startsWith(x)))) {
  const f = await Promise.all(casos.map((x) => foto(x, n.startsWith('sueldo') ? Number(n.slice(-1)) : undefined, n.startsWith('arriba') ? Number(n.slice(-1)) : undefined)));
  const p = await nav.newPage({ viewport: { width: 1780, height: 1080 }, deviceScaleFactor: 1.4 });
  await p.goto(`${URL_}/docs/relevo/mis-cuentas-orden/`);
  const cerca = grande ? `<div style="width:640px"><p style="margin:0 0 8px;font-size:22px;font-weight:600">De cerca</p><div style="line-height:0">${billete(80000, true)}</div></div>` : '';
  await p.setContent(`<style>@font-face{font-family:Onest;src:url(/assets/fonts/onest-variable.woff2);font-weight:100 900}.bil{width:100%}</style><body style="margin:0;padding:26px 28px;background:#dfe8e2;color:#0b331d;font-family:Onest,Arial;width:max-content"><h1 style="margin:0;font-size:38px">${t}${la ? ' <span style="font-size:22px;vertical-align:6px;padding:5px 16px;border-radius:20px;background:#f7cc4d">Recomendada</span>' : ''}</h1><p style="margin:4px 0 16px;font-size:23px">${s}</p><div style="display:flex;gap:28px">${cerca}${f.map((x) => `<div><p style="margin:0 0 8px;font-size:22px;font-weight:600">${x.rotulo}</p><img src="${x.src}" style="display:block;width:393px;border-radius:32px;box-shadow:0 4px 12px rgb(0 0 0/.3)"></div>`).join('')}</div>`);
  await p.evaluate(() => document.fonts.ready);
  await (await p.$('body')).screenshot({ path: path.join(sale, `${n}.jpg`), type: 'jpeg', quality: 86 });
  await p.close();
}
/* Un billete para cada valor, afuera y guardado, de día y de noche. */
if (!solo.length || solo.includes('valores')) {
  const pesos = (x) => `$${x.toLocaleString('es-CO')}`, M = [7000, 18000, 46000, 80000, 350000], F = [];
  const casos = [...BILLETES.map((b, k) => ({ t: b.nombre, s: k === BILLETES.length - 1 ? `${pesos(b.desde)} o más` : k ? `De ${pesos(b.desde)} a ${pesos(BILLETES[k + 1].desde - 1)}` : `Menos de ${pesos(BILLETES[1].desde)}`, v: M[k] })), { t: 'Sin efectivo', s: 'La billetera, vacía', v: 0 }];
  for (let k = 0; k < casos.length; k += 2) F.push(...await Promise.all(casos.slice(k, k + 2).flatMap(({ v }) => ['light', 'dark'].map((t) => foto(['', t, 'mio', '', v, true])))));
  const p = await nav.newPage({ viewport: { width: 1780, height: 1080 }, deviceScaleFactor: 1.4 });
  await p.goto(`${URL_}/docs/relevo/mis-cuentas-orden/`);
  const im = (x) => `<img src="${x.src}" style="display:block;width:274px;border-radius:14px;box-shadow:0 3px 9px rgb(0 0 0/.3)">`;
  await p.setContent(`<style>@font-face{font-family:Onest;src:url(/assets/fonts/onest-variable.woff2);font-weight:100 900}.bil{width:100%;display:block}iframe{border:0;width:560px;height:290px;display:block}</style><body style="margin:0;padding:26px 28px;background:#dfe8e2;color:#0b331d;font-family:Onest,Arial;width:max-content"><h1 style="margin:0;font-size:38px">Un billete para cada valor</h1><p style="margin:4px 0 20px;font-size:23px">Cambia solo, según el efectivo que lleves</p><div style="display:grid;grid-template-columns:repeat(3,560px);gap:34px 30px">${casos.map((x, k) => `<div><b style="font-size:25px">${x.t}</b><p style="margin:2px 0 10px;font-size:21px">${x.s}</p>${x.v ? `<div class="b" data-v="${x.v}" style="height:290px"></div>` : '<div style="height:290px;display:grid;place-content:center;font-size:22px;text-align:center">No sale ningún billete</div>'}<div style="display:flex;gap:12px;margin-top:12px">${im(F[k * 2])}${im(F[k * 2 + 1])}</div></div>`).join('')}</div>`);
  /* Cada billete en su propia raíz: los degradados comparten nombre. */
  await p.evaluate((bs) => document.querySelectorAll('.b').forEach((e, k) => { e.attachShadow({ mode: 'open' }).innerHTML = `<style>svg{width:100%;display:block}</style>${bs[k]}`; }), M.map((v) => billete(v, true)));
  await p.evaluate(() => document.fonts.ready);
  await (await p.$('body')).screenshot({ path: path.join(sale, 'valores.jpg'), type: 'jpeg', quality: 88 });
}
await nav.close();
