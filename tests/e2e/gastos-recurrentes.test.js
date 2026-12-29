/**
 * Un gasto del día a día o un pago fijo (ADR 279), en el teléfono: la
 * pregunta al anotar, la tarjeta de lo que ya se repitió, "Pasar a Fijos" en
 * el recibo y "Era solo esta vez" en el fijo. El saldo no se mueve en ninguna.
 */
import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';
import { cosa, ficha } from './helpers/inicio.js';
import { aLaPregunta, CUANTO, abrirLaCaja, aCorregir, cerrarFactura, llenarAMano, nombrar } from './helpers/registrar.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const CUENTA = { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 400_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' };
const gasto = (id, fecha, nota = 'Internet', x = {}) => ({ id, categoria: 'Entretenimiento', monto: 62_000, fecha, cuentaId: 'c1', nota, ...x });
const REPETIDO = [gasto('g1', '2026-10-22'), gasto('g2', '2026-11-22'), gasto('g3', '2026-12-22')];
const estado = (gastos = [], nivel = 'principiante', x = {}) => estadoBase({ cuentas: [CUENTA], gastos, config: { ultimaVersionVista: 9999, nivel }, ...x });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
});

async function abrir(page, datos, donde = 'gast') {
  await sembrar(page, datos);
  await page.goto(`/#${donde}`);
  await expect(page.locator(`#sec-${donde}.active`)).toBeVisible({ timeout: 10_000 });
}

async function anotar(page, texto) {
  await abrirLaCaja(page);
  await page.fill('#anotar-texto', texto);
}

const aviso = page => page.locator('.fk-toast').last();
const deshacer = page => aviso(page).getByRole('button', { name: 'Deshacer' }).click();
const guardado = async page => { const s = await leerEstado(page); return { saldo: s.cuentas[0].saldo, fijos: s.compromisos.length, gastos: s.gastos.length }; };

test.describe('Al anotar', () => {
  test('"Sí, cada mes" lo deja pagado en Fijos', async ({ page }) => {
    await abrir(page, estado());
    await anotar(page, 'Netflix 44.900');
    const pregunta = page.locator('.ano-cada');
    await expect(pregunta).toContainText('¿Lo pagas cada mes?');
    await expect(pregunta).toContainText('Fijo es lo que vuelve con fecha');
    await pregunta.getByRole('button', { name: 'Sí, cada mes' }).click();
    await expect(page.locator('#anotar-titulo')).toHaveText('Tu pago fijo');
    await expect(page.locator('#anotar-cuerpo')).toContainText('Cada mes, el 22');
    await expect(page.locator('#anotar-cuerpo')).toContainText('Queda pagado en Fijos. No se suma en Día a día.');
    await page.getByRole('button', { name: 'Guardar pago fijo' }).click();
    await expect.poll(() => guardado(page)).toEqual({ saldo: 355_100, fijos: 1, gastos: 1 });
    const s = await leerEstado(page);
    expect(s.gastos[0].compromisoId).toBe(s.compromisos[0].id);
    expect(s.config.fijoExplicado).toBe(true);
  });

  test('se arrepiente del "Sí", lo guarda como gasto y no se le pregunta otra vez', async ({ page }) => {
    await abrir(page, estado([], 'intermedio'));
    await anotar(page, 'Netflix 44.900');
    await expect(page.locator('.ano-cada')).not.toContainText('Fijo es lo que vuelve');
    await page.getByRole('button', { name: 'Sí, cada mes' }).click();
    await page.getByRole('button', { name: 'No, solo esta vez' }).click();
    await expect(page.locator('#anotar-titulo')).toHaveText('Tu gasto');
    await page.getByRole('button', { name: 'Guardar gasto' }).click();
    await expect.poll(() => guardado(page)).toEqual({ saldo: 355_100, fijos: 0, gastos: 1 });
    await cerrarFactura(page, 'Netflix');
    await anotar(page, 'netflix 50.000');
    await expect(page.locator('#anotar-titulo')).toHaveText('Tu gasto');
    await expect(page.locator('.ano-cada')).toHaveCount(0);
  });

  test('sin responder se guarda, y no pregunta por la gasolina ni en Avanzado', async ({ page }) => {
    await abrir(page, estado());
    await anotar(page, 'Gasolina 80 mil');
    await expect(page.locator('#anotar-titulo')).toHaveText('Tu gasto');
    await expect(page.locator('.ano-cada')).toHaveCount(0);
    await page.fill('#anotar-texto', 'Netflix 44.900');
    await expect(page.locator('.ano-cada')).toBeVisible();
    await page.getByRole('button', { name: 'Guardar gasto' }).click();
    await expect.poll(() => guardado(page)).toEqual({ saldo: 355_100, fijos: 0, gastos: 1 });

    await abrir(page, estado([], 'avanzado'));
    await page.reload();
    await anotar(page, 'Netflix 44.900');
    await expect(page.locator('#anotar-titulo')).toHaveText('Tu gasto');
    await expect(page.locator('.ano-cada')).toHaveCount(0);
  });
});

