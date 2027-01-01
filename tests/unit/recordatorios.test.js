/**
 * recordatorios.test.js - recordatorios en tu calendario (MEJ.6c, ADR 292).
 *
 * - `agenda/recordatorios.js`: las fechas (con el ajuste del 31 y la
 *   quincena del motor de pagos), lo que hay que avisar hoy, la revisión de
 *   la hoja, los textos y los eventos del calendario del teléfono.
 * - `infra/calendario-ics.js`: el mismo archivo de los pagos (ADR 237), con
 *   una fecha por evento, sus alarmas y su versión.
 * - `infra/csv.js`: en iPhone, el archivo sale por Compartir.
 * - El motor de avisos, Atención hoy, Por resolver y la notificación al abrir.
 * - El Calendario del teléfono: la marca, el taco y "Tus recordatorios".
 * - La hoja: guardar, el permiso con el primero, cambiar, el .ics y borrar
 *   con deshacer.
 *
 * Todos los datos son inventados.
 */
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi, onTestFinished } from 'vitest';
import { S, createInitialState } from '../../modules/core/state.js';
import {
  REPETICIONES, ANTICIPACIONES, diasDelRecordatorio, recordatoriosDelMes, proximaFecha,
  recordatoriosParaAvisar, validarRecordatorio,
  horaLegible, textoCuando, textoAviso, textoFaltan, eventosDelRecordatorio,
} from '../../modules/dominio/agenda/recordatorios.js';
import { calendarioICS, generarICS } from '../../modules/infra/calendario-ics.js';
import { entregarArchivo } from '../../modules/infra/csv.js';
import { recolectarAvisos, avisosDeHoy, avisosQueInterrumpen, TIPOS_AVISO } from '../../modules/infra/avisos.js';
import { esDeHoy, gruposAtencionHoy, contenidoGrupo, pendientesDeGrupo } from '../../modules/ui/atencion-hoy.js';
import { formatearAvisoSistema, rutaDeAviso, avisosQueNotifican } from '../../modules/infra/notificaciones.js';
import { marcasDelDia, htmlTacoDia, htmlCalendarioTelefono } from '../../modules/dominio/agenda/telefono.js';
import { htmlHojaRecordatorio, htmlTusRecordatorios, initRecordatorios } from '../../modules/dominio/agenda/hoja-recordatorio.js';
import { renderPanelAvisos } from '../../modules/dominio/resumen/view.js';
import { dispatch } from '../../modules/ui/actions.js';
import { mostrarToast } from '../../modules/ui/toast.js';

// Las pruebas con fechas de 2026 dejan el reloj en ese año.
const en2026 = () => { vi.setSystemTime(new Date(2026, 11, 20, 12)); onTestFinished(() => { vi.useRealTimers(); }); };

// El aviso de abajo se encola y espera su turno: acá basta con saber qué dijo.
vi.mock('../../modules/ui/toast.js', () => ({ mostrarToast: vi.fn() }));

const rec = (extra = {}) => ({
  id: 'r1', concepto: 'Revisión del carro', fecha: '2026-12-20', hora: '08:00',
  repeticion: 'mensual', anticipacion: 0, version: 0, ...extra,
});

