/**
 * ahorro-ficha-meta.test.js - AHO.4c (ADR 216 D2): en el teléfono, la ficha
 * de una meta es su tarjeta viva en grande (lo reunido con su figura y el
 * plan en una línea), con los datos como renglones que se tocan, "Tus
 * aportes" y "Aportar" a mano. "Para el" abre solo el calendario: la tarjeta
 * compara el plan de antes con el de ahora, el botón dice el cambio y, al
 * volver, el aviso trae "Deshacer".
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';

test.use({ viewport: { width: 390, height: 844 } });

const CUENTAS = [
  { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 500_000, activa: true, fechaCreacion: '2026-07-01T00:00:00.000Z' },
  { id: 'c2', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 900_000, activa: true, fechaCreacion: '2026-07-01T00:00:00.000Z' },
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

/** Toca un día del calendario de Finko, pasando de mes si hace falta. */
async function elegirDia(hoja, iso, desde) {
  const dia = hoja.locator(`[data-calf-dia="${iso}"]`);
  for (let i = 0; i < 4 && await dia.count() === 0; i += 1) {
    await hoja.locator(`[data-calf-mover="${iso < desde ? -1 : 1}"]`).click();
  }
  await dia.click();
}

const VIAJE = (extra = {}) => ({
  id: 'm1',
  nombre: 'Viaje a San Andrés',
  categoria: 'Viajes',
  subcategoriaId: 'viajes-vuelo',
  montoObjetivo: 2_500_000,
  montoActual: 2_000_000,
  fechaLimite: enDias(72),
  guardadoEn: { cuentaId: 'c1', lugar: 'separado', espacio: 'nequi-bolsillo', bolsillo: 'Viaje' },
  fechaCreacion: '2026-06-01',
  aportes: [
    { id: 'a1', fecha: enDias(-35), monto: 300_000, cuentaId: 'c2' },
    { id: 'a2', fecha: enDias(-20), monto: 100_000, cuentaId: 'c1' },
    { id: 'a3', fecha: enDias(-5), monto: 100_000, cuentaId: 'c1' },
  ],
  ...extra,
});

async function abrirFicha(page, metas) {
  await sembrar(page, estadoBase({ cuentas: CUENTAS, ingresos: INGRESOS, metas }));
  await page.goto('/#metas');
  await page.waitForSelector('#sec-metas.active', { timeout: 10_000 });
  await page.locator('[data-action="meta-detalle"][data-id="m1"]').first().click();
  const hoja = page.locator('#modal-detalle-fila[data-open]');
  await expect(hoja.locator('.meta-ficha')).toBeVisible();
  return hoja;
}

