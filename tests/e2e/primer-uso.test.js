/**
 * primer-uso.test.js - la primera vez en Finko, en el teléfono (ADR 271).
 *
 * Cubre en el navegador, desde un teléfono vacío:
 * - El camino entero: nombre, dónde está el dinero, Inicio con la cifra y el
 *   primer gasto.
 * - Lo que falta se dice al lado de su campo, y nada de lo escrito se pierde
 *   al cerrar a mitad de camino.
 * - "Lo hago después": Inicio ofrece los mismos lugares para tocar.
 * - Tino se ve de la cara a las manos en un Redmi Note 11 (ADR 343).
 * - Las dos pantallas y la llegada pasan axe, miden 44 px y no se salen, con
 *   letra grande, en claro y en oscuro.
 */

import { test, expect } from '@playwright/test';
import { estadoBase, leerEstado, sembrar } from './helpers/estado.js';

test.use({ viewport: { width: 393, height: 873 }, hasTouch: true });

const onb = (page) => page.locator('#onboarding');

/** La primera pantalla completa; termina en "Anota dónde está tu dinero". */
async function pasarNombre(page, nombre = 'Camila') {
  await page.goto('/');
  await page.locator('#onboarding-nombre').fill(nombre);
  await onb(page).locator('.pu-casilla__marca').click();
  await page.locator('#form-onboarding [type="submit"]').click();
  await expect(page.locator('#lugares-titulo')).toBeVisible();
  // Dos toques seguidos en el mismo sitio cuentan como uno (ADR 378 D2).
  await page.waitForTimeout(410);
}

/** La tecla grande: guarda lo escrito y vuelve a las tarjetas (ADR 411). */
const listo = (page) => page.locator('.bandeja--flotante .kp__accion').click();
const tarjeta = (page, id) => onb(page).locator(`.tl-tarjeta[data-tarjeta="${id}"]`);
const pestana = (page, cual) => onb(page).locator(`[data-action="lugar-${cual}"]`);

/** "Continuar", guardando antes lo que se esté escribiendo. */
async function continuar(page) {
  if (await page.locator('.bandeja--flotante .kp__accion').isVisible()) { await listo(page); await page.waitForTimeout(410); }
  await page.locator('#form-lugares [type="submit"]').click();
}

/** Abre un lugar desde "Ver todos", para escribir cuánto hay. */
async function abrirLugar(page, id) {
  await page.waitForTimeout(410);
  const logo = onb(page).locator(`.tl-todo[data-lugar="${id}"]`);
  if (!(await logo.isVisible())) { await pestana(page, 'todos').click(); await page.waitForTimeout(410); }
  await logo.click();
}

/** Escribe cuánto hay en un lugar y lo guarda. */
async function anotar(page, id, monto) {
  await abrirLugar(page, id);
  await page.locator('#lugar-monto').fill(String(monto));
  await listo(page);
}

/** Entra con lugares ya anotados. */
async function conLugares(page, lugares) {
  await sembrar(page, estadoBase({ onboardingCompleto: false, perfil: { nombre: 'Laura' }, config: { primerUso: { lugares, abierto: null } } }));
  await page.goto('/');
  await expect(page.locator('#lugares-suma')).toBeVisible();
}

test.describe('al abrir (ADR 392 D15)', () => {
  /** Abre con la app todavía sin arrancar, como en un celular lento, y dice si se ve Inicio. */
  async function abrirDespacio(page) {
    let soltar;
    const espera = new Promise((r) => { soltar = r; });
    await page.route('**/modules/ui/bootstrap.js', async (ruta) => { await espera; await ruta.continue(); });
    await page.goto('/', { waitUntil: 'commit' });
    await page.locator('#onboarding').waitFor({ state: 'attached' });
    const seVe = await page.locator('#app').evaluate((e) => getComputedStyle(e).visibility === 'visible');
    return { seVe, soltar };
  }
  const marca = (page) => page.evaluate(() => document.documentElement.dataset.llegada ?? null);

  test('quien llega por primera vez no alcanza a ver Inicio: ve el cielo y después a Tino', async ({ page }) => {
    const { seVe, soltar } = await abrirDespacio(page);
    expect(seVe).toBe(false);
    expect(await marca(page)).toBe('noche');
    soltar();
    await expect(page.locator('#onboarding-nombre')).toBeVisible();
    await expect.poll(() => marca(page)).toBe(null);
    await expect(page.locator('#app')).toHaveCSS('visibility', 'visible');
  });

  test('quien ya usa Finko entra directo a Inicio, sin el cielo', async ({ page }) => {
    await sembrar(page, estadoBase());
    const { seVe, soltar } = await abrirDespacio(page);
    expect(seVe).toBe(true);
    expect(await marca(page)).toBe(null);
    soltar();
    await expect(page.locator('#sec-dash')).toBeVisible();
    await expect(onb(page)).toBeHidden();
  });

  test('quien dijo su nombre y cerró vuelve a los lugares sin pasar por Inicio', async ({ page }) => {
    await pasarNombre(page);
    const { seVe, soltar } = await abrirDespacio(page);
    expect(seVe).toBe(false);
    soltar();
    await expect(page.locator('#lugares-titulo')).toBeVisible();
    await expect.poll(() => marca(page)).toBe(null);
  });
});

