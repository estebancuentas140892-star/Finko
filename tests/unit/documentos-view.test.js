/**
 * documentos-view.test.js - la hoja "Escanear un recibo" (ADR 228 D6).
 *
 * Cubre:
 * - avisosDeLectura(): nada si la lectura salió bien; sin texto o con dudas,
 *   el aviso y los consejos de la foto (y solo entonces).
 * - textoDeProgreso() y porcentajeDeProgreso().
 * - htmlInicioEscaner(): los dos botones; el aviso de la primera descarga
 *   solo cuando falta el lector.
 * - htmlLeyendo(), htmlResultado() y htmlErrorEscaner(): estados, texto
 *   escapado y una frase para cada falla.
 * - Lo que Finko encontró (Etapa 3): horaLegible(), nitLegible(),
 *   filasDelDocumento() y el bloque del total con "Revisa" cuando duda.
 * - Guardar en el teléfono (LEC.5a): datosParaGuardar() sin completar nada,
 *   nombreDelDocumento(), detalleDelDocumento(), el botón "Guardar el
 *   documento", "Tus documentos (N)", la lista y un documento con descargar
 *   y borrar.
 * - LEC.5b: la casilla "Guardar también el documento" (marcada por defecto),
 *   los tres botones que registran marcados con `data-escaner-registra`, el
 *   gasto al que está unido y el documento que no está en el teléfono.
 */

import { describe, it, expect, vi, onTestFinished } from 'vitest';
import {
  avisosDeLectura, AVISO_LECTOR_PROPIO, textoDeProgreso, porcentajeDeProgreso, htmlInicioEscaner, htmlAntesDeElegir, htmlLeyendo,
  htmlResultado, htmlErrorEscaner, MENSAJES_ERROR, CONSEJOS_CALIDAD, CONFIANZA_DUDOSA,
  horaLegible, nitLegible, filasDelDocumento, htmlElegirDeuda, htmlElegirFijo, htmlRevisarFijo, fechaDelPagoFijo, cambiaCadaMes, textoDelValorFijo,
  TIPOS_DOCUMENTO, MENSAJES_GUARDAR, datosParaGuardar, nombreDelDocumento, detalleDelDocumento,
  htmlBotonDocumentos, htmlAvisoGuardar, htmlGuardado, htmlDocumentos, htmlDocumento,
  htmlCasillaGuardar, htmlDocumentoAusente, valorParaEditar,
} from '../../modules/dominio/documentos/view.js';
import { interpretarDocumento, propuestaDeGasto } from '../../modules/dominio/documentos/logic.js';

// Las pruebas con fechas de 2026 dejan el reloj en ese año.
const en2026 = () => { vi.setSystemTime(new Date(2026, 11, 20, 12)); onTestFinished(() => { vi.useRealTimers(); }); };

const div = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };
/** El `<details>` del texto leído (el que trae el `<pre>`). */
const detallesDelTexto = d => [...d.querySelectorAll('details')].find(x => x.querySelector('pre'));

const BUENA = { texto: 'SUPERMERCADO\nTOTAL A PAGAR $33.100', confianza: 91, calidad: { problemas: ['oscura'] } };

describe('avisosDeLectura()', () => {
  it('una lectura buena no regaña, aunque la foto tenga algún problema', () => {
    expect(avisosDeLectura(BUENA)).toEqual([]);
  });

  it('LEC.8: lo que leyó el lector propio lo avisa siempre, con el motivo si lo hay', () => {
    expect(avisosDeLectura({ ...BUENA, lector: 'telefono', sinIa: null })).toEqual([AVISO_LECTOR_PROPIO]);
    expect(avisosDeLectura({ ...BUENA, lector: 'telefono', sinIa: 'sin-red' })).toEqual([`No hay internet. ${AVISO_LECTOR_PROPIO}`]);
    expect(avisosDeLectura({ ...BUENA, lector: 'telefono', sinIa: 'fallo' })[0]).toMatch(/^La lectura con IA no respondió\. Esta factura/);
    expect(avisosDeLectura({ ...BUENA, lector: 'ia' })).toEqual([]);
    const floja = avisosDeLectura({ texto: ' ', confianza: 10, lector: 'telefono' });
    expect(floja[0]).toBe(AVISO_LECTOR_PROPIO);
    expect(floja[1]).toMatch(/No encontré texto/);
  });

  it('sin texto: lo dice y agrega el consejo de cada problema de la foto', () => {
    const avisos = avisosDeLectura({ texto: ' ', confianza: 10, calidad: { problemas: ['oscura', 'borrosa'] } });
    expect(avisos[0]).toMatch(/No encontré texto/);
    expect(avisos).toContain(CONSEJOS_CALIDAD.oscura);
    expect(avisos).toContain(CONSEJOS_CALIDAD.borrosa);
  });

  it('con dudas (confianza baja): pide revisar', () => {
    const avisos = avisosDeLectura({ ...BUENA, confianza: CONFIANZA_DUDOSA - 1, calidad: null });
    expect(avisos).toEqual(['Leí con dudas. Revisa bien cada dato antes de usarlo.']);
  });

  it('el texto de un PDF (confianza null) no se marca dudoso', () => {
    expect(avisosDeLectura({ texto: 'TOTAL A PAGAR $33.100', confianza: null, calidad: null })).toEqual([]);
  });
});