test.describe('AHO.4c (ADR 216 D2): la ficha de una meta con la tarjeta viva', () => {
  test('la tarjeta en grande, los datos que se tocan, tus aportes y "Aportar"', async ({ page }) => {
    const hoja = await abrirFicha(page, [VIAJE()]);
    await expect(hoja.locator('.detalle-fila__titulo')).toHaveText('Viaje a San Andrés');
    await expect(hoja.locator('.ficha-fijo__papelera')).toBeVisible();
    const tarjeta = hoja.locator('.meta-ficha .tviva__tarjeta');
    await expect(tarjeta.locator('.tviva__eyebrow')).toHaveText('Reuniste');
    await expect(tarjeta.locator('.tviva__big')).toHaveText('$2.000.000');
    await expect(tarjeta.locator('.tviva__sub')).toHaveText('80 % de $2.500.000');
    await expect(tarjeta.locator('.tviva-fig')).toHaveAttribute('aria-label', 'Viaje a San Andrés: llevas el 80 %');
    await expect(tarjeta.locator('.tviva__linea')).toHaveText(/^Te faltan \$500\.000 · \d+ aportes de \$[\d.]+, uno por quincena$/);

    await expect(hoja.locator('.meta-ficha__k')).toHaveText(['Necesitas', 'Para el', 'Es para', 'Guardado en']);
    await expect(hoja.locator('.meta-ficha__v')).toHaveText(['$2.500.000', `${diaMes(enDias(72))} · en 72 días`, 'Viajes · Vuelos o tiquetes', 'Nequi · Bolsillo «Viaje»']);
    await expect(hoja.locator('.meta-ficha__mas')).toHaveText(['Nota']);

    await expect(hoja.locator('.meta-ficha__n')).toHaveText('3 aportes');
    const filas = hoja.locator('.meta-ficha__aporte');
    // Lo que la meta tenía antes de anotar aportes va al final.
    await expect(filas).toHaveCount(4);
    await expect(filas.locator('.meta-ficha__de')).toHaveText(['Desde Nequi', 'Desde Nequi', 'Desde Bancolombia', 'Lo que ya tenías al empezar a anotar']);
    await expect(filas.last().locator('.meta-ficha__dia')).toHaveText('Antes');
    await expect(filas.locator('.meta-ficha__aporte-m small')).toHaveText(['Quedó en $2.000.000', 'Quedó en $1.900.000', 'Quedó en $1.800.000']);

    // "Aportar" queda a mano al fondo de la hoja, aunque se desplace.
    const aportar = hoja.locator('.meta-ficha__pie .btn-primary');
    await expect(aportar).toHaveText(/^Aportar \$[\d.]+$/);
    await hoja.locator('.detalle-fila__body').evaluate(el => el.scrollTo(0, el.scrollHeight));
    await expect(aportar).toBeInViewport();

    // Un dato abre el editar en su pregunta.
    await hoja.locator('.meta-ficha__dato[data-paso="objetivo"]').click();
    await expect(page.locator('#form-meta')).toHaveAttribute('data-pregunta-actual', 'objetivo');
  });

  test('"Para el" abre solo el calendario: antes y ahora, "Cancelar" y "Cambiar al" con "Deshacer"', async ({ page }) => {
    const fecha = enDias(72);
    const nueva = enDias(40);
    const hoja = await abrirFicha(page, [VIAJE({ fechaLimite: fecha })]);
    const planAntes = ((await metasGuardadas(page))[0].planAportes ?? []).length;

    await hoja.locator('.meta-ficha__dato[data-action="meta-fecha"]').click();
    const fichaFecha = hoja.locator('.meta-ficha--fecha');
    await expect(fichaFecha).toBeVisible();
    await expect(hoja.locator('#meta-fecha-q')).toBeFocused();
    await expect(hoja.locator('.meta-ficha__dato')).toHaveCount(0);
    await expect(hoja.locator('#meta-fecha-plan')).toHaveText(new RegExp(`^Tu plan · \\d+ aportes de \\$[\\d.]+ para el ${diaMes(fecha)}$`));
    const cambiar = hoja.locator('[data-meta-fecha-cambiar]');
    await expect(cambiar).toBeDisabled();
    await expect(cambiar).toHaveText('Elige otro día');

    // Un día que ya pasó no vale.
    await elegirDia(hoja, enDias(-1), fecha);
    await expect(hoja.locator('.meta-ficha__plan-l--alerta')).toHaveText('Ese día ya pasó: elige uno que venga.');
    await expect(cambiar).toBeDisabled();

    // Otro día: la tarjeta compara y el botón dice el cambio.
    await elegirDia(hoja, nueva, enDias(-1));
    await expect(hoja.locator('.meta-ficha__plan-l--antes')).toHaveText(new RegExp(`^Antes · \\d+ aportes de \\$[\\d.]+ para el ${diaMes(fecha)}$`));
    await expect(hoja.locator('.meta-ficha__plan-l').nth(1)).toHaveText(new RegExp(`^Ahora · \\d+ aportes? de \\$[\\d.]+ para el ${diaMes(nueva)}$`));
    await expect(cambiar).toBeEnabled();
    await expect(cambiar).toHaveText(`Cambiar al ${diaMes(nueva)}`);

    // "Cancelar" vuelve a la ficha sin cambiar nada.
    await hoja.locator('[data-meta-fecha-cancelar]').click();
    await expect(hoja.locator('.meta-ficha__dato[data-action="meta-fecha"]')).toBeFocused();
    expect((await metasGuardadas(page))[0].fechaLimite).toBe(fecha);

    await hoja.locator('.meta-ficha__dato[data-action="meta-fecha"]').click();
    await elegirDia(hoja, nueva, fecha);
    await cambiar.click();
    await expect.poll(async () => (await metasGuardadas(page))[0].fechaLimite).toBe(nueva);
    expect((await metasGuardadas(page))[0].planAportes.length).toBeGreaterThan(0);
    await expect(hoja.locator('.meta-ficha__dato[data-action="meta-fecha"] .meta-ficha__v')).toHaveText(`${diaMes(nueva)} · en 40 días`);
    await expect(hoja.locator('.meta-ficha__dato[data-action="meta-fecha"]')).toBeFocused();
    const aviso = page.locator('.fk-toast').last();
    await expect(aviso).toContainText('Cambiaste la fecha de «Viaje a San Andrés»');
    await expect(aviso).toContainText(new RegExp(`Ahora: \\d+ aportes? de \\$[\\d.]+ para el ${diaMes(nueva)}`));

    // "Deshacer" devuelve la fecha y el plan, y la ficha abierta lo dice.
    await aviso.locator('.fk-toast__accion').click();
    await expect.poll(async () => (await metasGuardadas(page))[0].fechaLimite).toBe(fecha);
    expect(((await metasGuardadas(page))[0].planAportes ?? []).length).toBe(planAntes);
    await expect(hoja.locator('.meta-ficha__dato[data-action="meta-fecha"] .meta-ficha__v')).toHaveText(`${diaMes(fecha)} · en 72 días`);
  });

  test('sin fecha, "+ Para cuándo" abre el mismo calendario; la lograda no se aporta, se usa', async ({ page }) => {
    const hoja = await abrirFicha(page, [
      VIAJE({ fechaLimite: null, guardadoEn: null, nota: '' }),
      { id: 'm2', nombre: 'Celular', categoria: 'Celular', montoObjetivo: 1_200_000, montoActual: 1_200_000, completada: true, fechaCreacion: '2026-06-01',
        aportes: [{ id: 'b1', fecha: enDias(-6), monto: 400_000, cuentaId: 'c1' }] },
    ]);
    await expect(hoja.locator('.meta-ficha__mas')).toHaveText(['Para cuándo', 'Dónde lo guardas', 'Nota']);
    await expect(hoja.locator('.tviva__linea')).toHaveText('Te faltan $500.000 · sin fecha, aporta cuando quieras.');
    await hoja.locator('.meta-ficha__mas[data-action="meta-fecha"]').click();
    await expect(hoja.locator('#meta-fecha-plan')).toHaveText('Tu plan · Sin fecha, sin plan de aportes');
    const nueva = enDias(50);
    await elegirDia(hoja, nueva, enDias(0));
    await hoja.locator('[data-meta-fecha-cambiar]').click();
    await expect.poll(async () => (await metasGuardadas(page))[0].fechaLimite).toBe(nueva);
    await expect(hoja.locator('.meta-ficha__k')).toHaveText(['Necesitas', 'Para el', 'Es para']);
    await page.keyboard.press('Escape');
    await expect(page.locator('#modal-detalle-fila[data-open]')).toHaveCount(0);

    await page.locator('[data-action="meta-detalle"][data-id="m2"]').first().click();
    await expect(hoja.locator('.meta-ficha--lograda')).toBeVisible();
    await expect(hoja.locator('.libreta__logro-t')).toHaveText('Lograste tu meta');
    await expect(hoja.locator('.tviva__linea')).toHaveText(/^La lograste el /);
    await expect(hoja.locator('.meta-ficha__mas, [data-action="meta-fecha"]')).toHaveCount(0);
    await expect(hoja.locator('.meta-ficha__pie button')).toHaveText(['Ya la usé']); // ADR 295 D1
  });
});

