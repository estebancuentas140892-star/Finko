/**
 * hub-ahorros.test.js - la entrada a Ahorro y el menú "Más" v2.
 *
 * Cubre:
 * - Menú "Más" v2 (NAV2.1a, ADR 040): hoja agrupada, tile activo por dominio,
 *   el tema en Tu perfil.
 * - Ahorro abre en el fondo (AHO.2, ADR 213, revisa el 212 D2): sin Todo,
 *   `#ahorro` lleva al fondo y las cuatro lentes se recorren con las
 *   pestañas de Gastos, sin "volver" a una pantalla de arriba.
 * - Sidebar desktop: la fila "Ahorro" abre el fondo y despliega las cuatro.
 */

import { test, expect } from '@playwright/test';
import { sembrar } from './helpers/estado.js';

/** Cuenta única compartida por los dos estados de esta suite. */
const CUENTAS = [
  { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 100000, activa: true, fechaCreacion: '2026-07-01T00:00:00.000Z' },
];

/** Estado mínimo sin ahorros. */
async function seedVacio(page) {
  await sembrar(page, {
    perfil: { nombre: 'Ana', smmlv: 1750905 },
    onboarded: true,
    cuentas: CUENTAS,
  });
}

/** Estado con ahorros: fondo $1.000.000 + meta $500.000 → total $1.500.000. */
async function seedConAhorros(page) {
  await sembrar(page, {
      perfil: { nombre: 'Ana', smmlv: 1750905 },
      onboarded: true,
      cuentas: CUENTAS,
      ahorro: {
        fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 1_000_000 },
        aportes: [],
      },
      metas: [
        { id: 'm1', nombre: 'Viaje', montoObjetivo: 2_000_000, montoActual: 500_000, fechaCreacion: '2026-01-01' },
      ],
  });
}

// ── MÓVIL: menú Más y la entrada a Ahorro ───────────────────────────────────

