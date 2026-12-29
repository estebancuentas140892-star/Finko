import { test, expect } from '@playwright/test';
import { estadoBase, sembrar } from './helpers/estado.js';

// ADR 344: el botón principal en dorado, las ventanas en el verde de Finko y,
// al bajar el teclado, nada de lo de atrás se asoma. ADR 345: la tarjeta de un pago.

test.use({ viewport: { width: 393, height: 800 }, hasTouch: true, isMobile: true });

/** Lo que mide Finko mientras el celular tiene el teclado abierto. */
const conTeclado = page => page.evaluate(() => {
  const raiz = document.documentElement;
  raiz.style.setProperty('--fk-vv-alto', '420px');
  raiz.style.setProperty('--fk-vv-arriba', '0px');
  raiz.dataset.teclado = 'abierto';
});

const FIJO = { tipo: 'fijo', frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-12-01T15:00:00.000Z' };
const inicio = async (page, compromisos) => {
  await page.clock.setFixedTime(new Date('2026-12-22T09:00:00-05:00'));
  await sembrar(page, estadoBase({
    config: { nivel: 'principiante', gruposVistos: true },
    cuentas: [{ id: 'c', nombre: 'Nequi', tipo: 'Ahorros', banco: 'Nequi', saldo: 9_000_000, activa: true, fechaCreacion: '2026-12-01T15:00:00.000Z' }],
    compromisos,
  }));
  await page.goto('/#dash');
  await expect(page.locator('.gru-cosa')).toBeVisible();
};

test('al bajar el teclado en la primera vez no se asoma la barra de abajo', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#form-onboarding')).toBeVisible();
  await conTeclado(page);
  await page.waitForTimeout(400);
  const abajo = () => page.screenshot({ clip: { x: 0, y: 640, width: 393, height: 160 }, animations: 'disabled' });
  const conBarra = await abajo();
  await page.locator('#sidebar').evaluate(e => { e.style.visibility = 'hidden'; });
  expect(conBarra.equals(await abajo())).toBe(true);
});

for (const tema of ['light', 'dark']) {
  test(`el botón principal se lee y el logo va sin cuadro (${tema})`, async ({ page }) => {
    await page.addInitScript(t => localStorage.setItem('fk_theme', t), tema);
    await page.goto('/');
    const boton = page.locator('#form-onboarding [type="submit"]');
    // De noche el esmeralda sube un tono para verse sobre lo oscuro (ADR 392 D13).
    await expect(boton).toHaveCSS('color', 'rgb(255, 255, 255)');
    expect(await boton.evaluate(e => getComputedStyle(e).backgroundImage)).toContain(tema === 'dark' ? 'rgb(23, 128, 79)' : 'rgb(17, 92, 58)');
    await expect(page.locator('.pu__marca')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(page.locator('.pu__marca use')).toHaveAttribute('href', '#id-isotipo-metal');
  });
}

test('la tarjeta de un pago: el valor va al lado del nombre si caben los dos', async ({ page }) => {
  await inicio(page, [{ ...FIJO, id: 'a', descripcion: 'Arriendo', monto: 1_200_000, diaPago: 18, categoria: 'Arriendo' }]);
  const cosa = page.locator('.gru-cosa');
  await expect(cosa.locator('.gru-cosa__cab > .gru-cosa__monto')).toHaveText('$1.200.000');
  await expect(cosa.locator('.gru-logo__parte use')).toHaveAttribute('href', '#i-sello-fijos');
});

test('la tarjeta de un pago: si no caben, el valor baja y el nombre sigue de corrido', async ({ page }) => {
  const cosa = page.locator('.gru-cosa');
  await inicio(page, [{ id: 'd', tipo: 'deuda-entidad', categoria: 'Libre inversión', descripcion: 'Davivienda', entidad: 'Davivienda', saldoTotal: 5_000_000, cuotaMensual: 410_000, diaPago: 18, tasa: 0.18, tasaUnidad: 'EA', frecuencia: 'Mensual', activo: true, fechaCreacion: FIJO.fechaCreacion }]);
  await expect(cosa.locator('.gru-cosa__hoja > .gru-cosa__monto')).toHaveText('$410.000');
  const nombre = cosa.locator('.gru-cosa__que');
  await expect(nombre).toHaveText('Cuota de Davivienda');
  expect(await nombre.evaluate(e => e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight))).toBeLessThan(1.5);
});

// ADR 349: las piezas del aviso encajan y nada se sale, tampoco en un celular chico con la letra grande.
for (const [ancho, letra] of [[393, 16], [320, 20.8]]) {
  test(`el aviso de un pago cabe a ${ancho} px con la letra a ${letra} px`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 700 });
    await page.goto('/');
    await page.evaluate(async (px) => {
      document.documentElement.style.fontSize = `${px}px`;
      const [{ mostrarToast }, { cifrasDelPago }] = await Promise.all([import('/modules/ui/toast.js'), import('/modules/ui/cifras-del-pago.js')]);
      mostrarToast({ titulo: 'Pagaste la cuota de Davivienda', cifras: cifrasDelPago({ nombre: 'Bancolombia', banco: 'Bancolombia', saldo: 1_124_100_000 }, { queda: 246_290_000 }), accion: { texto: 'Deshacer', alTocar() {} }, enlace: { texto: 'Me cobraron más', alTocar() {} } });
    }, letra);
    const aviso = page.locator('.fk-toast');
    await expect(aviso.locator('.fk-toast__cifra')).toHaveText(['Te queda en Bancolombia $1.124.100.000', 'Te queda en tu fondo $246.290.000']);
    expect(await aviso.evaluate(t => [...t.querySelectorAll('.fk-toast__cifra b')].every(e => e.getBoundingClientRect().right <= t.getBoundingClientRect().right - 10))).toBe(true);
    // Los botones son la pieza que cierra: llegan al borde sin pasarse, y su texto cabe (ADR 391).
    expect(await aviso.evaluate(t => [...t.querySelectorAll('.fk-toast__pie button')].every(e => e.getBoundingClientRect().right <= t.getBoundingClientRect().right + 0.5 && e.scrollWidth <= e.clientWidth))).toBe(true);
  });
}