test.describe('primer uso (ADR 271)', () => {
  test('nombre, dónde está el dinero e Inicio con la cifra; luego el primer gasto', async ({ page }) => {
    await pasarNombre(page);
    // La del frente se toca, se voltea y ahí se escribe (ADR 411).
    await tarjeta(page, 'nequi').locator('.tl-cara').click();
    await expect(page.locator('#lugar-monto')).toBeFocused();
    for (const t of ['4', '2', '0', '000']) await page.locator(`.bandeja--flotante [data-tecla="${t}"]`).click();
    await expect(page.locator('#lugar-monto')).toHaveValue('420.000');
    await listo(page);
    await expect(tarjeta(page, 'nequi').locator('.tl-cuanto')).toHaveText('$420.000');
    await anotar(page, 'efectivo', 60_000);
    await expect(page.locator('#lugares-suma')).toHaveText('$480.000');
    await page.waitForTimeout(410);
    await continuar(page);

    await expect(page.locator('#onboarding[data-open]')).toHaveCount(0);
    await expect(page.locator('#sec-dash')).toHaveAttribute('data-llegada', 'empezar');
    await expect(page.locator('#sec-dash')).toContainText('$480.000');
    // Dónde está, con la misma figura de siempre (ADR 308 D3).
    await expect(page.locator('#saldo-partes .ini-parte')).toContainText(['Nequi', 'Efectivo']);
    await expect(page.locator('#panel-atencion-hoy')).toBeHidden();

    await expect.poll(async () => (await leerEstado(page)).cuentas.map(c => [c.nombre, c.saldo]))
      .toEqual([['Nequi', 420_000], ['Efectivo', 60_000]]);
    const { config } = await leerEstado(page);
    expect(config.nivel).toBe('principiante');
    expect(config.primerUso).toBeUndefined();

    await page.locator('#panel-primeros-pasos [data-forma="escribir"]').click();
    await expect(page.locator('.modal-overlay[data-open]').first()).toBeVisible();
  });

  test('"Otro lugar": primero el nombre y después cuánto hay; un nombre repetido lleva al que ya está (ADR 411)', async ({ page }) => {
    await pasarNombre(page);
    await abrirLugar(page, 'otro-nuevo');
    const nombre = page.locator('#lugar-nombre');
    const seguir = onb(page).locator('.tl-hace__boton');
    await expect(nombre).toBeFocused();
    await expect(seguir).toBeDisabled();
    await nombre.fill('   ');
    await expect(seguir).toBeDisabled();
    await nombre.fill('Cooperativa');
    await page.keyboard.press('Enter');
    await expect(page.locator('#lugares-titulo')).toHaveText('Cooperativa?');
    await page.locator('#lugar-monto').fill('250000');
    await listo(page);
    await expect(onb(page).locator('.tl-todo[data-lugar="otro"]')).toHaveAttribute('aria-label', 'Cooperativa, $250.000. Cambiar');

    await abrirLugar(page, 'otro-nuevo');
    await nombre.fill('cooperativa');
    await seguir.click();
    await expect(page.locator('#lugar-monto')).toHaveValue('250.000');
    await onb(page).locator('[data-action="lugar-nombrar"]').click();
    await nombre.fill('Mi tía');
    await page.keyboard.press('Enter');
    await expect(page.locator('#lugares-titulo')).toHaveText('Mi tía?');
    await listo(page);
    await expect(onb(page).locator('.tl-todo[data-anotado]')).toHaveCount(1);
  });

  test('las tarjetas se pasan con el dedo y con las flechas; la de al lado se acerca y no se abre (ADR 411)', async ({ page }) => {
    await pasarNombre(page);
    const frente = onb(page).locator('.tl-tarjeta[data-frente]');
    await expect(frente).toHaveAttribute('data-tarjeta', 'nequi');
    await page.mouse.move(200, 600);
    await page.mouse.down();
    await page.mouse.move(60, 604, { steps: 6 });
    await page.mouse.up();
    await expect(frente).not.toHaveAttribute('data-tarjeta', 'nequi');
    await expect(page.locator('#lugar-monto')).toHaveCount(0);
    await page.waitForTimeout(700); // termina de deslizarse
    await frente.locator('.tl-cara').focus();
    const antes = await frente.getAttribute('data-tarjeta');
    await page.keyboard.press('ArrowRight');
    await expect(frente).not.toHaveAttribute('data-tarjeta', antes);
    await expect(frente.locator('.tl-cara')).toBeFocused();
  });

  test('con el primer gasto, Inicio lo muestra y se toca para corregirlo', async ({ page }) => {
    // Recién anotado: a los 5 días saluda "Qué bueno verte" (ADR 295 D5).
    const d = new Date();
    const hoy = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    await sembrar(page, estadoBase({
      cuentas: [{ id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Billetera digital', saldo: 180_000, activa: true }],
      gastos: [{ id: 'g1', categoria: 'Restaurantes', nota: 'Almuerzo', monto: 20_000, fecha: hoy, cuentaId: 'c1' }],
    }));
    await page.goto('/#dash');
    const fila = page.locator('#panel-primeros-pasos [data-action="editar-gasto"]');
    await expect(fila).toContainText('Almuerzo');
    await expect(fila).toContainText('Desde Nequi');
    await fila.click();
    await expect(page.locator('#modal-gasto[data-open]')).toHaveCount(1);
  });

  test('dice qué falta junto a cada campo; 0 también es una respuesta', async ({ page }) => {
    await page.goto('/');
    await page.locator('#form-onboarding [type="submit"]').click();
    await expect(page.locator('#onboarding-falta-nombre')).toHaveText('Escribe tu nombre para seguir');
    await expect(page.locator('#onboarding-falta-casilla')).toBeVisible();
    await expect(page.locator('#onboarding-nombre')).toBeFocused();

    await pasarNombre(page);
    await expect(page.locator('#form-lugares [type="submit"]')).toHaveCount(0);
    await abrirLugar(page, 'daviplata');
    // Sin nada escrito, la tecla grande vuelve: en blanco no es $0.
    await expect(page.locator('.bandeja--flotante .kp__accion')).toHaveText('Volver');
    await page.locator('.bandeja--flotante [data-tecla="0"]').click();
    await expect(page.locator('#lugar-monto')).toHaveValue('0');
    await listo(page);
    await expect(page.locator('#lugares-suma')).toHaveText('$0');
    await page.waitForTimeout(410);
    await continuar(page);
    await expect(page.locator('#primeros-pasos-t')).toHaveText('Anota lo que te llegue');
  });

  test('quien cierra a mitad de camino vuelve a la segunda pantalla con lo escrito', async ({ page }) => {
    await pasarNombre(page);
    await abrirLugar(page, 'nequi');
    await page.locator('#lugar-monto').fill('150000');
    await expect.poll(async () => (await leerEstado(page)).config.primerUso?.lugares?.[0]?.monto).toBe(150_000);
    await page.reload();
    await expect(page.locator('#lugares-titulo')).toBeVisible();
    await expect(page.locator('#lugar-monto')).toHaveValue('150.000');
  });

  test('"Lo hago después": Inicio ofrece los lugares y el que se toca se abre', async ({ page }) => {
    await pasarNombre(page);
    await page.locator('#onboarding [data-action="onboarding-despues"]').click();
    await expect(page.locator('#sec-dash')).toHaveAttribute('data-llegada', 'lugares');
    await expect(page.locator('#hero-lugares .pu-globo')).toContainText('¡Hola, Camila!');
    await page.locator('#hero-lugares [data-lugar="bancolombia"]').click();
    await expect(page.locator('#onboarding[data-open] #lugar-monto')).toBeVisible();
    await page.locator('#lugar-monto').fill('90000');
    await continuar(page);
    await expect(page.locator('#sec-dash')).toHaveAttribute('data-llegada', 'empezar');
    await expect(page.locator('#sec-dash')).toContainText('$90.000');
  });

  test('los documentos se abren encima, se leen y al cerrar todo sigue como estaba (ADR 378 D1)', async ({ page }) => {
    await page.goto('/');
    await page.locator('#onboarding-nombre').fill('Camila');
    const encima = () => page.evaluate(() => document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2)?.closest('.modal-overlay')?.id);
    await onb(page).getByRole('button', { name: 'Leer lo que aceptas' }).click();
    for (const [id, titulo] of [['terminos-y-condiciones', 'Términos'], ['tratamiento-de-datos-personales', 'Tratamiento'], ['politica-de-privacidad', 'Política']]) {
      await onb(page).locator(`.pu-hoja--leer [data-doc="${id}"]`).click();
      await expect(page.locator('#modal-legal-title')).toContainText(titulo);
      await expect(page.locator('#modal-legal-body h1, #modal-legal-body h2, #modal-legal-body h3').first()).toBeVisible();
      await expect.poll(encima).toBe('modal-legal');
      if (id.startsWith('politica')) await page.keyboard.press('Escape');
      else await page.locator('#modal-legal [data-action="modal-close"]').click();
      await expect(page.locator('#modal-legal[data-open]')).toHaveCount(0);
      await expect.poll(encima).toBe('onboarding');
      // Con Escape también se cierra solo el documento (ADR 392 D5).
      await expect(onb(page).locator('.pu-hoja--leer')).toBeVisible();
    }
    await page.keyboard.press('Escape');
    await expect(onb(page).locator('.pu-hoja--leer')).toHaveCount(0);
    await expect(page.locator('#onboarding-acepto')).not.toBeChecked();
    await expect(page.locator('#onboarding-nombre')).toHaveValue('Camila');
  });

  test('con el celular acostado los tres documentos quedan a la vista, sin "Leer" (ADR 394 D22)', async ({ page }) => {
    await page.setViewportSize({ width: 780, height: 360 });
    await page.goto('/');
    const leer = onb(page).getByRole('button', { name: 'Leer lo que aceptas' });
    await expect(leer).toBeHidden();
    await expect(onb(page).locator('.pu-docs > button')).toHaveCount(3);
    // El paisaje termina redondo arriba y abajo, y la X del documento es la esquina de su ventana (D21 y D23).
    await expect(onb(page).locator('.pu-llegada')).toHaveCSS('border-top-right-radius', '28px');
    await onb(page).locator('.pu-docs [data-doc="politica-de-privacidad"]').click();
    await expect(page.locator('#modal-legal-title')).toContainText('Política');
    await expect(page.locator('#modal-legal .modal__close')).toHaveCSS('position', 'absolute');
    await page.keyboard.press('Escape');
    await expect(onb(page).locator('.pu-docs [data-doc="politica-de-privacidad"]')).toBeFocused();
    // Parado, o muy pequeño, sigue "Leer".
    await page.setViewportSize({ width: 393, height: 873 });
    await expect(leer).toBeVisible();
    await expect(onb(page).locator('.pu-docs')).toBeHidden();
  });

  test('un toque doble no abre lo que aparece debajo del dedo (ADR 378 D2)', async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 787 });
    await page.goto('/');
    await page.locator('#onboarding-nombre').fill('Camila');
    await onb(page).locator('.pu-casilla__marca').click();
    await page.locator('#form-onboarding [type="submit"]').dblclick();
    await expect(page.locator('#lugares-titulo')).toHaveText('Anota dónde está tu dinero');
    await pestana(page, 'todos').dblclick();
    await expect(onb(page).locator('.tl-todo').first()).toBeVisible();
    await page.waitForTimeout(410);
    await onb(page).locator('.tl-todo[data-lugar="efectivo"]').dblclick();
    await expect(page.locator('#lugar-monto')).toBeFocused();
    await expect(page.locator('#lugar-monto')).toHaveValue('');
  });

  test('con un lugar abierto, volver y el atrás llevan a las tarjetas, con lo escrito (ADR 378 D3)', async ({ page }) => {
    await pasarNombre(page);
    const volver = onb(page).locator('.pu__volver');
    const nequi = tarjeta(page, 'nequi').locator('.tl-cara');
    await nequi.click();
    await expect(volver).toHaveAttribute('aria-label', 'Volver a los lugares');
    await volver.click();
    await expect(page.locator('#lugares-titulo')).toHaveText('Anota dónde está tu dinero');
    await expect(volver).toHaveAttribute('aria-label', 'Volver a tu nombre');

    await page.waitForTimeout(410);
    await nequi.click();
    await page.locator('#lugar-monto').fill('-$ 420.000,00');
    await expect(page.locator('#lugar-monto')).toHaveValue('420.000,00');
    await page.keyboard.press('Escape'); // baja el teclado (ADR 387 D3)
    await expect(page.locator('.bandeja--flotante')).toHaveCount(0);
    await expect(onb(page).locator('.tl-hace__boton')).toHaveText('Listo');
    await page.keyboard.press('Escape');
    await expect(tarjeta(page, 'nequi').locator('.tl-cuanto')).toHaveText('$420.000');
    await page.keyboard.press('Escape');
    await expect(page.locator('#onboarding-nombre')).toHaveValue('Camila');
  });

  test('un número o un correo no pasan por nombre, y el nombre queda con mayúscula (ADR 382 D1 y D2)', async ({ page }) => {
    await page.goto('/');
    const nombre = page.locator('#onboarding-nombre');
    const seguir = page.locator('#form-onboarding [type="submit"]');
    await nombre.fill('3001234567');
    await expect(page.locator('#onboarding-saludo')).toHaveText('¡Hola! Soy Tino', { useInnerText: true });
    await onb(page).locator('.pu-casilla__marca').click();
    await seguir.click();
    await expect(page.locator('#onboarding-falta-nombre')).toHaveText('Es un número. Escribe tu nombre');
    await expect(nombre).toBeFocused();
    await expect(nombre).toHaveValue('3001234567');
    await nombre.fill('alguien@ejemplo.com');
    await expect(page.locator('#onboarding-falta-nombre')).toBeVisible();
    await seguir.click();
    await expect(page.locator('#onboarding-falta-nombre')).toHaveText('Es un correo. Escribe tu nombre');
    await nombre.fill('Bancolombia: Transferiste $50.000');
    await seguir.click();
    await expect(page.locator('#onboarding-falta-nombre')).toHaveText('Es un mensaje. Escribe solo tu nombre');
    await nombre.fill('maria de los angeles');
    await expect(page.locator('#onboarding-falta-nombre')).toHaveCount(0);
    await expect(page.locator('#onboarding-saludo')).toHaveText('¡Hola, Maria!');
    await seguir.click();
    await expect(onb(page).locator('.pu-globo')).toContainText('¡Mucho gusto, Maria!');
    await expect.poll(async () => (await leerEstado(page)).perfil.nombre).toBe('Maria de los Angeles');
  });

  test('"50 mil" toma sus ceros; con $50 pregunta una vez, con las dos respuestas iguales (ADR 382 D3 y D4)', async ({ page }) => {
    await pasarNombre(page);
    await abrirLugar(page, 'nequi');
    const monto = page.locator('#lugar-monto');
    await monto.pressSequentially('50 mil');
    await listo(page);
    await expect(page.locator('#lugares-suma')).toHaveText('$50.000');

    await abrirLugar(page, 'efectivo');
    await monto.fill('50');
    await listo(page);
    await expect(page.locator('#lugares-titulo')).toHaveText('¿Son $50 o $50.000?');
    await expect(page.locator('.bandeja--flotante')).toHaveCount(0);
    const teclas = await page.locator('#lugar-duda button').evaluateAll(bs => bs.map(b => b.getBoundingClientRect()).map(c => `${Math.round(c.width)} x ${Math.round(c.height)}`));
    expect(new Set(teclas).size).toBe(1);
    await page.locator('[data-action="lugar-son-mil"]').click();
    await expect(page.locator('#lugares-suma')).toHaveText('$100.000');

    // Quien sí tiene $350 lo dice una vez, y no se le vuelve a preguntar.
    await abrirLugar(page, 'daviplata');
    await monto.fill('350');
    await listo(page);
    await page.locator('[data-action="lugar-seguro"]').click();
    await abrirLugar(page, 'daviplata');
    await expect(monto).toHaveValue('350');
    await listo(page);
    await expect(page.locator('#lugar-duda')).toHaveCount(0);
    await page.waitForTimeout(410);
    await continuar(page);
    await expect(page.locator('#onboarding[data-open]')).toHaveCount(0);
    await expect.poll(async () => (await leerEstado(page)).cuentas.map(c => c.saldo)).toEqual([50_000, 50_000, 350]);
  });

  test('con el teclado de Finko se puede escribir 0, y el número que sigue lo reemplaza; dividir entre cero no deja guardar (ADR 382 D6)', async ({ page }) => {
    await pasarNombre(page);
    await tarjeta(page, 'nequi').locator('.tl-cara').click();
    const tecla = (t) => page.locator(`.bandeja--flotante [data-tecla="${t}"]`).click();
    await tecla('0');
    await expect(page.locator('#lugar-monto')).toHaveValue('0');
    await tecla('5');
    await expect(page.locator('#lugar-monto')).toHaveValue('5');
    await tecla('÷');
    await tecla('0');
    await expect(onb(page).locator('.tl-reverso .kp-cuenta')).toContainText('No se puede dividir entre cero');
    await listo(page);
    await expect(page.locator('#lugar-monto')).toBeVisible();
  });

  test('un valor enorme no se corta y pide revisarlo (ADR 382 D5)', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await pasarNombre(page);
    await abrirLugar(page, 'nequi');
    const monto = page.locator('#lugar-monto');
    await monto.fill('9999999999999999');
    await expect(monto).toHaveValue('999.999.999.999');
    expect(await monto.evaluate(c => c.scrollWidth - c.clientWidth)).toBeLessThanOrEqual(1);
    await listo(page);
    await expect(page.locator('#lugares-titulo')).toHaveText('Es un valor muy alto');
    await page.locator('[data-action="lugar-corregir"]').click();
    await expect(monto).toBeFocused();
    await monto.fill('999999');
    await listo(page);
    await expect(page.locator('#lugares-suma')).toHaveText('$999.999');
  });

  test('la hoja del código se cierra con el atrás y tocando afuera (ADR 378 D3)', async ({ page }) => {
    await page.goto('/');
    const abrir = onb(page).locator('[data-action="nube-codigo-nino"]');
    const hoja = page.locator('#form-nube-codigo-nino');
    await abrir.click();
    await expect(page.locator('#nube-codigo-nino')).toBeFocused();
    // Como en cada valor: el primer Escape baja las teclas y el segundo cierra (ADR 390).
    await page.keyboard.press('Escape');
    await expect(page.locator('.bandeja--flotante')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(hoja).toHaveCount(0);
    await expect(abrir).toBeFocused();
    await abrir.click();
    await page.locator('.pu-velo').click({ position: { x: 190, y: 30 } });
    await expect(hoja).toHaveCount(0);
    await expect(page.locator('#onboarding-nombre')).toBeVisible();
  });

  test('si cierra el código mientras entra, la ventana no vuelve a abrirse sola (ADR 385)', async ({ page }) => {
    let soltar;
    const espera = new Promise((r) => { soltar = r; });
    await page.route('**/rest/v1/rpc/canjear_codigo_nino', async (ruta) => { await espera; await ruta.abort(); });
    await page.goto('/');
    await onb(page).locator('[data-action="nube-codigo-nino"]').click();
    const pidio = page.waitForRequest('**/rest/v1/rpc/canjear_codigo_nino');
    const fallo = page.waitForEvent('requestfailed', (r) => r.url().includes('canjear_codigo_nino'));
    await page.locator('#nube-codigo-nino').fill('48271596');
    await page.locator('#form-nube-codigo-nino [type="submit"]').click();
    await pidio;
    await page.locator('.pu-hoja__cerrar').click();
    await page.locator('#onboarding-nombre').fill('Laura');
    soltar();
    await fallo;
    await page.waitForTimeout(200);
    await expect(page.locator('#form-nube-codigo-nino')).toHaveCount(0);
    await expect(page.locator('#onboarding-nombre')).toHaveValue('Laura');
  });

  test('volver es la punta de la pantalla: llega al borde y no tapa nada (ADR 385)', async ({ page }) => {
    await pasarNombre(page);
    const mide = () => page.evaluate(() => {
      const b = document.querySelector('#onboarding .pu__volver');
      const r = b.getBoundingClientRect();
      const choca = [...document.querySelectorAll('#onboarding .pu-globo > *, #onboarding .pu-cuadro')].some(e => {
        const t = document.createRange(); t.selectNodeContents(e);
        const q = e.matches('.pu-cuadro') ? e.getBoundingClientRect() : t.getBoundingClientRect();
        return q.width && q.left < r.right && q.right > r.left && q.top < r.bottom - 1 && q.bottom > r.top;
      });
      return { x: r.left, arriba: Math.abs(r.top) <= 2, color: getComputedStyle(b).backgroundImage !== 'none' || getComputedStyle(b).backgroundColor !== 'rgba(0, 0, 0, 0)', seToca: r.width >= 44 && r.height >= 44 && b.contains(document.elementFromPoint(3, 3)), choca };
    });
    const bien = { x: 0, arriba: true, color: true, seToca: true, choca: false };
    for (const [width, height] of [[393, 787], [430, 932], [360, 640], [780, 360]]) {
      await page.setViewportSize({ width, height });
      expect(await mide(), `saludo, ${width}`).toEqual(bien);
      await abrirLugar(page, 'nequi');
      await expect(page.locator('#lugar-monto')).toBeFocused();
      // Acostado, escribiendo, es la esquina del cuadro de la izquierda (ADR 411): se toca igual desde el borde.
      expect(await mide(), `Nequi, ${width}`).toEqual(width > height ? { ...bien, x: 12, arriba: false } : bien);
      await onb(page).locator('.pu__volver').click();
    }
  });

  test('el código de la familia se ve en ocho cuadros, y sin los ocho dice cuántos van (ADR 385)', async ({ page }) => {
    await page.goto('/');
    await onb(page).locator('[data-action="nube-codigo-nino"]').click();
    const campo = page.getByLabel('Son 8 números');
    const cuadros = page.locator('.pu-codigo__cuadros > span');
    await expect(campo).toBeFocused();
    // Las ocho casillas ya dicen cuántos son: la frase es solo para el lector de pantalla (ADR 394 D19).
    expect(await page.getByText('Son 8 números').evaluate(e => e.getBoundingClientRect().width)).toBe(1);
    await page.keyboard.type('4a82');
    await expect(cuadros).toHaveText(['4', '8', '2', '', '', '', '', '']);
    // Huecos, y el que sigue de otro color, sin línea dorada (ADR 394 D6).
    const pinta = i => cuadros.nth(i).evaluate(e => [getComputedStyle(e).backgroundImage, getComputedStyle(e).boxShadow]);
    const [escrito, sigue, vacio] = [await pinta(2), await pinta(3), await pinta(4)];
    expect(escrito).toEqual(vacio);
    expect(sigue[0]).not.toBe(vacio[0]);
    for (const [, sombra] of [sigue, vacio]) expect(sombra).toMatch(/^rgba\([^)]+\) 0px 5px 9px 0px inset/);
    await page.locator('#form-nube-codigo-nino [type="submit"]').click();
    await expect(page.locator('#nube-codigo-error')).toHaveText('Son 8, y escribiste 3');
    await page.keyboard.type('7');
    await expect(page.locator('#nube-codigo-error')).toHaveCount(0);
    await page.keyboard.press('Backspace');
    await page.keyboard.press('Backspace');
    await expect(cuadros).toHaveText(['4', '8', '', '', '', '', '', '']);
    await campo.fill('4827 1596');
    await expect(cuadros).toHaveText([...'48271596']);
    await page.keyboard.type('9');
    await expect(cuadros).toHaveText([...'48271596']);
    for (const [width, height, letra, columnas] of [[393, 787, 100, 8], [360, 640, 130, 4], [320, 568, 130, 4], [360, 740, 200, 4]]) {
      await page.setViewportSize({ width, height });
      await page.evaluate((l) => { document.documentElement.style.fontSize = `${l}%`; }, letra);
      const m = await page.evaluate(() => {
        const caja = document.querySelector('.pu-codigo__cuadros');
        const hoja = document.querySelector('.pu-hoja');
        return { columnas: [...caja.children].filter(e => e.offsetTop === caja.children[0].offsetTop).length, ancho: hoja.scrollWidth <= hoja.clientWidth, caben: [...caja.children].every(e => e.scrollWidth <= e.clientWidth) };
      });
      expect(m, `${width} al ${letra} %`).toEqual({ columnas, ancho: true, caben: true });
    }
  });

  test('escribiendo todo cabe sin deslizar: la cifra completa, y las teclas abajo sin pisarla (ADR 408 y 411)', async ({ page }) => {
    await pasarNombre(page, 'Laura');
    await abrirLugar(page, 'bancolombia');
    await page.locator('#lugar-monto').fill('999000000');
    await expect(page.locator('html[data-teclado="finko"]')).toHaveCount(1);
    for (const claro of [false, true]) {
      await page.evaluate((c) => document.body.classList.toggle('light-theme', c), claro);
      for (const [width, height, letra] of [[393, 873, 100], [360, 740, 100], [360, 640, 100], [320, 568, 130], [780, 360, 100], [568, 320, 100]]) {
        await page.setViewportSize({ width, height });
        await page.evaluate((l) => { document.documentElement.style.fontSize = `${l}%`; }, letra);
        const mide = () => page.evaluate(() => {
          const o = document.querySelector('#onboarding'), cifra = document.querySelector('#lugar-monto');
          const teclas = [...document.querySelectorAll('.bandeja--flotante .kp > button')].map(b => b.getBoundingClientRect());
          const valor = document.querySelector('[data-abierta] .tl-reverso').getBoundingClientRect();
          return {
            desliza: o.scrollHeight - o.clientHeight > 1 || o.scrollWidth > o.clientWidth,
            seTocan: teclas.length === 19 && teclas.every(c => c.width >= 44 && c.height >= 44 && c.bottom <= window.innerHeight + 0.5 && c.right <= window.innerWidth + 0.5),
            encima: teclas.some(c => c.top < valor.bottom && c.left < valor.right),
            cifra: cifra.scrollWidth <= cifra.clientWidth + 1,
          };
        });
        await expect.poll(mide, `${width} x ${height}, ${claro ? 'claro' : 'oscuro'}`).toEqual({ desliza: false, seTocan: true, encima: false, cifra: true });
      }
    }
  });

  test('borrar el valor y "Quitar" quita el lugar, y se puede deshacer; volver lo deja como estaba (ADR 411)', async ({ page }) => {
    await pasarNombre(page);
    await anotar(page, 'nequi', 420_000);
    await abrirLugar(page, 'nequi');
    await page.locator('#lugar-monto').fill('');
    await onb(page).locator('.pu__volver').click();
    await expect(page.locator('#lugares-suma')).toHaveText('$420.000');
    await abrirLugar(page, 'nequi');
    await page.locator('#lugar-monto').fill('');
    await expect(page.locator('.bandeja--flotante .kp__accion')).toHaveText('Quitar');
    await listo(page);
    await expect(page.locator('#lugares-suma')).toHaveCount(0);
    await page.getByRole('button', { name: 'Deshacer' }).click();
    await expect(page.locator('#lugares-suma')).toHaveText('$420.000');
  });

  test('el código se llena con las teclas de Finko, y "Entrar" se ve siempre (ADR 390)', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    for (const [width, height, letra] of [[393, 787, 100], [360, 640, 100], [320, 568, 130], [360, 740, 200], [740, 360, 100]]) {
      await page.setViewportSize({ width, height });
      await page.goto('/');
      await page.evaluate((l) => { document.documentElement.style.fontSize = `${l}%`; }, letra);
      await onb(page).locator('[data-action="nube-codigo-nino"]').click();
      const tecla = (t) => page.locator(`.bandeja--flotante [data-tecla="${t}"]`);
      const campo = page.locator('#nube-codigo-nino');
      await expect(page.locator('.bandeja--flotante .kp__k')).toHaveCount(12);
      // El aviso sale sin mover las casillas ni tapar el título. Con la letra al doble, se va "dónde está" y bajan.
      const donde = () => page.evaluate(() => ['.pu-codigo__cuadros', '.pu-hoja__cerrar'].map(s => Math.round(document.querySelector(s).getBoundingClientRect().top)));
      const [antes] = await donde();
      await page.locator('#form-nube-codigo-nino [type="submit"]').click();
      await expect(page.locator('#nube-codigo-error')).toHaveText('Escribe el código para entrar.');
      const [casillas, cerrar] = await donde();
      if (letra < 200) expect(casillas, `${width} x ${height}`).toBe(antes);
      expect(cerrar, `${width} x ${height}`).toBeGreaterThanOrEqual(0);
      // El azul es lo secundario: "Pegar" y "Borrar", iguales y distintos de los números (ADR 394 D20).
      const [pegar, borrar, cinco] = await Promise.all(['pegar', 'borrar', '5'].map(t => tecla(t).evaluate(e => getComputedStyle(e).backgroundImage)));
      expect([pegar, cinco]).toEqual([borrar, 'none']);
      expect(borrar).toContain('rgb(33, 58, 80)');
      // El cero de adelante cuenta, y el noveno número no entra.
      for (const t of '082715969') await tecla(t).click();
      await expect(campo).toHaveValue('08271596');
      await tecla('borrar').click();
      await expect(campo).toHaveValue('0827159');
      await page.evaluate(() => navigator.clipboard.writeText('Nos vemos a las 10'));
      await tecla('pegar').click();
      await expect(page.locator('#nube-codigo-error')).toContainText('No encontré el código');
      await expect(campo).toHaveValue('0827159');
      const m = await page.evaluate(() => {
        const r = (s) => document.querySelector(s).getBoundingClientRect();
        const [hoja, boton, teclas] = ['.pu-hoja', '.pu-hoja [type="submit"]', '.bandeja--flotante'].map(r);
        const libre = teclas.left > 0 ? window.innerHeight : teclas.top;
        return { arriba: hoja.top >= 0, entrar: boton.bottom <= libre + 1, junto: Math.abs(hoja.bottom + (teclas.left > 0 ? 0 : 8) - libre) <= 1 };
      });
      expect(m, `${width} x ${height} al ${letra} %`).toEqual({ arriba: true, entrar: true, junto: true });
      await page.evaluate(() => navigator.clipboard.writeText('Tu código es 4827-1596. Vence en 10 minutos'));
      await tecla('pegar').click();
      await expect(campo).toHaveValue('48271596');
      await expect(page.locator('#nube-codigo-error')).toHaveCount(0);
      // Al cerrar, se van también las teclas.
      await page.locator('.pu-hoja__cerrar').click();
      await expect(page.locator('.bandeja--flotante, #form-nube-codigo-nino')).toHaveCount(0);
      await expect(page.locator('html[data-teclado-hoja]')).toHaveCount(0);
    }
  });

  test('con todos los lugares anotados, el total, los logos y "Continuar" quedan completos; con más, la lista se desliza sola (ADR 411)', async ({ page }) => {
    const TODOS = ['nequi', 'bancolombia', 'daviplata', 'efectivo', 'davivienda', 'nu', 'bogota', 'scotiabank', 'lulo', 'avvillas', 'bbva', 'popular', 'occidente'].map(id => ({ id, monto: 99_000_000, nombre: '' }));
    const propios = ['otro', 'otro-2', 'otro-3', 'otro-4'].map((id, n) => ({ id, monto: 1_000, nombre: `Cooperativa del municipio número ${n}` }));
    for (const [width, height, letra, lugares] of [[320, 568, 100, TODOS], [360, 640, 130, TODOS], [393, 787, 100, [...TODOS, ...propios]], [667, 375, 100, TODOS], [844, 390, 100, TODOS]]) {
      await page.setViewportSize({ width, height });
      await conLugares(page, lugares);
      await page.addStyleTag({ content: `html { font-size: ${letra}% !important; }` });
      for (const cual of ['todos', 'lista']) {
        await pestana(page, cual).click();
        await page.waitForTimeout(410);
        const m = await onb(page).evaluate((r) => {
          const caja = (q) => r.querySelector(q).getBoundingClientRect();
          const [total, cambia, seguir, caja2] = ['.tl-total', '.tl-cambia', '[type="submit"]', '.tl-todos'].map(caja);
          const suma = r.querySelector('#lugares-suma');
          return {
            sobra: r.scrollHeight - r.clientHeight,
            total: suma.getBoundingClientRect().right <= cambia.left || total.bottom <= cambia.top,
            abajo: Math.round(seguir.bottom) === window.innerHeight,
            titulo: caja('.pu__titulo').bottom <= caja2.top + 1 || window.innerWidth > window.innerHeight,
            filas: [...r.querySelectorAll('.tl-todo, .tl-fila')].every(b => b.getBoundingClientRect().height >= 44 && b.getBoundingClientRect().width >= 44),
          };
        });
        expect(m, `${width} x ${height}, ${cual}`).toEqual({ sobra: 0, total: true, abajo: true, titulo: true, filas: true });
      }
    }
  });

  test('lo anotado se toca para corregirlo, y al terminar vuelve a la lista', async ({ page }) => {
    await conLugares(page, [{ id: 'nequi', monto: 250_000, nombre: '' }, { id: 'otro', monto: 5_000, nombre: '<b>Tía</b>' }]);
    await pestana(page, 'lista').click();
    await expect(onb(page).locator('.tl-fila__nombre')).toHaveText(['Nequi', '<b>Tía</b>']);
    await page.waitForTimeout(410);
    await onb(page).locator('.tl-fila').first().click();
    await page.locator('#lugar-monto').fill('300000');
    await listo(page);
    await expect(onb(page).locator('.tl-fila__monto').first()).toHaveText('$300.000');
    await expect(page.locator('#lugares-suma')).toHaveText('$305.000');
  });
});