test.describe('Ahorro en el teléfono (AH.7a, ADR 212)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('Más tiene tres grupos con nombre y siete lugares (ADR 273 D2)', async ({ page }) => {
    await seedVacio(page);
    await page.goto('/#dash');
    await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });

    await page.click('.nav-item[data-section="mas"]');
    const mas = page.locator('#sec-mas.active');
    await expect(mas).toBeVisible();
    await expect(mas.locator('h2')).toHaveText(['Tu dinero', 'Tus fechas y tu resumen', 'Tú y Finko']);
    // Deudas, Límites y Ahorro no se repiten: están en la barra (ADR 065, 069).
    await expect(mas.locator('.mas-parte__nombre, .mas-renglon__nombre')).toHaveText([
      'Mis cuentas', 'Movimientos', 'Me deben', 'Calendario', 'Análisis', 'Guardar una copia', 'Ajustes',
    ]);
  });

  test('la entrada "Ahorro" de la barra inferior abre el fondo, sin abrir "Más" (ADR 213)', async ({ page }) => {
    await seedVacio(page);
    await page.goto('/#dash');
    await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });

    await expect(page.locator('#sec-mas a[href="#ahorro"]')).toHaveCount(0);
    await page.click('.nav-item--mobile-only[data-section="ahorro"]');

    await expect(page.locator('#sec-fondo.active')).toBeVisible();
    await expect(page.locator('#sec-fondo .bloque-ahorro > .sr-only')).toHaveText('Ahorro');
    await expect(page.locator('#sec-fondo .bloque-tabs__tab[data-section="fondo"]')).toHaveClass(/active/);
    await expect(page.locator('#sec-ahorro')).toHaveCount(0);
  });

  test('Calendario se abre desde Más y Atrás vuelve a Más (AH.7a, ADR 273 D2)', async ({ page }) => {
    await seedVacio(page);
    await page.goto('/#mas');
    await page.locator('#sec-mas.active a[href="#agenda"]').click({ timeout: 10_000 });
    await expect(page.locator('#sec-agenda.active')).toBeVisible();

    await page.goBack();
    await expect(page.locator('#sec-mas.active')).toBeVisible();
  });

  test('el tema se escoge en Tu perfil y Más ya no lo repite (ADR 367)', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await seedVacio(page);
    await page.goto('/#mas');
    await expect(page.locator('#sec-mas.active')).toBeVisible();
    await expect(page.locator('#sec-mas [data-action="theme-toggle"]')).toHaveCount(0);

    // Buscarlo lleva a la hoja.
    await page.locator('[data-action="buscar-abrir"]').first().click();
    await page.locator('#buscar-campo').fill('tema oscuro');
    await page.locator('#modal-buscar [data-parte="tema"]').click();
    const hoja = page.locator('#modal-perfil');
    await expect(hoja).toHaveAttribute('data-open', '');
    const tecla = nombre => hoja.getByRole('button', { name: nombre, exact: true });
    await expect(tecla('Oscuro')).toHaveAttribute('aria-pressed', 'true');

    // Cambia al tocarlo, sin cerrar la hoja.
    await tecla('Claro').click();
    await expect(page.locator('body')).toHaveClass(/light-theme/);
    await tecla('Oscuro').click();
    await expect(page.locator('body')).not.toHaveClass(/light-theme/);
    await tecla('Como el celular').click();
    await expect(page.locator('body')).toHaveClass(/light-theme/);
    await expect(hoja).toHaveAttribute('data-open', '');

    // Sigue al celular en vivo y después de recargar.
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(page.locator('body')).not.toHaveClass(/light-theme/);
    await page.emulateMedia({ colorScheme: 'light' });
    await page.reload();
    await expect(page.locator('body')).toHaveClass(/light-theme/);
  });

  // ADR 213: la lente Todo se retiró. Un enlace viejo a `#ahorro` llega al
  // fondo con su pestaña marcada. Ninguna lente ofrece subir a otra
  // pantalla; ir de lado son las pestañas.
  test('#ahorro lleva al fondo y ninguna lente tiene "volver"', async ({ page }) => {
    await seedConAhorros(page);
    await page.goto('/#ahorro');
    await page.waitForSelector('#sec-fondo.active', { timeout: 10_000 });
    await expect(page).toHaveURL(/#fondo$/);
    await expect(page.locator('#sec-fondo .bloque-tabs__tab[data-section="fondo"]')).toHaveClass(/active/);

    for (const hash of ['#fondo', '#apartados', '#metas', '#inversion']) {
      await page.evaluate((h) => { window.location.hash = h; }, hash);
      const sec = page.locator(`${hash.replace('#', '#sec-')}.active`);
      await expect(sec).toHaveCount(1);
      await expect(sec.locator('.section__volver')).toHaveCount(0);
      await expect(sec.locator('.bloque-tabs--ahorro')).toBeVisible();
    }
  });

  test('la pestaña "Ahorro" se resalta en las cuatro lentes, y "Más" se queda apagado (AH.7a)', async ({ page }) => {
    await seedVacio(page);
    await page.goto('/#fondo');
    await page.waitForSelector('#sec-fondo.active', { timeout: 10_000 });

    const ahorroBtn = page.locator('.nav-item--mobile-only[data-section="ahorro"]');
    const masBtn = page.locator('.nav-item[data-section="mas"]');
    await expect(ahorroBtn).toHaveClass(/active/);
    await expect(masBtn).not.toHaveClass(/active/);
    await expect(masBtn.locator('.nav-item__label')).toHaveText('Más');

    for (const hija of ['fondo', 'metas', 'apartados', 'inversion']) {
      await page.evaluate((h) => { window.location.hash = `#${h}`; }, hija);
      await page.waitForSelector(`#sec-${hija}.active`, { timeout: 5_000 });
      await expect(ahorroBtn).toHaveClass(/active/);
      await expect(ahorroBtn).toHaveAttribute('aria-current', 'page');
      await expect(masBtn).not.toHaveClass(/active/);
    }

    // Fuera del grupo la pestaña se apaga.
    await page.evaluate(() => { window.location.hash = '#gast'; });
    await page.waitForSelector('#sec-gast.active', { timeout: 5_000 });
    await expect(ahorroBtn).not.toHaveClass(/active/);
  });

  test('el botón "Más" se resalta detrás del menú pero nunca cambia de palabra (ADR 069, H5)', async ({ page }) => {
    await seedVacio(page);
    await page.goto('/#agenda');
    await page.waitForSelector('#sec-agenda.active', { timeout: 10_000 });

    const masBtn = page.locator('.nav-item[data-section="mas"]');
    await expect(masBtn).toHaveClass(/active/);
    await expect(masBtn.locator('.nav-item__label')).toHaveText('Más');

    await page.evaluate(() => { window.location.hash = '#analisis'; });
    await page.waitForSelector('#sec-analisis.active', { timeout: 5_000 });
    await expect(masBtn).toHaveClass(/active/);
    await expect(masBtn.locator('.nav-item__label')).toHaveText('Más');
    await expect(masBtn).toHaveAttribute('href', '#mas');
  });

  // Ficha 04 (ADR 069 D7): dentro de Ahorro no se podía ir de lado. De Metas
  // a Reservas había que subir a la casa y volver a bajar; en el bloque
  // Gastos cambiar de lente cuesta 1 toque. ADR 104: ir de lado es la misma
  // barra que la de Gastos, no una fila de chips que parece un filtro. ADR
  // 125: sin casa, la barra es la única forma de recorrer el bloque.
  test('las cuatro lentes se alcanzan entre sí con un toque (ADR 069 D7, ADR 104, ADR 213)', async ({ page }) => {
    await seedConAhorros(page);
    await page.goto('/#metas');
    await page.waitForSelector('#sec-metas.active', { timeout: 10_000 });

    const celdas = page.locator('#sec-metas .bloque-tabs--ahorro .bloque-tabs__tab');
    // ADR 213: las cuatro modalidades, sin Todo.
    await expect(celdas).toHaveText(['Fondo', 'Reservas', 'Metas', 'Inversión']);
    await expect(celdas.nth(0)).toHaveAttribute('aria-label', 'Fondo de emergencia');
    await expect(celdas.filter({ hasText: 'Metas' })).toHaveClass(/active/);

    // De Metas a Reservas con un toque.
    await celdas.nth(1).click();
    await page.waitForSelector('#sec-apartados.active', { timeout: 5_000 });
    await expect(page.locator('#sec-apartados .bloque-tabs__tab[data-section="apartados"]'))
      .toHaveClass(/active/);
    // La barra inferior sigue diciendo el bloque mientras la de lentes dice el lugar.
    await expect(page.locator('.nav-item--mobile-only[data-section="ahorro"]')).toHaveClass(/active/);

    // ADR 321 D4: a 390 caben las cuatro en una fila; a 320 con la letra
    // grande quedan dos y dos, sin deslizar.
    const fila = async (sel) => page.locator(sel).evaluate((el) => {
      const tops = new Set([...el.querySelectorAll('.bloque-tabs__tab')].map(t => Math.round(t.getBoundingClientRect().top)));
      const caja = el.getBoundingClientRect();
      const a = el.querySelector('.bloque-tabs__tab.active').getBoundingClientRect();
      return { filas: tops.size, desliza: el.scrollWidth > el.clientWidth + 1, activaVisible: a.left >= caja.left - 1 && a.right <= caja.right + 1 };
    });
    expect(await fila('#sec-apartados .bloque-tabs')).toEqual({ filas: 1, desliza: false, activaVisible: true });

    await page.setViewportSize({ width: 320, height: 700 });
    await page.evaluate(() => { document.documentElement.style.fontSize = '20.8px'; window.location.hash = '#inversion'; });
    await page.waitForSelector('#sec-inversion.active', { timeout: 5_000 });
    await expect.poll(() => fila('#sec-inversion .bloque-tabs')).toEqual({ filas: 2, desliza: false, activaVisible: true });
  });

  // AH1: tres textos mandaban al usuario móvil a "la pestaña Fondo (arriba)",
  // que solo existe en la subnav de escritorio, y dos de ellos son estados
  // vacíos: el texto roto se le aparecía justo al usuario nuevo.
  // ADR 107 D5: la línea hermana de Metas lleva a Reservas; el Fondo ya está
  // en la barra de modalidades, justo arriba. Sigue siendo un enlace (R85).
  test('el estado vacío de Metas señala la sección hermana con un enlace, no con una posición (R85)', async ({ page }) => {
    await seedVacio(page);
    await page.goto('/#metas');
    await page.waitForSelector('#sec-metas.active', { timeout: 10_000 });

    // ORI.1b (ADR 215 D3): el aviso de Reservas es un puente bajo la acción.
    const tip = page.locator('#sec-metas .vacio-corto a.puente');
    await expect(tip).not.toContainText('pestaña');
    await expect(tip).toHaveAttribute('href', '#apartados');

    await tip.click();
    await expect(page.locator('#sec-apartados.active')).toBeVisible();
  });

  // ADR 273 D2: Más es una pantalla y se desplaza (supera el techo de 444 px
  // del ADR 069 D6). Lo que no puede pasar es que algo se corte o se salga.
  test('a 320 las líneas de Más se leen enteras (ADR 273 D2)', async ({ page }) => {
    await seedVacio(page);
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/#mas');
    await expect(page.locator('#sec-mas.active .mas-renglon[href="#config"] .mas-parte__linea'))
      .toHaveText(/^Nivel .+, avisos, familia y datos$/, { timeout: 10_000 });

    const medida = await page.evaluate(() => ({
      cortadas: [...document.querySelectorAll('#sec-mas .mas-parte__linea')].filter(l => l.scrollWidth > l.clientWidth + 1).length,
      pagina: document.documentElement.scrollWidth,
    }));
    expect(medida.cortadas).toBe(0);
    expect(medida.pagina).toBeLessThanOrEqual(320);
  });

  test('el bloque Gastos enseña sus cuatro lentes y su estado (ADR 069, ADR 179 D1)', async ({ page }) => {
    // Un fijo vencido y un límite excedido: las dos pastillas con dato.
    await sembrar(page, {
      perfil: { nombre: 'Ana', smmlv: 1750905 },
      onboarded: true,
      cuentas: CUENTAS,
      compromisos: [
        { id: 'k1', descripcion: 'Arriendo', tipo: 'fijo', monto: 1_150_000, diaPago: 1, activo: true },
      ],
      presupuestos: [
        { id: 'p1', categoria: 'Restaurantes', montoMensual: 350_000, activo: true },
      ],
      gastos: [
        // El mes local: en UTC, las últimas horas del mes ya son el siguiente.
        { id: 'g1', monto: 412_000, fecha: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-04`, categoria: 'Restaurantes' },
      ],
    });
    await page.goto('/#gast');
    await page.waitForSelector('#sec-gast.active', { timeout: 10_000 });

    const franja = page.locator('#sec-gast .bloque-tabs');
    // Ficha 07 (ADR 069 D8): dentro del bloque el ancho no aprieta como en la
    // barra, así que la portada pasa de "Lo que gastaste" a "Día a día", que es
    // el nombre que el propio filtro de categorías internas ya usaba.
    await expect(franja.locator('.bloque-tabs__label')).toHaveText([
      'Día a día', 'Fijos', 'Deudas', 'Límites',
    ]);
    await expect(franja.locator('.bloque-tabs__tab[data-section="gast"]')).toHaveClass(/active/);

    // ADR 284 D6: en el teléfono las pestañas no avisan; lo vencido y lo pasado se resuelven en Inicio.
    await expect(franja.locator('.bloque-tabs__tab[data-section="fijos"]')).toHaveAttribute('aria-label', 'Fijos');
    await expect(franja.locator('.bloque-tabs__tab[data-section="deudas"]')).toHaveAttribute('aria-label', 'Deudas');
    await expect(franja.locator('.bloque-tabs__tab[data-section="presupuesto"]')).toHaveAttribute('aria-label', 'Límites');
    await expect(franja.locator('.bloque-tabs__badge:visible')).toHaveCount(0);

    // ADR 104 D2: a 320 la barra no se desliza (medía 298px en 294).
    await page.setViewportSize({ width: 320, height: 640 });
    const desborda = await franja.evaluate(el => el.scrollWidth > el.clientWidth + 1);
    expect(desborda, 'la barra de Gastos se desliza a 320px').toBe(false);
    // Y cada nombre cabe sin puntos suspensivos.
    const cortados = await franja.locator('.bloque-tabs__label').evaluateAll(
      ls => ls.filter(l => l.scrollWidth > l.clientWidth).map(l => l.textContent));
    expect(cortados).toEqual([]);
    await page.setViewportSize({ width: 390, height: 844 });

    // La lente se abre desde la franja y la barra sigue diciendo "Gastos".
    await franja.locator('.bloque-tabs__tab[data-section="fijos"]').click();
    await page.waitForSelector('#sec-compromisos.active', { timeout: 5_000 });
    await expect(page.locator('#sec-compromisos .bloque-tabs__tab[data-section="fijos"]')).toHaveClass(/active/);
    await expect(page.locator('#sec-compromisos .bloque-tabs__tab[data-section="deudas"]')).not.toHaveClass(/active/);
    await expect(page.locator('.nav-item[data-section="gast"]')).toHaveClass(/nav-item--bloque-activo/);
    await expect(page.locator('.nav-item[data-section="mas"]')).not.toHaveClass(/active/);
  });
});

// ── DESKTOP: sidebar con grupo "Ahorro" ─────────────────────────────────────

test.describe('DIS.18 - sidebar desktop', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  // Los cuatro grupos con nombre los fijó DSK.10b (ADR 079 D6). Antes eran
  // tres: uno mudo, "Seguimiento" (cinco cosas sin naturaleza común) y
  // "Ahorro", que era rótulo de grupo y destino a la vez. Cambia el mapa,
  // no las rutas: los href son los mismos.
  test('cuatro grupos con nombre: Día a día, Compromisos, Mi dinero y Cómo voy', async ({ page }) => {
    await seedVacio(page);
    await page.goto('/#dash');
    await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });

    const grupos = await page.$$eval('#sidebar .nav-group__label', els =>
      els.map(e => e.textContent.trim()));
    expect(grupos).toEqual(['Día a día', 'Compromisos', 'Mi dinero', 'Cómo voy']);

    // Día a día: Inicio, Gastos, Calendario y Movimientos, que llegó desde
    // "Seguimiento" (un grupo que no explicaba por qué lo contenía). Aprende
    // salió de la app del adulto (ADR 101 D2).
    const diario = page.locator('.nav-group', { has: page.locator('#nav-label-diario') });
    await expect(diario.locator('a.nav-item--no-mobile, a:not(.nav-item--mobile-only)'))
      .toHaveCount(4);
    await expect(diario.locator('a[href="#dash"]')).toHaveCount(1);
    await expect(diario.locator('a[href="#aprende"]')).toHaveCount(0);
    await expect(diario.locator('a[href="#movimientos"]')).toHaveCount(1);

    // La marca es el isotipo del sprite (ADR 103; antes la "F" del ADR 040 D4).
    await expect(page.locator('#sidebar .sidebar__logo-mark use[href="#id-isotipo"]')).toHaveCount(1);
    await expect(page.locator('#sidebar .sidebar__logo-mark .marca-isotipo')).toBeVisible();

    // Compromisos reúne los dos espejos de deuda, que vivían separados.
    const compromisos = page.locator('.nav-group', { has: page.locator('#nav-label-compromisos') });
    await expect(compromisos.locator('a')).toHaveCount(2);
    await expect(compromisos.locator('a[href="#compromisos"] .nav-item__label')).toHaveText('Por pagar');
    await expect(compromisos.locator('a[href="#personales"] .nav-item__label')).toHaveText('Me deben');

    // Mi dinero: las cuentas y Ahorro con sus 4 modalidades anidadas. La fila
    // "Ahorro" abre el fondo (ADR 125); `#ahorro` no existe (ADR 213).
    const miDinero = page.locator('.nav-group', { has: page.locator('#nav-label-mi-dinero') });
    await expect(miDinero.locator('a')).toHaveCount(6);
    await expect(miDinero.locator('a').first()).toHaveAttribute('href', '#tesoreria');
    await expect(miDinero.locator('.nav-item--sub[href="#fondo"] .nav-item__label')).toHaveText('Fondo de emergencia');
    const filaAhorro = miDinero.locator('[aria-controls="nav-subnav-ahorro"]');
    await expect(filaAhorro.locator('.nav-item__label')).toHaveText('Ahorro');
    await expect(filaAhorro).toHaveAttribute('href', '#fondo');
    await expect(miDinero.locator('a[href="#ahorro"]')).toHaveCount(0);

    // Cómo voy: las que miden. Análisis sigue acá desde que se disolvió
    // "Herramientas" (NAV.B, ADR 024 D6) y Límites llega en este movimiento.
    // Tu progreso estuvo acá (APR.1d) hasta que salió del adulto (ADR 101 D2).
    const comoVoy = page.locator('.nav-group', { has: page.locator('#nav-label-como-voy') });
    await expect(comoVoy.locator('a')).toHaveCount(2);
    await expect(comoVoy.locator('a[href="#analisis"]')).toHaveCount(1);
    await expect(comoVoy.locator('a[href="#presupuesto"]')).toHaveCount(1);
    await expect(comoVoy.locator('a[href="#progreso"]')).toHaveCount(0);
  });

  test('las 4 hijas se anidan: ocultas fuera del grupo, desplegadas dentro (INT.1b)', async ({ page }) => {
    await seedVacio(page);
    await page.goto('/#dash');
    await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });

    const subnav = page.locator('#nav-subnav-ahorro');
    const trigger = page.locator('[aria-controls="nav-subnav-ahorro"]');
    await expect(subnav).toBeHidden();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');

    for (const hash of ['#fondo', '#metas', '#apartados', '#inversion']) {
      await page.evaluate((h) => { window.location.hash = h; }, hash);
      await page.waitForSelector(`${hash.replace('#', '#sec-')}.active`, { timeout: 5_000 });
      await expect(subnav).toBeVisible();
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    }

    await page.evaluate(() => { window.location.hash = '#gast'; });
    await page.waitForSelector('#sec-gast.active', { timeout: 5_000 });
    await expect(subnav).toBeHidden();
  });

  test('el nav cabe sin desbordar a 1280x799 (BUG-026, resuelto por el anidado)', async ({ page }) => {
    await seedVacio(page);
    await page.goto('/#dash');
    await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });

    const nav = page.locator('.sidebar__nav');
    const [scrollH, clientH] = await nav.evaluate(el => [el.scrollHeight, el.clientHeight]);
    expect(scrollH).toBeLessThanOrEqual(clientH);
  });

  test('la fila "Ahorro" abre el fondo y marca vigente la fila del fondo (ADR 125)', async ({ page }) => {
    await seedVacio(page);
    await page.goto('/#dash');
    await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });

    await page.click('[aria-controls="nav-subnav-ahorro"]');
    await page.waitForSelector('#sec-fondo.active', { timeout: 5_000 });
    await expect(page.locator('.nav-item--sub[data-section="fondo"]')).toHaveClass(/active/);
    await expect(page.locator('[aria-controls="nav-subnav-ahorro"]')).not.toHaveClass(/active/);
  });
});

