/**
 * adjuntos.test.js - el almacén de documentos del teléfono (ADR 228 D10).
 *
 * Cubre las piezas puras de `infra/adjuntos.js`:
 * - motivoParaNoGuardar(): una foto siempre; un PDF hasta 5 MB; nada más.
 * - pesoLegible(): KB y MB como se leen en Colombia.
 * - fichaNueva(): cada campo en su forma y nada completado.
 * - ordenarFichas(): de la más nueva a la más vieja.
 * - fichasSueltas() (LEC.5b): las unidas a un gasto que ya no existe.
 * - Sin IndexedDB (happy-dom), listar da vacío y guardar falla con un
 *   código claro; borrar la base no se queda esperando.
 *
 * Guardar, leer y borrar de verdad se prueban en el navegador
 * (tests/e2e/escaner.test.js).
 */

import { describe, it, expect } from 'vitest';
import {
  motivoParaNoGuardar, pesoLegible, fichaNueva, ordenarFichas, fichasSueltas, MAX_BYTES_PDF,
  hayAlmacen, listarAdjuntos, guardarAdjunto, borrarBaseAdjuntos, vincularAdjunto, ErrorAdjunto,
} from '../../modules/infra/adjuntos.js';

describe('motivoParaNoGuardar()', () => {
  it('una foto se guarda (ya va comprimida)', () => {
    expect(motivoParaNoGuardar({ mime: 'image/jpeg', bytes: 20 * 1024 * 1024 })).toBeNull();
    expect(motivoParaNoGuardar({ mime: 'image/png', bytes: 1 })).toBeNull();
  });

  it('un PDF hasta 5 MB sí; más pesado, no', () => {
    expect(motivoParaNoGuardar({ mime: 'application/pdf', bytes: MAX_BYTES_PDF })).toBeNull();
    expect(motivoParaNoGuardar({ mime: 'application/pdf', bytes: MAX_BYTES_PDF + 1 })).toBe('pdf-grande');
  });

  it('otro tipo de archivo no se guarda', () => {
    expect(motivoParaNoGuardar({ mime: 'text/plain', bytes: 10 })).toBe('formato');
    expect(motivoParaNoGuardar({})).toBe('formato');
  });
});

describe('pesoLegible()', () => {
  it('menos de 1 MB en KB, redondeado y nunca 0', () => {
    expect(pesoLegible(350 * 1024)).toBe('350 KB');
    expect(pesoLegible(10)).toBe('1 KB');
  });

  it('desde 1 MB con un decimal y coma', () => {
    expect(pesoLegible(1.4 * 1024 * 1024)).toBe('1,4 MB');
    expect(pesoLegible(5 * 1024 * 1024)).toBe('5,0 MB');
  });
});

describe('fichaNueva()', () => {
  const ahora = new Date('2026-12-18T15:30:00Z');

  it('arma la ficha con su id, cuándo se guardó y lo leído', () => {
    const ficha = fichaNueva({
      nombre: 'factura.pdf', mime: 'application/pdf', bytes: 2048, tipo: 'recibo',
      titulo: '  Éxito  ', fecha: '2026-12-15', total: 33100, texto: 'TOTAL 33.100',
    }, { id: 'a1', ahora });
    expect(ficha).toEqual({
      id: 'a1', creado: '2026-12-18T15:30:00.000Z', nombre: 'factura.pdf', mime: 'application/pdf', bytes: 2048,
      tipo: 'recibo', titulo: 'Éxito', fecha: '2026-12-15', total: 33100, texto: 'TOTAL 33.100', movimiento: null,
    });
  });

  it('lo que no se sabe queda vacío: no se inventa fecha, total ni movimiento', () => {
    const ficha = fichaNueva({ fecha: '15/12/2026', total: 0, movimiento: { coleccion: 'gastos' } }, { id: 'a2', ahora });
    expect(ficha).toMatchObject({ nombre: 'documento', tipo: 'desconocido', titulo: '', fecha: null, total: null, movimiento: null });
  });

  it('guarda el movimiento al que pertenece cuando trae los dos datos', () => {
    expect(fichaNueva({ movimiento: { coleccion: 'gastos', id: 'g1' } }, { id: 'a3', ahora }).movimiento)
      .toEqual({ coleccion: 'gastos', id: 'g1' });
  });

  it('sin id propio, se lo da', () => {
    expect(fichaNueva({}).id).toMatch(/\S{8,}/);
  });
});

describe('ordenarFichas()', () => {
  it('de la más nueva a la más vieja, sin tocar la lista original', () => {
    const lista = [{ id: 'a', creado: '2026-12-01T10:00:00Z' }, { id: 'b', creado: '2026-12-18T10:00:00Z' }];
    expect(ordenarFichas(lista).map(x => x.id)).toEqual(['b', 'a']);
    expect(lista[0].id).toBe('a');
    expect(ordenarFichas(null)).toEqual([]);
  });
});

describe('fichasSueltas() (LEC.5b)', () => {
  const unida = (id, gastoId) => ({ id, movimiento: { coleccion: 'gastos', id: gastoId } });

  it('una unida a un gasto que ya no existe está suelta', () => {
    const fichas = [unida('a', 'g1'), unida('b', 'g2')];
    expect(fichasSueltas(fichas, [{ id: 'g1', adjuntoId: 'a' }])).toEqual(['b']);
  });

  it('un gasto repartido en partes la sostiene mientras quede una', () => {
    expect(fichasSueltas([unida('a', 'g1')], [{ id: 'g2', adjuntoId: 'a' }])).toEqual([]);
  });

  it('una guardada sola, o cuyo gasto aún no se confirma, nunca está suelta', () => {
    expect(fichasSueltas([{ id: 'c', movimiento: null }, { id: 'd' }], [])).toEqual([]);
    expect(fichasSueltas(null, null)).toEqual([]);
  });
});

describe('sin IndexedDB', () => {
  it('no hay almacén: listar da vacío y guardar falla con "sin-almacen"', async () => {
    expect(hayAlmacen()).toBe(false);
    expect(await listarAdjuntos()).toEqual([]);
    const error = await guardarAdjunto({ ficha: {}, archivo: new Blob(['x'], { type: 'image/jpeg' }) }).catch(e => e);
    expect(error).toBeInstanceOf(ErrorAdjunto);
    expect(error.codigo).toBe('sin-almacen');
  });

  it('un archivo que no se puede guardar falla antes de abrir la base', async () => {
    const error = await guardarAdjunto({ ficha: {}, archivo: new Blob(['x'], { type: 'text/plain' }) }).catch(e => e);
    expect(error.codigo).toBe('formato');
  });

  it('borrar la base responde enseguida y unir no hace nada', async () => {
    expect(await borrarBaseAdjuntos()).toBe(false);
    expect(await vincularAdjunto('', { coleccion: 'gastos', id: 'g1' })).toBe(false);
    expect(await vincularAdjunto('a', null)).toBe(false);
  });
});
