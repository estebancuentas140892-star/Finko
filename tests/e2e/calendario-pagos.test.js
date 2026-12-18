/**
 * MEJ.6 (ADR 235): "Llevar a mi calendario" en Ajustes, Recordatorios. El
 * archivo que se descarga es un calendario con los pagos, su hora y su alarma.
 */
import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { sembrar, estadoBase } from './helpers/estado.js';

const FIJO = {
  id: 'f1', tipo: 'fijo', descripcion: 'Arriendo', monto: 1_200_000, frecuencia: 'Mensual',
  diaPago: 5, fechaCreacion: '2026-01-01T00:00:00.000Z', activo: true,
};

test('escritorio: descarga el calendario con los pagos, la hora y la alarma elegidas', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await sembrar(page, estadoBase({ compromisos: [FIJO], config: { ultimaVersionVista: 9999 } }));
  await page.goto('/#config');
  const bloque = page.locator('#config-calendario');
  await expect(bloque).toBeVisible();
  await bloque.locator('#config-calendario-aviso').selectOption('3');
  await bloque.locator('#config-calendario-hora').fill('19:30');
  const [descarga] = await Promise.all([
    page.waitForEvent('download'),
    bloque.locator('[data-action="calendario-pagos"]').click(),
  ]);
  expect(descarga.suggestedFilename()).toMatch(/^finko-pagos-\d{4}-\d{2}-\d{2}\.ics$/);
  const ics = await readFile(await descarga.path(), 'utf8');
  expect(ics).toContain('BEGIN:VCALENDAR');
  expect(ics).toContain('SUMMARY:Pagar Arriendo: $1.200.000');
  expect(ics).toMatch(/DTSTART:\d{8}T193000/);
  expect(ics).toContain('TRIGGER:-P3D');
  expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(12);
});

test('con el ojo puesto, los eventos no llevan el valor', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await sembrar(page, estadoBase({ compromisos: [FIJO], config: { ultimaVersionVista: 9999, ocultarSaldo: true } }));
  await page.goto('/#config');
  const [descarga] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#config-calendario [data-action="calendario-pagos"]').click(),
  ]);
  const ics = await readFile(await descarga.path(), 'utf8');
  expect(ics).toContain('SUMMARY:Pagar Arriendo\r\n');
  expect(ics).not.toContain('1.200.000');
});
