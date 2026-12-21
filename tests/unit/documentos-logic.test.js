/**
 * documentos-logic.test.js - qué entiende Finko de un documento leído
 * (ADR 228 D9): tipo, total con su confianza, fecha, lugar, NIT, impuestos,
 * medio de pago y, en una transferencia, para quién y entre qué cuentas.
 *
 * Los textos son lo que el lector de Finko (Tesseract en el navegador) leyó
 * de recibos de prueba que dibujaron las pruebas: no son documentos reales y
 * no miden la precisión con recibos reales, que sigue sin validar.
 *
 * LEC.6a: dos cuentas copian el desorden del texto de cuentas reales en PDF
 * (columnas pegadas, rótulos al final de una línea y su valor en la
 * siguiente). Nombres, direcciones, números y códigos son inventados.
 */

import { describe, it, expect } from 'vitest';
import { interpretarDocumento, leerQrDian, propuestaDeGasto, leerCodigoDeRecaudo, cambiarDato } from '../../modules/dominio/documentos/logic.js';

const HOY = '2026-12-17';
const leer = (texto, extra = {}) => interpretarDocumento({ texto, hoy: HOY, fuente: 'ocr-imagen', ...extra });
const valor = c => c?.valor ?? null;

const SUPERMERCADO = [
  'SUPERMERCADO DE PRUEBA S.A.S',
  'NIT 900.123.456-7',
  'Calle 10 4 20-30 Medellin',
  '',
  'Tel: 604 444 5566',
  'FACTURA ELECTRONICA DE VENTA',
  'No. FE-12345',
  'Fecha: 15/12/2026 Hora: 18:42',
  'ARROZ 1KG                         4.500',
  'LECHE ENTERA 1L                  3.900',
  'PAN TAJADO                       6.800',
  'HUEVOS X30                       17.900',
  'SUBTOTAL                         27.647',
  'IVA 19%                           5.253',
  'TOTAL A PAGAR                  $33.100',
  'EFECTIVO                        $50.000',
  'CAMBIO                          $16.900',
  '',
  'GRACIAS POR SU COMPRA',
].join('\n');

const RESTAURANTE = [
  'RESTAURANTE EL FOGON DE PRUEBA',
  'NIT: 901.234.567-1',
  'Cra 43A * 1-50 Local 102',
  'Cel 310 555 1234',
  '',
  'Factura de venta POS No. 4521',
  '16-dic-2026 1:35 p. m.',
  'Mesa 7 Mesero: Ana',
  '2 BANDEJA PAISA                 64.000',
  '2 LIMONADA                       12.000',
  '1 POSTRE                          9.500',
  'SUBTOTAL                         79.167',
  'INC 8%                            6.333',
  'TOTAL                            85.500',
  'PROPINA VOLUNTARIA               8.550',
  'TOTAL A PAGAR                   94.050',
  'FORMA DE PAGO: TARJETA DEBITO',
  'Aprob: 123456 ****4321',
].join('\n');

const DROGUERIA = [
  'DROGUERIA SALUD DE PRUEBA LTDA',
  '',
  'NIT 800.555.111-2',
  '',
  'Tel (601) 555 4433',
  'Fecha: 2026/12/14 Hora: 09:05:33',
  'Factura: DSP-00987',
  'ACETAMINOFEN 500MG X10        3,200.00',
  'VITAMINA C X100              42,700.00',
  'Subtotal                     45,900.00',
  'IVA 0%                            0.00',
  'TOTAL                        45,900.00',
  'Efectivo                     50,000.00',
  'Cambio                        4,100.00',
].join('\n');

const GASOLINA = [
  'ESTACION DE SERVICIO LA PRUEBA',
  'NIT 890.900.123-4',
  'Autopista Sur Km 3',
  'Fecha 12/12/26 08:15',
  'Tiquete No. 778812',
  'Placa: ABC123',
  'Producto: CORRIENTE',
  'Galones                          3,452',
  'Precio galon                   $14.485',
  'VALOR                          $50.000',
  'Medio de pago: NEQUI',
].join('\n');

/** Cuenta de varios servicios públicos, con el texto revuelto de su PDF. */
const SERVICIOS_PDF = [
  'Empresas Publicas de Medellin E.S.P. NIT 890.904.996-1',
  'Periodo Facturado del 06 oct al 05 nov (31 días) Histórico de consumos (m ) y promedio Producto: 11111111',
  'NOV/25 MAY/26 JUN/26 JUL/26 AGO/26 SEP/26 OCT/26 Actual PROM',
  'Total Acueducto $ 61.250,40 vencimiento',
  'Categoría: Residencial El no pago de esta factura da lugar a la suspensión del servicio,',
  'Cargo fijo nov-26 $ 4.100,00 fecha de vencimiento. Si no realizas el pago de la factura y esta',
  'NOV/25 MAY/26 JUN/26 JUL/26 AGO/26 SEP/26 OCT/26',
  'Total Alcantarillado $ 48.300,10 vencimiento',
  'Documento Equivalente Electrónico SPD Pagar hasta el',
  'Total Aseo $27.500,00 fecha generará intereses de',
  'Alumbrado Público $6.000,00 ACUERDO 093 DE 2023 - CCU Cláusula 36 Parágrafo 3 Pago periodo anterior:',
  'Usuario: Persona De Prueba - Residencial - Estrato 3 - CL 1 CR 2 -3 - Medellín',
  'Consumos Valor a pagar',
  'Acueducto 13 m3 $ 61.250,40 Vigilado Superservicios',
  'Energía 190 Kwh $ 185.400,50',
  'Gas: Duración Interru: ,00 horas - Ind.Presión: 100,00 % - Ind.Respuesta: 100,00 % - Total a pagar',
  'Contrato 9999999 $458.320',
  'Plan: Residencial por incumplimiento del Contrato de Condiciones Uniformes',
  'La presente factura presta mérito ejecutivo en virtud del artículo 130 de la Ley 142 de 1994.',
  'Línea de atención EPM 604 000 0000',
  'Fecha de generación 25/11/2026 07:24:30',
  '(415)7700000000017(8020)123456789012(3900)00458320(96)20261215',
].join('\n');

