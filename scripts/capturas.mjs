/**
 * capturas.mjs - las capturas del teléfono que Claude Design usa como
 * referencia de cómo se ve Finko hoy.
 *
 * Una referencia vieja hace que el diseño parta de una app que ya no existe,
 * así que las capturas se sacan siempre de lo que hay en disco (normalmente
 * `main`) y cada corrida borra las anteriores antes de escribir.
 *
 * Uso:
 *   pnpm capturas                       salida en "../Capturas de la app"
 *   pnpm capturas <carpeta>             salida en otra carpeta
 *   node scripts/capturas.mjs <carpeta> lo mismo, sin pnpm
 *   pnpm capturas <carpeta> a,b          solo las pantallas "a" y "b" (sin el LEEME de todas)
 *
 * Qué hace:
 * - Levanta el servidor de los E2E (`webServer.command` de
 *   playwright.config.js) en un puerto libre, para no pegarle a un servidor
 *   viejo de otra corrida o de otra copia del repo.
 * - Siembra un escenario de ejemplo con `tests/e2e/helpers/estado.js`, con
 *   fechas relativas a hoy: el mismo escenario sirve cualquier día del mes.
 * - Recorre PANTALLAS en el teléfono de referencia (Redmi Note 11), en tema
 *   oscuro y en claro, y escribe `oscuro/<nombre>.png` y `claro/<nombre>.png`.
 * - Regenera LEEME.md con la fecha, el commit, el CACHE_NAME y la lista.
 *
 * Si una pantalla falla, sigue con las demás y al final dice cuáles. Sale con
 * código 1 solo si no salió ninguna captura.
 */

import { chromium } from '@playwright/test';
import { spawn, execFileSync } from 'node:child_process';
import { mkdir, rm, writeFile, readFile } from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import configE2E from '../playwright.config.js';
import { sembrar, estadoBase } from '../tests/e2e/helpers/estado.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SALIDA_POR_DEFECTO = path.resolve(RAIZ, '..', 'Capturas de la app');

