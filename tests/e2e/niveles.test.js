/**
 * NIV.1 (ADR 230): niveles de experiencia. En Principiante, Análisis cuenta
 * el mes en sencillo con consejos (ADR 266) y "Ver el análisis completo" muestra lo de
 * siempre; el nivel se cambia en "Tu perfil" (en el computador, en Ajustes) y se guarda en `config.nivel`.
 */
import { test, expect } from '@playwright/test';
import { sembrar, sembrarSiVacio, estadoBase, leerEstado } from './helpers/estado.js';
import { hacer, abrirLaCaja } from './helpers/registrar.js';

const CUENTA = { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 1_500_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' };

const hoyISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const conDatos = (config = {}) => {
  const hoy = hoyISO();
  return estadoBase({
    cuentas: [CUENTA],
    gastos: [
      { id: 'g1', fecha: hoy, monto: 180_000, categoria: 'Mercado', cuentaId: 'c1', descripcion: 'Mercado' },
      { id: 'g2', fecha: hoy, monto: 42_000, categoria: 'Restaurantes', cuentaId: 'c1', descripcion: 'Almuerzo' },
    ],
    ingresosPuntuales: [{ id: 'i1', fecha: `${hoy.slice(0, 8)}01`, monto: 2_000_000, descripcion: 'Salario', categoria: 'Salario', cuentaId: 'c1' }],
    config: { ultimaVersionVista: 9999, ...config },
  });
};

test.describe('teléfono', () => {
  test.use({ viewport: { width: 393, height: 873 }, hasTouch: true });

  test('Principiante: Ahorro sin Inversión y sin hueco en las pestañas (ADR 230 D12)', async ({ page }) => {
    await sembrar(page, conDatos({ nivel: 'principiante' }));
    await page.goto('/#metas');
    const riel = page.locator('#sec-metas .bloque-tabs');
    await expect(riel.locator('[data-section="inversion"]')).toBeHidden();
    const tabs = riel.locator('.bloque-tabs__tab:visible');
    await expect(tabs).toHaveCount(3);
    // Las tres llenan el riel: el borde derecho de Metas llega al del riel.
    const finRiel = await riel.evaluate(el => {
      const r = el.getBoundingClientRect();
      return r.right - parseFloat(getComputedStyle(el).paddingRight);
    });
    const finMetas = await riel.locator('[data-section="metas"]').evaluate(el => el.getBoundingClientRect().right);
    expect(Math.abs(finRiel - finMetas)).toBeLessThan(3);
  });

  test('Principiante: Inicio dice cuánto puedes gastar, y el ojo lo tapa (ADR 230 D15, ADR 314)', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
    await sembrarSiVacio(page, { ...conDatos({ nivel: 'principiante' }),
      compromisos: [{ id: 'k1', descripcion: 'Arriendo', tipo: 'fijo', categoria: 'Vivienda', monto: 600_000, frecuencia: 'Mensual', diaPago: 28, activo: true, fechaCreacion: '2026-12-01T15:00:00.000Z' }],
      ahorro: { fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 200_000 }, compromisoMensual: 0, aportes: [] } });
    await page.goto('/#dash');
    // 1.500.000 menos 200.000 del fondo y 600.000 del arriendo.
    await expect(page.locator('#hero-saldo-label')).toHaveText('Puedes gastar');
    await expect(page.locator('#saldo-total')).toHaveText('$700.000');
    await expect(page.locator('#panel-falta .linea')).toHaveText([/^Son \$70\.000 para cada\sdía, sin tocar tu fondo\.$/, /^Recuerda: debes pagar \$600\.000 hasta el\s31\. No te gastes ese dinero\.$/]);
    await expect(page.locator('#saldo-partes .ini-parte--total')).toContainText('Incluye lo de tu fondo');
    await expect(page.locator('#saldo-partes b')).toHaveText(['$1.500.000', '$200.000']);
    await expect(page.locator('#panel-atencion-hoy .gru-cosa__que')).toHaveText('Arriendo');
    await expect(page.locator('#panel-atencion-hoy .gru-franja')).toContainText('Vence');
    // Con el ojo puesto no queda ninguna cifra.
    await page.locator('#sec-dash [data-action$="saldo-visibilidad"]:visible').first().click();
    await expect(page.locator('#saldo-total')).toHaveText('$••••••');
    expect(await page.locator('#sec-dash').innerText()).not.toMatch(/\$\s?\d/);
  });

  test('Principiante sin pagos anotados: el total, sin prometer, y un toque para anotarlos (ADR 314)', async ({ page }) => {
    await sembrar(page, conDatos({ nivel: 'principiante' }));
    await page.goto('/#dash');
    await expect(page.locator('#hero-saldo-label')).toHaveText('En total tienes');
    await expect(page.locator('#saldo-total')).toHaveText('$1.500.000');
    await expect(page.locator('#sec-dash')).not.toContainText('Puedes gastar');
    // La casilla repetiría la misma cifra.
    await expect(page.locator('#saldo-partes .ini-parte--total')).toHaveCount(0);
    await page.getByRole('button', { name: 'Anota tus pagos y te decimos cuánto de esto puedes gastar.' }).click();
    await expect(page.locator('#modal-anotar[data-open]')).toBeVisible();
    await expect(page.locator('#modal-anotar h2').first()).toHaveText('Un pago fijo');
  });

  test('Principiante: así va tu mes, con consejos, el completo a un toque y de vuelta', async ({ page }) => {
    await sembrar(page, conDatos({ nivel: 'principiante' }));
    await page.goto('/#analisis');
    const esencial = page.locator('#panel-analisis .ana-esencial');
    await expect(esencial.locator('.ana-esencial__pregunta')).toHaveText(['Te entró', 'Salió', 'Te queda', '¿En qué se fue?', 'Fíjate en esto']);
    await expect(esencial.locator('.ana-esencial__cifra')).toHaveText(['$2.000.000', '$222.000', '$1.778.000']);
    await expect(esencial.locator('.ana-esencial__cat-nombre')).toHaveText(['Mercado', 'Restaurantes']);
    // ADR 266 D2: Mercado es lo que más pesa, y Finko lo dice.
    await expect(esencial.locator('[data-consejo="una-cosa"]')).toContainText('Mercado es lo que más pesa');
    await expect(esencial.locator('.ana-esencial__tino')).toBeVisible();
    // Sin desbordes a lo ancho.
    expect(await page.locator('#panel-analisis').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);

    await esencial.locator('[data-action="analisis-ver-completo"]').click();
    await expect(page.locator('#panel-analisis .ana-esencial')).toHaveCount(0);
    await expect(page.locator('#panel-analisis .ana-lentes')).toBeVisible();
    const volver = page.locator('#panel-analisis [data-action="analisis-ver-esencial"]');
    await expect(volver).toBeFocused();
    await volver.click();
    await expect(page.locator('#panel-analisis .ana-esencial')).toBeVisible();
  });

  test('Principiante: usar una meta no es "Salió más de lo que entró", y se dice aparte (ADR 295 D1)', async ({ page }) => {
    const usada = { id: 'g3', fecha: hoyISO(), monto: 3_000_000, categoria: 'Otros', descripcion: 'Viaje', metaId: 'm1', sinEfectoSaldo: true, cuentaId: null };
    const st = conDatos({ nivel: 'principiante' });
    await sembrar(page, { ...st, gastos: [...st.gastos, usada] });
    await page.goto('/#analisis');
    const esencial = page.locator('#panel-analisis .ana-esencial');
    await expect(esencial.locator('.ana-esencial__cifra')).toHaveText(['$2.000.000', '$222.000', '$1.778.000']);
    await expect(esencial.locator('[data-consejo="gasta-mas"]')).toHaveCount(0);
    await expect(esencial.locator('[data-consejo="ahorros"]')).toContainText('Usaste lo que habías guardado');
  });

  test('Tu perfil: el nivel se cambia con un toque, sin cerrar la hoja, y se guarda (ADR 384)', async ({ page }) => {
    await sembrarSiVacio(page, conDatos());
    await page.goto('/#dash');
    await page.locator('#perfil-boton').click();
    const hoja = page.locator('#modal-perfil');
    const escogido = hoja.locator('[data-nivel][aria-pressed="true"]');
    await expect(escogido).toHaveText('Intermedio');
    const antes = await leerEstado(page);
    const alto = () => hoja.locator('.hoja-perfil').evaluate(el => el.offsetHeight);
    const altoAntes = await alto();
    for (const [nombre, id, frase] of [
      ['Avanzado', 'avanzado', 'Todo lo de Intermedio'], ['Principiante', 'principiante', 'Lo esencial'],
      ['Intermedio', 'intermedio', 'Más control'], ['Principiante', 'principiante', 'Lo esencial'],
    ]) {
      await hoja.getByRole('button', { name: nombre, exact: true }).click();
      await expect(escogido).toHaveText(nombre);
      await expect(escogido).toBeFocused();
      await expect(hoja.locator('#perfil-nivel-frase')).toContainText(frase);
      await expect(hoja).toHaveAttribute('data-open', '');
      // La hoja no crece: las teclas no se mueven bajo el dedo.
      expect(await alto()).toBe(altoAntes);
      await expect.poll(async () => (await leerEstado(page)).config.nivel).toBe(id);
      // La app de atrás ya cambió: "Registrar" escrito es solo de Principiante.
      await expect(page.locator('[data-pieza="nombre-registrar"]')).toHaveJSProperty('hidden', id !== 'principiante');
    }
    // Nada de lo anotado cambia, y sigue al volver a abrir.
    const despues = await leerEstado(page);
    expect([despues.cuentas, despues.gastos]).toEqual([antes.cuentas, antes.gastos]);
    await page.reload();
    await page.locator('#perfil-boton').click();
    await expect(escogido).toHaveText('Principiante');
    await hoja.locator('[data-action="modal-close"]').click();
    await expect(hoja).not.toHaveAttribute('data-open', '');

    await page.goto('/#analisis');
    await expect(page.locator('#panel-analisis .ana-esencial')).toBeVisible();
    // En Ajustes no se repite; Buscar lleva a la hoja.
    await page.goto('/#config');
    await expect(page.locator('.config-yo')).toBeVisible();
    await expect(page.locator('[data-action="config-nivel"]')).toHaveCount(0);
    await page.goto('/#mas');
    await page.locator('#sec-mas [data-action="buscar-abrir"]').click();
    await page.locator('#buscar-campo').fill('nivel');
    await page.locator('#modal-buscar [data-parte="nivel"]').click();
    await expect(hoja).toHaveAttribute('data-open', '');
    await expect(escogido).toHaveText('Principiante');
  });

  test('Tu perfil en un celular bajito: Ajustes se alcanza con el dedo (ADR 384)', async ({ page }) => {
    await sembrar(page, conDatos({ nivel: 'avanzado' }));
    for (const [width, height, cabe] of [[320, 568, false], [360, 740, true], [393, 740, true]]) {
      await page.setViewportSize({ width, height });
      await page.goto('/#dash');
      await page.reload();
      await page.locator('#perfil-boton').click();
      const cuerpo = page.locator('#perfil-hoja-body');
      await expect(cuerpo).toBeVisible();
      const sobra = await cuerpo.evaluate(el => el.scrollHeight - el.clientHeight);
      if (cabe) expect(sobra, `${width} x ${height}`).toBeLessThanOrEqual(0);
      else {
        expect(await cuerpo.evaluate(el => getComputedStyle(el).overflowY)).toBe('auto');
        await cuerpo.hover();
        await page.mouse.wheel(0, 900);
      }
      await expect(cuerpo.locator('.hoja-perfil__fila').last()).toBeInViewport({ ratio: 1 });
    }
  });

  for (const tema of ['light', 'dark']) for (const [ancho, letra] of [[320, 100], [360, 100], [393, 100], [430, 100], [320, 130], [393, 130]]) {
    test(`Tu perfil a ${ancho} px, letra al ${letra} %, ${tema}: los niveles caben enteros (ADR 384)`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 800 });
      await page.addInitScript(([l, t]) => {
        localStorage.setItem('fk_theme', t);
        document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = `${l}%`; });
      }, [letra, tema]);
      await sembrar(page, conDatos());
      await page.goto('/#dash');
      await page.locator('#perfil-boton').click();
      await expect(page.locator('#modal-perfil[data-open]')).toBeVisible();
      const mal = await page.evaluate(async () => {
        await document.fonts.ready;
        const problemas = [];
        for (const t of document.querySelectorAll('#modal-perfil [data-nivel]')) {
          const c = t.getBoundingClientRect();
          const rango = document.createRange(); rango.selectNodeContents(t.querySelector('span'));
          const r = rango.getClientRects();
          if (r.length !== 1 || r[0].left < c.left || r[0].right > c.right) problemas.push(`no cabe ${t.textContent.trim()}`);
          if (c.height < 44 || c.right > window.innerWidth) problemas.push(`tamaño ${t.textContent.trim()}`);
        }
        return problemas;
      });
      expect(mal).toEqual([]);
    });
  }
});