describe('las fechas de un recordatorio', () => {
  it('de una vez: solo su día', () => {
    const r = rec({ repeticion: 'una-vez' });
    expect(diasDelRecordatorio(r, 2026, 11)).toEqual([20]);
    expect(diasDelRecordatorio(r, 2027, 0)).toEqual([]);
    expect(diasDelRecordatorio(r, 2026, 10)).toEqual([]);
  });

  it('cada mes el 31: el 30 en abril y el 28 en febrero, nada antes de empezar', () => {
    const r = rec({ fecha: '2027-01-31' });
    expect(diasDelRecordatorio(r, 2026, 11)).toEqual([]);
    expect(diasDelRecordatorio(r, 2027, 0)).toEqual([31]);
    expect(diasDelRecordatorio(r, 2027, 1)).toEqual([28]);
    expect(diasDelRecordatorio(r, 2027, 3)).toEqual([30]);
  });

  it('cada quincena desde el 20: el 20 del primer mes y después el 5 y el 20', () => {
    const r = rec({ repeticion: 'quincenal' });
    expect(diasDelRecordatorio(r, 2026, 11)).toEqual([20]);
    expect(diasDelRecordatorio(r, 2027, 0)).toEqual([5, 20]);
  });

  it('cada semana: cada 7 días desde su fecha, cruzando meses', () => {
    const r = rec({ repeticion: 'semanal' });
    expect(diasDelRecordatorio(r, 2026, 11)).toEqual([20, 27]);
    expect(diasDelRecordatorio(r, 2027, 0)).toEqual([3, 10, 17, 24, 31]);
  });

  it('cada año: solo en su mes', () => {
    const r = rec({ repeticion: 'anual', fecha: '2026-03-15' });
    expect(diasDelRecordatorio(r, 2027, 2)).toEqual([15]);
    expect(diasDelRecordatorio(r, 2027, 3)).toEqual([]);
  });

  it('el mes por día y por hora; los que no sirven no aparecen', () => {
    const lista = [
      rec({ id: 'a', hora: '18:00' }),
      rec({ id: 'b', hora: '07:30', repeticion: 'una-vez' }),
      rec({ id: 'c', fecha: '2026-02-30' }),
      null,
    ];
    const mes = recordatoriosDelMes(lista, 2026, 11);
    expect(Object.keys(mes)).toEqual(['20']);
    expect(mes[20].map(r => r.id)).toEqual(['b', 'a']);
    expect(mes[20][0].dia).toBe(20);
  });

  it('la próxima fecha, o null si uno de una vez ya pasó', () => {
    expect(proximaFecha(rec(), '2026-12-21')).toBe('2027-01-20');
    expect(proximaFecha(rec({ repeticion: 'una-vez' }), '2026-12-21')).toBeNull();
    expect(proximaFecha(rec({ repeticion: 'anual' }), '2026-12-21')).toBe('2027-12-20');
    expect(proximaFecha(rec(), 'ayer')).toBeNull();
  });
});

describe('lo que hay que avisar hoy', () => {
  it('desde sus días de aviso hasta el día, lo más cercano primero', () => {
    const lista = [
      rec({ id: 'tres', anticipacion: 3 }),
      rec({ id: 'hoy', fecha: '2026-12-18', repeticion: 'una-vez' }),
      rec({ id: 'lejos', fecha: '2026-12-28', anticipacion: 7 }),
      rec({ id: 'mismo-dia', fecha: '2026-12-19' }),
    ];
    const avisar = recordatoriosParaAvisar(lista, '2026-12-18');
    expect(avisar.map(a => [a.recordatorio.id, a.dias, a.fecha])).toEqual([
      ['hoy', 0, '2026-12-18'],
      ['tres', 2, '2026-12-20'],
    ]);
    expect(recordatoriosParaAvisar(lista, '2026-12-21').map(a => a.recordatorio.id)).toEqual(['lejos']);
  });
});

describe('la revisión de la hoja', () => {
  it('limpia el concepto y deja la hora de la mañana si no viene', () => {
    const v = validarRecordatorio({ concepto: '  Cita   con el odontólogo ', fecha: '2026-12-20', hora: '', repeticion: 'mensual', anticipacion: '3', compromisoId: 'c1' });
    expect(v).toEqual({ ok: true, valor: { concepto: 'Cita con el odontólogo', fecha: '2026-12-20', hora: '08:00', repeticion: 'mensual', anticipacion: 3 } });
  });

  it('una repetición o un aviso que no existen quedan en su valor seguro', () => {
    const v = validarRecordatorio({ concepto: 'Agua', fecha: '2026-12-20', hora: '09:15', repeticion: 'diaria', anticipacion: '5' });
    expect(v.valor.repeticion).toBe('una-vez');
    expect(v.valor.anticipacion).toBe(0);
  });

  it('dice qué falta, campo por campo', () => {
    expect(validarRecordatorio({ concepto: ' ', fecha: '2026-02-30', hora: '25:00' })).toEqual({
      ok: false,
      errores: { concepto: 'Escribe qué quieres recordar.', fecha: 'Elige el día.', hora: 'Elige la hora.' },
    });
    expect(validarRecordatorio({ concepto: 'x'.repeat(61), fecha: '2026-12-20' }).errores.concepto).toBe('Usa hasta 60 letras.');
  });
});