/** Cuenta de internet y TV: su nombre comercial no es el de la razón social. */
const TELEFONIA_PDF = [
  'PERSONA DE PRUEBA',
  'DIRECCIÓN: CL 1 2-3 CASA MEDELLIN AN',
  'COMCEL S.A.',
  'CIUDAD: MED ANTIOQUIA',
  'ESTRATO: 3',
  'Dic 15/26 11112222 $ 64.990',
  'Descripción Valor',
  'Total factura mes anterior $ 70.000',
  'Pagos efectuados $ -70.000',
  'Descripción Fecha Inicial Fecha Final Días Valor',
  'INTERNET 500 MB 01-Dic-26 31-Dic-26 31 $ 69.900',
  'DESCUENTO INTERNET 01-Dic-26 31-Dic-26 31 $ -7.767 $ 62.133',
  'GESTION COBRO 1-30 DIAS.* $ 2.857',
  'CLARO VIDEO Incluido sin costo adicional',
  'Resolución DIAN No. 18764000000000 del 25 de noviembre de 2025 Prefijo R, AUTORIZA desde 1 al 9 Vigencia de 24 meses.',
  'REFERENCIA DE PAGO: 11112222',
  'FACTURA ELECTRÓNICA DE VENTA: R 1000000001',
  'FECHA DE FACTURA: Dic 01/26',
  '(415)7700000000024(8020)1000000001000011112222(3900)00064990(96)20261215 PERIODO DE FACTURACIÓN: Dic 01/26 - Dic 31/26',
  '¿Tienes Dudas? PAGAR ANTES DE:',
  'FORMA DE PAGO Efectivo Dic 15/26',
  'T. Crédito TOTAL A PAGAR:',
  '$ 64.990',
  'Con app Mi Claro podrás pagar facturas. Solo debes $ 64.990',
  'www.claro.com.co Nacional',
  'Esta factura presta merito ejecutivo, si no es cancelada se procederá a cobro jurídico.',
  'Licenciatario del servicio de televisión por suscripción en virtud del contrato de concesión 205 de 1.999.',
].join('\n');

const sinCodigo = texto => texto.split('\n').filter(l => !l.includes('(415)')).join('\n');

/** Recibo con la resolución de facturación de la DIAN: sus fechas no son la de la compra. */
const RECIBO_CON_RESOLUCION = [
  'NOTARIA DE PRUEBA',
  'NIT 900.123.456-7',
  'Res. DIAN 18764000000001 de 2025/07/30',
  'Vigencia: 2025/07/30 - 2027/07/30',
  'Rango: NT1 al NT50000',
  '2026/12/11 10:05:33',
  'AUTENTICACION                    10.800',
  'TOTAL : 10,800',
].join('\n');

/**
 * Un tiquete de notaría fotografiado con un esfero cruzado (2026-12-18): lo
 * que el lector sacó de la foto real, con los nombres, números y códigos
 * cambiados. El total salió partido ("10, 800" da 800), el encabezado
 * borroso y al pie va el NIT de quien hizo el programa de facturación.
 */
const NOTARIA_FOTO = [
  'SOTAR £A  DECIMA',
  'ELIFD   MEDEL £N',
  'NSO CARDONA SANTANA',
  'IT, 1:      de',
  'Tesponsable de 108',
  '_ SNES- 1259153',
  'Sec: 60902523 -- Cía: ERICACOR',
  '2026/12/11. 11:53',
  'CUP :',
  'Factirado a:',
  'CONSUNIDOR FINAL',
  'CALLE 52 N 4.7) LOCAL 109',
  '3220013',
  '1 REGNAC          10,000 +',
  'sxento iva: 10,800 N',
  'TOTAL:    10, 800',
  'Efectivo:      2,000 +',
  'ENTREGADO:      12,000 E',
  'CAMBIO:           1,200 €',
  ', 18764096305567 de2075/07/39',
  'escencia: 2025/07/30-2027/07/30',
  'Rango: SNES 1 200000-SNES?299999',
  'tyración por computador',
  'SISTEMA NOTARIAL. yv,100',
  'Fulano de Tal. NIT 19376915-7',
].join('\n');

/** La misma notaría, como la leyó el teléfono: el total con un dígito de más y el encabezado en ruido. */
const NOTARIA_TELEFONO = [
  '* Factur L E',
  'NIT 1389 E',
  'Factura electronica de venta:',
  '2026/1 /1  11:53',
  '1 REGNAC          10,800 +',
  'exento iva:       10,800 N',
  'TOTAL:           109,800',
  'Efectivo:         12,000 +',
  'ENTREGADO:        12,000 E',
  'CAMBIO:            1,200 C',
  'Res. 18764096305567 de 2025/07/30',
  'Vigencia: 2025/07/30-2027/07/30',
  'Facturacion por computador',
  'SISTEMA NOTARIAL v. 11.00.04',
  'Fulano de Tal, NIT 19376913-7',
].join('\n');

/** La misma notaría leída en el celular con la foto original (2026-12-19), con nombres cambiados. */
const NOTARIA_CELULAR = [
  'a                                    ¿',
  'OTARÍA DÉCIMA',
  'ELIFDN  MEDEL £N',
  'NSO PEREZ. GOMEZ',
  'CALLE 52 N 5-90 Li 6AL 199777',
  '13     PBX: 372001,',
  'Factura electránic de venta:',
  ': SNES--1259153',
  'Sec: 60942523 - C jar ERICACOR',
  '2026/12/71. 11:53',
  '           CUFF:',
  'Factirado a:',
  'CONSUNIDOR FINAL',
  'CALLE 52 1. 470 LOCAL 109',
  '40,800 +',
  '1 REGNAC',
  'exento iva:            10,800 N',
  'TOTAL:    10,800',
  'Efectivo:              12,000 +',
  'ENTREGADO:             12,000 E',
  'CAMBIO: a1200',
  'E von 30 2027/00',
  'Rango: SNES1200000-SNES2299999',
  'Facturación pOr computador',
  'SISTEMA NOTARIAL. Y. 11,00,04"',
  'Fulano de Tal. NIT 1937691537',
].join('\n');