describe('textoDeProgreso() y porcentajeDeProgreso()', () => {
  it('una frase por etapa, con la página si hay varias', () => {
    expect(textoDeProgreso({ etapa: 'abriendo' })).toBe('Abriendo el archivo');
    expect(textoDeProgreso({ etapa: 'preparando' })).toBe('Preparando el lector');
    expect(textoDeProgreso({ etapa: 'leyendo' })).toBe('Leyendo el documento');
    expect(textoDeProgreso({ etapa: 'leyendo', pagina: 2, paginas: 3 })).toBe('Leyendo el documento (página 2 de 3)');
    expect(textoDeProgreso({ etapa: 'leyendo-ia' })).toBe('Leyendo con IA');
    expect(textoDeProgreso({})).toBe('Un momento');
  });

  it('el porcentaje solo avanza mientras lee', () => {
    expect(porcentajeDeProgreso({ etapa: 'leyendo', avance: 0.426 })).toBe(43);
    expect(porcentajeDeProgreso({ etapa: 'preparando', avance: 0.9 })).toBe(0);
    expect(porcentajeDeProgreso({ etapa: 'leyendo', avance: 3 })).toBe(100);
  });
});

describe('htmlInicioEscaner()', () => {
  it('trae "Tomar foto" y "Elegir imagen o PDF", sin textos largos ni promesas de que no sale del teléfono', () => {
    const d = div(htmlInicioEscaner({ descargado: true }));
    const fuentes = [...d.querySelectorAll('[data-action="escanear-elegir"]')].map(b => b.dataset.fuente);
    expect(fuentes).toEqual(['camara', 'archivo']);
    expect(d.textContent).not.toMatch(/no sale a ninguna parte/);
    expect(d.querySelector('[data-escaner-consejo]')).toBeNull();
  });

  it('al tocar cada opción sale su propio consejo, distinto, con el botón que abre la cámara o los archivos', () => {
    const camara = div(htmlAntesDeElegir('camara'));
    const archivo = div(htmlAntesDeElegir('archivo'));
    expect(camara.querySelector('[data-escaner-consejo]').textContent).toMatch(/luz/);
    expect(camara.textContent).toMatch(/lo más legible posible/);
    expect(archivo.querySelector('[data-escaner-consejo]').textContent).toMatch(/PDF/);
    expect(camara.querySelector('[data-escaner-consejo]').textContent).not.toBe(archivo.querySelector('[data-escaner-consejo]').textContent);
    expect(camara.querySelector('[data-action="escanear-abrir-entrada"]').dataset.fuente).toBe('camara');
    expect(archivo.querySelector('[data-action="escanear-abrir-entrada"]').dataset.fuente).toBe('archivo');
    expect(camara.querySelector('[data-action="escanear-otra-vez"]')).not.toBeNull();
  });

  it('avisa de la primera descarga solo si falta el lector', () => {
    expect(div(htmlInicioEscaner({ descargado: true })).querySelector('[data-escaner-primera-vez]')).toBeNull();
    expect(div(htmlInicioEscaner({ descargado: false })).querySelector('[data-escaner-primera-vez]').textContent)
      .toMatch(/unos 4 MB/);
  });
});

describe('htmlLeyendo(), htmlResultado() y htmlErrorEscaner()', () => {
  it('leyendo: barra accesible en 0 y botón para cancelar', () => {
    const d = div(htmlLeyendo({}));
    const barra = d.querySelector('[role="progressbar"]');
    expect(barra.getAttribute('aria-valuenow')).toBe('0');
    expect(d.querySelector('[data-action="escanear-cancelar"]')).not.toBeNull();
    expect(d.querySelector('[data-escaner-frase]').getAttribute('aria-live')).toBe('polite');
  });

  it('resultado: el texto leído trae su botón para copiarlo; sin texto, no', () => {
    const d = div(htmlResultado({ lectura: { fuente: 'imagen', texto: 'TOTAL $1', confianza: 90, vista: 'data:,', calidad: null } }));
    expect(detallesDelTexto(d).querySelector('[data-action="escanear-copiar-texto"]').textContent).toBe('Copiar el texto');
    const vacio = div(htmlResultado({ lectura: { fuente: 'imagen', texto: ' ', confianza: 10, vista: 'data:,', calidad: null } }));
    expect(vacio.querySelector('[data-action="escanear-copiar-texto"]')).toBeNull();
  });

  it('resultado: muestra el texto leído escapado y deja escanear otra vez', () => {
    const d = div(htmlResultado({ lectura: { fuente: 'imagen', texto: 'TOTAL <b>$1</b>', confianza: 90, vista: 'data:image/jpeg;base64,AAAA', calidad: null } }));
    expect(d.querySelector('pre').textContent).toBe('TOTAL <b>$1</b>');
    expect(d.querySelector('pre b')).toBeNull();
    expect(d.querySelector('summary').textContent).toBe('Texto leído');
    expect(d.querySelector('[data-action="escanear-otra-vez"]')).not.toBeNull();
  });

  it('resultado de un PDF con texto: lo dice', () => {
    const d = div(htmlResultado({ lectura: { fuente: 'pdf-texto', texto: 'x', confianza: null, vista: 'data:,', calidad: null } }));
    expect(d.querySelector('summary').textContent).toBe('Texto del PDF');
  });

  it('error: una frase para cada código; uno desconocido cae en el genérico', () => {
    for (const codigo of Object.keys(MENSAJES_ERROR)) {
      const d = div(htmlErrorEscaner(codigo));
      expect(d.textContent).toContain(MENSAJES_ERROR[codigo].titulo);
    }
    expect(div(htmlErrorEscaner('raro')).textContent).toContain(MENSAJES_ERROR.motor.titulo);
    // ADR 336: Tino enredado, y los botones en el cuadro que lo tapa.
    const raro = div(htmlErrorEscaner('raro'));
    expect(raro.querySelector('.escaner__tino [data-pose]').dataset.pose).toBe('enredado');
    expect(raro.querySelector('.escaner__cuadro [data-action="escanear-otra-vez"]')).not.toBeNull();
  });
});