for (const tema of ['light', 'dark']) {
  test.describe(`primer uso accesible, tema ${tema === 'dark' ? 'oscuro' : 'claro'}`, () => {
    test.use({ viewport: { width: 320, height: 640 }, colorScheme: tema });

    test('las dos pantallas y la llegada, a 320 con la letra al 130 %', async ({ page }) => {
      await page.addInitScript((t) => {
        localStorage.setItem('fk_theme', t);
        document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '20.8px'; });
      }, tema);
      const revisar = async (raiz) => {
        await page.waitForTimeout(250);
        await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
        const malos = await page.evaluate(async (r) => {
          const { violations } = await window.axe.run(r, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } });
          return violations.map(v => `${v.id}: ${v.nodes[0].target}`);
        }, raiz);
        malos.push(...await page.locator(raiz).evaluate((r) => [...r.querySelectorAll('button, .pu-casilla label')]
          .filter(b => b.offsetParent && !b.closest('.tl-tarjeta:not([data-frente])'))
          .map(b => [b, b.getBoundingClientRect()])
          .filter(([, c]) => c.height < 43.5 || c.width < 43.5 || c.right > window.innerWidth + 0.5)
          .map(([b, c]) => `${b.textContent.trim()}: ${Math.round(c.width)} x ${Math.round(c.height)}`)));
        expect(malos, malos.join('\n')).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      };
      await page.goto('/');
      await page.locator('#form-onboarding [type="submit"]').click();
      await revisar('#onboarding');
      await pasarNombre(page, 'María Fernanda de los Ángeles');
      await revisar('#onboarding');
      await abrirLugar(page, 'nequi');
      await revisar('#onboarding');
      await page.locator('#lugar-monto').fill('1234567890');
      await listo(page);
      // Un valor tan alto se pregunta primero (ADR 382 D5).
      await expect(page.locator('#lugar-duda')).toBeVisible();
      await revisar('#onboarding');
      await page.locator('[data-action="lugar-seguro"]').click();
      await expect(onb(page).locator('.tl-todo[data-anotado]')).toHaveCount(1);
      await revisar('#onboarding');
      await pestana(page, 'lista').click();
      await revisar('#onboarding');
      await continuar(page);
      await expect(page.locator('#sec-dash')).toHaveAttribute('data-llegada', 'empezar');
      await revisar('#panel-primeros-pasos');
      // Lo mismo para quien lo dejó para después (ADR 410).
      await page.evaluate(() => localStorage.removeItem('fk_v1'));
      await page.goto('/');
      await pasarNombre(page, 'María Fernanda de los Ángeles');
      await page.locator('#onboarding [data-action="onboarding-despues"]').click();
      await revisar('#hero-lugares');
    });
  });
}

