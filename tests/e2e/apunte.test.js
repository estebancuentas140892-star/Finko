/**
 * apunte.test.js - "Apunte rápido", el + de Inicio en el teléfono (ADR 293):
 * qué se anota, cómo se cuenta y el formulario, una cosa por pantalla (ADR 381).
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';
import { cambiarQue, escogerQue, llenarAMano } from './helpers/registrar.js';

test.use({ viewport: { width: 390, height: 844 } });

const cta = (id, nombre, banco, saldo) => ({ id, nombre, banco, tipo: 'Ahorros', saldo, activa: true });
const BASE = {
  cuentas: [cta('a', 'Bancolombia', 'Bancolombia', 1000000), cta('b', 'Nequi', 'Nequi', 200000)],
  compromisos: [{ id: 'f', tipo: 'fijo', descripcion: 'Luz', categoria: 'Servicios públicos', monto: 90000, frecuencia: 'Mensual', diaPago: 26, activo: true, fechaCreacion: '2026-12-01' }],
};
const datos = page => page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')));

async function abrir(page, extra = {}, escribe = true) {
  await page.addInitScript(() => {
    window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { window.__escucha = this; } stop() { this.onend?.(); } abort() {} };
  });
  await page.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await sembrar(page, estadoBase({ ...BASE, ...extra }));
  await page.goto('/#dash');
  await page.waitForSelector('#sec-dash.active');
  await registrar(page, escribe);
}
/** Toca el + y, si se pide, llena un gasto a mano. */
async function registrar(page, escribe = true) {
  await page.click('.nav-item--registrar');
  await expect(page.locator('#modal-mano[data-open] #mano-titulo')).toHaveText('¿Qué quieres anotar?');
  await expect(page.locator('.modal-overlay[data-open]')).toHaveCount(1);
  if (escribe) await llenarAMano(page);
}
/** De escribir a las otras formas: hablar, un documento o un mensaje. */
const lasFormas = async (page) => { if (await page.locator('#modal-mano[data-pantalla="apunte"]').count()) await page.click('#mano-atras'); else await escogerQue(page); };
const teclas = async (page, ...cuales) => { for (const t of cuales) await page.click(`#mano-teclas [data-tecla="${t}"]`); };
const opcion = cambiarQue;
const boton = page => page.locator('#mano-pie [data-action="mano-guardar"]');
/** Escribe en qué fue y sale del campo, como al cerrar el teclado del celular. */
const nombre = async (page, texto) => { await page.fill('#mano-nombre', texto); await page.locator('#mano-nombre').blur(); };
/** Pega como el celular: con el evento, no tecla por tecla. */
const pegar = (page, texto) => page.evaluate((t) => {
  const datosPegados = new window.DataTransfer();
  datosPegados.setData('text', t);
  document.getElementById('mano-nombre').dispatchEvent(new window.ClipboardEvent('paste', { clipboardData: datosPegados, bubbles: true, cancelable: true }));
}, texto);
const decir = async (page, texto) => {
  await lasFormas(page);
  await page.click('[data-action="apunte-hablar"]');
  await page.click('[data-action="apunte-empezar"]');
  await page.waitForFunction(() => window.__escucha);
  await page.evaluate(t => window.__escucha.onresult({ results: [[{ transcript: t }]] }), texto);
  await page.click('[data-action="apunte-listo"]');
};

test('al escribir, abre en el valor de un gasto, con el teclado de Finko, y guarda sin nombre', async ({ page }) => {
  await abrir(page);
  await expect(page.locator('#mano-titulo')).toHaveText('Gasté');
  await expect(page.locator('#mano-monto')).toBeFocused();
  await expect(page.locator('#mano-monto')).toHaveAttribute('inputmode', 'none');
  await teclas(page, '1', '8', '000');
  await expect(page.locator('#mano-monto')).toHaveValue('18.000');
  await expect(page.locator('#mano-queda')).toHaveText('En Bancolombia te quedan $982.000.');
  await boton(page).click();
  await expect(page.locator('.modal-overlay[data-open]')).toHaveCount(0);
  await expect(page.locator('.fk-toast')).toContainText('Quedó en Día a día');
  await expect(page.locator('.fk-toast')).toContainText('Sin nombre, $18.000');
  await expect.poll(async () => (await datos(page)).gastos.map(g => [g.monto, g.cuentaId])).toEqual([[18000, 'a']]);
  await page.getByRole('button', { name: 'Anotar otro' }).click();
  await expect(page.locator('#mano-titulo')).toHaveText('Cuéntame tu gasto');
  await llenarAMano(page);
  await expect(page.locator('#mano-monto')).toHaveValue('');
});

test('escrito todo en una frase, pone el valor y la cuenta en su lugar', async ({ page }) => {
  await abrir(page);
  await nombre(page, 'Almuerzo 18 mil con Nequi');
  await expect(page.locator('#mano-monto')).toHaveValue('18.000');
  await expect(page.locator('#mano-nombre')).toHaveValue('Almuerzo');
  await expect(page.locator('#mano-form [data-hoja="cuenta"]')).toContainText('Nequi');
  await boton(page).click();
  await expect.poll(async () => (await datos(page)).gastos.map(g => [g.monto, g.nota, g.cuentaId, g.categoria])).toEqual([[18000, 'Almuerzo', 'b', 'Restaurantes']]);
});

test('cambiar de opción conserva el valor, la cuenta y, al volver, el nombre', async ({ page }) => {
  await abrir(page);
  await teclas(page, '5', '0', '000');
  await nombre(page, 'Cena');
  await opcion(page, 'presto');
  await expect(page.locator('#mano-monto')).toHaveValue('50.000');
  await expect(page.locator('#mano-nombre')).toHaveValue('');
  await opcion(page, 'gasto');
  await expect(page.locator('#mano-monto')).toHaveValue('50.000');
  await expect(page.locator('#mano-nombre')).toHaveValue('Cena');
});

