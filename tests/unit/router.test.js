/**
 * router.test.js - el foco al navegar.
 *
 * Al navegar, el foco pasa a la sección recién mostrada (el lector de pantalla
 * anuncia su título). Con un modal abierto no: desde PERF.11 el `inert` del
 * fondo llega un cuadro después de abrir el modal, y una acción que navega y
 * abre un modal en el mismo tick (ir-a-crear-cuenta) le sacaba el foco.
 * Y llega al final, después de onNavigate (PERF.12): `focus()` estiliza en el
 * acto, y un cambio de clases posterior obligaba a estilizar dos veces.
 */

import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { initRouter } from '../../modules/infra/router.js';

function montarDom() {
  document.body.innerHTML = `
    <div class="app-shell">
      <section class="section" id="sec-dash" tabindex="-1"></section>
      <section class="section" id="sec-gast" tabindex="-1"></section>
      <section class="section" id="sec-tesoreria" tabindex="-1"></section>
      <section class="section" id="sec-fondo" tabindex="-1"></section>
    </div>
    <div class="modal-overlay" id="modal-cuenta">
      <div class="modal"><input id="campo" /></div>
    </div>`;
}

/** Navega y espera el `hashchange`, que el navegador entrega en otra tarea. */
async function ir(hash) {
  const llego = new Promise((ok) => window.addEventListener('hashchange', ok, { once: true }));
  location.hash = hash;
  await llego;
  focoAlLlegar = document.activeElement;
  // El foco llega con el cuadro (PERF.21), no en el toque.
  await new Promise((ok) => requestAnimationFrame(ok));
}

/** Quién tenía el foco cuando corrió onNavigate, y con qué hash. */
let focoEnOnNavigate = null;
let hashEnOnNavigate = null;
/** Quién lo tenía al terminar el toque, antes del cuadro. */
let focoAlLlegar = null;

beforeAll(async () => {
  montarDom();
  location.hash = '';
  initRouter((h) => { focoEnOnNavigate = document.activeElement; hashEnOnNavigate = h; });
});

beforeEach(montarDom);

describe('el foco al navegar', () => {
  it('pasa a la sección recién mostrada', async () => {
    await ir('#gast');
    expect(document.getElementById('sec-gast').classList.contains('active')).toBe(true);
    expect(document.activeElement).toBe(document.getElementById('sec-gast'));
  });

  it('se queda en el modal si hay uno abierto', async () => {
    const modal = document.getElementById('modal-cuenta');
    modal.dataset.open = '';
    document.getElementById('campo').focus();
    await ir('#tesoreria');
    expect(document.getElementById('sec-tesoreria').classList.contains('active')).toBe(true);
    expect(document.activeElement).toBe(document.getElementById('campo'));
  });

  it('llega después de onNavigate, no antes', async () => {
    await ir('#dash');
    expect(focoEnOnNavigate).not.toBe(document.getElementById('sec-dash'));
    expect(focoAlLlegar).not.toBe(document.getElementById('sec-dash'));
    expect(document.activeElement).toBe(document.getElementById('sec-dash'));
  });

  it('no le quita el foco a quien lo tomó mientras llegaba el cuadro', async () => {
    const campo = document.getElementById('campo');
    window.addEventListener('hashchange', () => queueMicrotask(() => campo.focus()), { once: true });
    await ir('#gast');
    expect(document.activeElement).toBe(campo);
  });
});

// ADR 213 (revisa el 212 D2): la lente Todo se retiró. Un enlace o bookmark
// viejo a #ahorro llega al fondo, la primera lente, y la barra de direcciones
// lo dice. onNavigate recibe el hash resuelto: es el que marca la pestaña.
describe('#ahorro lleva al fondo', () => {
  it('muestra el fondo, reescribe el hash y avisa "fondo"', async () => {
    await ir('#ahorro');
    expect(document.getElementById('sec-fondo').classList.contains('active')).toBe(true);
    expect(location.hash).toBe('#fondo');
    expect(hashEnOnNavigate).toBe('fondo');
  });
});
