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

/** La primera pantalla completa; termina en "¿Dónde tienes tu dinero?". */
async function pasarNombre(page, nombre = 'Camila') {
  await page.goto('/');
  await page.locator('#onboarding-nombre').fill(nombre);
  await onb(page).locator('.pu-casilla__marca').click();
  await page.locator('#form-onboarding [type="submit"]').click();
  await expect(page.locator('#lugares-titulo')).toBeVisible();
  // Dos toques seguidos en el mismo sitio cuentan como uno (ADR 378 D2).
  await page.waitForTimeout(410);
}

const lugar = (page, id) => page.locator(`#onboarding [data-action="lugar-abrir"][data-lugar="${id}"]`);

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
    await lugar(page, 'nequi').click();
    await page.locator('#lugar-monto').fill('420000');
    await expect(page.locator('#lugar-monto')).toHaveValue('420.000');
    // Con el teclado abierto ese botón espera: "Listo" lo baja.
    await page.locator('#lugar-monto').blur();
    await page.locator('[data-action="lugar-agregar"]').click();
    await lugar(page, 'efectivo').click();
    await page.locator('#lugar-monto').fill('60000');
    await expect(page.locator('#lugares-suma')).toHaveText('$480.000');
    await page.locator('#form-lugares [type="submit"]').click();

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

  test('"Otro" deja solo ese lugar, sin deslizar; los bancos vuelven al agregar otro o al quitarlo (ADR 363)', async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 787 });
    await pasarNombre(page);
    const sobra = () => onb(page).evaluate(o => o.scrollHeight - o.clientHeight);
    const cuadros = onb(page).locator('.pu-lugar');
    const otro = async () => {
      // "Otro lugar" queda donde estaba "Agregar otro lugar", y "Otro", debajo del dedo:
      // el segundo de dos toques seguidos no cuenta.
      await page.waitForTimeout(410);
      await onb(page).locator('[data-action="lugar-otros"]').click();
      await page.waitForTimeout(410);
      await onb(page).locator('.pu-otros [data-lugar="otro-nuevo"]').click();
    };
    await otro();
    await expect(page.locator('#lugar-nombre')).toBeFocused();
    await expect(cuadros).toHaveCount(0);
    expect(await sobra()).toBeLessThanOrEqual(1);

    // Sin nombre no se guarda a medias: lo pide en el mismo lugar.
    await page.locator('#lugar-nombre').blur();
    await onb(page).locator('[data-action="lugar-agregar"]').click();
    await expect(onb(page).locator('.pu-falta')).toContainText('Escribe cómo lo llamas.');
    await page.locator('#lugar-nombre').fill('Cooperativa');
    await page.locator('#lugar-monto').fill('250000');
    // Con el teclado abierto ese botón espera: "Listo" lo baja.
    await page.locator('#lugar-monto').blur();
    await page.locator('[data-action="lugar-agregar"]').click();
    await expect(cuadros).toHaveCount(5);
    await expect(onb(page).locator('.pu-listo')).toContainText('Cooperativa');
    expect(await sobra()).toBeLessThanOrEqual(1);

    await otro();
    await onb(page).locator('[data-action="lugar-quitar"]').click();
    await expect(cuadros).toHaveCount(5);
    await expect(onb(page).locator('.pu-listo')).toContainText('$250.000');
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
    await lugar(page, 'daviplata').click();
    await page.locator('#form-lugares [type="submit"]').click();
    await expect(onb(page).locator('.pu-falta')).toContainText('Escribe cuánto tienes.');
    await page.locator('#lugar-monto').fill('0');
    await page.locator('#form-lugares [type="submit"]').click();
    await expect(page.locator('#primeros-pasos-t')).toHaveText('Anota lo que te llegue');
  });

  test('quien cierra a mitad de camino vuelve a la segunda pantalla con lo escrito', async ({ page }) => {
    await pasarNombre(page);
    await lugar(page, 'nequi').click();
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
    await page.locator('#form-lugares [type="submit"]').click();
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
    await expect(page.locator('#lugares-titulo')).toHaveText('Dime dónde está tu dinero');
    await onb(page).locator('[data-action="lugar-otros"]').dblclick();
    await expect(onb(page).locator('.pu-otros')).toBeVisible();
    await expect(page.locator('#lugar-monto')).toHaveCount(0);
    await onb(page).locator('.pu-otros').getByRole('button', { name: 'Cerrar' }).click();
    await lugar(page, 'efectivo').dblclick();
    await expect(page.locator('#lugar-monto')).toBeFocused();
    await expect(onb(page).locator('.pu-falta')).toHaveCount(0);
  });

  for (const [ancho, alto, letra] of [[393, 873, 100], [360, 640, 130], [844, 390, 100]]) {
    test(`"Cerrar" va abajo y siempre a la vista, ${ancho} x ${alto} al ${letra} % (ADR 385 D12)`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await page.goto('/');
      await page.addStyleTag({ content: `html { font-size: ${letra}% !important; }` });
      await pasarNombre(page);
      await onb(page).locator('[data-action="lugar-otros"]').click();
      const cerrar = onb(page).locator('.pu-otros').getByRole('button', { name: 'Cerrar' });
      await expect(cerrar).toBeInViewport({ ratio: 0.95 });
      const caja = await cerrar.boundingBox();
      expect(caja.y).toBeGreaterThan(alto * 0.7);
      expect(caja.height).toBeGreaterThanOrEqual(44);
      await cerrar.click();
      await expect(onb(page).locator('.pu-otros')).toHaveCount(0);
    });
  }

  test('con un banco ya usado, "Cerrar" va al lado de "Otro", que no se estira (ADR 385 D12)', async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 873 });
    await pasarNombre(page);
    // Sale donde estaba "Agregar otro lugar": el segundo de dos toques seguidos no cuenta.
    const abrir = async () => { await page.waitForTimeout(410); await onb(page).locator('[data-action="lugar-otros"]').click(); };
    await abrir();
    await onb(page).locator('.pu-otros [data-lugar]').nth(3).click();
    await page.locator('#lugar-monto').fill('5000');
    await page.locator('#lugar-monto').blur();
    await page.locator('[data-action="lugar-agregar"]').click();
    await abrir();
    const otro = await onb(page).locator('.pu-otros [data-lugar="otro-nuevo"]').boundingBox();
    const cerrar = await onb(page).locator('.pu-otros').getByRole('button', { name: 'Cerrar' }).boundingBox();
    expect(Math.abs(otro.width - otro.height)).toBeLessThanOrEqual(1);
    expect([cerrar.y, cerrar.width, cerrar.height].map(Math.round)).toEqual([otro.y, otro.width, otro.height].map(Math.round));
    expect(cerrar.x).toBeGreaterThan(otro.x);
  });

  test('con un lugar abierto, volver y el atrás llevan a los lugares; el aviso se va al escribir (ADR 378 D3)', async ({ page }) => {
    await pasarNombre(page);
    const volver = onb(page).locator('.pu__volver');
    await lugar(page, 'nequi').click();
    await expect(volver).toHaveAttribute('aria-label', 'Volver a los lugares');
    await volver.click();
    await expect(page.locator('#lugares-titulo')).toHaveText('Dime dónde está tu dinero');
    await expect(volver).toHaveAttribute('aria-label', 'Volver a tu nombre');

    await lugar(page, 'nequi').click();
    await page.locator('#form-lugares [type="submit"]').click();
    await expect(onb(page).locator('.pu-falta')).toBeVisible();
    await page.locator('#lugar-monto').fill('-$ 420.000,00');
    await expect(page.locator('#lugar-monto')).toHaveValue('420.000,00');
    await expect(onb(page).locator('.pu-falta')).toHaveCount(0);
    await page.keyboard.press('Escape'); // baja el teclado (ADR 387 D3)
    await page.keyboard.press('Escape');
    await expect(onb(page).locator('.pu-listo')).toContainText('$420.000');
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
    await expect(page.locator('#onboarding-falta-nombre')).toHaveText('Es un número. Escribe tu nombre.');
    await expect(nombre).toBeFocused();
    await expect(nombre).toHaveValue('3001234567');
    await nombre.fill('alguien@ejemplo.com');
    await expect(page.locator('#onboarding-falta-nombre')).toBeVisible();
    await seguir.click();
    await expect(page.locator('#onboarding-falta-nombre')).toHaveText('Es un correo. Escribe tu nombre.');
    await nombre.fill('maria de los angeles');
    await expect(page.locator('#onboarding-falta-nombre')).toHaveCount(0);
    await expect(page.locator('#onboarding-saludo')).toHaveText('¡Hola, Maria!');
    await seguir.click();
    await expect(onb(page).locator('.pu-globo')).toContainText('¡Mucho gusto, Maria!');
    await expect.poll(async () => (await leerEstado(page)).perfil.nombre).toBe('Maria de los Angeles');
  });

  test('"50 mil" toma sus ceros; con $50 pregunta y sigue con lo que se iba a hacer (ADR 382 D3 y D4)', async ({ page }) => {
    await pasarNombre(page);
    await lugar(page, 'nequi').click();
    const monto = page.locator('#lugar-monto');
    await monto.pressSequentially('50 mil');
    await monto.blur();
    await expect(monto).toHaveValue('50.000');

    await monto.fill('50');
    await monto.blur();
    await page.locator('[data-action="lugar-agregar"]').click();
    await expect(page.locator('#lugar-falta')).toHaveText('¿Son $50 o $50.000?');
    // Las dos respuestas, fuera del cuadro y del mismo ancho; lo que hay que corregir, en ámbar y sin línea (ADR 385).
    const anchos = await page.locator('#lugar-duda button').evaluateAll(bs => bs.map(b => Math.round(b.getBoundingClientRect().width)));
    expect(anchos[0]).toBe(anchos[1]);
    await expect(page.locator('.pu-dato #lugar-duda')).toHaveCount(0);
    await expect(page.locator('.pu-dato:has(#lugar-monto)')).toHaveCSS('background-image', /rgb\(122, 92, 30\)/);
    await page.locator('[data-action="lugar-son-mil"]').click();
    await expect(onb(page).locator('.pu-listo__monto')).toHaveText('$50.000');

    // Quien sí tiene $350 lo dice una vez, y no se le vuelve a preguntar.
    await page.waitForTimeout(410);
    await lugar(page, 'efectivo').click();
    await monto.fill('350');
    await monto.blur();
    // Salir sin contestar no borra el valor: se pregunta al guardar.
    await onb(page).locator('[data-action="onboarding-volver"]').click();
    await page.locator('#form-lugares [type="submit"]').click();
    await expect(page.locator('#lugar-falta')).toHaveText('¿Son $350 o $350.000?');
    await page.locator('[data-action="lugar-seguro"]').click();
    await expect(page.locator('#onboarding[data-open]')).toHaveCount(0);
    await expect.poll(async () => (await leerEstado(page)).cuentas.map(c => c.saldo)).toEqual([50_000, 350]);
  });

  test('con el teclado de Finko se puede escribir 0, y el número que sigue lo reemplaza (ADR 382 D6)', async ({ page }) => {
    await pasarNombre(page);
    await lugar(page, 'nequi').click();
    const tecla = (t) => page.locator(`.bandeja--flotante [data-tecla="${t}"]`).click();
    await tecla('0');
    await expect(page.locator('#lugar-monto')).toHaveValue('0');
    await expect(page.locator('#lugar-nota')).toHaveText('Está bien empezar en cero.');
    await tecla('5');
    await expect(page.locator('#lugar-monto')).toHaveValue('5');
  });

  test('un valor enorme no se corta y pide revisarlo (ADR 382 D5)', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await pasarNombre(page);
    await lugar(page, 'nequi').click();
    const monto = page.locator('#lugar-monto');
    await monto.fill('9999999999999999');
    await expect(monto).toHaveValue('999.999.999.999');
    expect(await monto.evaluate(c => c.scrollWidth - c.clientWidth)).toBeLessThanOrEqual(1);
    await monto.blur();
    await page.locator('#form-lugares [type="submit"]').click();
    await expect(page.locator('#lugar-falta')).toHaveText('Es un valor muy alto. Revísalo.');
    await page.locator('[data-action="lugar-corregir"]').click();
    await expect(monto).toBeFocused();
    await monto.fill('999999');
    await expect(page.locator('#lugar-duda')).toHaveCount(0);
    await monto.blur();
    await page.locator('#form-lugares [type="submit"]').click();
    await expect(page.locator('#onboarding[data-open]')).toHaveCount(0);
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
      return { x: r.left, arriba: Math.abs(r.top) <= 2, color: getComputedStyle(b).backgroundColor !== 'rgba(0, 0, 0, 0)', seToca: r.width >= 44 && r.height >= 44 && b.contains(document.elementFromPoint(3, 3)), choca };
    });
    const bien = { x: 0, arriba: true, color: true, seToca: true, choca: false };
    for (const [width, height] of [[393, 787], [430, 932], [360, 640], [780, 360]]) {
      await page.setViewportSize({ width, height });
      expect(await mide(), `saludo, ${width}`).toEqual(bien);
      await lugar(page, 'nequi').click();
      await expect(page.locator('#lugar-monto')).toBeFocused();
      expect(await mide(), `Nequi, ${width}`).toEqual(bien);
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

  test('en "Dime cuánto hay" la libreta de Tino pasa completa sobre la línea dorada (ADR 390)', async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 787 });
    await page.goto('/');
    await onb(page).locator('#onboarding-nombre').fill('Laura');
    await onb(page).locator('.pu-casilla__marca').click();
    await onb(page).locator('#form-onboarding [type="submit"]').click();
    await onb(page).locator('[data-lugar="nequi"]').click();
    await page.evaluate(() => document.activeElement?.blur());
    const libreta = onb(page).locator('.pu--abierto .pu__tino > img').last();
    await expect(libreta).toBeVisible();
    // Quien recorta es la parte verde: la libreta baja más que ella y no se corta.
    await expect.poll(() => libreta.evaluate((img) => {
      const verde = img.closest('.pu-llegada');
      return img.getBoundingClientRect().bottom - verde.getBoundingClientRect().bottom > 5 && window.getComputedStyle(verde).overflow === 'visible';
    })).toBe(true);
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

  test('con todos los lugares llenos, el total va arriba y los dos botones quedan completos abajo (ADR 383)', async ({ page }) => {
    for (const [width, height, letra] of [[320, 568, 100], [360, 640, 130], [393, 700, 100]]) {
      await page.setViewportSize({ width, height });
      const lugares = ['nequi', 'daviplata', 'bancolombia', 'davivienda', 'efectivo', 'nu', 'lulo'].map(id => ({ id, monto: 99_000_000, nombre: '' }));
      await sembrar(page, estadoBase({ onboardingCompleto: false, perfil: { nombre: 'Laura' }, config: { primerUso: { lugares, abierto: null } } }));
      await page.goto('/');
      await page.addStyleTag({ content: `html { font-size: ${letra}% !important; }` });
      await expect(page.locator('#lugares-suma')).toHaveText('$693.000.000');
      const m = await page.evaluate(() => {
        const r = (s) => document.querySelector(`#onboarding ${s}`).getBoundingClientRect();
        const [total, titulo, fila, otro, ver] = ['.pu-total', '#lugares-titulo', '.pu-listo', '.pu-boton--otro', '.pu__pie [type="submit"]'].map(r);
        const cabe = (s) => { const e = document.querySelector(`#onboarding ${s}`); return e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight; };
        const iconos = [...document.querySelectorAll('#onboarding .pu-listo .logo-suelto')].map((e) => {
          const [i, f] = [e, e.closest('.pu-listo')].map(x => x.getBoundingClientRect());
          return i.width >= 40 && Math.min(i.top - f.top, f.bottom - i.bottom, i.left - f.left) >= 5.5;
        });
        return { iconos: iconos.length > 0 && iconos.every(Boolean), primero: titulo.width <= 1 && total.bottom < fila.top, abajo: Math.max(otro.bottom, ver.bottom) <= window.innerHeight, enOrden: otro.bottom < ver.top, caben: cabe('.pu-total') && cabe('.pu-boton--otro') && cabe('.pu__pie [type="submit"]') };
      });
      expect(m, `${width} x ${height}`).toEqual({ iconos: true, primero: true, abajo: true, enOrden: true, caben: true });
    }
  });

  test('el color va solo en el logo: con un lugar o con dos, el renglón y su ventana son claros (ADR 394 D9)', async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 787 });
    await sembrar(page, estadoBase({ onboardingCompleto: false, perfil: { nombre: 'Laura' }, config: { primerUso: { lugares: [{ id: 'nequi', monto: 250_000, nombre: '' }], abierto: null } } }));
    await page.goto('/');
    const filas = page.locator('.pu--lista .pu-listo');
    const letra = (q) => page.locator(q).first().evaluate(e => getComputedStyle(e).color);
    await expect(filas).toHaveCount(1);
    await expect(filas.locator('.logo-suelto')).toBeVisible();
    expect(await letra('.pu--lista .pu-listo')).not.toBe('rgb(255, 255, 255)');
    await page.locator('.pu--lista [data-lugar="bancolombia"]').click();
    await expect(page.locator('.pu-abierto__cabeza .logo-suelto')).toBeVisible();
    expect(await letra('.pu-abierto__cabeza')).not.toBe('rgb(255, 255, 255)');
    await page.fill('#lugar-monto', '100000');
    await page.locator('#lugar-monto').blur();
    await page.locator('[data-action="lugar-agregar"]').click();
    await expect(filas).toHaveCount(2);
    await filas.first().click();
    await page.locator('[data-action="lugar-quitar"]').click();
    await expect(filas).toHaveCount(1);
    await expect(filas).toContainText('Bancolombia');
  });

  test('debajo de la lista, los que faltan miden igual, y dos o uno son renglones (ADR 383 D5)', async ({ page }) => {
    for (const [width, height] of [[320, 568], [360, 740], [393, 787]]) {
      await page.setViewportSize({ width, height });
      for (const [usados, porFila] of [[1, width < 360 ? 2 : 4], [2, 3], [3, 2], [4, 1]]) {
        const lugares = ['nequi', 'bancolombia', 'daviplata', 'davivienda'].slice(0, usados).map(id => ({ id, monto: 250_000, nombre: '' }));
        await sembrar(page, estadoBase({ onboardingCompleto: false, perfil: { nombre: 'Laura' }, config: { primerUso: { lugares, abierto: null } } }));
        await page.goto('/');
        await expect(page.locator('.pu-listo')).toHaveCount(usados);
        const m = await page.locator('.pu--lista .pu-lugar').evaluateAll(els => els.map(e => e.getBoundingClientRect()).map(c => ({ ancho: Math.round(c.width), alto: Math.round(c.height), y: Math.round(c.top) })));
        const caso = `${usados} usados a ${width} px`;
        expect(m, caso).toHaveLength(5 - usados);
        const puntas = await page.locator('.pu--lista .pu-lugar').evaluateAll(els => els.map(e => getComputedStyle(e).borderRadius.split(' ').length));
        // Una sola medida es la casilla del centro; cuatro, la de un lado, en punta por fuera (ADR 385 D18).
        if (porFila > 2) expect(puntas, caso).toEqual(porFila === 4 ? [4, 1, 1, 4] : [4, 1, 4]);
        expect(m.filter(c => c.y === m[0].y), caso).toHaveLength(porFila);
        expect(new Set(m.map(c => `${c.ancho} x ${c.alto}`)).size, caso).toBe(1);
        if (usados === 1 && width >= 360) expect(m[0].alto, caso).toBe(m[0].ancho);
        if (usados >= 3) expect(m[0].alto, caso).toBeLessThanOrEqual(64);
      }
    }
  });

  test('las puntas de los bancos siguen su lugar, haya los que haya: los de en medio son iguales entre sí', async ({ page }) => {
    await pasarNombre(page);
    await expect(page.locator('.pu .pu-lugar')).toHaveCount(6);
    /** Cada cuadro, por sus puntas: "C" curva arriba a la izquierda, "D" a la derecha, "-" las cuatro, "U" redondo abajo; en la última fila, "I" en punta por la izquierda y "E" por la derecha. */
    const formas = () => page.locator('.pu .pu-lugares').evaluate((caja) => {
      const modelo = caja.querySelector('.pu-lugar');
      return Array.from({ length: 9 }, (_, n) => {
        caja.replaceChildren(...Array.from({ length: n + 1 }, () => modelo.cloneNode(true)));
        return [...caja.children].map((c) => {
          const e = getComputedStyle(c);
          const p = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map(l => e[`border${l}Radius`]).join(' ');
          return { '28px 14px 28px 14px': 'C', '14px 28px 14px 28px': 'D', '28px 28px 28px 28px': '-', '14px 14px 28px 28px': 'U', '14px 28px 28px 14px': 'I', '28px 14px 14px 28px': 'E' }[p] ?? p;
        }).join('');
      });
    });
    expect(await formas(), 'de a tres').toEqual(['-', 'CD', 'C-D', 'C-DC', 'C-DDC', 'C-DI-E', 'C-D---C', 'C-D---DC', 'C-D---I-E']);
    await page.setViewportSize({ width: 320, height: 800 });
    await page.reload();
    await page.addStyleTag({ content: 'html { font-size: 130% !important; }' });
    await expect(page.locator('.pu .pu-lugar')).toHaveCount(6);
    expect(await formas(), 'de a dos').toEqual(['-', 'CD', 'CDU', 'CDIE', 'CD--U', 'CD--IE', 'CD----U', 'CD----IE', 'CD------U']);
  });

  test('los cuadros de los bancos miden igual y llevan todo al centro; en "Otro lugar", de a tres y sin estirarse', async ({ page }) => {
    await pasarNombre(page);
    const revisar = async (raiz) => {
      const cuadros = await page.locator(`${raiz} .pu-lugar`).evaluateAll(els => els.map((el) => {
        const c = el.getBoundingClientRect();
        const partes = [...el.children].map(h => h.getBoundingClientRect());
        return { nombre: el.textContent, ancho: Math.round(c.width), alto: Math.round(c.height), arriba: partes[0].top - c.top, abajo: c.bottom - partes.at(-1).bottom };
      }));
      expect(new Set(cuadros.map(c => `${c.ancho} x ${c.alto}`)).size, JSON.stringify(cuadros)).toBe(1);
      for (const c of cuadros) expect(Math.abs(c.arriba - c.abajo), JSON.stringify(c)).toBeLessThanOrEqual(1);
      return cuadros;
    };
    await revisar('#onboarding .pu');
    await page.locator('#onboarding [data-action="lugar-otros"]').click();
    const otros = await revisar('.pu-otros');
    expect(otros).toHaveLength(9);
    // Ningún nombre roza el borde, y el logo va a la misma altura en todos (ADR 355).
    const nombres = await page.locator('.pu-otros .pu-lugar').evaluateAll(els => els.map((el) => {
      const c = el.getBoundingClientRect(), texto = document.createRange(), logo = el.firstElementChild.getBoundingClientRect();
      texto.selectNodeContents(el.lastElementChild);
      return { aire: texto.getBoundingClientRect().left - c.left, logo: Math.round(logo.top - c.top) };
    }));
    expect(new Set(nombres.map(n => n.logo)).size).toBe(1);
    expect(Math.min(...nombres.map(n => n.aire))).toBeGreaterThanOrEqual(10);
    expect(Math.abs(otros[0].ancho - otros[0].alto)).toBeLessThanOrEqual(1);
    expect(await page.locator('.pu-otros .pu-lugares').evaluate(g => getComputedStyle(g).gridTemplateColumns.split(' ').length)).toBe(3);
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
          .filter(b => b.offsetParent)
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
      await lugar(page, 'nequi').click();
      await revisar('#onboarding');
      await page.locator('#lugar-monto').fill('1234567890');
      await page.locator('#lugar-monto').blur();
      await page.locator('#form-lugares [type="submit"]').click();
      // Un valor tan alto se pregunta primero (ADR 382 D5).
      await expect(page.locator('#lugar-duda')).toBeVisible();
      await revisar('#onboarding');
      await page.locator('[data-action="lugar-seguro"]').click();
      await expect(page.locator('#sec-dash')).toHaveAttribute('data-llegada', 'empezar');
      await revisar('#panel-primeros-pasos');
    });
  });
}