describe('los textos', () => {
  it('la hora, el cuándo, el aviso y lo que falta', () => {
    expect(horaLegible('08:00')).toBe('8:00 a. m.');
    expect(horaLegible('00:05')).toBe('12:05 a. m.');
    expect(horaLegible('13:30')).toBe('1:30 p. m.');
    expect(horaLegible('mañana')).toBe('');
    expect(textoCuando(rec())).toBe('8:00 a. m., cada mes');
    expect(textoCuando(rec({ repeticion: 'una-vez' }))).toBe('8:00 a. m.');
    expect(textoAviso(rec())).toBe('Te avisa el mismo día');
    expect(textoAviso(rec({ anticipacion: 1 }))).toBe('Te avisa 1 día antes y el mismo día');
    expect(textoAviso(rec({ anticipacion: 7 }))).toBe('Te avisa 7 días antes y el mismo día');
    expect([0, 1, 3].map(textoFaltan)).toEqual(['hoy', 'mañana', 'en 3 días']);
  });

  it('las opciones de la hoja, en su orden', () => {
    expect(REPETICIONES.map(r => r.id)).toEqual(['una-vez', 'semanal', 'quincenal', 'mensual', 'anual']);
    expect(ANTICIPACIONES.map(a => a.dias)).toEqual([0, 1, 3, 7]);
  });
});

describe('para el calendario del teléfono', () => {
  const ahora = new Date(Date.UTC(2026, 11, 18, 15, 4, 5));

  it('una fecha por evento en el próximo año, con el 31 en el último día del mes', () => {
    const ev = eventosDelRecordatorio(rec({ fecha: '2026-12-31' }), '2026-12-18');
    expect(ev).toHaveLength(12);
    expect(ev.slice(0, 3).map(e => e.fecha)).toEqual(['2026-12-31', '2027-01-31', '2027-02-28']);
    expect(ev[0]).toMatchObject({ uid: 'r1-20261231@finko', hora: '08:00', titulo: 'Revisión del carro', descripcion: 'Recordatorio de Finko.', alarmasDias: [0], secuencia: 0 });
  });

  it('la quincena cae en sus dos días; uno de una vez, solo el suyo; uno que pasó, nada', () => {
    expect(eventosDelRecordatorio(rec({ repeticion: 'quincenal' }), '2026-12-18').slice(0, 3).map(e => e.fecha)).toEqual(['2026-12-20', '2027-01-05', '2027-01-20']);
    expect(eventosDelRecordatorio(rec({ repeticion: 'una-vez' }), '2026-12-18').map(e => e.fecha)).toEqual(['2026-12-20']);
    expect(eventosDelRecordatorio(rec({ repeticion: 'una-vez', fecha: '2026-12-01' }), '2026-12-18')).toEqual([]);
    expect(eventosDelRecordatorio(rec({ fecha: 'pronto' }), '2026-12-18')).toEqual([]);
  });

  it('las alarmas de los días antes y la del mismo día, y la versión del cambio', () => {
    const [e] = eventosDelRecordatorio(rec({ anticipacion: 3, version: 2 }), '2026-12-18');
    expect(e).toMatchObject({ alarmasDias: [3, 0], secuencia: 2 });
  });

  it('el archivo: hora flotante, sin regla de repetición, dos alarmas y su versión, en renglones CRLF', () => {
    const ics = calendarioICS(eventosDelRecordatorio(rec({ anticipacion: 3, version: 2, repeticion: 'una-vez' }), '2026-12-18'), { nombre: 'Recordatorios de Finko', ahora });
    expect(ics.endsWith('\r\n')).toBe(true);
    const lineas = ics.split('\r\n');
    expect(lineas.slice(0, 6)).toEqual(['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Finko//Recordatorios//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Recordatorios de Finko']);
    expect(lineas).toContain('UID:r1-20261220@finko');
    expect(lineas).toContain('DTSTAMP:20261218T150405Z');
    expect(lineas).toContain('DTSTART:20261220T080000');
    expect(lineas).toContain('SUMMARY:Revisión del carro');
    expect(lineas).toContain('SEQUENCE:2');
    expect(lineas.filter(l => l.startsWith('TRIGGER:'))).toEqual(['TRIGGER:-P3D', 'TRIGGER:PT0M']);
    expect(ics).not.toContain('RRULE');
    expect(ics).not.toMatch(/\$|\d{3}\.\d{3}/);
  });

  it('sin versión no hay SEQUENCE, y los pagos siguen saliendo igual', () => {
    expect(calendarioICS([{ uid: 'x', fecha: '2026-12-20', hora: '25:99', titulo: 'Cita' }], { ahora })).toContain('DTSTART:20261220T080000');
    expect(calendarioICS([{ uid: 'x', fecha: '2026-12-20', hora: '09:00', titulo: 'Cita' }], { ahora })).not.toContain('SEQUENCE');
    const pagos = generarICS([{ id: 'f1', fecha: '2027-01-15', nombre: 'Netflix', monto: 45900 }], { ahora });
    expect(pagos).toContain('X-WR-CALNAME:Pagos de Finko');
    expect(pagos).toContain('UID:f1-20270115@finko');
    expect(pagos).toContain('TRIGGER:-P1D');
    expect(pagos).not.toContain('SEQUENCE');
  });
});

