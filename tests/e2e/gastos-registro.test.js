/**
 * gastos-registro.test.js - Registrar gasto en el teléfono, de principio a fin
 * (GAS.3, ADR 156, tablero "Gastos · Rediseño integral").
 *
 * Lo que los unitarios no miden: que la flecha del vacío llegue al botón
 * central, que las tres etapas quepan sin desplazar, que cada día del
 * calendario caiga bajo su letra, que una cuenta sin saldo apague "Guardar
 * gasto" y que guardar deje un solo registro con todo lo elegido. Todos los
 * datos son inventados.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';

test.use({ viewport: { width: 390, height: 844 } });

const CUENTAS = [
  { id: 'c1', nombre: 'Bancolombia Ahorros', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 2_345_678, activa: true, fechaCreacion: '2026-07-01T00:00:00.000Z' },
  { id: 'c2', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 0, activa: true, fechaCreacion: '2026-07-01T00:00:00.000Z' },
];

/** El alto que le sobra al cuerpo de la hoja: 0 si cabe sin desplazar. */
const sobra = (page) => page.locator('#modal-gasto-body').evaluate(b => b.scrollHeight - b.clientHeight);

test.describe('GAS.3: Registrar gasto (ADR 156)', () => {
  test('el mes sin gastos: Tino y cuatro tejas; Mercado abre el gasto con su categoría (GAS.8c; GAS.10a, ADR 185 D2)', async ({ page }) => {
    // GAS.8c (ADR 182 D3): con un fijo anotado no va la pista de Por pagar.
    const hoy = new Date();
    const hoyIso = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
    await sembrar(page, estadoBase({
      cuentas: CUENTAS,
      compromisos: [{ id: 'f1', tipo: 'fijo', descripcion: 'Arriendo', monto: 900_000, frecuencia: 'Mensual', diaPago: hoy.getDate(), activo: true, fechaCreacion: hoyIso }],
    }));
    await page.goto('/#gast');
    const vacio = page.locator('#lista-gastos .dia-nuevo');
    await expect(vacio.locator('.dia-nuevo__titulo')).toHaveText('Aquí verás en qué se va tu dinero', { timeout: 10_000 });
    await expect(vacio.locator('.tino-sol')).toHaveAttribute('data-pose', 'anota');
    await expect(vacio.locator('.dia-nuevo__cta')).toHaveCount(0);
    await expect(vacio.locator('.dia-nuevo__teja')).toHaveText(['Mercado', 'Restaurantes', 'Bus, taxi y apps', 'Café']);
    await expect(vacio.locator('.dia-nuevo__pista')).toHaveCount(0);
    // En el teléfono el banner de propósito no se pinta encima.
    await expect(page.locator('#proposito-gast')).toBeHidden();

    await vacio.locator('.dia-nuevo__teja', { hasText: 'Mercado' }).click();
    const form = page.locator('#modal-gasto[data-open] #form-gasto[data-etapas]');
    await expect(form).toBeVisible();
    await expect(form.locator('[name="categoria"][value="Mercado"]')).toBeChecked();
  });

  test('de principio a fin en papel (GAS.20e, ADR 209 D6): cuánto, en qué fue, qué fue, saldo que no alcanza, otra fecha, nota y un solo registro', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: CUENTAS }));
    await page.goto('/#gast');
    await page.locator('.nav-item--registrar').click();
    await page.click('[data-escaner-a-mano]');
    const form = page.locator('#form-gasto');

    // 1. Monto: el teclado de Finko y nada más; la cifra se escribe en el papel.
    await expect(form.locator('.kp__k')).toHaveCount(12, { timeout: 10_000 });
    await expect(form.locator('[data-kp-sistema]')).toHaveCount(0);
    await expect(form.locator('.etapas')).toHaveCount(0);
    for (const t of ['4', '5', '000']) await form.locator(`[data-tecla="${t}"]`).click();
    await expect(form.locator('#gasto-monto')).toHaveValue('45.000');
    await expect(form.locator('#gasto-papel-monto .papel__monto')).toHaveText('$45.000');
    await expect(form.locator('#gasto-papel-falta')).toHaveText('Falta la categoría');
    expect(await sobra(page)).toBe(0);
    await form.locator('[data-gasto-seguir="monto"]').click();

    // 2. "¿En qué fue?": todas en dos columnas; ningún nombre pasa de dos
    // líneas y Entretenimiento va en una.
    await expect(form.locator('#gasto-cat-q')).toHaveText('¿En qué fue?');
    await expect(form.locator('.tejas__area')).toHaveCount(0);
    expect(await sobra(page)).toBe(0);
    const partidas = await form.locator('.teja-op__t').evaluateAll(ts => ts
      .filter(t => t.getBoundingClientRect().height > parseFloat(getComputedStyle(t).lineHeight) * 2.5)
      .map(t => t.textContent));
    expect(partidas).toEqual([]);
    const entret = form.locator('.teja-op__t', { hasText: 'Entretenimiento' });
    expect(await entret.evaluate(t => t.getBoundingClientRect().height <= parseFloat(getComputedStyle(t).lineHeight) * 1.5)).toBe(true);
    await form.locator('.teja-op', { hasText: 'Bus, taxi y apps' }).click();

    // 3. "¿Qué fue?": Taxi depende del momento, así que "¿Fue una necesidad
    // o un deseo?" aparece debajo y el papel lo pide en su pastilla.
    await expect(form.locator('#gasto-detalle-q')).toHaveText('¿Qué fue?');
    await expect(form.locator('#gasto-detalle-q')).toHaveAttribute('aria-label', '¿Qué fue? Bus, taxi y apps');
    await expect(form.locator('#gasto-papel-categoria')).toHaveText('Bus, taxi y apps');
    const detalle = form.locator('[data-etapa="detalle"]');
    await detalle.locator('.chip-cat', { hasText: 'Taxi' }).click();
    await expect(form).toHaveAttribute('data-etapa-actual', 'detalle');
    await expect(form.locator('#gasto-papel-detalle .papel__pastilla--falta')).toHaveText('¿Necesidad o deseo?');
    const deseo = detalle.locator('[data-caracter-grupo] .chip-cat', { hasText: 'Deseo' });
    await expect(deseo).toBeVisible();
    const taxi = await detalle.locator('.chip-cat', { hasText: 'Taxi' }).boundingBox();
    expect((await deseo.boundingBox()).y).toBeGreaterThan(taxi.y + taxi.height - 1);
    expect(await sobra(page)).toBe(0);
    await deseo.click();

    // 4. El papel completo: cada dato una vez y un solo botón.
    await expect(form.locator('#gasto-papel-detalle .papel__v')).toHaveText('Taxi');
    await expect(form.locator('#gasto-papel-detalle .papel__pastilla')).toHaveText('Deseo');
    await expect(form.locator('#gasto-papel-monto .papel__monto')).toHaveText('$45.000');
    await expect(form.locator('.recibo__pie button:visible')).toHaveCount(1);
    expect(await sobra(page)).toBe(0);

    // "Sale de": Nequi en $0 va en ámbar y la bandeja ofrece completar con Bancolombia.
    await form.locator('#gasto-papel-cuenta').click();
    await form.locator('#gasto-mini-cuenta .cuenta-pago__opcion', { hasText: 'Nequi' }).click();
    await expect(form.locator('#gasto-papel-cuenta .papel__sub')).toHaveText('Tiene $0, faltan $45.000');
    await expect(form.locator('#gasto-completa-t')).toHaveText('¿Con qué completas los $45.000?');
    await expect(form.locator('#gasto-completa .cuenta-pago__sub')).toHaveText(['Pone $45.000, te quedan $2.300.678']);
    await expect(form.locator('.recibo__pie [type="submit"]')).toBeDisabled();
    // ORI.1g (ADR 215 D5): mientras falte, el primario es "Elegir otra cuenta",
    // antes de "Guardar gasto", y abre la hoja de "Sale de".
    await expect(form.locator('.recibo__pie button:visible')).toHaveText(['Elegir otra cuenta', 'Guardar gasto']);
    await form.locator('.recibo__otra').click();
    await form.locator('#gasto-mini-cuenta .cuenta-pago__opcion', { hasText: 'Bancolombia' }).click();
    await expect(form.locator('#gasto-completa')).toBeHidden();
    await expect(form.locator('.recibo__otra')).toBeHidden();
    await expect(form.locator('#gasto-papel-cuenta .papel__sub')).toHaveText('Te quedan $2.300.678');

    // "Otra fecha": cada día bajo su letra, y el elegido queda.
    await form.locator('#gasto-papel-fecha').click();
    await form.locator('#gasto-mini-fecha .chip-fecha', { hasText: 'Otra fecha' }).click();
    const descentrados = await form.locator('#gasto-calendario').evaluate((cal) => {
      const letras = [...cal.querySelectorAll('.calf__nombre')].map(n => { const r = n.getBoundingClientRect(); return r.left + r.width / 2; });
      const malos = [];
      for (const fila of cal.querySelectorAll('.calf__semana:not(.calf__semana--nombres)')) {
        [...fila.children].forEach((celda, i) => {
          const dia = celda.querySelector('.calf__dia');
          if (!dia) return;
          const rango = document.createRange();
          rango.selectNodeContents(dia);
          const texto = rango.getBoundingClientRect();
          if (Math.abs(texto.left + texto.width / 2 - letras[i]) > 1.5) malos.push(dia.textContent);
        });
      }
      return malos;
    });
    expect(descentrados).toEqual([]);
    const primero = form.locator('#gasto-calendario [data-calf-dia$="-01"]');
    const fecha = await primero.getAttribute('data-calf-dia');
    await primero.click();
    await expect(form.locator('[name="fecha"]')).toHaveValue(fecha);

    // Nota: en "Agrega si quieres"; se escribe y queda en el papel.
    await form.locator('#gasto-papel-nota').click();
    // GAS.10d (ADR 185 D5): "Nota", el campo y "Listo"; la factura no se mueve.
    await expect(form.locator('#gasto-mini-nota .mini-hoja__sub')).toHaveCount(0);
    await form.locator('#gasto-nota').fill('Con el equipo');
    await form.locator('#gasto-mini-nota .mini-hoja__pie .btn').click();
    await expect(form.locator('#gasto-papel-nota .papel__v-fila')).toHaveText('Con el equipo');

    await form.locator('.recibo__pie [type="submit"]').click();
    await expect(page.locator('#modal-gasto[data-open]')).toHaveCount(0);
    await expect.poll(async () => {
      const st = await leerEstado(page);
      return { gastos: st.gastos.length, saldo: st.cuentas.find(c => c.id === 'c1').saldo, nequi: st.cuentas.find(c => c.id === 'c2').saldo };
    }).toEqual({ gastos: 1, saldo: 2_300_678, nequi: 0 });
    const [gasto] = (await leerEstado(page)).gastos;
    expect(gasto).toMatchObject({ monto: 45_000, categoria: 'Bus, taxi y apps', subcategoriaId: 'transp-taxi', caracter: 'gusto', cuentaId: 'c1', fecha, nota: 'Con el equipo' });
  });

  test('ADR 258 y 262: "Datos de la factura" en su hoja; el negocio arriba; la hora va con la fecha, lo que te devolvieron bajo lo que pagaste, y queda en el gasto', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: CUENTAS }));
    await page.goto('/#gast');
    await page.locator('.nav-item--registrar').click();
    await page.click('[data-escaner-a-mano]');
    const form = page.locator('#form-gasto');
    await expect(form.locator('.kp__k')).toHaveCount(12, { timeout: 10_000 });
    for (const t of ['3', '3', '1', '0', '0']) await form.locator(`[data-tecla="${t}"]`).click();
    await form.locator('[data-gasto-seguir="monto"]').click();
    await form.locator('.teja-op', { hasText: 'Mercado' }).click();
    await form.locator('[data-etapa="detalle"] .chip-cat', { hasText: 'Supermercado' }).click();

    await expect(form.locator('#gasto-papel-compra .papel__mas-s')).toHaveText('El negocio, la hora, el cambio y el NIT');
    await form.locator('#gasto-papel-compra').click();
    const mini = form.locator('#gasto-mini-compra');
    await expect(mini).toBeVisible();
    // ADR 263: el negocio va arriba en la factura, bajo el sello de Finko.
    await expect(form.locator('#gasto-papel-negocio')).toBeHidden();
    await mini.locator('[name="compraNegocio"]').fill('Éxito Laureles');
    await mini.locator('[name="compraHora"]').fill('18:42');
    await mini.locator('[name="compraPagaste"]').fill('50000');
    await expect(mini.locator('[data-compra-cambio]')).toHaveText('Te devolvieron $16.900');
    await mini.locator('[name="compraFactura"]').fill('FE-12345');
    await mini.locator('[name="compraNit"]').fill('900123456-8');
    await mini.locator('.mini-hoja__pie .btn').click();

    await expect(form.locator('#gasto-papel-negocio')).toHaveText('Éxito Laureles');
    await expect(form.locator('#gasto-papel-fecha .papel__sub')).toHaveText('6:42 p. m.');
    await expect(form.locator('#gasto-papel-pagaste .papel__sub')).toHaveText('Te devolvieron $16.900');
    await expect(form.locator('#gasto-papel-factura')).toContainText('N.º FE-12345');
    await form.locator('.recibo__pie [type="submit"]').click();
    await expect(page.locator('#modal-gasto[data-open]')).toHaveCount(0);
    await expect.poll(async () => (await leerEstado(page)).gastos?.at(-1)?.compra)
      .toEqual({ negocio: 'Éxito Laureles', hora: '18:42', pagaste: 50_000, factura: 'FE-12345', nit: '900123456-8' });
  });

  test('a 320 x 568 el papel se recoge en la tira, se abre con "Sigues en" y en el papel completo el par se apila (GAS.20e, ADR 209 D3 y D4)', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await sembrar(page, estadoBase({ cuentas: CUENTAS }));
    await page.goto('/#gast');
    await page.locator('.nav-item--registrar').click();
    await page.click('[data-escaner-a-mano]');
    const form = page.locator('#form-gasto');
    await expect(form.locator('.kp__k')).toHaveCount(12, { timeout: 10_000 });
    for (const t of ['4', '5', '000']) await form.locator(`[data-tecla="${t}"]`).click();
    await expect(form).toHaveClass(/form-papel--tira/);
    const tira = form.locator('[data-gasto-tira]');
    await expect(tira.locator('[data-tira-t]')).toHaveText('$45.000');
    await expect(tira.locator('[data-tira-s]')).toHaveText('Falta la categoría');
    await tira.click();
    await expect(form).toHaveClass(/form-papel--abierta/);
    await expect(form.locator('[data-sigues-t]')).toHaveText('¿Cuánto gastaste?');
    await expect(form.locator('[data-sigues-b-t]')).toHaveText('Escribir');
    await form.locator('[data-gasto-sigues-b]').click();
    await expect(form).not.toHaveClass(/form-papel--abierta/);
    await expect(form).toHaveClass(/form-papel--tira/);
    // "Listo" se alcanza deslizando la bandeja.
    const listo = form.locator('[data-gasto-seguir="monto"]');
    await listo.scrollIntoViewIfNeeded();
    await expect(listo).toBeInViewport();
    await listo.click();
    await form.locator('.teja-op', { hasText: 'Restaurantes' }).click();
    await form.locator('[data-etapa="detalle"] .chip-cat', { hasText: 'Almuerzo de trabajo' }).click();
    await expect(form).toHaveAttribute('data-etapa-actual', 'revisar');
    await expect(form).not.toHaveClass(/form-papel--tira/);
    // "Bancolombia" no cabe a media fila: "Sale de" y "Fecha", uno debajo del otro.
    await expect(form.locator('.papel__par')).toHaveClass(/papel__par--apilado/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    await expect(form.locator('.recibo__pie [type="submit"]')).toBeInViewport();
  });
});