// "Anota dónde está tu dinero" (ADR 411): la tarjeta del frente va completa, nada se desliza ni se pisa.
for (const [ancho, alto, letra] of [[320, 568, 100], [360, 640, 130], [360, 780, 100], [393, 660, 100], [393, 787, 200], [430, 932, 100], [820, 1180, 100], [780, 360, 100], [568, 320, 130]]) {
  test(`la tarjeta, la frase y "Lo hago después" caben completos, ${ancho} x ${alto} al ${letra} %`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    await pasarNombre(page);
    await page.addStyleTag({ content: `html { font-size: ${letra}% !important; }` });
    const medir = () => onb(page).evaluate((r) => {
      const caja = (q) => r.querySelector(q).getBoundingClientRect();
      const texto = (q) => { const t = document.createRange(); t.selectNodeContents(r.querySelector(q)); return t.getBoundingClientRect(); };
      const pisa = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
      const [volver, saludo, frase, franja, todos, frente] = [caja('.pu__volver'), texto('.pu-globo > b'), texto('.pu__titulo'), caja('.pu-despues'), caja('.tl-cambia'), caja('[data-frente] .tl-cara')];
      const [logo, nombre, cuanto] = ['.tl-logo', '.tl-nombre', '.tl-cuanto'].map((q) => texto(`[data-frente] ${q}`));
      return {
        sobra: Math.max(r.scrollHeight - r.clientHeight, r.scrollWidth - r.clientWidth),
        seTocan: todos.height >= 44 && franja.height >= 44,
        frente: frente.left >= 0 && frente.right <= window.innerWidth && frente.top >= 0 && frente.bottom <= window.innerHeight && !pisa(frente, todos) && !pisa(frente, franja),
        adentro: !pisa(logo, nombre) && !pisa(nombre, cuanto) && [nombre, cuanto].every((c) => c.left >= frente.left && c.right <= frente.right && c.bottom <= frente.bottom),
        pisa: pisa(volver, saludo) || pisa(volver, frase) || pisa(saludo, frase) || pisa(frase, frente) || pisa(todos, franja),
        abajo: [Math.round(window.innerWidth - franja.right), Math.round(window.innerHeight - franja.bottom)],
      };
    });
    await expect.poll(medir).toEqual({ sobra: 0, seTocan: true, frente: true, adentro: true, pisa: false, abajo: [0, 0] });
  });
}