describe('cómo llega el archivo', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it('en iPhone sale por Compartir; si cierra la hoja, no pasa nada', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...globalThis.navigator, canShare: () => true, share });
    expect(await entregarArchivo('a.ics', 'X', 'text/calendar;charset=utf-8', { titulo: 'Cita', compartir: true })).toBe('compartido');
    expect(share.mock.calls[0][0].title).toBe('Cita');
    expect(share.mock.calls[0][0].files[0].type).toBe('text/calendar');
    share.mockRejectedValueOnce(Object.assign(new Error('x'), { name: 'AbortError' }));
    expect(await entregarArchivo('a.ics', 'X', 'text/calendar', { compartir: true })).toBe('cancelado');
  });

  it('en el resto se descarga', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(globalThis.HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    expect(await entregarArchivo('a.ics', 'X', 'text/calendar')).toBe('descargado');
    expect(click).toHaveBeenCalledTimes(1);
  });
});

describe('los avisos', () => {
  const arriendo = { id: 'c1', tipo: 'fijo', descripcion: 'Arriendo', monto: 900_000, diaPago: 20, frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-12-15' };

  it('es un tipo del motor, interrumpe y no tiene cifra', () => {
    expect(TIPOS_AVISO).toContain('recordatorio');
    const avisos = recolectarAvisos({ recordatorios: [rec({ anticipacion: 3 })], hoyISO: '2026-12-18' });
    expect(avisos).toHaveLength(1);
    expect(avisos[0]).toMatchObject({ id: 'recordatorio:r1', tipo: 'recordatorio', severidad: 'alta', nombre: 'Revisión del carro', monto: null, dias: 2, seccion: 'agenda', extra: { fecha: '2026-12-20', hora: '08:00' } });
    expect(avisosQueInterrumpen(avisos)).toHaveLength(1);
  });

  it('no son de dinero: un recordatorio no calla ni repite el aviso de un pago', () => {
    const avisos = recolectarAvisos({ compromisos: [arriendo], recordatorios: [rec({ anticipacion: 3 })], hoyISO: '2026-12-18' });
    expect(avisos.map(a => a.tipo).sort()).toEqual(['compromiso-proximo', 'recordatorio']);
  });

  it('el estado completo los lleva a Atención hoy y a la notificación', () => {
    const state = { ...createInitialState(), recordatorios: [rec({ fecha: '2026-12-18', repeticion: 'una-vez' })] };
    expect(avisosDeHoy(state, '2026-12-18').map(a => a.tipo)).toEqual(['recordatorio']);
    expect(avisosQueNotifican(state, '2026-12-18').map(a => a.tipo)).toEqual(['recordatorio']);
  });

  it('Atención hoy lo muestra desde el primer día de aviso y lleva al Calendario', () => {
    const avisos = recolectarAvisos({ recordatorios: [rec({ anticipacion: 3 }), rec({ id: 'r2', concepto: 'Cita médica', fecha: '2026-12-18', hora: '15:00', repeticion: 'una-vez' })], hoyISO: '2026-12-18' });
    expect(avisos.every(esDeHoy)).toBe(true);
    const [g] = gruposAtencionHoy(avisos);
    expect(g.seccion).toBe('agenda');
    const c = contenidoGrupo(g);
    expect(c.titulo).toBe('2 recordatorios');
    expect(c.detalle).toBe('El primero: Cita médica');
    expect(c.cta.href).toBe('#agenda');
    expect(c.item(g.avisos[0]).s).toBe('Hoy, 3:00 p. m.');
    expect(c.item(g.avisos[1]).s).toBe('En 2 días');
    expect(contenidoGrupo({ ...g, avisos: [g.avisos[1]] })).toMatchObject({ titulo: 'Revisión del carro', detalle: 'En 2 días' });
  });

  it('en el teléfono va a Por resolver con su nombre, cuándo y "Ver" al Calendario', () => {
    const avisos = recolectarAvisos({ recordatorios: [rec({ id: 'r2', concepto: 'Cita médica', fecha: '2026-12-18', hora: '15:00', repeticion: 'una-vez' })], hoyISO: '2026-12-18' });
    const [p] = pendientesDeGrupo(gruposAtencionHoy(avisos)[0]);
    expect(p).toMatchObject({ clave: 'aviso:recordatorio:r2', que: 'Cita médica', pasa: 'hoy, 3:00 p. m.', monto: 0 });
    expect(p.botones).toEqual([{ texto: 'Ver', largo: 'Ver el recordatorio Cita médica', href: '#agenda' }]);
  });

  it('la notificación dice cuándo y lleva al Calendario; con el candado, nada', () => {
    const [hoy] = recolectarAvisos({ recordatorios: [rec({ fecha: '2026-12-18' })], hoyISO: '2026-12-18' });
    expect(formatearAvisoSistema(hoy)).toEqual({ titulo: '🔔 Hoy: Revisión del carro', cuerpo: 'Recordatorio de Finko.' });
    const [manana] = recolectarAvisos({ recordatorios: [rec({ fecha: '2026-12-19', anticipacion: 1 })], hoyISO: '2026-12-18' });
    expect(formatearAvisoSistema(manana).titulo).toBe('🔔 Mañana: Revisión del carro');
    const [tres] = recolectarAvisos({ recordatorios: [rec({ anticipacion: 3 })], hoyISO: '2026-12-17' });
    expect(formatearAvisoSistema(tres).titulo).toBe('🔔 En 3 días: Revisión del carro');
    expect(formatearAvisoSistema(hoy, 1, { candado: true }).titulo).toBe('Tienes un aviso en Finko');
    expect(rutaDeAviso(hoy)).toBe('/#agenda');
  });
});

describe('Inicio en el computador', () => {
  afterEach(() => vi.useRealTimers());

  it('el panel de avisos los lista con su cuándo y la etiqueta "Recordatorio"', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 18, 10, 0));
    Object.assign(S, createInitialState(), { recordatorios: [rec({ fecha: '2026-12-18', hora: '15:00', repeticion: 'una-vez' }), rec({ id: 'r2', concepto: '<b>SOAT</b>', anticipacion: 3 })] });
    document.body.innerHTML = '<div id="panel-avisos" hidden></div>';
    renderPanelAvisos();
    const el = document.getElementById('panel-avisos');
    expect(el.hidden).toBe(false);
    expect([...el.querySelectorAll('.avisos-card__sub')].map(p => p.textContent)).toEqual(['Hoy, 3:00 p. m.', 'En 2 días']);
    expect(el.querySelectorAll('.avisos-card__badge')[0].textContent).toBe('Recordatorio');
    expect(el.innerHTML).toContain('&lt;b&gt;SOAT');
  });
});