// La última fila cierra en punta por fuera, contra "Lo hago después" (ADR 385).
for (const [letra, izquierda] of [[100, 'davivienda'], [200, 'efectivo']]) {
  test(`los seis cuadros encajan con "Lo hago después", con la letra al ${letra} %`, async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 787 });
    await pasarNombre(page);
    await page.addStyleTag({ content: `html { font-size: ${letra}% !important; }` });
    await expect(lugar(page, izquierda)).toHaveCSS('border-radius', '14px 28px 28px 14px');
    await expect(onb(page).locator('[data-action="lugar-otros"]')).toHaveCSS('border-radius', '28px 14px 14px 28px');
  });
}

// Del nombre a "Continuar" todo es un solo conjunto (ADR 351).
test('las piezas del nombre encajan: el mismo ancho y 5 px entre ellas', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 787 });
  await page.goto('/');
  const cajas = await page.locator('#onboarding').evaluate((r) => ['.pu-nombre', '.pu-aceptar', '.pu-boton', '.pu__salidas']
    .map((q) => r.querySelector(q).getBoundingClientRect()).map(({ left, right, top, bottom }) => ({ left, right, top, bottom })));
  for (const c of cajas) expect([Math.round(c.left), Math.round(c.right)]).toEqual([Math.round(cajas[0].left), Math.round(cajas[0].right)]);
  for (const i of [1, 2]) expect(Math.round(cajas[i].top - cajas[i - 1].bottom)).toBe(5);
  // Y todo cabe sin deslizar.
  await expect.poll(() => page.locator('#onboarding').evaluate((r) => r.scrollHeight - r.clientHeight)).toBe(0);
});

