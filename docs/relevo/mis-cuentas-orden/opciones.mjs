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
.q1 button{color:#ecd9c1;background:linear-gradient(180deg,#5b3620,#40240f)}.q1 .ya{color:#fff;background:linear-gradient(180deg,#9b6039,#6b3f22)}
.q2 button{background:linear-gradient(180deg,#22377a,#15244f)}.q2 .ya{background:linear-gradient(180deg,#4670d6,#234599)}
:is(.q1,.q2) button::after{content:"";position:absolute;inset:5px;border:1.5px dashed rgb(231 192 138/.5);border-radius:8px;pointer-events:none}.q2 button::after{border-color:rgb(190 208 250/.45)}.q1 .ya::after{border-color:#f0cd97}.q2 .ya::after{border-color:#d5e1ff}
:is(.q1,.q2) button:first-child::after{border-bottom-left-radius:21px}:is(.q1,.q2) button:last-child::after{border-bottom-right-radius:21px}
.pt{position:relative;overflow:visible!important;isolation:isolate}.pt>.pf{position:absolute;inset:-60px -16px -7px;z-index:-1;border-radius:0 0 42px 42px;overflow:hidden}.pt.pt{background:none!important}
.pf svg{position:absolute;left:0;bottom:0;width:100%;height:100%}.pf u{position:absolute;inset:-20px 7px 7px;border:1.5px dashed #d5e1ff;border-radius:0 0 34px 34px;opacity:.6}
.pt1 .pf{background:linear-gradient(170deg,#3a63c4,#223f95 55%,#192c68);box-shadow:inset 0 -2px 0 rgb(255 255 255/.22)}
.pt2 .pf{background:linear-gradient(170deg,#9b6039,#6b3f22 55%,#46270f);box-shadow:inset 0 -2px 0 rgb(255 255 255/.2)}.pt2 .pf u{border-color:#e7c08a;opacity:.85}
.pt3 .pf{background:linear-gradient(180deg,#1c3f94,#3f6cc0 55%,#8fb4de)}.pt3:not(.light-theme *) .pf{background:linear-gradient(180deg,#0e1c40,#1a3266 60%,#34528a)}
.pt3{--a:#3f7f74;--b:#23604f;--c:#174538}.pt3:not(.light-theme *){--a:#1b4a4a;--b:#12352f;--c:#0b2620}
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
.con1 .or-ing{margin-top:11px}.con1 .su .ren:first-child{height:44px;padding:0 8px}.con1 .su .ren:first-child :is(.t,b.v){color:#ffe3b3;text-shadow:0 -1px 0 rgb(0 0 0/.7)}.con1 .su .ren:first-child .icon{color:#ffe3b3}.con1 .f1{margin-top:1px}
.con2 .or-ing{margin-top:44px}.con3 .or-ing{margin-top:40px}.co3{top:-26px}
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
    const curva = 'M-6 6C22 34 60 44 110 44H283C333 44 371 34 399 6';
    const SEPARA = {
      1: `<span class="sep co"><svg viewBox="0 0 393 46" aria-hidden="true">${defs(1)}${cinta(1, 0, 46)}<path d="M0 5H393M0 41H393" ${HILO}/></svg></span>`,
      2: `<span class="sep co"><svg viewBox="0 0 393 26" aria-hidden="true">${defs(2)}${cinta(2, 2, 22)}<path d="M0 6.500H393M0 19.500H393" ${HILO}/>${[232, 250, 268].map((x) => `<ellipse cx="${x}" cy="13" rx="2.600" ry="3" fill="#23120a"/>`).join('')}<rect x="298" y="-3" width="34" height="32" rx="7" fill="none" stroke="url(#cm2)" stroke-width="5"/><path d="M286 13H318" stroke="url(#cm2)" stroke-width="4" stroke-linecap="round"/><rect x="346" y="0" width="11" height="26" rx="3" fill="url(#ck2)" stroke="#e7c08a" stroke-opacity=".6"/></svg></span>`,
      3: `<span class="sep co co3"><svg viewBox="0 0 393 58" aria-hidden="true">${defs(3)}<path d="${curva}" fill="none" stroke="#54301b" stroke-width="18"/><path d="${curva}" fill="none" stroke="#7d4a2a" stroke-width="15"/><path d="${curva}" ${HILO}/></svg></span>`,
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
    const cuero = '<svg aria-hidden="true"><filter id="ptf" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.5 0 0 0 -.62"/></filter><rect width="100%" height="100%" filter="url(#ptf)" opacity=".5"/></svg><u></u>';
    const FONDO = { 1: cuero, 2: cuero, 3: `<svg viewBox="0 0 393 190" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><circle cx="346" cy="75" r="12" fill="#ffe9a8" opacity=".9"/><path d="M0 158Q90 128 190 150T393 136V190H0Z" fill="var(--a)"/>${palma(14, 158, 0.9)}${palma(377, 142, 1)}<path d="M0 174Q120 152 240 166T393 158V190H0Z" fill="var(--b)"/></svg>` };
    const cuadros = (l, n) => { const portada = hero.offsetHeight > 60 ? hero.firstElementChild : s.querySelector('.portada'); portada.classList.add('pt', `pt${cual}`); portada.insertAdjacentHTML('afterbegin', `<span class="pf">${FONDO[cual]}</span>`); portada.style.setProperty('padding-bottom', `${parseFloat(getComputedStyle(portada).paddingBottom) + 26}px`, 'important'); const d = $(`<div class="or-cu q${cual === 2 ? 1 : 2}">${l.map(([a, b], k) => `<button class="${k === n ? 'ya' : ''}">${a}<b>${b}</b></button>`).join('')}</div>`); cu.before(d); return d; };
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
  'arriba-1': ['1. Cuero azul', 'La portada y los cuadros, del mismo material de la billetera y con el azul de esta sección', DOS, false, true],
  'arriba-2': ['2. Todo de cuero', 'La portada es la tapa de la billetera', DOS],
  'arriba-3': ['3. El paisaje de Finko', 'El cielo y las lomas de la primera pantalla', DOS],
  billete: ['El billete de la orquídea', 'El mismo, guardado y afuera', [['Guardado', 'light', 'mio'], ['Afuera', 'light', 'mio', 'efectivo'], ['Afuera, de noche', 'dark', 'mio', 'efectivo']], true],
  'sueldo-1': ['1. El título, grabado en la correa', 'La correa separa y a la vez dice qué es y cuánto', SUELDO, false, true],
  'sueldo-2': ['2. Correa con hebilla', 'De metal, con sus huecos y dos costuras', SUELDO],
  'sueldo-3': ['3. Correa que abraza la billetera', 'Sube a los lados, como la de un carriel', SUELDO],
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