// ADR 399: quien ya usaba Finko y nunca escogió tema.
for (const nivel of ['principiante', 'intermedio', 'avanzado']) for (const ancho of [320, 393, 1440]) {
  test(`${nivel} a ${ancho} px, sin tema escogido: Finko va como el aparato, y lo escogido manda (ADR 399)`, async ({ page }) => {
    const claro = () => page.evaluate(() => document.body.classList.contains('light-theme'));
    await page.setViewportSize({ width: ancho, height: 850 });
    await page.emulateMedia({ colorScheme: 'light' });
    await sembrarSiVacio(page, conDatos({ nivel }));
    for (const seccion of ['dash', 'gast', 'analisis']) {
      await page.goto(`/#${seccion}`);
      await expect(page.locator(`#sec-${seccion}.active`)).toBeVisible();
      expect(await claro(), seccion).toBe(true);
    }
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect.poll(claro).toBe(false);
    expect(await page.evaluate(() => localStorage.getItem('fk_theme'))).toBeNull();

    await page.goto('/#dash');
    if (ancho === 1440) await page.locator('#topbar .topbar__theme').click();
    else {
      await page.locator('#perfil-boton').click();
      await page.locator('#modal-perfil [data-tema="light"]').click();
    }
    await expect.poll(claro).toBe(true);
    await page.reload();
    await expect(page.locator('#sec-dash.active')).toBeVisible();
    expect(await claro()).toBe(true);
  });
}