test('sin valor dice qué falta, con las palabras de cada opción', async ({ page }) => {
  await abrir(page);
  await boton(page).click();
  await expect(page.locator('#mano-error-monto')).toHaveText('Escribe cuánto fue.');
  await opcion(page, 'presto');
  await teclas(page, '5', '0', '000');
  await boton(page).click();
  await expect(page.locator('.mano-error')).toHaveText('Escribe a quién le prestaste.');
});

test('una transferencia mueve el dinero y no cuenta como gasto', async ({ page }) => {
  await abrir(page);
  await teclas(page, '2', '0', '0', '000');
  await opcion(page, 'transferir');
  await expect(page.locator('#mano-si')).toContainText('Solo cambia de lugar. No cuenta como gasto ni como ingreso.');
  await expect(page.locator('#mano-queda')).toHaveText('Bancolombia queda en $800.000. Nequi queda en $400.000.');
  await boton(page).click();
  await expect(page.locator('.fk-toast__titulo')).toHaveText('Pasaste $200.000 a Nequi');
  await expect(page.locator('.fk-toast .escena__nombres > span')).toHaveText(['Bancolombia', 'Nequi']);
  await expect(page.locator('.fk-toast__cifra b')).toHaveText(['$800.000', '$400.000']);
  await expect.poll(async () => { const s = await datos(page); return [...s.cuentas.map(c => c.saldo), s.gastos.length]; }).toEqual([800000, 400000, 0]);
});

test('sacar efectivo crea la cuenta Efectivo, y Deshacer la quita', async ({ page }) => {
  await abrir(page);
  await teclas(page, '1', '0', '0', '000');
  await opcion(page, 'retiro');
  await expect(page.locator('label[for="mano-monto"]')).toHaveText('¿Cuánto sacaste?');
  await expect(page.locator('#mano-queda')).toContainText('Efectivo queda en $100.000');
  await boton(page).click();
  await expect.poll(async () => (await datos(page)).cuentas.map(c => [c.nombre, c.saldo])).toEqual([['Bancolombia', 900000], ['Nequi', 200000], ['Efectivo', 100000]]);
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await expect.poll(async () => (await datos(page)).cuentas.map(c => [c.nombre, c.saldo])).toEqual([['Bancolombia', 1000000], ['Nequi', 200000]]);
});

test('con una sola cuenta pregunta a dónde pasó, y la otra se agrega ahí mismo', async ({ page }) => {
  await abrir(page, { cuentas: [BASE.cuentas[1]] });
  await teclas(page, '5', '0', '000');
  await opcion(page, 'transferir');
  await expect(page.locator('#mano-cuerpo')).toContainText('Solo tienes Nequi en Finko. ¿A dónde pasó ese dinero?');
  await boton(page).click();
  await expect(page.locator('.mano-error')).toHaveText('Elige a dónde llegó.');
  await page.click('[data-hoja="otraCuenta"]');
  await expect(page.locator('#mano-mini')).toContainText('¿Cuál es la otra cuenta?');
  await page.locator('#mano-mini').getByRole('button', { name: 'Daviplata' }).click();
  await expect(page.locator('#mano-queda')).toHaveText('Nequi queda en $150.000. Daviplata queda en $50.000.');
  await boton(page).click();
  await expect.poll(async () => (await datos(page)).cuentas.map(c => [c.nombre, c.banco, c.saldo])).toEqual([['Nequi', 'Nequi', 150000], ['Daviplata', 'Daviplata', 50000]]);
});

test('"No" a "¿Lo pagas cada mes?" se recuerda la próxima vez', async ({ page }) => {
  await abrir(page);
  for (const veces of [0, 1]) {
    await teclas(page, '6', '2', '000');
    await nombre(page, 'Gimnasio');
    const pregunta = page.locator('#modal-mano [data-action="mano-no-es-fijo"]');
    await expect(pregunta).toHaveCount(veces ? 0 : 1);
    if (!veces) await pregunta.click();
    await boton(page).click();
    await expect.poll(async () => (await datos(page)).gastos.length).toBe(veces + 1);
    if (!veces) await registrar(page);
  }
});

test('una transferencia que fue para alguien más pasa a préstamo', async ({ page }) => {
  await abrir(page);
  await teclas(page, '5', '0', '000');
  await opcion(page, 'transferir');
  await page.click('[data-hoja="paraQuien"]');
  await page.locator('#mano-mini').getByRole('button', { name: /Un préstamo/ }).click();
  await expect(page.locator('#mano-titulo')).toHaveText('Presté');
  await nombre(page, 'Andrés');
  await expect(page.locator('#mano-si')).toContainText('Andrés te debe $50.000. No cuenta como gasto.');
  await boton(page).click();
  await expect(page.locator('.fk-toast')).toContainText('Quedó en Me deben');
  await expect.poll(async () => { const s = await datos(page); return [s.personales.map(p => [p.persona, p.monto]), s.cuentas[0].saldo, s.gastos.length]; }).toEqual([[['Andrés', 50000]], 950000, 0]);
});

