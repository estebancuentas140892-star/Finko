/**
 * ahorro-fondo-activar.test.js - AHO.4d (ADR 216 D6): en el teléfono,
 * activar y ajustar el fondo con la tarjeta viva. El fondo se mide en
 * tiempo: la tarjeta dibuja los meses que quieres cubrir y los llena con lo
 * que tienes. Doce botones de meses (tocar elige y sigue), lo que tienes
 * con el teclado de Finko y "Nada todavía", y la tarjeta completa como
 * resumen con sus dos datos que se tocan. Ajustar abre completo, dice "Al
 * empezar" y los aportes aparte, y "Desactivar fondo" queda debajo.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';

test.use({ viewport: { width: 390, height: 844 } });

const CUENTAS = [
  { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Ahorros', saldo: 3_000_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
];
const COMPROMISOS = [
  { id: 'f1', tipo: 'fijo', descripcion: 'Arriendo', monto: 1_850_200, categoria: 'Arriendo', frecuencia: 'Mensual', diaPago: 5, activo: true, fechaCreacion: '2026-01-01' },
];
const SIN = { fondoEmergencia: { activo: false, metaMeses: 3, montoActual: 0 }, aportes: [], compromisoMensual: 0 };
const ACTIVO = {
  fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 1_800_000 },
  aportes: [{ id: 'a1', fecha: '2026-11-20', monto: 900_000 }],
  compromisoMensual: 0,
};

const estado = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')));

async function abrir(page, ahorro, { compromisos = COMPROMISOS, accion = 'ahorro-activar-fondo' } = {}) {
  await sembrar(page, estadoBase({ cuentas: CUENTAS, compromisos, ahorro }));
  await page.goto('/#fondo');
  await page.waitForSelector('#sec-fondo.active', { timeout: 10_000 });
  await page.locator(`#sec-fondo [data-action="${accion}"]:visible`).first().click();
  const hoja = page.locator('#modal-ahorro');
  await expect(hoja).toHaveAttribute('data-open', /.*/);
  return { hoja, form: hoja.locator('#form-fondo') };
}