test('el saludo de los lugares baja de tamaño con un nombre largo; si no cabe va sin él, y la frase no se mueve (ADR 409)', async ({ page }) => {
  const altura = {};
  for (const [nombre, dice] of [['Laura', '¡Mucho gusto, Laura!'], ['Maximiliano', '¡Mucho gusto, Maximiliano!'], ['W'.repeat(40), '¡Mucho gusto!'], ['<b>A</b>', '¡Mucho gusto, <b>A</b>!']]) {
    for (const [width, height] of [[320, 568], [393, 787], [568, 320]]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => localStorage.clear()).catch(() => {});
      await pasarNombre(page, nombre);
      const m = await onb(page).evaluate((r) => {
        const b = r.querySelector('.pu-globo > b'), t = document.createRange();
        t.selectNodeContents(b);
        const c = t.getBoundingClientRect(), m = r.querySelector('.pu-llegada').getBoundingClientRect();
        return { dice: b.textContent, cabe: c.left >= m.left + 11 && c.right <= m.right - 11, chica: parseFloat(getComputedStyle(b).fontSize) < 14, frase: Math.round(r.querySelector('.pu__titulo').getBoundingClientRect().top) };
      });
      expect(m, `${nombre.slice(0, 12)}, ${width}`).toMatchObject({ dice, cabe: true, chica: false });
      altura[width] ??= m.frase;
      expect(m.frase, `${nombre.slice(0, 12)}, ${width}`).toBe(altura[width]);
    }
  }
});

