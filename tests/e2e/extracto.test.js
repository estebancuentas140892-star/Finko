/**
 * extracto.test.js - el informe del mes en PDF, con forma de extracto (ADR 240).
 *
 * Cubre en el navegador:
 * - D1: cada mes de Movimientos ofrece "Informe en PDF" junto a "Descargar
 *   para Excel", en el escritorio y en el teléfono.
 * - D2 y D3: el botón baja el PDF de "Tu informe" del mes, con la ecuación
 *   y el aviso de que no es un documento bancario.
 * - D1: los filtros puestos no cambian el PDF: cuenta el mes entero.
 */

import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { sembrar, estadoBase } from './helpers/estado.js';

const HOY = new Date('2026-11-20T10:00:00');
const CREADA = '2025-01-01T00:00:00.000Z';

const CUENTAS = [
  { id: 'c1', nombre: 'Bancolombia Ahorros', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 1_250_000, activa: true, fechaCreacion: CREADA },
  { id: 'c2', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 300_000, activa: true, fechaCreacion: CREADA },
];

// Empezó con 1.000.000 en Bancolombia: entró la nómina (400.000) y salieron el mercado (150.000).
const GASTOS = [
  { id: 'g1', monto: 150_000, categoria: 'Mercado', descripcion: 'Éxito', fecha: '2026-11-10', cuentaId: 'c1', nota: '', fechaCreacion: '2026-11-10T09:00:00.000Z' },
];
const INGRESOS = [
  { id: 'i1', monto: 400_000, descripcion: 'Nómina', categoria: 'Salario', fecha: '2026-11-15', cuentaId: 'c1', fechaCreacion: '2026-11-15T09:00:00.000Z' },
];

async function abrir(page) {
  await page.clock.setFixedTime(HOY);
  await sembrar(page, estadoBase({ cuentas: CUENTAS, gastos: GASTOS, ingresosPuntuales: INGRESOS, perfil: { nombre: 'Ana', smmlv: 1_750_905, situacionLaboral: 'empleado' } }));
  await page.goto('/#movimientos');
  await page.waitForSelector('#sec-movimientos.active', { timeout: 10_000 });
}

/** Toca el botón del mes y devuelve el texto del PDF descargado. */
async function bajarExtracto(page) {
  const boton = page.locator('#lista-movimientos [data-action="informe-pdf-mes"][data-mes="2026-11"]');
  await expect(boton).toBeVisible();
  await expect(boton).toHaveAttribute('aria-label', /Informe de .*noviembre.* en PDF/i);
  const [descarga] = await Promise.all([page.waitForEvent('download'), boton.click()]);
  expect(descarga.suggestedFilename()).toBe('finko-informe-2026-11-01-al-2026-11-30.pdf');
  const bytes = await readFile(await descarga.path());
  return bytes.toString('latin1');
}

for (const [nombre, viewport] of [['escritorio', { width: 1280, height: 900 }], ['teléfono', { width: 390, height: 844 }]]) {
  test.describe(`MEJ.5 - informe del mes en PDF, ${nombre} (ADR 240)`, () => {
    test.use({ viewport });

    test('el mes baja su extracto con la ecuación y el aviso', async ({ page }) => {
      await abrir(page);
      const pdf = await bajarExtracto(page);
      expect(pdf.startsWith('%PDF-1.4')).toBe(true);
      expect(pdf).toContain('(Extracto de tus finanzas)');
      expect(pdf).toContain('($1.000.000)');
      expect(pdf).toContain('($400.000)');
      expect(pdf).toContain('($150.000)');
      expect(pdf).toContain('($1.250.000)');
      expect(pdf).toContain('(Ana)');
      expect(pdf).toContain('(Este informe lo hizo Finko, no tu banco.)');
    });
  });
}

test.describe('MEJ.5 - el PDF del mes no mira los filtros (ADR 240 D1)', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('con un filtro puesto, el extracto trae el mes entero', async ({ page }) => {
    await abrir(page);
    // Solo los gastos, como llega desde otra sección (ADR 200 D8).
    await page.evaluate(async () => {
      const { EventBus } = await import('/modules/core/state.js');
      EventBus.emit('movimientos:ver', { dominio: 'gastos' });
    });
    await expect(page.locator('#lista-movimientos .list-item')).toHaveCount(1);
    const pdf = await bajarExtracto(page);
    expect(pdf).toContain('(N\xF3mina)');
    expect(pdf).toContain('(\xC9xito)');
  });
});