test('"Me prestaron" sube la cuenta y queda en Deudas', async ({ page }) => {
  await abrir(page);
  await opcion(page, 'presto');
  await page.click('.apu-lado[data-tipo="deudas"]');
  await expect(page.locator('label[for="mano-monto"]')).toHaveText('¿Cuánto te prestaron?');
  await page.click('#mano-monto');
  await teclas(page, '3', '0', '000');
  await nombre(page, 'Ana');
  await expect(page.locator('#mano-queda')).toHaveText('Bancolombia sube a $1.030.000.');
  await boton(page).click();
  await expect(page.locator('.fk-toast')).toContainText('Quedó en Deudas');
  await expect.poll(async () => { const s = await datos(page); return [s.compromisos.filter(c => c.tipo === 'deuda-personal').map(c => [c.descripcion, c.saldoTotal]), s.cuentas[0].saldo]; }).toEqual([[['Ana', 30000]], 1030000]);
});

test.describe('lo que parece otra cosa', () => {
  test('un pago fijo se guarda como ese pago', async ({ page }) => {
    await abrir(page);
    await teclas(page, '9', '5', '000');
    await nombre(page, 'Pagué la luz');
    await expect(page.locator('.ano-parece')).toContainText('Esto parece un pago fijo');
    await expect(page.locator('.ano-parece')).toContainText('Luz de diciembre. Se guarda en Fijos, no en Día a día.');
    await expect(boton(page)).toHaveText('Guardar pago');
    // El valor que manda es el que se ve, también si cambia después del nombre.
    await page.click('#mano-monto');
    await teclas(page, 'borrar', '9');
    await boton(page).click();
    await expect(page.locator('.fk-toast')).toContainText('Quedó en Fijos');
    await expect.poll(async () => (await datos(page)).gastos.map(g => [g.compromisoId, g.monto])).toEqual([['f', 95009]]);
  });

  test('"No, es un gasto" lo deja en Día a día', async ({ page }) => {
    await abrir(page);
    await nombre(page, 'Pagué la luz 95 mil');
    await page.click('[data-action="apunte-no-es"]');
    await expect(page.locator('.ano-parece')).toHaveCount(0);
    await expect(boton(page)).toHaveText('Guardar');
    await boton(page).click();
    await expect(page.locator('.fk-toast')).toContainText('Quedó en Día a día');
    await expect.poll(async () => (await datos(page)).gastos.map(g => [g.compromisoId ?? null, g.monto])).toEqual([[null, 95000]]);
  });

  test('un préstamo escrito en Gasto se guarda en Me deben', async ({ page }) => {
    await abrir(page);
    await nombre(page, 'Le presté 50 mil a Andrés');
    await expect(page.locator('.ano-parece')).toContainText('Se guarda en Me deben. No cuenta como gasto.');
    await expect(page.locator('#mano-monto')).toHaveValue('50.000');
    await boton(page).click();
    await expect.poll(async () => { const s = await datos(page); return [s.personales.map(p => [p.persona, p.monto]), s.gastos.length]; }).toEqual([[['Andrés', 50000]], 0]);
  });

  test('una meta sigue en su formulario, ya llena', async ({ page }) => {
    await abrir(page);
    await nombre(page, 'Quiero juntar 4 millones para un viaje');
    await expect(page.locator('.ano-parece')).toContainText('Esto parece una meta');
    await expect(boton(page)).toHaveText('Seguir');
    await boton(page).click();
    await expect(page.locator('#mano-titulo')).toHaveText('Meta');
    await expect(page.locator('#mano-monto')).toHaveValue('4.000.000');
  });

  test('varios gastos pasan a "¿Qué anotamos?" para revisarlos', async ({ page }) => {
    await abrir(page);
    await nombre(page, 'Almuerzo 22 mil y taxi 16.800');
    await expect(page.locator('.ano-parece')).toContainText('Son 2 gastos');
    await boton(page).click();
    await expect(page.locator('#modal-anotar[data-open]')).toHaveCount(1);
    await expect(page.locator('#anotar-cuerpo')).toContainText('$38.800');
  });
});