test('escritorio: Principiante ve te entró, salió y te queda como una cuenta', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await sembrar(page, conDatos({ nivel: 'principiante' }));
  await page.goto('/#analisis');
  const esencial = page.locator('#panel-analisis .ana-esencial');
  await expect(esencial).toBeVisible();
  await expect(esencial.locator('.ana-esencial__respuesta')).toHaveCount(3);
  // Las tres cifras en una sola tarjeta, una debajo de otra, con la cifra a la
  // derecha de su nombre (ADR 266 D1).
  const filas = await esencial.locator('.ana-esencial__respuesta').evaluateAll(els => els.map((e) => {
    const r = e.getBoundingClientRect();
    const c = e.querySelector('.ana-esencial__cifra').getBoundingClientRect();
    return { top: r.top, derecha: Math.abs(r.right - c.right) };
  }));
  expect(filas[1].top).toBeGreaterThan(filas[0].top);
  expect(filas[2].top).toBeGreaterThan(filas[1].top);
  for (const f of filas) expect(f.derecha).toBeLessThan(2);

  await esencial.locator('[data-action="analisis-ver-completo"]').click();
  await expect(page.locator('#panel-analisis > .ana-esencial__volver')).toBeVisible();
  await expect(page.locator('#panel-analisis .score-hero')).toBeVisible();
});