describe('lo que Finko encontró (Etapa 3)', () => {
  const LECTURA = { fuente: 'imagen', texto: 'x', confianza: 90, vista: 'data:image/jpeg;base64,AAAA', calidad: null };
  const RECIBO = [
    'SUPERMERCADO DE PRUEBA S.A.S', 'NIT 800.197.268-4', 'Fecha: 15/12/2026 Hora: 18:42', 'No. FE-12345',
    'ARROZ 1KG 4.500', 'PAN TAJADO 6.800', 'SUBTOTAL 9.580', 'IVA 19% 1.720', 'TOTAL A PAGAR $11.300', 'EFECTIVO $20.000',
  ].join('\n');
  const leer = texto => interpretarDocumento({ texto, hoy: '2026-12-17' });

  it('horaLegible() y nitLegible()', () => {
    expect(horaLegible('18:42')).toBe('6:42 p. m.');
    expect(horaLegible('00:05')).toBe('12:05 a. m.');
    expect(horaLegible('12:30')).toBe('12:30 p. m.');
    expect(horaLegible('x')).toBe('');
    expect(nitLegible({ numero: '800197268', dv: '4' })).toBe('800.197.268-4');
    expect(nitLegible({ numero: '900123456', dv: null })).toBe('900.123.456');
  });

  it('filas de un recibo: lugar, fecha con hora, NIT, factura, subtotal, IVA, lo entregado, el cambio y medio de pago', () => {
    const filas = filasDelDocumento(leer(RECIBO));
    expect(filas.map(x => x.rotulo)).toEqual(['Lugar', 'Fecha', 'NIT', 'Factura', 'Subtotal', 'IVA 19 %', 'Entregaste', 'Cambio', 'Medio de pago']);
    expect(filas.find(x => x.rotulo === 'Fecha').valor).toMatch(/15 de dic.*6:42 p\. m\./);
    expect(filas.find(x => x.rotulo === 'NIT')).toMatchObject({ valor: '800.197.268-4', revisar: false });
    expect(filas.find(x => x.rotulo === 'Medio de pago').valor).toBe('Efectivo');
  });

  it('lugar y fecha salen siempre: si no están, lo dicen sin inventar', () => {
    const filas = filasDelDocumento(leer('TOTAL $20.000'));
    expect(filas).toEqual([
      { rotulo: 'Lugar', valor: 'No lo encontré', revisar: false, vacio: true, campo: 'establecimiento' },
      { rotulo: 'Fecha', valor: 'No la encontré', revisar: false, vacio: true, campo: 'fecha' },
    ]);
  });

  it('la colilla: cada dato que se puede cambiar trae su lápiz; al tocarlo, su casilla con lo leído', () => {
    const interp = leer('TIENDA S.A.S\nNIT 900.123.456-7\nFecha: 15/12/2026\nTOTAL $20.000');
    const d = div(htmlResultado({ lectura: LECTURA, interpretacion: interp }));
    const campos = [...d.querySelectorAll('[data-action="escanear-editar"]')].map(b => b.dataset.campo);
    expect(campos).toEqual(expect.arrayContaining(['total', 'establecimiento', 'fecha', 'nit']));
    expect(d.querySelector('.escaner__colilla-ayuda').textContent).toMatch(/Toca un dato/);
    // El lápiz no suma texto al dato.
    expect(d.querySelector('.escaner__total-valor').textContent).toBe('$20.000');
    const abierta = div(htmlResultado({ lectura: LECTURA, interpretacion: interp, editando: 'total' }));
    const input = abierta.querySelector('form[data-escaner-editar="total"] input[name="valor"]');
    expect(input.value).toBe(valorParaEditar(interp, 'total'));
    expect(input.getAttribute('inputmode')).toBe('decimal');
    const fecha = div(htmlResultado({ lectura: LECTURA, interpretacion: interp, editando: 'fecha' }));
    expect(fecha.querySelector('input[name="valor"]')).toMatchObject({ type: 'date', value: '2026-12-15' });
    expect(fecha.querySelector('[data-action="escanear-editar-cancelar"]')).not.toBeNull();
  });

  it('un NIT cuyo dígito no cuadra y una moneda extranjera piden revisar', () => {
    const filas = filasDelDocumento(leer('TIENDA S.A.S\nNIT 900.123.456-7\nTOTAL USD 20.00'));
    expect(filas.find(x => x.rotulo === 'NIT').revisar).toBe(true);
    expect(filas.find(x => x.rotulo === 'Moneda')).toMatchObject({ valor: 'Dólares (USD)', revisar: true });
  });

  it('una transferencia: para quién, desde, hacia y concepto', () => {
    const filas = filasDelDocumento(leer('Transferencia exitosa\nPara\nANA PRUEBA\nValor enviado\n$ 50.000\nProducto origen\nAhorros *1234\nDescripcion\nArriendo'));
    expect(filas.map(x => [x.rotulo, x.valor])).toEqual([
      ['Para', 'ANA PRUEBA'], ['Fecha', 'No la encontré'], ['Desde', 'Ahorros *1234'], ['Concepto', 'Arriendo'],
    ]);
  });

  it('un contrato no tiene filas', () => {
    expect(filasDelDocumento(leer('PAGARE\nEl suscrito deudor\nacreedor'))).toEqual([]);
  });

  it('una cuenta por pagar: empresa, pague hasta, fecha y referencia; sin NIT ni productos (LEC.6a)', () => {
    const cuenta = [
      'COMCEL S.A.', 'NIT 800.153.993-7', 'FECHA DE FACTURA: Dic 01/26', 'REFERENCIA DE PAGO: 11112222',
      'INTERNET 500 MB $ 69.900', 'TOTAL A PAGAR: $ 64.990', 'Mi Claro', 'www.claro.com.co',
      '(415)7700000000024(8020)1000000001000011112222(3900)00064990(96)20261215',
    ].join('\n');
    const filas = filasDelDocumento(leer(cuenta));
    expect(filas.map(x => [x.rotulo, x.valor])).toEqual([
      ['Empresa', 'Claro'], ['Pague hasta', expect.stringMatching(/15 de dic/)], ['Fecha', expect.stringMatching(/1 de dic/)],
      ['Referencia de pago', '11112222'],
    ]);
  });

  it('resultado: el total arriba, los demás valores y los datos; el texto queda plegado', () => {
    const d = div(htmlResultado({ lectura: LECTURA, interpretacion: leer(RECIBO) }));
    expect(d.querySelector('.escaner__total-valor').textContent).toBe('$11.300');
    expect(d.querySelector('.escaner__alternativas').textContent).toContain('$9.580');
    expect(d.querySelectorAll('.escaner__campo').length).toBe(9);
    expect(detallesDelTexto(d).hasAttribute('open')).toBe(false);
    expect(d.querySelector('.escaner__productos').children.length).toBe(2);
    expect(d.querySelector('.escaner').dataset.tipo).toBe('recibo');
  });

  it('un total dudoso lleva "Revisa"; sin total, lo dice', () => {
    const dudoso = div(htmlResultado({ lectura: LECTURA, interpretacion: leer('ALMACEN\nCAMISA $45.000\n$125.000') }));
    expect(dudoso.querySelector('.escaner__total .escaner__revisa')).not.toBeNull();
    const sinTotal = div(htmlResultado({ lectura: LECTURA, interpretacion: leer('Transferencia exitosa\nPara\nANA PRUEBA') }));
    expect(sinTotal.querySelector('.escaner__total-nada').textContent).toBe('No lo encontré');
  });

  it('los datos del documento van escapados', () => {
    const d = div(htmlResultado({ lectura: LECTURA, interpretacion: leer('PANADERIA LA <ESPIGA> S.A.S\nTOTAL $1.000') }));
    expect(d.querySelector('.escaner__campo dd espiga')).toBeNull();
    expect(d.querySelector('.escaner__campo dd').textContent).toBe('PANADERIA LA <ESPIGA> S.A.S');
  });

  it('un contrato muestra el aviso y no interpreta', () => {
    const d = div(htmlResultado({ lectura: LECTURA, interpretacion: leer('PAGARE\nEl suscrito deudor\nacreedor') }));
    expect(d.textContent).toContain('no interpreta sus cláusulas');
    expect(d.querySelector('.escaner__total')).toBeNull();
  });

  it('si no encontró nada, el texto queda abierto', () => {
    const lectura = { ...LECTURA, texto: 'hola, esta es una nota cualquiera' };
    const d = div(htmlResultado({ lectura, interpretacion: leer(lectura.texto) }));
    expect(d.querySelector('.escaner__hallado')).toBeNull();
    expect(detallesDelTexto(d).hasAttribute('open')).toBe(true);
  });
});