test('al girar el celular el nombre vuelve al saludo, y el aviso de un lugar quitado no tapa la frase a medias (ADR 409)', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await pasarNombre(page, 'Bartolomeoignacio');
  await expect(onb(page).locator('.pu-globo')).toHaveText('¡Mucho gusto!');
  await page.setViewportSize({ width: 393, height: 787 });
  await expect(onb(page).locator('.pu-globo')).toHaveText('¡Mucho gusto, Bartolomeoignacio!');
  await anotar(page, 'nequi', 5_000);
  await abrirLugar(page, 'nequi');
  await page.locator('#lugar-monto').fill('');
  await listo(page);
  await expect(page.locator('.fk-toast')).toBeVisible();
  await expect(page.locator('#lugares-titulo')).toHaveCSS('opacity', '0');
  await page.locator('.fk-toast__cerrar').click();
  await expect(page.locator('#lugares-titulo')).toHaveCSS('opacity', '1');
});

// Sin botones ovalados (ADR 405 D8): "Continuar" y las otras salidas van de borde a borde, y nada se desliza.
for (const [ancho, alto, letra] of [[393, 787, 100], [320, 568, 100], [360, 640, 130], [430, 932, 100]]) {
  test(`en el nombre, las franjas van de borde a borde y todo cabe, ${ancho} x ${alto} al ${letra} %`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    await page.goto('/');
    await page.addStyleTag({ content: `html { font-size: ${letra}% !important; }` });
    const medir = () => onb(page).evaluate((r) => {
      const [boton, salidas] = ['.pu-boton', '.pu__salidas'].map((q) => r.querySelector(q).getBoundingClientRect());
      return { ancho: [boton.left, boton.right, salidas.left, salidas.right].map(Math.round), junto: Math.round(salidas.top - boton.bottom), alPie: Math.round(window.innerHeight - salidas.bottom), sobra: r.scrollHeight - r.clientHeight };
    });
    await expect.poll(medir).toEqual({ ancho: [0, ancho, 0, ancho], junto: 0, alPie: 0, sobra: 0 });
  });
}

// Un nombre se lee completo, sea como sea (ADR 407 D3).
for (const [ancho, alto] of [[320, 568], [393, 787], [568, 320]]) {
  test(`un nombre larguísimo se lee completo y no se sale, ${ancho} x ${alto}`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    await page.goto('/');
    for (const nombre of ['Maximiliano Alexander Buenaventura de la Santísima Trinidad', 'W'.repeat(60), '<b>"Ana" & O’Neil</b>', 'Laura']) {
      await page.locator('#onboarding-nombre').fill(nombre);
      const m = await onb(page).evaluate((r) => {
        const [campo, saludo] = ['#onboarding-nombre', '#onboarding-saludo'].map((q) => r.querySelector(q));
        return { oculto: campo.scrollHeight > campo.clientHeight + 1 || campo.scrollWidth > campo.clientWidth + 1, chica: parseFloat(getComputedStyle(campo).fontSize) < 16, saludo: saludo.scrollWidth > saludo.clientWidth + 1 || saludo.scrollHeight > saludo.clientHeight + 1, sobra: r.scrollHeight - r.clientHeight };
      });
      expect(m, nombre.slice(0, 12)).toEqual({ oculto: false, chica: false, saludo: false, sobra: 0 });
    }
    await expect(page.locator('#onboarding-saludo')).toHaveText('¡Hola, Laura!');
  });
}

// Los teléfonos fijos donde Tino no se puede perder (ADR 343): 393 x 787 es lo
// que deja un Redmi Note 11 con los botones de Android a la vista.
test.describe('a Tino se le ven la cara y las manos (ADR 343)', () => {
  for (const [ancho, alto, letra] of [[393, 787, 100], [393, 787, 115], [393, 787, 130], [360, 640, 100], [360, 720, 115]]) {
    test(`${ancho} x ${alto}, con la letra al ${letra} %`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      // Va de fondo: el cuerpo llega al borde de lo de abajo y no toca las letras de arriba.
      const deCerca = (donde = '#onboarding', pose = 'tino-balcon-', alto = 0.947) => page.locator(donde).evaluate((raiz, [pose, alto]) => {
        const caja = (q) => raiz.querySelector(q).getBoundingClientRect();
        const capa = raiz.querySelector('.pu__tino > i'), e = getComputedStyle(capa, '::before');
        const arriba = capa.getBoundingClientRect().top + parseFloat(e.top);
        return e.backgroundImage.includes(pose) && parseFloat(e.width) >= 0.45 * window.innerWidth && ['.pu-globo', '.pu__titulo'].every((q) => caja(q).top > caja('.pu-cuadro').top || arriba >= caja(q).bottom - 1) && Math.abs(arriba + alto * parseFloat(e.width) - caja('.pu-cuadro').top) <= 3;
      }, [pose, alto]);
      await page.goto('/');
      await page.addStyleTag({ content: `html { font-size: ${letra}% !important; }` });
      await expect.poll(() => deCerca()).toBe(true);
      await page.locator('#onboarding-nombre').fill('Camila');
      await onb(page).locator('.pu-casilla__marca').click();
      await page.locator('#form-onboarding [type="submit"]').click();
      await expect(page.locator('#lugares-titulo')).toBeVisible();
      await page.locator('#onboarding [data-action="onboarding-despues"]').click();
      await expect(page.locator('#onboarding[data-open]')).toHaveCount(0);
      await expect.poll(() => deCerca('#hero-lugares', 'tino-donde-', 1.079)).toBe(true);
    });
  }
});

// En un celular pequeño Tino va grande o no sale, y nada se desliza (ADR 386).
for (const [ancho, alto, enElNombre] of [[360, 640, true], [393, 660, true], [320, 568, false]]) {
  test(`Tino sale grande o no sale, ${ancho} x ${alto}`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    await page.goto('/');
    const medir = () => onb(page).evaluate((r) => {
      const b = r.querySelector('.pu-globo > b').getBoundingClientRect();
      const atras = r.querySelector('.pu__volver')?.getBoundingClientRect();
      const capa = r.querySelector('.pu__tino > i');
      const tino = capa ? parseFloat(getComputedStyle(capa, '::before').width) : r.querySelector('.pu__tino img').getBoundingClientRect().width;
      return { tino: Math.round((100 * tino) / window.innerWidth), libre: !atras || b.left >= atras.right || b.top >= atras.bottom, sobra: r.scrollHeight - r.clientHeight };
    });
    const grande = async () => {
      await expect.poll(async () => (await medir()).tino).toBeGreaterThanOrEqual(50);
      expect(await medir()).toMatchObject({ libre: true, sobra: 0 });
    };
    if (enElNombre) {
      await grande();
      await expect(onb(page).getByText('Te ayudo con tu dinero')).toBeVisible();
    } else {
      await expect(onb(page).locator('.pu__tino')).toBeHidden();
      expect((await medir()).sobra).toBe(0);
    }
  });
}

