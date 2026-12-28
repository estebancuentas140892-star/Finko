/**
 * valores-del-anio.test.js - el cambio de año con los valores legales (E.2-2027).
 *
 * En los tres niveles y en el teléfono:
 * - En diciembre rige el salario de 2026 y Ajustes anuncia el que viene.
 * - En enero el ingreso "Salario mínimo" pasa solo al valor de 2027, con su auxilio,
 *   y Ajustes dice lo mismo.
 * - El arriendo que se cumple en enero espera el IPC: no se inventa un tope.
 * - Cambiar de nivel no mueve ninguna cifra.
 */

import { test, expect } from '@playwright/test';
import { estadoBase, leerEstado, sembrarSiVacio } from './helpers/estado.js';
import { cosa } from './helpers/inicio.js';
import { IPC_ARRIENDO_POR_ANIO, legalDelAnio } from '../../modules/core/constants.js';

const CREADA = '2025-01-01T00:00:00.000Z';
const pesos = n => '$' + n.toLocaleString('es-CO');
const conAuxilio = anio => legalDelAnio(anio).smmlv + legalDelAnio(anio).auxilioTransporte;

const estado = nivel => estadoBase({
  cuentas: [{ id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 3_000_000, activa: true, fechaCreacion: CREADA }],
  ingresos: [{ id: 'i1', descripcion: 'Salario', categoria: 'Salario mínimo', monto: conAuxilio(2026), frecuencia: 'Mensual', diaPago: 30, activo: true, creditoAutomatico: false, fechaCreacion: CREADA }],
  compromisos: [{ id: 'k1', descripcion: 'Arriendo', tipo: 'fijo', categoria: 'Arriendo', monto: 800_000, frecuencia: 'Mensual', diaPago: 10, activo: true, fechaCreacion: '2026-12-01T15:00:00.000Z', contratoDesde: '2025-01' }],
  gastos: [{ id: 'g1', compromisoId: 'k1', categoria: 'Arriendo', monto: 800_000, fecha: '2026-12-10', cuentaId: 'c1' }],
  config: { nivel, ultimaVersionVista: 9999 },
});

async function abrir(page, nivel, fecha) {
  await page.clock.setFixedTime(new Date(fecha));
  await sembrarSiVacio(page, estado(nivel));
  await page.goto('/#dash');
  await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
}

const salario = async page => (await leerEstado(page)).ingresos[0].monto;
const valores = page => page.locator('#sec-config .config-valores__lista');

test.describe('E.2 - el cambio de año', () => {
  test.use({ viewport: { width: 393, height: 852 } });

  for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
    test(`${nivel}: en diciembre rige 2026 y se anuncia 2027`, async ({ page }) => {
      await abrir(page, nivel, '2026-12-31T10:00:00');
      expect(await salario(page)).toBe(conAuxilio(2026));
      await page.goto('/#config');
      await expect(valores(page)).toContainText(pesos(legalDelAnio(2026).smmlv));
      await expect(valores(page)).toContainText(`Desde el 1 de enero de 2027 será ${pesos(legalDelAnio(2027).smmlv)}`);
    });

    test(`${nivel}: en enero el salario pasa a 2027 y el arriendo no inventa el tope`, async ({ page }) => {
      await abrir(page, nivel, '2027-01-02T10:00:00');
      await expect(page.locator('.fk-toast').first()).toContainText('Tu salario mínimo ya tiene el valor de 2027');
      await expect.poll(() => salario(page)).toBe(conAuxilio(2027));

      const ipc = IPC_ARRIENDO_POR_ANIO[2026];
      if (ipc === undefined) {
        await expect(cosa(page, 'arriendo-espera:k1:2027')).toHaveCount(1);
        await expect(cosa(page, 'arriendo:k1:2027')).toHaveCount(0);
      } else {
        await expect(cosa(page, 'arriendo:k1:2027')).toContainText(pesos(800_000 + Math.floor(800_000 * ipc)));
      }

      await page.goto('/#config');
      await expect(valores(page)).toContainText(pesos(legalDelAnio(2027).smmlv));
      await expect(page.locator('#sec-config')).not.toContainText('Valores legales de 2027 pendientes');
    });
  }

  test('cambiar de nivel no mueve el salario', async ({ page }) => {
    await abrir(page, 'principiante', '2027-01-02T10:00:00');
    await expect.poll(() => salario(page)).toBe(conAuxilio(2027));
    for (const nivel of ['intermedio', 'avanzado', 'principiante']) {
      await page.evaluate(async n => (await import('/modules/infra/nivel.js')).elegirNivel(n), nivel);
      await expect.poll(async () => (await leerEstado(page)).config.nivel).toBe(nivel);
      expect(await salario(page)).toBe(conAuxilio(2027));
    }
  });
});