test.describe('Lo que ya se repitió, en Inicio (ADR 284)', () => {
  const repetido = page => cosa(page, 'repetido:');
  const enInicio = async (page, grupo = 'consejos') => {
    await page.evaluate(() => { location.hash = '#dash'; });
    await expect(page.locator('#sec-dash.active')).toBeVisible();
    if (grupo) await ficha(page, grupo).click();
  };

  test('"Pasar a Fijos" mueve el pago de este mes; los de antes se quedan', async ({ page }) => {
    await abrir(page, estado(REPETIDO));
    await enInicio(page);
    const tarjeta = repetido(page);
    await expect(tarjeta).toContainText('Internet se repite hace 3 meses. ¿Es un pago fijo?');
    await expect(tarjeta.locator('.gru-cosa__monto')).toHaveText('$62.000');
    await tarjeta.getByRole('button', { name: 'Pasar a Fijos' }).click();
    await expect(aviso(page)).toContainText('Sale de Día a día y queda pagado en Fijos. Tu cuenta no cambia.');
    await expect(tarjeta).toHaveCount(0);
    await expect.poll(async () => (await leerEstado(page)).gastos.map(g => Boolean(g.compromisoId))).toEqual([false, false, true]);
    expect(await guardado(page)).toEqual({ saldo: 400_000, fijos: 1, gastos: 3 });
    await deshacer(page);
    await expect(tarjeta).toBeVisible();
    await expect.poll(() => guardado(page)).toEqual({ saldo: 400_000, fijos: 0, gastos: 3 });
    expect((await leerEstado(page)).gastos[2]).toMatchObject({ categoria: 'Entretenimiento', nota: 'Internet' });
  });

  test('si este mes falta por pagar, crea el fijo sin tocar los gastos', async ({ page }) => {
    await abrir(page, estado(['09', '10', '11'].map((m, i) => gasto(`g${i}`, `2026-${m}-26`)), 'intermedio'));
    await enInicio(page);
    await repetido(page).getByRole('button', { name: 'Pasar a Fijos' }).click();
    await expect(aviso(page)).toContainText('Toca el 26 de diciembre. Lo que ya pagaste no cambia.');
    await expect.poll(async () => (await leerEstado(page)).gastos.some(g => g.compromisoId)).toBe(false);
    await expect.poll(async () => (await guardado(page)).fijos).toBe(1);
  });

  test('"No" no vuelve a salir, ni al anotarlo; en Avanzado no sale', async ({ page }) => {
    await abrir(page, estado(REPETIDO));
    await expect(page.locator('#sec-gast')).not.toContainText('¿Es un pago fijo?');
    await enInicio(page);
    await repetido(page).getByRole('button', { name: /^No, / }).click();
    await expect(aviso(page)).toContainText('Listo, sigue en Día a día');
    await expect(repetido(page)).toHaveCount(0);
    await expect.poll(async () => (await leerEstado(page)).config.recurrentesDescartados?.length).toBe(1);
    // ADR 293: el + de Inicio es "Apunte rápido"; tampoco lo vuelve a preguntar.
    await page.locator('[data-action="registrar-segun-seccion"][data-modal]:visible').click();
    const rapido = page.locator('#modal-mano[data-open]');
    await llenarAMano(page);
    await aLaPregunta(page, CUANTO);
    for (const t of ['6', '2', '000']) await rapido.locator(`#mano-teclas [data-tecla="${t}"]`).click();
    await nombrar(page, 'Gimnasio');
    await expect(rapido).toContainText('¿Lo pagas cada mes?');
    await nombrar(page, 'Internet');
    await expect(rapido).not.toContainText('¿Lo pagas cada mes?');
    await rapido.locator('[data-action="modal-close"]').first().click();
    await page.goto('/#movimientos');
    await anotar(page, 'Internet 62 mil');
    await expect(page.locator('#anotar-titulo')).toHaveText('Tu gasto');
    await expect(page.locator('.ano-cada')).toHaveCount(0);

    await abrir(page, estado(REPETIDO, 'avanzado'));
    await page.reload();
    await expect(page.locator('.dia-cabeza')).toBeVisible();
    await enInicio(page, null);
    await expect(repetido(page)).toHaveCount(0);
  });
});