// Inicio sin cuentas y lo primero que se anota (ADR 359): todo cabe sobre la barra, nada
// se desliza y al recargar mide igual.
for (const [ancho, alto, letra] of [[393, 787, 130], [360, 640, 100], [320, 568, 100], [780, 360, 100], [568, 320, 100]]) {
  test(`Inicio sin cuentas queda fijo y completo sobre la barra, ${ancho} x ${alto}`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    await page.addInitScript((l) => document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = `${l * 0.16}px`; }), letra);
    await pasarNombre(page, 'Bartolomeoignacio');
    await page.locator('#onboarding [data-action="onboarding-despues"]').click();
    const medir = async () => {
      await expect(page.locator('.ini-lugares .pu-sitio')).toHaveCount(6);
      return page.evaluate(() => {
        const s = document.getElementById('sec-dash'), caja = (q) => document.querySelector(q).getBoundingClientRect();
        return {
          desliza: Math.max(s.scrollHeight - s.clientHeight, document.documentElement.scrollHeight - window.innerHeight),
          aire: caja('.sidebar').top - caja('.ini-lugares .pu-sitio:last-child').bottom,
          sinFranja: caja('.ini-lugares .pu-cuadro').bottom > caja('.sidebar').top,
          tino: Math.round(caja('.ini-lugares .pu__tino').height),
          // Nada cortado: el saludo no toca el logo ni la inicial, y cada nombre cabe en su sitio.
          libre: (() => {
            const r = document.createRange(); r.selectNodeContents(document.querySelector('.ini-lugares .pu-globo > b'));
            const t = r.getBoundingClientRect(), pisa = (q) => { const c = caja(q); return t.left < c.right && t.right > c.left && t.top < c.bottom && t.bottom > c.top; };
            return !pisa('.perfil-inicio__marca') && !pisa('.perfil-inicio__avatar-btn') && [...document.querySelectorAll('.ini-lugares .pu-sitio')].every((s) => s.scrollWidth <= s.clientWidth && s.getBoundingClientRect().height >= 44);
          })(),
        };
      });
    };
    const primera = await medir();
    expect(primera).toMatchObject({ desliza: 0, sinFranja: true, libre: true });
    expect(primera.aire).toBeGreaterThanOrEqual(8);
    for (let i = 0; i < 3; i++) { await page.reload(); expect(await medir()).toEqual(primera); }

    // Al tocar un banco, el valor queda a la vista sobre el teclado.
    await page.locator('.ini-lugares [data-lugar="nequi"]').click();
    await expect(page.locator('html[data-teclado]')).toHaveCount(1);
    await expect(page.locator('#lugar-monto')).toBeInViewport({ ratio: 1 });
  });
}

// Nada se mueve detrás de la pregunta (ADR 346): deslizar o cerrar el teclado
// dejaba ver Inicio y la barra de abajo sin haber escrito el nombre.
test.describe('la pantalla del nombre queda fija (ADR 346)', () => {
  test.use({ viewport: { width: 393, height: 787 }, isMobile: true });

  test('al deslizar, con el teclado abierto, cerrándose o volviendo atrás no se ve la app', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#onboarding-nombre')).toBeVisible();
    const cdp = await page.context().newCDPSession(page);
    const deslizar = (desde, hasta) => cdp.send('Input.synthesizeScrollGesture', { x: 200, y: desde, yDistance: hasta - desde, speed: 1500 });
    const teclado = (alto) => page.evaluate((a) => {
      const raiz = document.documentElement;
      raiz.dataset.teclado = 'abierto';
      if (a) raiz.style.setProperty('--fk-vv-alto', `${a}px`); else raiz.style.removeProperty('--fk-vv-alto');
    }, alto);
    const quieta = async (paso) => {
      expect(await page.evaluate(() => ({
        corrida: window.scrollY,
        encima: [20, 400, 770].every((y) => document.elementFromPoint(360, y)?.closest('#onboarding')),
      })), paso).toEqual({ corrida: 0, encima: true });
    };
    await deslizar(700, 150); await quieta('deslizar hacia arriba');
    await deslizar(150, 700); await quieta('deslizar hacia abajo');
    await teclado(480); await deslizar(450, 100); await quieta('con el teclado');
    await teclado(null); await quieta('el teclado cerrándose');
    await page.evaluate(() => { delete document.documentElement.dataset.teclado; });
    await page.evaluate(() => { location.hash = 'mas'; });
    await expect(page.locator('#sec-mas')).toHaveClass(/active/);
    await quieta('al cambiar de sección por detrás');
    await page.goBack(); await quieta('al volver atrás');

    // Al entrar, Inicio se mueve como siempre.
    await page.locator('#onboarding-nombre').fill('Camila');
    await onb(page).locator('.pu-casilla__marca').click();
    await page.locator('#form-onboarding [type="submit"]').click();
    await page.locator('#onboarding [data-action="onboarding-despues"]').click();
    await expect(page.locator('#onboarding[data-open]')).toHaveCount(0);
    await expect(page.locator('html[data-primer-uso]')).toHaveCount(0);
  });

  test('con el teclado solo están el nombre y Continuar; la casilla sale después, y el aviso no agranda el campo (ADR 348)', async ({ page }) => {
    await page.goto('/');
    const casilla = onb(page).locator('.pu-casilla');
    const alto = () => onb(page).locator('.pu-nombre').evaluate((c) => c.offsetHeight);
    const continuar = page.locator('#form-onboarding [type="submit"]');
    const teclado = (abierto) => page.evaluate((si) => {
      const raiz = document.documentElement;
      if (si) { raiz.dataset.teclado = 'abierto'; raiz.style.setProperty('--fk-vv-alto', '440px'); raiz.style.setProperty('--fk-vv-arriba', '0px'); }
      else { delete raiz.dataset.teclado; raiz.style.removeProperty('--fk-vv-alto'); }
    }, abierto);
    await expect(casilla).toBeVisible();
    const antes = await alto();
    await continuar.click();
    await expect(page.locator('#onboarding-falta-nombre')).toBeVisible();
    // El aviso del nombre lleva el triángulo con sombrero (ADR 394 D8).
    await expect(onb(page).locator('#onboarding-falta-nombre use')).toHaveAttribute('href', '#i-aviso-sombrero');
    expect(await alto()).toBe(antes);

    await teclado(true);
    await expect(casilla).toHaveCSS('opacity', '0');
    await expect(continuar).toBeInViewport({ ratio: 1 });
    await page.locator('#onboarding-nombre').fill('Camila');
    await expect(page.locator('#onboarding-falta-nombre')).toHaveCount(0);
    expect(await alto()).toBe(antes);
    await continuar.click();
    await expect(page.locator('#onboarding-acepto')).toBeFocused();
    // El aviso sale desde el primer toque, con su mano, y sin la línea del foco (ADR 392 D12).
    await teclado(false);
    await expect(casilla).toHaveCSS('opacity', '1');
    await expect(page.locator('#onboarding-falta-casilla')).toHaveText('Toca aquí para aceptar los términos');
    const pieza = onb(page).locator('.pu-aceptar');
    await expect(pieza).toHaveCSS('outline-style', 'none');
    const mano = () => onb(page).locator('.pu-casilla__marca').evaluate((m) => getComputedStyle(m, '::before').backgroundImage);
    expect(await mano()).toContain('tino-mano.webp');
    await expect(onb(page).locator('[type="submit"]')).toHaveCSS('background-image', /^linear-gradient/);
    // Con un teclado de verdad, la línea vuelve.
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(pieza).toHaveCSS('outline-style', 'solid');
    const cuadro = () => onb(page).locator('.pu-cuadro').evaluate((c) => c.offsetHeight);
    const conAviso = await cuadro();

    // La pieza se toca en cualquier parte, y el aviso se va (D5).
    await onb(page).locator('.pu-aceptar').click({ position: { x: 200, y: 30 } });
    await expect(page.locator('#onboarding-acepto')).toBeChecked();
    await expect(page.locator('#onboarding-falta-casilla')).toHaveCount(0);
    await expect(onb(page).locator('.pu-aceptar')).toContainText('Acepto los términos y el tratamiento de mis datos');
    expect(await cuadro()).toBe(conAviso);
    expect(await mano()).toBe('none');
  });

  // El gesto de actualizar la página: Finko lo leía como "cerrar la hoja" y
  // entraba a Inicio sin nombre. El atrás hace lo mismo que Escape.
  test('bajar el dedo desde arriba, Escape o el atrás no la cierran; en los lugares, el atrás devuelve al nombre', async ({ page }) => {
    await page.goto('/');
    const nombre = page.locator('#onboarding[data-open] #onboarding-nombre');
    await expect(nombre).toBeVisible();
    const cdp = await page.context().newCDPSession(page);
    const bajar = async (x, desde) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: desde }] });
      for (let i = 1; i <= 10; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: desde + 45 * i }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(400);
    };
    for (const desde of [15, 80, 250]) { await bajar(200, desde); await expect(nombre, `desde ${desde}`).toBeVisible(); }
    await page.keyboard.press('Escape');
    await expect(nombre).toBeVisible();
    await page.reload();
    await expect(nombre).toBeVisible();

    await nombre.fill('Camila');
    await onb(page).locator('.pu-casilla__marca').click();
    await page.locator('#form-onboarding [type="submit"]').click();
    const pregunta = page.locator('#onboarding[data-open] #lugares-titulo');
    await expect(pregunta).toBeVisible();
    await bajar(200, 80);
    await expect(pregunta).toBeVisible();
    await pestana(page, 'todos').click();
    await expect(onb(page).locator('.tl-todo').first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(onb(page).locator('.tl-todo')).toHaveCount(0);
    await expect(pregunta).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(nombre).toHaveValue('Camila');
  });

  test('el campo mide lo mismo con un nombre corto o largo', async ({ page }) => {
    await page.goto('/');
    const campo = page.locator('#onboarding .pu-nombre');
    const alto = () => campo.evaluate((c) => c.offsetHeight);
    await expect(campo).toBeVisible();
    const vacio = await alto();
    for (const letra of [100, 115, 130]) {
      await page.addStyleTag({ content: `html { font-size: ${letra}% !important; }` });
      await page.locator('#onboarding-nombre').fill('');
      const base = letra === 100 ? vacio : await alto();
      for (const nombre of ['Ana', 'María Fernanda', 'María Fernanda del Carmen']) {
        await page.locator('#onboarding-nombre').fill(nombre);
        expect(await alto(), `${nombre} al ${letra} %`).toBe(base);
      }
    }
  });
});