// Los teléfonos fijos donde Tino no se puede perder (ADR 343): 393 x 787 es lo
// que deja un Redmi Note 11 con los botones de Android a la vista.
test.describe('a Tino se le ven la cara y las manos (ADR 343)', () => {
  for (const [ancho, alto, letra] of [[393, 787, 100], [393, 787, 115], [393, 787, 130], [360, 640, 100], [360, 720, 115]]) {
    test(`${ancho} x ${alto}, con la letra al ${letra} %`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      const seVe = async (donde, parte = 0.64) => {
        await expect.poll(() => page.locator(`${donde} .pu__tino img`).first().evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
        // Las manos llegan al 64 % del dibujo; el globo no le pisa las orejas.
        await expect.poll(() => page.locator(donde).evaluate((raiz, parte) => {
          const caja = (q) => raiz.querySelector(q).getBoundingClientRect();
          const tino = caja('.pu__tino img');
          return caja(raiz.querySelector('.pu-nombre') ? '.pu-nombre' : '.pu-cuadro').top - tino.top >= parte * tino.height
            && tino.top >= caja('.pu-globo').bottom && tino.width >= 130;
        }, parte), donde).toBe(true);
      };
      await page.goto('/');
      await page.addStyleTag({ content: `html { font-size: ${letra}% !important; }` });
      await seVe('#onboarding', 1); // de cerca, y los dedos no tocan el nombre (ADR 388)
      await page.locator('#onboarding-nombre').fill('Camila');
      await onb(page).locator('.pu-casilla__marca').click();
      await page.locator('#form-onboarding [type="submit"]').click();
      await expect(page.locator('#lugares-titulo')).toBeVisible();
      await seVe('#onboarding');
      await page.locator('#onboarding [data-action="onboarding-despues"]').click();
      await expect(page.locator('#onboarding[data-open]')).toHaveCount(0);
      await seVe('.ini-lugares');
    });
  }
});

