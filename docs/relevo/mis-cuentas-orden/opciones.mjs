/* Lo que falta escoger en Mis cuentas, con todo lo demás ya escogido (orden.js).
   FK_SOLO=arriba, la parte de arriba; FK_SOLO=dias, la fila de días del sueldo.
   Con la app servida en FK_URL: node docs/relevo/mis-cuentas-orden/opciones.mjs <carpeta> */
import { createRequire } from 'node:module';
import path from 'node:path';
import { sembrar, estadoBase } from '../../../tests/e2e/helpers/estado.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const sale = path.resolve(process.argv[2]), URL_ = process.env.FK_URL ?? 'http://localhost:8082';
const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--no-proxy-server'] });

const QUE = process.env.FK_SOLO ?? 'arriba';
async function foto([rotulo, tema, vista, pago], k) {
  const c = await nav.newContext({ viewport: { width: 393, height: QUE === 'dias' ? 1150 : 852 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'es-CO', colorScheme: tema, serviceWorkers: 'block' });
  const p = await c.newPage(); p.on('pageerror', (e) => console.log('ERROR', rotulo, e.message));
  await sembrar(p, estadoBase({ config: { nombre: 'Laura', nivel: 'intermedio', tema },
    cuentas: [{ id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'billetera', saldo: 420000, activa: true }, { id: 'c2', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 1350000, activa: true }, { id: 'c4', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Corriente', saldo: 600000, activa: true }],
    compromisos: [['t3', 'Davivienda', 3000000, 85000, 620000], ['t1', 'Bancolombia', 4000000, 162000, 1944000]].map(([i, n, cupoTotal, v, saldoTotal]) => ({ id: i, tipo: 'deuda', subtipo: 'entidad', categoria: 'Tarjeta de crédito', descripcion: n, acreedor: n, cupoTotal, saldoTotal, valorCuota: v, cuotaMensual: v, monto: v, diaPago: 10, diaCorte: 20, frecuencia: 'Mensual', activo: true, tasa: 2.1, cuotaManejo: 0, fechaCreacion: '2026-12-20' })) }));
  await p.goto(`${URL_}/#tesoreria`); await p.waitForSelector('#sec-tesoreria.active .cuenta-card--tarjeta'); await p.waitForTimeout(700);
  if (vista === 'credito') { await p.evaluate(() => { const x = document.querySelector('.cuenta-card[data-id="t1"]'); if (!x.classList.contains('cuenta-card--abierta')) x.querySelector('.list-item__detalle').click(); }); await p.waitForTimeout(500); }
  await p.evaluate(async ([v, orden]) => {
    document.querySelectorAll('.cuenta-card--abierta').forEach((x) => { if (v !== 'credito' || x.dataset.id !== 't1') x.classList.remove('cuenta-card--abierta'); });
    await (await import('/docs/relevo/cobros-diseno/pantallas.js')).pintar('mis', { vista: v, ...orden });
    scrollTo(0, 0);
  }, [vista, QUE === 'dias' ? { arriba: 1, pago: { ...pago, dias: k } } : { arriba: k, archivadas: 1, pago: { dias: 1 } }]);
  await p.waitForTimeout(400);
  const src = `data:image/png;base64,${(await p.screenshot(QUE === 'dias' ? { clip: await p.evaluate(() => ({ x: 0, y: document.querySelector('.or-caja').getBoundingClientRect().top - 118, width: 393, height: 370 })) } : {})).toString('base64')}`; await c.close(); return { rotulo, src };
}
const CASOS = QUE === 'dias' ? [['Falta un mes', 'light', 'cuentas', { faltan: 30 }], ['Faltan 3 días', 'light', 'cuentas', { faltan: 3 }], ['Es hoy', 'light', 'cuentas', { faltan: 0 }], ['De noche', 'dark', 'cuentas', { faltan: 30 }]] : [['Cuentas', 'light', 'cuentas'], ['Crédito', 'light', 'credito'], ['Cuentas, de noche', 'dark', 'cuentas'], ['Crédito, de noche', 'dark', 'credito']];
const OPC = QUE === 'dias' ? [
  ['1. Monedas de verdad', 'Con el canto rayado y el número en relieve. Hoy es la de dos metales, y tu sueldo, la de oro', true],
  ['2. Tu sueldo es una pila de monedas', 'Los días son monedas sueltas y al final está la pila'],
  ['3. Solo hoy y tu sueldo', 'La costura los une y en el medio dice cuánto falta. En la última semana salen los días'],
] : [
  ['1. El bolsillo del jean', 'La billetera sale del jean, con su costura y sus taches. De lo que escoges se asoma un billete o una tarjeta', true],
  ['2. El estuche de monedas', 'Terciopelo vinotinto. Lo que escoges es la moneda de oro, como en tu sueldo'],
  ['3. El cajero', 'De acero: la pantalla dice cuánto tienes y las teclas escogen'],
];
for (const [k, [t, s, la]] of OPC.entries()) {
  const f = await Promise.all(CASOS.map((x) => foto(x, k + 1)));
  const p = await nav.newPage({ viewport: { width: 1780, height: QUE === 'dias' ? 560 : 1000 }, deviceScaleFactor: 1.4 });
  await p.goto(`${URL_}/docs/relevo/mis-cuentas-orden/`);
  await p.setContent(`<style>@font-face{font-family:Onest;src:url(/assets/fonts/onest-variable.woff2);font-weight:100 900}</style><body style="margin:0;padding:26px 28px;background:#dfe8e2;color:#0b331d;font-family:Onest,Arial;width:max-content"><h1 style="margin:0;font-size:38px">${t}${la ? ' <span style="font-size:22px;vertical-align:6px;padding:5px 16px;border-radius:20px;background:#f7cc4d">Recomendada</span>' : ''}</h1><p style="margin:4px 0 16px;font-size:23px">${s}</p><div style="display:flex;gap:28px">${f.map((x) => `<div><p style="margin:0 0 8px;font-size:22px;font-weight:600">${x.rotulo}</p><img src="${x.src}" style="display:block;width:393px;border-radius:32px;box-shadow:0 4px 12px rgb(0 0 0/.3)"></div>`).join('')}</div>`);
  await p.evaluate(() => document.fonts.ready);
  await (await p.$('body')).screenshot({ path: path.join(sale, `${QUE}-${k + 1}.jpg`), type: 'jpeg', quality: 86 });
  await p.close();
}
await nav.close();