test.describe('hablar', () => {
  test('oye, entiende y deja la hoja llena', async ({ page }) => {
    await abrir(page);
    await lasFormas(page);
    await page.click('[data-action="apunte-hablar"]');
    await expect(page.locator('.apu-ejemplos li')).toHaveCount(5);
    // Solo para hablar: sin el valor ni otras formas; la flecha vuelve a ellas.
    await expect(page.locator('#mano-monto')).toHaveCount(0);
    await expect(page.locator('#mano-pie button')).toHaveText(['Empezar a hablar']);
    await page.getByRole('button', { name: 'Volver' }).click();
    await expect(page.locator('.ent__titulo')).toBeFocused();
    await decir(page, 'le presté 50 mil a Andrés');
    await expect(page.locator('.fac__cab > b')).toHaveText('Préstamo');
    await expect(page.locator('#mano-monto')).toHaveValue('50.000');
    await expect(page.locator('#mano-nombre')).toHaveValue('Andrés');
  });

  for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
    test(`en ${nivel}, el micrófono espera a "Empezar a hablar", una pausa no lo corta y "Terminar" lee todo (ADR 338)`, async ({ page }) => {
      await abrir(page, { config: { ...estadoBase().config, nivel } });
      await lasFormas(page);
      await page.click('[data-action="apunte-hablar"]');
      await expect(page.locator('.apu-oye')).toContainText('Puedes decir');
      expect(await page.evaluate(() => Boolean(window.__escucha))).toBe(false);
      // Un doble toque no lo apaga: "Terminar" queda en el mismo lugar.
      await page.locator('[data-action="apunte-empezar"]').dblclick();
      await expect(page.locator('.apu-oye')).toContainText('Te escucho');
      await page.evaluate(() => {
        const ronda = window.__escucha;
        ronda.onresult({ results: [[{ transcript: 'almuerzo con Nequi' }]] });
        ronda.onend();
        window.__escucha.onresult({ results: [[{ transcript: '18 mil' }]] });
      });
      await expect(page.locator('.ano-oido')).toHaveText('almuerzo con Nequi 18 mil');
      await page.click('[data-action="apunte-listo"]');
      await expect(page.locator('#mano-monto')).toHaveValue('18.000');
    });
  }

  for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
    test(`en ${nivel}, lo que oyó mal se corrige y la factura se llena otra vez (ADR 338 D8)`, async ({ page }) => {
      await abrir(page, { config: { ...estadoBase().config, nivel } });
      await decir(page, 'almuerzo 80 mil con Nequi');
      await expect(page.locator('#mano-monto')).toHaveValue('80.000');
      await page.click('.apu-dicho');
      await expect(page.locator('#mano-casilla')).toHaveValue('almuerzo 80 mil con Nequi');
      await page.fill('#mano-casilla', 'almuerzo 18 mil con Bancolombia');
      await page.locator('#mano-mini').getByRole('button', { name: 'Listo' }).click();
      await expect(page.locator('#mano-monto')).toHaveValue('18.000');
      await expect(page.locator('.apu-dicho')).toContainText('almuerzo 18 mil con Bancolombia');
      await boton(page).click();
      await expect.poll(async () => (await datos(page)).gastos.map(g => [g.monto, g.cuentaId])).toEqual([[18000, 'a']]);
    });
  }

  test('si Finko entendió otra cosa, se cambia desde Corregir (ADR 347 D4)', async ({ page }) => {
    await abrir(page);
    await decir(page, 'almuerzo 18 mil con Nequi');
    const queEs = async () => { await page.click('.apu-dicho'); await page.click('#mano-mini [data-hoja="queEs"]'); };
    // La factura solo dice qué es: no lo vuelve a preguntar.
    await expect(page.locator('.fac__cab button')).toHaveCount(0);
    await queEs();
    await expect(page.locator('.que-es button')).toHaveText(['Gasto', 'Ingreso', 'Préstamo', 'Retiro', 'Transferencia', 'Otra cosa']);
    await page.click('.que-es [data-es="ingreso"]');
    await expect(page.locator('.fac__cab > b')).toHaveText('Ingreso');
    await expect(page.locator('.apu-dicho')).toBeFocused();
    await expect(page.locator('#mano-monto')).toHaveValue('18.000');
    await queEs();
    await page.click('.que-es [data-es="otra"]');
    await expect(page.locator('#mano-mini')).toBeHidden();
    await expect(page.locator('#mano-titulo')).toHaveText('¿Qué es?');
  });

  for (const [ancho, alto] of [[360, 640], [393, 787]]) {
    test(`a ${ancho} por ${alto}, todo lo que oyó se ve sin deslizar (ADR 338 D9)`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page);
      await decir(page, 'almuerzo 18 mil con Nequi');
      await expect(page.locator('#mano-monto')).toHaveValue('18.000');
      expect(await page.locator('#mano-form').evaluate(e => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(1);
    });
  }

  test('lo que no entendió se corrige sin decirlo otra vez', async ({ page }) => {
    await abrir(page);
    await decir(page, 'pues eso que te decía ayer de la cosa');
    await page.click('.apu-dicho');
    await page.fill('#mano-casilla', 'taxi 12 mil');
    await page.locator('#mano-mini').getByRole('button', { name: 'Listo' }).click();
    await expect(page.locator('#mano-monto')).toHaveValue('12.000');
    await expect(page.locator('#mano-cuerpo')).not.toContainText('Finko no entendió');
  });

  test('terminar sin decir nada deja empezar otra vez', async ({ page }) => {
    await abrir(page);
    await lasFormas(page);
    await page.click('[data-action="apunte-hablar"]');
    await page.click('[data-action="apunte-empezar"]');
    await page.waitForTimeout(600); // pasado el doble toque
    await page.click('[data-action="apunte-listo"]');
    await expect(page.locator('[data-action="apunte-empezar"]')).toBeFocused();
  });

  test('lo que no entiende lo dice y deja escribirlo', async ({ page }) => {
    await abrir(page);
    await decir(page, 'pues eso que te decía ayer de la cosa');
    await expect(page.locator('#mano-cuerpo')).toContainText('Finko no entendió');
    await expect(page.locator('.apu-dicho')).toContainText('pues eso que te decía ayer de la cosa');
    // Se puede decir otra vez o escribirlo, sin buscar nada.
    await expect(page.locator('.formas__hablar')).toBeVisible();
    // Letra clara sobre el verde: el color de los demás botones no la puede pisar.
    await expect(page.locator('.formas__hablar')).toHaveCSS('color', await page.locator('.formas__documento').evaluate(e => getComputedStyle(e).color));
    await expect(page.locator('#mano-monto')).toBeVisible();
  });
});

test('la primera foto avisa a dónde va; con el valor puesto, queda como factura', async ({ page }) => {
  await abrir(page);
  await teclas(page, '1', '8', '000');
  await page.locator('#mano-form [data-hoja="factura"]').click();
  await expect(page.locator('#mano-mini')).toContainText('Antes de la primera foto');
  const [elegir] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-action="apunte-aviso-visto"]')]);
  await elegir.setFiles({ name: 'recibo.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') });
  await expect(page.locator('#mano-form [data-hoja="factura"]')).toHaveText('Foto Guardada');
  await expect(page.locator('#mano-monto')).toHaveValue('18.000');
});