describe('del resultado a registrar (LEC.4)', () => {
  const LECTURA = { fuente: 'pdf-texto', texto: 'x', confianza: null, vista: '', calidad: null };
  const interp = interpretarDocumento({ texto: 'TIENDA DE PRUEBA S.A.S\nFecha: 15/12/2026\nTOTAL $12.000', hoy: '2026-12-17', fuente: 'pdf-texto' });
  const propuesta = propuestaDeGasto(interp, '2026-12-17');

  it('"Es un abono a una deuda" solo con propuesta y alguna deuda con saldo', () => {
    const con = div(htmlResultado({ lectura: LECTURA, interpretacion: interp, propuesta, deudas: 2 }));
    expect(con.querySelector('[data-action="escanear-elegir-deuda"]').textContent).toContain('Es un abono a una deuda');
    expect(div(htmlResultado({ lectura: LECTURA, interpretacion: interp, propuesta, deudas: 0 })).querySelector('[data-action="escanear-elegir-deuda"]')).toBeNull();
    expect(div(htmlResultado({ lectura: LECTURA, interpretacion: interp, propuesta: null, deudas: 2 })).querySelector('[data-action="escanear-elegir-deuda"]')).toBeNull();
  });

  it('"¿A qué deuda abonas?": una fila por deuda que abre su abono con lo del recibo, y volver', () => {
    const d = div(htmlElegirDeuda({ propuesta, deudas: [{ id: 'd1', label: 'Tarjeta <Visa>', monto: 900_000 }, { id: 'd2', label: 'Préstamo', monto: 50_000 }] }));
    expect(d.querySelector('.escaner__lead').textContent).toBe('¿A qué deuda abonas $12.000?');
    const filas = d.querySelectorAll('[data-target-action="abrir-abono"]');
    expect(filas).toHaveLength(2);
    expect(filas[0].dataset).toMatchObject({ action: 'registrar-abrir', id: 'd1', monto: '12000', fecha: '2026-12-15', nota: 'TIENDA DE PRUEBA S.A.S' });
    expect(filas[0].querySelector('.registrar__destino-nombre').textContent).toBe('Tarjeta <Visa>');
    expect(filas[0].querySelector('.registrar__destino-desc').textContent).toBe('Debes $900.000');
    expect(d.querySelector('[data-action="escanear-volver"]')).not.toBeNull();
  });

  it('LEC.4c: "Es el pago de un gasto fijo" solo con propuesta y algún fijo por pagar, antes del abono', () => {
    const con = div(htmlResultado({ lectura: LECTURA, interpretacion: interp, propuesta, deudas: 1, fijos: 2 }));
    const fijo = con.querySelector('[data-action="escanear-elegir-fijo"]');
    expect(fijo.textContent).toContain('Es el pago de un gasto fijo');
    const acciones = [...con.querySelectorAll('.escaner__acciones [data-action]')].map(b => b.dataset.action);
    expect(acciones.indexOf('escanear-elegir-fijo')).toBeLessThan(acciones.indexOf('escanear-elegir-deuda'));
    expect(div(htmlResultado({ lectura: LECTURA, interpretacion: interp, propuesta, fijos: 0 })).querySelector('[data-action="escanear-elegir-fijo"]')).toBeNull();
    expect(div(htmlResultado({ lectura: LECTURA, interpretacion: interp, propuesta: null, fijos: 2 })).querySelector('[data-action="escanear-elegir-fijo"]')).toBeNull();
  });

  it('LEC.4c: "¿Qué gasto fijo pagaste?": una fila por fijo con su valor de siempre, y volver', () => {
    const d = div(htmlElegirFijo({ propuesta, fijos: [{ id: 'f1', label: 'Energía <EPM>', monto: 120_000 }, { id: 'f2', label: 'Internet', monto: 95_000 }] }));
    expect(d.querySelector('[data-escaner-estado="elegir-fijo"]')).not.toBeNull();
    expect(d.querySelector('.escaner__lead').textContent).toBe('¿Qué gasto fijo pagaste con $12.000?');
    const filas = d.querySelectorAll('[data-action="escanear-revisar-fijo"]');
    expect(filas).toHaveLength(2);
    expect(filas[0].dataset.id).toBe('f1');
    expect(filas[0].querySelector('.registrar__destino-nombre').textContent).toBe('Energía <EPM>');
    expect(filas[0].querySelector('.registrar__destino-desc').textContent).toBe('Valor de siempre: $120.000');
    expect(d.querySelector('[data-action="escanear-volver"]')).not.toBeNull();
  });

  it('LEC.4c: "Pago de X" trae el valor del recibo para corregir y "Pagar" con el fijo, el mes, la fecha y el valor', () => {
    const d = div(htmlRevisarFijo({ propuesta, fijo: { id: 'f1', label: 'Energía', monto: 120_000 }, mes: '2026-12', fecha: '2026-12-15' }));
    expect(d.querySelector('[data-escaner-estado="revisar-fijo"] .escaner__lead').textContent).toBe('Pago de Energía');
    const campo = d.querySelector('#escaner-fijo-monto');
    expect(campo.value).toBe('12.000');
    expect(campo.hasAttribute('data-miles')).toBe(true);
    expect(d.querySelector('label[for="escaner-fijo-monto"]').textContent).toBe('¿Cuánto pagaste?');
    expect(d.querySelector('#escaner-fijo-pista').textContent).toBe('Es el valor del recibo. Tu gasto fijo sigue en $120.000.');
    expect(d.querySelector('.escaner__campos--pago dd').textContent).toContain('15 de dic');
    const pagar = d.querySelector('[data-escaner-pagar]');
    expect(pagar.dataset).toMatchObject({
      action: 'registrar-abrir', targetAction: 'agenda-marcar-pagado-fijo', id: 'f1', mes: '2026-12', fecha: '2026-12-15', monto: '12000',
    });
    expect(pagar.textContent.trim()).toBe('Pagar $12.000');
    expect(d.querySelector('[data-action="escanear-elegir-fijo"]').textContent).toBe('Volver');
  });

  it('ADR 257: la luz, el internet y el celular cambian cada mes; el arriendo no, salvo que lo leído sea una cuenta', () => {
    expect(cambiaCadaMes({ categoria: 'Servicios públicos' })).toBe(true);
    expect(cambiaCadaMes({ categoria: 'Internet y TV' })).toBe(true);
    expect(cambiaCadaMes({ categoria: 'Celular' })).toBe(true);
    expect(cambiaCadaMes({ categoria: 'Arriendo' })).toBe(false);
    expect(cambiaCadaMes({ categoria: 'Streaming' })).toBe(false);
    expect(cambiaCadaMes({ categoria: null }, { tipo: 'cuenta' })).toBe(true);
    expect(cambiaCadaMes(null)).toBe(false);
  });

  it('ADR 257: "Pago de X" de una cuenta que cambia dice antes y ahora y lleva data-actualizar-valor', () => {
    const fijo = { id: 'f1', label: 'Energía', monto: 120_000, cambia: true };
    const d = div(htmlRevisarFijo({ propuesta, fijo, mes: '2026-12', fecha: '2026-12-15' }));
    expect(d.querySelector('#escaner-fijo-pista').textContent).toBe('Es el valor del recibo. Antes $120.000, ahora $12.000: tu gasto fijo queda en $12.000.');
    expect('actualizarValor' in d.querySelector('[data-escaner-pagar]').dataset).toBe(true);
    expect(textoDelValorFijo(fijo, 120_000)).toBe('Tu gasto fijo sigue en $120.000.');
    expect(textoDelValorFijo({ ...fijo, cambia: false }, 12_000)).toBe('Tu gasto fijo sigue en $120.000.');
    const fijo2 = div(htmlRevisarFijo({ propuesta, fijo: { ...fijo, cambia: false }, mes: '2026-12', fecha: '2026-12-15' }));
    expect('actualizarValor' in fijo2.querySelector('[data-escaner-pagar]').dataset).toBe(false);
  });

  it('LEC.4c: un total dudoso pide revisar el valor', () => {
    const d = div(htmlRevisarFijo({ propuesta: { ...propuesta, revisarMonto: true }, fijo: { id: 'f1', label: 'Energía', monto: 120_000 }, mes: '2026-12', fecha: '2026-12-17' }));
    expect(d.querySelector('#escaner-fijo-pista').textContent).toContain('Revisa este valor');
  });

  it('LEC.4c: la fecha del pago es la del recibo si es de este mes y no futura; si no, hoy', () => {
    expect(fechaDelPagoFijo({ fecha: '2026-12-15' }, '2026-12-17')).toBe('2026-12-15');
    expect(fechaDelPagoFijo({ fecha: '2026-11-28' }, '2026-12-17')).toBe('2026-12-17');
    expect(fechaDelPagoFijo({ fecha: '2026-12-20' }, '2026-12-17')).toBe('2026-12-17');
    expect(fechaDelPagoFijo({}, '2026-12-17')).toBe('2026-12-17');
    expect(fechaDelPagoFijo(null, '2026-12-17')).toBe('2026-12-17');
  });
});