test.describe('De un lado al otro', () => {
  test('desde el recibo, corrigiendo el valor y el día; y "Era solo esta vez" lo devuelve', async ({ page }) => {
    await abrir(page, estado([gasto('g1', '2026-12-22', 'Internet', { categoria: 'Tecnología' })], 'avanzado'));
    await page.locator('[data-action="dia-gasto"]:visible, .dia-gasto:visible').first().click();
    await aCorregir(page);
    await page.getByRole('button', { name: 'Pasar a Fijos' }).click();
    const hoja = page.locator('#modal-dia');
    await expect(hoja).toContainText('Baja a $0');
    await expect(hoja).toContainText('En Nequi sigues con $400.000.');
    await hoja.getByRole('button', { name: 'Corregir el valor o el nombre' }).click();
    await page.fill('#pasar-monto', '65000');
    await page.locator('[data-action="pasar-corregido"]').click();
    await expect(hoja).toContainText('Este mes quedan los $62.000 que pagaste. El valor nuevo va desde enero.');
    await hoja.locator('[data-hoja="cuando"]').click();
    await page.getByRole('button', { name: 'Día 20' }).click();
    await expect(hoja).toContainText('Vuelve el 20 de enero.');
    await page.locator('[data-action="pasar-cuando-listo"]').click();
    await expect(hoja).toContainText('Cada mes, el 20');
    await hoja.getByRole('button', { name: 'Pasarlo' }).click();
    await expect.poll(() => guardado(page)).toEqual({ saldo: 400_000, fijos: 1, gastos: 1 });
    const s = await leerEstado(page);
    expect(s.compromisos[0]).toMatchObject({ monto: 65_000, diaPago: 20, fechaInicio: '2026-12-20' });
    expect(s.gastos[0]).toMatchObject({ monto: 62_000, compromisoId: s.compromisos[0].id, categoria: 'Gastos fijos' });

    await page.goto('/#compromisos');
    await page.locator('[data-action="fijo-ver"]:visible').first().click();
    await expect(page.locator('#modal-fijo')).toContainText('Todavía no lo he pagado');
    await page.getByRole('button', { name: 'Era solo esta vez' }).click();
    await expect(aviso(page)).toContainText('Sale de Fijos y queda en Día a día. Tu cuenta no cambia.');
    await expect.poll(() => guardado(page)).toEqual({ saldo: 400_000, fijos: 0, gastos: 1 });
    expect((await leerEstado(page)).gastos[0]).toMatchObject({ categoria: 'Tecnología', nota: 'Internet', compromisoId: null });
    await deshacer(page);
    await expect.poll(() => guardado(page)).toEqual({ saldo: 400_000, fijos: 1, gastos: 1 });
  });

  test('si ese fijo ya existe y falta por pagar, el gasto queda como su pago', async ({ page }) => {
    const compromisos = [{ id: 'f1', tipo: 'fijo', descripcion: 'Internet', monto: 62_000, frecuencia: 'Mensual', diaPago: 26, activo: true, fechaCreacion: '2026-12-01' }];
    await abrir(page, estado([gasto('g1', '2026-12-22')], 'intermedio', { compromisos }));
    await page.locator('.dia-gasto:visible').first().click();
    await aCorregir(page);
    await page.getByRole('button', { name: 'Pasar a Fijos' }).click();
    await expect(page.locator('#modal-dia')).toContainText('Ya tienes el internet en Fijos. Este gasto queda como su pago.');
    await page.locator('#modal-dia').getByRole('button', { name: 'Pasarlo' }).click();
    await expect.poll(async () => (await leerEstado(page)).gastos[0].compromisoId).toBe('f1');
    await expect.poll(async () => (await guardado(page)).fijos).toBe(1);
  });
});
