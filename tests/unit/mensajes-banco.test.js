/**
 * mensajes-banco.test.js - los pagos que avisa tu banco (MEJ.4, ADR 231).
 *
 * Cubre:
 * - interpretarMensaje(): las plantillas comunes de los bancos (compra,
 *   pago, transferencia, retiro, dinero que entra), el saldo que no es el
 *   pago, el pago rechazado, otra moneda y un mensaje sin monto.
 * - Dónde termina el comercio en cualquier banco: el cierre ("¿Dudas?
 *   Llama"), la pasarela antes del asterisco y la ciudad al final.
 * - cuentaDelMensaje(): la única cuenta del banco que escribe.
 * - El pago de la tarjeta de crédito, que no es una compra con ella (BUG-055).
 * - categoriaDelComercio(): la que la persona ya usó gana a la lista.
 * - propuestaDeIngreso() y gastoYaAnotado() (D5).
 * - htmlPegarMensaje() y htmlResultadoMensaje(): destinos según el sentido.
 * - El camino entero sin navegador: pegar, leer y abrir el gasto o el
 *   ingreso con todo puesto, sin guardar nada.
 * - "Compartir con Finko" (D3): el `share_target` del manifest y la acción
 *   de arranque que toma `fk_texto`, lo borra de la dirección y abre la hoja.
 *
 * Los mensajes son sintéticos: los escribe la prueba, con la forma de los
 * que mandan los bancos.
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect, vi, beforeAll, beforeEach, afterAll } from 'vitest';
import {
  interpretarMensaje, categoriaDelComercio, propuestaDeIngreso, gastoYaAnotado, cuentaDelMensaje,
} from '../../modules/dominio/documentos/mensajes.js';
import { propuestaDeGasto } from '../../modules/dominio/documentos/logic.js';
import { htmlPegarMensaje, htmlResultadoMensaje, htmlInicioEscaner } from '../../modules/dominio/documentos/view.js';
import { S, createInitialState } from '../../modules/core/state.js';
import { guardar } from '../../modules/infra/crud.js';
import { initAcciones, dispatch } from '../../modules/ui/actions.js';
import { initGastos } from '../../modules/dominio/gastos/index.js';
import { initAccionesIngresos } from '../../modules/dominio/tesoreria/acciones/ingresos.js';
import { initDocumentos, abrirMensajeCompartido } from '../../modules/dominio/documentos/index.js';
import {
  mensajeCompartido, tomarAccionDeArranque, ejecutarAccionDeArranque, ACCION_MENSAJE_COMPARTIDO,
} from '../../modules/ui/accion-arranque.js';

const HOY = '2026-12-17';
const leer = texto => interpretarMensaje({ texto, hoy: HOY });
const div = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };

describe('interpretarMensaje(): lo que sale', () => {
  it('compra con tarjeta de crédito: monto, comercio, fecha, banco y medio', () => {
    const i = leer('Bancolombia le informa Compra por $45.900,00 en EXITO COLOMBIA 15:32. 17/12/2026 T.Cred *1234. Inquietudes al 6045109095/018000931987.');
    expect(i).toMatchObject({ tipo: 'recibo', sentido: 'sale', aviso: null });
    expect(i.total).toMatchObject({ valor: 45900, confianza: 'alta', alternativas: [] });
    expect(i.establecimiento.valor).toBe('Exito Colombia');
    expect(i.fecha.valor).toBe('2026-12-17');
    expect(i.hora.valor).toBe('15:32');
    expect(i.banco.valor).toBe('Bancolombia');
    expect(i.medioPago.valor).toBe('tarjeta-credito');
  });

  it('"Compraste ... con tu T.Deb": el comercio termina antes de "con"', () => {
    const i = leer('Bancolombia: Compraste $45.900,00 en EXITO con tu T.Deb *1234, el 17/12/2026 a las 15:32. Si tienes dudas, llamanos.');
    expect(i.establecimiento.valor).toBe('Exito');
    expect(i.medioPago.valor).toBe('tarjeta-debito');
  });

  it('una billetera: Nequi como medio de pago y sin fecha (la pone el formulario)', () => {
    const i = leer('Nequi: Pagaste $12.000 en TIENDA D1 SAS.');
    expect(i).toMatchObject({ tipo: 'recibo', sentido: 'sale', fecha: null });
    expect(i.medioPago.valor).toBe('nequi');
    expect(i.establecimiento.valor).toBe('Tienda D1 Sas');
  });

  it('fecha con año de dos cifras y el comercio antes de una coma', () => {
    const i = leer('Davivienda: Compra aprobada por $45.900 en EXITO, tarjeta terminada en 1234, 17/12/26 15:32');
    expect(i.fecha.valor).toBe('2026-12-17');
    expect(i.establecimiento.valor).toBe('Exito');
    expect(i.banco.valor).toBe('Davivienda');
  });

  it('un pago "a" una empresa es como una compra "en" ella', () => {
    const i = leer('Bancolombia: Pagaste $120.000 a EPM por PSE desde tu cuenta *1234 el 16/12/2026.');
    expect(i).toMatchObject({ tipo: 'recibo', sentido: 'sale' });
    expect(i.establecimiento.valor).toBe('EPM'); // ADR 255: el nombre de la empresa, como lo escribe ella.
    expect(i.medioPago.valor).toBe('pse');
  });

  it('el saldo que queda no es el pago', () => {
    const i = leer('Compraste $45.900 en EXITO. Saldo disponible $1.234.567');
    expect(i.total.valor).toBe(45900);
    expect(i.total.alternativas).toEqual([]);
  });

  it('una transferencia: para quién o a qué cuenta', () => {
    const persona = leer('Enviaste $20.000 a JUAN PEREZ desde tu Nequi.');
    expect(persona).toMatchObject({ tipo: 'comprobante', sentido: 'sale' });
    expect(persona.destinatario.valor).toBe('Juan Perez');
    const cuenta = leer('Bancolombia: Transferiste $50.000 desde tu cuenta *1234 a la cuenta *5678 el 17/12/2026 a las 10:12.');
    expect(cuenta.destinatario).toBeNull();
    expect(cuenta.cuentaDestino.valor).toBe('Cuenta *5678');
  });

  it('un retiro se nombra como tal', () => {
    const i = leer('Bancolombia: Retiraste $200.000 en cajero de tu cuenta *1234 el 17/12/2026.');
    expect(i.tipo).toBe('comprobante');
    expect(i.concepto.valor).toBe('Retiro de efectivo');
    expect(i.retiro).toBe(true);
    for (const otro of ['Nequi: Sacaste $50.000 de un cajero', 'Bancolombia le informa retiro por $200.000 en CAJERO ATM']) {
      expect(leer(otro), otro).toMatchObject({ retiro: true, sentido: 'sale' });
    }
  });

  it('una compra en El Retiro es una compra', () => {
    for (const texto of ['Bancolombia: Compraste $85.000 en CC EL RETIRO con tu T.Deb *1234', 'Pagaste $30.000 en PANADERIA EL RETIRO', 'Transferiste $20.000 a EL RETIRO SAS']) {
      expect(leer(texto), texto).not.toHaveProperty('retiro');
    }
  });
});

describe('interpretarMensaje(): lo que entra y lo que no es un pago', () => {
  it('dinero que llegó: sentido "entra" y de quién', () => {
    const i = leer('Recibiste $50.000 de MARIA LOPEZ en tu Nequi.');
    expect(i).toMatchObject({ tipo: 'comprobante', sentido: 'entra' });
    expect(i.cuentaOrigen.valor).toBe('Maria Lopez');
  });

  it('"pago de nómina" entra, aunque diga "pago"', () => {
    const i = leer('Bancolombia: Recibiste un pago de nomina por $2.500.000 en tu cuenta *1234 el 15/12/2026.');
    expect(i.sentido).toBe('entra');
    expect(i.total.valor).toBe(2_500_000);
    expect(i.concepto.valor).toBe('Pago de nómina');
  });

  it('un pago rechazado no trae nada que anotar', () => {
    const i = leer('Davivienda: Tu compra por $80.000 en FALABELLA fue rechazada por fondos insuficientes.');
    expect(i).toMatchObject({ aviso: 'rechazado', total: null });
    expect(propuestaDeGasto(i, HOY)).toBeNull();
  });

  it('otra moneda: se lee, pero no se propone un gasto en pesos', () => {
    const i = leer('BBVA: Compra por USD 12,99 en AMAZON con tarjeta *1234');
    expect(i.moneda).toBe('USD');
    expect(propuestaDeGasto(i, HOY)).toBeNull();
  });

  it('sin monto: tipo desconocido; vacío: nada', () => {
    expect(leer('Tu clave dinamica es 123456')).toMatchObject({ tipo: 'desconocido', total: null });
    expect(leer('   ')).toMatchObject({ tipo: 'desconocido', total: null, sentido: null });
  });

  it('una fecha futura se duda y el gasto no la toma', () => {
    const i = leer('Compraste $10.000 en EXITO el 20/12/2026');
    expect(i.fecha.confianza).toBe('baja');
    expect(propuestaDeGasto(i, HOY).fecha).toBeNull();
  });
});

describe('interpretarMensaje(): el pago de la tarjeta de crédito (BUG-055)', () => {
  const CUENTAS = [{ id: 'b', banco: 'Bancolombia' }, { id: 'n', banco: 'Nubank' }];
  const leer = texto => interpretarMensaje({ texto, hoy: '2026-12-24' });

  it.each([
    ['Bancolombia le informa pago de Tarjeta de Credito por $250.000 desde cta *5678. 23/12/2026 09:12. Inquietudes al 018000931987.', '', 'b'],
    ['Bancolombia: Pagaste $250.000 a NU TARJETA DE CREDITO desde tu cuenta *5678 el 23/12/2026 a las 09:12.', 'Nubank', 'b'],
    ['Bancolombia: Transferiste $250.000 a BANCO FALABELLA TARJETA DE CREDITO desde tu cuenta *5678', 'Banco Falabella', 'b'],
    ['Nequi: Pagaste $250.000 de tu tarjeta de credito Davivienda', 'Davivienda', null],
    ['Banco de Bogota: pago del minimo de tu T.Cred *1234 por $250.000 desde tu cuenta *55', '', null],
    // Escribe quien lo recibió: no se sabe de qué cuenta salió.
    ['Nu: Recibimos el pago de tu tarjeta de crédito por $250.000. ¡Gracias!', 'Nubank', null],
  ])('%s', (texto, banco, cuenta) => {
    const i = leer(texto);
    expect(i.pagaTarjeta).toMatchObject({ banco });
    expect(i.total.valor).toBe(250000);
    expect(i.establecimiento.valor).toBe(banco ? `Tarjeta ${banco}` : 'Tarjeta de crédito');
    expect(cuentaDelMensaje(i, CUENTAS)).toBe(cuenta);
  });

  it.each([
    'Bancolombia: Compraste $45.900 en EXITO COLOMBIA con tu T.Cred *1234 el 23/12/2026',
    'Davivienda: Pago por $45.900 en NETFLIX con tu tarjeta de credito *1234',
    'Davivienda: Pagaste $45.900 a RAPPI con tarjeta de credito *1234',
    'Davivienda: Pago de NETFLIX tarjeta de credito *1234 por $45.900',
    'Bancolombia: Avance de tu tarjeta de credito por $300.000',
    'Bancolombia: El pago de tu tarjeta de credito por $250.000 vence el 05/01/2027',
    'Bancolombia: Tu pago de tarjeta de credito por $250.000 fue rechazado',
    'Bancolombia: Pagaste $95.000 a EPM desde tu cuenta *5678',
  ])('no lo es: %s', (texto) => { expect(leer(texto).pagaTarjeta).toBeNull(); });
});

describe('categoriaDelComercio()', () => {
  it('la que ya usaste con ese comercio gana; si no, la de la lista; si no, ninguna', () => {
    const gastos = [
      { nota: 'Exito', categoria: 'Hogar', fecha: '2026-11-01' },
      { nota: 'EXITO', categoria: 'Mercado', fecha: '2026-12-01' },
    ];
    expect(categoriaDelComercio('Exito', gastos)).toBe('Mercado');
    expect(categoriaDelComercio('Exito', [])).toBe('Mercado');
    expect(categoriaDelComercio('Terpel Las Palmas', [])).toBe('Carro o moto');
    expect(categoriaDelComercio('Tienda de Don Jose', [])).toBeNull();
    expect(categoriaDelComercio('', gastos)).toBeNull();
  });
});

describe('propuestaDeIngreso() y gastoYaAnotado()', () => {
  it('ingreso: monto, fecha y de quién; solo si el dinero entró', () => {
    expect(propuestaDeIngreso(leer('Recibiste $50.000 de MARIA LOPEZ el 16/12/2026'), HOY))
      .toEqual({ monto: 50000, fecha: '2026-12-16', nota: 'De Maria Lopez' });
    expect(propuestaDeIngreso(leer('Bancolombia: Recibiste un pago de nomina por $2.500.000'), HOY).nota).toBe('Pago de nómina');
    expect(propuestaDeIngreso(leer('Compraste $10.000 en EXITO'), HOY)).toBeNull();
  });

  it('un gasto igual el mismo día o el anterior se avisa', () => {
    const gastos = [{ monto: 45900, fecha: '2026-12-16' }, { monto: 10000, fecha: '2026-12-10' }];
    expect(gastoYaAnotado({ monto: 45900, fecha: '2026-12-17' }, gastos, HOY)).toEqual({ monto: 45900, fecha: '2026-12-16' });
    expect(gastoYaAnotado({ monto: 45900, fecha: null }, gastos, HOY)).toEqual({ monto: 45900, fecha: '2026-12-16' });
    expect(gastoYaAnotado({ monto: 10000, fecha: '2026-12-17' }, gastos, HOY)).toBeNull();
    expect(gastoYaAnotado(null, gastos, HOY)).toBeNull();
  });
});

describe('la hoja: pegar y el resultado del mensaje', () => {
  it('el inicio del escáner es solo para recibos: pegar un mensaje tiene su propia entrada', () => {
    expect(div(htmlInicioEscaner({ descargado: true })).querySelector('[data-action="escanear-pegar"]')).toBeNull();
  });

  it('pegar: el recuadro, "Pegar lo que copiaste" solo si se puede, y el aviso', () => {
    const sin = div(htmlPegarMensaje({ texto: '<b>hola</b>' }));
    expect(sin.querySelector('#escaner-mensaje').value).toBe('<b>hola</b>');
    expect(sin.querySelector('[data-action="escanear-pegar-copiado"]')).toBeNull();
    const con = div(htmlPegarMensaje({ portapapeles: true, aviso: 'No hay nada copiado.' }));
    expect(con.querySelector('[data-action="escanear-pegar-copiado"]')).not.toBeNull();
    expect(con.querySelector('[data-escaner-aviso-pegar]').textContent).toBe('No hay nada copiado.');
  });

  it('si salió dinero: gasto, fijo y deuda, con lo que dice el mensaje', () => {
    const texto = 'Bancolombia: Compraste $45.900 en EXITO el 17/12/2026';
    const interpretacion = leer(texto);
    const propuesta = { ...propuestaDeGasto(interpretacion, HOY), categoria: 'Mercado' };
    const d = div(htmlResultadoMensaje({ texto, interpretacion, propuesta, deudas: 1, fijos: 1 }));
    expect(d.querySelector('[data-target-action="nuevo-gasto"]').dataset).toMatchObject({ monto: '45900', fecha: '2026-12-17', nota: 'Exito', categoria: 'Mercado' });
    expect(d.querySelector('[data-action="escanear-elegir-fijo"]')).not.toBeNull();
    expect(d.querySelector('[data-action="escanear-elegir-deuda"]')).not.toBeNull();
    expect(d.querySelector('[data-target-action="nuevo-ingreso-puntual"]')).toBeNull();
    expect(d.querySelector('.escaner__total-valor').textContent).toBe('$45.900');
    expect(d.querySelector('details').open).toBe(false);
  });

  it('si fue un retiro: solo "Anotar como retiro", con su cuenta y su fecha (BUG-051)', () => {
    const texto = 'Bancolombia: Retiraste $200.000 en cajero de tu cuenta *1234 el 17/12/2026.';
    const interpretacion = leer(texto);
    const propuesta = { ...propuestaDeGasto(interpretacion, HOY), cuentaId: 'b' };
    const d = div(htmlResultadoMensaje({ texto, interpretacion, propuesta, deudas: 1, fijos: 1 }));
    expect(d.querySelector('[data-target-action="abrir-retiro"]').dataset).toMatchObject({ monto: '200000', fecha: '2026-12-17', origenId: 'b' });
    expect(d.querySelector('[data-target-action="nuevo-gasto"]')).toBeNull();
    expect(d.querySelector('[data-action="escanear-elegir-fijo"], [data-action="escanear-elegir-deuda"]')).toBeNull();
  });

  it('si entró dinero: solo "Anotar como ingreso"', () => {
    const texto = 'Recibiste $50.000 de MARIA LOPEZ';
    const interpretacion = leer(texto);
    const d = div(htmlResultadoMensaje({ texto, interpretacion, ingreso: propuestaDeIngreso(interpretacion, HOY), deudas: 1, fijos: 1 }));
    expect(d.textContent).toContain('Te llegó dinero');
    expect(d.querySelector('[data-target-action="nuevo-ingreso-puntual"]').dataset).toMatchObject({ monto: '50000', nota: 'De Maria Lopez' });
    expect(d.querySelector('[data-target-action="nuevo-gasto"]')).toBeNull();
    expect(d.querySelector('[data-action="escanear-elegir-deuda"]')).toBeNull();
  });

  it('rechazado o sin monto: lo dice, sin destinos, con el mensaje a la vista y "Pegar otro mensaje"', () => {
    const r = div(htmlResultadoMensaje({ texto: 'compra rechazada', interpretacion: leer('Tu compra por $80.000 fue rechazada') }));
    expect(r.textContent).toContain('el pago no se hizo');
    expect(r.querySelector('[data-target-action]')).toBeNull();
    const n = div(htmlResultadoMensaje({ texto: 'hola', interpretacion: leer('hola') }));
    expect(n.textContent).toContain('No encontré un pago');
    expect(n.querySelector('details').open).toBe(true);
    expect(n.querySelector('[data-action="escanear-pegar"]')).not.toBeNull();
  });

  it('un gasto igual ya anotado se avisa, y deja seguir', () => {
    const texto = 'Compraste $45.900 en EXITO';
    const interpretacion = leer(texto);
    const d = div(htmlResultadoMensaje({ texto, interpretacion, propuesta: propuestaDeGasto(interpretacion, HOY), repetido: { monto: 45900, fecha: '2026-12-16' } }));
    expect(d.querySelector('.escaner__avisos').textContent).toContain('Ya anotaste un gasto de $45.900');
    expect(d.querySelector('[data-target-action="nuevo-gasto"]')).not.toBeNull();
  });
});

describe('el comercio en el mensaje de cualquier banco', () => {
  it('Banco de Bogotá: el comercio va al final, antes de "¿Dudas? Llama a la Servilinea"', () => {
    const i = leer('Banco de Bogota: Tu compra por 81,125 fue aprobada con Tarjeta Débito 9294 el 01/12/26 08:55:07 en AMAZON COM BOGOTA ¿Dudas? Llama a la Servilinea ...');
    expect(i).toMatchObject({ tipo: 'recibo', sentido: 'sale' });
    expect(i.total.valor).toBe(81125);
    expect(i.establecimiento.valor).toBe('Amazon.com');
    expect(i.fecha.valor).toBe('2026-12-01');
    expect(i.hora.valor).toBe('08:55');
    expect(i.medioPago.valor).toBe('tarjeta-debito');
    expect(i.banco.valor).toBe('Banco de Bogotá');
  });

  it.each([
    ['Davivienda: Compra aprobada por $32.000 en PAYU*NETFLIX el 10/12/2026 con tarjeta *4455.', 'Netflix'],
    ['BBVA: Realizaste una compra en el comercio RAPPI*RESTAURANTES MEDELLIN por $54.300 con tu tarjeta terminada en 1234.', 'Rappi Restaurantes'],
    ['Banco de Occidente: Compra por $81.125 en MERCADOPAGO*TIENDAXYZ BOGOTA D.C. el 02/12/2026. Mas info en la app', 'Tiendaxyz'],
    ['AV Villas: compra aprobada en DLO*DIDI por $9.800 el 03/12/2026 11:20', 'Didi'],
    ['Scotiabank Colpatria: Compra en CINE COLOMBIA CALI por $28.000. Si no la reconoces llama al 018000', 'Cine Colombia'],
    ['Banco Popular: Compra por $15.000 en OXXO ha sido aprobada.', 'Oxxo'],
    ['Banco de Bogota: Tu compra por 120,000 fue aprobada con Tarjeta Credito 1111 el 05/12/26 19:01:00 en FALABELLA ¿Dudas? Llama a la Servilinea', 'Falabella'],
    ['Lulo Bank: Compraste $40.000 en BOGOTA BEER COMPANY. Info en la app', 'Bogota Beer Company'],
  ])('%s', (texto, comercio) => {
    expect(leer(texto).establecimiento?.valor).toBe(comercio);
  });

  it('una ciudad sola no se quita: es el nombre', () => {
    expect(leer('Nequi: Pagaste $8.000 en MEDELLIN.').establecimiento.valor).toBe('Medellin');
  });
});

describe('ADR 255: el mensaje de cualquier empresa, no solo del banco', () => {
  it('Claro, EPM y Tigo: la empresa que lo manda es quien cobra', () => {
    const lee = (texto) => interpretarMensaje({ texto, hoy: '2026-12-21' });
    expect(lee('Claro: Tu factura de diciembre por $85.900 vence el 20/12/2026. Paga en claro.com.co'))
      .toMatchObject({ total: { valor: 85_900 }, establecimiento: { valor: 'Claro' }, marcaId: 'claro' });
    expect(lee('EPM te informa: el valor de tu factura es $187.450, fecha limite de pago 15/01/2027'))
      .toMatchObject({ total: { valor: 187_450 }, establecimiento: { valor: 'EPM' }, marcaId: 'epm' });
    expect(lee('Tigo: recibimos tu pago por $65.000. Gracias'))
      .toMatchObject({ total: { valor: 65_000 }, establecimiento: { valor: 'Tigo' }, marcaId: 'tigo' });
  });

  it('el mensaje del banco sigue diciendo el comercio, no una empresa de servicios', () => {
    const i = interpretarMensaje({ texto: 'Bancolombia: Compraste $45.000 en EXITO con tu T.Deb *1234 el 20/12/2026 a las 10:31', hoy: '2026-12-21' });
    expect(i.establecimiento.valor).toBe('Exito');
    expect(i.marcaId).toBeNull();
  });

  it('la hoja no habla solo del banco', () => {
    expect(htmlPegarMensaje()).toContain('de tu banco, Claro, EPM u otra empresa');
    expect(htmlInicioEscaner({}) ?? '').not.toContain('mensaje del banco');
  });
});

describe('cuentaDelMensaje(): de qué cuenta salió el dinero', () => {
  const BOGOTA = { id: 'bb', banco: 'Banco de Bogotá', activa: true };
  const BC = { id: 'bc', banco: 'Bancolombia', activa: true };
  const compra = leer('Banco de Bogota: Tu compra por 81,125 fue aprobada con Tarjeta Débito 9294 el 01/12/26 08:55:07 en AMAZON COM BOGOTA');

  it('la única cuenta activa del banco que escribe', () => {
    expect(cuentaDelMensaje(compra, [BC, BOGOTA])).toBe('bb');
    expect(cuentaDelMensaje(compra, [BC, BOGOTA, { id: 'vieja', banco: 'Banco de Bogotá', activa: false }])).toBe('bb');
  });

  it('con dos cuentas de ese banco, sin cuenta de ese banco o con tarjeta de crédito, la elige la persona', () => {
    expect(cuentaDelMensaje(compra, [BOGOTA, { id: 'bb2', banco: 'Banco de Bogotá', activa: true }])).toBeNull();
    expect(cuentaDelMensaje(compra, [BC])).toBeNull();
    expect(cuentaDelMensaje(leer('Bancolombia le informa Compra por $45.900 en EXITO T.Cred *1234.'), [BC])).toBeNull();
    expect(cuentaDelMensaje(leer('Compraste $45.900 en EXITO'), [BC])).toBeNull();
    expect(cuentaDelMensaje(null, [BC])).toBeNull();
  });
});

describe('el camino entero: del mensaje al formulario, sin guardar nada', () => {
  const HTML = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
  const tocar = el => dispatch(el, new Event('click', { cancelable: true }));
  let zonaOriginal;

  function montarModales(ids) {
    const cuerpo = HTML.match(/<body[^>]*>([\s\S]*)<\/body>/i)[1].replace(/<script[\s\S]*?<\/script>/gi, '');
    const tmp = document.createElement('div');
    tmp.innerHTML = cuerpo;
    document.body.innerHTML = `<div class="app-shell"></div>${ids.map(id => tmp.querySelector(`#${id}`).outerHTML).join('')}`;
  }

  beforeAll(() => {
    zonaOriginal = process.env.TZ;
    process.env.TZ = 'America/Bogota';
    vi.useFakeTimers({ toFake: ['Date'] });
    montarModales(['modal-escaner', 'modal-gasto', 'modal-ingreso-puntual']);
    location.hash = '#mej-4';
    initAcciones();
    initGastos();
    initAccionesIngresos();
    initDocumentos();
  });

  afterAll(() => {
    vi.useRealTimers();
    if (zonaOriginal === undefined) delete process.env.TZ;
    else process.env.TZ = zonaOriginal;
  });

  beforeEach(() => {
    Object.assign(S, createInitialState());
    S.onboarded = true;
    vi.setSystemTime(new Date(2026, 11, 17, 10, 0, 0));
    guardar('cuentas', { id: 'bc', nombre: 'Ahorros', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 1_000_000, activa: true });
  });

  it('"Pegar un mensaje del banco" abre la hoja en "pegar"; leer abre el gasto con monto, nota y categoría', async () => {
    const boton = document.createElement('button');
    boton.dataset.action = 'mensaje-abrir';
    tocar(boton);
    const hoja = document.getElementById('modal-escaner');
    expect(hoja.hasAttribute('data-open')).toBe(true);
    expect(document.getElementById('modal-escaner-title').textContent).toBe('Un mensaje que te llegó');
    hoja.querySelector('#escaner-mensaje').value = 'Bancolombia: Compraste $45.900 en EXITO el 16/12/2026';
    hoja.querySelector('[data-escaner-form-mensaje]').dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    await vi.waitFor(() => expect(hoja.querySelector('[data-target-action="nuevo-gasto"]')).not.toBeNull());
    tocar(hoja.querySelector('[data-target-action="nuevo-gasto"]'));
    const form = document.getElementById('form-gasto');
    expect(form.querySelector('[name="monto"]').value).toBe('45.900');
    expect(form.querySelector('[name="nota"]').value).toBe('Exito');
    expect(form.querySelector('input[name="categoria"]:checked').value).toBe('Mercado');
    expect(form.querySelector('#gasto-fecha').value).toBe('2026-12-16');
    expect(S.gastos).toHaveLength(0);
  });

  it('el gasto sale de la cuenta del banco que escribe, aunque otra tenga más saldo', async () => {
    guardar('cuentas', { id: 'bb', nombre: 'Nómina', banco: 'Banco de Bogotá', tipo: 'Ahorros', saldo: 200_000, activa: true });
    abrirMensajeCompartido('Banco de Bogota: Tu compra por 81,125 fue aprobada con Tarjeta Débito 9294 el 01/12/26 08:55:07 en AMAZON COM BOGOTA ¿Dudas? Llama a la Servilinea');
    const hoja = document.getElementById('modal-escaner');
    // La hoja puede traer aún el resultado de la prueba anterior: se espera el de este mensaje.
    await vi.waitFor(() => expect(hoja.querySelector('[data-target-action="nuevo-gasto"]')?.dataset.nota).toBe('Amazon.com'));
    expect(hoja.querySelector('[data-target-action="nuevo-gasto"]').dataset.cuentaId).toBe('bb');
    tocar(hoja.querySelector('[data-target-action="nuevo-gasto"]'));
    const form = document.getElementById('form-gasto');
    expect(form.querySelector('[name="nota"]').value).toBe('Amazon.com');
    // happy-dom lee `:checked` del atributo; la propiedad es la que vale.
    expect([...form.querySelectorAll('input[name="cuentaId"]')].filter(r => r.checked).map(r => r.value)).toEqual(['bb']);
    expect(S.gastos).toHaveLength(0);
  });

  it('un mensaje compartido que dice que te llegó dinero abre el ingreso con monto, fecha y de quién', async () => {
    abrirMensajeCompartido('Nequi: Recibiste $50.000 de MARIA LOPEZ el 16/12/2026');
    const hoja = document.getElementById('modal-escaner');
    await vi.waitFor(() => expect(hoja.querySelector('[data-target-action="nuevo-ingreso-puntual"]')).not.toBeNull());
    tocar(hoja.querySelector('[data-target-action="nuevo-ingreso-puntual"]'));
    const form = document.getElementById('form-ingreso-puntual');
    expect(form.querySelector('[name="monto"]').value).toBe('50.000');
    expect(form.querySelector('[name="descripcion"]').value).toBe('De Maria Lopez');
    expect(form.querySelector('[name="fecha"]').value).toBe('2026-12-16');
    expect(S.ingresosPuntuales ?? []).toHaveLength(0);
  });

  it('el ingreso entra a la cuenta del banco que escribe', async () => {
    guardar('cuentas', { id: 'nq', nombre: 'Nequi', banco: 'Nequi', tipo: 'Ahorros', saldo: 10_000, activa: true });
    abrirMensajeCompartido('Nequi: Recibiste $50.000 de MARIA LOPEZ el 16/12/2026');
    const hoja = document.getElementById('modal-escaner');
    await vi.waitFor(() => expect(hoja.querySelector('[data-target-action="nuevo-ingreso-puntual"]')?.dataset.cuentaId).toBe('nq'));
    tocar(hoja.querySelector('[data-target-action="nuevo-ingreso-puntual"]'));
    const form = document.getElementById('form-ingreso-puntual');
    expect([...form.querySelectorAll('input[name="cuentaId"]')].filter(r => r.checked).map(r => r.value)).toEqual(['nq']);
  });

  it('pegar vacío pide el mensaje; un gasto igual ya anotado se avisa', async () => {
    const hoja = document.getElementById('modal-escaner');
    const boton = document.createElement('button');
    boton.dataset.action = 'mensaje-abrir';
    tocar(boton);
    hoja.querySelector('[data-escaner-form-mensaje]').dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    await vi.waitFor(() => expect(hoja.querySelector('[data-escaner-aviso-pegar]')?.textContent).toContain('Pega el mensaje'));
    S.gastos.push({ id: 'g1', monto: 45900, fecha: '2026-12-17', categoria: 'Mercado', nota: 'Exito' });
    hoja.querySelector('#escaner-mensaje').value = 'Compraste $45.900 en EXITO';
    hoja.querySelector('[data-escaner-form-mensaje]').dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    await vi.waitFor(() => expect(hoja.querySelector('.escaner__avisos')?.textContent).toContain('Ya anotaste'));
  });
});

describe('"Compartir con Finko" (ADR 231 D3)', () => {
  it('el manifest recibe lo compartido por GET en fk_titulo, fk_texto y fk_url', () => {
    const manifest = JSON.parse(readFileSync(resolve(process.cwd(), 'manifest.json'), 'utf8'));
    expect(manifest.share_target).toEqual({
      action: '/', method: 'GET', params: { title: 'fk_titulo', text: 'fk_texto', url: 'fk_url' },
    });
  });

  it('mensajeCompartido(): título, texto y enlace sin repetir; nada si no viene', () => {
    expect(mensajeCompartido('?fk_texto=Compraste%20%2445.900')).toBe('Compraste $45.900');
    expect(mensajeCompartido('?fk_titulo=Bancolombia&fk_texto=Compraste%20%2410&fk_url=')).toBe('Bancolombia\nCompraste $10');
    expect(mensajeCompartido('?fk_titulo=Hola&fk_texto=Hola')).toBe('Hola');
    expect(mensajeCompartido('?accion=nuevo-gasto')).toBeNull();
    expect(mensajeCompartido('')).toBeNull();
  });

  it('al arrancar se toma, se borra de la dirección y abre la hoja con el mensaje', async () => {
    Object.assign(S, createInitialState());
    S.onboarded = true;
    history.replaceState(null, '', '/?fk_texto=Compraste%20%2412.000%20en%20EXITO&otro=1#dash');
    expect(tomarAccionDeArranque()).toBe(ACCION_MENSAJE_COMPARTIDO);
    expect(location.search).toBe('?otro=1');
    expect(location.hash).toBe('#dash');
    expect(ejecutarAccionDeArranque(ACCION_MENSAJE_COMPARTIDO)).toBe(true);
    const hoja = document.getElementById('modal-escaner');
    await vi.waitFor(() => expect(hoja.querySelector('.escaner__total-valor')?.textContent).toBe('$12.000'));
    // Ya usado: no se repite.
    expect(ejecutarAccionDeArranque(ACCION_MENSAJE_COMPARTIDO)).toBe(false);
  });

  it('antes del onboarding no abre nada', () => {
    Object.assign(S, createInitialState());
    S.onboarded = false;
    history.replaceState(null, '', '/?fk_texto=Compraste%20%2412.000');
    expect(tomarAccionDeArranque()).toBe(ACCION_MENSAJE_COMPARTIDO);
    expect(ejecutarAccionDeArranque(ACCION_MENSAJE_COMPARTIDO)).toBe(false);
  });
});
