/**
 * boton-central.test.js - el "+" del teléfono según la sección (ADR 293 y
 * 324). Cada sección pregunta lo suyo; qué se va a anotar solo se pregunta en
 * Inicio (apunte.test.js) y donde no se anota nada propio. Solo registra: lo
 * que ya existe se paga o se abona en su sección (ADR 298).
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';

test.use({ viewport: { width: 390, height: 844 } });

const CUENTA = { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 500000, activa: true, fechaCreacion: '2026-07-01T00:00:00.000Z' };

const LUGARES = [
  ['fondo', 'Fondo', '¿Cuánto guardas?'], ['apartados', 'Reserva', '¿Para qué es la reserva?'], ['metas', 'Meta', '¿Qué quieres lograr?'],
  ['inversion', 'Inversión', '¿Qué inversión es?'], ['personales', 'Me deben', '¿A quién le prestaste?'],
];

for (const [hash, nombre, titulo] of LUGARES) {
  test(`en #${hash} pregunta "${titulo}", y a mano abre ${nombre}`, async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
    await page.goto(`/#${hash}`);
    await page.waitForSelector(`#sec-${hash}.active`, { timeout: 10_000 });
    const central = page.locator('.nav-item--registrar');
    await expect(central).toHaveAttribute('aria-label', 'Registrar: gasto, ingreso, pago o ahorro');
    await central.click();
    await expect(page.locator('.modal-overlay[data-open]')).toHaveCount(1);
    await expect(page.locator('#anotar-titulo')).toHaveText(titulo);
    await page.click('#anotar-cuerpo [data-action="mano-abrir"]');
    await expect(page.locator('#modal-mano[data-open] #mano-titulo')).toHaveText(nombre);
    await expect(page.locator('.modal-overlay[data-open]')).toHaveCount(1);
  });
}

// ── EL + SEGÚN LA SECCIÓN (ADR 293) ──────────────────────────────

const HOY = '2026-12-22';
const DEUDA = { id: 'd', tipo: 'deuda-entidad', descripcion: 'Davivienda', categoria: 'Libre inversión', saldoTotal: 900000, cuotaMensual: 150000, tasa: 0, diaPago: 18, frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-12-01' };
const ARRIENDO = { id: 'f', tipo: 'fijo', descripcion: 'Arriendo', categoria: 'Arriendo', monto: 300000, frecuencia: 'Mensual', diaPago: 26, activo: true, fechaCreacion: '2026-12-01' };
const datos = page => page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')));

async function abrirEn(page, hash, extra = {}, detalle = '') {
  await page.clock.setFixedTime(new Date(`${HOY}T10:00:00`));
  await sembrar(page, estadoBase({ cuentas: [CUENTA], compromisos: [DEUDA, ARRIENDO], ...extra }));
  await page.goto(`/#${hash}`);
  await page.reload();
  await page.waitForSelector('.section.active');
  if (detalle) {
    await page.locator(detalle).first().click();
    await page.click('.sidebar--hoja .nav-item--registrar');
  } else await page.click('.nav-item--registrar');
  await expect(page.locator(':is(#modal-anotar, #modal-mano)[data-open]')).toHaveCount(1);
  await expect(page.locator('.modal-overlay[data-open]')).toHaveCount(1);
}
const guardar = page => page.click('#mano-pie [data-action="mano-guardar"]');

for (const [hash, titulo, formas] of [
  ['fijos', '¿Qué pago fijo es?', ['Foto o PDF de la factura', 'Hablar', 'Pegar mensaje']],
  ['deudas', '¿Qué deuda es?', ['Hablar', 'Foto o PDF', 'Pegar mensaje']],
  ['presupuesto', '¿Cuál es tu límite?', ['Hablar']],
]) {
  test(`en #${hash} pregunta "${titulo}"`, async ({ page }) => {
    await page.addInitScript(() => { window.SpeechRecognition ??= class {}; });
    await abrirEn(page, hash);
    await expect(page.locator('#anotar-titulo')).toHaveText(titulo);
    await expect(page.locator('#modal-anotar')).toHaveAttribute('data-parte', hash);
    await expect(page.locator('.ano-forma')).toHaveText(formas);
    await page.click('[data-action="anotar-otra-cosa"]');
    await expect(page.locator('#modal-mano[data-open] #mano-titulo')).toHaveText('¿Qué es?');
  });
}

test('en Día a día no pregunta qué se va a anotar: es un gasto (ADR 324)', async ({ page }) => {
  await abrirEn(page, 'gast');
  await expect(page.locator('#modal-mano[data-open] #mano-titulo')).toHaveText('¿En qué te lo gastaste?');
  await expect(page.locator('.ent-cuadro > b')).toHaveText(['Hablar', 'Leer documento', 'Mensaje', 'A mano']);
  await expect(page.locator('.ent [data-action="modal-close"]')).toBeVisible(); // no hay a dónde volver
  await page.click('.ent [data-action="apunte-mensaje"]');
  await expect(page.locator('#modal-anotar[data-open]')).toHaveCount(1);
});

for (const hash of ['tesoreria', 'movimientos', 'agenda', 'analisis']) {
  test(`en #${hash}, donde no se anota nada propio, el + es el de Inicio`, async ({ page }) => {
    await abrirEn(page, hash);
    // En Mis cuentas ya viene la transferencia, y se puede volver a escoger otra cosa.
    if (hash === 'tesoreria') { await expect(page.locator('#mano-titulo')).toHaveText('Cuéntame qué pasaste'); await page.click('.ent [data-action="mano-atras"]'); }
    await expect(page.locator('#modal-mano[data-open] #mano-titulo')).toHaveText('¿Qué quieres anotar?');
    await expect(page.locator('.ent-cuadro > b')).toHaveText(['Gasté', 'Recibí', 'Presté', 'Retiré', 'Transferí']);
  });
}

for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
  test(`en ${nivel}, el + de Fijos y el de Deudas solo registran: lo que falta se paga en la lista`, async ({ page }) => {
    await abrirEn(page, 'fijos', { config: { nivel, semanaVista: '2099-01-01' } });
    await expect(page.locator('#anotar-cuerpo')).toContainText('¿Qué quieres crear?');
    await expect(page.locator('#anotar-cuerpo [data-tipo]:not([data-tipo="fijos"])')).toHaveCount(0);
    await expect(page.locator('#modal-anotar')).not.toContainText('Arriendo de diciembre');
    await page.click('#modal-anotar [data-action="modal-close"]');
    await page.goto('/#deudas');
    await page.click('.nav-item--registrar');
    await expect(page.locator('#anotar-cuerpo')).toContainText('¿A quién le debes?');
    await expect(page.locator('#anotar-cuerpo [data-tipo]:not([data-tipo="deudas"])')).toHaveCount(0);
    await expect(page.locator('#modal-anotar')).not.toContainText('Davivienda');
    await page.click('#modal-anotar [data-action="modal-close"]');
    await page.goto('/#fijos');
    await page.locator('[data-action="fijo-pagar"][data-id="f"]').first().click();
    await expect.poll(async () => (await datos(page)).gastos.map(g => [g.compromisoId, g.monto])).toEqual([['f', 300000]]);
  });
}

test('en Fijos, nombrar uno que ya existe guarda cuánto llegó, sin pagarlo', async ({ page }) => {
  await abrirEn(page, 'fijos');
  await page.fill('#anotar-texto', 'Arriendo 320 mil');
  await expect(page.locator('#anotar-cuerpo')).toContainText('Queda su valor en Fijos, sin pagar.');
  await expect(page.locator('#anotar-pie button')).toHaveText(['Guardar el valor']);
  await page.click('#anotar-pie [data-action="anotar-pagar-despues"]');
  await expect.poll(async () => { const s = await datos(page); return [s.gastos.length, s.compromisos.find(c => c.id === 'f').monto]; }).toEqual([0, 320000]);
});

test('en Fijos, decir que ya lo pagó lo deja pagado', async ({ page }) => {
  await abrirEn(page, 'fijos');
  await page.fill('#anotar-texto', 'Arriendo 300 mil');
  await expect(page.locator('#anotar-cuerpo')).toContainText('Ya tiene ese valor en Fijos.');
  await expect(page.locator('#anotar-pie button')).toHaveText(['Listo']);
  await page.fill('#anotar-texto', 'Pagué el arriendo, 300 mil');
  await page.locator('#anotar-pie').getByRole('button', { name: 'Guardar pago' }).click();
  await expect.poll(async () => (await datos(page)).gastos.map(g => [g.compromisoId, g.monto])).toEqual([['f', 300000]]);
});

test('en Deudas, un valor o un crédito dicho es una deuda nueva; "aboné" sigue siendo un abono', async ({ page }) => {
  await abrirEn(page, 'deudas');
  await page.fill('#anotar-texto', 'Un crédito de 5 millones a 24 cuotas');
  await expect(page.locator('.ano-tarjeta')).toHaveAttribute('data-parte', 'deudas');
  await expect(page.locator('.ano-parece')).toHaveCount(0);
  await expect(page.locator('#anotar-cuerpo')).toContainText('$5.000.000');
  await page.fill('#anotar-texto', 'Aboné 100 mil a Davivienda');
  await expect(page.locator('#anotar-cuerpo')).toContainText('Va a tu deuda');
  await page.click('#anotar-pie .ini-boton--dinero');
  await expect(page.locator('#mano-queda')).toHaveText('Quedas debiendo $800.000.');
  await guardar(page);
  await expect.poll(async () => (await datos(page)).compromisos.find(c => c.id === 'd').saldoTotal).toBe(800000);
});

for (const [que, titulo, mensaje] of [
  ['un pago es un abono', 'Un abono', 'Bancolombia: Pagaste $150.000 a Davivienda desde tu cuenta *5678 el 22/12/2026 a las 09:12.'],
  ['una compra con la tarjeta de crédito es un gasto', 'Tu gasto', 'Bancolombia: Compraste $45.900 en EXITO COLOMBIA con tu T.Cred *1234 el 22/12/2026 a las 09:12.'],
]) {
  test(`en Deudas, el mensaje de ${que}`, async ({ page }) => {
    await abrirEn(page, 'deudas', { compromisos: [DEUDA, { ...DEUDA, id: 't', descripcion: 'Bancolombia', categoria: 'Tarjeta de crédito', cupoTotal: 3000000 }] });
    await page.fill('#anotar-texto', mensaje);
    await expect(page.locator('#anotar-titulo')).toHaveText(titulo);
    if (titulo === 'Tu gasto') await expect(page.locator('#anotar-cuerpo')).toContainText('Esto parece un gasto');
  });
}

test('en Fijos se crea uno por lo que es', async ({ page }) => {
  await abrirEn(page, 'fijos');
  await page.click('[data-clase="servicio"]');
  await expect(page.locator('label[for="mano-nombre"]')).toHaveText('¿Qué servicio es?');
  await page.fill('#mano-monto', '48000');
  await page.fill('#mano-nombre', 'Gas');
  await page.click('[data-campo="cada"][data-valor="Bimestral"]');
  await guardar(page);
  await expect.poll(async () => (await datos(page)).compromisos.filter(c => c.id !== 'f' && c.tipo === 'fijo').map(c => [c.descripcion, c.frecuencia, c.categoria])).toEqual([['Gas', 'Bimestral', 'Servicios públicos']]);
});

test('en Deudas se agrega lo que se le debe a una persona, con su fecha', async ({ page }) => {
  await abrirEn(page, 'deudas');
  await page.click('[data-clase="persona"]');
  await page.fill('#mano-monto', '200000');
  await page.fill('#mano-nombre', 'Ana');
  await page.click('#mano-form [data-hoja="dia"]');
  await page.click('#mano-mini [data-campo="diaPago"][data-valor="30"]');
  await expect(page.locator('#mano-form [data-hoja="dia"]')).toContainText('El 30 de diciembre');
  await guardar(page);
  await expect.poll(async () => (await datos(page)).compromisos.filter(c => c.tipo === 'deuda-personal').map(c => [c.saldoTotal, c.fechaInicio])).toEqual([[200000, '2026-12-30']]);
});

test('en Límites se pone uno de una sola parte', async ({ page }) => {
  await abrirEn(page, 'presupuesto', { gastos: [{ id: 'g', monto: 46000, categoria: 'Restaurantes', subcategoriaId: 'rest-domicilio', nota: 'Pizza', fecha: '2026-12-10', cuentaId: 'c1' }] });
  await page.click('[data-solo="parte"]');
  await page.fill('#mano-monto', '80000');
  await page.click('#mano-form [data-campo="categoria"][data-valor="Restaurantes"]');
  await guardar(page);
  await expect(page.locator('#mano-error-parte')).toHaveText('Elige cuál parte.');
  await page.click('[data-campo="subcategoriaId"][data-valor="rest-domicilio"]');
  await expect(page.locator('#mano-queda')).toContainText('Te quedan $34.000');
  await guardar(page);
  await expect.poll(async () => (await datos(page)).presupuestos.map(p => [p.categoria, p.soloParte, p.subcategorias])).toEqual([['Restaurantes', true, { 'rest-domicilio': 80000 }]]);
});

test('lo que no es de la sección lo dice, y se queda donde estaba', async ({ page }) => {
  await abrirEn(page, 'deudas');
  await page.fill('#anotar-texto', 'Almuerzo 18 mil');
  await expect(page.locator('.ano-parece')).toContainText('Esto parece un gasto');
  await expect(page.locator('.ano-parece')).toContainText('Se guarda en Día a día. Tú sigues en Deudas.');
  await page.click('#anotar-pie .ini-boton--dinero');
  await expect(page.getByText('Quedó en Día a día')).toBeVisible();
  await expect(page).toHaveURL(/#deudas$/);
  await expect.poll(async () => (await datos(page)).gastos.map(g => g.monto)).toEqual([18000]);
});

test('"No, es una deuda" pregunta cuál, con el valor puesto', async ({ page }) => {
  await abrirEn(page, 'deudas');
  await page.fill('#anotar-texto', 'Almuerzo 18 mil');
  await page.click('[data-action="anotar-no-es"]');
  await expect(page.locator('#mano-arriba')).toHaveText('¿Qué deuda es?');
  await page.click('[data-clase="persona"]');
  await expect(page.locator('#mano-monto')).toHaveValue('18.000');
});

test('dentro de una deuda, el + registra otra: esa se abona en su hoja', async ({ page }) => {
  await abrirEn(page, 'deudas', {}, '[data-action="deuda-ver"][data-id="d"]');
  await expect(page.locator('#anotar-titulo')).toHaveText('¿Qué deuda es?');
  await expect(page.locator('#modal-anotar')).not.toContainText('Davivienda');
  await page.click('[data-clase="persona"]');
  await page.fill('#mano-monto', '200000');
  await page.fill('#mano-nombre', 'Ana');
  await guardar(page);
  await expect.poll(async () => (await datos(page)).compromisos.map(c => [c.descripcion, c.saldoTotal ?? null])).toEqual([['Davivienda', 900000], ['Arriendo', null], ['Ana', 200000]]);
  // La copia de la barra se fue con la hoja: queda un solo botón de Registrar.
  await expect(page.locator('.nav-item--registrar')).toHaveCount(1);
});

test('dentro de un pago fijo, la barra también lleva a otra sección', async ({ page }) => {
  await abrirEn(page, 'fijos', {}, '[data-action="fijo-ver"][data-id="f"]');
  await expect(page.locator('#anotar-titulo')).toHaveText('¿Qué pago fijo es?');
  await page.click('#modal-anotar [data-action="modal-close"]');
  await page.locator('[data-action="fijo-ver"][data-id="f"]').first().click();
  await page.click('.sidebar--hoja a[href="#dash"]');
  await expect(page.locator('.modal-overlay[data-open]')).toHaveCount(0);
  await expect(page).toHaveURL(/#dash$/);
});

test('la primera foto avisa a dónde va antes de abrir la cámara', async ({ page }) => {
  await abrirEn(page, 'gast');
  await page.click('[data-action="apunte-documento"]');
  await page.click('[data-action="apunte-archivo"]');
  await expect(page.locator('#mano-mini')).toContainText('Antes de la primera foto');
  const [elegir] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-action="apunte-aviso-visto"]')]);
  expect(elegir).toBeTruthy();
});

for (const ancho of [320, 360, 430]) {
  test(`a ${ancho}px caben todas las secciones`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 780 });
    for (const hash of ['gast', 'fijos', 'deudas', 'presupuesto', 'fondo', 'apartados', 'metas', 'inversion', 'personales', 'tesoreria']) {
      await abrirEn(page, hash, { compromisos: [{ ...DEUDA, descripcion: 'Cooperativa de ahorro y crédito de los trabajadores del departamento' }, ARRIENDO] });
      const seSale = await page.evaluate(() => [...document.querySelectorAll('.modal-overlay[data-open] :is(button, p, b, span):not(.ent__tino)')].filter(e => e.checkVisibility() && (e.getBoundingClientRect().right > window.innerWidth + 0.5 || e.getBoundingClientRect().left < -0.5 || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline')).map(e => e.className || e.textContent));
      expect(seSale, hash).toEqual([]);
      const partidas = await page.evaluate(() => [...document.querySelectorAll('#modal-anotar .mano-teja > b')].flatMap(b => [...b.textContent.matchAll(/\S+/g)].filter(({ index, 0: palabra }) => {
        const r = document.createRange();
        r.setStart(b.firstChild, index);
        r.setEnd(b.firstChild, index + palabra.length);
        return r.getClientRects().length > 1;
      }).map(m => m[0])));
      expect(partidas, hash).toEqual([]);
    }
  });
}

// ── LA BARRA DE ABAJO (ADR 307) ──────────────────────────────────

test('la barra va de borde a borde y solo Principiante lee "Registrar"', async ({ page }) => {
  for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
    await abrirEn(page, 'gast', { config: { nivel } });
    await page.click('.modal-overlay[data-open] [data-action="modal-close"]');
    const barra = await page.locator('#sidebar').boundingBox();
    expect([barra.x, barra.width, barra.y + barra.height], nivel).toEqual([0, 390, 844]);
    await expect(page.locator('#sidebar .nav-item--registrar .nav-item__label')).toBeVisible({ visible: nivel === 'principiante' });
    await expect(page.locator('#sidebar .nav-item--registrar')).toHaveAccessibleName(/^Registrar/);
    const mas = await page.locator('#sidebar .nav-item__fab').boundingBox();
    // ADR 352: la tecla sale un poco por encima de la barra, y su nombre va a la altura de los demás.
    expect(barra.y - mas.y, `el + sale en ${nivel}`).toBeGreaterThan(1);
    expect(barra.y - mas.y, `el + no tapa la lista en ${nivel}`).toBeLessThan(8);
    if (nivel === 'principiante') {
      const [suyo, otro] = await page.locator('#sidebar').evaluate(b => ['.nav-item--registrar', '[data-section="ahorro"]'].map(s => b.querySelector(`${s} .nav-item__label`).getBoundingClientRect().top));
      expect(Math.abs(suyo - otro)).toBeLessThanOrEqual(1);
    }
    await expect(page.locator('#sidebar .nav-item--bloque-activo, #sidebar .nav-item.active').first()).toHaveCSS('color', 'rgb(255, 220, 120)');
  }
});

test('la curva de la barra no corta la marca de Inicio ni la de Más', async ({ page }) => {
  await abrirEn(page, 'gast');
  await page.click('.modal-overlay[data-open] [data-action="modal-close"]');
  await expect(page.locator('#sidebar')).toHaveCSS('border-radius', '28px 28px 0px 0px');
  for (const ancho of [320, 360, 393, 430]) {
    await page.setViewportSize({ width: ancho, height: 780 });
    for (const seccion of ['dash', 'mas']) {
      await page.evaluate((h) => { location.hash = `#${h}`; }, seccion);
      // La marca mide 38 de ancho: a 25 px del borde, la curva ya va plana.
      await expect.poll(() => page.evaluate(() => {
        const fila = document.querySelector('#sidebar [role="group"]');
        const marca = getComputedStyle(fila, '::after');
        const centro = fila.getBoundingClientRect().left + new window.DOMMatrix(marca.transform).m41 + parseFloat(marca.width) / 2;
        return Math.round(Math.min(centro, window.innerWidth - centro)) - 19;
      }), `${seccion} a ${ancho}`).toBe(25);
    }
  }
});

test('la marca se para sobre la ventana abierta, con su ícono en dorado', async ({ page }) => {
  await abrirEn(page, 'gast');
  await page.click('.modal-overlay[data-open] [data-action="modal-close"]');
  for (const [hash, dueno] of [['dash', 'dash'], ['deudas', 'gast'], ['metas', 'ahorro'], ['agenda', 'mas']]) {
    await page.evaluate((h) => { location.hash = `#${h}`; }, hash);
    await expect(page.locator(`#sec-${{ deudas: 'compromisos' }[hash] ?? hash}`)).toHaveClass(/active/);
    await expect.poll(() => page.evaluate((d) => {
      const fila = document.querySelector('#sidebar [role="group"]');
      const marca = getComputedStyle(fila, '::after');
      const centro = fila.getBoundingClientRect().left + new window.DOMMatrix(marca.transform).m41 + parseFloat(marca.width) / 2;
      const icono = [...document.querySelectorAll(`#sidebar [data-section="${d}"] .nav-item__icon`)].find(e => e.checkVisibility()).getBoundingClientRect();
      return marca.opacity === '1' && Math.abs(centro - (icono.left + icono.width / 2)) < 1;
    }, dueno), hash).toBe(true);
    const metal = await page.evaluate(() => [...document.querySelectorAll('#sidebar .nav-item__icon')].filter(e => e.checkVisibility()).map(e => [e.closest('.nav-item').dataset.section, getComputedStyle(e).fill.includes('barra-oro'), [...e.children].filter(u => getComputedStyle(u).display !== 'none').map(u => u.getAttribute('href')).join()]));
    expect(metal, hash).toEqual([['dash', 'inicio'], ['gast', 'gastos'], ['ahorro', 'ahorro'], ['mas', 'mas']].map(([sec, dibujo]) => [sec, sec === dueno, `#i-barra-${dibujo}`]));
  }
});