test('lo que falta va resaltado, y lo que sigue más fuerte, hasta que queda impreso (ADR 366)', async ({ page }) => {
  await abrir(page);
  const resalta = sel => page.locator(`#mano-form ${sel}`).evaluate(el => getComputedStyle(el).getPropertyValue('--resalta').trim());
  const huecos = async () => [await resalta('.mano-nombre'), await resalta('.mano-valor__campo'), await resalta('[data-hoja="categoria"] > b')];
  const [SIGUE, FALTA] = await page.evaluate(() => ['sigue', 'hueco'].map(x => getComputedStyle(document.documentElement).getPropertyValue(`--fk-tiquete-${x}`).trim()));
  expect(await huecos()).toEqual([SIGUE, FALTA, FALTA]);
  await page.fill('#mano-nombre', 'Cosas del trasteo');
  await page.locator('#mano-nombre').blur();
  expect(await huecos()).toEqual(['', SIGUE, FALTA]);
  await page.click('#mano-monto');
  await teclas(page, '1', '8', '000');
  expect(await huecos()).toEqual(['', '', SIGUE]);
  await page.locator('#mano-form [data-hoja="categoria"]').click();
  await page.locator('#mano-mini').getByRole('button', { name: 'Restaurantes' }).click();
  expect(await huecos()).toEqual(['', '', '']);
  await expect(page.locator('#mano-form .fac__total .fac__lapiz')).toBeVisible();
});

test('la categoría se escoge sin escribir, y nombra el gasto que no lleva nombre (ADR 324)', async ({ page }) => {
  await abrir(page);
  const categoria = page.locator('#mano-form [data-hoja="categoria"]');
  // Lo que falta espera en su renglón de la factura y se llena ahí mismo (ADR 347).
  await expect(categoria).toHaveText('Categoría ¿Cuál?');
  await categoria.click();
  await page.locator('#mano-mini').getByRole('button', { name: 'Restaurantes' }).click();
  await expect(categoria).toHaveText('Categoría Restaurantes');
  await expect(categoria).toBeFocused();
  await expect(page.locator('#mano-form .fac__fila--falta')).toHaveText(['Foto Opcional']);
  await page.click('#mano-monto');
  await teclas(page, '1', '8', '000');
  await boton(page).click();
  await expect(page.locator('.fk-toast')).toContainText('Restaurantes, $18.000');
  await expect.poll(async () => (await datos(page)).gastos.map(g => [g.monto, g.categoria])).toEqual([[18000, 'Restaurantes']]);
});

test('al escribir, la categoría se llena sola en los tres niveles', async ({ page }) => {
  await abrir(page, { config: { ...estadoBase().config, nivel: 'principiante' } });
  await nombre(page, 'Almuerzo');
  await expect(page.locator('#mano-form [data-hoja="categoria"]')).toHaveText('Categoría Restaurantes');
  await opcion(page, 'ingreso');
  await expect(page.locator('#modal-mano [data-hoja="categoria"]')).toHaveCount(0);
});

test('lo que se dejó a medias vuelve a su lugar', async ({ page }) => {
  await abrir(page);
  await teclas(page, '2', '5', '000');
  await nombre(page, 'Taxi');
  await page.click('#modal-mano [data-action="modal-close"]');
  await registrar(page);
  await expect(page.locator('.mano-borrador')).toContainText('Taxi, $25.000');
  await page.click('[data-action="apunte-seguir"]');
  await expect(page.locator('#mano-titulo')).toHaveText('Gasté');
  await expect(page.locator('#mano-monto')).toHaveValue('25.000');
  await expect(page.locator('#mano-nombre')).toHaveValue('Taxi');
});

test('en Día a día, "Anotar otra cosa" lleva a lo demás con lo ya escrito, y la flecha devuelve', async ({ page }) => {
  await abrir(page);
  await page.click('#modal-mano [data-action="modal-close"]');
  await page.goto('/#gast');
  await page.click('.nav-item--registrar');
  await llenarAMano(page);
  await teclas(page, '4', '0', '000');
  await page.click('#mano-cuerpo [data-action="mano-cambiar"]');
  await expect(page.locator('#mano-titulo')).toHaveText('¿Qué es?');
  await expect(page.locator('#mano-arriba')).toHaveText('Conservas lo que ya llenaste.');
  await page.click('#mano-atras');
  await expect(page.locator('#mano-titulo')).toHaveText('Gasté');
  await expect(page.locator('#mano-monto')).toHaveValue('40.000');
  await page.click('#mano-cuerpo [data-action="mano-cambiar"]');
  await page.click('[data-action="mano-tipo"][data-tipo="metas"]');
  await expect(page.locator('#mano-titulo')).toHaveText('Meta');
  await expect(page.locator('#mano-monto')).toHaveValue('40.000');
});

// ADR 381: una cosa por pantalla, con todo a la vista. Tino sale grande o no sale.
for (const [ancho, alto, conTino] of [[320, 568, true], [360, 640, true], [360, 780, true], [430, 932, true], [390, 410, false]]) {
  test(`a ${ancho} por ${alto}, qué y cómo se ven completos${conTino ? '' : ', sin Tino'}`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    await abrir(page, {}, false);
    const mirar = donde => page.evaluate((x) => {
      const ent = document.querySelector('.ent');
      const titulo = ent.querySelector('.ent__titulo').getBoundingClientRect();
      const cuadros = [...ent.querySelectorAll('.ent-cuadro')].map(e => e.getBoundingClientRect());
      const tino = ent.querySelector('.ent__tino').getBoundingClientRect();
      return { x, tapados: cuadros.filter(c => c.bottom > window.innerHeight || c.right > window.innerWidth).length, cortados: [...ent.querySelectorAll('.ent-cuadro, .ent__barra')].filter(e => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).length, tino: tino.height > 0, sobreElTitulo: tino.height > 0 && tino.top < titulo.bottom - 1 };
    }, donde);
    const bien = x => ({ x, tapados: 0, cortados: 0, tino: conTino, sobreElTitulo: false });
    await expect.poll(() => mirar('que')).toEqual(bien('que')); // espera a que la ventana termine de subir
    for (const tipo of ['gasto', 'ingreso', 'presto', 'retiro', 'transferir']) {
      await escogerQue(page, tipo);
      await expect.poll(() => mirar(tipo)).toEqual(bien(tipo));
      await page.click('.ent [data-action="mano-atras"]');
    }
  });
}

