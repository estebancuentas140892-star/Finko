/* Mis cuentas en dos cuadros, "Lo tuyo" y "Crédito", y tres formas de distinguir la cuenta
   corriente de la de ahorros.
   Con la app servida en FK_URL: node docs/relevo/mis-cuentas-orden/opciones.mjs <carpeta> */
import { createRequire } from 'node:module';
import path from 'node:path';
import { sembrar, estadoBase } from '../../../tests/e2e/helpers/estado.js';
import { billete, BILLETES } from '../billete/billetes.mjs';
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
.or-tipos{display:flex;margin:14px 0}.or-tipos button{flex:1;min-width:0;min-height:50px;padding:0 4px;border:0;text-align:center!important;font:600 1rem Onest,sans-serif;white-space:nowrap}.or-tipos .icon{width:24px;height:24px;--fk-icon-size:24px;vertical-align:-6px;margin-right:7px}.or-tipos small{display:none}
.t1{border-radius:27px;background:linear-gradient(180deg,#3b8168,#14503a 45%,#0b3225);box-shadow:inset 0 1.5px 0 #d8b252,0 7px 12px -6px rgb(0 0 0/.6)}.t1 button{position:relative;color:#e6f1ea;background:none}.t1 .ya{color:#ffe08a;font-weight:700;background:radial-gradient(60% 80% at 50% 0,rgb(255 214 98/.34),transparent)}.t1 .ya::before{content:"";position:absolute;top:0;left:50%;width:52px;height:5px;transform:translateX(-50%);border-radius:0 0 6px 6px;background:#f7cc4d}
.t2{gap:4px;margin:14px 5px -14px!important;align-items:flex-end}.t2 button{min-height:56px;padding-bottom:12px;border-radius:18px 18px 0 0;color:#ecd9c1;background:linear-gradient(180deg,#5b3620,#40240f);box-shadow:inset 0 1px 0 rgb(255 255 255/.18);outline:1.5px dashed rgb(231 192 138/.45);outline-offset:-6px}.t2 .ya{min-height:62px;padding-bottom:14px;color:#fff;font-weight:700;background:linear-gradient(180deg,#9b6039,#6b3f22);box-shadow:inset 0 1.5px 0 rgb(255 255 255/.35),0 -3px 8px rgb(0 0 0/.28);outline-color:#f0cd97}.t2+*{position:relative;z-index:1}
.t3{gap:5px}.t3 button{min-height:60px;border-radius:14px;background:var(--fk-pz-neutra);box-shadow:var(--fk-pz-sombra);color:var(--fk-text-primary)}.t3 button:first-child{border-radius:28px 14px 14px 28px}.t3 button:last-child{border-radius:14px 28px 28px 14px}.t3 .ya{color:#fff;background:linear-gradient(180deg,#22855d,#0c4b32);box-shadow:inset 0 1.5px 0 rgb(255 255 255/.4),inset 0 -2px 3px rgb(0 0 0/.25),0 6px 11px -5px rgb(0 0 0/.6)}.t3 .icon{display:none}.t3 small{display:block;margin-top:2px;font-size:1.0625rem;font-weight:700}
.or-ing .s1,.or-ing .s2{color:#fff}.s1 small,.s2 small{color:#d5e8dc!important}
.or-ing .s1{border-radius:28px;background:linear-gradient(180deg,#3b8168,#14503a 45%,#0b3225);box-shadow:inset 0 1.5px 0 #d8b252,0 7px 12px -6px rgb(0 0 0/.6)}.s1>.icon:first-child{color:#e4ebe7}
.or-ing .s2{position:relative;min-height:76px;gap:8px;padding:9px 13px 9px 80px;overflow:hidden;border-radius:12px;background:linear-gradient(180deg,#2b8a63,#115039);box-shadow:inset 0 1.5px 0 rgb(255 255 255/.4),inset 0 -2px 3px rgb(0 0 0/.25),0 7px 12px -5px rgb(0 0 0/.55)}.s2::before{content:"";position:absolute;inset:0 auto 0 0;width:54px;clip-path:polygon(0 0,100% 50%,0 100%);background:linear-gradient(90deg,#1a6a4a,#46ab81)}.s2::after{content:"";position:absolute;inset:0 auto 0 0;width:58px;z-index:0;clip-path:polygon(0 0,100% 50%,0 100%);background:rgb(0 0 0/.3)}.s2::before{z-index:1}.s2>.icon:first-child{position:absolute;z-index:2;left:28px;top:50%;box-sizing:border-box;width:44px!important;height:44px!important;padding:9px;transform:translateY(-50%);border-radius:50%;color:#4b3204;background:radial-gradient(circle at 35% 28%,#ffe795,#e2a91f 70%,#b57e10);box-shadow:inset 0 0 0 2.5px rgb(120 80 0/.28),0 3px 5px rgb(0 0 0/.45)}
.or-ing .s3{display:grid;grid-template-columns:112px 1fr auto;gap:0 14px;padding:8px 16px 8px 0;background:linear-gradient(90deg,#17704c 112px,transparent 112px),var(--fk-pz-neutra)}.s3>.icon:first-child{display:none}.s3 span{display:contents}.s3 b{grid-area:1/1/3/2;text-align:center;color:#fff;font-size:1.0625rem}.s3 em{grid-area:1/2;font-size:1.125rem}.s3 small{grid-area:2/2}.s3>.ch{grid-area:1/3/3/4}
.or-ing{margin-top:14px}
.or-fila{display:flex;align-items:center;gap:12px;width:100%;min-height:62px;padding:9px 16px;border:0;background:var(--fk-pz-neutra);box-shadow:var(--fk-pz-sombra);color:var(--fk-text-primary);font:inherit;text-align:left}
.or-fila b{display:block;font-size:1rem;font-weight:600}.or-fila small{display:block;font-size:.875rem;color:var(--fk-text-secondary)}.or-fila span{flex:1}
.or-fila>.icon{flex:none;width:28px;height:28px;--fk-icon-size:28px;color:#1c8a57}.or-fila>.icon.ch{width:18px;height:18px;--fk-icon-size:18px;color:inherit}
.or-fila em{font-style:normal;font-weight:700}
.or-lista{display:grid;gap:6px}.or-lista>*{border-radius:14px}.or-lista>:first-child{border-radius:28px 28px 14px 14px}.or-lista>:last-child{border-radius:14px 14px 28px 28px}.or-lista>:only-child{border-radius:28px}
.or-arch{display:flex;align-items:center;justify-content:space-between;margin:16px 6px 0;font-size:.9375rem;color:var(--fk-text-primary)}.or-arch .icon{width:18px;height:18px;--fk-icon-size:18px}
.or-boton{width:100%;text-align:center!important;min-height:54px;margin-top:12px;border:0;border-radius:27px;color:#fff;font:700 1.0625rem Onest,sans-serif;background:linear-gradient(180deg,#1f7a55,#0d4a31);box-shadow:inset 0 1.5px 0 rgb(255 255 255/.3),0 6px 12px -5px rgb(0 0 0/.6)}`;
/* Sin efectivo se ve el forro de la billetera, vacío. */
const FORRO = '<div class="or-forro"><span><b>Efectivo</b>No llevas nada encima</span><b>$0</b></div>';
const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--no-proxy-server'] });
async function foto([rotulo, tema, vista, abre = '', efectivo = 80000, corta], forma = 2) {
  const c = await nav.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'es-CO', colorScheme: tema, serviceWorkers: 'block' });
  const p = await c.newPage(); p.on('pageerror', (e) => console.log('ERROR', rotulo, e.message));
  await sembrar(p, estadoBase({ config: { nombre: 'Laura', nivel: 'intermedio', tema },
    cuentas: [{ id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'billetera', saldo: 420000, activa: true, exenta4x1000: false, sinCuotaManejo: true, datosTransferencia: { llaves: [{ tipo: 'Celular', valor: '3001234567' }] } }, { id: 'c2', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 1350000, activa: true, sinCuotaManejo: true, exenta4x1000: true }, { id: 'c4', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Corriente', saldo: 600000, sobregiro: 500000, activa: true, sinCuotaManejo: true }],
    compromisos: [['t3', 'Davivienda', 3000000, 85000, 620000], ['t1', 'Bancolombia', 4000000, 162000, 1944000]].map(([i, n, cupoTotal, v, saldoTotal]) => ({ id: i, tipo: 'deuda', subtipo: 'entidad', categoria: 'Tarjeta de crédito', descripcion: n, acreedor: n, cupoTotal, saldoTotal, valorCuota: v, cuotaMensual: v, monto: v, diaPago: 10, diaCorte: 20, frecuencia: 'Mensual', activo: true, tasa: 2.1, cuotaManejo: 0, fechaCreacion: '2026-12-20' })) }));
  await p.goto(`${URL_}/#tesoreria`); await p.waitForSelector('#sec-tesoreria.active .cuenta-card--tarjeta'); await p.waitForTimeout(700);
  /* Se abre la que se pide y se cierra lo demás. */
  await p.evaluate((a) => document.querySelectorAll('#sec-tesoreria .cuenta-card').forEach((x) => { if (x.dataset.id === a && !x.classList.contains('cuenta-card--abierta')) x.querySelector('.list-item__detalle').click(); }), abre);
  await p.waitForTimeout(500);
  await p.evaluate(async ([css, bil, v, a, total, forma]) => {
    document.querySelectorAll('.cuenta-card--abierta').forEach((x) => { if (x.dataset.id !== a) x.classList.remove('cuenta-card--abierta'); });
    await (await import('/docs/relevo/cobros-diseno/pantallas.js')).pintar('mis');
    const st = document.createElement('style'); st.textContent = css; document.head.append(st);
    const s = document.getElementById('sec-tesoreria'), [cu, ta] = s.querySelectorAll('.zz-caja'), $ = (h) => { const t = document.createElement('template'); t.innerHTML = h; return t.content.firstElementChild; };
    const i = (n, k = '') => `<svg class="icon ${k}" aria-hidden="true"><use href="#${n}"/></svg>`;
    s.querySelector('.hero-tesoreria__valor').textContent = total;
    cu.querySelector('.bols').before($(`<article class="tj or-bil${a === 'efectivo' ? ' lleno' : ''}">${bil}</article>`));
    const sueldo = (chev) => `<button class="or-fila s${forma}">${i('i-me-llego')}<span><b>Sueldo</b><small>Llega el 30 de enero</small></span><em>$2.600.000</em>${chev ? i('i-chevron-right', 'ch') : ''}</button>`;
    const arch = `<div class="or-arch"><span>1 cuenta archivada</span>${i('i-chevron-right', 'ch')}</div>`;
    const hero = document.getElementById('tesoreria-hero');
    const rotCu = [...s.querySelectorAll('h2')].find((h) => /Tus cuentas/.test(h.textContent)).parentElement, rotTa = [...s.querySelectorAll('h2,h3')].find((h) => /Tus tarjetas/.test(h.textContent))?.parentElement;
    /* Todo lo demás de la sección sale de la vista. */
    const guarda = [cu, ta, hero, s.querySelector('.section__header')]; if (v === 'todo') guarda.push(rotCu, rotTa);
    const caja = $('<div class="or-caja"></div>');
    s.querySelectorAll(':scope *').forEach((e) => { if (!guarda.some((g) => g && (g === e || g.contains(e) || e.contains(g))) && e.offsetParent) e.classList.add('oc'); });
    ta.after(caja);
    const cuadros = (l, n) => { const portada = hero.offsetHeight > 60 ? hero.firstElementChild : s.querySelector('.portada'); portada.style.setProperty('padding-bottom', `${parseFloat(getComputedStyle(portada).paddingBottom) + 26}px`, 'important'); const d = $(`<div class="or-cu">${l.map(([a, b], k) => `<button class="${k === n ? 'ya' : ''}">${a}<b>${b}</b></button>`).join('')}</div>`); cu.before(d); return d; };
    const linea = (d, t) => d.after($(`<p class="or-l">${t}</p>`));
    const tres = [['Cuentas', '3'], ['Tarjetas', '2'], ['Ingresos', '1']];
    const T = 'Aquí está tu dinero', P = 'Debes <b>$2.964.000</b><br>Es dinero prestado: no suma arriba';
    const mes = `<div class="or-ing or-lista">${sueldo()}<button class="or-fila">${i('i-check-circle')}<span><b>El de diciembre ya llegó</b><small>30 de diciembre</small></span>${i('i-chevron-right', 'ch')}</button></div><button class="or-boton">Repartir mis $2.600.000</button>`;
    if (v === 'todo') { caja.innerHTML = `<div class="or-ing or-lista">${sueldo(1)}</div>${arch}`; }
    if (v === 'cuentas') { linea(cuadros(tres, 0), T); ta.remove(); s.append(caja); cu.after(caja); caja.innerHTML = arch; }
    if (v === 'tarjetas') { const d = cuadros(tres, 1); linea(d, P); cu.remove(); }
    if (v === 'ingresos') { const d = cuadros(tres, 2); linea(d, 'Lo que te llega, y cuándo'); cu.remove(); ta.remove(); d.nextElementSibling.after(caja); caja.innerHTML = mes; }
    const par = [['Lo tuyo', '4 cuentas'], ['Crédito', '2 tarjetas']];
    if (v === 'mio' || v === 'corriente') {
      const cor = v === 'corriente', d = cuadros(par, 0); CHQ = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="1.5" y="5" width="21" height="14" rx="2"/><path d="M5 9.5h7M5 14.5h3.5M11.5 15.2c1.6-3 2.5-2.6 2.3-.8 1.4-1.6 1.9-1 2 .3.9-.5 1.6-.4 2.7.1"/></svg>';
      d.after($(`<div class="or-tipos t${forma}"><button class="${cor ? '' : 'ya'}">${i('i-ahorro')}Ahorros<small>$1.770.000</small></button><button class="${cor ? 'ya' : ''}">${CHQ}Corrientes<small>$600.000</small></button></div>`));
      cu.querySelectorAll('.tj.cuenta').forEach((t) => { if (/corriente/.test(t.querySelector('.tj-cab p').textContent) !== cor) t.remove(); });
      ta.remove(); cu.after(caja); caja.innerHTML = `<div class="or-ing or-lista">${sueldo(1)}</div>${arch}`; }
    if (v === 'prestado') { linea(cuadros(par, 1), P); cu.remove(); }
    scrollTo(0, 0);
  }, [CSS, efectivo ? billete(efectivo, abre === 'efectivo') : FORRO, vista, abre, `$${(2370000 + efectivo).toLocaleString('es-CO')}`, forma]);
  await p.waitForTimeout(400);
  const src = `data:image/png;base64,${(await p.screenshot(corta ? { clip: await p.evaluate(() => { const a = document.querySelector('.or-bil').getBoundingClientRect(), b = document.querySelector('.bols').getBoundingClientRect(); return { x: 0, y: a.top - 62, width: 393, height: b.bottom - a.top + 74 }; }) } : undefined)).toString('base64')}`; await c.close(); return { rotulo, src };
}
const RENGLON = [['Ahorros', 'light', 'mio'], ['Corrientes', 'light', 'corriente'], ['De noche', 'dark', 'mio']];
const OPC = {
  billete: ['El billete de la orquídea', 'El mismo, guardado y afuera', [['Guardado', 'light', 'mio'], ['Afuera', 'light', 'mio', 'efectivo'], ['Afuera, de noche', 'dark', 'mio', 'efectivo']], true],
  'renglon-1': ['1. Como la barra de abajo', 'Verde noche con luz dorada. El sueldo, en la misma pieza', RENGLON],
  'renglon-2': ['2. Pestañas de cuero y sobre de pago', 'Las pestañas salen de la billetera. El sueldo llega en un sobre, con su sello', RENGLON, false, true],
  'renglon-3': ['3. Botones que encajan', 'En verde la que escogiste, con cuánto hay. El sueldo, igual', RENGLON],
  credito: ['Lo tuyo y Crédito', 'Con el ícono de la derecha en el borde', [['Lo tuyo', 'light', 'mio'], ['Crédito', 'light', 'prestado', 't1'], ['De noche', 'dark', 'prestado', 't1']]],
};
const solo = (process.env.FK_SOLO ?? '').split(',').filter(Boolean);
for (const [n, [t, s, casos, grande, la]] of Object.entries(OPC).filter(([k]) => !solo.length || solo.some((x) => k.startsWith(x)))) {
  const f = await Promise.all(casos.map((x) => foto(x, n.startsWith('renglon') ? Number(n.slice(-1)) : undefined)));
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