test('Intermedio (quien ya usaba Finko) ve Análisis como siempre', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await sembrar(page, conDatos());
  await page.goto('/#analisis');
  await expect(page.locator('#panel-analisis .score-hero')).toBeVisible();
  await expect(page.locator('#panel-analisis .ana-esencial, #panel-analisis .ana-esencial__volver')).toHaveCount(0);
});

test.describe('pagar en otra moneda (ADR 230 D17)', () => {
  const USD = { tasa: 3500, fecha: '2026-12-22', fuente: 'BANREP', indirecta: false, consultada: '2026-12-22T09:00:00Z' };
  const estado = nivel => estadoBase({
    cuentas: [CUENTA],
    compromisos: [{ id: 'gym', tipo: 'fijo', descripcion: 'Gimnasio', categoria: 'Deporte', monto: 99_000, diaPago: 28, frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-12-01' }],
    config: { ultimaVersionVista: 9999, nivel, avisoFoto: '2026-12-01', cotizaciones: { tasas: { USD }, catalogo: null } },
  });
  const boton = (page, name) => page.getByRole('button', { name });
  const caja = page => page.locator('#modal-anotar[data-open]');

  async function abrir(page, nivel) {
    await page.route(/frankfurter|datos\.gov/, r => r.abort());
    await page.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
    await sembrarSiVacio(page, estado(nivel));
    await page.goto('/#fijos');
    await expect(page.locator('#sec-compromisos.active')).toBeVisible();
  }
  async function contar(page, frase) {
    await abrirLaCaja(page);
    await page.fill('#anotar-texto', frase);
  }
  /** Los tres lugares del teléfono donde se ofrece: un gasto a mano, un fijo nuevo y corregir uno. */
  async function seOfrece(page, cuantas) {
    await page.goto('/#movimientos');
    await hacer(page, 'registrar-abrir-hoja');
    await page.click('#modal-anotar [data-action="mano-abrir"][data-tipo="gasto"]');
    await page.click('[data-action="mano-mas"]');
    await expect(boton(page, /Factura/)).toBeVisible();
    await expect(boton(page, /Pagué en otra moneda/)).toHaveCount(cuantas);
    await page.goto('/#fijos');
    await page.reload();
    await contar(page, 'Hosting 40 mil cada mes el 15');
    await expect(caja(page)).toContainText('$40.000');
    await expect(boton(page, 'Me lo cobran en otra moneda')).toHaveCount(cuantas);
    await page.reload();
    await page.locator('#sec-compromisos [data-action="fijo-ver"][data-id="gym"]').first().click();
    await boton(page, 'Corregir').click();
    await expect(page.locator('#fijo-corregir-nombre')).toBeVisible();
    await expect(boton(page, 'Me lo cobran en otra moneda')).toHaveCount(cuantas);
  }

  test.describe('teléfono', () => {
    test.use({ viewport: { width: 393, height: 873 }, hasTouch: true });

    for (const nivel of ['intermedio', 'avanzado']) {
      test(`${nivel}: se ofrece`, async ({ page }) => {
        await abrir(page, nivel);
        await seOfrece(page, 1);
      });
    }

    test('Principiante: no se ofrece, pero lo dicho en dólares se entiende y desde ahí sí', async ({ page }) => {
      await abrir(page, 'principiante');
      await seOfrece(page, 0);
      await page.reload();
      await contar(page, 'Netflix 10 dólares cada mes el 26');
      await expect(caja(page)).toContainText('USD 10, con el dólar a $3.500 de hoy');
      // Lo que ya viene en dólares se puede corregir.
      await expect(caja(page).getByRole('button', { name: 'En dólares' })).toBeVisible();
      await caja(page).getByRole('button', { name: 'Guardar pago fijo' }).click();
      await expect.poll(async () => (await leerEstado(page)).compromisos.at(-1)).toMatchObject({ descripcion: 'Netflix', moneda: 'USD', montoOriginal: 10, monto: 35_000 });
      await seOfrece(page, 1);
    });
  });

  test('computador: el pago fijo nuevo la ofrece desde Intermedio', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await abrir(page, 'principiante');
    const otra = page.locator('#form-gasto-fijo [data-moneda="otra"]');
    const nuevo = async () => {
      await page.evaluate(() => { const b = document.createElement('button'); b.dataset.action = 'nuevo-gasto-fijo'; document.body.appendChild(b); b.click(); b.remove(); });
      await expect(page.locator('#gfijo-monto')).toBeVisible();
    };
    await nuevo();
    await expect(otra).toHaveCount(0);
    await page.goto('/#config');
    await page.reload();
    await page.locator('.config-nivel__opcion').filter({ hasText: 'Intermedio' }).first().click();
    await expect.poll(async () => (await leerEstado(page)).config.nivel).toBe('intermedio');
    await page.goto('/#fijos');
    await nuevo();
    await expect(otra).toBeVisible();
  });
});