// Astrid, 2026-12-29: cada pregunta, una sola vez; y detrás de las teclas, el mismo verde (ADR 394 D13 y D18).
for (const tema of ['light', 'dark']) {
  test(`los lugares se piden una vez y las teclas no dejan una línea, ${tema}`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem('fk_theme', t), tema);
    await page.setViewportSize({ width: 393, height: 787 });
    await page.goto('/');
    await pasarNombre(page);
    const ancho = (q) => onb(page).locator(q).evaluate(e => e.getBoundingClientRect().width);
    await expect(onb(page).locator('.pu-globo > span')).toHaveText('Dime dónde está tu dinero');
    expect(await ancho('#lugares-titulo')).toBeLessThanOrEqual(1);
    await onb(page).locator('[data-action="lugar-otros"]').click();
    expect(await ancho('#otros-titulo')).toBeLessThanOrEqual(1);
    await onb(page).locator('.pu-otros').getByRole('button', { name: 'Cerrar' }).click();
    await page.setViewportSize({ width: 393, height: 700 });
    await expect.poll(() => ancho('#lugares-titulo')).toBeGreaterThan(150);
    await lugar(page, 'nequi').click();
    await expect(page.locator('.bandeja--flotante')).toBeVisible();
    const [ventana, detras, franja] = await onb(page).evaluate(e => [getComputedStyle(e).backgroundColor, getComputedStyle(e, '::before').backgroundColor, getComputedStyle(e, '::after').content]);
    expect(detras).toBe(ventana);
    expect(franja).toBe('none');
  });
}