test('cada cuadro lleva a su formulario, con el color de donde queda', async ({ page }) => {
  await abrir(page, {}, false);
  for (const [tipo, pregunta, nombreDeAqui, parte] of [['gasto', 'Cuéntame tu gasto', 'Gasté', 'gast'], ['ingreso', 'Cuéntame qué te llegó', 'Me llegó', 'tesoreria'], ['presto', 'Cuéntame qué prestaste', 'Presté', 'personales'], ['retiro', 'Cuéntame qué retiraste', 'Retiré', 'tesoreria'], ['transferir', 'Cuéntame qué pasaste', 'Transferí', 'tesoreria']]) {
    await escogerQue(page, tipo);
    await expect(page.locator('.ent__titulo')).toHaveText(pregunta);
    await expect(page.locator('.ent__titulo')).toBeFocused();
    await page.click('.ent [data-action="apunte-escribir"]');
    await expect(page.locator('#mano-titulo')).toHaveText(nombreDeAqui);
    await expect(page.locator('#modal-mano')).toHaveAttribute('data-parte', parte);
    await page.click('#mano-atras');
    await page.click('.ent [data-action="mano-atras"]');
  }
});

test('deslizar a la derecha vuelve un paso; hacia abajo o poquito, no', async ({ page }) => {
  await abrir(page);
  await teclas(page, '5', '000');
  const deslizar = (dx, dy) => page.evaluate(([x, y]) => {
    const lugar = document.querySelector('.ent') ?? document.getElementById('mano-titulo');
    const toque = (cx, cy) => new window.Touch({ identifier: 1, target: lugar, clientX: cx, clientY: cy });
    lugar.dispatchEvent(new window.TouchEvent('touchstart', { bubbles: true, touches: [toque(100, 300)], changedTouches: [toque(100, 300)] }));
    lugar.dispatchEvent(new window.TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [toque(100 + x, 300 + y)] }));
  }, [dx, dy]);
  const pantalla = page.locator('#modal-mano');
  await deslizar(40, 0);
  await deslizar(120, 200);
  await expect(pantalla).toHaveAttribute('data-pantalla', 'apunte');
  await deslizar(140, 10);
  await expect(pantalla).toHaveAttribute('data-pantalla', 'como');
  await deslizar(140, 10);
  await expect(pantalla).toHaveAttribute('data-pantalla', 'que');
  await deslizar(140, 10);
  await expect(pantalla).toHaveAttribute('data-pantalla', 'que');
  // Lo que se llevaba sigue ahí.
  await llenarAMano(page, 'ingreso');
  await expect(page.locator('#mano-monto')).toHaveValue('5.000');
});

test('Leer documento deja escoger entre la cámara y un archivo', async ({ page }) => {
  await abrir(page, { config: { ...estadoBase().config, avisoFoto: '2026-12-01' } }, false);
  await escogerQue(page);
  for (const cual of ['foto', 'archivo']) {
    await page.click('[data-action="apunte-documento"]');
    const [elegir] = await Promise.all([page.waitForEvent('filechooser'), page.click(`#mano-mini [data-action="apunte-${cual}"]`)]);
    expect(elegir).toBeTruthy();
    await expect(page.locator('#mano-mini [role="dialog"]')).toBeHidden();
  }
});

for (const [ancho, alto] of [[320, 568], [360, 640], [430, 932]]) {
  test(`a ${ancho}px caben las cinco, con el teclado puesto`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    await abrir(page, { cuentas: [cta('a', 'Bancolombia de ahorros', 'Bancolombia', 1000000), cta('b', 'Nequi para el mercado', 'Nequi', 200000)] });
    await teclas(page, '1', '0', '0', '000', '000');
    for (const tipo of ['ingreso', 'transferir', 'presto', 'gasto']) {
      await opcion(page, tipo);
      // Una pregunta de 1 px es solo para el lector de pantalla: a la vista va dentro del campo.
      const seSale = await page.evaluate(() => [...document.querySelectorAll('#modal-mano :is(button, p, b, span, label)')].filter(e => e.checkVisibility() && (e.getBoundingClientRect().right > window.innerWidth + 0.5 || e.getBoundingClientRect().left < -0.5 || e.clientWidth > 1 && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline')).map(e => e.className || e.textContent));
      expect(seSale, tipo).toEqual([]);
      await expect(boton(page)).toBeInViewport({ ratio: 1 });
      await expect(page.locator('#mano-teclas [data-tecla="0"]')).toBeInViewport({ ratio: 1 });
      await expect(page.locator('#mano-monto')).toBeInViewport({ ratio: 1 });
    }
  });
}

for (const tema of ['light', 'dark']) {
  test(`en tema ${tema} se lee, con sus toques de 44 px`, async ({ page }) => {
    await page.addInitScript(t => localStorage.setItem('fk_theme', t), tema);
    await abrir(page);
    await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
    const revisar = async (donde) => {
      await page.waitForFunction(() => getComputedStyle(document.querySelector('#modal-mano')).opacity === '1');
      // Los colores cambian en 150 ms: se mide lo que queda.
      await page.waitForTimeout(250);
      expect(await page.evaluate(async () => (await window.axe.run('#modal-mano', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] })).violations.flatMap(v => v.nodes.map(n => `${v.id}: ${n.html.slice(0, 90)}`))), donde).toEqual([]);
      expect(await page.evaluate(() => [...document.querySelectorAll('#modal-mano button')].filter(b => b.checkVisibility() && Math.min(b.getBoundingClientRect().height, b.getBoundingClientRect().width) < 43.5).map(b => b.textContent.trim())), donde).toEqual([]);
    };
    await revisar('vacío');
    await teclas(page, '2', '0', '000');
    await nombre(page, 'Pagué la luz');
    await revisar('parece');
    for (const tipo of ['ingreso', 'transferir', 'presto']) { await opcion(page, tipo); await revisar(tipo); }
    await page.click('#modal-mano [data-action="modal-close"]');
    await registrar(page, false);
    await revisar('qué se anota');
    await escogerQue(page);
    await revisar('cómo se anota');
    await page.click('[data-action="apunte-documento"]');
    await revisar('de dónde sale el documento');
    await page.click('#mano-mini .mini-hoja__cerrar');
    await page.click('[data-action="apunte-hablar"]');
    await revisar('antes de hablar');
    await page.click('[data-action="apunte-empezar"]');
    await revisar('oyendo');
    await page.evaluate(() => window.__escucha.onresult({ results: [[{ transcript: 'mercado de la semana en el supermercado con mi mamá, 186 mil con Bancolombia' }]] }));
    await page.click('[data-action="apunte-listo"]');
    await revisar('lo que oyó');
    await page.click('.apu-dicho');
    await revisar('corregir lo que oyó');
  });
}