const ENERGIA = [
  'EMPRESA DE ENERGIA DE PRUEBA S.A. E.S.P.',
  '',
  'NIT 890.904.996-1',
  '',
  'Fecha de expedicion: 10/12/2026',
  '',
  'Periodo facturado: 01/11/2026 al 30/11/2026',
  'Contrato: 12345678',
  '',
  'Referencia de pago: 9876543210',
  '',
  'Consumo 145 kWh                      $ 120.350',
  'Alumbrado publico                     $ 15.000',
  'Aseo                                  $ 52.000',
  'Total a pagar                        $ 187.350',
  'Pague hasta: 28/12/2026',
  '',
  'Linea de atencion 01 8000 123 456',
].join('\n');

const TRANSFERENCIA_APP = [
  'Envio exitoso',
  'Para',
  '',
  'JUAN PEREZ PRUEBA',
  'Cuanto?',
  '',
  '$ 120.000,00',
  '',
  'Numero celular',
  '',
  '300 123 4567',
  '',
  'Fecha',
  '',
  '15 de diciembre de 2026 a las 07:42 p.',
  'm.',
  '',
  'Referencia',
  '',
  'M1234567',
  '',
  'Disponible',
  '',
  '$ 35.400,00',
].join('\n');

const TRANSFERENCIA_BANCO = [
  'Transferencia exitosa',
  'Comprobante No.',
  '0012345678',
  '',
  'Fecha y hora',
  '',
  '15 Dic 2026, 10:22 a. m.',
  'Producto origen',
  '',
  'Ahorros *1234',
  '',
  'Producto destino',
  '',
  'Ahorros *5678',
  '',
  'Banco destino',
  '',
  'Banco de Prueba',
  '',
  'Valor enviado',
  '',
  '$ 250.000,00',
  '',
  'Costo de la transaccion',
  '',
  '$ 0,00',
  '',
  'Descripcion',
  '',
  'Arriendo diciembre',
].join('\n');

describe('recibos de compra', () => {
  it('supermercado: total que cuadra con los productos, subtotal como alternativa', () => {
    const r = leer(SUPERMERCADO);
    expect(r.tipo).toBe('recibo');
    expect(r.total).toMatchObject({ valor: 33100, confianza: 'alta', alternativas: [27647] });
    expect(valor(r.subtotal)).toBe(27647);
    expect(r.impuestos).toEqual([{ nombre: 'IVA 19 %', valor: 5253 }]);
    expect(r.fecha).toMatchObject({ valor: '2026-12-15', confianza: 'alta' });
    expect(valor(r.hora)).toBe('18:42');
    expect(r.establecimiento).toMatchObject({ valor: 'SUPERMERCADO DE PRUEBA S.A.S', confianza: 'alta' });
    expect(valor(r.numero)).toBe('FE-12345');
    expect(valor(r.medioPago)).toBe('efectivo');
    expect(r.moneda).toBe('COP');
    expect(r.productos.map(p => p.valor)).toEqual([4500, 3900, 6800, 17900]);
  });

  it('el NIT con el dígito que no cuadra queda marcado para revisar', () => {
    expect(leer(SUPERMERCADO).nit).toEqual({ numero: '900123456', dv: '7', valido: false });
  });

  it('restaurante: TOTAL A PAGAR con propina gana sobre TOTAL, que queda de alternativa', () => {
    const r = leer(RESTAURANTE);
    expect(r.total).toMatchObject({ valor: 94050, confianza: 'alta', alternativas: [85500, 79167] });
    expect(r.impuestos).toEqual([{ nombre: 'INC 8 %', valor: 6333 }]);
    expect(valor(r.propina)).toBe(8550);
    expect(r.fecha).toMatchObject({ valor: '2026-12-16', confianza: 'media' });
    expect(valor(r.hora)).toBe('13:35');
    expect(r.medioPago).toMatchObject({ valor: 'tarjeta-debito', confianza: 'alta' });
    expect(valor(r.numero)).toBe('4521');
  });

  it('droguería con formato de coma de miles: subtotal más IVA da el total', () => {
    const r = leer(DROGUERIA);
    expect(r.total).toMatchObject({ valor: 45900, confianza: 'alta' });
    expect(r.impuestos).toEqual([{ nombre: 'IVA 0 %', valor: 0 }]);
    expect(valor(r.fecha)).toBe('2026-12-14');
    expect(valor(r.hora)).toBe('09:05');
    expect(valor(r.numero)).toBe('DSP-00987');
    expect(r.moneda).toBeNull();
  });

  it('gasolina: VALOR es un rótulo débil, el precio por galón no es el total', () => {
    const r = leer(GASOLINA);
    expect(r.total).toMatchObject({ valor: 50000, confianza: 'media' });
    expect(r.productos).toEqual([]);
    expect(valor(r.medioPago)).toBe('nequi');
    expect(r.establecimiento).toMatchObject({ valor: 'ESTACION DE SERVICIO LA PRUEBA', confianza: 'media' });
  });

  it('el mismo recibo como PDF con texto sube la confianza', () => {
    const r = leer(GASOLINA, { fuente: 'pdf-texto' });
    expect(r.total.confianza).toBe('alta');
  });
});