test.describe('AHO.4d (ADR 216 D6): activar y ajustar el fondo con la tarjeta viva', () => {
  test('activar: tocar un mes sigue, lo que tienes llena los meses y la tarjeta completa es el resumen', async ({ page }) => {
    const { hoja, form } = await abrir(page, SIN);
    await expect(hoja.locator('.modal__title')).toHaveText('Activar tu fondo');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'meses');
    await expect(form.locator('#fondo-viva-k')).toHaveText('Tu fondo de emergencia');
    await expect(form.locator('#fondo-viva-meses')).toHaveText('3 meses');
    await expect(form.locator('#fondo-viva-meses-sub')).toHaveText('de gastos fijos · $5.550.600');
    await expect(form.locator('#fondo-viva-lineas')).toHaveText('Tus gastos fijos suman $1.850.200 al mes.');
    await expect(form.locator('.tviva-bloques__b')).toHaveCount(3);
    await expect(form.locator('[data-papel-falta-t]')).toHaveText('Falta cuánto tienes hoy');
    await expect(form.locator('[data-fondo-meses="3"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(form.locator('.fondo-meses__por')).toHaveText('3 si tus ingresos son estables · 6 si varían');

    // Tocar el 6 lo elige, la tarjeta lo dibuja y sigue a lo que tienes.
    await form.locator('[data-fondo-meses="6"]').click();
    await expect(form.locator('.tviva-bloques__b')).toHaveCount(6);
    await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
    await expect(form.locator('#fondo-viva-k')).toHaveText('Ya tienes');
    await expect(form.locator('#fondo-viva-lineas')).toHaveText('Empiezas en cero: tu meta es cubrir 6 meses.');
    await expect(form.locator('[data-pregunta-on] .atajo-monto__k')).toHaveText(['Nada todavía']);
    await expect(form.locator('[data-pregunta-on] .atajo-monto__v')).toHaveText(['$0']);
    await expect(form.locator('#fondo-monto-actual')).toBeHidden();

    const teclado = (t) => form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    for (const t of ['2', '4', '0', '0', '000']) await teclado(t);
    await expect(form.locator('#fondo-viva-cifra .tviva__big')).toHaveText('$2.400.000');
    await expect(form.locator('#fondo-viva-lineas b')).toHaveText('Te cubre 1 mes y 9 días de 6 meses');
    await expect(form.locator('#fondo-viva-lineas')).toContainText('Cubres tus gastos fijos hasta el ');
    await expect(form.locator('.tviva-bloques')).toHaveAttribute('aria-label', 'Te cubre 1 mes y 9 días de 6 meses');
    await form.locator('[data-preguntas-seguir]').click();

    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('#fondo-viva-k')).toHaveText('Te cubre');
    await expect(form.locator('#fondo-viva-cubre .tviva__big')).toHaveText('1 mes y 9 días');
    await expect(form.locator('#fondo-viva-cubre .tviva__sub')).toHaveText('de 6 meses · tienes $2.400.000 de $11.101.200');
    await expect(form.locator('#fondo-viva-chips .tviva__chip')).toHaveText(['6 meses', 'Tienes $2.400.000']);
    await expect(form.locator('.tviva-pista')).toHaveText('Toca un dato para cambiarlo.');
    await expect(form.locator('.tviva-agrega')).toContainText('Dónde lo guardas');
    await expect(form.locator('button[type="submit"]')).toHaveText('Activar fondo');
    await expect(form.locator('.fondo-viva__quitar')).toHaveCount(0);

    // Un dato se toca: los meses vuelven a su pregunta y, elegidos, a la tarjeta.
    await form.locator('#fondo-viva-chips [data-preguntas-ir="meses"]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'meses');
    await form.locator('[data-fondo-meses="3"]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('#fondo-viva-chips .tviva__chip').first()).toHaveText('3 meses');
    await form.locator('button[type="submit"]').click();

    await expect.poll(async () => (await estado(page)).ahorro.fondoEmergencia)
      .toMatchObject({ activo: true, metaMeses: 3, montoActual: 2_400_000 });
    const aviso = page.locator('.fk-toast').last();
    await expect(aviso.locator('.fk-toast__titulo')).toHaveText('Activaste tu fondo de emergencia');
    await expect(aviso.locator('.fk-toast__detalle')).toHaveText('Te cubre 1 mes y 9 días de 3 meses');
  });

  test('"Nada todavía" es una respuesta: el fondo empieza en $0; sin gastos fijos, la tarjeta lo dice', async ({ page }) => {
    const { form } = await abrir(page, SIN, { compromisos: [] });
    await expect(form.locator('#fondo-viva-meses-sub')).toHaveText('de gastos fijos');
    await expect(form.locator('#fondo-viva-lineas')).toHaveText('Cuando anotes tus gastos fijos, Finko calcula cuánto es.');
    // El 3 ya viene puesto: tocarlo lo confirma y sigue.
    await form.locator('[data-fondo-meses="3"]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
    await form.locator('[data-pregunta-on] .atajo-monto').click();
    await expect(form.locator('#fondo-viva-cifra .tviva__big')).toHaveText('$0');
    await expect(form.locator('[data-papel-falta-t]')).toBeHidden();
    await form.locator('[data-preguntas-seguir]').click();

    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('#fondo-viva-k')).toHaveText('Tu fondo de emergencia');
    await expect(form.locator('#fondo-viva-cubre .tviva__big')).toHaveText('3 meses');
    await expect(form.locator('#fondo-viva-chips .tviva__chip')).toHaveText(['3 meses', 'Tienes $0']);
    await expect(form.locator('#fondo-viva-lineas')).toHaveText('Cuando anotes tus gastos fijos, Finko calcula cuánto te cubre.');
    await form.locator('button[type="submit"]').click();

    await expect.poll(async () => (await estado(page)).ahorro.fondoEmergencia)
      .toMatchObject({ activo: true, metaMeses: 3, montoActual: 0 });
    await expect(page.locator('.fk-toast').last().locator('.fk-toast__detalle')).toHaveText('Tu meta: 3 meses de gastos fijos');
  });

  test('"Listo" sin cifra también deja el fondo en $0', async ({ page }) => {
    const { form } = await abrir(page, SIN);
    await form.locator('[data-fondo-meses="4"]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
    await form.locator('[data-preguntas-seguir]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('#fondo-viva-chips .tviva__chip')).toHaveText(['4 meses', 'Tienes $0']);
    await expect(form.locator('#fondo-viva-cubre .tviva__big')).toHaveText('0 días');
  });

  test('ajustar abre completo: "Al empezar", los aportes aparte y "Desactivar fondo" debajo del botón', async ({ page }) => {
    const { hoja, form } = await abrir(page, ACTIVO, { accion: 'ahorro-editar' });
    await expect(hoja.locator('.modal__title')).toHaveText('Ajustar tu fondo');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('#fondo-viva-k')).toHaveText('Te cubre');
    await expect(form.locator('#fondo-viva-cubre .tviva__big')).toHaveText('1 mes y 14 días');
    await expect(form.locator('#fondo-viva-chips .tviva__chip')).toHaveText(['3 meses', 'Al empezar $1.800.000']);
    await expect(form.locator('#fondo-viva-lineas')).toHaveText('Más tus aportes: $900.000. Se cuentan aparte y no cambian aquí.');
    await expect(form.locator('.tviva-agrega')).toContainText('Dónde lo guardas');
    await expect(form.locator('button[type="submit"]')).toHaveText('Guardar cambios');
    const quitar = form.locator('.fondo-viva__quitar');
    await expect(quitar).toBeVisible();
    await expect(quitar.locator('.fondo-viva__quitar-s')).toHaveText('Tus datos se guardan por si lo activas otra vez.');
    const debajo = await form.evaluate((f) => {
      const g = f.querySelector('button[type="submit"]').getBoundingClientRect();
      const q = f.querySelector('.fondo-viva__quitar').getBoundingClientRect();
      return q.top >= g.bottom;
    });
    expect(debajo).toBe(true);

    // Lo que se cambia es lo que tenías al empezar.
    await form.locator('#fondo-viva-chips [data-preguntas-ir="monto"]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
    await expect(form.locator('#fondo-viva-k')).toHaveText('Al empezar tenías');
    await expect(quitar).toBeHidden();
    const teclado = (t) => form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    for (let i = 0; i < 8; i++) await teclado('borrar');
    for (const t of ['2', '000', '000']) await teclado(t);
    await expect(form.locator('#fondo-viva-cifra .tviva__big')).toHaveText('$2.000.000');
    await form.locator('[data-preguntas-seguir]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('#fondo-viva-chips .tviva__chip')).toHaveText(['3 meses', 'Al empezar $2.000.000']);
    await form.locator('button[type="submit"]').click();

    await expect.poll(async () => (await estado(page)).ahorro.fondoEmergencia)
      .toMatchObject({ activo: true, metaMeses: 3, montoActual: 2_000_000 });
    const aviso = page.locator('.fk-toast').last();
    await expect(aviso.locator('.fk-toast__titulo')).toHaveText('Guardaste los cambios del fondo');
    await expect(aviso.locator('.fk-toast__detalle')).toHaveText('Te cubre 1 mes y 17 días de 3 meses');
  });

  test('"Desactivar fondo" pide confirmar y guarda tus datos', async ({ page }) => {
    const { form } = await abrir(page, ACTIVO, { accion: 'ahorro-editar' });
    await form.locator('.fondo-viva__quitar-b').click();
    await expect(page.locator('.modal--confirm')).toBeVisible();
    await page.locator('[data-role="confirmar"]').click();
    await expect.poll(async () => (await estado(page)).ahorro.fondoEmergencia)
      .toMatchObject({ activo: false, metaMeses: 3, montoActual: 1_800_000 });
  });
});
