/**
 * calendario-atraso.test.js - la cifra de arriba del Calendario cuenta lo
 * atrasado de otros meses, igual que Inicio (ADR 402).
 */

import { test, expect } from '@playwright/test';
import { sembrarSiVacio, estadoBase, leerEstado } from './helpers/estado.js';

const estado = nivel => estadoBase({
  config: { nivel, ultimaVersionVista: 9999 },
  cuentas: [{ id: 'c1', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 9_000_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' }],
  compromisos: [
    { id: 'k1', descripcion: 'Arriendo', tipo: 'fijo', categoria: 'Vivienda', monto: 1_200_000, frecuencia: 'Mensual', diaPago: 1, activo: true, fechaCreacion: '2026-10-01T10:00:00.000Z' },
    { id: 'k2', descripcion: 'Internet', tipo: 'fijo', categoria: 'Servicios', monto: 90_000, frecuencia: 'Mensual', diaPago: 31, activo: true, fechaCreacion: '2026-12-01T10:00:00.000Z' },
  ],
});

for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
  for (const [ancho, alto] of [[320, 640], [393, 873], [1280, 800]]) {
    test(`${nivel} a ${ancho}: el Calendario e Inicio dicen lo mismo, antes y después de pagar`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await page.clock.setFixedTime(new Date('2026-12-30T10:00:00'));
      await sembrarSiVacio(page, estado(nivel));
      // Tres arriendos sin pagar y el internet que falta.
      await page.goto('/#dash');
      if (ancho < 1024) await expect(page.locator('#sec-dash')).toContainText('$3.690.000');
      await page.goto('/#agenda');
      const banda = page.locator('#panel-agenda .hero-agenda');
      await expect(banda.locator('.hero-agenda__label')).toHaveText('Te falta en diciembre');
      await expect(banda.locator('.hero-agenda__valor')).toHaveText('$3.690.000');
      expect(await banda.locator('.hero-agenda__valor').evaluate(e => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1);
      // El mes que viene solo dice lo suyo.
      await page.locator('#panel-agenda [data-action="agenda-next-mes"]').click();
      await expect(banda.locator('.hero-agenda__valor')).toHaveText('$1.290.000');
      await page.locator('#panel-agenda [data-action="agenda-prev-mes"]').click();
      await expect(banda.locator('.hero-agenda__valor')).toHaveText('$3.690.000');
      // Se pagan los tres: la cifra es la del mes, con lo ya pagado (ADR 081), e
      // Inicio solo recuerda el internet.
      await page.locator('#panel-agenda [data-action="compromisos-pagar-lote"]').click();
      await page.locator('[data-open]').getByRole('button', { name: 'Pagar 1 pago' }).click();
      await expect.poll(async () => (await leerEstado(page)).gastos.length).toBeGreaterThan(0);
      await expect(banda.locator('.hero-agenda__valor')).toHaveText('$1.290.000');
      await page.goto('/#dash');
      if (ancho < 1024) await expect(page.locator('#sec-dash')).toContainText('$90.000');
    });
  }
}