// ADR 350, 360 y 371: el fondo con sus dos valores y una línea; al pie, los dos botones encajan o van uno sobre otro.
for (const [ancho, letra, juntos] of [[393, 16, true], [360, 16, true], [320, 20.8, false]]) {
  test(`"Este pago usa tu fondo" cabe a ${ancho} px con la letra a ${letra} px`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 740 });
    await page.goto('/');
    await page.evaluate(async (px) => {
      document.documentElement.style.fontSize = `${px}px`;
      const { htmlUsaElFondo } = await import('/modules/ui/fijo-vista.js');
      const h = htmlUsaElFondo({ usa: 85_250_000, queda: 154_750_000 }, false);
      document.getElementById('fijo-hoja-cuerpo').innerHTML = h.cuerpo;
      document.getElementById('fijo-hoja-pie').innerHTML = h.pie;
      (await import('/modules/ui/modales.js')).abrirModal(document.getElementById('modal-fijo'));
    }, letra);
    const hoja = page.locator('#modal-fijo');
    await expect(hoja.locator('.fondo-barra__parte')).toHaveText(['Te quedan $154.750.000', 'Usas $85.250.000']);
    const [otra, si] = await hoja.locator('.ano-dias button').evaluateAll(bs => bs.map(b => { const r = b.getBoundingClientRect(); return { izq: r.left, der: r.right, arriba: r.top, alto: r.height }; }));
    expect(si.der).toBeLessThanOrEqual(ancho);
    expect(si.alto).toBeLessThan(80);
    // Ningún valor se corta.
    expect(await hoja.locator('.fondo-barra__parte').evaluateAll(ps => ps.every(p => p.getBoundingClientRect().right <= document.documentElement.clientWidth))).toBe(true);
    expect(juntos ? otra.arriba === si.arriba && otra.der < si.izq : otra.arriba < si.arriba).toBe(true);
  });
}

// ADR 371: cada valor lleva el color de su pedazo; si se usa todo, no queda pedazo verde.
test('la línea del fondo dice con el color qué queda y qué se usa', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/');
  const ver = (queda, usa) => page.evaluate(async ([queda, usa]) => {
    document.documentElement.style.fontSize = '20.8px';
    const { htmlBarraDelFondo } = await import('/modules/ui/barra-del-fondo.js');
    const caja = Object.assign(document.createElement('div'), { innerHTML: htmlBarraDelFondo({ queda, usa, esPlan: true }) });
    caja.style.width = '260px';
    document.body.append(caja);
    const [linea, ...partes] = [caja.querySelector('.fondo-barra__linea'), ...caja.querySelectorAll('.fondo-barra__parte')];
    const de = (e, p) => getComputedStyle(e, p);
    const r = {
      pedazos: ['::before', '::after'].filter(p => de(linea, p).display !== 'none').map(p => de(linea, p).backgroundImage),
      marcas: partes.map(p => de(p, '::before').backgroundImage),
      izquierda: new Set(partes.map(p => Math.round(p.getBoundingClientRect().left))).size,
      chico: parseFloat(de(linea, '::after').width),
    };
    caja.remove();
    return r;
  }, [queda, usa]);

  const larga = await ver(154_750_000, 85_250_000);
  expect(larga.pedazos).toEqual(larga.marcas);
  expect(new Set(larga.marcas).size).toBe(2);
  // Con la letra grande bajan de renglón y quedan una debajo de la otra.
  expect(larga.izquierda).toBe(1);
  // Un pedazo pequeño se alcanza a ver.
  expect((await ver(29_000_000, 50_000)).chico).toBeGreaterThanOrEqual(12);
  const toda = await ver(0, 1_200_000);
  expect(toda.pedazos).toEqual([larga.marcas[1]]);
});

// ADR 385 D13: Volver es la punta de la pantalla en Buscar, y las secciones no la llevan.
for (const [ancho, alto] of [[320, 568], [393, 873], [430, 932]]) {
  test(`Volver llega a la esquina y se puede tocar, ${ancho} de ancho`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    await inicio(page, [{ ...FIJO, id: 'a', descripcion: 'Arriendo', monto: 1_200_000, diaPago: 18, categoria: 'Arriendo' }]);
    const enLaEsquina = async (volver) => {
      await expect(volver).toBeVisible();
      await expect.poll(() => volver.evaluate(e => {
        const r = e.getBoundingClientRect();
        return [Math.round(r.left), Math.round(r.top), r.height >= 44, e.contains(document.elementFromPoint(r.left + 30, r.top + 22))];
      })).toEqual([0, 0, true, true]);
    };
    for (const seccion of ['gast', 'fondo', 'tesoreria', 'movimientos', 'agenda']) {
      await page.evaluate(h => { location.hash = h; }, seccion);
      await expect(page.locator(`#sec-${seccion}`)).toBeVisible();
      await expect(page.locator(`#sec-${seccion} [aria-label^="Volver a "]:visible`)).toHaveCount(0);
    }
    await page.evaluate(() => { location.hash = 'mas'; });
    await page.locator('#sec-mas .mas-buscar').click();
    await enLaEsquina(page.locator('.buscar__barra > .boton-cab'));
  });
}
