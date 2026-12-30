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
.or-bil{position:relative;height:112px;margin-top:-14px;overflow:hidden;border-radius:4px;box-shadow:0 -2px 5px rgb(0 0 0/.28)}.or-bil svg{display:block;width:100%}.zz .or-bil.lleno.lleno{height:auto;padding-bottom:0}.or-bil.lleno+.bols{margin-top:-18px}
.or-ing{margin-top:14px}
.or-tipo{display:flex!important;align-items:center;gap:6px}.or-tipo .icon{width:19px;height:19px;--fk-icon-size:19px;color:inherit}.or-tipo b{font-weight:700}
.cor-2 .tj-cab{padding-left:40px!important}.cor-2::after{content:"";position:absolute;z-index:1;left:0;top:0;bottom:0;width:28px;pointer-events:none;border-right:2px dashed rgb(0 0 0/.5);background:radial-gradient(circle at 14px 14px,rgb(0 0 0/.72) 4px,transparent 4.6px) 0 0/28px 28px,rgb(0 0 0/.1)}
.cor-3{--tj-alto:#3b3530!important;--tj-bajo:#1d1916!important;--tj-luz:#54493d!important;--tj-letra:#fdd23c!important;--hueco:#0f0c0a!important}.cor-3 .tj-logo{filter:brightness(0) invert(82%) sepia(60%) saturate(900%) hue-rotate(350deg)}
.cor-2 .tj-frente>:not(.tj-cab),.cor-2 .tj-bot{padding-left:40px!important}
.or-fila{display:flex;align-items:center;gap:12px;width:100%;min-height:62px;padding:9px 16px;border:0;background:var(--fk-pz-neutra);box-shadow:var(--fk-pz-sombra);color:var(--fk-text-primary);font:inherit;text-align:left}
.or-fila b{display:block;font-size:1rem;font-weight:600}.or-fila small{display:block;font-size:.875rem;color:var(--fk-text-secondary)}.or-fila span{flex:1}
.or-fila>.icon{flex:none;width:28px;height:28px;--fk-icon-size:28px;color:#1c8a57}.or-fila>.icon.ch{width:18px;height:18px;--fk-icon-size:18px;color:inherit}
.or-fila em{font-style:normal;font-weight:700}
.or-lista{display:grid;gap:6px}.or-lista>*{border-radius:14px}.or-lista>:first-child{border-radius:28px 28px 14px 14px}.or-lista>:last-child{border-radius:14px 14px 28px 28px}.or-lista>:only-child{border-radius:28px}
.or-arch{display:flex;align-items:center;justify-content:space-between;margin:16px 6px 0;font-size:.9375rem;color:var(--fk-text-primary)}.or-arch .icon{width:18px;height:18px;--fk-icon-size:18px}
.or-boton{width:100%;text-align:center!important;min-height:54px;margin-top:12px;border:0;border-radius:27px;color:#fff;font:700 1.0625rem Onest,sans-serif;background:linear-gradient(180deg,#1f7a55,#0d4a31);box-shadow:inset 0 1.5px 0 rgb(255 255 255/.3),0 6px 12px -5px rgb(0 0 0/.6)}`;
const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--no-proxy-server'] });
async function foto([rotulo, tema, vista, abre = ''], forma, cual = 'paisaje') {
  const c = await nav.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'es-CO', colorScheme: tema, serviceWorkers: 'block' });
  const p = await c.newPage(); p.on('pageerror', (e) => console.log('ERROR', rotulo, e.message));
  await sembrar(p, estadoBase({ config: { nombre: 'Laura', nivel: 'intermedio', tema },
    cuentas: [{ id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'billetera', saldo: 420000, activa: true, exenta4x1000: false, sinCuotaManejo: true, datosTransferencia: { llaves: [{ tipo: 'Celular', valor: '3001234567' }] } }, { id: 'c2', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 1350000, activa: true, sinCuotaManejo: true, exenta4x1000: true }, { id: 'c4', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Corriente', saldo: 600000, sobregiro: 500000, activa: true, sinCuotaManejo: true }],
    compromisos: [['t3', 'Davivienda', 3000000, 85000, 620000], ['t1', 'Bancolombia', 4000000, 162000, 1944000]].map(([i, n, cupoTotal, v, saldoTotal]) => ({ id: i, tipo: 'deuda', subtipo: 'entidad', categoria: 'Tarjeta de crédito', descripcion: n, acreedor: n, cupoTotal, saldoTotal, valorCuota: v, cuotaMensual: v, monto: v, diaPago: 10, diaCorte: 20, frecuencia: 'Mensual', activo: true, tasa: 2.1, cuotaManejo: 0, fechaCreacion: '2026-12-20' })) }));
  await p.goto(`${URL_}/#tesoreria`); await p.waitForSelector('#sec-tesoreria.active .cuenta-card--tarjeta'); await p.waitForTimeout(700);
  /* Se abre la que se pide y se cierra lo demás. */
  await p.evaluate((a) => document.querySelectorAll('#sec-tesoreria .cuenta-card').forEach((x) => { if (x.dataset.id === a && !x.classList.contains('cuenta-card--abierta')) x.querySelector('.list-item__detalle').click(); }), abre);
  await p.waitForTimeout(500);
  await p.evaluate(async ([css, bil, v, a, forma]) => {
    document.querySelectorAll('.cuenta-card--abierta').forEach((x) => { if (x.dataset.id !== a) x.classList.remove('cuenta-card--abierta'); });
    await (await import('/docs/relevo/cobros-diseno/pantallas.js')).pintar('mis');
    const st = document.createElement('style'); st.textContent = css; document.head.append(st);
    const s = document.getElementById('sec-tesoreria'), [cu, ta] = s.querySelectorAll('.zz-caja'), $ = (h) => { const t = document.createElement('template'); t.innerHTML = h; return t.content.firstElementChild; };
    const CHEQUE = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="1.500" y="5" width="21" height="14" rx="2"/><path d="M5 9.500h7M5 14.500h3.500M11.500 15.200c1.600-3 2.500-2.600 2.300-.8 1.400-1.600 1.900-1 2 .3.900-.5 1.600-.4 2.700.1"/></svg>';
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
    if (v === 'mio') { linea(cuadros(par, 0), 'Tus cuentas y lo que te llega'); ta.remove(); cu.after(caja); caja.innerHTML = `<div class="or-ing or-lista">${sueldo(1)}</div>${arch}`; }
    if (v === 'prestado') { linea(cuadros(par, 1), P); cu.remove(); }
    /* Cómo se distingue cada cuenta. */
    s.querySelectorAll('.tj.cuenta').forEach((t) => {
      const q = t.querySelector('.tj-cab p'), cor = /corriente/.test(q.textContent), aho = /ahorros/.test(q.textContent);
      if (cor) t.classList.add(`cor-${forma}`);
      if (forma === 1 && (cor || aho)) { q.innerHTML = `${cor ? CHEQUE : i('i-ahorro')}<b>${cor ? 'Corriente' : 'Ahorros'}</b>`; q.classList.add('or-tipo'); }
    });
    scrollTo(0, 0);
  }, [CSS, billete(cual, '$80.000', abre === 'efectivo'), vista, abre, forma]);
  await p.waitForTimeout(400);
  const src = `data:image/png;base64,${(await p.screenshot()).toString('base64')}`; await c.close(); return { rotulo, src };
}
const VISTAS = [['De día', 'light', 'mio'], ['Abre la corriente', 'light', 'mio', 'c4'], ['De noche', 'dark', 'mio']];
const EFECTIVO = [['Cerrado', 'light', 'mio'], ['Abierto', 'light', 'mio', 'efectivo'], ['De noche', 'dark', 'mio']];
const OPC = {
  'billete-1': ['1. El valle del Cocora', 'Palmas de cera, montañas y sol, en verde', EFECTIVO, 'paisaje', true],
  'billete-2': ['2. El sombrero vueltiao', 'El que ya tenías, ahora con aspecto de billete, en naranja', EFECTIVO, 'sombrero'],
  'billete-3': ['3. La orquídea', 'La flor nacional, en morado', EFECTIVO, 'orquidea'],
  'tipo-1': ['1. Con su dibujo y su palabra', 'La alcancía es ahorros. El cheque es corriente', VISTAS, '', true],
  'tipo-2': ['2. Como una chequera', 'La corriente lleva el borde con huecos para arrancar', VISTAS],
  'tipo-3': ['3. Con los colores al revés', 'La corriente cambia el fondo por el color del logo', VISTAS],
  credito: ['Lo tuyo y Crédito', 'Con el ícono de la derecha en el borde', [['Lo tuyo', 'light', 'mio'], ['Crédito', 'light', 'prestado', 't1'], ['De noche', 'dark', 'prestado', 't1']]],
};
const solo = (process.env.FK_SOLO ?? '').split(',').filter(Boolean);
for (const [n, [t, s, casos, cual, la]] of Object.entries(OPC).filter(([k]) => !solo.length || solo.some((x) => k.startsWith(x)))) {
  const f = await Promise.all(casos.map((x) => foto(x, n.startsWith('tipo') ? Number(n.slice(-1)) : 1, cual || undefined)));
  const p = await nav.newPage({ viewport: { width: 1780, height: 1080 }, deviceScaleFactor: 1.4 });
  await p.goto(`${URL_}/docs/relevo/mis-cuentas-orden/`);
  const cerca = casos === EFECTIVO ? `<div style="width:640px"><p style="margin:0 0 8px;font-size:22px;font-weight:600">De cerca</p><div style="border-radius:6px;overflow:hidden;box-shadow:0 6px 18px rgb(0 0 0/.35);line-height:0">${billete(cual, '$80.000', true)}</div></div>` : '';
  await p.setContent(`<style>@font-face{font-family:Onest;src:url(/assets/fonts/onest-variable.woff2);font-weight:100 900}.bil{width:100%}</style><body style="margin:0;padding:26px 28px;background:#dfe8e2;color:#0b331d;font-family:Onest,Arial;width:max-content"><h1 style="margin:0;font-size:38px">${t}${la ? ' <span style="font-size:22px;vertical-align:6px;padding:5px 16px;border-radius:20px;background:#f7cc4d">Recomendada</span>' : ''}</h1><p style="margin:4px 0 16px;font-size:23px">${s}</p><div style="display:flex;gap:28px">${cerca}${f.map((x) => `<div><p style="margin:0 0 8px;font-size:22px;font-weight:600">${x.rotulo}</p><img src="${x.src}" style="display:block;width:393px;border-radius:32px;box-shadow:0 4px 12px rgb(0 0 0/.3)"></div>`).join('')}</div>`);
  await p.evaluate(() => document.fonts.ready);
  await (await p.$('body')).screenshot({ path: path.join(sale, `${n}.jpg`), type: 'jpeg', quality: 86 });
  await p.close();
}
await nav.close();