describe('cuentas de servicios', () => {
  it('energía: total, fecha de expedición, pague hasta y referencia de pago', () => {
    const r = leer(ENERGIA);
    expect(r.tipo).toBe('cuenta');
    expect(r.total).toMatchObject({ valor: 187350, confianza: 'alta' });
    expect(r.fecha).toMatchObject({ valor: '2026-12-10', confianza: 'alta' });
    expect(valor(r.vencimiento)).toBe('2026-12-28');
    expect(valor(r.referencia)).toBe('9876543210');
    expect(r.nit).toEqual({ numero: '890904996', dv: '1', valido: true });
    expect(r.medioPago).toBeNull();
  });
});

describe('cualquier cuenta por pagar, por sus rótulos y su código de barras (LEC.6a)', () => {
  it('el código de barras de pago trae empresa, referencia, valor y fecha límite', () => {
    expect(leerCodigoDeRecaudo('xx (415)7700000000017 (8020)123 456 (3900)00458320 (96)20261215 yy')).toEqual({
      empresa: '7700000000017', referencia: '123456', total: 458320, vencimiento: '2026-12-15',
    });
    expect(leerCodigoDeRecaudo('(415)7700000000017(8020)42(3900)1500')).toMatchObject({ total: 1500, vencimiento: null });
    expect(leerCodigoDeRecaudo('(415)7700000000017(8020)42(3900)1500(96)20261340')?.vencimiento).toBeNull();
    expect(leerCodigoDeRecaudo('TOTAL A PAGAR $ 1.500')).toBeNull();
  });

  it('servicios públicos en PDF: cuenta y no contrato, aunque cite su contrato y una cláusula', () => {
    const r = leer(SERVICIOS_PDF, { fuente: 'pdf-texto' });
    expect(r.tipo).toBe('cuenta');
    expect(r.total).toMatchObject({ valor: 458320, confianza: 'alta' });
    expect(r.vencimiento).toMatchObject({ valor: '2026-12-15', confianza: 'alta' });
    expect(valor(r.referencia)).toBe('123456789012');
    expect(r.establecimiento).toMatchObject({ valor: 'EPM', confianza: 'alta' });
    expect(r.marcaId).toBe('epm');
    expect(valor(r.fecha)).toBe('2026-11-25');
    expect(r.productos).toEqual([]);
  });

  it('sin el código, el "Total a pagar" de todo y no el de un servicio; ninguna fecha límite inventada', () => {
    const r = leer(sinCodigo(SERVICIOS_PDF), { fuente: 'pdf-texto' });
    expect(r.tipo).toBe('cuenta');
    expect(valor(r.total)).toBe(458320);
    expect(r.total.alternativas).toContain(61250.4);
    // "fecha de vencimiento." en medio de una frase no toma los meses del histórico de abajo.
    expect(r.vencimiento).toBeNull();
    expect(valor(r.referencia) ?? '').not.toMatch(/Condiciones/);
  });

  it('internet y TV: el nombre que conoces y la referencia corta que pide el banco', () => {
    const r = leer(TELEFONIA_PDF, { fuente: 'pdf-texto' });
    expect(r.tipo).toBe('cuenta');
    expect(r.total).toMatchObject({ valor: 64990, confianza: 'alta' });
    expect(r.establecimiento).toMatchObject({ valor: 'Claro', confianza: 'alta' });
    expect(r.marcaId).toBe('claro');
    expect(r.referencia).toMatchObject({ valor: '11112222', confianza: 'alta' });
    expect(r.fecha).toMatchObject({ valor: '2026-12-01', confianza: 'alta' });
    expect(valor(r.vencimiento)).toBe('2026-12-15');
    expect(r.productos).toEqual([]);
  });

  it('internet y TV sin el código: los rótulos bastan, aunque diga FACTURA e IVA', () => {
    const r = leer(sinCodigo(TELEFONIA_PDF), { fuente: 'pdf-texto' });
    expect(r.tipo).toBe('cuenta');
    expect(valor(r.total)).toBe(64990);
    expect(valor(r.vencimiento)).toBe('2026-12-15');
    expect(valor(r.referencia)).toBe('11112222');
    expect(valor(r.fecha)).toBe('2026-12-01');
  });

  it('un nombre de empresa que sale una sola vez no se toma ("claro" también es una palabra)', () => {
    const r = leer(['ACUEDUCTO VEREDAL DE PRUEBA', 'NIT 900.123.456-7', 'Pague hasta: 28/12/2026',
      'Referencia de pago: 55554444', 'Total a pagar $ 23.000', 'Es claro que el agua es vida'].join('\n'));
    expect(r.tipo).toBe('cuenta');
    expect(r.marcaId).toBeNull();
  });

  it('un contrato que nombra el pago oportuno sigue siendo contrato', () => {
    const r = leer(['CONTRATO DE ARRENDAMIENTO', 'El arrendador y el arrendatario acuerdan:',
      'Cláusula primera: el pago oportuno del canon es de $1.200.000', 'Cláusula segunda: estrato 3'].join('\n'));
    expect(r.tipo).toBe('contrato');
    expect(r.total).toBeNull();
  });

  it('las fechas de la resolución de la DIAN no son la de la compra', () => {
    const r = leer(RECIBO_CON_RESOLUCION);
    expect(valor(r.fecha)).toBe('2026-12-11');
    expect(valor(r.total)).toBe(10800);
  });

  it('notaría en foto: "10, 800" es 10.800 y el efectivo lo confirma; la fecha con hora; ni el NIT ni el nombre del programa', () => {
    const r = leer(NOTARIA_FOTO, { hoy: '2026-12-18' });
    expect(r.total).toMatchObject({ valor: 10800, confianza: 'alta' });
    // Lo que salía en el PC (2026-12-19): IVA por "sxento iva", euros por "1,200 €" y lo entregado de "Efectivo: 2,000".
    expect(r.impuestos).toEqual([]);
    expect(r.moneda).toBeNull();
    expect(r.entregado).toMatchObject({ valor: 12000 });
    expect(r.cambio).toMatchObject({ valor: 1200 });
    expect(r.fecha).toMatchObject({ valor: '2026-12-11', confianza: 'media' });
    expect(valor(r.hora)).toBe('11:53');
    expect(r.nit).toBeNull();
    expect(valor(r.medioPago)).toBe('efectivo');
  });

  it('notaría como la leyó el teléfono: no toma 109.800, ni el ruido como lugar, ni el NIT del pie', () => {
    const r = leer(NOTARIA_TELEFONO, { hoy: '2026-12-18' });
    expect(r.total).toMatchObject({ valor: 10800, confianza: 'media' });
    expect(r.total.alternativas).toContain(109800);
    expect(r.establecimiento).toBeNull();
    expect(r.nit).toBeNull();
    expect(propuestaDeGasto(r, '2026-12-18')).toMatchObject({ monto: 10800, revisarMonto: true });
  });

  it('notaría en el celular: el 11 que el esfero volvió 71, NOTARÍA con su N, y sin IVA ni NIT', () => {
    const r = leer(NOTARIA_CELULAR, { hoy: '2026-12-19' });
    expect(r.fecha).toMatchObject({ valor: '2026-12-11', confianza: 'baja' });
    expect(r.establecimiento).toMatchObject({ valor: 'NOTARÍA DÉCIMA' });
    expect(r.total).toMatchObject({ valor: 10800 });
    expect(r.impuestos).toEqual([]);
    expect(r.nit).toBeNull();
    expect(r.moneda).toBeNull();
  });

  it('notaría en el celular con el total y lo entregado dañados: manda la base exenta y el menor entregado que alcanza', () => {
    const r = leer([
      'NOTARIA DECIMA',
      '1 REGNAC              19,800 +',
      'E    exento iva:           10,800 N',
      'TOTAL :           13,800 3',
      '|     Efectivo:             12,000 +    :',
      '|     ENTREGADO:             17,000 E   ú',
    ].join('\n'));
    expect(r.total).toMatchObject({ valor: 10800, confianza: 'media', alternativas: [13800] });
    expect(r.entregado).toMatchObject({ valor: 12000, confianza: 'baja' });
    expect(r.cambio).toMatchObject({ valor: 1200, confianza: 'baja' });
  });

  it('la base exenta no toca un total con IVA ni uno lejano', () => {
    expect(leer('Base exenta: 10,800\nIVA 19%: 2,052\nTOTAL: 13,800').total.valor).toBe(13800);
    expect(leer('exento iva: 10,800\nTOTAL: 25,000').total.valor).toBe(25000);
  });

  it('el nombre propio encima de la línea que solo dice el tipo de lugar gana ("Cañaflecha" sobre "Restaurante - Pescadería")', () => {
    expect(leer('Cañaflecha\nRestaurante - Pescadería\nNit. 9.149.895-9\nTOTAL $ 92.000').establecimiento).toMatchObject({ valor: 'Cañaflecha' });
    // Con un nombre en la línea del tipo, o con basura encima, manda el tipo.
    expect(leer('ANA PRUEBA\nNOTARIA DECIMA\nNIT 13894355-2\nTOTAL 10.800').establecimiento.valor).toBe('NOTARIA DECIMA');
    expect(leer('AÑA Pizzería y Comidas Rápidas\nRestaurante - Pescadería\nNit. 9.149.895-9\nTOTAL $ 1.000').establecimiento.valor).toBe('Restaurante - Pescadería');
  });

  it('el NIT es el del encabezado, aunque el lector dañe su rótulo o el pie del programa', () => {
    const base = 'NOTARIA DECIMA\nANA PRUEBA\nNIT. 13894355-2\nTOTAL: 10,800\nRes. 18764096305567 de 2025/07/30\nFacturacion por computador\nSISTEMA NOTARIAL v. 11.00.04\nPedro Prueba, NIT 19376915-7';
    expect(leer(base).nit).toMatchObject({ numero: '13894355', dv: '2' });
    expect(leer(base.replace('NIT. 1389', 'N1T. 1389')).nit).toMatchObject({ numero: '13894355' });
    expect(leer(base.replace('Facturacion por computador', 'Factracion pr computadr').replace('SISTEMA NOTARIAL v. 11.00.04\n', '')).nit).toMatchObject({ numero: '13894355' });
    // Sin NIT legible arriba, el del pie no se toma.
    expect(leer(base.replace('NIT. 13894355-2', 'N 13894355')).nit).toBeNull();
  });

  it('talonario con el número solo en la línea de abajo y la marca del logo en la primera línea', () => {
    const texto = 'QUIRUEQUIPOS_BD\nAna Prueba\nNit. 41.591.987-8\nFABRICA DE MUEBLES\nFECHA: 28 Septiembre 2012\nFACTURA DE VENTA\n3777\nTOTAL $ 56400\nIMPRESO POR: PEDRO PRUEBA NIT. 35 331 502-3';
    const r = leer(texto);
    expect(r.numero).toMatchObject({ valor: '3777', confianza: 'baja' });
    expect(r.establecimiento).toMatchObject({ valor: 'QUIRUEQUIPOS BD' });
    expect(r.nit).toMatchObject({ numero: '41591987' });
    // Sin el NIT del encabezado, el del impresor no se toma.
    expect(leer(texto.replace('Nit. 41.591.987-8\n', '')).nit).toBeNull();
  });

  it('talonario de papelería ("FORMA MULTIUSOS", "COBRO", "REMISIÓN"): el lugar queda vacío', () => {
    const r = leer('FORMA\nMULTIUSOS\nREGIMEN SIMPLIFICADO\nCOBRO\nREMISIÓN\nPEDIDO\nDIA MES AÑO\n5 Sancocho 45.000 225.000\nTOTAL 6.502.000');
    expect(r.establecimiento).toBeNull();
    expect(r.total).toMatchObject({ valor: 6502000 });
    expect(r.fecha).toBeNull();
    expect(leer('CUENTA DE COBRO\nTIENDA LA ESQUINA\nTOTAL $ 9.000').establecimiento.valor).toBe('TIENDA LA ESQUINA');
  });

  it('el NIT de arriba con los dígitos del NIT del pie es dudoso, aunque su dígito cuadre', () => {
    const texto = (arriba) => `NOTARIA DECIMA\n${arriba}\nTOTAL: 10,800\nFacturacion por computador\nPedro Prueba, NIT 19376915-7`;
    expect(leer(texto('NIT: 19376915-2')).nit).toMatchObject({ numero: '19376915', valido: false });
    expect(leer(texto('NIT: 19376915-7')).nit).toMatchObject({ numero: '19376915', valido: false });
    expect(leer(texto('NIT: 13894355-2')).nit).toMatchObject({ numero: '13894355', valido: true });
  });

  it('talonario: la fecha a mano en las casillas "DIA MES AÑO", abajo o al lado', () => {
    expect(leer('FACTURA DE VENTA\nDIA MES AÑO\n02 08 23\nTOTAL $ 92.000', { hoy: '2026-12-19' }).fecha).toMatchObject({ valor: '2023-08-02' });
    expect(leer('DIA MES AÑO 15/11/2026\nTOTAL $ 9.000', { hoy: '2026-12-19' }).fecha).toMatchObject({ valor: '2026-11-15', confianza: 'alta' });
    expect(leer('AÑO MES DIA\n2026 12 05\nTOTAL $ 9.000', { hoy: '2026-12-19' }).fecha).toMatchObject({ valor: '2026-12-05' });
    expect(leer('DIA MES AÑO\n31 02 23\nTOTAL $ 9.000', { hoy: '2026-12-19' }).fecha).toBeNull();
  });

  it('talonario escrito a mano: lo impreso sí se lee (lugar, NIT y número), el total queda sin leer', () => {
    const r = leer([
      'a  -           le   de          Exquisita Comida de Mar',
      'AÑA                                          ;             Pizzería y Comidas Rápidas',
      'Restaurante - Pescadería                            ,',
      'Nit. 9.149.895-9 - Régimen Simplificado                         Adm. Ana Prueba',
      'Carrera 1A No. 3-88      FACTURA DE VENTA',
      'El Laguito - Cartagena                     "',
      '07 23        Cels: 3157555650 No. 0359',
      'Luc il 4                   sOO',
      'SUBTOTAL',
      'TOTAL $',
    ].join('\n'));
    expect(r.establecimiento).toMatchObject({ valor: 'Restaurante - Pescadería', confianza: 'media' });
    expect(r.nit).toMatchObject({ numero: '9149895', valido: true });
    expect(r.numero).toMatchObject({ valor: '0359', confianza: 'baja' });
    expect(r.total).toBeNull();
  });

  it('la fecha del tiquete con el año dañado por la letra grande: el año de hoy, para revisar', () => {
    expect(leer('TIENDA DE PRUEBA\nZOZ26/ 12/71. 11:55\nTOTAL 10.800', { hoy: '2026-12-19' }).fecha)
      .toMatchObject({ valor: '2026-12-11', confianza: 'baja' });
    expect(leer('TIENDA DE PRUEBA\nZOZ6 7/12/71. 11:55\nTOTAL 10.800', { hoy: '2026-12-19' }).fecha)
      .toMatchObject({ valor: '2026-12-11' });
    // En enero, un tiquete del 28 de diciembre es del año anterior.
    expect(leer('TIENDA DE PRUEBA\nZOZ7/12/28 09:10\nTOTAL 10.800', { hoy: '2027-01-03' }).fecha)
      .toMatchObject({ valor: '2026-12-28' });
  });

  it('un día imposible sin hora al lado no se corrige', () => {
    expect(leer('TIENDA DE PRUEBA\n2026/12/71\nTOTAL 10.800').fecha).toBeNull();
  });

  it('notaría leída por trozos (2026-12-19): NOTARÍA y no el dueño; ni IVA de "Responsable de IVA", ni 172.000 entregados', () => {
    const r = leer([
      'NOTARÍA DECIMA',
      'MEDELLÍN',
      'FULANO PEREZ GOMEZ',
      'NIT, 13894355-7',
      'Resnonsable de IVA - :ct.Ec. 6710',
      '2026/12/71. 11:55',
      '1 REGNAC              10,800 +',
      'sxento ivar           10, 800 N',
      'TOTAL:            10, 800',
      'ENTREGADO:             172,000 E',
      'CAMBIO:                 1,200 £',
      'ZO 26/12/71 . 11',
    ].join('\n'), { hoy: '2026-12-19' });
    expect(r.establecimiento).toMatchObject({ valor: 'NOTARÍA DECIMA', confianza: 'media' });
    expect(r.nit).toMatchObject({ numero: '13894355' });
    expect(r.impuestos).toEqual([]);
    expect(r.entregado).toMatchObject({ valor: 12000 });
    expect(r.fecha).toMatchObject({ valor: '2026-12-11' });
  });

  it('la palabra del lugar a la que el lector le quitó una letra se devuelve', () => {
    expect(valor(leer('OTARÍA DÉCIMA\nTOTAL 10.800').establecimiento)).toBe('NOTARÍA DÉCIMA');
    expect(valor(leer('DROGUERA SAN JUAN\nTOTAL 10.800').establecimiento)).toBe('DROGUERÍA SAN JUAN');
    expect(valor(leer('PANADERIA LA ESPIGA\nTOTAL 10.800').establecimiento)).toBe('PANADERIA LA ESPIGA');
  });

  it('un impuesto que iguala el total no es impuesto', () => {
    expect(leer('TIENDA DE PRUEBA\nIVA 10.800\nTOTAL 10.800').impuestos).toEqual([]);
  });

  it('un solo € suelto no hace euros; con la palabra, sí', () => {
    expect(leer('TIENDA DE PRUEBA\nTOTAL 10.800\nCAMBIO 1.200 €').moneda).toBeNull();
    expect(leer('TIENDA DE PRUEBA\nTOTAL 10,80 EUR').moneda).toBe('EUR');
  });

  it('lo entregado menos el cambio confirma el total leído', () => {
    const r = leer(['TIENDA DE PRUEBA', 'TOTAL   10.800', 'ENTREGADO  20.000', 'CAMBIO  9.200'].join('\n'));
    expect(r.total).toMatchObject({ valor: 10800, confianza: 'alta' });
  });

  it('sin otra línea que lo respalde, la cuenta del efectivo no cambia el total', () => {
    const r = leer(['TIENDA DE PRUEBA', 'TOTAL   10.800', 'ENTREGADO  20.000', 'CAMBIO  9.000'].join('\n'));
    expect(r.total).toMatchObject({ valor: 10800, confianza: 'media' });
  });

  it('el NIT del lugar es el de arriba, no el del programa que imprimió la factura', () => {
    const r = leer([...RECIBO_CON_RESOLUCION.split('\n'), 'Facturacion por computador', 'Programa SA, NIT 800.111.222-3'].join('\n'));
    expect(r.nit).toMatchObject({ numero: '900123456' });
  });

  it('a una cuenta no se le propone la fecha de su expedición: se paga el día que se paga', () => {
    const p = propuestaDeGasto(leer(SERVICIOS_PDF, { fuente: 'pdf-texto' }), HOY);
    expect(p).toMatchObject({ monto: 458320, fecha: null, nota: 'EPM', categoria: 'Servicios públicos', revisarMonto: false });
  });
});

