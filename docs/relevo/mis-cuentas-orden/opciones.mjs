/* Mis cuentas en dos cuadros, "Lo tuyo" y "Crédito", y tres formas de distinguir la cuenta
   corriente de la de ahorros.
   Con la app servida en FK_URL: node docs/relevo/mis-cuentas-orden/opciones.mjs <carpeta> */
import { createRequire } from 'node:module';
import path from 'node:path';
import { sembrar, estadoBase } from '../../../tests/e2e/helpers/estado.js';
import { billete } from '../billete/billetes.mjs';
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
.or-tipos{display:flex;gap:4px;margin:12px 0;padding:4px;border-radius:24px;background:rgb(20 60 40/.1);box-shadow:inset 0 1.5px 3px rgb(0 0 0/.22)}.or-tipos button{flex:1;min-height:44px;padding:0 4px;border:0;border-radius:20px;background:none;text-align:center!important;color:var(--fk-text-primary);font:600 1rem Onest,sans-serif;white-space:nowrap}.or-tipos .ya{background:var(--fk-pz-neutra);box-shadow:var(--fk-pz-sombra);font-weight:700}
.or-tipos:not(.light-theme *){background:rgb(255 255 255/.08)}.or-tipos .ya:not(.light-theme *){background:#3d5249}
.or-ing{margin-top:14px}
.or-fila{display:flex;align-items:center;gap:12px;width:100%;min-height:62px;padding:9px 16px;border:0;background:var(--fk-pz-neutra);box-shadow:var(--fk-pz-sombra);color:var(--fk-text-primary);font:inherit;text-align:left}
.or-fila b{display:block;font-size:1rem;font-weight:600}.or-fila small{display:block;font-size:.875rem;color:var(--fk-text-secondary)}.or-fila span{flex:1}
.or-fila>.icon{flex:none;width:28px;height:28px;--fk-icon-size:28px;color:#1c8a57}.or-fila>.icon.ch{width:18px;height:18px;--fk-icon-size:18px;color:inherit}
.or-fila em{font-style:normal;font-weight:700}
.or-lista{display:grid;gap:6px}.or-lista>*{border-radius:14px}.or-lista>:first-child{border-radius:28px 28px 14px 14px}.or-lista>:last-child{border-radius:14px 14px 28px 28px}.or-lista>:only-child{border-radius:28px}
.or-arch{display:flex;align-items:center;justify-content:space-between;margin:16px 6px 0;font-size:.9375rem;color:var(--fk-text-primary)}.or-arch .icon{width:18px;height:18px;--fk-icon-size:18px}
.or-boton{width:100%;text-align:center!important;min-height:54px;margin-top:12px;border:0;border-radius:27px;color:#fff;font:700 1.0625rem Onest,sans-serif;background:linear-gradient(180deg,#1f7a55,#0d4a31);box-shadow:inset 0 1.5px 0 rgb(255 255 255/.3),0 6px 12px -5px rgb(0 0 0/.6)}`;
const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--no-proxy-server'] });
async function foto([rotulo, tema, vista, abre = '']) {
  const c = await nav.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'es-CO', colorScheme: tema, serviceWorkers: 'block' });
  const p = await c.newPage(); p.on('pageerror', (e) => console.log('ERROR', rotulo, e.message));
  await sembrar(p, estadoBase({ config: { nombre: 'Laura', nivel: 'intermedio', tema },
    cuentas: [{ id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'billetera', saldo: 420000, activa: true, exenta4x1000: false, sinCuotaManejo: true, datosTransferencia: { llaves: [{ tipo: 'Celular', valor: '3001234567' }] } }, { id: 'c2', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 1350000, activa: true, sinCuotaManejo: true, exenta4x1000: true }, { id: 'c4', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Corriente', saldo: 600000, sobregiro: 500000, activa: true, sinCuotaManejo: true }],
    compromisos: [['t3', 'Davivienda', 3000000, 85000, 620000], ['t1', 'Bancolombia', 4000000, 162000, 1944000]].map(([i, n, cupoTotal, v, saldoTotal]) => ({ id: i, tipo: 'deuda', subtipo: 'entidad', categoria: 'Tarjeta de crédito', descripcion: n, acreedor: n, cupoTotal, saldoTotal, valorCuota: v, cuotaMensual: v, monto: v, diaPago: 10, diaCorte: 20, frecuencia: 'Mensual', activo: true, tasa: 2.1, cuotaManejo: 0, fechaCreacion: '2026-12-20' })) }));
  await p.goto(`${URL_}/#tesoreria`); await p.waitForSelector('#sec-tesoreria.active .cuenta-card--tarjeta'); await p.waitForTimeout(700);
  /* Se abre la que se pide y se cierra lo demás. */
  await p.evaluate((a) => document.querySelectorAll('#sec-tesoreria .cuenta-card').forEach((x) => { if (x.dataset.id === a && !x.classList.contains('cuenta-card--abierta')) x.querySelector('.list-item__detalle').click(); }), abre);
  await p.waitForTimeout(500);
  await p.evaluate(async ([css, bil, v, a]) => {
    document.querySelectorAll('.cuenta-card--abierta').forEach((x) => { if (x.dataset.id !== a) x.classList.remove('cuenta-card--abierta'); });
    await (await import('/docs/relevo/cobros-diseno/pantallas.js')).pintar('mis');
    const st = document.createElement('style'); st.textContent = css; document.head.append(st);
    const s = document.getElementById('sec-tesoreria'), [cu, ta] = s.querySelectorAll('.zz-caja'), $ = (h) => { const t = document.createElement('template'); t.innerHTML = h; return t.content.firstElementChild; };
    const i = (n, k = '') => `<svg class="icon ${k}" aria-hidden="true"><use href="#${n}"/></svg>`;
    s.querySelector('.hero-tesoreria__valor').textContent = '$2.450.000';
    cu.querySelector('.bols').before($(`<article class="tj or-bil${a === 'efectivo' ? ' lleno' : ''}">${bil}</article>`));
    const sueldo = (chev) => `<button class="or-fila">${i('i-me-llego')}<span><b>Sueldo</b><small>Llega el 30 de enero</small></span><em>$2.600.000</em>${chev ? i('i-chevron-right', 'ch') : ''}</button>`;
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
      const cor = v === 'corriente', d = cuadros(par, 0); d.after($(`<div class="or-tipos"><button class="${cor ? '' : 'ya'}">Cuentas de ahorros</button><button class="${cor ? 'ya' : ''}">Corrientes</button></div>`));
      cu.querySelectorAll('.tj.cuenta').forEach((t) => { if (/corriente/.test(t.querySelector('.tj-cab p').textContent) !== cor) t.remove(); });
      ta.remove(); cu.after(caja); caja.innerHTML = `<div class="or-ing or-lista">${sueldo(1)}</div>${arch}`; }
    if (v === 'prestado') { linea(cuadros(par, 1), P); cu.remove(); }
    scrollTo(0, 0);
  }, [CSS, billete('$80.000', abre === 'efectivo'), vista, abre]);
  await p.waitForTimeout(400);
  const src = `data:image/png;base64,${(await p.screenshot()).toString('base64')}`; await c.close(); return { rotulo, src };
}
const NOCHE = ['De noche', 'dark', 'mio'];
const OPC = {
  billete: ['El billete de la orquídea', 'El mismo, guardado y afuera', [['Guardado', 'light', 'mio'], ['Afuera', 'light', 'mio', 'efectivo'], ['Afuera, de noche', 'dark', 'mio', 'efectivo']], true],
  tipos: ['Ahorros y corriente, en su renglón', 'El efectivo se ve en los dos lados', [['Cuentas de ahorros', 'light', 'mio'], ['Corrientes', 'light', 'corriente'], ['Abre la corriente', 'light', 'corriente', 'c4'], NOCHE]],
  credito: ['Lo tuyo y Crédito', 'Con el ícono de la derecha en el borde', [['Lo tuyo', 'light', 'mio'], ['Crédito', 'light', 'prestado', 't1'], ['De noche', 'dark', 'prestado', 't1']]],
};
const solo = (process.env.FK_SOLO ?? '').split(',').filter(Boolean);
for (const [n, [t, s, casos, grande]] of Object.entries(OPC).filter(([k]) => !solo.length || solo.some((x) => k.startsWith(x)))) {
  const f = await Promise.all(casos.map((x) => foto(x)));
  const p = await nav.newPage({ viewport: { width: 1780, height: 1080 }, deviceScaleFactor: 1.4 });
  await p.goto(`${URL_}/docs/relevo/mis-cuentas-orden/`);
  const cerca = grande ? `<div style="width:640px"><p style="margin:0 0 8px;font-size:22px;font-weight:600">De cerca</p><div style="line-height:0">${billete('$80.000', true)}</div></div>` : '';
  await p.setContent(`<style>@font-face{font-family:Onest;src:url(/assets/fonts/onest-variable.woff2);font-weight:100 900}.bil{width:100%}</style><body style="margin:0;padding:26px 28px;background:#dfe8e2;color:#0b331d;font-family:Onest,Arial;width:max-content"><h1 style="margin:0;font-size:38px">${t}</h1><p style="margin:4px 0 16px;font-size:23px">${s}</p><div style="display:flex;gap:28px">${cerca}${f.map((x) => `<div><p style="margin:0 0 8px;font-size:22px;font-weight:600">${x.rotulo}</p><img src="${x.src}" style="display:block;width:393px;border-radius:32px;box-shadow:0 4px 12px rgb(0 0 0/.3)"></div>`).join('')}</div>`);
  await p.evaluate(() => document.fonts.ready);
  await (await p.$('body')).screenshot({ path: path.join(sale, `${n}.jpg`), type: 'jpeg', quality: 86 });
  await p.close();
}
await nav.close();