describe('guardar en el teléfono (LEC.5a)', () => {
  const LECTURA = { fuente: 'pdf-texto', texto: 'x', confianza: null, vista: 'data:,', calidad: null };
  const FICHA = {
    id: 'a1', creado: '2026-12-18T15:30:00.000Z', nombre: 'factura.pdf', mime: 'application/pdf', bytes: 350 * 1024,
    tipo: 'recibo', titulo: 'Éxito <b>', fecha: '2026-12-15', total: 33100, texto: 'TOTAL 33.100', movimiento: null,
  };

  it('datosParaGuardar(): el tipo, el lugar, la fecha y el total leídos sin dudas', () => {
    const interpretacion = interpretarDocumento({ texto: 'SUPERMERCADO EXITO\nFecha: 15/12/2026\nTOTAL A PAGAR $33.100', hoy: '2026-12-18' });
    const datos = datosParaGuardar({ interpretacion, lectura: { texto: ' TOTAL ' } });
    expect(datos.tipo).toBe(interpretacion.tipo);
    expect(datos.total).toBe(33100);
    expect(datos.fecha).toBe('2026-12-15');
    expect(datos.texto).toBe('TOTAL');
  });

  it('datosParaGuardar(): lo dudoso queda vacío y un contrato no se interpreta', () => {
    const dudoso = {
      tipo: 'recibo', moneda: null,
      establecimiento: { valor: 'Lugar raro', confianza: 'baja' },
      fecha: { valor: '2026-12-15', confianza: 'baja' },
      total: { valor: 9000, confianza: 'baja' },
    };
    expect(datosParaGuardar({ interpretacion: dudoso })).toEqual({ tipo: 'recibo', titulo: '', fecha: null, total: null, texto: '' });
    const contrato = { tipo: 'contrato', total: { valor: 5000000, confianza: 'alta' }, fecha: { valor: '2026-01-02', confianza: 'alta' } };
    expect(datosParaGuardar({ interpretacion: contrato })).toMatchObject({ tipo: 'contrato', titulo: '', fecha: null, total: null });
    expect(datosParaGuardar({}).tipo).toBe('desconocido');
  });

  it('datosParaGuardar(): un comprobante se nombra por a quién se pagó; otra moneda no lleva total', () => {
    const comprobante = { tipo: 'comprobante', destinatario: { valor: 'Ana Pérez', confianza: 'alta' }, total: { valor: 50000, confianza: 'alta' } };
    expect(datosParaGuardar({ interpretacion: comprobante }).titulo).toBe('Pago a Ana Pérez');
    const dolares = { tipo: 'recibo', moneda: 'USD', total: { valor: 20, confianza: 'alta' } };
    expect(datosParaGuardar({ interpretacion: dolares }).total).toBeNull();
  });

  it('nombreDelDocumento() y detalleDelDocumento(): título o tipo; fecha o cuándo se guardó, y el total', () => {
    en2026();
    expect(nombreDelDocumento({ titulo: 'Éxito', tipo: 'recibo' })).toBe('Éxito');
    expect(nombreDelDocumento({ titulo: '', tipo: 'contrato' })).toBe(TIPOS_DOCUMENTO.contrato);
    expect(nombreDelDocumento({})).toBe(TIPOS_DOCUMENTO.desconocido);
    expect(detalleDelDocumento({ fecha: '2026-12-15', total: 33100 })).toBe('15 de dic · $33.100');
    expect(detalleDelDocumento({ fecha: null, creado: '2026-12-18T15:30:00.000Z', total: null })).toMatch(/^Guardado el 18 de dic$/);
  });

  it('resultado: "Solo guardar el documento" junto a registrar; sin propuesta, "Guardar el documento" va primero', () => {
    const interp = interpretarDocumento({ texto: 'SUPERMERCADO\nTOTAL A PAGAR $33.100', hoy: '2026-12-18' });
    const conPropuesta = div(htmlResultado({ lectura: LECTURA, interpretacion: interp, propuesta: propuestaDeGasto(interp, '2026-12-18') }));
    const guardar = conPropuesta.querySelector('[data-action="escanear-guardar"]');
    expect(guardar.textContent.trim()).toBe('Solo guardar el documento');
    expect(guardar.classList.contains('btn-secondary')).toBe(true);
    const sinPropuesta = div(htmlResultado({ lectura: LECTURA, interpretacion: { tipo: 'contrato' } }));
    const primero = sinPropuesta.querySelector('.escaner__acciones .btn');
    expect(primero.dataset.action).toBe('escanear-guardar');
    expect(primero.textContent.trim()).toBe('Guardar el documento');
    expect(primero.classList.contains('btn-primary')).toBe(true);
  });

  it('inicio: "Tus documentos (N)" solo cuando hay alguno', () => {
    const sin = div(htmlInicioEscaner({ descargado: true })).querySelector('[data-escaner-guardados]');
    expect(sin.hidden).toBe(true);
    expect(sin.querySelector('button')).toBeNull();
    const con = div(htmlInicioEscaner({ descargado: true, guardados: 3 })).querySelector('[data-escaner-guardados]');
    expect(con.hidden).toBe(false);
    expect(con.querySelector('[data-action="escanear-documentos"]').textContent.trim()).toBe('Tus documentos (3)');
    expect(div(htmlBotonDocumentos(2)).textContent.trim()).toBe('Tus documentos (2)');
  });

  it('el aviso de no guardar: una frase para cada código; uno desconocido cae en el genérico', () => {
    for (const codigo of Object.keys(MENSAJES_GUARDAR)) {
      expect(div(htmlAvisoGuardar(codigo)).textContent).toBe(MENSAJES_GUARDAR[codigo]);
    }
    expect(div(htmlAvisoGuardar('raro')).textContent).toBe(MENSAJES_GUARDAR.falla);
    expect(div(htmlAvisoGuardar('lleno')).querySelector('[role="alert"]')).not.toBeNull();
  });

  it('guardado: lo dice con su nombre escapado y lleva a Tus documentos', () => {
    const d = div(htmlGuardado({ ficha: FICHA }));
    expect(d.querySelector('[data-escaner-estado="guardado"]')).not.toBeNull();
    expect(d.textContent).toContain('Éxito <b> queda en Tus documentos');
    expect(d.querySelector('.escaner__nota b')).toBeNull();
    expect(d.querySelector('[data-action="escanear-documentos"]')).not.toBeNull();
  });

  it('la lista: una fila por documento; vacía, lo dice', () => {
    en2026();
    const d = div(htmlDocumentos({ fichas: [FICHA, { ...FICHA, id: 'a2', titulo: '', tipo: 'contrato', fecha: null, total: null }] }));
    const filas = [...d.querySelectorAll('[data-action="escanear-ver-documento"]')];
    expect(filas.map(b => b.dataset.id)).toEqual(['a1', 'a2']);
    expect(filas[0].querySelector('.registrar__destino-desc').textContent).toBe('15 de dic · $33.100');
    expect(filas[1].querySelector('.registrar__destino-nombre').textContent).toBe('Contrato o pagaré');
    const vacia = div(htmlDocumentos({ fichas: [] }));
    expect(vacia.querySelector('[data-action="escanear-ver-documento"]')).toBeNull();
    expect(vacia.textContent).toMatch(/Aún no tienes documentos guardados/);
  });

  it('un documento: la primera página de un PDF, sus datos, descargar con su nombre y borrar', () => {
    en2026();
    const d = div(htmlDocumento({ ficha: FICHA, imagen: 'data:image/jpeg;base64,AAAA', descarga: 'blob:http://x/1' }));
    expect(d.querySelector('img').getAttribute('alt')).toBe('Primera página del documento');
    const datos = [...d.querySelectorAll('.escaner__campo')].map(x => [x.querySelector('dt').textContent, x.querySelector('dd').textContent]);
    expect(datos).toEqual([['Tipo', 'Recibo o factura'], ['Fecha', '15 de dic'], ['Total', '$33.100'], ['Guardado', '18 de dic'], ['Archivo', 'PDF, 350 KB']]);
    const descargar = d.querySelector('a[download]');
    expect(descargar.getAttribute('href')).toBe('blob:http://x/1');
    expect(descargar.getAttribute('download')).toBe('factura.pdf');
    expect(d.querySelector('[data-action="escanear-borrar-documento"]').dataset.id).toBe('a1');
    expect(d.querySelector('pre').textContent).toBe('TOTAL 33.100');
  });

  it('un documento sin imagen ni texto no muestra huecos', () => {
    const d = div(htmlDocumento({ ficha: { ...FICHA, mime: 'image/jpeg', texto: '', fecha: null, total: null }, imagen: null, descarga: 'blob:x' }));
    expect(d.querySelector('img')).toBeNull();
    expect(d.querySelector('details')).toBeNull();
    expect([...d.querySelectorAll('dt')].map(x => x.textContent)).toEqual(['Tipo', 'Guardado', 'Archivo']);
  });
});