/** Redmi Note 11: el teléfono de referencia del proyecto. */
const TELEFONO = {
  viewport: { width: 393, height: 873 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  userAgent: 'Mozilla/5.0 (Linux; Android 13; 2201117TG) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Mobile Safari/537.36',
  locale: 'es-CO',
};
// GAS.20a: FK_VIEWPORT=320x568 saca las pantallas en otro tamaño (las pruebas
// de teléfonos pequeños del lienzo).
if (/^\d+x\d+$/.test(process.env.FK_VIEWPORT ?? '')) {
  const [width, height] = process.env.FK_VIEWPORT.split('x').map(Number);
  TELEFONO.viewport = { width, height };
}

/** Carpeta de salida y valor de `fk_theme`. */
const TEMAS = [
  { carpeta: 'oscuro', fkTheme: 'dark', colorScheme: 'dark' },
  { carpeta: 'claro', fkTheme: 'light', colorScheme: 'light' },
];

// ── PANTALLAS ────────────────────────────────────────────────────
//
// Agregar una pantalla es agregar una entrada. Campos:
// - nombre : archivo sin extensión; estable, porque Claude Design lo cita.
// - titulo : lo que dice LEEME.md.
// - ruta   : el hash al que se navega.
// - antes  : (opcional) lo que se toca para llegar (una pestaña, un botón).
// - listo  : selector que dice que la pantalla terminó de pintarse.
// - pasos  : (opcional) un formulario paso a paso. Cada paso deja la pantalla
//            lista con `preparar`, se captura como `<nombre>-<paso>.png` y
//            `seguir` lleva a la siguiente. El último es la factura de Revisar.

const PANTALLAS = [
  { nombre: 'inicio', titulo: 'Inicio', ruta: '#dash', listo: '#sec-dash.active' },
  { nombre: 'gastos-dia-a-dia', titulo: 'Gastos, pestaña Día a día', ruta: '#gast', listo: '#sec-gast.active' },
  { nombre: 'gastos-fijos', titulo: 'Gastos, pestaña Fijos', ruta: '#fijos', listo: '#sec-compromisos.active #lista-compromisos' },
  {
    nombre: 'gastos-deudas-entidades', titulo: 'Gastos, pestaña Deudas: con entidades', ruta: '#deudas',
    listo: '.deuda-inv__fila[data-id="d2"]',
  },
  {
    nombre: 'gastos-deudas-personas', titulo: 'Gastos, pestaña Deudas: con personas', ruta: '#deudas',
    antes: (page) => page.locator('.deudas-puerta').nth(1).click(),
    listo: '.deuda-inv__fila[data-id="d3"]',
  },
  { nombre: 'gastos-limites', titulo: 'Gastos, pestaña Límites', ruta: '#presupuesto', listo: '#sec-presupuesto.active' },
  { nombre: 'movimientos', titulo: 'Movimientos', ruta: '#movimientos', listo: '#sec-movimientos.active' },
  { nombre: 'ahorro', titulo: 'Ahorro', ruta: '#fondo', listo: '#sec-fondo.active' },
  {
    nombre: 'mas', titulo: 'Menú Más', ruta: '#dash',
    antes: (page) => page.locator('.nav-item[data-modal="modal-mas"]').click(),
    listo: '#modal-mas[data-open]',
  },
  {
    nombre: 'registrar-gasto', titulo: 'Registrar gasto', ruta: '#gast',
    antes: (page) => page.locator('.nav-item--registrar').click(),
    listo: '#modal-gasto[data-open] #form-gasto',
    pasos: [
      {
        // GAS.20e (ADR 209 D6): el gasto en papel y teclado.
        paso: '1-monto', titulo: 'Cuánto gastaste',
        preparar: (form) => teclear(form.locator('[data-etapa="monto"]'), '48500'),
        seguir: (form) => form.locator('[data-gasto-seguir="monto"]').click(),
      },
      {
        paso: '2-categoria', titulo: 'En qué fue',
        seguir: async (form) => {
          await form.locator('.teja-op', { hasText: 'Restaurantes' }).click();
          await esperarAtributo(form, 'data-etapa-actual', 'detalle');
        },
      },
      {
        paso: '3-detalle', titulo: 'Qué fue',
        seguir: async (form) => {
          await form.locator('[data-etapa="detalle"] fieldset:not([disabled]) .chip-cat').first().click();
          // Algunas categorías preguntan además si fue necesidad o gusto.
          if (await form.getAttribute('data-etapa-actual') === 'detalle') {
            await form.locator('[data-etapa="detalle"] [data-caracter-grupo] .chip-cat').first().click();
          }
          await esperarAtributo(form, 'data-etapa-actual', 'revisar');
        },
      },
      { paso: '4-revisar', titulo: 'Listo para guardar' },
    ],
  },
  {
    nombre: 'gasto-fijo', titulo: 'Nuevo gasto fijo', ruta: '#fijos',
    antes: (page) => page.locator('.nav-item--registrar').click(),
    listo: '#modal-gasto-fijo[data-open] #form-gasto-fijo',
    pasos: [
      {
        paso: '1-monto', titulo: 'Monto',
        preparar: (form) => teclear(form.locator('[data-pregunta-on]'), '85000'),
        seguir: (form) => seguirPregunta(form),
      },
      {
        paso: '2-que-es', titulo: 'Qué es',
        seguir: (form) => cambiaLaPregunta(form, () => form.locator('[data-pregunta-on] .chip-cat', { hasText: 'Servicios públicos' }).click()),
      },
      {
        paso: '2b-empresa', titulo: 'Qué es: la empresa',
        seguir: (form) => cambiaLaPregunta(form, () => form.locator('[data-pregunta-on] .chip-cat--marca:has(input[value="epm"])').click()),
      },
      {
        // GAS.20b (ADR 209 D7): cada cuánto y qué día; tocar el día sigue.
        paso: '3-cuando', titulo: 'Cada cuánto y qué día',
        seguir: (form) => cambiaLaPregunta(form, () => form.locator('[data-pregunta-on] [data-dia="15"]').click()),
      },
      { paso: '4-papel', titulo: 'Listo para guardar' },
    ],
  },
  {
    // GAS.20d (ADR 209 D10): el nuevo límite en papel; cada paso repinta la hoja.
    nombre: 'limite', titulo: 'Nuevo límite', ruta: '#presupuesto',
    antes: (page) => page.locator('.limites-cabeza__nuevo').click(),
    listo: '#modal-presupuesto[data-open] #form-presupuesto',
    pasos: [
      {
        paso: '1-categoria', titulo: 'A qué le pones límite',
        seguir: async (form, page) => {
          await form.locator('.limite-cat:not([disabled])', { hasText: 'Café' }).first().click();
          await page.locator('#form-presupuesto[data-paso="2"]').waitFor();
        },
      },
      {
        paso: '2-maximo', titulo: 'Lo máximo al mes',
        seguir: async (form, page) => {
          await page.locator('#form-presupuesto [data-action="limite-paso"][data-paso="listo"]').click();
          await page.locator('#form-presupuesto[data-paso="listo"]').waitFor();
        },
      },
      { paso: '3-papel', titulo: 'Listo para guardar' },
    ],
  },
  {
    // GAS.20d (ADR 209 D11): gastos hormiga en papel.
    nombre: 'hormiga', titulo: 'Gastos hormiga', ruta: '#presupuesto',
    antes: (page) => page.evaluate(() => {
      const b = document.createElement('button');
      b.dataset.action = 'hormiga-editar';
      document.body.appendChild(b);
      b.click();
      b.remove();
    }),
    listo: '#modal-presupuesto[data-open] #form-hormiga',
    pasos: [
      { paso: '1-tope', titulo: 'Hasta cuánto es una compra pequeña', seguir: (form) => seguirPregunta(form) },
      { paso: '2-papel', titulo: 'Listo para guardar' },
    ],
  },
  {
    // GAS.20c (ADR 209 D9): abonar a una deuda en papel.
    nombre: 'abono', titulo: 'Abonar a una deuda', ruta: '#deudas',
    antes: (page) => page.evaluate(() => {
      const b = document.createElement('button');
      b.dataset.action = 'abrir-abono';
      b.dataset.id = 'd2';
      document.body.appendChild(b);
      b.click();
      b.remove();
    }),
    listo: '#modal-abono[data-open] #form-abono',
    pasos: [
      { paso: '1-cuanto', titulo: 'Cuánto abonas', seguir: (form) => seguirPregunta(form) },
      { paso: '2-papel', titulo: 'Listo para abonar' },
    ],
  },
  {
    // GAS.20f (ADR 209 D12): pagar un fijo en papel.
    nombre: 'pagar-fijo', titulo: 'Pagar un fijo', ruta: '#fijos',
    antes: (page) => page.evaluate(() => {
      const b = document.createElement('button');
      b.dataset.action = 'agenda-marcar-pagado-fijo';
      b.dataset.id = 'f1';
      document.body.appendChild(b);
      b.click();
      b.remove();
    }),
    listo: '.modal--pago-papel',
  },
  {
    // GAS.20f (ADR 209 D12): pagar varios en papel. La semilla no tiene nada
    // vencido: el arriendo, EPM y Claro hogar se mueven a hoy solo en esta página.
    nombre: 'pagar-varios', titulo: 'Pagar varios', ruta: '#fijos',
    antes: (page) => page.evaluate(async () => {
      const { S } = await import('/modules/core/state.js');
      const hoy = new Date().getDate();
      for (const c of S.compromisos) if (['f1', 'f2', 'f3'].includes(c.id)) c.diaPago = hoy;
      const b = document.createElement('button');
      b.dataset.action = 'compromisos-pagar-lote';
      b.dataset.tipo = 'fijo';
      document.body.appendChild(b);
      b.click();
      b.remove();
    }),
    listo: '#modal-pago-lote[data-open] .pago-papel',
  },
  {
    // GAS.20g (ADR 209 D13): la ficha del gasto es su papel.
    nombre: 'ficha-gasto', titulo: 'Ficha de un gasto', ruta: '#gast',
    antes: (page) => page.evaluate(() => {
      const b = document.createElement('button');
      b.dataset.action = 'editar-gasto';
      b.dataset.id = 'g2';
      document.body.appendChild(b);
      b.click();
      b.remove();
    }),
    listo: '#modal-gasto[data-open] #form-gasto[data-ficha]',
  },
  {
    // GAS.20g (ADR 209 D13): la ficha de la deuda es su papel.
    nombre: 'ficha-deuda', titulo: 'Ficha de una deuda', ruta: '#deudas',
    antes: (page) => page.evaluate(() => {
      const b = document.createElement('button');
      b.dataset.action = 'compromiso-detalle';
      b.dataset.id = 'd2';
      document.body.appendChild(b);
      b.click();
      b.remove();
    }),
    listo: '#modal-detalle-fila[data-open] .ficha-papel',
  },
  {
    nombre: 'deuda-entidad', titulo: 'Deuda con una entidad', ruta: '#deudas',
    antes: (page) => page.locator('.deudas-agregar[data-tipo="deuda-entidad"]').click(),
    listo: '#modal-compromiso[data-open] #form-compromiso',
    // DEU.2 (ADR 208): papel y teclado, una pregunta por dato.
    pasos: [
      {
        paso: '1-entidad', titulo: 'Entidad',
        seguir: (form) => cambiaLaPregunta(form, () => form.locator('[data-pregunta-on] .deuda-entidad__op', { hasText: 'Bancolombia' }).click()),
      },
      {
        paso: '2-credito', titulo: 'Qué crédito es',
        seguir: (form) => cambiaLaPregunta(form, () => form.locator('[data-pregunta-on] .chip-cat', { hasText: 'Libre inversión' }).click()),
      },
      {
        paso: '3-cuanto', titulo: 'Cuánto',
        preparar: (form) => teclear(form.locator('[data-pregunta-on]'), '4500000'),
        seguir: (form) => seguirPregunta(form),
      },
      {
        paso: '4-cuota', titulo: 'Cuota',
        preparar: (form) => teclear(form.locator('[data-pregunta-on]'), '320000'),
        seguir: (form) => seguirPregunta(form),
      },
      {
        paso: '5-dia', titulo: 'Qué día',
        seguir: (form) => cambiaLaPregunta(form, () => form.locator('[data-pregunta-on] [data-dia="10"]').first().click()),
      },
      { paso: '6-papel', titulo: 'Lista para guardar' },
    ],
  },
  {
    nombre: 'deuda-persona', titulo: 'Deuda con una persona', ruta: '#deudas',
    antes: async (page) => {
      await page.locator('.deudas-puerta').nth(1).click();
      await page.locator('.deudas-agregar[data-tipo="deuda-personal"]').click();
    },
    listo: '#modal-compromiso[data-open] #form-compromiso',
    pasos: [
      {
        paso: '1-nombre', titulo: 'A quién le debes',
        preparar: (form) => form.locator('#comp-descripcion').fill('Juan Diego'),
        seguir: (form) => cambiaLaPregunta(form, () => form.locator('#comp-descripcion').press('Enter')),
      },
      {
        paso: '2-quien', titulo: 'Quién es para ti',
        seguir: (form) => cambiaLaPregunta(form, () => form.locator('[data-pregunta-on] .chip-cat', { hasText: 'Amigo' }).click()),
      },
      {
        paso: '3-cuanto', titulo: 'Cuánto',
        preparar: (form) => teclear(form.locator('[data-pregunta-on]'), '600000'),
        seguir: (form) => seguirPregunta(form),
      },
      {
        paso: '4-como', titulo: 'Cómo le vas a pagar',
        seguir: (form) => cambiaLaPregunta(form, () => form.locator('.deuda-forma', { hasText: 'Una cuota cada mes' }).click()),
      },
      {
        paso: '5-cuota', titulo: 'Cuota',
        preparar: (form) => teclear(form.locator('[data-pregunta-on]'), '100000'),
        seguir: (form) => seguirPregunta(form),
      },
      {
        paso: '6-dia', titulo: 'Qué día',
        seguir: (form) => cambiaLaPregunta(form, () => form.locator('[data-pregunta-on] [data-dia="15"]').first().click()),
      },
      { paso: '7-papel', titulo: 'Lista para guardar' },
    ],
  },
  { nombre: 'mis-cuentas', titulo: 'Mis cuentas', ruta: '#tesoreria', listo: '#sec-tesoreria.active #lista-tesoreria' },
  {
    nombre: 'ficha-cuenta', titulo: 'Ficha de una cuenta', ruta: '#tesoreria',
    antes: (page) => tocarAccion(page, 'cuenta-detalle', 'c1'),
    listo: '#modal-detalle-fila[data-open]',
  },
  {
    nombre: 'agregar-cuenta', titulo: 'Agregar a Mis cuentas', ruta: '#tesoreria',
    antes: (page) => tocarAccion(page, 'nueva-cuenta'),
    listo: '.modal-overlay[data-open][data-dom="tesoreria"]',
  },
  { nombre: 'me-deben', titulo: 'Me deben', ruta: '#personales', listo: '#sec-personales.active #lista-personales' },
  {
    nombre: 'ficha-prestamo', titulo: 'Ficha de un préstamo', ruta: '#personales',
    antes: (page) => tocarAccion(page, 'personal-detalle', 'pe2'),
    listo: '#modal-detalle-fila[data-open]',
  },
  {
    nombre: 'nuevo-prestamo', titulo: 'Nuevo préstamo', ruta: '#personales',
    antes: (page) => tocarAccion(page, 'nuevo-personal'),
    listo: '#modal-personal[data-open]',
  },
  {
    nombre: 'me-pago', titulo: 'Me pagó', ruta: '#personales',
    antes: (page) => tocarAccion(page, 'pagar-personal', 'pe2'),
    listo: '#modal-pago-personal[data-open]',
  },
];

/** Toca una acción delegada sin buscar su botón (como la ficha de la deuda). */
function tocarAccion(page, accion, id = '') {
  return page.evaluate(([a, i]) => {
    const b = document.createElement('button');
    b.dataset.action = a;
    if (i) b.dataset.id = i;
    document.body.appendChild(b);
    b.click();
    b.remove();
  }, [accion, id]);
}

// ── AYUDAS DE LOS PASOS ──────────────────────────────────────────

/** Marca una cifra con el teclado de Finko (sus teclas son 0 a 9 y 000). */
async function teclear(zona, cifra) {
  for (const t of cifra) await zona.locator(`[data-tecla="${t}"]`).first().click();
}

async function esperarAtributo(loc, atributo, valor) {
  await loc.page().waitForFunction(
    ([el, a, v]) => el.getAttribute(a) === v,
    [await loc.elementHandle(), atributo, valor],
  );
}

/**
 * La pantalla a la vista: el id de su pregunta o "resumen". `preguntas.js`
 * marca con `data-pregunta-on` el bloque, el resumen y el pie que se ven.
 */
const A_LA_VISTA = '[data-pregunta-on][data-pregunta-id], [data-pregunta-on][data-preguntas-resumen]';

/** Corre `accion` y espera a que la pantalla a la vista sea otra. */
async function cambiaLaPregunta(form, accion) {
  const handle = await form.elementHandle();
  const vista = (f, sel) => f.querySelector(sel)?.dataset.preguntaId ?? 'resumen';
  const antes = await handle.evaluate(vista, A_LA_VISTA);
  await accion();
  await form.page().waitForFunction(
    ([f, sel, a]) => (f.querySelector(sel)?.dataset.preguntaId ?? 'resumen') !== a,
    [handle, A_LA_VISTA, antes],
  );
}

/** "Continuar" de la pregunta a la vista. */
function seguirPregunta(form) {
  return cambiaLaPregunta(form, () => form.locator('[data-preguntas-seguir]:visible').click());
}

// ── ESCENARIO ────────────────────────────────────────────────────
//
// Una persona con un mes normal: tres cuentas, el salario, gastos del mes,
// fijos al día, deudas con entidades y con personas (una cuota vencida),
// una meta, el fondo de emergencia y límites (uno pasado).

const HOY = new Date();
HOY.setHours(12, 0, 0, 0);

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function masDias(n, desde = HOY) {
  const d = new Date(desde);
  d.setDate(d.getDate() + n);
  return d;
}

/** Mismo día, `n` meses después (el día ya viene en 28 o menos). */
function masMeses(d, n) {
  return new Date(d.getFullYear(), d.getMonth() + n, d.getDate(), 12);
}

/** Sin días 29 a 31: así el día de pago existe en todos los meses. */
function sinFinDeMes(d, paso) {
  let r = new Date(d);
  while (r.getDate() > 28) r = masDias(paso, r);
  return r;
}

/** Un día del mes en curso que ya pasó (hoy, si `dia` aún no llega). */
const delMes = (dia) => iso(new Date(HOY.getFullYear(), HOY.getMonth(), Math.min(dia, HOY.getDate()), 12));

const pagos = [];

/**
 * Un fijo o una deuda con su pago anterior hecho y el próximo en `enDias`
 * (negativo: ya pasó sin pagar, la cuota vencida). Nace poco antes del pago
 * anterior: un fijo cubre un vencimiento por pago (ADR 187 D2) y así no
 * arrastra meses sin pagar.
 */
function compromiso(c, enDias) {
  const proximo = sinFinDeMes(masDias(enDias), enDias < 0 ? -1 : 1);
  const anterior = masMeses(proximo, -1);
  const monto = c.tipo === 'fijo' ? c.monto : c.cuotaMensual;
  pagos.push({
    id: `pago-${c.id}`, compromisoId: c.id, categoria: c.tipo === 'fijo' ? 'Gastos fijos' : 'Deudas',
    descripcion: c.descripcion, monto, fecha: iso(anterior), cuentaId: 'c1',
  });
  return { frecuencia: 'Mensual', activo: true, ...c, diaPago: proximo.getDate(), fechaCreacion: iso(masDias(-10, anterior)) };
}

function escenario() {
  const compromisos = [
    compromiso({ id: 'f1', tipo: 'fijo', descripcion: 'Arriendo', monto: 1_350_000, categoria: 'Arriendo' }, 4),
    compromiso({ id: 'f2', tipo: 'fijo', descripcion: 'EPM', monto: 236_400, categoria: 'Servicios públicos' }, 9),
    compromiso({ id: 'f3', tipo: 'fijo', descripcion: 'Claro hogar', monto: 119_900, categoria: 'Internet y TV' }, 15),
    compromiso({ id: 'f4', tipo: 'fijo', descripcion: 'Netflix', monto: 44_900, categoria: 'Streaming' }, 20),
    compromiso({ id: 'f5', tipo: 'fijo', descripcion: 'Gimnasio', monto: 99_000, categoria: 'Gimnasio' }, 24),
    compromiso({
      id: 'd1', tipo: 'deuda-entidad', descripcion: 'Tarjeta Bancolombia', categoria: 'Tarjeta de crédito',
      saldoTotal: 1_450_000, cupoTotal: 3_000_000, cuotaMensual: 180_000, tasa: 0.28, tasaUnidad: 'EA',
    }, 6),
    compromiso({
      id: 'd2', tipo: 'deuda-entidad', descripcion: 'Libre inversión Davivienda', categoria: 'Libre inversión',
      saldoTotal: 6_200_000, cuotaMensual: 410_000, tasa: 0.22, tasaUnidad: 'EA',
    }, -4),
    compromiso({
      id: 'd3', tipo: 'deuda-personal', descripcion: 'Andrés', categoria: 'Familiar',
      saldoTotal: 800_000, cuotaMensual: 200_000, tasa: 0,
    }, 12),
    compromiso({
      id: 'd4', tipo: 'deuda-personal', descripcion: 'Natillera de la oficina', categoria: 'Natillera',
      saldoTotal: 300_000, cuotaMensual: 50_000, tasa: 0,
    }, 17),
  ];
  const diaDeHoy = HOY.getDate();
  const gasto = (id, descripcion, monto, categoria, hace, cuentaId = 'c1') =>
    ({ id, descripcion, monto, categoria, fecha: delMes(diaDeHoy - hace), cuentaId });
  return estadoBase({
    perfil: { nombre: 'Laura', smmlv: 1_750_905 },
    cuentas: [
      {
        id: 'c1', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 2_870_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z',
        exenta4x1000: true, cuotaManejo: { monto: 18_000, diaCobro: 5 }, datosTransferencia: { llaves: [{ tipo: 'Celular', valor: '3001234567' }] },
      },
      { id: 'c2', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 342_500, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
      { id: 'c3', nombre: 'Efectivo', banco: 'Efectivo', tipo: 'Efectivo', saldo: 95_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
    ],
    ingresos: [
      { id: 'i1', descripcion: 'Salario', monto: 4_200_000, frecuencia: 'Mensual', diaPago: sinFinDeMes(masDias(8), 1).getDate(), activo: true, fechaCreacion: '2026-01-01' },
    ],
    gastos: [
      gasto('g1', 'Almuerzo de trabajo', 22_000, 'Restaurantes', 0, 'c2'),
      gasto('g2', 'Café con pan', 9_500, 'Café', 0, 'c3'),
      gasto('g3', 'Mercado de la semana', 186_300, 'Mercado', 1),
      gasto('g4', 'Taxi a la casa', 16_800, 'Bus, taxi y apps', 1, 'c2'),
      gasto('g5', 'Cena con amigos', 118_000, 'Restaurantes', 3),
      gasto('g6', 'Gasolina', 120_000, 'Carro o moto', 5),
      gasto('g7', 'Droguería', 38_700, 'Salud', 6, 'c2'),
      gasto('g8', 'Domicilio', 46_000, 'Restaurantes', 8, 'c2'),
      gasto('g9', 'Chaqueta', 189_900, 'Ropa', 10),
      gasto('g10', 'Mercado del mes', 412_600, 'Mercado', 12),
      gasto('g11', 'Cine', 52_000, 'Entretenimiento', 14, 'c2'),
      gasto('g12', 'Comida del perro', 74_900, 'Mascotas', 16),
      ...pagos,
    ],
    compromisos,
    presupuestos: [
      { id: 'p1', categoria: 'Restaurantes', montoMensual: 150_000, activo: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
      { id: 'p2', categoria: 'Mercado', montoMensual: 900_000, activo: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
      { id: 'p3', categoria: 'Bus, taxi y apps', montoMensual: 150_000, activo: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
    ],
    metas: [
      { id: 'm1', nombre: 'Viaje a San Andrés', montoObjetivo: 4_000_000, montoActual: 1_350_000, fechaCreacion: '2026-01-01' },
      { id: 'm2', nombre: 'Computador nuevo', montoObjetivo: 3_200_000, montoActual: 2_480_000, fechaCreacion: '2026-03-01' },
    ],
    personales: [
      { id: 'pe1', persona: 'Camila', monto: 250_000, pagado: 100_000, fecha: iso(masDias(-40)), fechaLimite: iso(masDias(20)), liquidado: false, fechaCreacion: `${iso(masDias(-40))}T00:00:00.000Z` },
      {
        id: 'pe2', persona: 'Andrés Gómez', monto: 500_000, pagado: 200_000, capitalPagado: 200_000, motivo: 'Para el arriendo', cuentaId: 'c1',
        fecha: iso(masDias(-29)), fechaLimite: iso(masDias(-3)), liquidado: false, fechaCreacion: `${iso(masDias(-29))}T00:00:00.000Z`,
        abonos: [
          { fecha: iso(masDias(-21)), monto: 100_000, aCapital: 100_000, aInteres: 0, cuentaId: 'c1' },
          { fecha: iso(masDias(-7)), monto: 100_000, aCapital: 100_000, aInteres: 0, cuentaId: 'c1' },
        ],
      },
      { id: 'pe3', persona: 'Tía Marta', monto: 250_000, pagado: 0, motivo: 'Para el mercado', fecha: iso(masDias(-60)), liquidado: false, fechaCreacion: `${iso(masDias(-60))}T00:00:00.000Z` },
      {
        id: 'pe4', persona: 'Laura', monto: 150_000, pagado: 150_000, capitalPagado: 150_000, motivo: 'Para el bus', cuentaId: 'c2',
        fecha: iso(masDias(-30)), fechaLimite: iso(masDias(-2)), liquidado: true, fechaCreacion: `${iso(masDias(-30))}T00:00:00.000Z`,
        abonos: [{ fecha: iso(masDias(-11)), monto: 150_000, aCapital: 150_000, aInteres: 0, cuentaId: 'c2' }],
      },
    ],
    ahorro: {
      fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 2_100_000 },
      aportes: [{ id: 'ap1', monto: 300_000, fecha: delMes(1), nota: 'Aporte de la quincena' }],
    },
  });
}

// ── SERVIDOR ─────────────────────────────────────────────────────

function puertoLibre() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

/** El servidor de los E2E, con su comando y su espera, en un puerto propio. */
async function levantarServidor() {
  const puerto = await puertoLibre();
  const [programa, ...args] = configE2E.webServer.command.split(' ');
  args[args.length - 1] = String(puerto);
  const proceso = spawn(programa, args, { cwd: RAIZ, stdio: 'ignore', windowsHide: true });
  const url = `http://localhost:${puerto}`;
  const limite = Date.now() + (configE2E.webServer.timeout ?? 15_000);
  while (Date.now() < limite) {
    if (proceso.exitCode !== null) break;
    try {
      if ((await fetch(`${url}/index.html`)).ok) return { url, cerrar: () => proceso.kill() };
    } catch { /* todavía no escucha */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  proceso.kill();
  throw new Error(`El servidor (${configE2E.webServer.command}) no respondió en ${url}`);
}

// ── CAPTURA ──────────────────────────────────────────────────────

/**
 * Espera a que las letras carguen y a que pasen los fundidos de entrada. La
 * hoja abierta vuelve arriba: tocar una opción de abajo la deja desplazada y
 * la captura debe mostrar la pantalla desde su encabezado.
 */
async function asentar(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const el = document.activeElement;
    if (el && el.matches('input, textarea')) el.blur();
    for (const caja of document.querySelectorAll('.modal-overlay[data-open] *')) {
      if (caja.scrollTop) caja.scrollTop = 0;
    }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
  await page.waitForTimeout(400);
}

async function capturar(page, archivo) {
  await asentar(page);
  // MCD.1a: FK_COMPLETA=1 saca la página entera (para comparar con un lienzo).
  await page.screenshot({ path: archivo, animations: 'disabled', caret: 'hide', fullPage: process.env.FK_COMPLETA === '1' });
}

/**
 * Una entrada de PANTALLAS en un tema. Devuelve los archivos escritos; si
 * algo falla, el error lleva los que alcanzaron a salir.
 */
async function sacarPantalla(contexto, estado, pantalla, carpeta) {
  const escritos = [];
  const page = await contexto.newPage();
  page.setDefaultTimeout(10_000);
  let donde = 'al abrir';
  try {
    await sembrar(page, estado);
    await page.goto(`/${pantalla.ruta}`);
    await page.waitForSelector('.section.active');
    if (pantalla.antes) await pantalla.antes(page);
    await page.locator(pantalla.listo).first().waitFor();
    if (!pantalla.pasos) {
      const archivo = path.join(carpeta, `${pantalla.nombre}.png`);
      await capturar(page, archivo);
      escritos.push(archivo);
      return escritos;
    }
    const form = page.locator(pantalla.listo).first();
    for (const p of pantalla.pasos) {
      donde = `en el paso ${p.paso}`;
      if (p.preparar) await p.preparar(form, page);
      const archivo = path.join(carpeta, `${pantalla.nombre}-${p.paso}.png`);
      await capturar(page, archivo);
      escritos.push(archivo);
      if (p.seguir) await p.seguir(form, page);
    }
    return escritos;
  } catch (err) {
    const e = new Error(`${donde}: ${String(err.message).split('\n')[0]}`);
    e.escritos = escritos;
    throw e;
  } finally {
    await page.close();
  }
}

// ── LEEME ────────────────────────────────────────────────────────

function git(...args) {
  try {
    return execFileSync('git', args, { cwd: RAIZ, encoding: 'utf8' }).trim();
  } catch {
    return '';
  }
}

async function cacheName() {
  const sw = await readFile(path.join(RAIZ, 'service-worker.js'), 'utf8');
  return sw.match(/const CACHE_NAME\s*=\s*'([^']+)'/)?.[1] ?? 'desconocido';
}

/** Las filas de la tabla, en el orden de PANTALLAS, solo con lo que salió. */
function listaDeArchivos(hechos) {
  const filas = [];
  for (const p of PANTALLAS) {
    if (!p.pasos) filas.push([`${p.nombre}.png`, p.titulo]);
    else for (const s of p.pasos) filas.push([`${p.nombre}-${s.paso}.png`, `${p.titulo}, paso ${s.titulo}`]);
  }
  return filas.filter(([archivo]) => hechos.has(archivo));
}

async function escribirLeeme(salida, hechos, fallas) {
  const ahora = new Date();
  const fecha = `${iso(ahora)} ${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;
  const commit = git('rev-parse', '--short', 'HEAD') || 'desconocido';
  const sucio = git('status', '--porcelain', '--', 'index.html', 'modules', 'styles', 'service-worker.js')
    ? ' (con cambios sin commitear en index.html, modules, styles o el Service Worker)' : '';
  const lineas = [
    '# Capturas de la app',
    '',
    'Cómo se ve Finko hoy en el teléfono: la referencia para Claude Design.',
    'No se editan a mano. `pnpm capturas` (scripts/capturas.mjs, en el repo) vacía',
    '`oscuro/` y `claro/` y las vuelve a escribir en cada corrida.',
    '',
    `- Fecha: ${fecha}`,
    `- Commit: ${commit}${sucio}`,
    `- Service Worker: ${await cacheName()}`,
    `- Teléfono: Redmi Note 11, ${TELEFONO.viewport.width} x ${TELEFONO.viewport.height}, escala ${TELEFONO.deviceScaleFactor}`,
    '- Temas: `oscuro/` y `claro/`, con los mismos nombres de archivo',
    '- Datos: un escenario de ejemplo, con fechas relativas al día de la corrida',
    '',
    '## Pantallas',
    '',
    '| Archivo | Pantalla |',
    '|---|---|',
    ...listaDeArchivos(hechos).map(([a, t]) => `| ${a} | ${t} |`),
    '',
  ];
  if (fallas.length) {
    lineas.push('## Fallaron en esta corrida', '', ...fallas.map((f) => `- ${f}`), '');
  }
  await writeFile(path.join(salida, 'LEEME.md'), lineas.join('\n'), 'utf8');
}

// ── PRINCIPAL ────────────────────────────────────────────────────

async function main() {
  const salida = process.argv[2] ? path.resolve(process.argv[2]) : SALIDA_POR_DEFECTO;
  // GAS.20a: un tercer argumento ("deuda-entidad,deuda-persona") saca solo esas.
  const solo = process.argv[3] ? process.argv[3].split(',') : null;
  const pantallas = solo ? PANTALLAS.filter(p => solo.includes(p.nombre)) : PANTALLAS;
  for (const t of TEMAS) {
    await rm(path.join(salida, t.carpeta), { recursive: true, force: true });
    await mkdir(path.join(salida, t.carpeta), { recursive: true });
  }

  const estado = escenario();
  const servidor = await levantarServidor();
  const navegador = await chromium.launch();
  const fallas = [];
  const hechos = new Set();
  let total = 0;
  const anotar = (escritos = []) => {
    total += escritos.length;
    for (const a of escritos) hechos.add(path.basename(a));
  };
  try {
    for (const tema of TEMAS) {
      const contexto = await navegador.newContext({
        ...TELEFONO,
        baseURL: servidor.url,
        colorScheme: tema.colorScheme,
        serviceWorkers: 'block',
      });
      await contexto.addInitScript((t) => localStorage.setItem('fk_theme', t), tema.fkTheme);
      const carpeta = path.join(salida, tema.carpeta);
      for (const pantalla of pantallas) {
        try {
          anotar(await sacarPantalla(contexto, estado, pantalla, carpeta));
        } catch (err) {
          anotar(err.escritos);
          fallas.push(`${tema.carpeta}/${pantalla.nombre}: ${err.message}`);
        }
      }
      await contexto.close();
    }
  } finally {
    await navegador.close();
    servidor.cerrar();
  }

  if (!solo) await escribirLeeme(salida, hechos, fallas);
  console.log(`${total} capturas en ${salida}`);
  if (fallas.length) {
    console.log(`\nFallaron ${fallas.length}:`);
    for (const f of fallas) console.log(`- ${f}`);
  }
  if (total === 0) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