// ── MONITOR: la barra no se pliega y el mapa se lee entero ───────────────────

test.describe('DSK.10b - la barra en monitor (ADR 079 D4/D7)', () => {
  test.use({ viewport: { width: 1920, height: 1080 } });

  // D7: hasta acá las 4 hijas solo existían mientras el hash pertenecía al
  // grupo, así que el mapa de la app no se podía leer sin navegar a Ahorro.
  test('las 4 hijas de Ahorro se ven sin estar en el grupo', async ({ page }) => {
    await seedVacio(page);
    await page.goto('/#dash');
    await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });

    await expect(page.locator('#nav-subnav-ahorro')).toBeVisible();
    await expect(page.locator('[aria-controls="nav-subnav-ahorro"]'))
      .toHaveAttribute('aria-expanded', 'true');

    // Y sigue cabiendo sin desplazamiento interno, que es lo que hacía falta
    // para poder dejarlas abiertas (BUG-026).
    const nav = page.locator('.sidebar__nav');
    const [scrollH, clientH] = await nav.evaluate(el => [el.scrollHeight, el.clientHeight]);
    expect(scrollH).toBeLessThanOrEqual(clientH);
  });

  // D4: con la sección topada en 1440 el ancho de contenido es 1376 con la
  // barra expandida y con la barra plegada. El control cambiaba once nombres
  // por cero píxeles, y la barra plegada no tiene ningún sustituto del nombre.
  test('el botón de plegar se retira y el estado guardado se ignora sin borrarse', async ({ page }) => {
    await seedVacio(page);
    await page.addInitScript(() => localStorage.setItem('fk_sidebar_collapsed', 'true'));
    await page.goto('/#dash');
    await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });

    await expect(page.locator('.sidebar__collapse-btn')).toBeHidden();
    expect(await page.evaluate(() => document.body.classList.contains('sidebar-collapsed'))).toBe(false);
    expect(await page.evaluate(() => localStorage.getItem('fk_sidebar_collapsed'))).toBe('true');
  });

  // Al angostar la ventana el usuario recupera la barra como la dejó: el
  // estado se ignoraba, no se había borrado.
  test('al bajar de 1680 vuelve el botón y con él el estado guardado', async ({ page }) => {
    await seedVacio(page);
    await page.addInitScript(() => localStorage.setItem('fk_sidebar_collapsed', 'true'));
    await page.goto('/#dash');
    await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });

    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(page.locator('.sidebar__collapse-btn')).toBeVisible();
    await expect.poll(() =>
      page.evaluate(() => document.body.classList.contains('sidebar-collapsed'))).toBe(true);
    await expect(page.locator('#nav-subnav-ahorro')).toBeHidden();

    await page.setViewportSize({ width: 1920, height: 1080 });
    await expect.poll(() =>
      page.evaluate(() => document.body.classList.contains('sidebar-collapsed'))).toBe(false);
    await expect(page.locator('#nav-subnav-ahorro')).toBeVisible();
  });
});
