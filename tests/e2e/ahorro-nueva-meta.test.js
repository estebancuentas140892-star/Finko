/**
 * ahorro-nueva-meta.test.js - AHO.4b (ADR 216): en el teléfono, la meta
 * nueva se arma en la tarjeta viva (antes la libreta de AHO.1d): el nombre
 * se escribe en la tarjeta, "¿Qué es?" en tejas le da su figura, la cifra
 * manda mientras se escribe cuánto y el camino de aportes sale con la fecha.
 * Completa, la tarjeta es el resumen: sus datos se tocan. "Empezar mi meta"
 * guarda y el aviso dice la primera cuota, con "Deshacer".
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';

test.use({ viewport: { width: 390, height: 844 } });

const CUENTAS = [
  { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 500_000, activa: true, fechaCreacion: '2026-07-01T00:00:00.000Z' },
];
const INGRESOS = [
  { id: 'i1', descripcion: 'Salario', monto: 4_000_000, frecuencia: 'Quincenal', diaPago: 15, activo: true, fechaCreacion: '2026-01-01' },
];

/** Fecha local a N días de hoy (no UTC: ver pruebas con fecha). */
function enDias(n) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const diaMes = (iso) => `${Number(iso.slice(8, 10))} de ${MESES[Number(iso.slice(5, 7)) - 1]}`;

const metasGuardadas = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')).metas ?? []);