test.describe('La tarjeta de crédito (BUG-042, BUG-053 a 056 y BUG-058)', () => {
  const TARJETA = {
    id: 't', tipo: 'deuda-entidad', descripcion: 'Nubank', categoria: 'Tarjeta de crédito', saldoTotal: 900000, cuotaMensual: 100000, cupoTotal: 3000000,
    tasaEA: 0, diaPago: 20, activo: true, fechaCreacion: '2026-11-01',
  };
  const NIVELES = ['principiante', 'intermedio', 'avanzado'];

  for (const nivel of NIVELES) {
    test(`en ${nivel}, pagarla baja la deuda y sale de la cuenta que se dijo`, async ({ page }) => {
      await abrir(page, { compromisos: [TARJETA], config: { ...estadoBase().config, nivel } });
      await nombre(page, 'Pagué la tarjeta de crédito 150 mil con Nequi');
      await expect(page.locator('#mano-cuerpo')).toContainText('Esto parece un abono');
      await boton(page).click();
      await expect.poll(async () => (await datos(page)).compromisos[0].saldoTotal).toBe(750000);
      expect((await datos(page)).cuentas.map(c => c.saldo)).toEqual([1000000, 50000]);
    });

    test(`en ${nivel}, comprar con ella sube la deuda y no toca las cuentas`, async ({ page }) => {
      await abrir(page, { compromisos: [TARJETA], config: { ...estadoBase().config, nivel } });
      await nombre(page, 'Pagué el almuerzo con la Nubank 30 mil');
      await expect(page.locator('#mano-nombre')).toHaveValue('Almuerzo');
      await expect(page.locator('#mano-cuerpo')).toContainText('Una cuota');
      await boton(page).click();
      await expect.poll(async () => (await datos(page)).compromisos[0].saldoTotal).toBe(930000);
      const st = await datos(page);
      expect(st.cuentas.map(c => c.saldo)).toEqual([1000000, 200000]);
      expect(st.gastos).toMatchObject([{ monto: 30000, consumoTC: true, compromisoId: 't' }]);
    });

    test(`en ${nivel}, pegar el mensaje del banco por pagarla baja la deuda (BUG-055)`, async ({ page }) => {
      await abrir(page, { compromisos: [TARJETA], config: { ...estadoBase().config, nivel } });
      await pegar(page, 'Bancolombia le informa pago de Tarjeta de Credito por $150.000 desde cta *5678. 22/12/2026 09:12. Inquietudes al 018000931987.');
      await expect(page.locator('#anotar-titulo')).toHaveText('Un abono');
      await page.getByRole('button', { name: 'Revisar y guardar' }).click();
      await expect(page.locator('#mano-monto')).toHaveValue('150.000');
      await expect(page.locator('#mano-form [data-hoja="cuenta"]')).toContainText('Bancolombia');
      await boton(page).click();
      await expect.poll(async () => (await datos(page)).compromisos[0].saldoTotal).toBe(750000);
      expect((await datos(page)).cuentas.map(c => c.saldo)).toEqual([850000, 200000]);
    });

    test(`en ${nivel}, "debo 2 millones de la tarjeta" no se anota como compra: avisa que ya está (BUG-054)`, async ({ page }) => {
      await abrir(page, { compromisos: [TARJETA], config: { ...estadoBase().config, nivel } });
      await nombre(page, 'Debo 2 millones de la tarjeta de crédito');
      await expect(page.locator('#mano-cuerpo')).toContainText('Esto parece una deuda');
      await page.getByRole('button', { name: 'Seguir', exact: true }).click();
      await expect(page.locator('#mano-monto')).toHaveValue('2.000.000');
      await expect(page.locator('#mano-nombre')).toHaveValue('Nubank');
      await expect(page.locator('#modal-mano')).toContainText('Tarjeta Nubank ya está en Deudas');
      await expect(boton(page)).toHaveText('Guardar otra tarjeta');
      const st = await datos(page);
      expect([st.gastos.length, st.compromisos[0].saldoTotal, st.compromisos.length]).toEqual([0, 900000, 1]);
      await page.getByRole('button', { name: 'Verla' }).click();
      await expect(page.locator('#modal-mano[data-open]')).toHaveCount(0);
      await expect(page.locator('.modal-overlay[data-open]')).toContainText('Nubank');
    });

    test(`en ${nivel}, "con Bancolombia" es la cuenta y "con la Bancolombia", la tarjeta (BUG-053)`, async ({ page }) => {
      await abrir(page, { compromisos: [{ ...TARJETA, descripcion: 'Visa Bancolombia' }], config: { ...estadoBase().config, nivel } });
      await nombre(page, 'Almuerzo 30 mil con Bancolombia');
      await boton(page).click();
      await expect.poll(async () => (await datos(page)).cuentas[0].saldo).toBe(970000);
      expect((await datos(page)).compromisos[0].saldoTotal).toBe(900000);
      await registrar(page);
      await nombre(page, 'Almuerzo 30 mil con la Bancolombia');
      await boton(page).click();
      await expect.poll(async () => (await datos(page)).compromisos[0].saldoTotal).toBe(930000);
      expect((await datos(page)).cuentas[0].saldo).toBe(970000);
    });

    test(`en ${nivel}, "la tarjeta Nu" es la guardada como Nubank: pagarla la baja y deberla no la sube (BUG-058)`, async ({ page }) => {
      await abrir(page, { compromisos: [TARJETA], config: { ...estadoBase().config, nivel } });
      await nombre(page, 'Debo 2 millones de la tarjeta Nu');
      await expect(page.locator('#mano-cuerpo')).toContainText('Esto parece una deuda');
      await nombre(page, 'Pagué la tarjeta Nu, 150 mil con Bancolombia');
      await boton(page).click();
      await expect.poll(async () => (await datos(page)).compromisos[0].saldoTotal).toBe(750000);
      expect((await datos(page)).cuentas.map(c => c.saldo)).toEqual([850000, 200000]);
      await registrar(page);
      await nombre(page, 'Almuerzo 30 mil con la Nu');
      await boton(page).click();
      await expect.poll(async () => (await datos(page)).compromisos[0].saldoTotal).toBe(780000);
      expect((await datos(page)).cuentas.map(c => c.saldo)).toEqual([850000, 200000]);
    });
  }

  test('el mensaje de una compra con ella no sale de una cuenta (BUG-056)', async ({ page }) => {
    const COMPRA = 'Bancolombia: Compraste $45.900 en EXITO COLOMBIA con tu T.Cred *1234 el 22/12/2026 a las 09:12.';
    await abrir(page, { compromisos: [TARJETA] });
    await pegar(page, COMPRA);
    await expect(page.locator('#anotar-cuerpo [data-hoja="cuenta"]')).toHaveText('Pagaste con ¿Cuál?');
    await page.locator('#modal-anotar').getByRole('button', { name: /Cerrar/ }).first().click();
    await sembrar(page, estadoBase({ ...BASE, compromisos: [{ ...TARJETA, descripcion: 'Visa Bancolombia' }] }));
    await page.reload();
    await registrar(page);
    await pegar(page, COMPRA);
    await expect(page.locator('#anotar-cuerpo [data-hoja="cuenta"]')).toHaveText('Pagaste con Visa Bancolombia');
    await page.getByRole('button', { name: 'Guardar gasto' }).click();
    await expect.poll(async () => (await datos(page)).compromisos[0].saldoTotal).toBe(945900);
    expect((await datos(page)).cuentas.map(c => c.saldo)).toEqual([1000000, 200000]);
  });
});