describe('comprobantes de transferencia', () => {
  it('app de celular: cuánto, para quién, a qué número y la referencia', () => {
    const r = leer(TRANSFERENCIA_APP);
    expect(r.tipo).toBe('comprobante');
    expect(r.total).toMatchObject({ valor: 120000, confianza: 'media' });
    expect(valor(r.destinatario)).toBe('JUAN PEREZ PRUEBA');
    expect(valor(r.cuentaDestino)).toBe('300 123 4567');
    expect(valor(r.referencia)).toBe('M1234567');
    expect(r.fecha).toMatchObject({ valor: '2026-12-15' });
    expect(valor(r.hora)).toBe('19:42');
    expect(r.establecimiento).toBeNull();
  });

  it('banco: valor enviado y no el costo; cuentas, banco, concepto y comprobante', () => {
    const r = leer(TRANSFERENCIA_BANCO);
    expect(r.tipo).toBe('comprobante');
    expect(valor(r.total)).toBe(250000);
    expect(valor(r.cuentaOrigen)).toBe('Ahorros *1234');
    expect(valor(r.cuentaDestino)).toBe('Ahorros *5678');
    expect(valor(r.banco)).toBe('Banco de Prueba');
    expect(valor(r.concepto)).toBe('Arriendo diciembre');
    expect(valor(r.numero)).toBe('0012345678');
    expect(valor(r.hora)).toBe('10:22');
  });
});