test.describe('AHO.4b (ADR 216): nueva meta con la tarjeta viva', () => {
  test('el nombre en la tarjeta, qué es en tejas, la cifra, el camino y "Empezar mi meta" con "Deshacer"', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: CUENTAS, ingresos: INGRESOS, metas: [] }));
    await page.goto('/#metas');
    await page.waitForSelector('#sec-metas.active', { timeout: 10_000 });
    await page.locator('[data-action="nueva-meta"]:visible').first().click();
    const form = page.locator('#form-meta');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'nombre');
    await expect(form).toHaveAttribute('data-papel-viva', 'metas');
    await expect(form).toHaveAttribute('data-viva-fase', 'escribe');
    await expect(page.locator('#modal-meta .modal__title')).toHaveText('Nueva meta');
    await expect(form.locator('#meta-viva-k')).toHaveText('Tu meta');
    await expect(form.locator('#meta-viva-fig .tviva__fig-vacia')).toBeVisible();
    // El nombre se escribe en la tarjeta; la pregunta y su ayuda, abajo.
    await expect(form.locator('[data-papel-ranura="nombre"] #meta-nombre')).toBeVisible();
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Qué quieres lograr?');
    await expect(form.locator('[data-preguntas-s]')).toHaveText('Un viaje, un computador, la cuota inicial de algo.');
    await expect(form.locator('[data-papel-falta-t]')).toHaveText('Falta qué es, cuánto y para cuándo');
    await form.locator('#meta-nombre').fill('Vacaciones en San Andrés');
    await form.locator('#meta-nombre').press('Enter');

    // "¿Qué es?": la figura aparece al elegir.
    await expect(form).toHaveAttribute('data-pregunta-actual', 'categoria');
    await expect(form.locator('#meta-viva-nombre')).toHaveText('Vacaciones en San Andrés');
    await expect(form.locator('#meta-viva-que')).toHaveText('Elige qué es: le da su forma');
    await expect(form.locator('[data-papel-falta-t]')).toHaveText('Falta cuánto y para cuándo');
    await form.locator('.meta-teja', { hasText: 'Viajes' }).click();

    // "¿Cuánto necesitas reunir?": "Necesitas" y la cifra grande.
    await expect(form).toHaveAttribute('data-pregunta-actual', 'objetivo');
    await expect(form.locator('#meta-viva-k')).toHaveText('Necesitas');
    await expect(form.locator('#meta-viva-fig .tviva-fig')).toHaveAttribute('aria-label', 'Vacaciones en San Andrés: empieza en $0');
    await expect(form.locator('#meta-objetivo')).toBeHidden();
    for (const t of ['2', '8', '0', '0', '000']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    await expect(form.locator('#meta-viva-objetivo .tviva__big')).toHaveText('$2.800.000');
    await expect(form.locator('#meta-viva-objetivo .tviva__sub')).toHaveText('dos millones ochocientos mil pesos');
    await form.locator('[data-preguntas-seguir]').click();

    // "¿Para cuándo la quieres?": un día dibuja el camino y lleva a la tarjeta completa.
    await expect(form).toHaveAttribute('data-pregunta-actual', 'fecha');
    const fecha = enDias(60);
    for (let i = 0; i < 4 && !(await form.locator(`[data-calf-dia="${fecha}"]`).count()); i++) {
      await form.locator('[data-calf-mover="1"]').click();
    }
    await form.locator(`[data-calf-dia="${fecha}"]`).click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form).toHaveAttribute('data-viva-fase', 'lista');
    await expect(form.locator('#meta-viva-k')).toHaveText('Tu meta');
    await expect(form.locator('#meta-viva-chips .tviva__chip')).toHaveText(['Viajes', '$2.800.000', diaMes(fecha)]);
    await expect(form.locator('#meta-viva-objetivo')).toBeHidden();
    await expect(form.locator('.tviva-camino__plan')).toContainText(/^\d+ aportes de \$[\d.]+ · uno por quincena/);
    await expect(form.locator('.tviva-camino__despues')).toBeHidden();
    await expect(form.locator('.tviva-pista')).toBeVisible();
    await expect(form.locator('.tviva-agrega .papel__mas-t')).toHaveText([
      'Dónde lo guardasLa cuenta y si está separado',
      'Sé más específicoVuelos, hospedaje, plan o pasaporte',
      'NotaSe ve cuando repartes tu ingreso',
    ]);
    await expect(form.locator('button[type="submit"]')).toHaveText('Empezar mi meta');
    await form.locator('button[type="submit"]').click();

    await expect.poll(async () => (await metasGuardadas(page)).length).toBe(1);
    const [meta] = await metasGuardadas(page);
    expect(meta).toMatchObject({ nombre: 'Vacaciones en San Andrés', categoria: 'Viajes', montoObjetivo: 2_800_000, fechaLimite: fecha });
    const aviso = page.locator('.fk-toast').last();
    await expect(aviso).toContainText('Guardaste «Vacaciones en San Andrés»');
    await expect(aviso).toContainText(`Tu primer aporte: $${meta.planAportes[0].monto.toLocaleString('es-CO').replace(/,/g, '.')} el ${diaMes(meta.planAportes[0].fecha)}`);
    await aviso.locator('.fk-toast__accion').click();
    await expect.poll(async () => (await metasGuardadas(page)).length).toBe(0);
  });

  test('"Otra" pide su ícono antes de seguir', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: CUENTAS, ingresos: INGRESOS, metas: [] }));
    await page.goto('/#metas');
    await page.waitForSelector('#sec-metas.active', { timeout: 10_000 });
    await page.locator('[data-action="nueva-meta"]:visible').first().click();
    const form = page.locator('#form-meta');
    await form.locator('#meta-nombre').fill('Bicicleta de ruta');
    await form.locator('[data-preguntas-seguir]').click();
    await form.locator('.meta-teja--otra').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'icono');
    await expect(form.locator('#meta-viva-que')).toHaveText('Es para Otra');
    await form.locator('[data-pregunta-on] .icono-picker__btn').first().click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'objetivo');
    await expect(form.locator('#meta-viva-fig .tviva-fig')).toBeVisible();
  });

  test('desde la ficha, "Es para" abre su pregunta; "Prefiero no elegir" y "Sin fecha" se guardan y se deshacen', async ({ page }) => {
    const fecha = enDias(40);
    const META = { id: 'm1', nombre: 'Viaje', montoObjetivo: 1_000_000, montoActual: 200_000, fechaLimite: fecha, categoria: 'Viajes', fechaCreacion: '2026-06-01', aportes: [] };
    await sembrar(page, estadoBase({ cuentas: CUENTAS, ingresos: INGRESOS, metas: [META] }));
    await page.goto('/#metas');
    await page.waitForSelector('#sec-metas.active', { timeout: 10_000 });
    await page.locator('[data-action="meta-detalle"][data-id="m1"]').first().click();
    // AHO.4c: el renglón de la ficha abre el editar en su pregunta.
    await page.locator('#modal-detalle-fila .meta-ficha [data-paso="categoria"]').click();
    const form = page.locator('#form-meta');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'categoria');
    await form.locator('.meta-que__saltar').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('#meta-viva-chips .tviva__chip').first()).toHaveText('Sin categoría');
    // Al editar, la figura se llena con lo ya reunido.
    await expect(form.locator('#meta-viva-fig .tviva-fig')).toHaveAttribute('aria-label', 'Viaje: llevas el 20 %');
    // Para cuándo, desde su ficha de la tarjeta: "Sin fecha" vuelve a ella.
    await form.locator('#meta-viva-chips [data-preguntas-ir="fecha"]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'fecha');
    await form.locator('[data-meta-sin-fecha]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('#meta-viva-chips .tviva__chip')).toHaveText(['Sin categoría', '$1.000.000', 'Sin fecha']);
    await expect(form.locator('.tviva-camino')).toHaveCount(0);
    await expect(form.locator('button[type="submit"]')).toHaveText('Guardar cambios');
    await form.locator('button[type="submit"]').click();
    await expect.poll(async () => (await metasGuardadas(page))[0].fechaLimite ?? null).toBeNull();
    const [meta] = await metasGuardadas(page);
    expect(meta.categoria ?? null).toBeNull();
    expect(meta.montoActual).toBe(200_000);
    const aviso = page.locator('.fk-toast').last();
    await expect(aviso).toContainText('Guardaste «Viaje»');
    await expect(aviso).toContainText('Aporta cuando quieras desde Metas');
    // "Deshacer" la deja como estaba.
    await aviso.locator('.fk-toast__accion').click();
    await expect.poll(async () => (await metasGuardadas(page))[0].fechaLimite ?? null).toBe(fecha);
    expect((await metasGuardadas(page))[0].categoria).toBe('Viajes');
  });
});
