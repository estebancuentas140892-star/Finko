import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  vencimientosParaCalendario, generarICS, nombreArchivoICS, AVISOS_PREVIOS, DIAS_EN_CALENDARIO,
} from '../../modules/infra/calendario-ics.js';
import { renderPanelConfig } from '../../modules/dominio/config/view.js';
import { S, createInitialState } from '../../modules/core/state.js';

// MEJ.6 (ADR 235): los pagos en el calendario del teléfono.

const HOY = new Date(2027, 0, 10); // 10 de enero de 2027

function fijo(extra = {}) {
  return {
    id: 'f1', tipo: 'fijo', descripcion: 'Netflix', monto: 45900, frecuencia: 'Mensual',
    diaPago: 15, fechaCreacion: '2026-06-01T10:00:00', activo: true, ...extra,
  };
}

describe('vencimientosParaCalendario()', () => {
  it('un fijo mensual da doce fechas en el año, con su nombre y su valor', () => {
    const v = vencimientosParaCalendario([fijo()], HOY);
    expect(v).toHaveLength(12);
    expect(v[0]).toEqual({ id: 'f1', fecha: '2027-01-15', nombre: 'Netflix', monto: 45900 });
    expect(v.at(-1).fecha).toBe('2027-12-15');
  });

  it('usa la regla del Calendario: el 31 cae el último día de febrero', () => {
    const v = vencimientosParaCalendario([fijo({ diaPago: 31 })], HOY);
    expect(v.map(x => x.fecha)).toContain('2027-02-28');
  });

  it('respeta la fecha del primer pago', () => {
    const v = vencimientosParaCalendario([fijo({ fechaInicio: '2027-04-15' })], HOY);
    expect(v[0].fecha).toBe('2027-04-15');
  });

  it('deja fuera lo inactivo, lo diario y las deudas saldadas', () => {
    const v = vencimientosParaCalendario([
      fijo({ id: 'a', activo: false }),
      fijo({ id: 'b', frecuencia: 'Diario' }),
      { id: 'c', tipo: 'deuda-entidad', descripcion: 'Tarjeta', cuotaMensual: 200000, saldoTotal: 0, frecuencia: 'Mensual', diaPago: 5, fechaCreacion: '2026-01-01T00:00:00' },
    ], HOY);
    expect(v).toEqual([]);
  });

  it('una deuda con saldo lleva su cuota', () => {
    const v = vencimientosParaCalendario([
      { id: 'd', tipo: 'deuda-entidad', descripcion: 'Tarjeta', cuotaMensual: 200000, saldoTotal: 900000, frecuencia: 'Mensual', diaPago: 5, fechaCreacion: '2026-01-01T00:00:00' },
    ], HOY);
    expect(v[0]).toMatchObject({ fecha: '2027-02-05', monto: 200000 });
  });

  it('no mira más allá de un año', () => {
    expect(DIAS_EN_CALENDARIO).toBe(365);
    const v = vencimientosParaCalendario([fijo({ frecuencia: 'Anual', diaPago: 9, fechaCreacion: '2026-01-09T00:00:00' })], HOY);
    expect(v.every(x => x.fecha <= '2028-01-10')).toBe(true);
  });

  it('sin compromisos, nada', () => {
    expect(vencimientosParaCalendario(undefined, HOY)).toEqual([]);
  });
});

describe('generarICS()', () => {
  const AHORA = new Date(Date.UTC(2027, 0, 10, 13, 5, 9));
  const v = [{ id: 'f1', fecha: '2027-01-15', nombre: 'Netflix', monto: 45900 }];

  it('arma un VCALENDAR con CRLF, un evento y su alarma un día antes', () => {
    const ics = generarICS(v, { ahora: AHORA });
    expect(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics).toContain('UID:f1-20270115@finko');
    expect(ics).toContain('DTSTAMP:20270110T130509Z');
    expect(ics).toContain('DTSTART:20270115T080000');
    expect(ics).toContain('SUMMARY:Pagar Netflix: $45.900');
    expect(ics).toContain('TRIGGER:-P1D');
    expect(ics.split('\r\n').every(l => !l.includes('\n'))).toBe(true);
  });

  it('respeta la hora y el aviso del mismo día', () => {
    const ics = generarICS(v, { hora: '19:30', avisoDias: 0, ahora: AHORA });
    expect(ics).toContain('DTSTART:20270115T193000');
    expect(ics).toContain('TRIGGER:PT0M');
  });

  it('una hora inválida vuelve a la sugerida', () => {
    expect(generarICS(v, { hora: '25:99', ahora: AHORA })).toContain('DTSTART:20270115T080000');
  });

  it('sin valor cuando el ojo o el candado lo piden (D4)', () => {
    const ics = generarICS(v, { conMonto: false, ahora: AHORA });
    expect(ics).toContain('SUMMARY:Pagar Netflix\r\n');
    expect(ics).not.toContain('45.900');
  });

  it('escapa comas, punto y coma y saltos de línea', () => {
    const ics = generarICS([{ id: 'x', fecha: '2027-01-15', nombre: 'Luz, agua; gas\nhogar', monto: 0 }], { ahora: AHORA });
    expect(ics).toContain('SUMMARY:Pagar Luz\\, agua\\; gas\\nhogar');
  });

  it('pliega a 75 octetos sin partir una letra con tilde', () => {
    const largo = 'Administración del edificio Las Acacias, torre 3, apartamento 1204';
    const ics = generarICS([{ id: 'x', fecha: '2027-01-15', nombre: largo, monto: 350000 }], { ahora: AHORA });
    const enc = new TextEncoder();
    for (const linea of ics.split('\r\n')) expect(enc.encode(linea).length).toBeLessThanOrEqual(75);
    const desplegado = ics.replace(/\r\n /g, '');
    expect(desplegado).toContain('SUMMARY:Pagar Administración del edificio Las Acacias\\, torre 3\\, apartamento 1204: $350.000');
  });

  it('el nombre del archivo lleva la fecha', () => {
    expect(nombreArchivoICS('2027-01-10')).toBe('finko-pagos-2027-01-10.ics');
  });

  it('el aviso sugerido es un día antes', () => {
    expect(AVISOS_PREVIOS[0].dias).toBe(1);
  });
});

describe('Ajustes: "En el calendario de tu teléfono" (MEJ.6)', () => {
  let notificacion;
  beforeEach(() => {
    Object.assign(S, createInitialState());
    notificacion = globalThis.Notification;
    document.body.innerHTML = '<div id="panel-config"></div>';
  });
  afterEach(() => {
    if (notificacion === undefined) delete globalThis.Notification;
    else globalThis.Notification = notificacion;
  });

  it('aparece aunque el navegador no tenga notificaciones (Safari del iPhone)', () => {
    delete globalThis.Notification;
    renderPanelConfig();
    const bloque = document.getElementById('config-calendario');
    expect(bloque).not.toBeNull();
    expect(bloque.querySelector('[data-action="calendario-pagos"]')).not.toBeNull();
    expect(document.body.textContent).not.toContain('notificaciones push');
  });

  it('aparece también con el permiso concedido, con aviso y hora', () => {
    globalThis.Notification = { permission: 'granted' };
    renderPanelConfig();
    expect(document.getElementById('config-calendario-aviso').options).toHaveLength(AVISOS_PREVIOS.length);
    expect(document.getElementById('config-calendario-hora').value).toBe('08:00');
  });
});