describe('el Calendario del teléfono', () => {
  beforeEach(() => {
    Object.assign(S, createInitialState(), { onboarded: true });
  });

  it('la marca del recordatorio va después de lo demás y cuenta en el "+N"', () => {
    const m = marcasDelDia([{ tipo: 'ingreso' }], () => false, 1);
    expect(m.visibles).toEqual(['entra', 'aviso']);
    expect(marcasDelDia([], () => false, 4)).toMatchObject({ visibles: ['aviso', 'aviso', 'aviso'], mas: 1 });
    expect(marcasDelDia([], () => false).visibles).toEqual([]);
  });

  it('el mes lo nombra y lo pone en la leyenda; "Tus recordatorios" cierra la pantalla', () => {
    en2026();
    const r = rec();
    const html = htmlCalendarioTelefono({
      eventos: {}, year: 2026, month: 11, hoyISO: '2026-12-18', diaSel: null, vencidosPorDia: {}, lote: [], pendientes: [],
      recordatorios: recordatoriosDelMes([r], 2026, 11), listaRecordatorios: [r],
    });
    const div = document.createElement('div');
    div.innerHTML = html;
    expect(div.querySelector('.cal-mes__s').textContent).toBe('1 recordatorio');
    expect(div.querySelector('[data-day="20"]').getAttribute('aria-label')).toBe('Domingo 20: un recordatorio');
    expect(div.querySelector('[data-day="20"] .cal-m--aviso')).not.toBeNull();
    expect(div.querySelector('.cal-ley').textContent).toContain('Recordatorio');
    expect(div.querySelector('.recordatorios .recordatorios__n').textContent).toBe('Revisión del carro');
    expect(div.querySelector('.recordatorios .recordatorios__l').textContent).toBe('20 de dic, 8:00 a. m., cada mes');
  });

  it('sin nada con fecha también ofrece el primero', () => {
    const div = document.createElement('div');
    div.innerHTML = htmlCalendarioTelefono({ eventos: {}, year: 2026, month: 11, hoyISO: '2026-12-18', diaSel: null, vencidosPorDia: {}, lote: [], pendientes: [], sinNada: true });
    expect(div.querySelector('.recordatorios__vacio')).not.toBeNull();
    expect(div.querySelector('.recordatorios [data-action="recordatorio-nuevo"]')).not.toBeNull();
  });

  it('el taco del día lo muestra con sus botones; hoy y después ofrecen uno nuevo, antes no', () => {
    const recordatorios = recordatoriosDelMes([rec({ anticipacion: 3 })], 2026, 11);
    const div = document.createElement('div');
    div.innerHTML = htmlTacoDia({ eventos: {}, year: 2026, month: 11, dia: 20, hoyISO: '2026-12-18', recordatorios });
    expect(div.querySelector('.taco__vacio')).toBeNull();
    expect(div.querySelector('.tev--recordatorio .tev__n').textContent).toBe('Revisión del carro');
    expect(div.querySelector('.tev--recordatorio').textContent).toContain('Te avisa 3 días antes y el mismo día');
    expect(div.querySelector('[data-action="recordatorio-calendario"]').dataset.id).toBe('r1');
    expect(div.querySelector('[data-action="recordatorio-editar"]').dataset.id).toBe('r1');
    expect(div.querySelector('[data-action="recordatorio-nuevo"]').dataset.fecha).toBe('2026-12-20');
    div.innerHTML = htmlTacoDia({ eventos: {}, year: 2026, month: 11, dia: 10, hoyISO: '2026-12-18', recordatorios });
    expect(div.querySelector('[data-action="recordatorio-nuevo"]')).toBeNull();
    // El día vacío lleva al siguiente que tiene un recordatorio.
    expect(div.querySelector('[data-action="agenda-saltar-dia"]').dataset.day).toBe('20');
  });
});