describe('sin inventar', () => {
  it('lee el total aunque el lector cambie ceros por letras', () => {
    const r = leer('TIENDA X\nT0TAL A PAGAR $33.1OO\nFecha 15/12/2026');
    expect(r.tipo).toBe('recibo');
    expect(r.total).toMatchObject({ valor: 33100, confianza: 'media' });
  });

  it('sin la palabra TOTAL propone el monto mayor, con confianza baja', () => {
    const r = leer('ALMACEN DE PRUEBA\nCAMISA $45.000\nPANTALON $80.000\n$125.000');
    expect(r.total).toMatchObject({ valor: 125000, confianza: 'baja' });
    expect(r.total.alternativas).toEqual([80000, 45000]);
  });

  it('lo que el texto no trae queda en null', () => {
    const r = leer('ALMACEN DE PRUEBA\nTOTAL $20.000');
    expect(r.fecha).toBeNull();
    expect(r.hora).toBeNull();
    expect(r.nit).toBeNull();
    expect(r.numero).toBeNull();
    expect(r.medioPago).toBeNull();
  });

  it('una fecha en el futuro queda para revisar', () => {
    expect(leer('TIENDA\nTOTAL $20.000\nFecha 15/12/2029').fecha).toMatchObject({ valor: '2029-12-15', confianza: 'baja' });
  });

  it('un texto vacío no es nada', () => {
    const r = leer('');
    expect(r.tipo).toBe('desconocido');
    expect(r.total).toBeNull();
  });

  it('un contrato o pagaré no se interpreta: ningún campo, ni el monto', () => {
    const r = leer('PAGARE No 123\nEl suscrito deudor se obliga a pagar al acreedor la suma de $5.000.000\nClausula primera');
    expect(r.tipo).toBe('contrato');
    expect(r.total).toBeNull();
    expect(r.fecha).toBeNull();
    expect(r.productos).toEqual([]);
  });
});

