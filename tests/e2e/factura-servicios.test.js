/**
 * Una factura con varios servicios en el teléfono (ADR 278): repartirla o
 * guardarla como un solo pago, repartir un total y la foto compartida. En el +
 * de Fijos solo deja los valores (ADR 298): para pagarla se empieza en Día a día.
 */

import { test, expect } from '@playwright/test';
import { estadoBase, sembrar } from './helpers/estado.js';

const publico = (id, descripcion, monto) => ({ id, tipo: 'fijo', descripcion, categoria: 'Servicios públicos', monto, diaPago: 24, frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-12-01' });
const ESTADO = estadoBase({
  config: { nivel: 'intermedio', avisoFoto: '2026-12-01' },
  cuentas: [{ id: 'n', nombre: 'Nequi', tipo: 'Nequi', banco: 'Nequi', saldo: 342_500, activa: true }],
  compromisos: [publico('luz', 'Luz', 89_000), publico('agu', 'Agua', 61_000)], gastos: [],
});

test.use({ viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true });

const anotar = page => page.locator('#modal-anotar[data-open]');
const guardar = page => page.locator('[data-action="reparto-guardar"]');
const chica = page => page.locator('.mini-hoja:visible');

async function abrir(page, hash = 'gast') {
  await page.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await sembrar(page, ESTADO);
  await page.goto(`/#${hash}`);
  await page.locator('.nav-item--registrar').click();
  await expect(anotar(page)).toBeVisible();
}

async function leerFactura(page, browser, emision = '18/12/2026') {
  const papel = await browser.newPage();
  const filas = ['EPM Empresas Públicas de Medellín E.S.P.', 'Factura de servicios públicos', `Fecha de emisión: ${emision}`, 'Total Energía $92.400,00', 'Total Acueducto $41.000,00', 'Total Alcantarillado $20.000,00', 'Total Gas $38.000,00', 'Valor total a pagar $191.400', 'Pagar hasta el 02/01/2027'];
  await papel.setContent(`<body style="font:14px Arial">${filas.map(x => `<p>${x}</p>`).join('')}</body>`);
  const buffer = await papel.pdf({ width: '150mm', height: '170mm' });
  await papel.close();
  await page.setInputFiles('#anotar-archivo', { name: `epm-${emision.slice(0, 2)}.pdf`, mimeType: 'application/pdf', buffer });
  await expect(page.locator('#anotar-titulo')).toHaveText('La factura', { timeout: 30_000 });
}

async function guardado(page, listo) {
  let st;
  await expect.poll(async () => { st = await page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1'))); return listo(st); }).toBe(true);
  return st;
}
const bien = async (page) => {
  await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
  const fallas = await page.evaluate(async () => (await window.axe.run(document.querySelector('#modal-anotar'), { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] })).violations.map(v => v.id));
  expect(fallas).toEqual([]);
};

test('se reparte: la luz y el agua quedan pagadas, el gas se crea y sale una sola vez', async ({ page, browser }) => {
  await abrir(page);
  await leerFactura(page, browser);
  await expect(anotar(page)).toContainText('Factura leída');
  await expect(anotar(page)).toContainText('La luz y el agua ya están El gas lo puedes crear');
  await bien(page);
  await page.locator('[data-modo="repartir"]').click();
  await expect(anotar(page)).toContainText('Nequi queda en $151.100');
  await expect(anotar(page)).toContainText('La foto se guarda una vez y se ve en los 3 pagos');
  await bien(page);
  await guardar(page).click();
  await expect(page.locator('.fk-toast')).toContainText('Pagaste la luz, el agua y el gas');
  const st = await guardado(page, s => s.gastos.length === 3);
  expect(st.cuentas[0].saldo).toBe(151_100);
  expect(new Set(st.gastos.map(g => g.adjuntoId)).size).toBe(1);

  // La foto es la misma desde cualquiera de los tres.
  await page.goto('/#fijos');
  await page.locator('[data-action="fijo-ver"]', { hasText: 'Agua' }).click();
  await page.locator('#modal-fijo [data-hoja="foto"]').click();
  await expect(chica(page)).toContainText('Agua · este pago');
  await expect(chica(page)).toContainText('Es una sola foto para los 3 pagos');
  await page.locator('[data-action="fijo-quitar-factura"]').click();
  await guardado(page, s => s.gastos.every(g => !g.adjuntoId));
});

test('como un solo pago: EPM trae los tres, y la próxima vez no pregunta', async ({ page, browser }) => {
  await abrir(page);
  await leerFactura(page, browser);
  await page.locator('[data-modo="uno"]').click();
  await expect(anotar(page)).toContainText('La luz y el agua pasan a estar dentro de EPM Así no se suman dos veces');
  await guardar(page).click();
  await guardado(page, s => s.gastos.length === 1);
  await page.goto('/#fijos');
  await expect(page.locator('#sec-compromisos')).toContainText('Sigue EPM, el 22 de enero');
  await page.locator('[data-action="fijo-ver"]', { hasText: 'EPM' }).click();
  await expect(page.locator('#modal-fijo')).toContainText('Lo que trae');
  await page.locator('#modal-fijo [data-action="fijo-borrar"]').click();
  await expect(page.locator('#sec-compromisos')).toContainText('Luz');
});

test('en el + de Fijos deja los tres valores, sin pagar nada', async ({ page, browser }) => {
  await abrir(page, 'fijos');
  await leerFactura(page, browser);
  await expect(anotar(page)).toContainText('La luz y el agua ya están El gas lo puedes crear');
  await bien(page);
  await page.locator('[data-modo="repartir"]').click();
  await expect(anotar(page)).toContainText('Quedan sus valores en Fijos, sin pagar');
  await expect(anotar(page)).toContainText('Cuando los pagues, los marcas ahí');
  await expect(anotar(page)).not.toContainText('Nequi');
  await expect(guardar(page)).toHaveCount(0);
  await bien(page);
  await page.getByRole('button', { name: 'Guardar los valores' }).click();
  await expect(page.locator('.fk-toast')).toContainText('Guardaste los valores de EPM');
  const st = await guardado(page, s => s.compromisos.length === 3);
  expect([st.gastos.length, st.cuentas[0].saldo]).toEqual([0, 342_500]);
  expect(st.compromisos.map(c => c.monto)).toEqual([92_400, 61_000, 38_000]);
  // La foto es una sola y espera con los tres; al pagar uno, se va con él (ADR 312).
  const [foto] = new Set(st.compromisos.map(c => c.factura.adjuntoId));
  expect(st.compromisos.every(c => c.factura.adjuntoId === foto)).toBe(true);
  await page.locator('[data-action="fijo-ver"]', { hasText: 'Agua' }).click();
  await page.locator('#modal-fijo [data-hoja="foto"]').click();
  await expect(chica(page)).toContainText('Agua · este pago');
  await expect(chica(page)).toContainText('Es una sola foto para los 3 pagos');
  await page.keyboard.press('Escape');
  await page.locator('#modal-fijo [data-action="fijo-pagar"]').click();
  const pagada = await guardado(page, s => s.gastos.length === 1);
  expect([pagada.gastos[0].adjuntoId, pagada.gastos[0].cobro.de, pagada.compromisos[1].factura]).toEqual([foto, 'EPM', null]);
});

test('la misma factura leída otra vez no se suma', async ({ page, browser }) => {
  await abrir(page);
  await leerFactura(page, browser);
  await page.locator('[data-modo="repartir"]').click();
  await guardar(page).click();
  await guardado(page, s => s.gastos.length === 3);
  await page.locator('.nav-item--registrar').click();
  await leerFactura(page, browser);
  await expect(anotar(page)).toContainText('Esta factura ya está guardada');
  await expect(guardar(page)).toHaveCount(0);
});

test('un mensaje con solo el total: no guarda hasta repartir todo', async ({ page }) => {
  await abrir(page);
  await page.fill('#anotar-texto', 'Bancolombia: Pagaste $191.400,00 a EPM desde tu cuenta *4821, el 21/12/2026 a las 10:15');
  await expect(anotar(page)).toContainText('¿A cuáles corresponde?');
  await guardar(page).click();
  await expect(anotar(page)).toContainText('Todavía no: falta repartir $191.400');
  await page.getByRole('checkbox', { name: /Luz/ }).click();
  await page.locator('.rep-valor').click();
  await page.locator('#reparto-monto').fill('500000');
  await page.locator('[data-action="reparto-dato"]').click();
  await expect(chica(page)).toContainText('Es más de lo que falta. Máximo $191.400.');
  await page.locator('#reparto-monto').fill('92400');
  await page.locator('[data-action="reparto-dato"]').click();
  await page.getByRole('checkbox', { name: /Agua/ }).click();
  await expect(anotar(page)).toContainText('Falta repartir $38.000');
  await page.getByRole('button', { name: /Otro pago/ }).click();
  await page.locator('[data-action="reparto-hoja"][data-hoja="nuevo"]').click();
  await page.locator('[data-action="reparto-usar"]', { hasText: 'Gas' }).click();
  await expect(page.locator('#reparto-monto')).toHaveValue('38.000');
  await page.locator('[data-action="reparto-dato"]').click();
  await expect(anotar(page)).toContainText('$191.400 de $191.400');
  await bien(page);
  await guardar(page).click();
  const st = await guardado(page, s => s.gastos.length === 3);
  expect(st.gastos.map(g => g.monto)).toEqual([92_400, 61_000, 38_000]);
});

test('dicho con palabras, "los servicios" también se reparte', async ({ page }) => {
  await abrir(page);
  await page.fill('#anotar-texto', 'Ya pagué los servicios, 191 mil');
  await expect(anotar(page)).toContainText('¿A cuáles corresponde?');
  await expect(page.getByRole('checkbox')).toHaveCount(2);
});
