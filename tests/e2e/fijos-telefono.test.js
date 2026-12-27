/**
 * Fijos en el teléfono (ADR 277): la lista del mes, el detalle que se corrige
 * dato por dato, el aviso del fondo, y pagar o agregar un fijo contándolo.
 */

import { test, expect } from '@playwright/test';
import { estadoBase, sembrar } from './helpers/estado.js';
import { abrirLaCaja, hacer } from './helpers/registrar.js';

const HOY = '2026-12-22T10:00:00';
const fijo = (id, descripcion, monto, diaPago, x = {}) => ({ id, tipo: 'fijo', descripcion, monto, diaPago, frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-12-01', ...x });
const pago = (id, compromisoId, monto, fecha, cuentaId = 'n') => ({ id, compromisoId, categoria: 'Gastos fijos', descripcion: 'Pago', monto, fecha, cuentaId, fechaCreacion: `${fecha}T10:00:00` });
const ESTADO = estadoBase({
  config: { nivel: 'intermedio', avisoFoto: '2026-12-01' },
  cuentas: [
    { id: 'b', nombre: 'Bancolombia', tipo: 'Ahorros', banco: 'Bancolombia', saldo: 2_000_000, activa: true },
    { id: 'n', nombre: 'Nequi', tipo: 'Nequi', banco: 'Nequi', saldo: 200_000, activa: true },
  ],
  compromisos: [
    fijo('arr', 'Arriendo', 900_000, 26, { cuentaPagoId: 'b' }), fijo('gym', 'Gimnasio', 99_000, 15),
    fijo('luz', 'Luz', 89_000, 24, { categoria: 'Servicios públicos', fechaCreacion: '2026-11-01' }),
    fijo('int', 'Internet', 120_000, 6, { categoria: 'Internet y TV' }),
    fijo('soa', 'SOAT', 380_000, 14, { frecuencia: 'Anual', fechaInicio: '2026-08-14' }),
  ],
  gastos: [pago('p1', 'luz', 87_000, '2026-11-24'), pago('p2', 'int', 120_000, '2026-12-06'), pago('p3', 'soa', 380_000, '2026-08-14')],
});
const conFondo = { ...ESTADO, ahorro: { fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 1_800_000 }, aportes: [], compromisoMensual: 0 } };

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

async function abrir(page, estado = ESTADO) {
  await page.clock.setFixedTime(new Date(HOY));
  await sembrar(page, estado);
  await page.goto('/#fijos');
  await expect(page.locator('#sec-compromisos.active')).toBeVisible();
}
async function guardado(page, listo) {
  let st;
  await expect.poll(async () => { st = await page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1'))); return listo(st); }).toBe(true);
  return st;
}
const hoja = page => page.locator('#modal-fijo[data-open]');
const caja = page => page.locator('#modal-anotar[data-open]');
async function contar(page, frase) {
  if (!await caja(page).count()) await abrirLaCaja(page);
  await expect(page.locator('#anotar-titulo')).toHaveText(/.+/);
  await page.fill('#anotar-texto', frase);
}

test('dice cuánto falta, qué está vencido, qué se pagó y qué no toca', async ({ page }) => {
  await abrir(page);
  const sec = page.locator('#sec-compromisos');
  await expect(sec).toContainText('$1.088.000');
  await expect(sec).toContainText('1 de 4 pagados, sin contar deudas');
  await expect(sec).toContainText('Venció el martes 15');
  await expect(sec).toContainText('Pagado este mes');
  await expect(sec).toContainText('Cada año. Vuelve en agosto');
});

test('contar un pago es del botón Registrar, sin otra caja en la lista (ADR 282)', async ({ page }) => {
  await abrir(page);
  await expect(page.locator('#sec-compromisos [data-action="fijo-anotar"]')).toHaveCount(0);
  await page.locator('.nav-item--registrar').click();
  await expect(page.locator('#anotar-titulo')).toHaveText('¿Qué pago fijo es?');
  await expect(caja(page).getByRole('button', { name: 'Foto o PDF de la factura' })).toBeVisible();
});

test('desde otra sección, Registrar también reconoce el pago fijo', async ({ page }) => {
  await abrir(page);
  await page.goto('/#movimientos');
  await contar(page, 'Pagué la luz, 92.400');
  await expect(caja(page)).toContainText('Luz de diciembre');
});

test('cada empresa sale con su logo en la lista y en el detalle', async ({ page }) => {
  await abrir(page, { ...ESTADO, gastos: [], compromisos: [fijo('net', 'Netflix', 44_900, 23), fijo('epm', 'EPM', 290_000, 26), fijo('arr', 'Arriendo', 900_000, 28)] });
  const sec = page.locator('#sec-compromisos');
  await expect(sec.locator('[data-id="net"] .logo-marca use').first()).toHaveAttribute('href', '#b-netflix');
  await expect(sec.locator('[data-id="epm"] .logo-marca use').first()).toHaveAttribute('href', '#b-epm');
  await expect(sec.locator('[data-id="arr"] .logo-marca')).toHaveCount(0);
  await sec.locator('[data-action="fijo-ver"][data-id="net"]').first().click();
  await expect(hoja(page).locator('.logo-marca use')).toHaveAttribute('href', '#b-netflix');
});

test('un fijo con varios meses sin marcar sale una sola vez', async ({ page }) => {
  await abrir(page, { ...ESTADO, gastos: [], compromisos: [fijo('arr', 'Arriendo', 900_000, 5, { fechaCreacion: '2026-08-01' })] });
  const vencido = page.locator('#sec-compromisos .fijo-grande--vencido');
  await expect(vencido).toContainText('5 pagos sin marcar. Este es el más viejo.');
  await expect(page.locator('#sec-compromisos [data-action="fijo-ver"]')).toHaveCount(1);
});

test('se paga con un toque y se deshace', async ({ page }) => {
  await abrir(page);
  await page.locator('#sec-compromisos [data-action="fijo-pagar"][data-id="gym"]').first().click();
  await hoja(page).locator('[data-cuenta="n"]').click();
  await expect(page.locator('.fk-toast')).toContainText('Pagaste el gimnasio');
  await expect(page.locator('.fk-toast')).toContainText('Te queda en Nequi $101.000');
  await page.locator('.fk-toast').getByRole('button', { name: 'Deshacer' }).click();
  await guardado(page, s => s.gastos.length === 3 && s.cuentas.find(c => c.id === 'n').saldo === 200_000);
});

test('uno que cambia pregunta cuánto llegó', async ({ page }) => {
  await abrir(page);
  await page.locator('#sec-compromisos [data-action="fijo-pagar"][data-id="luz"]').first().click();
  await page.locator('#fijo-monto').fill('95000');
  await hoja(page).getByRole('button', { name: 'Ya lo pagué' }).click();
  const st = await guardado(page, s => s.gastos.some(g => g.compromisoId === 'luz' && g.monto === 95_000));
  expect(st.compromisos.find(c => c.id === 'luz').monto).toBe(91_000);
});

test('si el pago usa el fondo, lo dice antes', async ({ page }) => {
  await abrir(page, conFondo);
  await page.locator('#sec-compromisos [data-action="fijo-pagar"][data-id="arr"]').first().click();
  await expect(page.locator('#fijo-hoja-titulo')).toHaveText('Este pago usa tu fondo');
  await expect(hoja(page).locator('.cifra-pieza')).toHaveText(['Sale de tu fondo $500.000', 'Te queda en tu fondo $1.300.000']);
  await hoja(page).getByRole('button', { name: 'Sí, ya lo pagué' }).click();
  await expect(page.locator('.fk-toast')).toContainText('Te queda en tu fondo $1.300.000');
});

test('el detalle se corrige dato por dato: la fecha, el nombre y la pausa', async ({ page }) => {
  await abrir(page);
  await page.locator('#sec-compromisos [data-action="fijo-ver"][data-id="arr"]').first().click();
  await hoja(page).locator('[data-hoja="cuando"]').click();
  await page.locator('#fijo-mini [data-campo="dia"][data-valor="28"]').click();
  await page.locator('#fijo-mini').getByRole('button', { name: 'Listo' }).click();
  await expect(hoja(page)).toContainText('Cada mes, el 28');
  await hoja(page).locator('[data-hoja="corregir"]').click();
  await page.fill('#fijo-corregir-nombre', 'Apartamento');
  await page.locator('#fijo-mini').getByRole('button', { name: 'Guardar' }).click();
  await expect(hoja(page).locator('.fijo-papel__nombre')).toHaveText('Apartamento');
  await hoja(page).getByRole('button', { name: 'Pausar' }).click();
  await expect(page.locator('.fk-toast')).toContainText('Pausaste Apartamento');
  await expect(page.locator('#sec-compromisos')).toContainText('En pausa');
});

test('al corregir el nombre por el de otra empresa cambia el logo, en el detalle y en la lista', async ({ page }) => {
  const [arr, ...demas] = ESTADO.compromisos;
  await abrir(page, { ...ESTADO, compromisos: [{ ...arr, descripcion: 'Netflix', categoria: 'Streaming', marcaId: 'netflix' }, ...demas] });
  await page.locator('#sec-compromisos [data-action="fijo-ver"][data-id="arr"]').first().click();
  await expect(hoja(page).locator('.fijo-papel__nombre use')).toHaveAttribute('href', '#b-netflix');
  await hoja(page).locator('[data-hoja="corregir"]').click();
  await page.fill('#fijo-corregir-nombre', 'VIX');
  await page.locator('#fijo-mini').getByRole('button', { name: 'Guardar' }).click();
  await expect(hoja(page).locator('.fijo-papel__nombre use')).toHaveAttribute('href', '#b-vix');
  await expect(page.locator('#sec-compromisos use[href="#b-vix"]').first()).toBeAttached();
  await expect(page.locator('#sec-compromisos use[href="#b-netflix"]')).toHaveCount(0);
});

test.describe('Contarlo', () => {
  test('"Ya pagué" marca el fijo que ya existe y no crea un gasto aparte', async ({ page }) => {
    await abrir(page);
    await contar(page, 'Ya pagué la luz, 92 mil con Nequi');
    await expect(caja(page)).toContainText('Pago fijo que ya tienes');
    await expect(caja(page)).toContainText('Luz de diciembre');
    await expect(caja(page)).toContainText('En Nequi te quedan $108.000.');
    await caja(page).getByRole('button', { name: 'Guardar pago' }).click();
    await expect(page.locator('.fk-toast')).toContainText('Pagaste la luz');
    const st = await guardado(page, s => s.gastos.length === 4);
    expect(st.gastos.at(-1)).toMatchObject({ compromisoId: 'luz', monto: 92_000, cuentaId: 'n' });
  });

  test('desde Registrar también, aunque se empiece por un gasto', async ({ page }) => {
    await abrir(page);
    await page.goto('/#gast');
    await abrirLaCaja(page);
    await page.fill('#anotar-texto', 'Pagué el arriendo');
    await expect(caja(page)).toContainText('Arriendo de diciembre');
    await caja(page).getByRole('button', { name: 'Cambiar cuál pagaste' }).click();
    await page.locator('#anotar-mini').getByRole('button', { name: 'Solo esta vez' }).click();
    await expect(caja(page).getByRole('button', { name: 'Gasto. Cambiar dónde va' })).toBeVisible();
  });

  test('lo ya pagado no se suma otra vez, pero se puede adelantar el que sigue', async ({ page }) => {
    await abrir(page);
    await contar(page, 'Ya pagué el internet, 120 mil con Nequi');
    await expect(caja(page)).toContainText('El internet de diciembre ya está pagado');
    await caja(page).getByRole('button', { name: 'Es el de enero' }).click();
    await expect(caja(page)).toContainText('Internet de enero');
    await caja(page).getByRole('button', { name: 'Guardar pago' }).click();
    await guardado(page, s => s.gastos.filter(g => g.compromisoId === 'int').length === 2);
  });

  test('si no existe, se crea y queda pagado', async ({ page }) => {
    await abrir(page);
    await contar(page, 'Ya pagué el gas, 38 mil con Nequi');
    await expect(caja(page)).toContainText('No tienes “Gas” en tus pagos fijos');
    await caja(page).getByRole('button', { name: 'Crear pago fijo' }).click();
    await caja(page).getByRole('button', { name: 'Guardar pago fijo' }).click();
    const st = await guardado(page, s => s.compromisos.length === 6);
    const gas = st.compromisos.find(c => c.descripcion === 'Gas');
    expect(gas).toMatchObject({ monto: 38_000, diaPago: 22 });
    expect(st.gastos.at(-1)).toMatchObject({ compromisoId: gas.id, cuentaId: 'n' });
  });

  test('un mensaje del banco encuentra el fijo por la empresa', async ({ page }) => {
    await abrir(page);
    await contar(page, 'Bancolombia: Pagaste $92.400,00 a EPM desde tu cuenta *4821, el 22/12/2026 a las 09:12. Si tienes dudas, comunicate.');
    await expect(caja(page)).toContainText('Mensaje de Bancolombia');
    await expect(caja(page)).toContainText('Luz de diciembre');
    await expect(caja(page)).toContainText('$92.400');
  });

  test('en el + de Fijos la factura deja el valor, y se paga después (ADR 298)', async ({ page, browser }) => {
    const ctx = await browser.newContext();
    const papel = await ctx.newPage();
    await papel.setContent(['EMPRESAS PUBLICAS DE MEDELLIN E.S.P.', 'NIT 890.904.996-1', 'FACTURA DE SERVICIOS PUBLICOS', 'No. 1234567', 'Fecha: 20/12/2026', 'ENERGIA 94.300', 'TOTAL A PAGAR $94.300'].map(x => `<div>${x}</div>`).join(''));
    const pdf = await papel.pdf({ width: '90mm', height: '170mm' });
    await ctx.close();
    await abrir(page);
    await page.locator('.nav-item--registrar').click();
    await caja(page).getByRole('button', { name: 'Foto o PDF de la factura' }).click();
    await page.setInputFiles('#anotar-archivo', { name: 'epm.pdf', mimeType: 'application/pdf', buffer: pdf });
    await expect(page.locator('#anotar-titulo')).toHaveText('Tu pago fijo', { timeout: 20_000 });
    await expect(caja(page)).toContainText('Factura de EPM');
    await expect(caja(page)).toContainText('$94.300');
    await expect(caja(page)).toContainText('Queda su valor en Fijos, sin pagar.');
    await expect(caja(page).getByRole('button', { name: /pag/i })).toHaveCount(0);
    await caja(page).getByRole('button', { name: 'Guardar el valor' }).click();
    await guardado(page, s => s.compromisos.find(c => c.id === 'luz').monto === 94_300 && s.gastos.length === 3);
    await expect(page.locator('#sec-compromisos')).toContainText('$94.300');
  });

  test.describe('en dólares (ADR 280)', () => {
    const USD = { tasa: 3500, fecha: '2026-12-22', fuente: 'BANREP', indirecta: false, consultada: '2026-12-22T09:00:00Z' };
    const conDolar = (x = {}) => ({ ...ESTADO, config: { ...ESTADO.config, cotizaciones: { tasas: { USD }, catalogo: null } },
      compromisos: [...ESTADO.compromisos, fijo('gpt', 'ChatGPT', 70_000, 23, { moneda: 'USD', montoOriginal: 20, tasaCambio: 3500, tasaFecha: '2026-12-22', tasaFuente: 'BANREP' })], ...x });
    test.beforeEach(({ page }) => page.route(/frankfurter|datos\.gov/, r => r.abort()));

    test('se ve en pesos, pregunta cuánto cobraron y guarda eso', async ({ page }) => {
      await abrir(page, conDolar());
      const sec = page.locator('#sec-compromisos');
      await expect(sec).toContainText(/Cerca de\s*\$70\.000/);
      await expect(sec).toContainText('USD 20');
      await expect(sec).toContainText('Incluye un estimado: ChatGPT se cobra en dólares.');
      await sec.locator('[data-action="fijo-pagar"][data-id="gpt"]').first().click();
      await expect(hoja(page)).toContainText('¿Cuánto te cobraron?');
      await expect(page.locator('#cobro-monto')).toHaveValue('70.000');
      // Un valor muy lejos se pide revisar una vez.
      await page.fill('#cobro-monto', '728000');
      await hoja(page).getByRole('button', { name: 'Ya lo pagué' }).click();
      await expect(page.locator('#cobro-aviso')).toContainText('Revisa el valor.');
      await page.fill('#cobro-monto', '72800');
      await expect(page.locator('#cobro-a-como')).toHaveText('Te cobraron el dólar a $3.640.');
      await page.keyboard.press('Enter');
      await hoja(page).getByRole('button', { name: /Nequi/ }).click();
      const st = await guardado(page, s => s.gastos.length === 4);
      expect(st.gastos.at(-1)).toMatchObject({ compromisoId: 'gpt', monto: 72_800, moneda: 'USD', montoOriginal: 20, tasaCambio: 3500, montoEstimado: 70_000 });
      expect(st.cuentas.find(c => c.id === 'n').saldo).toBe(127_200);
      expect(st.compromisos.find(c => c.id === 'gpt').monto).toBe(70_000);
    });

    test('uno nuevo se guarda en dólares, y uno en pesos pasa a dólares desde Corregir', async ({ page }) => {
      await abrir(page, conDolar());
      await hacer(page, 'fijo-agregar');
      await page.fill('#anotar-texto', 'Netflix 10 dólares cada mes el 6');
      await expect(caja(page)).toContainText('$35.000');
      await expect(caja(page)).toContainText('USD 10, con el dólar a $3.500 de hoy');
      await caja(page).getByRole('button', { name: 'Guardar pago fijo' }).click();
      const st = await guardado(page, s => s.compromisos.length === 7);
      expect(st.compromisos.at(-1)).toMatchObject({ descripcion: 'Netflix', moneda: 'USD', montoOriginal: 10, monto: 35_000, diaPago: 6 });
      await page.locator('#sec-compromisos [data-action="fijo-ver"][data-id="gym"]').first().click();
      await hoja(page).getByRole('button', { name: 'Corregir' }).click();
      await page.getByRole('button', { name: 'Me lo cobran en otra moneda' }).click();
      await page.fill('#moneda-monto', '25,5');
      await expect(page.locator('#moneda-en-pesos')).toContainText('Cerca de $89.250');
      await page.locator('[data-action="moneda-lista"]').click();
      const dos = await guardado(page, s => s.compromisos.find(c => c.id === 'gym').moneda === 'USD');
      expect(dos.compromisos.find(c => c.id === 'gym')).toMatchObject({ montoOriginal: 25.5, monto: 89_250 });
    });
  });

  test('una compra a cuotas pregunta cómo se paga', async ({ page }) => {
    await abrir(page);
    await hacer(page, 'fijo-agregar');
    await expect(caja(page)).toContainText('¿Es una compra a cuotas?');
    await page.fill('#anotar-texto', 'Lavadora, 110 mil a 12 cuotas');
    await caja(page).getByRole('button', { name: /Aparte, al almacén/ }).click();
    await expect(caja(page)).toContainText('$1.320.000 en total');
    await caja(page).getByRole('button', { name: 'Guardar compra' }).click();
    const st = await guardado(page, s => s.compromisos.length === 6);
    expect(st.compromisos.at(-1)).toMatchObject({ descripcion: 'Lavadora', monto: 110_000, cuotasTotal: 12, fechaFin: '2027-11-22' });
  });
});

test('con teclado: abrir, cerrar y volver al mismo botón', async ({ page }) => {
  await abrir(page);
  const boton = page.locator('#sec-compromisos [data-action="fijo-ver"][data-id="arr"]').first();
  await boton.focus();
  await page.keyboard.press('Enter');
  await expect(hoja(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(hoja(page)).toHaveCount(0);
  await expect(boton).toBeFocused();
});

for (const [ancho, letra] of [[320, 20.8], [360, 16], [430, 16]]) {
  test(`a ${ancho} px y letra de ${letra} px nada se sale`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 700 });
    await page.addInitScript(l => document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = `${l}px`; }), letra);
    await abrir(page);
    const sobra = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(await sobra()).toBe(0);
    await page.locator('#sec-compromisos [data-action="fijo-ver"][data-id="arr"]').first().click();
    const fuera = await hoja(page).evaluate(raiz => [...raiz.querySelectorAll('*')].filter(e => e.checkVisibility() && !e.closest('.sr-only, svg')).filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > window.innerWidth + 0.5 || r.left < -0.5); }).map(e => e.className));
    expect(fuera).toEqual([]);
  });
}
