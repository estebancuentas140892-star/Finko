/* Lo que falta escoger en Mis cuentas, con todo lo demás ya escogido (orden.js).
   FK_SOLO=billetera, la billetera sin puntadas; FK_SOLO=senal, cómo se nota el bolsillo escogido; FK_SOLO=pago, el almanaque del sueldo.
   Con la app servida en FK_URL: node docs/relevo/mis-cuentas-orden/opciones.mjs <carpeta> */
import { createRequire } from 'node:module';
import path from 'node:path';
import { sembrar, estadoBase } from '../../../tests/e2e/helpers/estado.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const sale = path.resolve(process.argv[2]), URL_ = process.env.FK_URL ?? 'http://localhost:8082';
const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--no-proxy-server'] });

const TIPO = process.env.FK_SOLO === 'tipo', PAGO = process.env.FK_SOLO === 'pago', SENAL = process.env.FK_SOLO === 'senal';
async function foto([rotulo, tema, vista, pago], k) {
  const c = await nav.newContext({ viewport: { width: 393, height: 1150 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'es-CO', colorScheme: tema, serviceWorkers: 'block' });
  const p = await c.newPage(); p.on('pageerror', (e) => console.log('ERROR', rotulo, e.message));
  await sembrar(p, estadoBase({ config: { nombre: 'Laura', nivel: 'intermedio', tema },
    cuentas: TIPO ? (vista === 'ahorro' ? [{ id: 'c2', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 1350000, activa: true }] : [{ id: 'c4', nombre: 'Banco de Bogotá', banco: 'Banco de Bogotá', tipo: 'Corriente', saldo: 860000, activa: true }]) : [{ id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'billetera', saldo: 420000, activa: true }, { id: 'c2', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 1350000, activa: true }, { id: 'c4', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Corriente', saldo: 600000, activa: true }],
    compromisos: [['t3', 'Davivienda', 3000000, 85000, 620000], ['t1', 'Bancolombia', 4000000, 162000, 1944000]].map(([i, n, cupoTotal, v, saldoTotal]) => ({ id: i, tipo: 'deuda', subtipo: 'entidad', categoria: 'Tarjeta de crédito', descripcion: n, acreedor: n, cupoTotal, saldoTotal, valorCuota: v, cuotaMensual: v, monto: v, diaPago: 10, diaCorte: 20, frecuencia: 'Mensual', activo: true, tasa: 2.1, cuotaManejo: 0, fechaCreacion: '2026-12-20' })) }));
  await p.goto(`${URL_}/#tesoreria`); await p.waitForSelector('#sec-tesoreria.active .cuenta-card'); await p.waitForTimeout(700);
  await p.evaluate(async ([v, orden]) => {
    document.querySelectorAll('.cuenta-card--abierta').forEach((x) => { x.classList.remove('cuenta-card--abierta'); });
    await (await import('/docs/relevo/cobros-diseno/pantallas.js')).pintar('mis', { vista: v === 'credito' ? v : 'cuentas', ...orden });
    scrollTo(0, 0);
  }, [vista, { pago, ...(PAGO ? { pago: { ...pago, idea: k } } : { [SENAL ? 'senal' : 'forma']: k }) }]);
  await p.waitForTimeout(400);
  const src = `data:image/png;base64,${(await p.screenshot({ clip: TIPO ? { x: 0, y: 0, width: 393, height: 660 } : SENAL ? { x: 0, y: 0, width: 393, height: 330 } : PAGO ? await p.evaluate(() => ({ x: 0, y: document.querySelector('.or-caja').getBoundingClientRect().top - 100, width: 393, height: 340 })) : await p.evaluate(() => ({ x: 0, y: document.querySelector('.or-cu').getBoundingClientRect().bottom + 10, width: 393, height: 480 })) })).toString('base64')}`; await c.close(); return { rotulo, src };
}
const CASOS = TIPO ? [['Solo de ahorros', 'light', 'ahorro', {}], ['Solo corriente', 'light', 'corriente', {}], ['Solo de ahorros, de noche', 'dark', 'ahorro', {}], ['Solo corriente, de noche', 'dark', 'corriente', {}]] : PAGO ? [['Falta un mes', 'light', 'cuentas', { faltan: 30 }], ['Faltan 3 días', 'light', 'cuentas', { faltan: 3 }], ['Es hoy', 'light', 'cuentas', { faltan: 0 }], ['De noche', 'dark', 'cuentas', { faltan: 30 }]] : [['Cuentas', 'light', 'cuentas', {}], ['Crédito', 'light', 'credito', {}], ['Cuentas, de noche', 'dark', 'cuentas', {}], ['Crédito, de noche', 'dark', 'credito', {}]];
const OPC = TIPO ? [['Con un solo tipo de cuenta', 'Las pestañas no salen. Cada tarjeta dice si es de ahorros o corriente']] : PAGO ? [
  ['1. El bolsillo del jean', 'El sueldo te llega al bolsillo: el mismo jean de arriba', true],
  ['2. El gancho dorado', 'Los billetes van sujetos con un gancho, y la fecha, grabada en él'],
  ['3. El carriel', 'El bolso paisa, lleno de billetes'],
  ['4. El cajero', 'Los billetes salen del cajero. El día de pago se enciende la luz verde'],
] : SENAL ? [
  ['1. La billetera asomada', 'En el bolsillo que ves está la billetera, con billetes o con tarjetas. El otro queda vacío'],
  ['2. El nombre en el cuero', 'La billetera sale más y el nombre va grabado en ella'],
  ['3. Abierto y cerrado', 'El que ves está abierto, con la billetera. El otro, cerrado con su solapa y su botón', true],
] : [
  ['La billetera, sin puntadas', 'Cuero liso con un surco marcado y el borde oscuro'],
];
for (const [k, [t, s, la]] of OPC.entries()) {
  const f = await Promise.all(CASOS.map((x) => foto(x, k + 1)));
  const p = await nav.newPage({ viewport: { width: 1780, height: TIPO ? 820 : SENAL || PAGO ? 480 : 640 }, deviceScaleFactor: 1.4 });
  await p.goto(`${URL_}/docs/relevo/mis-cuentas-orden/`);
  await p.setContent(`<style>@font-face{font-family:Onest;src:url(/assets/fonts/onest-variable.woff2);font-weight:100 900}</style><body style="margin:0;padding:26px 28px;background:#dfe8e2;color:#0b331d;font-family:Onest,Arial;width:max-content"><h1 style="margin:0;font-size:38px">${t}${la ? ' <span style="font-size:22px;vertical-align:6px;padding:5px 16px;border-radius:20px;background:#f7cc4d">Recomendada</span>' : ''}</h1><p style="margin:4px 0 16px;font-size:23px">${s}</p><div style="display:flex;gap:28px">${f.map((x) => `<div><p style="margin:0 0 8px;font-size:22px;font-weight:600">${x.rotulo}</p><img src="${x.src}" style="display:block;width:393px;border-radius:32px;box-shadow:0 4px 12px rgb(0 0 0/.3)"></div>`).join('')}</div>`);
  await p.evaluate(() => document.fonts.ready);
  await (await p.$('body')).screenshot({ path: path.join(sale, `${process.env.FK_SOLO}-${k + 1}.jpg`), type: 'jpeg', quality: 86 });
  await p.close();
}
await nav.close();