// Con tres lugares o más todo queda abajo y Tino espera arriba, si cabe grande.
// Si no, los renglones toman su lugar: nunca queda un hueco (ADR 385 D11).
for (const [ancho, alto, lugares, conTino] of [[393, 873, 3, true], [393, 873, 5, true], [393, 787, 3, true], [393, 787, 5, true], [360, 740, 3, true], [360, 700, 3, false], [393, 770, 5, false], [360, 640, 3, false]]) {
  test(`con ${lugares} lugares no sobra espacio, ${ancho} x ${alto}`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    await page.goto('/');
    await pasarNombre(page);
    for (const id of ['nequi', 'bancolombia', 'efectivo', 'daviplata', 'davivienda'].slice(0, lugares)) {
      await onb(page).locator(`[data-action="lugar-abrir"][data-lugar="${id}"]`).first().click();
      await page.locator('#lugar-monto').fill('50000');
      await page.locator('#lugar-monto').blur();
      await page.locator('#form-lugares [data-action="lugar-agregar"]').click();
    }
    await expect(onb(page).locator('.pu-listo')).toHaveCount(lugares);
    const medir = () => onb(page).evaluate((r) => {
      const caja = (q) => r.querySelector(q).getBoundingClientRect();
      const img = r.querySelector('.pu__tino img');
      return {
        tino: getComputedStyle(img).visibility === 'visible' && caja('.pu__tino img').width >= 0.45 * window.innerWidth,
        abajo: window.innerHeight - caja('[type="submit"]').bottom <= 40,
        verdeVacio: caja('.pu-cuadro').top - caja('.pu__volver').bottom,
      };
    });
    await expect.poll(medir).toMatchObject({ tino: conTino, abajo: true });
    if (!conTino) expect((await medir()).verdeVacio).toBeLessThan(110);
  });
}

