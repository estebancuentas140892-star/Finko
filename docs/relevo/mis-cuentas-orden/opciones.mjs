/* Lo que falta escoger en Mis cuentas, con todo lo demás ya escogido (orden.js).
   FK_SOLO=billetera, la forma de la billetera; FK_SOLO=senal, cómo se nota el bolsillo escogido; FK_SOLO=pago, el almanaque del sueldo; FK_SOLO=sin, quien no tiene tarjetas de crédito.
   Con la app servida en FK_URL: node docs/relevo/mis-cuentas-orden/opciones.mjs <carpeta> */
import { createRequire } from 'node:module';
import path from 'node:path';
import { sembrar, estadoBase } from '../../../tests/e2e/helpers/estado.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const sale = path.resolve(process.argv[2]), URL_ = process.env.FK_URL ?? 'http://localhost:8082';
const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--no-proxy-server'] });

const SIN = process.env.FK_SOLO === 'sin', PAGO = process.env.FK_SOLO === 'pago', SENAL = process.env.FK_SOLO === 'senal';
async function foto([rotulo, tema, vista, pago], k) {
  const c = await nav.newContext({ viewport: { width: 393, height: 1150 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'es-CO', colorScheme: tema, serviceWorkers: 'block' });
  const p = await c.newPage(); p.on('pageerror', (e) => console.log('ERROR', rotulo, e.message));
  await sembrar(p, estadoBase({ config: { nombre: 'Laura', nivel: 'intermedio', tema },
    cuentas: [{ id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'billetera', saldo: 420000, activa: true }, { id: 'c2', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 1350000, activa: true }, { id: 'c4', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Corriente', saldo: 600000, activa: true }],
    compromisos: SIN ? [] : [['t3', 'Davivienda', 3000000, 85000, 620000], ['t1', 'Bancolombia', 4000000, 162000, 1944000]].map(([i, n, cupoTotal, v, saldoTotal]) => ({ id: i, tipo: 'deuda', subtipo: 'entidad', categoria: 'Tarjeta de crédito', descripcion: n, acreedor: n, cupoTotal, saldoTotal, valorCuota: v, cuotaMensual: v, monto: v, diaPago: 10, diaCorte: 20, frecuencia: 'Mensual', activo: true, tasa: 2.1, cuotaManejo: 0, fechaCreacion: '2026-12-20' })) }));
  await p.goto(`${URL_}/#tesoreria`); await p.waitForSelector('#sec-tesoreria.active .cuenta-card'); await p.waitForTimeout(700);
  await p.evaluate(async ([v, orden]) => {
    document.querySelectorAll('.cuenta-card--abierta').forEach((x) => { x.classList.remove('cuenta-card--abierta'); });
    await (await import('/docs/relevo/cobros-diseno/pantallas.js')).pintar('mis', { vista: v, ...orden });
    scrollTo(0, 0);
  }, [vista, { pago, ...(PAGO ? { pago: { ...pago, dias: k } } : { [SIN ? 'sin' : SENAL ? 'senal' : 'forma']: k }) }]);
  await p.waitForTimeout(400);
  const src = `data:image/png;base64,${(await p.screenshot({ clip: SIN ? { x: 0, y: 0, width: 393, height: 852 } : SENAL ? { x: 0, y: 0, width: 393, height: 330 } : PAGO ? await p.evaluate(() => ({ x: 0, y: document.querySelector('.or-caja').getBoundingClientRect().top - 100, width: 393, height: 340 })) : await p.evaluate(() => ({ x: 0, y: document.querySelector('.or-cu').getBoundingClientRect().bottom + 10, width: 393, height: 480 })) })).toString('base64')}`; await c.close(); return { rotulo, src };
}
const CASOS = SIN ? [['De día', 'light', 'cuentas', {}], ['De noche', 'dark', 'cuentas', {}]] : PAGO ? [['Falta un mes', 'light', 'cuentas', { faltan: 30 }], ['Faltan 3 días', 'light', 'cuentas', { faltan: 3 }], ['Es hoy', 'light', 'cuentas', { faltan: 0 }], ['De noche', 'dark', 'cuentas', { faltan: 30 }]] : [['Cuentas', 'light', 'cuentas', {}], ['Crédito', 'light', 'credito', {}], ['Cuentas, de noche', 'dark', 'cuentas', {}], ['Crédito, de noche', 'dark', 'credito', {}]];
const OPC = SIN ? [
  ['1. El jean liso', 'No hay nada que escoger', true],
  ['2. Un bolsillo ancho', 'Solo dice Cuentas'],
  ['3. El bolsillo vacío', 'Crédito dice que no hay tarjetas'],
] : PAGO ? [
  ['1. La tira y el fajo', 'La tira del almanaque sale de la correa y termina en un fajo de billetes con la fecha en su cinta', true],
  ['2. La hoja con billetes', 'La hoja del almanaque tiene los billetes asomados por detrás'],
  ['3. La tira y los billetes abiertos', 'La misma tira, con los billetes en abanico y la fecha en el de adelante'],
] : SENAL ? [
  ['1. El jean más claro', 'El bolsillo escogido es de jean desgastado; el otro queda más oscuro', true],
  ['2. Se asoma más', 'El billete o la tarjeta sale más, y el nombre va bordado en dorado'],
  ['3. Costura y marquilla', 'Una costura gruesa bajo el nombre y la marquilla roja al lado'],
] : [
  ['1. La clásica', 'El cuero rodea las tarjetas, como cuando abres la billetera. Costura fina del mismo color y borde oscuro', true],
  ['2. La elegante', 'Cuero vinotinto con esquinas de metal'],
  ['3. La del broche', 'Una tirita con su broche separa los dos botones'],
];
for (const [k, [t, s, la]] of OPC.entries()) {
  const f = await Promise.all(CASOS.map((x) => foto(x, k + 1)));
  const p = await nav.newPage({ viewport: { width: SIN ? 900 : 1780, height: SIN ? 1000 : SENAL || PAGO ? 480 : 640 }, deviceScaleFactor: 1.4 });
  await p.goto(`${URL_}/docs/relevo/mis-cuentas-orden/`);
  await p.setContent(`<style>@font-face{font-family:Onest;src:url(/assets/fonts/onest-variable.woff2);font-weight:100 900}</style><body style="margin:0;padding:26px 28px;background:#dfe8e2;color:#0b331d;font-family:Onest,Arial;width:max-content"><h1 style="margin:0;font-size:38px">${t}${la ? ' <span style="font-size:22px;vertical-align:6px;padding:5px 16px;border-radius:20px;background:#f7cc4d">Recomendada</span>' : ''}</h1><p style="margin:4px 0 16px;font-size:23px">${s}</p><div style="display:flex;gap:28px">${f.map((x) => `<div><p style="margin:0 0 8px;font-size:22px;font-weight:600">${x.rotulo}</p><img src="${x.src}" style="display:block;width:393px;border-radius:32px;box-shadow:0 4px 12px rgb(0 0 0/.3)"></div>`).join('')}</div>`);
  await p.evaluate(() => document.fonts.ready);
  await (await p.$('body')).screenshot({ path: path.join(sale, `${process.env.FK_SOLO}-${k + 1}.jpg`), type: 'jpeg', quality: 86 });
  await p.close();
}
await nav.close();