describe('la hoja "Recordatorio"', () => {
  beforeAll(() => initRecordatorios());
  let blobs;
  let espias;
  let permiso;
  const arriendo = { id: 'c1', tipo: 'fijo', descripcion: 'Arriendo', monto: 900_000, diaPago: 5, frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-01-01' };

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 18, 10, 0));
    Object.assign(S, createInitialState(), { onboarded: true, compromisos: [arriendo, { ...arriendo, id: 'c2', descripcion: 'Viejo', activo: false }] });
    document.body.innerHTML = `
      <div class="modal-overlay" id="modal-recordatorio" aria-hidden="true"><div class="modal">
        <h2 id="modal-recordatorio-title"></h2><div class="modal__body" id="modal-recordatorio-body"></div></div></div>
      <div id="toast-region"></div>`;
    blobs = [];
    permiso = vi.fn(async () => 'granted');
    globalThis.Notification = { permission: 'default', requestPermission: permiso };
    espias = [
      vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => { blobs.push(b); return 'blob:x'; }),
      vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {}),
      vi.spyOn(window.HTMLAnchorElement.prototype, 'click').mockImplementation(function () { blobs.nombre = this.download; }),
    ];
  });
  afterEach(() => {
    espias.forEach(e => e.mockRestore());
    delete globalThis.Notification;
    vi.useRealTimers();
  });

  const tocar = (accion, datos = {}) => {
    const boton = document.createElement('button');
    boton.dataset.action = accion;
    Object.assign(boton.dataset, datos);
    document.body.appendChild(boton);
    dispatch(boton, new Event('click', { cancelable: true }));
  };
  const form = () => document.querySelector('[data-recordatorio-form]');
  const enviar = () => form().dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

  it('abre con el día tocado y la hora de la mañana, sin preguntar por un pago', () => {
    tocar('recordatorio-nuevo', { fecha: '2026-12-24' });
    expect(document.getElementById('modal-recordatorio').hasAttribute('data-open')).toBe(true);
    expect(document.getElementById('modal-recordatorio-title').textContent).toBe('Nuevo recordatorio');
    const f = form();
    expect(f.elements.fecha.value).toBe('2026-12-24');
    expect(f.elements.hora.value).toBe('08:00');
    expect(f.elements.compromisoId).toBeUndefined();
  });

  it('sin concepto no guarda y lo dice junto al campo', () => {
    tocar('recordatorio-nuevo');
    enviar();
    expect(S.recordatorios).toHaveLength(0);
    const error = form().querySelector('[data-error="concepto"]');
    expect(error.hidden).toBe(false);
    expect(error.textContent).toBe('Escribe qué quieres recordar.');
    expect(form().elements.concepto.getAttribute('aria-invalid')).toBe('true');
  });

  it('guarda el primero, pide el permiso una vez y ofrece el calendario del teléfono', async () => {
    tocar('recordatorio-nuevo');
    const f = form();
    f.elements.concepto.value = 'Llevar el carro al taller';
    f.elements.anticipacion.value = '1';
    enviar();
    expect(S.recordatorios).toHaveLength(1);
    expect(S.recordatorios[0]).toMatchObject({ concepto: 'Llevar el carro al taller', fecha: '2026-12-18', hora: '08:00', repeticion: 'una-vez', anticipacion: 1, version: 0 });
    expect(permiso).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(S.config.notificaciones).toBe(true));
    expect(document.getElementById('modal-recordatorio-title').textContent).toBe('Recordatorio guardado');
    expect(document.querySelector('.recordatorio-listo__l').textContent).toBe('18 de dic, 8:00 a. m. Te avisa 1 día antes y el mismo día.');
    tocar('recordatorio-nuevo');
    form().elements.concepto.value = 'Otro';
    enviar();
    expect(permiso).toHaveBeenCalledTimes(1);
  });

  it('"Agregar a mi calendario" descarga el .ics con su nombre y dice cómo abrirlo', async () => {
    S.recordatorios = [rec({ concepto: 'Cuota del carro, Davivienda' })];
    mostrarToast.mockClear();
    tocar('recordatorio-calendario', { id: 'r1' });
    await vi.waitFor(() => expect(mostrarToast).toHaveBeenCalled());
    expect(mostrarToast.mock.calls.at(-1)[0].titulo).toBe('Abre el archivo y elige Agregar');
    expect(blobs.nombre).toBe('finko-cuota-del-carro-davivienda.ics');
    expect(blobs[0].type).toBe('text/calendar;charset=utf-8');
    const texto = await blobs[0].text();
    expect(texto).toContain('SUMMARY:Cuota del carro\\, Davivienda');
    expect(texto.match(/BEGIN:VEVENT/g)).toHaveLength(12);
    expect(texto).not.toContain('RRULE');
  });

  it('uno que ya pasó no descarga nada y lo dice', async () => {
    S.recordatorios = [rec({ repeticion: 'una-vez', fecha: '2026-12-01' })];
    mostrarToast.mockClear();
    tocar('recordatorio-calendario', { id: 'r1' });
    await vi.waitFor(() => expect(mostrarToast).toHaveBeenCalled());
    expect(mostrarToast.mock.calls.at(-1)[0].titulo).toBe('Ese recordatorio ya pasó');
    expect(blobs).toHaveLength(0);
  });

  it('cambiar sube la versión y recuerda que el del teléfono no cambia solo', () => {
    S.recordatorios = [rec()];
    tocar('recordatorio-editar', { id: 'r1' });
    expect(document.getElementById('modal-recordatorio-title').textContent).toBe('Cambiar recordatorio');
    expect(form().elements.concepto.value).toBe('Revisión del carro');
    form().elements.hora.value = '19:30';
    enviar();
    expect(S.recordatorios[0]).toMatchObject({ id: 'r1', hora: '19:30', version: 1 });
    expect(document.querySelector('.recordatorio-listo').textContent).toContain('ese no cambia solo');
    expect(permiso).not.toHaveBeenCalled();
  });

  it('eliminar lo quita y "Deshacer" lo devuelve en su lugar', () => {
    S.recordatorios = [rec({ id: 'a' }), rec({ id: 'b' }), rec({ id: 'c' })];
    tocar('recordatorio-eliminar', { id: 'b' });
    expect(S.recordatorios.map(r => r.id)).toEqual(['a', 'c']);
    const { accion, titulo } = mostrarToast.mock.calls.at(-1)[0];
    expect(titulo).toBe('Eliminaste el recordatorio');
    expect(accion.texto).toBe('Deshacer');
    accion.alTocar();
    expect(S.recordatorios.map(r => r.id)).toEqual(['a', 'b', 'c']);
  });

  it('el formulario y la lista escapan lo que escribe la persona', () => {
    const html = htmlHojaRecordatorio({ r: rec({ concepto: '<b>x</b>' }) });
    expect(html).toContain('&lt;b&gt;x&lt;/b&gt;');
    expect(html).not.toContain('recordatorio-pago');
    expect(htmlTusRecordatorios([rec({ concepto: '<i>' })], '2026-12-18')).toContain('&lt;i&gt;');
  });
});
