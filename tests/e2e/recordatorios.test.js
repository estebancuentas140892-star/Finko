/**
 * recordatorios.test.js - recordatorios en tu calendario, en el navegador de
 * verdad (MEJ.6c, ADR 292).
 *
 * Cubre:
 * - "Tus recordatorios" del Calendario abre la hoja; guardar deja la marca
 *   en el mes y la fila en el taco del día.
 * - "Agregar a mi calendario" descarga el .ics: una fecha por evento, sus
 *   alarmas, sin regla de repetición (como los pagos, ADR 237).
 * - Un recordatorio de hoy sale en los Pendientes de Inicio.
 * - A 320, 360, 375, 393 y 430 px, y con la letra al 130 %, nada se sale de
 *   la hoja ni de "Tus recordatorios", y los botones miden al menos 44 px.
 *
 * Todos los datos son inventados.
 */

import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { sembrar, sembrarSiVacio, estadoBase, leerEstado } from './helpers/estado.js';
import { cosa } from './helpers/inicio.js';

test.use({ viewport: { width: 390, height: 844 } });

const ahora = new Date();
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hoyISO = iso(ahora);
// El recordatorio y el pago caen en dos días.
const enDos = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + 2);
const ARRIENDO = {
  id: 'arr', tipo: 'fijo', descripcion: 'Arriendo', monto: 900_000, diaPago: enDos.getDate(),
  frecuencia: 'Mensual', activo: true, fechaCreacion: hoyISO,
};

const quieta = page => page.waitForFunction(() => document.getAnimations()
  .every(a => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity));

async function abrirCalendario(page, estado = estadoBase({ compromisos: [ARRIENDO] }), { siVacio = false } = {}) {
  await (siVacio ? sembrarSiVacio : sembrar)(page, estado);
  await page.goto('/#agenda');
  await page.waitForSelector('#sec-agenda.active', { timeout: 10_000 });
}

test.describe('Recordatorios en tu calendario (ADR 292)', () => {
  test('crear uno, verlo en el mes y en el día, y bajarlo al calendario del teléfono', async ({ page }) => {
    await abrirCalendario(page, undefined, { siVacio: true });
    await page.locator('.recordatorios [data-action="recordatorio-nuevo"]').click();
    await expect(page.locator('#modal-recordatorio[data-open]')).toHaveCount(1);
    await expect(page.locator('#recordatorio-pago')).toHaveCount(0);
    await page.fill('#recordatorio-concepto', 'Revisión del carro');
    await page.fill('#recordatorio-fecha', iso(enDos));
    await page.selectOption('#recordatorio-repeticion', 'mensual');
    await page.selectOption('#recordatorio-anticipacion', '3');
    await page.locator('#modal-recordatorio [type="submit"]').click();
    await expect(page.locator('#modal-recordatorio-title')).toHaveText('Recordatorio guardado');
    await expect(page.locator('.recordatorio-listo__l')).toContainText('cada mes. Te avisa 3 días antes y el mismo día.');

    await expect.poll(async () => (await leerEstado(page)).recordatorios?.length ?? 0).toBe(1);
    const [guardado] = (await leerEstado(page)).recordatorios;
    expect(guardado).toMatchObject({ concepto: 'Revisión del carro', fecha: iso(enDos), hora: '08:00', repeticion: 'mensual', anticipacion: 3 });

    const [descarga] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('#modal-recordatorio [data-action="recordatorio-calendario"]').click(),
    ]);
    expect(descarga.suggestedFilename()).toBe('finko-revision-del-carro.ics');
    const ics = (await readFile(await descarga.path())).toString('utf8');
    expect(ics).toContain('BEGIN:VCALENDAR\r\n');
    expect(ics).toContain('SUMMARY:Revisión del carro\r\n');
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(12);
    expect(ics).not.toContain('RRULE');
    expect(ics).toContain('TRIGGER:-P3D\r\n');
    expect(ics).toContain('TRIGGER:PT0M\r\n');
    expect(ics).not.toContain('900');
    await expect(page.locator('#modal-recordatorio[data-open]')).toHaveCount(0);

    // En el mes del pago: su marca y la fila en el taco del día.
    if (enDos.getMonth() !== ahora.getMonth()) await page.locator('[data-action="agenda-next-mes"]').click();
    const dia = page.locator(`.cal-rejilla [data-day="${enDos.getDate()}"]`);
    await expect(dia.locator('.cal-m--aviso')).toHaveCount(1);
    await expect(dia).toHaveAttribute('aria-label', /un recordatorio/);
    await dia.click();
    await expect(page.locator('#modal-dia-calendario .tev--recordatorio .tev__n')).toHaveText('Revisión del carro');
    await expect(page.locator('.recordatorios .recordatorios__n')).toHaveText('Revisión del carro');
  });

  test('desde el taco: "Agregar un recordatorio" trae ese día y la hoja queda encima', async ({ page }) => {
    await abrirCalendario(page);
    await page.locator(`.cal-rejilla [data-day="${ahora.getDate()}"]`).click();
    await expect(page.locator('#modal-dia-calendario[data-open]')).toHaveCount(1);
    await page.locator('#modal-dia-calendario [data-action="recordatorio-nuevo"]').click();
    await expect(page.locator('#modal-recordatorio[data-open]')).toHaveCount(1);
    await expect(page.locator('#recordatorio-fecha')).toHaveValue(hoyISO);
    await page.fill('#recordatorio-concepto', 'Llamar al banco');
    await page.locator('#modal-recordatorio [type="submit"]').click();
    await page.locator('#modal-recordatorio [data-action="modal-close"]').last().click();
    await expect(page.locator('#modal-recordatorio[data-open]')).toHaveCount(0);
    await expect(page.locator('#modal-dia-calendario .tev--recordatorio .tev__n')).toHaveText('Llamar al banco');
  });

  test('uno de hoy sale en los Pendientes de Inicio y lleva al Calendario', async ({ page }) => {
    await sembrar(page, estadoBase({
      cuentas: [{ id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 340_000, activa: true, fechaCreacion: hoyISO }],
      // Con dos gastos, Inicio ya no muestra los primeros pasos sino sus grupos.
      gastos: [
        { id: 'g1', categoria: 'Café', monto: 4_500, fecha: hoyISO, cuentaId: 'c1' },
        { id: 'g2', categoria: 'Restaurantes', monto: 18_000, fecha: hoyISO, cuentaId: 'c1' },
      ],
      recordatorios: [{ id: 'r1', concepto: 'Cita en el banco', fecha: hoyISO, hora: '15:00', repeticion: 'una-vez', anticipacion: 0, version: 0 }],
    }));
    await page.goto('/#dash');
    await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
    const fila = cosa(page, 'aviso:recordatorio:r1');
    await expect(fila).toContainText('Cita en el banco');
    await expect(fila).toContainText('Hoy, 3:00 p. m.');
    await fila.locator('a[href="#agenda"]').click();
    await page.waitForSelector('#sec-agenda.active', { timeout: 10_000 });
  });
});