for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
  test(`en ${nivel}, el banco con que se pagó no paga el fijo que lleva su nombre (BUG-059)`, async ({ page }) => {
    const SEGURO = { ...BASE.compromisos[0], id: 's', descripcion: 'Seguro Bancolombia', categoria: 'Seguros', monto: 50000 };
    await abrir(page, { compromisos: [SEGURO], config: { ...estadoBase().config, nivel } });
    await nombre(page, 'Mercado 50 mil con Bancolombia');
    await expect(page.locator('#mano-nombre')).toHaveValue('Mercado');
    await boton(page).click();
    await expect.poll(async () => (await datos(page)).gastos.map(g => [g.monto, g.cuentaId, g.compromisoId ?? null])).toEqual([[50000, 'a', null]]);
    await registrar(page);
    await nombre(page, 'Pagué el seguro 50 mil con Nequi');
    await expect(page.locator('#mano-cuerpo')).toContainText('Esto parece un pago fijo');
    await boton(page).click();
    await expect.poll(async () => (await datos(page)).cuentas.map(c => c.saldo)).toEqual([950000, 150000]);
    expect((await datos(page)).gastos).toHaveLength(2);
    // Ya pagado, el que sigue también se guarda.
    await registrar(page);
    await nombre(page, 'Pagué el seguro 50 mil con Nequi');
    await expect(page.locator('#mano-cuerpo')).toContainText('ya está pagado. Si guardas, queda como el de');
    await boton(page).click();
    await expect.poll(async () => (await datos(page)).cuentas.map(c => c.saldo)).toEqual([950000, 100000]);
    expect((await datos(page)).gastos).toHaveLength(3);
  });
}

test('al hablar en un teléfono bajito, lo último que se dijo queda a la vista', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await abrir(page, {}, false);
  await escogerQue(page);
  await page.click('[data-action="apunte-hablar"]');
  await expect(page.locator('.apu-oye [data-pose="oreja"]')).toBeVisible();
  await page.click('[data-action="apunte-empezar"]');
  await page.waitForFunction(() => window.__escucha);
  await page.evaluate(t => window.__escucha.onresult({ results: [[{ transcript: t }]] }), `${'pagué el mercado de la semana y '.repeat(5)}el taxi`);
  await expect(page.locator('.ano-oido__ultima')).toBeInViewport({ ratio: 1 });
});