describe('QR de la factura electrónica', () => {
  const CUFE = 'a'.repeat(96);

  it('la dirección de la DIAN trae solo el CUFE', () => {
    expect(leerQrDian(`https://catalogo-vpfe.dian.gov.co/document/searchqr?documentkey=${CUFE}`))
      .toEqual({ cufe: CUFE, numero: null, fecha: null, hora: null, nit: null, total: null, iva: null });
  });

  it('con los campos, se leen número, fecha, NIT y total', () => {
    const qr = `NumFac: FE12345\nFecFac: 2026-12-15\nHorFac: 18:42:10-05:00\nNitFac: 900123456\nValIva: 5253.00\nValTolFac: 33100.00\nCUFE: ${CUFE}`;
    expect(leerQrDian(qr)).toEqual({ cufe: CUFE, numero: 'FE12345', fecha: '2026-12-15', hora: '18:42', nit: '900123456', total: 33100, iva: 5253 });
  });

  it('un QR que no es de factura no da nada', () => {
    expect(leerQrDian('https://example.org')).toBeNull();
    expect(leerQrDian(null)).toBeNull();
  });

  it('el total del QR manda; lo leído queda de alternativa', () => {
    const r = leer('TIENDA\nTOTAL $33.700', { qr: 'ValTolFac: 33100.00' });
    expect(r.total).toMatchObject({ valor: 33100, confianza: 'alta', alternativas: [33700] });
  });

  it('si el QR y lo leído coinciden, el total queda con confianza alta', () => {
    const r = leer('TIENDA\nTOTAL $33.100', { qr: `ValTolFac: 33100.00\nCUFE: ${CUFE}` });
    expect(r.total).toMatchObject({ valor: 33100, confianza: 'alta' });
    expect(r.cufe).toBe(CUFE);
  });
});

