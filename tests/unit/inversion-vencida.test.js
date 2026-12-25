/**
 * inversion-vencida.test.js - una inversión cuyo plazo ya pasó lo dice en
 * Inversión, en Inicio y en el Calendario (BUG-047).
 *
 * Todos los datos son inventados.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { S, createInitialState } from '../../modules/core/state.js';
import { avisosDeHoy, avisosQueInterrumpen, recolectarAvisos, TIPOS_AVISO } from '../../modules/infra/avisos.js';
import { nombreDeInversion, yaVencio } from '../../modules/dominio/inversiones/logic.js';
import { datoFilaInversion, datoInversion, htmlDetalleInversion } from '../../modules/dominio/inversiones/detalle.js';
import { avisosDelMes, hayVencimientos } from '../../modules/dominio/agenda/recordatorios.js';
import { htmlRecordatorioDelDia, htmlRecordatorioDelDiaEscritorio } from '../../modules/dominio/agenda/hoja-recordatorio.js';
import { gruposAtencionHoy, pendientesDeGrupo } from '../../modules/ui/atencion-hoy.js';
import { cuidadosDeHoy } from '../../modules/ui/inicio-cuidado.js';

const HOY = '2026-12-23';
// Vence el 18 de diciembre de 2026.
const CDT = { id: 'i', tipo: 'CDT', nombre: 'CDT Bancolombia', monto: 1_000_000, tasaEA: 9, plazoMeses: 6, fechaInicio: '2026-06-18', cuentaId: 'b' };
// Vence el 23 de diciembre de 2026: hoy.
const DE_HOY = { ...CDT, id: 'h', nombre: 'CDT', fechaInicio: '2026-06-23' };
const VIVA = { ...CDT, id: 'v', nombre: 'CDT Davivienda', fechaInicio: '2026-10-18' };
const SIN_PLAZO = { id: 'f', tipo: 'Fondo', nombre: 'Fondo de renta fija', monto: 500_000 };

const _estado = inversiones => ({ ...createInitialState(), inversiones });
const _pendientes = state => gruposAtencionHoy(avisosDeHoy(state, HOY)).flatMap(pendientesDeGrupo);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 23, 10));
  Object.assign(S, createInitialState(), { cuentas: [{ id: 'b', nombre: 'Bancolombia', saldo: 0, activa: true }] });
});
afterEach(() => { vi.useRealTimers(); });

describe('yaVencio() y nombreDeInversion()', () => {
  it('vence al día siguiente de su fecha; el mismo día todavía no', () => {
    expect([CDT, DE_HOY, VIVA, SIN_PLAZO].map(i => yaVencio(i, HOY))).toEqual([true, false, false, false]);
  });

  it('sin un nombre propio se lee "Tu CDT"', () => {
    expect([{ nombre: 'CDT' }, { tipo: 'CDT' }, CDT, {}].map(nombreDeInversion)).toEqual(['Tu CDT', 'Tu CDT', 'CDT Bancolombia', 'Tu inversión']);
  });
});

describe('Inversión', () => {
  it('la fila dice "venció", y la que sigue viva, "vence"', () => {
    expect(datoFilaInversion(CDT)).toContain('venció el 18 de dic');
    expect(datoFilaInversion(VIVA)).toContain('vence el 18 de abr');
    expect(datoInversion(CDT)).toContain('venció en dic');
  });

  it('la ficha dice cuándo venció y qué se puede hacer', () => {
    const html = htmlDetalleInversion(CDT);
    expect(html).toContain('Venció en dic de 2026');
    expect(html).toContain('venció el 18 de dic');
    expect(html).toContain('lo que pusiste vuelve a Bancolombia');
    expect(html).not.toContain('tendrías');
  });

  it('la que no salió de una cuenta no promete devolver nada', () => {
    const { cuentaId: _, ...yaEstaba } = CDT;
    expect(htmlDetalleInversion(yaEstaba)).toContain('pon al día el saldo de la cuenta donde llegó');
    expect(htmlDetalleInversion(VIVA)).not.toContain('Si se renovó');
  });
});

describe('el motor de avisos', () => {
  it('avisa la que venció, sin despertar el teléfono, y no la de hoy ni la viva', () => {
    const avisos = recolectarAvisos({ inversiones: [CDT, DE_HOY, VIVA, SIN_PLAZO], hoyISO: HOY });
    expect(TIPOS_AVISO).toContain('inversion-vencida');
    expect(avisos).toEqual([expect.objectContaining({ id: 'inversion-vencida:i', tipo: 'inversion-vencida', nombre: 'CDT Bancolombia', dias: 5, sentido: 'atraso', seccion: 'inversion', extra: { fecha: '2026-12-18' } })]);
    expect(avisosQueInterrumpen(avisos)).toEqual([]);
  });

  it('sin monto no hay nada que decidir', () => {
    expect(recolectarAvisos({ inversiones: [{ ...CDT, monto: 0 }], hoyISO: HOY })).toEqual([]);
  });

  it('la que dejó para después vuelve el mes siguiente', () => {
    const state = _estado([CDT]);
    state.config.dejadoEsteMes = { 'inversion:i': '2026-12' };
    expect(avisosDeHoy(state, HOY).filter(a => a.tipo === 'inversion-vencida')).toEqual([]);
    expect(avisosDeHoy(state, '2027-01-02').filter(a => a.tipo === 'inversion-vencida')).toHaveLength(1);
  });
});

describe('Inicio en el teléfono', () => {
  it('Por resolver dice cuándo venció, y se revisa o se deja para después', () => {
    expect(_pendientes(_estado([CDT]))).toEqual([expect.objectContaining({
      que: 'CDT Bancolombia', pasa: 'venció el viernes 18', parte: 'inversion', icono: 'inversion', monto: 0,
      botones: [
        { texto: 'Ahora no', accion: 'resolver-dejar', datos: { clave: 'inversion:i' } },
        { texto: 'Revisar', accion: 'inversion-detalle', datos: { id: 'i' }, ventana: true },
      ],
    })]);
  });

  it('cada una sale en un solo lugar: la de hoy en "Ten cuidado", la vencida en "Por resolver"', () => {
    const state = _estado([CDT, DE_HOY]);
    expect(cuidadosDeHoy(state, { hoyISO: HOY }).filas.map(x => x.titulo)).toEqual(['Tu CDT vence hoy']);
    expect(_pendientes(state).map(p => p.que)).toEqual(['CDT Bancolombia']);
  });
});

describe('el Calendario', () => {
  const CITA = { id: 'r', concepto: 'Cita médica', fecha: '2026-12-18', hora: '08:00', repeticion: 'una-vez', anticipacion: 0 };

  it('su día lleva la inversión, antes de los recordatorios propios', () => {
    const mes = avisosDelMes([CITA], [CDT, DE_HOY, VIVA, SIN_PLAZO], 2026, 11, HOY);
    expect(mes[18].map(r => r.concepto)).toEqual(['CDT Bancolombia venció', 'Cita médica']);
    expect(mes[23].map(r => r.concepto)).toEqual(['Tu CDT vence']);
    expect(avisosDelMes([], [CDT, DE_HOY, VIVA], 2027, 3, HOY)).toEqual({ 18: [expect.objectContaining({ inversionId: 'v', vencida: false })] });
    expect([hayVencimientos([CDT]), hayVencimientos([SIN_PLAZO]), hayVencimientos(undefined)]).toEqual([true, false, false]);
  });

  it('se mira en su ficha: no se cambia ni se lleva al calendario del teléfono desde ahí', () => {
    const [r] = avisosDelMes([], [CDT], 2026, 11, HOY)[18];
    expect(htmlRecordatorioDelDia(r)).toContain('data-action="inversion-detalle" data-id="i"');
    expect(htmlRecordatorioDelDiaEscritorio(r)).toContain('href="#inversion"');
    for (const html of [htmlRecordatorioDelDia(r), htmlRecordatorioDelDiaEscritorio(r)]) {
      expect(html).toContain('Mira si se renovó o si ya te devolvieron el dinero.');
      expect(html).not.toMatch(/recordatorio-(editar|calendario)/);
    }
  });
});
