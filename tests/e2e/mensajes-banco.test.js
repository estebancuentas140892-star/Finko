/**
 * mensajes-banco.test.js - los pagos que avisa tu banco, en el navegador de
 * verdad (MEJ.4, ADR 231).
 *
 * Cubre:
 * - "Un mensaje del banco" en Registrar abre la hoja en "pegar"; leer el
 *   mensaje muestra el valor, el lugar y la fecha, y "Registrar como gasto"
 *   abre el gasto con todo puesto. Solo se guarda al confirmar.
 * - "Compartir con Finko": la app abre en `/?fk_texto=...`, borra el texto de
 *   la dirección y muestra lo que dice el mensaje.
 * - Un mensaje de dinero que entró lleva a "Anotar como ingreso".
 * - A 320, 360, 375, 393 y 430 px, y con la letra del teléfono al 130 %, nada
 *   se sale de la hoja y los botones miden al menos 44 px.
 *
 * Los mensajes son sintéticos: los escribe la prueba.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';
import { abrirHojaDelComputador } from './helpers/registrar.js';

test.use({ viewport: { width: 390, height: 844 } });

const CUENTA = { id: 'bc', nombre: 'Ahorros', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 1_000_000, activa: true, fechaCreacion: '2026-01-01' };
const COMPRA = 'Bancolombia: Compraste $45.900,00 en EXITO con tu T.Deb *1234, el 16/12/2026 a las 15:32. Saldo disponible $954.100';
const LLEGO = 'Nequi: Recibiste $50.000 de MARIA LOPEZ';

const quieta = page => page.waitForFunction(() => document.getAnimations()
  .every(a => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity));

async function abrirPegar(page, estado = estadoBase({ cuentas: [CUENTA] })) {
  await sembrar(page, estado);
  await page.goto('/#dash');
  await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
  await abrirHojaDelComputador(page, 'mensaje');
  await expect(page.locator('#modal-escaner[data-open]')).toHaveCount(1);
  await expect(page.locator('#modal-escaner-title')).toHaveText('Un mensaje que te llegó');
  await expect(page.locator('#modal-escaner [data-escaner-estado="pegar"]')).toBeVisible();
}

test.describe('Un mensaje del banco (ADR 231)', () => {
  test('pegar y leer: el valor, el lugar y la fecha; el gasto abre con todo puesto y se guarda al confirmar', async ({ page }) => {
    await abrirPegar(page);
    await page.fill('#escaner-mensaje', COMPRA);
    await page.click('#modal-escaner [data-escaner-form-mensaje] [type="submit"]');
    const resultado = page.locator('#modal-escaner [data-escaner-estado="resultado"]');
    await expect(resultado).toBeVisible();
    await expect(resultado.locator('.escaner__total-valor')).toHaveText('$45.900');
    await expect(resultado.locator('.escaner__campo', { hasText: 'Lugar' })).toContainText('Exito');
    await expect(resultado.locator('.escaner__campo', { hasText: 'Fecha' })).toContainText('16 de dic');

    await resultado.locator('[data-target-action="nuevo-gasto"]').click();
    await expect(page.locator('#modal-escaner[data-open]')).toHaveCount(0);
    await expect(page.locator('#modal-gasto[data-open]')).toHaveCount(1);
    expect((await leerEstado(page)).gastos).toHaveLength(0);
    // Con la categoría puesta (Exito es mercado), el teléfono salta a revisar.
    await expect(page.locator('#form-gasto')).toHaveAttribute('data-etapa-actual', 'revisar');
    await page.locator('#form-gasto [type="submit"]').click();
    await expect.poll(async () => (await leerEstado(page)).gastos.length).toBe(1);
    const [gasto] = (await leerEstado(page)).gastos;
    // ADR 263: el comercio va arriba en la factura, no en la nota.
    expect(gasto).toMatchObject({ monto: 45900, fecha: '2026-12-16', categoria: 'Mercado', nota: '', compra: { negocio: 'Exito' } });
  });

  test('"Compartir con Finko": abre "¿Qué anotamos?" con el mensaje, lo borra de la dirección y el ingreso se guarda en un toque (ADR 275)', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
    await page.goto(`/?fk_texto=${encodeURIComponent(LLEGO)}#dash`);
    const hoja = page.locator('#modal-anotar[data-open]');
    await expect(hoja.locator('#anotar-titulo')).toHaveText('Tu ingreso', { timeout: 10_000 });
    expect(new URL(page.url()).search).toBe('');
    await expect(hoja).toContainText('$50.000');
    await expect(hoja).toContainText('De Maria Lopez');
    // El mensaje es de Nequi y esa cuenta no está: se agrega o se elige otra.
    await hoja.getByRole('button', { name: 'Guardar y agregar cuenta' }).click();
    await expect.poll(async () => (await leerEstado(page)).ingresosPuntuales?.length ?? 0).toBe(1);
    expect((await leerEstado(page)).cuentas.at(-1)).toMatchObject({ banco: 'Nequi', saldo: 50000 });
  });

  test('un mensaje sin pago lo dice y deja pegar otro', async ({ page }) => {
    await abrirPegar(page);
    await page.fill('#escaner-mensaje', 'Tu clave dinamica es 123456');
    await page.click('#modal-escaner [data-escaner-form-mensaje] [type="submit"]');
    const resultado = page.locator('#modal-escaner [data-escaner-estado="resultado"]');
    await expect(resultado).toContainText('No encontré un pago');
    await resultado.locator('[data-action="escanear-pegar"]').click();
    await expect(page.locator('#modal-escaner [data-escaner-estado="pegar"]')).toBeVisible();
  });
});

test.describe('La hoja del mensaje en cada ancho de teléfono', () => {
  for (const ancho of [320, 360, 375, 393, 430]) {
    test(`a ${ancho} px y con la letra al 130 % nada se sale, ni al pegar ni con el resultado`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 740 });
      await page.addInitScript(() => {
        document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '20.8px'; });
      });
      await abrirPegar(page);
      const desbordes = () => page.evaluate(() => {
        const hoja = document.querySelector('#modal-escaner');
        const fuera = [...hoja.querySelectorAll('.escaner *')].filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && (r.right > window.innerWidth + 0.5 || r.left < -0.5);
        });
        return { pagina: document.documentElement.scrollWidth - window.innerWidth, fuera: fuera.map(el => el.className || el.tagName) };
      });
      await quieta(page);
      expect(await desbordes()).toEqual({ pagina: 0, fuera: [] });

      await page.fill('#escaner-mensaje', COMPRA);
      await page.click('#modal-escaner [data-escaner-form-mensaje] [type="submit"]');
      await expect(page.locator('#modal-escaner [data-escaner-estado="resultado"]')).toBeVisible();
      await quieta(page);
      expect(await desbordes()).toEqual({ pagina: 0, fuera: [] });
      for (const caja of await page.locator('#modal-escaner .escaner__boton').evaluateAll(els => els.map(e => e.getBoundingClientRect().height))) {
        expect(caja).toBeGreaterThanOrEqual(44);
      }
    });
  }
});