test.describe('"Ya la usé" en una meta cumplida (ADR 295 D1)', () => {
  const CUMPLIDA = VIAJE({ montoActual: 2_500_000, completada: true });
  const guardado = page => page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')));

  test('sale de lo que tienes, queda como gasto en Otros y "Deshacer" la devuelve', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: CUENTAS, ingresos: INGRESOS, metas: [CUMPLIDA] }));
    await page.goto('/#metas');
    await page.locator('#sec-metas [data-id="m1"]').first().click();
    const ficha = page.locator('#modal-detalle-fila');
    await expect(ficha).toContainText('Cuenta en lo que tienes hasta que la uses.');
    await ficha.getByRole('button', { name: 'Ya la usé' }).click();
    await page.getByRole('button', { name: 'Sí, ya lo usé' }).click();
    await expect.poll(async () => (await guardado(page)).metas[0].usadaEl).toBe(enDias(0));
    const st = await guardado(page);
    expect(st.gastos).toHaveLength(1);
    expect(st.gastos[0]).toMatchObject({ metaId: 'm1', monto: 2_500_000, categoria: 'Otros', sinEfectoSaldo: true });
    expect(st.cuentas.map(c => c.saldo)).toEqual([500_000, 900_000]);

    await page.locator('.fk-toast').last().getByRole('button', { name: 'Deshacer' }).click();
    await expect.poll(async () => (await guardado(page)).gastos.length).toBe(0);
    expect((await guardado(page)).metas[0].usadaEl).toBeUndefined();
  });

  test('en escritorio, la fila tiene su botón; ya usada, solo dice cuándo', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await sembrar(page, estadoBase({ cuentas: CUENTAS, ingresos: INGRESOS, metas: [CUMPLIDA, VIAJE({ id: 'm2', nombre: 'Computador', montoActual: 2_500_000, completada: true, usadaEl: enDias(-3) })] }));
    await page.goto('/#metas');
    const filas = page.locator('#sec-metas [data-action="usar-meta"]');
    await expect(filas).toHaveCount(1);
    await expect(filas).toHaveAttribute('data-id', 'm1');
    await expect(page.locator('#sec-metas')).toContainText('usada el');
  });
});