test.describe('"Tus recordatorios" y la hoja en cada ancho de teléfono', () => {
  for (const ancho of [320, 360, 375, 393, 430]) {
    test(`a ${ancho} px y con la letra al 130 % nada se sale`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 740 });
      await page.addInitScript(() => {
        document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '20.8px'; });
      });
      await abrirCalendario(page, estadoBase({
        compromisos: [ARRIENDO],
        recordatorios: [{ id: 'r1', concepto: 'Renovar el seguro obligatorio del carro (SOAT)', fecha: hoyISO, hora: '08:00', repeticion: 'anual', anticipacion: 7, version: 0 }],
      }));
      const desbordes = (selector) => page.evaluate((sel) => {
        const fuera = [...document.querySelectorAll(`${sel} *`)].filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && (r.right > window.innerWidth + 0.5 || r.left < -0.5);
        });
        return { pagina: document.documentElement.scrollWidth - window.innerWidth, fuera: fuera.map(el => el.className || el.tagName) };
      }, selector);
      expect(await desbordes('.recordatorios')).toEqual({ pagina: 0, fuera: [] });
      for (const alto of await page.locator('.recordatorios button').evaluateAll(els => els.map(e => e.getBoundingClientRect().height))) {
        expect(alto).toBeGreaterThanOrEqual(44);
      }

      await page.locator('.recordatorios__fila').click();
      await expect(page.locator('#modal-recordatorio[data-open]')).toHaveCount(1);
      await quieta(page);
      expect(await desbordes('#modal-recordatorio .recordatorio')).toEqual({ pagina: 0, fuera: [] });
      for (const alto of await page.locator('#modal-recordatorio .modal__footer .btn, #modal-recordatorio .modal__footer-secundario .btn').evaluateAll(els => els.map(e => e.getBoundingClientRect().height).filter(h => h > 0))) {
        // En el teléfono Cancelar se esconde (se cierra con la X o deslizando): cuenta solo lo visible.
        expect(alto).toBeGreaterThanOrEqual(44);
      }
    });
  }
});