describe('cambiarDato(): lo que la persona escribe en la colilla manda', () => {
  const base = () => leer('TIENDA LA ESQUINA\nNIT 900.123.456-7\nFecha: 15/12/2026\nTOTAL $13.800');

  it('un monto escrito con puntos o sin ellos, con confianza alta y sin alternativas', () => {
    const r = cambiarDato(base(), 'total', '10.800');
    expect(r.total).toMatchObject({ valor: 10800, confianza: 'alta', alternativas: [] });
    expect(propuestaDeGasto(r, '2026-12-19')).toMatchObject({ monto: 10800, revisarMonto: false });
    expect(cambiarDato(base(), 'entregado', '12000').entregado.valor).toBe(12000);
  });

  it('el lugar, la fecha y el NIT', () => {
    const r = cambiarDato(base(), 'establecimiento', '  Cañaflecha ');
    expect(r.establecimiento).toMatchObject({ valor: 'Cañaflecha', confianza: 'alta' });
    expect(propuestaDeGasto(r, '2026-12-19').nota).toBe('Cañaflecha');
    expect(cambiarDato(base(), 'fecha', '2026-12-11').fecha.valor).toBe('2026-12-11');
    expect(cambiarDato(base(), 'nit', '13.894.355-2').nit).toMatchObject({ numero: '13894355', dv: '2', valido: true });
  });

  it('vacío borra el dato; lo que no se entiende no cambia nada', () => {
    expect(cambiarDato(base(), 'establecimiento', '').establecimiento).toBeNull();
    expect(cambiarDato(base(), 'total', 'abc')).toBeNull();
    expect(cambiarDato(base(), 'fecha', '15 dic')).toBeNull();
    expect(cambiarDato(base(), 'impuestos', 'x')).toBeNull();
    expect(cambiarDato(null, 'total', '1')).toBeNull();
  });
});

describe('propuestaDeGasto(): lo que el formulario de gasto recibe (LEC.4)', () => {
  const proponer = (texto, extra) => propuestaDeGasto(leer(texto, extra), HOY);

  it('un recibo: total, fecha, el lugar como nota y la categoría que el lugar nombra', () => {
    expect(proponer(SUPERMERCADO)).toEqual({
      monto: 33100, fecha: '2026-12-15', nota: 'SUPERMERCADO DE PRUEBA S.A.S', categoria: 'Mercado', revisarMonto: false,
      // LEC.7: entregó $50.000 en efectivo.
      cambio: 16900,
      // ADR 258 D3: lo que la factura del gasto muestra del recibo.
      // El NIT de prueba no cuadra con su dígito de verificación: no se muestra.
      // ADR 262: el negocio, arriba en la factura del gasto.
      compra: { negocio: 'SUPERMERCADO DE PRUEBA S.A.S', hora: '18:42', pagaste: 50000, factura: 'FE-12345' },
    });
    expect(proponer(DROGUERIA).categoria).toBe('Salud');
    expect(proponer(RESTAURANTE).categoria).toBe('Restaurantes');
    expect(proponer(ENERGIA).categoria).toBe('Servicios públicos');
  });

  it('ADR 258 D3: el NIT que cuadra con su dígito y el pago sin "efectivo" impreso, desde el cambio', () => {
    const recibo = SUPERMERCADO.replace('NIT 900.123.456-7', 'NIT 900.123.456-8').replace(/EFECTIVO .*\n/, '');
    expect(proponer(recibo).compra).toMatchObject({ nit: '900123456-8', pagaste: 50000 });
    expect(proponer('TOTAL $12.000').compra).toEqual({});
  });

  it('un total sin confirmar pide empezar por el monto', () => {
    expect(proponer(GASOLINA)).toMatchObject({ monto: 50000, categoria: 'Carro o moto', revisarMonto: true });
  });

  it('una transferencia: el concepto o para quién como nota, sin categoría', () => {
    expect(proponer(TRANSFERENCIA_BANCO)).toMatchObject({ nota: 'Arriendo diciembre', categoria: null });
    expect(proponer(TRANSFERENCIA_APP)).toMatchObject({ nota: 'Para JUAN PEREZ PRUEBA', categoria: null });
  });

  it('un lugar sin palabra conocida no inventa categoría', () => {
    expect(proponer('TIENDA LA ESQUINA S.A.S\nTOTAL $12.000').categoria).toBeNull();
  });

  it('sin fecha segura no manda fecha: una futura se deja fuera', () => {
    expect(proponer('TOTAL $12.000\nFecha: 20/12/2026').fecha).toBeNull();
  });

  it('sin total, en un contrato o en dólares no hay propuesta', () => {
    expect(proponer('Transferencia exitosa\nPara\nANA PRUEBA')).toBeNull();
    expect(proponer('PAGARE\nEl suscrito deudor\nacreedor\nVALOR $5.000.000')).toBeNull();
    expect(proponer('TIENDA S.A.S\nTOTAL USD 20.00')).toBeNull();
    expect(propuestaDeGasto(null)).toBeNull();
  });

  it('una nota larga se corta a 60 letras', () => {
    expect(proponer(`${'SUPERMERCADO '.repeat(8)}S.A.S\nTOTAL $1.000`).nota.length).toBeLessThanOrEqual(60);
  });
});