// En un celular pequeño Tino va grande o no sale, y nada se desliza (ADR 386).
for (const [ancho, alto, enElNombre] of [[360, 640, true], [393, 660, true], [320, 568, false]]) {
  test(`Tino sale grande o no sale, ${ancho} x ${alto}`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    await page.goto('/');
    const medir = () => onb(page).evaluate((r) => {
      const [b, tino] = ['.pu-globo > b', '.pu__tino img'].map((q) => r.querySelector(q).getBoundingClientRect());
      const atras = r.querySelector('.pu__volver')?.getBoundingClientRect();
      return { tino: Math.round((100 * tino.width) / window.innerWidth), libre: !atras || b.left >= atras.right, sobra: r.scrollHeight - r.clientHeight };
    });
    const grande = async () => {
      await expect.poll(async () => (await medir()).tino).toBeGreaterThanOrEqual(50);
      expect(await medir()).toMatchObject({ libre: true, sobra: 0 });
    };
    if (enElNombre) {
      await grande();
      await expect(onb(page).getByText('El guatín que te ayuda con tu dinero')).toBeVisible();
    } else {
      await expect(onb(page).locator('.pu__tino')).toBeHidden();
      expect((await medir()).sobra).toBe(0);
    }
    await pasarNombre(page);
    await grande();
  });
}