describe('guardar al registrar (LEC.5b)', () => {
  const LECTURA = { fuente: 'pdf-texto', texto: 'x', confianza: null, vista: 'data:,', calidad: null };
  const interp = interpretarDocumento({ texto: 'SUPERMERCADO\nTOTAL A PAGAR $33.100', hoy: '2026-12-18' });
  const propuesta = propuestaDeGasto(interp, '2026-12-18');

  it('la casilla viene marcada y sale solo si hay algo que registrar', () => {
    const casilla = div(htmlResultado({ lectura: LECTURA, interpretacion: interp, propuesta })).querySelector('[data-escaner-guardar-al-registrar]');
    expect(casilla.checked).toBe(true);
    expect(casilla.closest('label').textContent).toContain('Guardar también el documento en tu teléfono');
    const desmarcada = div(htmlResultado({ lectura: LECTURA, interpretacion: interp, propuesta, guardarAlRegistrar: false }));
    expect(desmarcada.querySelector('[data-escaner-guardar-al-registrar]').checked).toBe(false);
    expect(div(htmlResultado({ lectura: LECTURA, interpretacion: { tipo: 'contrato' } })).querySelector('[data-escaner-guardar-al-registrar]')).toBeNull();
    expect(div(htmlCasillaGuardar(false)).querySelector('input').checked).toBe(false);
  });

  it('registrar como gasto, cada deuda y "Pagar" llevan la marca que guarda el documento', () => {
    expect(div(htmlResultado({ lectura: LECTURA, interpretacion: interp, propuesta })).querySelector('[data-target-action="nuevo-gasto"]').hasAttribute('data-escaner-registra')).toBe(true);
    const deudas = div(htmlElegirDeuda({ propuesta, deudas: [{ id: 'd1', label: 'Tarjeta', monto: 900_000 }] }));
    expect(deudas.querySelector('[data-target-action="abrir-abono"]').hasAttribute('data-escaner-registra')).toBe(true);
    const fijo = div(htmlRevisarFijo({ propuesta, fijo: { id: 'f1', label: 'Agua', monto: 60_000 }, mes: '2026-12', fecha: '2026-12-15' }));
    expect(fijo.querySelector('[data-escaner-pagar]').hasAttribute('data-escaner-registra')).toBe(true);
    // Volver, elegir y guardar solo no registran nada.
    expect(div(htmlResultado({ lectura: LECTURA, interpretacion: interp, propuesta, deudas: 1, fijos: 1 })).querySelectorAll('[data-escaner-registra]')).toHaveLength(1);
  });

  it('un documento unido a un gasto lo dice', () => {
    const ficha = { id: 'a1', creado: '2026-12-18T15:30:00.000Z', nombre: 'r.jpg', mime: 'image/jpeg', bytes: 2048, tipo: 'recibo', titulo: 'Éxito', fecha: null, total: null, texto: '' };
    const d = div(htmlDocumento({ ficha, imagen: null, descarga: 'blob:x', registrado: 'Mercado, $33.100' }));
    const datos = [...d.querySelectorAll('.escaner__campo')].map(x => [x.querySelector('dt').textContent, x.querySelector('dd').textContent]);
    expect(datos).toContainEqual(['Registrado', 'Mercado, $33.100']);
  });

  it('un documento que no está en el teléfono lo dice y lleva a Tus documentos', () => {
    const d = div(htmlDocumentoAusente());
    expect(d.querySelector('[data-escaner-estado="documento-ausente"]')).not.toBeNull();
    expect(d.textContent).toContain('Este documento no está en este teléfono');
    expect(d.querySelector('[data-action="escanear-documentos"]')).not.toBeNull();
  });
});
