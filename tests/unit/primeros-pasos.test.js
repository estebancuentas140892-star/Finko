/**
 * primeros-pasos.test.js - "Tus primeros pasos" de Inicio en el teléfono
 * (ORI.1f, ADR 215 D5).
 *
 * Cubre:
 * - pasosHechos() y guiaAbierta(): el estado sale de los datos.
 * - htmlPrimerosPasos(): "N de 3", los pasos hechos en una línea, el
 *   siguiente abierto con Tino y lo que falta con su ruta.
 * - contenidoPrimerosPasos(): el cierre sale una vez y solo a quien vio la
 *   guía abierta; las marcas se anotan solo con Inicio a la vista.
 * - htmlAtencionHoy() sin fijos ni deudas: la línea que explica, sin Tino.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  pasosHechos, guiaAbierta, htmlPrimerosPasos, htmlCierrePasos, contenidoPrimerosPasos, _reiniciarCierre,
} from '../../modules/ui/primeros-pasos.js';
import { htmlAtencionHoy } from '../../modules/ui/atencion-hoy.js';

const _dom = (html) => {
  const div = document.createElement('div');
  div.innerHTML = html;
  return div;
};

const CUENTA = { id: 'c1', nombre: 'Nequi', activa: true };
const estado = (o = {}) => ({
  cuentas: [], gastos: [], compromisos: [], config: { seccionesVistas: [] }, ...o,
});

describe('pasosHechos() y guiaAbierta() (ORI.1f, ADR 215 D5)', () => {
  it('sin cuentas no hay tarjeta: la guía la dice el hero', () => {
    expect(pasosHechos(estado()).hechos).toBe(0);
    expect(guiaAbierta(estado())).toBe(false);
  });

  it('cuenta los tres pasos con los datos; una cuenta inactiva no cuenta', () => {
    expect(pasosHechos(estado({ cuentas: [{ ...CUENTA, activa: false }] })).hechos).toBe(0);
    expect(pasosHechos(estado({ cuentas: [CUENTA] })).hechos).toBe(1);
    expect(pasosHechos(estado({ cuentas: [CUENTA], gastos: [{ id: 'g' }] })).hechos).toBe(2);
    const todo = estado({ cuentas: [CUENTA], gastos: [{ id: 'g' }], compromisos: [{ id: 'k' }] });
    expect(pasosHechos(todo).hechos).toBe(3);
    expect(guiaAbierta(todo)).toBe(false);
  });

  it('un fijo o una deuda inactiva no completa el tercer paso', () => {
    const st = estado({ cuentas: [CUENTA], gastos: [{ id: 'g' }], compromisos: [{ id: 'k', activo: false }] });
    expect(pasosHechos(st).pago).toBe(false);
    expect(guiaAbierta(st)).toBe(true);
  });
});

describe('htmlPrimerosPasos()', () => {
  it('con una cuenta: 1 de 3, la cuenta hecha, el gasto abierto con Tino y el pago con su ruta', () => {
    const d = _dom(htmlPrimerosPasos(estado({ cuentas: [CUENTA] })));
    expect(d.querySelector('.primeros-pasos__cuenta').textContent).toBe('1 de 3');
    expect(d.querySelector('.primeros-pasos__barra--1')).not.toBeNull();
    expect(d.querySelector('#primeros-pasos-t').textContent).toBe('Tus primeros pasos');
    const pasos = d.querySelectorAll('.primeros-pasos__paso');
    expect(pasos).toHaveLength(3);
    expect(pasos[0].classList.contains('primeros-pasos__paso--hecho')).toBe(true);
    expect(pasos[0].textContent.trim()).toBe('Agregaste Nequi');
    const abierto = pasos[1].querySelector('button.primeros-pasos__abierto');
    expect(abierto.dataset.action).toBe('nuevo-gasto');
    expect(abierto.querySelector('.tino-sol').dataset.pose).toBe('anima');
    expect(abierto.querySelector('.primeros-pasos__t').textContent).toBe('Registra tu primer gasto');
    expect(abierto.querySelector('.primeros-pasos__d').textContent).toBe('Con el botón + de abajo. Solo cuánto y en qué.');
    expect(pasos[2].querySelector('.primeros-pasos__n').textContent).toBe('3');
    expect(pasos[2].querySelector('.primeros-pasos__d').textContent).toBe('Gastos › Fijos y Deudas');
    // Solo un Tino en la tarjeta: el del paso abierto.
    expect(d.querySelectorAll('.tino-sol')).toHaveLength(1);
  });

  it('con dos cuentas y un gasto: 2 de 3 y el pago abierto lleva a Fijos', () => {
    const d = _dom(htmlPrimerosPasos(estado({ cuentas: [CUENTA, { id: 'c2', nombre: 'Efectivo' }], gastos: [{ id: 'g' }] })));
    expect(d.querySelector('.primeros-pasos__cuenta').textContent).toBe('2 de 3');
    const hechos = [...d.querySelectorAll('.primeros-pasos__paso--hecho')].map(p => p.textContent.trim());
    expect(hechos).toEqual(['Agregaste 2 cuentas', 'Registraste tu primer gasto']);
    const abierto = d.querySelector('a.primeros-pasos__abierto');
    expect(abierto.getAttribute('href')).toBe('#fijos');
    expect(abierto.querySelector('.primeros-pasos__t').textContent).toBe('Anota lo que pagas cada mes');
  });

  it('con el pago y sin gasto, el pago queda hecho y el gasto abierto', () => {
    const d = _dom(htmlPrimerosPasos(estado({ cuentas: [CUENTA], compromisos: [{ id: 'k' }] })));
    expect(d.querySelector('.primeros-pasos__cuenta').textContent).toBe('2 de 3');
    expect(d.querySelector('[data-action="nuevo-gasto"]')).not.toBeNull();
    expect(d.querySelectorAll('.primeros-pasos__paso--hecho')[1].textContent.trim()).toBe('Anotaste lo que pagas cada mes');
  });

  it('el nombre de la cuenta se escapa', () => {
    const html = htmlPrimerosPasos(estado({ cuentas: [{ id: 'c', nombre: '<b>Banco</b>' }] }));
    expect(html).toContain('Agregaste &lt;b&gt;Banco&lt;/b&gt;');
  });

  it('sin nada que decir no hay tarjeta', () => {
    expect(htmlPrimerosPasos(estado())).toBe('');
  });
});

describe('contenidoPrimerosPasos(): el cierre, una vez', () => {
  beforeEach(() => {
    _reiniciarCierre();
    location.hash = '#dash';
  });

  const completo = (vistas) => estado({
    cuentas: [CUENTA], gastos: [{ id: 'g' }], compromisos: [{ id: 'k' }], config: { seccionesVistas: vistas },
  });

  it('con la guía abierta en Inicio anota que se vio', () => {
    const st = estado({ cuentas: [CUENTA] });
    expect(contenidoPrimerosPasos(st)).toContain('Tus primeros pasos');
    expect(st.config.seccionesVistas).toContain('guia-inicio');
  });

  it('fuera de Inicio no anota nada', () => {
    location.hash = '#gast';
    const st = estado({ cuentas: [CUENTA] });
    contenidoPrimerosPasos(st);
    expect(st.config.seccionesVistas).toEqual([]);
  });

  it('quien ya tenía todo anotado sin ver la guía no ve el cierre', () => {
    expect(contenidoPrimerosPasos(completo([]))).toBe('');
  });

  it('quien vio la guía ve el cierre una vez: sigue en el repintado y no vuelve', () => {
    const st = completo(['guia-inicio']);
    const html = contenidoPrimerosPasos(st);
    const d = _dom(html);
    expect(d.querySelector('.primeros-pasos__cuenta').textContent).toBe('3 de 3');
    expect(d.querySelector('#primeros-pasos-t').textContent).toBe('Completaste tus primeros pasos');
    expect(d.querySelector('.tino-sol').dataset.pose).toBe('tino');
    expect(d.querySelector('[data-action="primeros-pasos-listo"]').textContent).toBe('Listo');
    expect(st.config.seccionesVistas).toContain('guia-inicio-cerrada');
    // Un repintado mientras sigues en Inicio no lo quita.
    expect(contenidoPrimerosPasos(st)).toBe(html);
    // Te vas y vuelves: ya no sale.
    _reiniciarCierre();
    expect(contenidoPrimerosPasos(st)).toBe('');
  });

  it('un repintado de fondo fuera de Inicio no gasta el cierre', () => {
    location.hash = '#fijos';
    const st = completo(['guia-inicio']);
    contenidoPrimerosPasos(st);
    expect(st.config.seccionesVistas).not.toContain('guia-inicio-cerrada');
  });

  it('el cierre no usa guion largo', () => {
    expect(htmlCierrePasos()).not.toMatch(/[\u2013\u2014]/);
    expect(htmlPrimerosPasos(estado({ cuentas: [CUENTA] }))).not.toMatch(/[\u2013\u2014]/);
  });
});

describe('htmlAtencionHoy() sin fijos ni deudas (ORI.1f)', () => {
  it('dice en una línea qué va a mostrar, sin Tino ni "Nada pendiente hoy"', () => {
    const d = _dom(htmlAtencionHoy([], { conPagos: false }));
    expect(d.querySelector('.atencion-hoy__explica-t').textContent)
      .toBe('Aquí te avisaremos qué pagar hoy y esta semana, cuando anotes tus fijos y deudas.');
    expect(d.querySelector('.atencion-hoy__ok')).toBeNull();
    expect(d.querySelector('.tino-sol')).toBeNull();
  });

  it('con fijos o deudas sigue "Nada pendiente hoy"', () => {
    const d = _dom(htmlAtencionHoy([], { conPagos: true }));
    expect(d.querySelector('.atencion-hoy__ok .atencion-hoy__frase').textContent).toBe('Nada pendiente hoy');
    expect(d.querySelector('.atencion-hoy__explica')).toBeNull();
  });
});
