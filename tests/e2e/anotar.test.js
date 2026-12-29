/**
 * anotar.test.js - "¿Qué anotamos?", la pantalla de Registrar del celular
 * (ADR 275), en el navegador de verdad.
 *
 * Cubre: guardar un gasto escrito, uno dicho y varios de una vez; el
 * ingreso con cuenta nueva; la cuenta que no alcanza; el gasto repetido; el
 * mensaje del banco; un fijo que ya existe; lo que pasa a su formulario;
 * la factura en PDF con el aviso de la primera foto; y que a 320 px con la
 * letra grande nada se salga ni quede chico.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';
import { aCorregir, cerrarFactura, hacer } from './helpers/registrar.js';

test.use({ viewport: { width: 393, height: 852 } });

const HOY = '2026-12-22';
const cuenta = (id, nombre, saldo) => ({ id, nombre, banco: nombre, tipo: 'Ahorros', saldo, activa: true, fechaCreacion: '2026-01-01' });
const CUENTAS = [cuenta('n', 'Nequi', 342500), cuenta('b', 'Bancolombia', 2870000)];
const gasto = (id, nota, monto, fecha) => ({ id, nota, monto, fecha, categoria: 'Transporte', cuentaId: 'n', fechaCreacion: `${fecha}T10:00:00Z` });
const TAXIS = [gasto('t1', 'Taxi', 16800, '2026-12-10'), gasto('t2', 'Taxi', 16800, '2026-12-14')];

async function abrir(page, extra = {}) {
  await page.clock.setFixedTime(new Date(`${HOY}T10:00:00`));
  await sembrar(page, estadoBase({ cuentas: CUENTAS, gastos: TAXIS, ...extra }));
  // Sin lugar ni tipo: a donde llega un mensaje o lo que se dijo en el + (ADR 324).
  await page.goto('/#movimientos');
  await page.waitForSelector('#sec-movimientos.active', { timeout: 10_000 });
  await hacer(page, 'registrar-abrir-hoja');
  await expect(page.locator('#modal-anotar[data-open]')).toHaveCount(1);
  await expect(page.locator('#anotar-titulo')).toHaveText('¿Qué anotamos?');
}

const contar = (page, texto) => page.fill('#anotar-texto', texto);
const pie = (page, nombre) => page.locator('#anotar-pie').getByRole('button', { name: nombre, exact: true });
const cerrada = page => expect(page.locator('#modal-anotar[data-open]')).toHaveCount(0);
const guardado = async (page, ver) => { await expect.poll(async () => ver(await leerEstado(page))).toBeTruthy(); return leerEstado(page); };

test.describe('Un gasto', () => {
  test('escrito como salga, se guarda en un toque y baja la cuenta', async ({ page }) => {
    await abrir(page);
    await contar(page, 'Almuerzo 22 mil con Nequi');
    const tarjeta = page.locator('#anotar-cuerpo .ano-tarjeta');
    await expect(tarjeta).toContainText('$22.000');
    await expect(tarjeta).toContainText('Almuerzo');
    await expect(page.locator('#anotar-cuerpo')).toContainText('En Nequi te quedan $320.500');
    await pie(page, 'Guardar gasto').click();
    await cerrada(page);
    const st = await guardado(page, s => s.gastos.length === 3);
    expect(st.gastos.find(g => g.nota === 'Almuerzo')).toMatchObject({ monto: 22000, categoria: 'Restaurantes', cuentaId: 'n', fecha: HOY });
    expect(st.cuentas.find(c => c.id === 'n').saldo).toBe(320500);
  });

  test('Deshacer lo quita y devuelve el dinero', async ({ page }) => {
    await abrir(page);
    await contar(page, 'Almuerzo 22 mil con Nequi');
    await pie(page, 'Guardar gasto').click();
    await page.getByRole('button', { name: 'Deshacer' }).first().click();
    const st = await guardado(page, s => s.gastos.length === 2);
    expect(st.cuentas.find(c => c.id === 'n').saldo).toBe(342500);
  });

  test('se corrige solo lo que está mal: la cuenta, el día y el valor', async ({ page }) => {
    await abrir(page);
    await contar(page, 'Almuerzo');
    await page.fill('#anotar-monto', '31000');
    await page.locator('#anotar-cuerpo [data-hoja="cuenta"]').click();
    await page.locator('#anotar-mini').getByRole('button', { name: /Bancolombia/ }).click();
    await page.locator('#anotar-cuerpo [data-hoja="fecha"]').click();
    await page.locator('#anotar-mini').getByRole('button', { name: 'Ayer', exact: true }).click();
    await pie(page, 'Guardar gasto').click();
    await cerrada(page);
    const st = await guardado(page, s => s.gastos.length === 3);
    expect(st.gastos.find(g => g.nota === 'Almuerzo')).toMatchObject({ monto: 31000, cuentaId: 'b', fecha: '2026-12-21' });
  });

  test('lo que más se anota queda lleno con un toque', async ({ page }) => {
    await abrir(page);
    await page.locator('.ano-seguido', { hasText: 'Taxi' }).click();
    await pie(page, 'Guardar gasto').click();
    await guardado(page, s => s.gastos.filter(g => g.nota === 'Taxi' && g.monto === 16800).length === 3);
  });

  test('si la cuenta no alcanza no deja guardar en negativo: ofrece la que sí', async ({ page }) => {
    await abrir(page);
    await contar(page, 'Zapatos 380 mil con Nequi');
    await expect(page.locator('#anotar-cuerpo')).toContainText('En Nequi tienes $342.500');
    await pie(page, 'Usar Bancolombia').click();
    await pie(page, 'Guardar gasto').click();
    const st = await guardado(page, s => s.gastos.length === 3);
    expect(st.gastos.find(g => g.nota === 'Zapatos').cuentaId).toBe('b');
    expect(st.cuentas.find(c => c.id === 'n').saldo).toBe(342500);
  });

  test('avisa si ya está anotado hoy', async ({ page }) => {
    await abrir(page, { gastos: [gasto('h', 'Taxi', 16800, HOY)] });
    await contar(page, 'Taxi 16.800');
    await expect(page.locator('#anotar-cuerpo .ano-aviso')).toBeVisible();
    await expect(pie(page, 'Guardar gasto')).toHaveCount(0);
  });

  test('varios en una frase se guardan juntos', async ({ page }) => {
    await abrir(page);
    await contar(page, 'Almuerzo 22 mil y taxi 16.800 y mercado 186 mil con Bancolombia');
    await expect(page.locator('#anotar-cuerpo')).toContainText('$224.800');
    await pie(page, 'Guardar los 3').click();
    await guardado(page, s => s.gastos.length === 5);
  });

  test('dicho en voz alta: se oye, se entiende y se guarda', async ({ page }) => {
    await page.addInitScript(() => {
      window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { window.__escucha = this; } stop() {} abort() {} };
    });
    await abrir(page);
    await page.locator('#anotar-caja-pie').getByRole('button', { name: 'Hablar', exact: true }).click();
    await expect(page.locator('#anotar-arriba')).toContainText('Puedes decir');
    expect(await page.evaluate(() => Boolean(window.__escucha))).toBe(false);
    await expect(page.locator('#anotar-pie button')).toHaveText(['Empezar a hablar']);
    await page.locator('#modal-anotar').getByRole('button', { name: 'Volver' }).click();
    await expect(page.locator('#anotar-atras')).toBeHidden();
    await page.locator('#anotar-caja-pie').getByRole('button', { name: 'Hablar', exact: true }).click();
    await page.locator('#modal-anotar').getByRole('button', { name: 'Empezar a hablar' }).click();
    await page.waitForFunction(() => window.__escucha);
    await page.evaluate(() => window.__escucha.onresult({ results: [[{ transcript: 'gasté 25 mil en el almuerzo' }]] }));
    await expect(page.locator('#modal-anotar')).toContainText('gasté 25 mil en el almuerzo');
    await page.locator('#modal-anotar [data-action="anotar-listo"]').click();
    await pie(page, 'Guardar gasto').click();
    await guardado(page, s => s.gastos.some(g => g.monto === 25000 && g.categoria === 'Restaurantes'));
  });
});

test.describe('Lo demás que se le puede contar', () => {
  test('un ingreso a un banco que no se tiene agrega la cuenta al guardar', async ({ page }) => {
    await abrir(page);
    await contar(page, 'me llegaron 500 mil a Lulo');
    await expect(page.locator('#anotar-cuerpo')).toContainText('No tienes la cuenta Lulo Bank');
    await pie(page, 'Guardar y agregar cuenta').click();
    const st = await guardado(page, s => s.cuentas.length === 3);
    expect(st.cuentas.at(-1)).toMatchObject({ banco: 'Lulo Bank', saldo: 500000 });
    expect(st.ingresosPuntuales).toHaveLength(1);
  });

  test('un ingreso se ve antes de guardar: lo que queda después de los pagos', async ({ page }) => {
    await abrir(page, { compromisos: [{ id: 'f', tipo: 'fijo', descripcion: 'Arriendo', monto: 1350000, frecuencia: 'Mensual', diaPago: 26, activo: true, fechaCreacion: '2026-12-10' }] });
    await contar(page, 'Me llegó la prima, 2 millones');
    await expect(page.locator('.ano-queda__pagos')).toContainText('$1.350.000');
    await expect(page.locator('.ano-queda__gastar')).toContainText('$3.862.500');
  });

  test('un pago que ya está en Fijos lo marca y no crea un gasto aparte (ADR 277 D6)', async ({ page }) => {
    await abrir(page, { compromisos: [{ id: 'f', tipo: 'fijo', descripcion: 'Luz', categoria: 'Servicios públicos', monto: 90000, frecuencia: 'Mensual', diaPago: 20, activo: true, fechaCreacion: '2026-12-10' }] });
    await contar(page, 'ya pagué la luz, 92 mil');
    await expect(page.locator('#anotar-cuerpo')).toContainText('Pago fijo que ya tienes');
    // Con dos cuentas y sin decir cuál, pregunta: no adivina.
    await pie(page, 'Guardar pago').click();
    await expect(page.locator('#anotar-mini [aria-pressed="true"]')).toHaveCount(0);
    await page.locator('#anotar-mini').getByRole('button', { name: /^Nequi/ }).click();
    if (await pie(page, 'Guardar pago').count()) await pie(page, 'Guardar pago').click();
    await cerrada(page);
    const st = await guardado(page, s => s.gastos.length === 3);
    expect(st.gastos.at(-1)).toMatchObject({ compromisoId: 'f', monto: 92000 });
  });

  test('un gasto en dólares, sin saber la tasa, pide cuánto cobraron en pesos y no se guarda antes', async ({ page }) => {
    await abrir(page);
    await contar(page, 'ChatGPT US$20 con Nequi');
    await expect(page.locator('#anotar-cuerpo')).toContainText('USD 20');
    await pie(page, 'Guardar gasto').click();
    await expect(page.locator('#anotar-monto')).toBeFocused();
    expect((await leerEstado(page)).gastos).toHaveLength(2);
    await page.fill('#anotar-monto', '84000');
    await pie(page, 'Guardar gasto').click();
    await guardado(page, s => s.gastos.some(g => g.monto === 84000 && g.cuentaId === 'n'));
    expect((await leerEstado(page)).gastos).toHaveLength(3);
  });

  test('un gasto en dólares se guarda con los pesos calculados y luego con lo que cobró el banco', async ({ page }) => {
    const USD = { tasa: 3500, fecha: HOY, fuente: 'BANREP', indirecta: false, consultada: `${HOY}T09:00:00Z` };
    await abrir(page, { config: { nivel: 'intermedio', cotizaciones: { tasas: { USD }, catalogo: null } } });
    await contar(page, 'Camisa 10 dólares con Nequi');
    await expect(page.locator('#anotar-cuerpo')).toContainText('Cerca de');
    await expect(page.locator('#anotar-cuerpo')).toContainText('USD 10, con el dólar a $3.500 de hoy');
    await pie(page, 'Guardar gasto').click();
    await cerrada(page);
    let st = await guardado(page, s => s.gastos.length === 3);
    expect(st.gastos.at(-1)).toMatchObject({ monto: 35_000, moneda: 'USD', montoOriginal: 10, tasaCambio: 3500, cobroEstimado: true });
    await cerrarFactura(page, 'USD 10');
    await page.goto('/#gast');
    await page.locator(`#sec-gast [data-id="${st.gastos.at(-1).id}"]:visible`).first().click();
    await aCorregir(page);
    await page.getByRole('button', { name: 'Poner lo que cobró el banco' }).click();
    await page.fill('#cobro-monto', '36400');
    await page.locator('[data-action="cobro-listo"]').click();
    st = await guardado(page, s => s.gastos.at(-1).monto === 36_400);
    expect(st.gastos.at(-1)).toMatchObject({ moneda: 'USD', montoOriginal: 10, montoEstimado: 35_000, cobroEstimado: null });
    expect(st.cuentas.find(c => c.id === 'n').saldo).toBe(306_100);
    await expect(page.getByRole('dialog')).toContainText('$3.640');
  });

  test('el mensaje del banco en dólares, sin saber la tasa, también pide los pesos', async ({ page }) => {
    await abrir(page);
    await contar(page, 'Bancolombia: Compraste USD20,00 en OPENAI con tu T.Cred *1234, el 21/12/2026 a las 20:14. Si tienes dudas, comunicate.');
    await expect(page.locator('#anotar-cuerpo')).toContainText('USD 20');
    await expect(page.locator('#anotar-monto')).toBeVisible();
  });

  test('una meta pasa llena a su formulario (ADR 288)', async ({ page }) => {
    await abrir(page);
    await contar(page, 'Un viaje, 3 millones para junio');
    await pie(page, 'Revisar y guardar').click();
    await expect(page.locator('#modal-mano[data-open]')).toHaveCount(1);
    await expect(page.locator('#mano-nombre')).toHaveValue('Viaje');
    await expect(page.locator('#mano-monto')).toHaveValue('3.000.000');
  });

  test('el mensaje del banco se reconoce al pegarlo', async ({ page }) => {
    await abrir(page);
    await contar(page, 'Bancolombia: Compraste $46.000,00 en RAPPI COLOMBIA con tu T.Deb *1234, el 21/12/2026 a las 20:14');
    await expect(page.locator('#modal-anotar')).toContainText('Mensaje de Bancolombia');
    await pie(page, 'Guardar gasto').click();
    await guardado(page, s => s.gastos.some(g => g.monto === 46000 && g.cuentaId === 'b' && g.fecha === '2026-12-21'));
  });

  test('una pregunta lleva a donde se responde', async ({ page }) => {
    await abrir(page);
    await contar(page, 'cuánto he gastado en comida?');
    await pie(page, 'Abrir Análisis').click();
    await page.waitForSelector('#sec-analisis.active');
  });
});

test.describe('La factura', () => {
  test('la primera vez dice a dónde va la foto; el PDF llena el gasto y queda guardado con él', async ({ page, browser }) => {
    const ctx = await browser.newContext();
    const hoja = await ctx.newPage();
    await hoja.setContent(['SUPERMERCADO DE PRUEBA S.A.S', 'NIT 900.123.456-7', 'FACTURA ELECTRONICA DE VENTA', 'No. FE-12345', 'Fecha: 15/12/2026  Hora: 18:42', 'ARROZ 1KG 33.100', 'TOTAL A PAGAR $33.100'].map(x => `<div>${x}</div>`).join(''));
    const pdf = await hoja.pdf({ width: '90mm', height: '170mm' });
    await ctx.close();

    await abrir(page);
    await page.locator('#anotar-caja-pie').getByRole('button', { name: 'Foto o archivo' }).click();
    const mini = page.locator('#anotar-mini');
    await expect(mini).toContainText('Antes de la primera foto');
    await expect(mini).toContainText('Si no tienes internet, la lee tu celular');
    await mini.getByRole('button', { name: 'Entendido' }).click();
    await expect(mini.getByRole('button', { name: 'Tomar la foto' })).toBeVisible();
    await page.setInputFiles('#anotar-archivo', { name: 'factura.pdf', mimeType: 'application/pdf', buffer: pdf });
    await expect(page.locator('#anotar-titulo')).toHaveText('La factura', { timeout: 20_000 });
    await expect(page.locator('#anotar-cuerpo')).toContainText('$33.100');
    await pie(page, 'Guardar gasto').click();
    const st = await guardado(page, s => s.gastos.length === 3);
    const g = st.gastos.find(x => x.monto === 33100);
    expect(g).toMatchObject({ fecha: '2026-12-15', compra: { factura: 'FE-12345' } });
    expect(g.adjuntoId).toBeTruthy();
    expect(st.config.avisoFoto).toBeTruthy();
  });
});

test.describe('En cualquier celular', () => {
  for (const [ancho, letra] of [[320, 20.8], [360, 16], [430, 16]]) {
    test(`a ${ancho} px y letra de ${letra} px nada se sale ni queda chico`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 700 });
      await page.addInitScript(l => document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = `${l}px`; }), letra);
      await abrir(page);
      const mal = () => page.evaluate(() => {
        const raiz = document.querySelector('#modal-anotar');
        const lista = [...raiz.querySelectorAll('*')].filter(e => e.checkVisibility() && !e.closest('.sr-only, svg'));
        return [
          ...lista.filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > window.innerWidth + 0.5 || r.left < -0.5); }).map(e => `fuera ${e.className}`),
          ...lista.filter(e => e.matches('button, a')).filter((e) => { const r = e.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; }).map(e => `chico ${e.className}`),
        ];
      });
      expect(await mal()).toEqual([]);
      for (const texto of [
        'Mantenimiento de la motocicleta con cambio de llanta trasera, aceite, frenos y revisión completa por 1.480.000 con Bancolombia',
        'Zapatos 380 mil con Nequi', 'Me llegó la prima, 2 millones 100', 'Almuerzo',
      ]) {
        await contar(page, texto);
        await page.waitForTimeout(200);
        expect(await mal(), texto).toEqual([]);
      }
    });
  }

  test('en el computador, Registrar sigue siendo el de siempre', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await sembrar(page, estadoBase({ cuentas: CUENTAS }));
    await page.goto('/#dash');
    await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
    await page.locator('[data-action="registrar-segun-seccion"]:visible, [data-action="registrar-abrir-hoja"]:visible').first().click();
    await expect(page.locator('#modal-registrar[data-open]')).toHaveCount(1);
    await expect(page.locator('#modal-anotar[data-open]')).toHaveCount(0);
  });
});