// Inicio sin cuentas y lo primero que se anota (ADR 359): todo cabe sobre la barra, nada
// se desliza y al recargar mide igual.
for (const [ancho, alto, letra] of [[393, 787, 115], [360, 640, 100], [320, 568, 100]]) {
  test(`Inicio sin cuentas queda fijo y completo sobre la barra, ${ancho} x ${alto}`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    await page.addInitScript((l) => document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = `${l * 0.16}px`; }), letra);
    await pasarNombre(page);
    await page.locator('#onboarding [data-action="onboarding-despues"]').click();
    const medir = async () => {
      await expect(page.locator('.ini-lugares .pu-lugar').last()).toBeVisible();
      return page.evaluate(() => {
        const s = document.getElementById('sec-dash'), caja = (q) => document.querySelector(q).getBoundingClientRect();
        return {
          desliza: Math.max(s.scrollHeight - s.clientHeight, document.documentElement.scrollHeight - window.innerHeight),
          aire: caja('.sidebar').top - caja('.ini-lugares .pu-lugar:last-child').bottom,
          sinFranja: caja('.ini-lugares .pu-cuadro').bottom > caja('.sidebar').top,
          tino: Math.round(caja('.ini-lugares .pu__tino').height),
        };
      });
    };
    const primera = await medir();
    expect(primera).toMatchObject({ desliza: 0, sinFranja: true });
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
    await page.locator('#onboarding [data-action="lugar-otros"]').click();
    await expect(onb(page).locator('.pu-otros')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(onb(page).locator('.pu-otros')).toHaveCount(0);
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

  for (const ancho of [393, 1280]) {
    test(`a ${ancho} px, el oscuro que dejó la hora se quita en la primera vez; el escogido después se respeta (ADR 399 D3 y D4)`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 800 });
      const conOscuroGuardado = async () => {
        await page.evaluate(() => localStorage.setItem('fk_theme', 'dark'));
        await page.reload();
        return page.evaluate(() => [document.body.classList.contains('light-theme'), localStorage.getItem('fk_theme')]);
      };
      const pideLugares = () => expect(page.locator('#form-lugares')).toBeVisible();
      await page.clock.setFixedTime(new Date('2026-12-30T07:00:00-05:00'));
      await page.goto('/');
      await expect(page.locator('#onboarding-nombre')).toBeVisible();
      expect(await conOscuroGuardado(), 'sin decir su nombre').toEqual([true, null]);
      await pasarNombre(page);
      await pideLugares();
      expect(await conOscuroGuardado(), 'con su nombre, sin lugares').toEqual([true, null]);
      await pideLugares();
      await page.locator('[data-action="onboarding-despues"]').click();
      await expect(page.locator('#onboarding')).toBeHidden();
      expect(await conOscuroGuardado(), 'ya entró a Inicio').toEqual([false, 'dark']);
    });
  }

  test('quien llega desde 2027 ya no pasa por la limpieza (ADR 399 D4)', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2027-01-05T07:00:00-05:00'));
    await pasarNombre(page);
    await expect(page.locator('#form-lugares')).toBeVisible();
    await page.evaluate(() => localStorage.setItem('fk_theme', 'dark'));
    await page.reload();
    await expect(page.locator('#form-lugares')).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('fk_theme'))).toBe('dark');
  });

  test('el paisaje y lo de abajo flotan, cada uno con su curva, y aceptar va centrado entre su casilla y "Leer"', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#onboarding-nombre')).toBeVisible();
    const m = await onb(page).evaluate(o => {
      const caja = s => o.querySelector(s).getBoundingClientRect();
      const r = document.createRange();
      r.selectNodeContents(o.querySelector('.pu-aceptar__texto'));
      const t = r.getBoundingClientRect();
      const punta = (s, p) => { const e = getComputedStyle(o.querySelector(s), p); return [e.borderTopLeftRadius, e.borderBottomLeftRadius]; };
      return {
        puntas: [punta('.pu-llegada', '::after'), punta('.pu-cuadro', '::before')],
        izquierda: t.left - caja('.pu-casilla__marca').right,
        derecha: caja('.pu-leer-uno').left - t.right,
        sobra: o.scrollHeight - o.clientHeight,
      };
    });
    expect(m.puntas).toEqual([['0px', '28px'], ['34px', '0px']]);
    expect(Math.abs(m.izquierda - m.derecha)).toBeLessThan(2);
    expect(m.izquierda).toBeGreaterThan(8);
    expect(m.sobra).toBeLessThanOrEqual(0);
  });

  for (const tema of ['light', 'dark']) {
    test(`sin aceptar, la casilla lleva el ámbar del nombre vacío; al aceptar, el renglón no cambia (${tema})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: tema });
      await page.goto('/');
      const fondo = s => onb(page).locator(s).evaluate(e => getComputedStyle(e).backgroundImage);
      const renglon = await fondo('.pu-aceptar');
      const vacia = await fondo('.pu-casilla__marca');
      const nombre = await fondo('.pu-nombre');
      await onb(page).locator('.pu-boton').first().click();
      await expect(page.locator('#onboarding-falta-casilla')).toBeVisible();
      // De noche el nombre va en ámbar oscuro y la casilla, encendida: la letra del nombre es clara (ADR 392 D13).
      if (tema === 'light') expect(await fondo('.pu-casilla__marca')).toBe(await fondo('.pu-nombre'));
      else expect(await fondo('.pu-nombre')).not.toBe(nombre);
      expect(await fondo('.pu-casilla__marca')).not.toBe(vacia);
      await onb(page).locator('.pu-casilla__marca').click();
      await expect(page.locator('#onboarding-acepto')).toBeChecked();
      expect(await fondo('.pu-aceptar')).toBe(renglon);
    });
  }

  test('de noche, cada espacio tiene su color (D13): el nombre, los términos y Continuar son distintos', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    const fondo = s => onb(page).locator(s).first().evaluate(e => getComputedStyle(e).backgroundImage);
    const colores = [await fondo('.pu-nombre'), await fondo('.pu-aceptar'), await fondo('.pu__pie > .pu-boton')];
    expect(new Set(colores).size).toBe(3);
    expect(await fondo('.pu-leer-uno')).toBe(await fondo('.pu__salidas > .pu-enlace'));
    // La ventana de los documentos es del mismo lugar.
    await onb(page).locator('.pu-leer-uno').click();
    expect(await fondo('.pu-leer-doc')).toBe(await fondo('.pu__salidas > .pu-enlace'));
  });

  // ADR 394: al tocar Continuar no se cambia de mundo.
  for (const tema of ['light', 'dark']) {
    test(`los lugares siguen en el mismo paisaje y sin línea dorada (${tema})`, async ({ page }) => {
      await page.addInitScript(t => localStorage.setItem('fk_theme', t), tema);
      await page.goto('/');
      const paisaje = () => onb(page).locator('.pu-llegada').first().evaluate(e => [getComputedStyle(e).backgroundImage, getComputedStyle(e, '::after').boxShadow].join());
      const antes = await paisaje();
      await pasarNombre(page, 'Laura');
      expect(antes).toContain('url(');
      expect(await paisaje()).toBe(antes);
    });
  }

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

  test('mientras se escribe: el logo sigue, Tino no sale y quien habla es Finko', async ({ page }) => {
    await page.goto('/');
    await page.locator('#onboarding-nombre').fill('Laura');
    await page.evaluate(() => {
      document.documentElement.dataset.teclado = 'abierto';
      document.documentElement.style.setProperty('--fk-vv-alto', '475px');
    });
    await expect(onb(page).locator('.pu-llegada__marca svg')).toBeVisible();
    await expect(onb(page).locator('.pu__tino')).toBeHidden();
    await expect(onb(page).locator('.pu-globo__finko')).toBeVisible();
    await expect(onb(page).locator('.pu-globo__tino')).toBeHidden();
    expect((await onb(page).locator('.pu-boton').first().boundingBox()).y).toBeLessThan(475);
  });
});