test.describe('"¿Cómo te llamas?" con paisaje (ADR 392)', () => {
  test.use({ viewport: { width: 393, height: 787 }, colorScheme: 'light', timezoneId: 'America/Bogota' });
  for (const [celular, paisaje] of [['light', 'dia'], ['dark', 'noche']]) {
    test(`con el celular en ${celular} abre igual, a cualquier hora, con el paisaje de ${paisaje}, y cambia con él (ADR 399)`, async ({ page }) => {
      const claro = () => page.evaluate(() => document.body.classList.contains('light-theme'));
      await page.emulateMedia({ colorScheme: celular });
      for (const hora of ['06', '22']) {
        await page.clock.setFixedTime(new Date(`2026-12-29T${hora}:30:00-05:00`));
        await page.goto('/');
        await expect(page.locator('#onboarding-nombre')).toBeVisible();
        expect(await claro()).toBe(celular === 'light');
        expect(await onb(page).locator('.pu-llegada').evaluate(e => getComputedStyle(e).backgroundImage)).toContain(`paisaje/${paisaje}.webp`);
        expect(await page.evaluate(() => localStorage.getItem('fk_theme'))).toBeNull();
      }
      await page.emulateMedia({ colorScheme: celular === 'light' ? 'dark' : 'light' });
      await expect.poll(claro).toBe(celular !== 'light');
    });
  }

  test('el sol o la luna cambia el tema, lo guarda y sigue al recargar; lo escrito no se pierde (ADR 405 D18)', async ({ page }) => {
    await page.goto('/');
    await page.locator('#onboarding-nombre').fill('Laura');
    const claro = () => page.evaluate(() => [document.body.classList.contains('light-theme'), localStorage.getItem('fk_theme')]);
    await page.getByRole('button', { name: 'Cambiar a tema oscuro' }).click();
    await expect.poll(claro).toEqual([false, 'dark']);
    await expect(page.locator('#onboarding-nombre')).toHaveValue('Laura');
    await page.reload();
    await expect(page.locator('#onboarding-nombre')).toBeVisible();
    expect(await claro()).toEqual([false, 'dark']);
    await page.getByRole('button', { name: 'Cambiar a tema claro' }).click();
    await expect.poll(claro).toEqual([true, 'light']);
    // Solo está en esta pantalla, y en el teléfono.
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(onb(page).locator('.pu__tema')).toBeHidden();
  });

  test('lo de abajo empieza curvo encima del paisaje, sin línea, y la mano de Tino va por delante (ADR 405 D3)', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#onboarding-nombre')).toBeVisible();
    const m = await onb(page).evaluate(o => {
      const caja = s => o.querySelector(s).getBoundingClientRect();
      const cuadro = getComputedStyle(o.querySelector('.pu-cuadro'));
      return {
        punta: cuadro.borderTopLeftRadius,
        porDetras: Math.round(caja('.pu-llegada').bottom - caja('.pu-cuadro').top),
        sinLinea: getComputedStyle(o.querySelector('.pu-llegada'), '::after').content,
        capas: [...o.querySelectorAll('.pu__tino > i')].map(e => getComputedStyle(e).zIndex).concat(cuadro.zIndex),
      };
    });
    expect(m).toEqual({ punta: '28px', porDetras: 34, sinLinea: 'none', capas: ['auto', '2', '1'] });
  });

  for (const tema of ['light', 'dark']) {
    test(`lo que falta va en ámbar, y al aceptar, la casilla en verde (${tema})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: tema });
      await page.goto('/');
      const fondo = s => onb(page).locator(s).evaluate(e => getComputedStyle(e).backgroundImage);
      const [marca, nombre] = [await fondo('.pu-casilla__marca'), await fondo('.pu-nombre')];
      await onb(page).locator('.pu-boton').first().click();
      await expect(page.locator('#onboarding-falta-casilla')).toBeVisible();
      const ambar = await fondo('.pu-casilla__marca');
      expect(ambar).not.toBe(marca);
      expect(await fondo('.pu-nombre')).not.toBe(nombre);
      await onb(page).locator('.pu-casilla__marca').click();
      await expect(page.locator('#onboarding-acepto')).toBeChecked();
      expect([marca, ambar]).not.toContain(await fondo('.pu-casilla__marca'));
      await page.locator('#onboarding-nombre').fill('Laura');
      expect(await fondo('.pu-nombre')).toBe(nombre);
    });
  }

  test('acostado, los tres documentos van a la vista en vez de "Leer", y cada uno abre el suyo (ADR 405 D16)', async ({ page }) => {
    for (const [width, height] of [[780, 360], [568, 320]]) {
      await page.setViewportSize({ width, height });
      await page.goto('/');
      await expect(onb(page).locator('.pu-leer-uno')).toBeHidden();
      const docs = onb(page).locator('.pu-docs > button');
      await expect(docs).toHaveText(['Términos y condiciones', 'Tratamiento de mis datos', 'Política de privacidad']);
      expect(await docs.evaluateAll((bs) => bs.every((b) => b.scrollWidth <= b.clientWidth && b.offsetHeight >= 44 && b.offsetHeight <= 52))).toBe(true);
      expect(await onb(page).evaluate((r) => r.scrollHeight - r.clientHeight)).toBe(0);
    }
    await onb(page).getByRole('button', { name: 'Política de privacidad' }).click();
    await expect(page.locator('#modal-legal[data-open]')).toBeVisible();
  });

  test('quien vuelve y borra su nombre ve la casilla vacía con su aviso, no el nombre anterior', async ({ page }) => {
    await pasarNombre(page, 'Laura');
    await page.keyboard.press('Escape');
    await expect(page.locator('#onboarding-nombre')).toHaveValue('Laura');
    await page.locator('#onboarding-nombre').fill('');
    await page.locator('#form-onboarding [type="submit"]').click();
    await expect(page.locator('#onboarding-falta-nombre')).toContainText('Escribe tu nombre');
    await expect(page.locator('#onboarding-nombre')).toHaveValue('');
    await expect(page.locator('#onboarding-acepto')).toBeChecked();
  });

  test('mientras se escribe: siguen el logo y la pregunta, y Tino no sale', async ({ page }) => {
    await page.goto('/');
    await page.locator('#onboarding-nombre').fill('Laura');
    await page.evaluate(() => {
      document.documentElement.dataset.teclado = 'abierto';
      document.documentElement.style.setProperty('--fk-vv-alto', '475px');
    });
    await expect(onb(page).locator('.pu-llegada__marca svg')).toBeVisible();
    await expect(onb(page).locator('.pu__tino')).toBeHidden();
    await expect(page.locator('#onboarding-titulo')).toBeVisible();
    expect((await onb(page).locator('.pu-boton').first().boundingBox()).y).toBeLessThan(475);
  });
});
