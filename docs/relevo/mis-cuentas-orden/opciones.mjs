/* Mis cuentas en dos cuadros, "Lo tuyo" y "Crédito", y tres formas de distinguir la cuenta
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
.or-cu .ya{position:relative;background:linear-gradient(170deg,#3f6ad0,#1b3a8c);box-shadow:inset 0 0 0 1.5px #e8bd4e,0 6px 10px -4px rgb(0 0 0/.55)}
.or-cu .ya::before{content:"";position:absolute;top:0;left:50%;width:36px;height:5px;transform:translateX(-50%);border-radius:0 0 6px 6px;background:#f7cc4d}
.or-l{margin:14px 6px 12px;font-size:1rem;line-height:1.4;color:var(--fk-text-primary)}
.or-l b{font-weight:700}
.zz .tj.or-bil{height:136px;margin:-46px -5px 0;padding:0!important;overflow:hidden;border-radius:0;background:none;box-shadow:none}.zz .tj.ab+.tj.or-bil{margin-top:-14px}.or-bil svg{display:block;width:100%}.zz .tj.or-bil.lleno{height:auto}.zz .or-bil.lleno+.bols{margin-top:-26px}
.or-forro{display:flex;justify-content:space-between;height:100%;margin:26px 12px 0;padding:14px 16px;border-radius:10px 10px 0 0;background:linear-gradient(#2c1a10,#3d2517);box-shadow:inset 0 5px 9px rgb(0 0 0/.6);color:#f3e3cd;font-size:.9375rem;line-height:1.35}.or-forro b{display:block;font-size:1.0625rem}
.or-tipos{display:flex;margin:14px 0}.or-tipos button{display:flex;align-items:center;justify-content:center;flex:1;min-width:0;min-height:50px;padding:0 4px;border:0;text-align:center!important;font:600 1rem Onest,sans-serif;white-space:nowrap}.or-tipos .icon{width:24px;height:24px;--fk-icon-size:24px;vertical-align:-6px;margin-right:7px}
.t2{gap:4px;margin:14px 5px -14px!important;align-items:flex-end}.t2 button{min-height:56px;padding-bottom:12px;border-radius:18px 18px 0 0;color:#ecd9c1;background:linear-gradient(180deg,#5b3620,#40240f);box-shadow:inset 0 1px 0 rgb(255 255 255/.18);outline:1.5px dashed rgb(231 192 138/.45);outline-offset:-6px}.t2 .ya{min-height:62px;padding-bottom:14px;color:#fff;font-weight:700;background:linear-gradient(180deg,#9b6039,#6b3f22);box-shadow:inset 0 1.5px 0 rgb(255 255 255/.35),0 -3px 8px rgb(0 0 0/.28);outline-color:#f0cd97}.t2+*{position:relative;z-index:1}
.or-tipos .ic{width:29px;height:29px;margin:-4px 7px -4px 0;filter:drop-shadow(0 1.5px 1px rgb(0 0 0/.5))}
.or-tit{margin:20px 6px 8px;font-size:1.1875rem;font-weight:700;color:var(--fk-text-primary)}.or-tit+.or-ing{margin-top:0}
.su{box-sizing:border-box;display:block;width:100%;padding:12px 16px 12px 12px;border:0;border-radius:26px;font:inherit;text-align:left;color:var(--fk-text-primary);background:var(--fk-pz-neutra);box-shadow:var(--fk-pz-sombra)}
.su-f{display:flex;align-items:center;gap:14px}.su-f>span:not(.ho){flex:1;min-width:0}.su b.v{display:block;font-size:1.625rem;line-height:1.15;font-weight:800;letter-spacing:-.03em}.su .k{display:block;margin-top:2px;font-size:.9375rem;line-height:1.35}.su .icon{flex:none;width:18px;height:18px;--fk-icon-size:18px}
.ho{position:relative;flex:none;display:block;width:66px;height:72px;overflow:visible;border-radius:13px;text-align:center;color:#17233f;background:linear-gradient(180deg,#fff,#e6ebf5);box-shadow:inset 0 0 0 1px rgb(20 40 90/.14),0 4px 7px -2px rgb(0 0 0/.42),3px 4px 0 -1px #b9c5dd}
.ho i{display:block;height:25px;border-radius:13px 13px 0 0;color:#fff;font:700 .8125rem/27px Onest,sans-serif;letter-spacing:.06em;background:linear-gradient(180deg,#3f6ad0,#1f418f)}.ho strong{display:block;font-size:1.875rem;line-height:45px;font-weight:800;letter-spacing:-.03em}.ho::before,.ho::after{content:"";position:absolute;z-index:1;top:-5px;width:6px;height:13px;border-radius:4px;background:linear-gradient(90deg,#8f9aac,#f4f7fb 50%,#7e899c);box-shadow:0 1px 2px rgb(0 0 0/.45)}.ho::before{left:15px}.ho::after{right:15px}
.su.su{padding:0;border-radius:0;background:none;box-shadow:none}
.su1{padding:6px 6px 0!important}.su1 .su-f{gap:20px}
.gr .ho{width:88px;height:96px;border-radius:16px;box-shadow:inset 0 0 0 1px rgb(20 40 90/.12),2px 3px 0 -1px #cfd8ea,4px 6px 0 -2px #aebbd6,5px 14px 14px -5px rgb(0 0 0/.5)}.gr .ho i{height:33px;border-radius:16px 16px 0 0;font-size:1rem;line-height:36px}.gr .ho strong{font-size:2.625rem;line-height:61px}.gr .ho::before{left:21px}.gr .ho::after{right:21px}.gr .ho::before,.gr .ho::after{width:7px;height:16px;top:-7px}
.gr b.v{font-size:1.875rem}.gr .k{font-size:1rem}
.su2{text-align:center}.tira{display:flex;align-items:center;justify-content:center;gap:9px;margin:-6px -5px 0;-webkit-mask:linear-gradient(90deg,#0000,#000 27%,#000 73%,#0000);mask:linear-gradient(90deg,#0000,#000 27%,#000 73%,#0000)}.tira .d{flex:none;width:50px;height:54px;border-radius:12px;font:700 1.375rem/54px Onest,sans-serif;text-align:center;color:var(--fk-text-primary);background:color-mix(in srgb,var(--fk-text-primary),transparent 88%)}.tira .ho{margin:10px 4px 12px}.su2 .su-f{padding:0 6px;text-align:left}
.su3{padding:0 6px!important}.su3 .su-f{align-items:flex-end;gap:20px}.su3 .ho{margin-top:36px}.su3 .icon{margin-bottom:39px}.cor{position:absolute;top:-52px;width:13px;height:60px;border-radius:0 0 7px 7px;background:linear-gradient(90deg,#4a2a17,#8a5533 45%,#5b3620);outline:1px dashed #e7c08a;outline-offset:-4px;box-shadow:1px 3px 4px rgb(0 0 0/.35)}.cor:nth-of-type(1){left:17px}.cor:nth-of-type(2){right:17px}.su3 .t{display:block;font-size:1.1875rem;font-weight:700}
.t2.sin button{font-size:1.1875rem;font-weight:700;color:#d9b98c;text-shadow:0 -1px 0 rgb(0 0 0/.7)}.t2.sin .ya{color:#ffe3b3}
.or-tipos .ic{filter:drop-shadow(0 1.5px 1px rgb(0 0 0/.5))}
.or-ing{margin-top:14px}
.or-arch{display:flex;align-items:center;justify-content:space-between;margin:16px 6px 0;font-size:.9375rem;color:var(--fk-text-primary)}.or-arch .icon{width:18px;height:18px;--fk-icon-size:18px}`;
/* Sin efectivo se ve el forro de la billetera, vacío. */
const FORRO = '<div class="or-forro"><span><b>Efectivo</b>No llevas nada encima</span><b>$0</b></div>';
const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--no-proxy-server'] });
async function foto([rotulo, tema, vista, abre = '', efectivo = 80000, corta], forma = 1) {
  const c = await nav.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'es-CO', colorScheme: tema, serviceWorkers: 'block' });
  const p = await c.newPage(); p.on('pageerror', (e) => console.log('ERROR', rotulo, e.message));
  await sembrar(p, estadoBase({ config: { nombre: 'Laura', nivel: 'intermedio', tema },
    cuentas: [{ id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'billetera', saldo: 420000, activa: true, exenta4x1000: false, sinCuotaManejo: true, datosTransferencia: { llaves: [{ tipo: 'Celular', valor: '3001234567' }] } }, { id: 'c2', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 1350000, activa: true, sinCuotaManejo: true, exenta4x1000: true }, { id: 'c4', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Corriente', saldo: 600000, sobregiro: 500000, activa: true, sinCuotaManejo: true }],
    compromisos: [['t3', 'Davivienda', 3000000, 85000, 620000], ['t1', 'Bancolombia', 4000000, 162000, 1944000]].map(([i, n, cupoTotal, v, saldoTotal]) => ({ id: i, tipo: 'deuda', subtipo: 'entidad', categoria: 'Tarjeta de crédito', descripcion: n, acreedor: n, cupoTotal, saldoTotal, valorCuota: v, cuotaMensual: v, monto: v, diaPago: 10, diaCorte: 20, frecuencia: 'Mensual', activo: true, tasa: 2.1, cuotaManejo: 0, fechaCreacion: '2026-12-20' })) }));
  await p.goto(`${URL_}/#tesoreria`); await p.waitForSelector('#sec-tesoreria.active .cuenta-card--tarjeta'); await p.waitForTimeout(700);
  /* Se abre la que se pide y se cierra lo demás. */
  await p.evaluate((a) => document.querySelectorAll('#sec-tesoreria .cuenta-card').forEach((x) => { if (x.dataset.id === a && !x.classList.contains('cuenta-card--abierta')) x.querySelector('.list-item__detalle').click(); }), abre);
  await p.waitForTimeout(500);
  await p.evaluate(async ([css, bil, v, a, total, forma, IC]) => {
    document.querySelectorAll('.cuenta-card--abierta').forEach((x) => { if (x.dataset.id !== a) x.classList.remove('cuenta-card--abierta'); });
    await (await import('/docs/relevo/cobros-diseno/pantallas.js')).pintar('mis');
    const st = document.createElement('style'); st.textContent = css; document.head.append(st);
    const s = document.getElementById('sec-tesoreria'), [cu, ta] = s.querySelectorAll('.zz-caja'), $ = (h) => { const t = document.createElement('template'); t.innerHTML = h; return t.content.firstElementChild; };
    const i = (n, k = '') => `<svg class="icon ${k}" aria-hidden="true"><use href="#${n}"/></svg>`;
    s.querySelector('.hero-tesoreria__valor').textContent = total;
    cu.querySelector('.bols').before($(`<article class="tj or-bil${a === 'efectivo' ? ' lleno' : ''}">${bil}</article>`));
    const hoja = (m, d) => `<span class="ho"><i>${m}</i><strong>${d}</strong></span>`, ir = i('i-chevron-right', 'ch');
    const valor = '<b class="v">$2.600.000</b>', cuando = '<span class="k">Cada mes, el día 30<br>Faltan 30 días</span>';
    const FIJO = {
      1: `<button class="su su1 gr"><span class="su-f">${hoja('ENE', 30)}<span>${valor}${cuando}</span>${ir}</span></button>`,
      2: `<button class="su su2"><span class="tira"><span class="d">27</span><span class="d">28</span><span class="d">29</span>${hoja('ENE', 30)}<span class="d">31</span><span class="d">1</span><span class="d">2</span></span><span class="su-f"><span>${valor}</span>${cuando}${ir}</span></button>`,
      3: `<button class="su su3 gr"><span class="su-f">${hoja('ENE', 30).replace('<i>', '<s class="cor"></s><s class="cor"></s><i>')}<span><span class="t">Tu sueldo fijo</span>${valor}${cuando}</span>${ir}</span></button>`,
    };
    const arch = `<div class="or-arch"><span>1 cuenta archivada</span>${i('i-chevron-right', 'ch')}</div>`;
    const hero = document.getElementById('tesoreria-hero');
    /* Todo lo demás de la sección sale de la vista. */
    const guarda = [cu, ta, hero, s.querySelector('.section__header')];
    const caja = $('<div class="or-caja"></div>');
    s.querySelectorAll(':scope *').forEach((e) => { if (!guarda.some((g) => g && (g === e || g.contains(e) || e.contains(g))) && e.offsetParent) e.classList.add('oc'); });
    ta.after(caja);
    const cuadros = (l, n) => { const portada = hero.offsetHeight > 60 ? hero.firstElementChild : s.querySelector('.portada'); portada.style.setProperty('padding-bottom', `${parseFloat(getComputedStyle(portada).paddingBottom) + 26}px`, 'important'); const d = $(`<div class="or-cu">${l.map(([a, b], k) => `<button class="${k === n ? 'ya' : ''}">${a}<b>${b}</b></button>`).join('')}</div>`); cu.before(d); return d; };
    const linea = (d, t) => d.after($(`<p class="or-l">${t}</p>`));
    const P = 'Debes <b>$2.964.000</b><br>Es dinero prestado: no suma arriba';
    const par = [['Lo tuyo', '4 cuentas'], ['Crédito', '2 tarjetas']];
    if (v === 'mio' || v === 'corriente') {
      const cor = v === 'corriente', d = cuadros(par, 0);
      d.after($(`<div class="or-tipos t2${IC[0] ? '' : ' sin'}"><button class="${cor ? '' : 'ya'}">${IC[0]}Ahorros</button><button class="${cor ? 'ya' : ''}">${IC[1]}Corrientes</button></div>`));
      cu.querySelectorAll('.tj.cuenta').forEach((t) => { if (/corriente/.test(t.querySelector('.tj-cab p').textContent) !== cor) t.remove(); });
      ta.remove(); cu.after(caja); caja.innerHTML = `${forma === 3 ? '' : '<h2 class="or-tit">Tu sueldo fijo</h2>'}<div class="or-ing">${FIJO[forma]}</div>${arch}`; }
    if (v === 'prestado') { linea(cuadros(par, 1), P); cu.remove(); }
    scrollTo(0, 0);
  }, [CSS, efectivo ? billete(efectivo, abre === 'efectivo') : FORRO, vista, abre, `$${(2370000 + efectivo).toLocaleString('es-CO')}`, forma, [icono(PAREJAS[0].ahorros), icono(PAREJAS[0].corrientes)]]);
  await p.waitForTimeout(400);
  const src = `data:image/png;base64,${(await p.screenshot(corta ? { clip: await p.evaluate(() => { const a = document.querySelector('.or-bil').getBoundingClientRect(), b = document.querySelector('.bols').getBoundingClientRect(); return { x: 0, y: a.top - 62, width: 393, height: b.bottom - a.top + 74 }; }) } : undefined)).toString('base64')}`; await c.close(); return { rotulo, src };
}
const SUELDO = [['De día', 'light', 'mio'], ['Corrientes', 'light', 'corriente'], ['De noche', 'dark', 'mio']];
const OPC = {
  billete: ['El billete de la orquídea', 'El mismo, guardado y afuera', [['Guardado', 'light', 'mio'], ['Afuera', 'light', 'mio', 'efectivo'], ['Afuera, de noche', 'dark', 'mio', 'efectivo']], true],
  'sueldo-1': ['2. El almanaque suelto', 'Sin cuadro: reposa sobre el fondo, como la billetera', SUELDO],
  'sueldo-2': ['3. El día entre los días', 'Los demás días se pierden en el fondo', SUELDO],
  'sueldo-3': ['1. Colgado de la billetera', 'Dos correas de cuero lo unen con lo de arriba', SUELDO, false, true],
  credito: ['Lo tuyo y Crédito', 'Con el ícono de la derecha en el borde', [['Lo tuyo', 'light', 'mio'], ['Crédito', 'light', 'prestado', 't1'], ['De noche', 'dark', 'prestado', 't1']]],
};
const solo = (process.env.FK_SOLO ?? '').split(',').filter(Boolean);
for (const [n, [t, s, casos, grande, la]] of Object.entries(OPC).filter(([k]) => !solo.length || solo.some((x) => k.startsWith(x)))) {
  const f = await Promise.all(casos.map((x) => foto(x, n.startsWith('sueldo') ? Number(n.slice(-1)) : undefined)));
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
