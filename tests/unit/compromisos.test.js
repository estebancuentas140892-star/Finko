import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  compromisosActivos,
  calcularCompromisoMensual,
  calcularTotalCompromisos,
  resumenDeudas,
  proximoVencimiento,
  urgencia,
  compromisosProximos,
  nivelAlertaMora,
  validarCompromiso, datosDeFormaPago, avisoTasaAlta, avisoTasaBaja,
  normalizarCompromiso,
  normalizarDatosPago,
  erroresDatosPago,
  esDebitoAutomatico,
  filtrarDeudasPagables,
  simularPagoDeuda,
  simularEstrategiaPago,
  simularRenegociacion,
  simularConsolidacion,
  repartirExtraEnCuotas,
  compararEstrategias,
  recomendarEstrategia,
  recomendarPalanca,
  detectarFijosSinPagarEsteMes,
  detectarDeudasDurmiendo,
  detectarVencidosCompletos,
  vencidosSinPagar,
  agruparPorDiasRestantes,
  sumarMontos,
  aplicarAbonoASaldo,
  revertirAbonoDeSaldo,
  ajustarMontoAbono,
  consecuenciaDeAbono,
  validarAbono,
  deltasSaldoCompromisoPorEdicionGasto,
  detectarDeudaCreciente,
  calcularAbonosDelMes,
  fechaUltimoAbono,
  estadoPagoMes,
  TIPOS_COMPROMISO,
  LABEL_TIPO,
  ICONO_TIPO,
  avanceDeDeuda,
} from '../../modules/dominio/compromisos/logic.js';
import { renderFormAbono, renderFormDeuda, renderFormGastoFijo, textoBannerGastoFijo, textoSePagaFijo, htmlFacturaQuienFijo, textoFrecuenciaGastoFijo, htmlContextoGastoFijo, ENTIDADES_DEUDA, nombreDeudaEntidad, htmlFacturaQuienDeuda, formaPagoDeDeuda, etiquetaCategoriaDeuda, htmlConfirmaPagoDeuda, fechaLargaDeuda, htmlRenglonPapel, htmlTejaPapelDeuda, htmlCifraPapel, htmlPagoPapel, htmlSePagaPapel, quienPapelDeuda } from '../../modules/dominio/compromisos/views/formularios.js';
import { renderLoteCard, renderFormPagoLote, ordenarLote } from '../../modules/dominio/compromisos/views/lote.js';
import { renderListaCompromisos, setFiltroPorPagar, getFiltroPorPagar, setGrupoDeudas, tituloDeuda } from '../../modules/dominio/compromisos/views/lista.js';
import { navegarMesBloque, irAMesActualBloque, prefijoMesBloque } from '../../modules/infra/mes-bloque.js';
import { renderAlertaDeudasDurmiendo } from '../../modules/dominio/compromisos/views/alertas.js';
import { renderPanelPrioridades, renderPanelVencidos, cuandoSemana } from '../../modules/dominio/compromisos/views/dashboard.js';
import { renderResumenExtra, renderImpactoAvalancha, renderComparativaRenegociacion, renderComparativaConsolidacion } from '../../modules/dominio/compromisos/views/estrategia-impacto.js';
import { renderEstrategiaPago, setEstrategiaUI, renderEntradaPlanSalida, htmlEntradaPlanSalida } from '../../modules/dominio/compromisos/views/estrategia.js';
import { renderHeroCompromisos } from '../../modules/dominio/compromisos/views/hero.js';
import { S } from '../../modules/core/state.js';

/** El mes en curso en hora local (YYYY-MM), como lo lee la app: en UTC, las
 *  últimas horas del mes en Bogotá ya son el mes siguiente. */
const mesLocal = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
import { f } from '../../modules/infra/utils.js';
import { htmlDetalleCompromiso, cuandoCompromiso, textoTasa } from '../../modules/dominio/compromisos/views/detalle.js';
import { htmlPlanSalida, analisisDelPlan, eleccionDelPlan } from '../../modules/dominio/compromisos/views/plan-salida.js';
import {
  CATEGORIAS_AGENDA, CATEGORIA_AGENDA_ICONO, FRECUENCIAS, GRUPOS_CATEGORIA_AGENDA,
  CATEGORIAS_AGENDA_RETIRADAS, RENOMBRES_CATEGORIA_AGENDA,
  CATEGORIAS_DEUDA, CATEGORIA_DEUDA_ICONO,
  CATEGORIAS_DEUDA_PERSONAL, CATEGORIA_DEUDA_PERSONAL_ICONO,
  datoPagoDeFijo, DATO_PAGO_FIJO_OTROS, paraQueSirve,
} from '../../modules/core/constants.js';

// ── FIXTURES ─────────────────────────────────────────────────────

const hoy = new Date();
const DIA_HOY = hoy.getDate();

// diaPago en 10 días desde hoy (siempre futuro, nunca igual a hoy en el cómputo).
const DIA_FUTURO = ((DIA_HOY + 10 - 1) % 28) + 1; // 1-28, nunca pisa hoy
const DIA_PASADO = ((DIA_HOY - 2 + 28 - 1) % 28) + 1; // 2 días antes, 1-28
const DIA_MANANA = ((DIA_HOY + 1 - 1) % 28) + 1; // mañana, 1-28, nunca pisa hoy

const compromisoBase = (overrides = {}) => ({
  id:          'c1',
  descripcion: 'Arriendo',
  monto:       1_500_000,
  frecuencia:  'Mensual',
  diaPago:     DIA_FUTURO,
  tipo:        'fijo',
  activo:      true,
  ...overrides,
});

const datosFormValidos = {
  descripcion: 'Internet hogar',
  monto:       '89000',
  frecuencia:  'Mensual',
  diaPago:     '5',
  tipo:        'fijo',
};

// ── CATÁLOGOS ─────────────────────────────────────────────────────

describe('catálogos exportados', () => {
  it('TIPOS_COMPROMISO tiene fijo + dos tipos de deuda (v6)', () => {
    expect(TIPOS_COMPROMISO).toEqual(
      expect.arrayContaining(['fijo', 'deuda-entidad', 'deuda-personal']),
    );
    expect(TIPOS_COMPROMISO).toHaveLength(3);
  });

  it('LABEL_TIPO cubre todos los tipos', () => {
    for (const tipo of TIPOS_COMPROMISO) {
      expect(LABEL_TIPO[tipo]).toBeTruthy();
    }
  });

  it('ICONO_TIPO cubre todos los tipos', () => {
    for (const tipo of TIPOS_COMPROMISO) {
      expect(ICONO_TIPO[tipo]).toBeTruthy();
    }
  });
});

// ── CATEGORIAS_AGENDA / CATEGORIA_AGENDA_ICONO (MC.9-Agenda) ──────

describe('CATEGORIAS_AGENDA', () => {
  it('contiene 20 categorías predefinidas (GF.1; CAT.4, ADR 259 D3)', () => {
    expect(CATEGORIAS_AGENDA).toHaveLength(20);
  });

  it('GF.1 (ADR 167): Mercado, Transporte y Mascotas ya no se ofrecen; "Otros" cierra la lista', () => {
    for (const c of ['Mercado', 'Transporte', 'Mascotas', 'Otro', 'Internet', 'Telefonía']) {
      expect(CATEGORIAS_AGENDA).not.toContain(c);
      expect(CATEGORIAS_AGENDA_RETIRADAS).toContain(c);
    }
    expect(CATEGORIAS_AGENDA.at(-1)).toBe('Otros');
    for (const c of ['Medicina prepagada', 'Seguridad social', 'Impuestos', 'Servicio doméstico', 'Internet y TV', 'Celular']) {
      expect(CATEGORIAS_AGENDA).toContain(c);
    }
  });

  it('GF.1: cada nombre viejo se renombra a una categoría ofrecida', () => {
    for (const [viejo, nuevo] of Object.entries(RENOMBRES_CATEGORIA_AGENDA)) {
      expect(CATEGORIAS_AGENDA_RETIRADAS).toContain(viejo);
      expect(CATEGORIAS_AGENDA).toContain(nuevo);
    }
  });

  it('todas son strings no vacíos', () => {
    for (const c of CATEGORIAS_AGENDA) {
      expect(typeof c).toBe('string');
      expect(c.length).toBeGreaterThan(0);
    }
  });
});

describe('GRUPOS_CATEGORIA_AGENDA (GF.2, ADR 177 D2)', () => {
  it('cada categoria del gasto fijo va en una sola familia, y ninguna sobra', () => {
    const todas = GRUPOS_CATEGORIA_AGENDA.flatMap(g => g.categorias);
    expect(new Set(todas).size).toBe(todas.length);
    expect([...todas].sort()).toEqual([...CATEGORIAS_AGENDA].sort());
    expect(GRUPOS_CATEGORIA_AGENDA.at(-1)).toMatchObject({ familia: 'otros', categorias: ['Otros'] });
  });
});

describe('CATEGORIA_AGENDA_ICONO', () => {
  it('tiene un ícono para cada categoría de CATEGORIAS_AGENDA', () => {
    for (const c of CATEGORIAS_AGENDA) {
      expect(CATEGORIA_AGENDA_ICONO[c]).toBeTruthy();
      expect(typeof CATEGORIA_AGENDA_ICONO[c]).toBe('string');
    }
  });

  it('no tiene entradas huérfanas fuera del catálogo (ofrecidas o retiradas, GF.1)', () => {
    for (const key of Object.keys(CATEGORIA_AGENDA_ICONO)) {
      expect([...CATEGORIAS_AGENDA, ...CATEGORIAS_AGENDA_RETIRADAS]).toContain(key);
    }
  });

  it('GF.1: las retiradas conservan su ícono para los fijos guardados', () => {
    for (const c of CATEGORIAS_AGENDA_RETIRADAS) expect(CATEGORIA_AGENDA_ICONO[c]).toBeTruthy();
  });
});

// ── CATEGORIAS_DEUDA / CATEGORIA_DEUDA_ICONO ──────────────────────

describe('CATEGORIAS_DEUDA', () => {
  it('contiene 8 tipos de deuda predefinidos (curado en ADR 015; Negocio, ADR 259 D4)', () => {
    expect(CATEGORIAS_DEUDA).toHaveLength(8);
  });

  it('todas son strings no vacíos', () => {
    for (const c of CATEGORIAS_DEUDA) {
      expect(typeof c).toBe('string');
      expect(c.length).toBeGreaterThan(0);
    }
  });
});

describe('CATEGORIA_DEUDA_ICONO', () => {
  it('tiene un ícono para cada categoría de CATEGORIAS_DEUDA', () => {
    for (const c of CATEGORIAS_DEUDA) {
      expect(CATEGORIA_DEUDA_ICONO[c]).toBeTruthy();
      expect(typeof CATEGORIA_DEUDA_ICONO[c]).toBe('string');
    }
  });

  it('no tiene entradas huérfanas fuera del catálogo', () => {
    for (const key of Object.keys(CATEGORIA_DEUDA_ICONO)) {
      expect(CATEGORIAS_DEUDA).toContain(key);
    }
  });
});

// ── compromisosActivos() ──────────────────────────────────────────

describe('compromisosActivos()', () => {
  it('devuelve todos cuando todos están activos', () => {
    const lista = [compromisoBase(), compromisoBase({ id: 'c2', descripcion: 'Netflix' })];
    expect(compromisosActivos(lista)).toHaveLength(2);
  });

  it('excluye compromisos con activo === false', () => {
    const lista = [compromisoBase(), compromisoBase({ id: 'c2', activo: false })];
    expect(compromisosActivos(lista)).toHaveLength(1);
    expect(compromisosActivos(lista)[0].id).toBe('c1');
  });

  it('incluye compromisos sin campo activo (undefined ≠ false)', () => {
    const { activo: _, ...sinActivo } = compromisoBase();
    expect(compromisosActivos([sinActivo])).toHaveLength(1);
  });

  it('devuelve array vacío si no hay compromisos', () => {
    expect(compromisosActivos([])).toEqual([]);
  });
});

// ── calcularCompromisoMensual() ───────────────────────────────────

describe('calcularCompromisoMensual()', () => {
  it('mensual × 1 = monto original', () => {
    expect(calcularCompromisoMensual(compromisoBase({ monto: 1_500_000, frecuencia: 'Mensual' }))).toBe(1_500_000);
  });

  it('quincenal × 2', () => {
    expect(calcularCompromisoMensual(compromisoBase({ monto: 500_000, frecuencia: 'Quincenal' }))).toBe(1_000_000);
  });

  it('anual / 12', () => {
    expect(calcularCompromisoMensual(compromisoBase({ monto: 12_000_000, frecuencia: 'Anual' }))).toBe(1_000_000);
  });

  it('única vez devuelve 0', () => {
    expect(calcularCompromisoMensual(compromisoBase({ frecuencia: 'Única vez' }))).toBe(0);
  });

  it('frecuencia desconocida devuelve 0', () => {
    expect(calcularCompromisoMensual(compromisoBase({ frecuencia: 'Cada siglo' }))).toBe(0);
  });
});

// ── calcularTotalCompromisos() ────────────────────────────────────

describe('calcularTotalCompromisos()', () => {
  it('suma proyección mensual de todos los activos', () => {
    const lista = [
      compromisoBase({ monto: 1_500_000, frecuencia: 'Mensual' }),
      compromisoBase({ id: 'c2', monto: 250_000, frecuencia: 'Quincenal' }),
    ];
    expect(calcularTotalCompromisos(lista)).toBe(2_000_000);
  });

  it('ignora compromisos inactivos', () => {
    const lista = [
      compromisoBase({ monto: 1_500_000, frecuencia: 'Mensual' }),
      compromisoBase({ id: 'c2', monto: 999_999, frecuencia: 'Mensual', activo: false }),
    ];
    expect(calcularTotalCompromisos(lista)).toBe(1_500_000);
  });

  it('devuelve 0 con array vacío', () => {
    expect(calcularTotalCompromisos([])).toBe(0);
  });
});

// ── proximoVencimiento() ──────────────────────────────────────────

describe('proximoVencimiento()', () => {
  it('devuelve 0 cuando el diaPago es hoy', () => {
    expect(proximoVencimiento(compromisoBase({ diaPago: DIA_HOY }))).toBe(0);
  });

  it('devuelve un número positivo cuando el diaPago es futuro en este mes', () => {
    const dias = proximoVencimiento(compromisoBase({ diaPago: DIA_FUTURO }));
    expect(dias).toBeGreaterThan(0);
  });

  it('devuelve un número positivo cuando el diaPago ya pasó (próximo mes)', () => {
    // DIA_PASADO está antes de hoy → próximo ciclo es el mes siguiente
    const dias = proximoVencimiento(compromisoBase({ diaPago: DIA_PASADO }));
    expect(dias).toBeGreaterThan(0);
  });

  it('siempre devuelve un número no negativo', () => {
    for (let dia = 1; dia <= 28; dia++) {
      expect(proximoVencimiento(compromisoBase({ diaPago: dia }))).toBeGreaterThanOrEqual(0);
    }
  });
});

// ── Fecha de referencia inyectada (BUG-028, HF.0a) ───────────────
// Los tres cálculos aceptan la fecha y la respetan en vez de leer el reloj.
// El reloj se fija lejos de la fecha inyectada: si alguna función volviera a
// leer `new Date()`, estos tests fallan cualquier día, no solo algunos.

describe('proximoVencimiento(), urgencia() y compromisosProximos() con fecha inyectada', () => {
  const REF = new Date(2026, 7, 13, 12); // jueves 13 de agosto de 2026, mediodía local

  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(2027, 0, 28, 9)); });
  afterEach(()  => { vi.useRealTimers(); });

  it('cuenta los días contra la fecha inyectada, no contra el reloj', () => {
    expect(proximoVencimiento(compromisoBase({ diaPago: 13 }), REF)).toBe(0);
    expect(proximoVencimiento(compromisoBase({ diaPago: 16 }), REF)).toBe(3);
  });

  it('un día ya pasado salta al mes siguiente con el largo real del mes inyectado', () => {
    // Agosto tiene 31 días: del 13 al 5 de septiembre son 23.
    expect(proximoVencimiento(compromisoBase({ diaPago: 5 }), REF)).toBe(23);
    // Febrero de 2026 tiene 28: del 27 al 1 de marzo son 2.
    expect(proximoVencimiento(compromisoBase({ diaPago: 1 }), new Date(2026, 1, 27, 12))).toBe(2);
  });

  it('urgencia() clasifica con la misma fecha', () => {
    expect(urgencia(compromisoBase({ diaPago: 16 }), REF)).toBe('urgente');
    expect(urgencia(compromisoBase({ diaPago: 19 }), REF)).toBe('proximo');
    expect(urgencia(compromisoBase({ diaPago: 25 }), REF)).toBe('normal');
  });

  it('compromisosProximos() filtra y ordena con la fecha inyectada', () => {
    const lista = [
      compromisoBase({ id: 'c3', diaPago: 17 }),
      compromisoBase({ id: 'c2', diaPago: 16 }),
      compromisoBase({ id: 'c1', diaPago: 13 }),
    ];
    const proximos = compromisosProximos(lista, 3, REF);
    expect(proximos.map(c => c.id)).toEqual(['c1', 'c2']);
    expect(proximos.map(c => c.diasRestantes)).toEqual([0, 3]);
  });

  it('sin fecha, las tres siguen usando hoy: los consumidores existentes no cambian', () => {
    const c = compromisoBase({ diaPago: 5 });
    expect(proximoVencimiento(c)).toBe(proximoVencimiento(c, new Date()));
    expect(urgencia(c)).toBe(urgencia(c, new Date()));
    expect(compromisosProximos([c], 30)).toEqual(compromisosProximos([c], 30, new Date()));
  });
});

// ── urgencia() ────────────────────────────────────────────────────

describe('urgencia()', () => {
  it('retorna "urgente" cuando faltan ≤ 3 días (incluye hoy)', () => {
    expect(urgencia(compromisoBase({ diaPago: DIA_HOY }))).toBe('urgente');
  });

  it('retorna uno de los tres niveles válidos para cualquier día', () => {
    const niveles = new Set(['urgente', 'proximo', 'normal']);
    for (let dia = 1; dia <= 28; dia++) {
      expect(niveles.has(urgencia(compromisoBase({ diaPago: dia })))).toBe(true);
    }
  });

  it('retorna "normal" para diaPago muy lejano', () => {
    // 15 días en el futuro siempre es 'normal' si DIA_HOY <= 13
    const diaLejano = ((DIA_HOY + 15 - 1) % 28) + 1;
    const dias = Math.abs(diaLejano - DIA_HOY); // aproximación
    if (dias > 7) {
      expect(urgencia(compromisoBase({ diaPago: diaLejano }))).toBe('normal');
    }
  });
});

// ── validarCompromiso() ───────────────────────────────────────────

describe('validarCompromiso()', () => {
  it('retorna array vacío con datos válidos', () => {
    expect(validarCompromiso(datosFormValidos)).toEqual([]);
  });

  it('reporta error si descripción está vacía', () => {
    const errores = validarCompromiso({ ...datosFormValidos, descripcion: '' });
    expect(errores).toHaveLength(1);
    expect(errores[0]).toMatch(/qué es/i);
  });

  it('reporta error si monto es 0', () => {
    expect(validarCompromiso({ ...datosFormValidos, monto: '0' }).length).toBeGreaterThan(0);
  });

  it('reporta error si monto no es número', () => {
    const errores = validarCompromiso({ ...datosFormValidos, monto: 'mucho' });
    expect(errores[0]).toMatch(/cuánto pagas/i);
  });

  it('reporta error si frecuencia no está en la lista', () => {
    const errores = validarCompromiso({ ...datosFormValidos, frecuencia: 'Rarísimo' });
    expect(errores[0]).toMatch(/cada cuánto/i);
  });

  it('reporta error si diaPago es 0', () => {
    expect(validarCompromiso({ ...datosFormValidos, diaPago: '0' }).length).toBeGreaterThan(0);
  });

  it('reporta error si diaPago es 32', () => {
    expect(validarCompromiso({ ...datosFormValidos, diaPago: '32' }).length).toBeGreaterThan(0);
  });

  it('acepta diaPago 1 y 31 como válidos', () => {
    expect(validarCompromiso({ ...datosFormValidos, diaPago: '1' })).toEqual([]);
    expect(validarCompromiso({ ...datosFormValidos, diaPago: '31' })).toEqual([]);
  });

  it('reporta error si tipo no está en la lista', () => {
    const errores = validarCompromiso({ ...datosFormValidos, tipo: 'capricho' });
    expect(errores[0]).toMatch(/tipo/i);
  });

  it('acepta los tres tipos válidos (v6)', () => {
    // fijo: solo monto requerido
    expect(validarCompromiso({ ...datosFormValidos, tipo: 'fijo' })).toEqual([]);
    // deuda-entidad: requiere saldoTotal + cuotaMensual + tasa
    expect(validarCompromiso({
      ...datosFormValidos, tipo: 'deuda-entidad',
      saldoTotal: '5000000', cuotaMensual: '300000', tasa: '28', tasaUnidad: 'EA',
    })).toEqual([]);
    // deuda-personal: tasa opcional
    expect(validarCompromiso({
      ...datosFormValidos, tipo: 'deuda-personal',
      saldoTotal: '1000000', cuotaMensual: '100000',
    })).toEqual([]);
  });

  it('puede tener múltiples errores a la vez', () => {
    const errores = validarCompromiso({ descripcion: '', monto: '0', frecuencia: '', diaPago: '0', tipo: '' });
    expect(errores.length).toBeGreaterThanOrEqual(3);
  });

  it('categoria es opcional para tipo=fijo: sin categoria no hay error', () => {
    expect(validarCompromiso({ ...datosFormValidos, tipo: 'fijo' })).toEqual([]);
  });

  it('acepta cualquier categoría del catálogo de Agenda para tipo=fijo', () => {
    for (const cat of CATEGORIAS_AGENDA) {
      expect(validarCompromiso({ ...datosFormValidos, tipo: 'fijo', categoria: cat })).toEqual([]);
    }
  });

  it('reporta error si la categoría no está en el catálogo de Agenda', () => {
    const errores = validarCompromiso({ ...datosFormValidos, tipo: 'fijo', categoria: 'Inventada' });
    expect(errores[0]).toMatch(/categor/i);
  });

  // ── CAT.3c: personalizadas de sección 'fijo' ──────────────────────

  it('CAT.3c: acepta una personalizada de sección fijo pasada por parámetro', () => {
    const personalizadasFijo = [{ nombre: 'Netflix', icono: 'c-streaming' }];
    expect(validarCompromiso(
      { ...datosFormValidos, tipo: 'fijo', categoria: 'Netflix' },
      personalizadasFijo,
    )).toEqual([]);
  });

  it('CAT.3c: sin la lista de personalizadas, la misma categoría se rechaza (oferta por sección)', () => {
    const errores = validarCompromiso({ ...datosFormValidos, tipo: 'fijo', categoria: 'Netflix' });
    expect(errores[0]).toMatch(/categor/i);
  });

  it('AG.4: con categoría predefinida (no "Otro"), la descripción puede ir vacía', () => {
    const errores = validarCompromiso({
      ...datosFormValidos, tipo: 'fijo', categoria: 'Mercado', descripcion: '',
    });
    expect(errores).toEqual([]);
  });

  it('GF.1 (ADR 167 D3): con "Otros" no se pide descripción, como cualquier categoría', () => {
    const errores = validarCompromiso({
      ...datosFormValidos, tipo: 'fijo', categoria: 'Otros', descripcion: '',
    });
    expect(errores).toEqual([]);
  });

  it('GF.1: una categoría retirada (Mercado) sigue siendo válida al editar su fijo', () => {
    const errores = validarCompromiso({ ...datosFormValidos, tipo: 'fijo', categoria: 'Transporte', descripcion: '' });
    expect(errores).toEqual([]);
  });

  it('GF.1: una categoría que no existe se rechaza', () => {
    const errores = validarCompromiso({ ...datosFormValidos, tipo: 'fijo', categoria: 'Inventada', descripcion: 'x' });
    expect(errores).toContain('Elige una categoría de la lista.');
  });

  it('AG.4: sin categoría, la descripción sigue siendo obligatoria', () => {
    const errores = validarCompromiso({ ...datosFormValidos, tipo: 'fijo', descripcion: '' });
    expect(errores.length).toBeGreaterThan(0);
    expect(errores[0]).toMatch(/qué es/i);
  });

  it('CAT.3c: con una personalizada de sección fijo, la descripción puede ir vacía (mismo criterio AG.4)', () => {
    const personalizadasFijo = [{ nombre: 'Netflix', icono: 'c-streaming' }];
    const errores = validarCompromiso(
      { ...datosFormValidos, tipo: 'fijo', categoria: 'Netflix', descripcion: '' },
      personalizadasFijo,
    );
    expect(errores).toEqual([]);
  });

  // ── MC.16a (ADR 051 D1): cupoTotal de tarjeta de crédito ──────────

  it('MC.16a: tarjeta de crédito sin cupoTotal no es error (opcional)', () => {
    expect(validarCompromiso({
      ...datosFormValidos, tipo: 'deuda-entidad',
      saldoTotal: '500000', cuotaMensual: '100000', categoria: 'Tarjeta de crédito',
    })).toEqual([]);
  });

  it('MC.16a: tarjeta de crédito con cupoTotal válido no es error', () => {
    expect(validarCompromiso({
      ...datosFormValidos, tipo: 'deuda-entidad',
      saldoTotal: '500000', cuotaMensual: '100000', categoria: 'Tarjeta de crédito', cupoTotal: '3000000',
    })).toEqual([]);
  });

  it('MC.16a: tarjeta de crédito con cupoTotal <= 0 es error', () => {
    const errores = validarCompromiso({
      ...datosFormValidos, tipo: 'deuda-entidad',
      saldoTotal: '500000', cuotaMensual: '100000', categoria: 'Tarjeta de crédito', cupoTotal: '0',
    });
    expect(errores.length).toBeGreaterThan(0);
    expect(errores[0]).toMatch(/cupo/i);
  });

  it('MC.16a: cupoTotal inválido en otra categoría no reporta error (el campo no aplica)', () => {
    expect(validarCompromiso({
      ...datosFormValidos, tipo: 'deuda-entidad',
      saldoTotal: '500000', cuotaMensual: '100000', categoria: 'Vivienda', cupoTotal: '-5',
    })).toEqual([]);
  });
});

// ── normalizarCompromiso() ────────────────────────────────────────

describe('normalizarCompromiso()', () => {
  it('convierte monto string a número', () => {
    const result = normalizarCompromiso(datosFormValidos);
    expect(typeof result.monto).toBe('number');
    expect(result.monto).toBe(89_000);
  });

  it('convierte diaPago string a número entero', () => {
    const result = normalizarCompromiso(datosFormValidos);
    expect(typeof result.diaPago).toBe('number');
    expect(result.diaPago).toBe(5);
  });

  it('recorta espacios de la descripción', () => {
    const result = normalizarCompromiso({ ...datosFormValidos, descripcion: '  Internet  ' });
    expect(result.descripcion).toBe('Internet');
  });

  it('marca activo en true', () => {
    expect(normalizarCompromiso(datosFormValidos).activo).toBe(true);
  });

  it('preserva la frecuencia', () => {
    expect(normalizarCompromiso(datosFormValidos).frecuencia).toBe('Mensual');
  });

  it('preserva el tipo', () => {
    expect(normalizarCompromiso(datosFormValidos).tipo).toBe('fijo');
  });

  it('no incluye id (lo asigna crud.js)', () => {
    expect(normalizarCompromiso(datosFormValidos)).not.toHaveProperty('id');
  });

  it('para tipo=deuda-entidad incluye saldoTotal, cuotaMensual, tasa EA decimal y tasaUnidad=EA', () => {
    const datos = {
      ...datosFormValidos, tipo: 'deuda-entidad',
      saldoTotal: '5000000', cuotaMensual: '300000', tasa: '28', tasaUnidad: 'EA',
    };
    const result = normalizarCompromiso(datos);
    expect(result.tipo).toBe('deuda-entidad');
    expect(result.saldoTotal).toBe(5_000_000);
    expect(result.cuotaMensual).toBe(300_000);
    expect(result.tasa).toBeCloseTo(0.28);
    expect(result.tasaUnidad).toBe('EA');
    expect(result).not.toHaveProperty('monto');
    expect(result).not.toHaveProperty('saldoPendiente');
    expect(result).not.toHaveProperty('tasaEA');
  });

  it('para tipo=deuda-personal con tasa mensual incluye tasaUnidad=mensual', () => {
    const datos = {
      ...datosFormValidos, tipo: 'deuda-personal',
      saldoTotal: '1000000', cuotaMensual: '120000', tasa: '10', tasaUnidad: 'mensual',
    };
    const result = normalizarCompromiso(datos);
    expect(result.tipo).toBe('deuda-personal');
    expect(result.saldoTotal).toBe(1_000_000);
    expect(result.cuotaMensual).toBe(120_000);
    expect(result.tasa).toBeCloseTo(0.10);
    expect(result.tasaUnidad).toBe('mensual');
  });

  it('para tipo=deuda-personal sin tasa, queda tasa=0 y tasaUnidad="mensual"', () => {
    const datos = {
      ...datosFormValidos, tipo: 'deuda-personal',
      saldoTotal: '500000', cuotaMensual: '50000',
    };
    const result = normalizarCompromiso(datos);
    expect(result.tasa).toBe(0);
    expect(result.tasaUnidad).toBe('mensual');
  });

  it('para tipo=deuda-entidad sin tasa, queda tasa=null (desconocida) y tasaUnidad="EA"', () => {
    const datos = {
      ...datosFormValidos, tipo: 'deuda-entidad',
      saldoTotal: '5000000', cuotaMensual: '300000', tasa: '', tasaUnidad: 'EA',
    };
    const result = normalizarCompromiso(datos);
    expect(result.tasa).toBeNull();
    expect(result.tasaUnidad).toBe('EA');
  });

  // ── MC.16a (ADR 051 D1): cupoTotal de tarjeta de crédito ──────────

  it('MC.16a: con categoría "Tarjeta de crédito" y cupoTotal válido, lo guarda', () => {
    const datos = {
      ...datosFormValidos, tipo: 'deuda-entidad',
      saldoTotal: '500000', cuotaMensual: '100000', categoria: 'Tarjeta de crédito', cupoTotal: '3000000',
    };
    const result = normalizarCompromiso(datos);
    expect(result.cupoTotal).toBe(3_000_000);
  });

  it('MC.16a: con otra categoría, cupoTotal queda null aunque venga en los datos', () => {
    const datos = {
      ...datosFormValidos, tipo: 'deuda-entidad',
      saldoTotal: '500000', cuotaMensual: '100000', categoria: 'Vivienda', cupoTotal: '3000000',
    };
    const result = normalizarCompromiso(datos);
    expect(result.cupoTotal).toBeNull();
  });

  it('MC.16a: tarjeta de crédito sin cupoTotal (deuda vieja a posteriori), queda null', () => {
    const datos = {
      ...datosFormValidos, tipo: 'deuda-entidad',
      saldoTotal: '500000', cuotaMensual: '100000', categoria: 'Tarjeta de crédito', cupoTotal: '',
    };
    const result = normalizarCompromiso(datos);
    expect(result.cupoTotal).toBeNull();
  });

  it('para tipo=fijo no agrega campos de deuda aunque vengan en el form', () => {
    const datos = {
      ...datosFormValidos, tipo: 'fijo',
      saldoTotal: '999999', cuotaMensual: '99999', tasa: '10', tasaUnidad: 'EA',
    };
    const result = normalizarCompromiso(datos);
    expect(result.monto).toBe(89_000);
    expect(result).not.toHaveProperty('saldoTotal');
    expect(result).not.toHaveProperty('cuotaMensual');
    expect(result).not.toHaveProperty('tasa');
    expect(result).not.toHaveProperty('tasaUnidad');
  });

  it('para tipo=fijo guarda la categoría válida', () => {
    const result = normalizarCompromiso({ ...datosFormValidos, tipo: 'fijo', categoria: 'Internet' });
    expect(result.categoria).toBe('Internet');
  });

  it('para tipo=fijo sin categoría, queda categoria=null', () => {
    const result = normalizarCompromiso({ ...datosFormValidos, tipo: 'fijo' });
    expect(result.categoria).toBeNull();
  });

  it('para tipo=fijo con categoría inválida, queda categoria=null', () => {
    const result = normalizarCompromiso({ ...datosFormValidos, tipo: 'fijo', categoria: 'Inventada' });
    expect(result.categoria).toBeNull();
  });

  it('CAT.3c: para tipo=fijo guarda una personalizada de sección fijo pasada por parámetro', () => {
    const personalizadasFijo = [{ nombre: 'Netflix', icono: 'c-streaming' }];
    const result = normalizarCompromiso(
      { ...datosFormValidos, tipo: 'fijo', categoria: 'Netflix' },
      personalizadasFijo,
    );
    expect(result.categoria).toBe('Netflix');
  });

  it('CAT.3c: sin la lista de personalizadas, la misma categoría normaliza a null (oferta por sección)', () => {
    const result = normalizarCompromiso({ ...datosFormValidos, tipo: 'fijo', categoria: 'Netflix' });
    expect(result.categoria).toBeNull();
  });

  it('CAT.3c: con una personalizada de fijo, la descripción es la categoría y el texto pasa a nota (AG.4)', () => {
    const personalizadasFijo = [{ nombre: 'Netflix', icono: 'c-streaming' }];
    const result = normalizarCompromiso(
      { ...datosFormValidos, tipo: 'fijo', categoria: 'Netflix', descripcion: 'Plan premium compartido' },
      personalizadasFijo,
    );
    expect(result.descripcion).toBe('Netflix');
    expect(result.nota).toBe('Plan premium compartido');
  });

  it('AG.4: con categoría predefinida, la descripción es la categoría y el texto del form pasa a nota', () => {
    const result = normalizarCompromiso({
      ...datosFormValidos, tipo: 'fijo', categoria: 'Mercado', descripcion: 'Éxito de la esquina',
    });
    expect(result.descripcion).toBe('Mercado');
    expect(result.nota).toBe('Éxito de la esquina');
  });

  it('AG.4: con categoría predefinida y texto vacío, la nota queda como cadena vacía', () => {
    const result = normalizarCompromiso({
      ...datosFormValidos, tipo: 'fijo', categoria: 'Mercado', descripcion: '',
    });
    expect(result.descripcion).toBe('Mercado');
    expect(result.nota).toBe('');
  });

  it('GF.1 (ADR 167 D3): con "Otros", el fijo se llama "Otros" y el texto es la nota', () => {
    const result = normalizarCompromiso({
      ...datosFormValidos, tipo: 'fijo', categoria: 'Otros', descripcion: 'Suscripción Xbox',
    });
    expect(result.descripcion).toBe('Otros');
    expect(result.nota).toBe('Suscripción Xbox');
    expect(result.icono).toBeNull();
  });

  it('AG.4: sin categoría, la descripción es el texto escrito y no hay nota', () => {
    const result = normalizarCompromiso({ ...datosFormValidos, tipo: 'fijo', descripcion: 'Arriendo' });
    expect(result.descripcion).toBe('Arriendo');
    expect(result.nota).toBe('');
  });

  // ── SUS.1a (ADR 146 D4): la plataforma da el nombre y queda guardada ──

  it('SUS.1a: con Streaming y Netflix, el fijo se llama Netflix, guarda marcaId y el texto es nota', () => {
    const result = normalizarCompromiso({
      ...datosFormValidos, tipo: 'fijo', categoria: 'Streaming', marcaId: 'netflix', descripcion: 'Plan premium',
    });
    expect(result.descripcion).toBe('Netflix');
    expect(result.marcaId).toBe('netflix');
    expect(result.categoria).toBe('Streaming');
    expect(result.nota).toBe('Plan premium');
  });

  it('SUS.1a: sin plataforma, marcaId queda null explícito y el nombre es la categoría', () => {
    const result = normalizarCompromiso({ ...datosFormValidos, tipo: 'fijo', categoria: 'Streaming', descripcion: '' });
    expect(result).toHaveProperty('marcaId', null);
    expect(result.descripcion).toBe('Streaming');
  });

  it('SUS.1a: "Otra" (marcaId vacío) es sin plataforma', () => {
    const result = normalizarCompromiso({ ...datosFormValidos, tipo: 'fijo', categoria: 'Streaming', marcaId: '', descripcion: '' });
    expect(result.marcaId).toBeNull();
    expect(result.descripcion).toBe('Streaming');
  });

  it('SUS.1a: una plataforma de otra categoría no se guarda', () => {
    const result = normalizarCompromiso({ ...datosFormValidos, tipo: 'fijo', categoria: 'Telefonía', marcaId: 'netflix', descripcion: '' });
    expect(result.marcaId).toBeNull();
    expect(result.descripcion).toBe('Telefonía');
  });

  it('SUS.1a: con categoría "Otros" no hay plataforma aunque llegue una', () => {
    const result = normalizarCompromiso({ ...datosFormValidos, tipo: 'fijo', categoria: 'Otros', marcaId: 'netflix', descripcion: 'Netflix' });
    expect(result.marcaId).toBeNull();
    expect(result.descripcion).toBe('Otros');
    expect(result.nota).toBe('Netflix');
  });

  it('GF.1 (ADR 167 D5): Servicios públicos con EPM, el fijo se llama EPM', () => {
    const result = normalizarCompromiso({ ...datosFormValidos, tipo: 'fijo', categoria: 'Servicios públicos', marcaId: 'epm', descripcion: '' });
    expect(result.marcaId).toBe('epm');
    expect(result.descripcion).toBe('EPM');
  });

  it('SUS.1a: un id que ya no está en el catálogo no se guarda', () => {
    const result = normalizarCompromiso({ ...datosFormValidos, tipo: 'fijo', categoria: 'Streaming', marcaId: 'no-existe', descripcion: '' });
    expect(result.marcaId).toBeNull();
  });

  it('SUS.1a: una deuda no lleva marcaId', () => {
    const result = normalizarCompromiso({
      descripcion: 'Tarjeta', tipo: 'deuda-entidad', saldoTotal: '1000000', cuotaMensual: '100000',
      frecuencia: 'Mensual', diaPago: '5', marcaId: 'netflix',
    });
    expect(result).not.toHaveProperty('marcaId');
  });

  // ── MC.13e-2c: nota de una deuda (campo propio, no doble uso como en fijo) ──

  it('MC.13e-2c: para deuda-entidad guarda la nota recortada', () => {
    const result = normalizarCompromiso({
      ...datosFormValidos, tipo: 'deuda-entidad',
      saldoTotal: '500000', cuotaMensual: '50000', nota: '  Termina en 4532  ',
    });
    expect(result.nota).toBe('Termina en 4532');
  });

  it('MC.13e-2c: para deuda-personal sin nota, queda como cadena vacía', () => {
    const result = normalizarCompromiso({
      ...datosFormValidos, tipo: 'deuda-personal',
      saldoTotal: '500000', cuotaMensual: '50000',
    });
    expect(result.nota).toBe('');
  });

  // ── CAT.2f retirado en GF.1 (ADR 167 D3): ningún fijo elige ícono ────────

  it('GF.1: con "Otros" y un ícono en los datos, el ícono queda null', () => {
    const result = normalizarCompromiso({
      ...datosFormValidos, tipo: 'fijo', categoria: 'Otros', descripcion: '', icono: 'c-cohete',
    });
    expect(result.icono).toBeNull();
  });

  it('CAT.2f: con una categoría distinta de "Otro", el ícono queda null aunque venga en los datos', () => {
    const result = normalizarCompromiso({
      ...datosFormValidos, tipo: 'fijo', categoria: 'Mercado', icono: 'c-cohete',
    });
    expect(result.icono).toBeNull();
  });

  it('GF.1: sin categoría no escribe `icono` (el fijo viejo conserva su teja al editarlo)', () => {
    const result = normalizarCompromiso({ ...datosFormValidos, tipo: 'fijo', icono: 'c-cohete' });
    expect(result).not.toHaveProperty('icono');
  });

  it('CAT.2f: con categoría "Otro" pero sin ícono elegido, queda null (no obligatorio)', () => {
    const result = normalizarCompromiso({
      ...datosFormValidos, tipo: 'fijo', categoria: 'Otro', descripcion: 'Suscripción Xbox',
    });
    expect(result.icono).toBeNull();
  });

  it('CAT.2f: un valor de ícono fuera del catálogo (manipulación del DOM) se ignora', () => {
    const result = normalizarCompromiso({
      ...datosFormValidos, tipo: 'fijo', categoria: 'Otro', descripcion: 'Suscripción Xbox', icono: 'algo-inventado',
    });
    expect(result.icono).toBeNull();
  });

  it('para deudas guarda la categoría válida del catálogo del tipo (D.10)', () => {
    const entidad = {
      ...datosFormValidos, tipo: 'deuda-entidad',
      saldoTotal: '500000', cuotaMensual: '50000', categoria: 'Libre inversión',
    };
    expect(normalizarCompromiso(entidad).categoria).toBe('Libre inversión');
    const personal = {
      ...datosFormValidos, tipo: 'deuda-personal',
      saldoTotal: '500000', cuotaMensual: '50000', categoria: 'Familiar',
    };
    expect(normalizarCompromiso(personal).categoria).toBe('Familiar');
  });

  it('para deudas sin categoría, queda categoria=null', () => {
    const datos = {
      ...datosFormValidos, tipo: 'deuda-entidad',
      saldoTotal: '5000000', cuotaMensual: '300000',
    };
    expect(normalizarCompromiso(datos).categoria).toBeNull();
  });

  it('para deudas, una categoría del catálogo de Agenda (fijo) no es válida', () => {
    const datos = {
      ...datosFormValidos, tipo: 'deuda-personal',
      saldoTotal: '500000', cuotaMensual: '50000', categoria: 'Internet',
    };
    expect(normalizarCompromiso(datos).categoria).toBeNull();
  });

  // ── CAT.2d: ícono elegido para la categoría 'Otra'/'Otro' ─────────

  it('CAT.2d: con categoría "Otra" (entidad) y un ícono válido del catálogo, lo guarda', () => {
    const datos = {
      ...datosFormValidos, tipo: 'deuda-entidad',
      saldoTotal: '500000', cuotaMensual: '50000', categoria: 'Otra', icono: 'c-avion',
    };
    expect(normalizarCompromiso(datos).icono).toBe('c-avion');
  });

  it('CAT.2d: con categoría "Otro" (personal) y un ícono válido del catálogo, lo guarda', () => {
    const datos = {
      ...datosFormValidos, tipo: 'deuda-personal',
      saldoTotal: '500000', cuotaMensual: '50000', categoria: 'Otro', icono: 'c-pesa',
    };
    expect(normalizarCompromiso(datos).icono).toBe('c-pesa');
  });

  it('CAT.2d: con una categoría distinta de "Otra"/"Otro", el ícono queda null aunque venga en los datos', () => {
    const datos = {
      ...datosFormValidos, tipo: 'deuda-entidad',
      saldoTotal: '500000', cuotaMensual: '50000', categoria: 'Vivienda', icono: 'c-avion',
    };
    expect(normalizarCompromiso(datos).icono).toBeNull();
  });

  it('CAT.2d: con categoría "Otra" pero sin ícono elegido, queda null (no obligatorio)', () => {
    const datos = {
      ...datosFormValidos, tipo: 'deuda-entidad',
      saldoTotal: '500000', cuotaMensual: '50000', categoria: 'Otra',
    };
    expect(normalizarCompromiso(datos).icono).toBeNull();
  });

  it('CAT.2d: un valor de ícono fuera del catálogo (manipulación del DOM) se ignora', () => {
    const datos = {
      ...datosFormValidos, tipo: 'deuda-entidad',
      saldoTotal: '500000', cuotaMensual: '50000', categoria: 'Otra', icono: 'algo-inventado',
    };
    expect(normalizarCompromiso(datos).icono).toBeNull();
  });

  it('GAS.10e (ADR 185 D6): sin empresa, el fijo se llama como el servicio escrito; sin nombre, como la categoría', () => {
    const conNombre = normalizarCompromiso({ ...datosFormValidos, tipo: 'fijo', categoria: 'Streaming', marcaId: '', nombreServicio: '  Mubi ', descripcion: '' });
    expect(conNombre).toMatchObject({ descripcion: 'Mubi', marcaId: null });
    const sinNombre = normalizarCompromiso({ ...datosFormValidos, tipo: 'fijo', categoria: 'Streaming', marcaId: '', nombreServicio: '', descripcion: '' });
    expect(sinNombre.descripcion).toBe('Streaming');
    // Con empresa manda la empresa.
    const conMarca = normalizarCompromiso({ ...datosFormValidos, tipo: 'fijo', categoria: 'Streaming', marcaId: 'netflix', nombreServicio: 'Mubi', descripcion: '' });
    expect(conMarca.descripcion).toBe('Netflix');
  });
});

// ── validarCompromiso() - reglas de deuda ─────────────────────────

describe('validarCompromiso() - reglas de deuda (v6)', () => {
  const datosEntidad = {
    ...datosFormValidos, tipo: 'deuda-entidad',
    saldoTotal: '5000000', cuotaMensual: '300000', tasa: '28', tasaUnidad: 'EA',
  };
  const datosPersonal = {
    ...datosFormValidos, tipo: 'deuda-personal',
    saldoTotal: '1000000', cuotaMensual: '100000',
  };

  it('deuda-entidad válida no produce errores', () => {
    expect(validarCompromiso(datosEntidad)).toEqual([]);
  });

  it('deuda-personal sin tasa es válida (tasa opcional)', () => {
    expect(validarCompromiso(datosPersonal)).toEqual([]);
  });

  it('deuda-personal con tasa mensual válida no produce errores', () => {
    const datos = { ...datosPersonal, tasa: '10', tasaUnidad: 'mensual' };
    expect(validarCompromiso(datos)).toEqual([]);
  });

  it('deuda-entidad sin tasa es válida (tasa opcional)', () => {
    const datos = { ...datosEntidad, tasa: '' };
    expect(validarCompromiso(datos)).toEqual([]);
  });

  it('deuda-entidad con tasa negativa: error', () => {
    const datos = { ...datosEntidad, tasa: '-5' };
    const errores = validarCompromiso(datos);
    expect(errores.some(e => /tasa/i.test(e))).toBe(true);
  });

  it('reporta error si saldoTotal es 0 o menor', () => {
    const errores = validarCompromiso({ ...datosEntidad, saldoTotal: '0' });
    expect(errores.some(e => /cuánto debes/i.test(e))).toBe(true);
  });

  it('reporta error si cuotaMensual es 0 o menor', () => {
    const errores = validarCompromiso({ ...datosEntidad, cuotaMensual: '0' });
    expect(errores.some(e => /cada mes/i.test(e))).toBe(true);
  });

  // ADR 142 D9 (FORM.2h): lo muy alto se guarda con aviso ámbar; solo lo
  // imposible bloquea.
  it('una tasa EA muy alta se deja guardar y avisa', () => {
    const errores = validarCompromiso({ ...datosEntidad, tasa: '250' });
    expect(errores.some(e => /tasa|al año/i.test(e))).toBe(false);
    expect(avisoTasaAlta({ tipo: 'deuda-entidad', tasa: '250' })).toMatch(/al año es muy alto/);
    expect(avisoTasaAlta({ tipo: 'deuda-entidad', tasa: '28,5' })).toBeNull();
  });

  // IND.2 (ADR 225, supera el ADR 004): con la usura vigente, una deuda
  // con entidad que la supera lo dice; sin usura, no hay aviso de usura.
  it('una tasa EA sobre la usura vigente avisa; sin usura, no', () => {
    expect(avisoTasaAlta({ tipo: 'deuda-entidad', tasa: '28,5', usura: 0.2502 }))
      .toBe('28,5 % E.A. supera la tasa de usura vigente (25,02 %), el máximo que la ley permite cobrar. Revisa tu extracto: si es correcta, puedes reportarlo a la Superintendencia Financiera.');
    expect(avisoTasaAlta({ tipo: 'deuda-entidad', tasa: '25,02', usura: 0.2502 })).toBeNull();
    expect(avisoTasaAlta({ tipo: 'deuda-entidad', tasa: '24', usura: 0.2502 })).toBeNull();
    expect(avisoTasaAlta({ tipo: 'deuda-entidad', tasa: '28,5', usura: null })).toBeNull();
    expect(avisoTasaAlta({ tipo: 'deuda-entidad', tasa: '250', usura: 0.2502 })).toMatch(/al año es muy alto/);
    expect(avisoTasaAlta({ tipo: 'deuda-personal', tasa: '30', usura: 0.2502 })).toBeNull();
  });

  // ENT.2 (ADR 218 D6): 0,28 % E.A. casi siempre es 28 % escrito al revés.
  it('una tasa EA de entidad bajo 1 % propone multiplicar por 100, sin aplicarlo', () => {
    expect(avisoTasaBaja({ tipo: 'deuda-entidad', tasa: '0.28' })).toEqual({
      texto: '0,28 % E.A. es muy bajo para un crédito. ¿Es 28 %?',
      escrita: '0,28',
      propuesta: '28',
      valor: '28',
    });
    expect(avisoTasaBaja({ tipo: 'deuda-entidad', tasa: '0,255' })?.propuesta).toBe('25,5');
    expect(avisoTasaBaja({ tipo: 'deuda-entidad', tasa: '1' })).toBeNull();
    expect(avisoTasaBaja({ tipo: 'deuda-entidad', tasa: '0' })).toBeNull();
    expect(avisoTasaBaja({ tipo: 'deuda-entidad', tasa: '' })).toBeNull();
    expect(avisoTasaBaja({ tipo: 'deuda-personal', tasa: '0.5' })).toBeNull();
    expect(validarCompromiso({ ...datosEntidad, tasa: '0.28' }).some(e => /tasa/i.test(e))).toBe(false);
  });

  it('una tasa EA imposible no se deja guardar', () => {
    const errores = validarCompromiso({ ...datosEntidad, tasa: '1500' });
    expect(errores.some(e => /no parece una tasa real/i.test(e))).toBe(true);
    expect(avisoTasaAlta({ tipo: 'deuda-entidad', tasa: '1500' })).toBeNull();
  });

  it('una tasa mensual muy alta avisa; la imposible no se deja guardar', () => {
    const datos = { ...datosPersonal, tasa: '150', tasaUnidad: 'mensual' };
    expect(validarCompromiso(datos).some(e => /tasa/i.test(e))).toBe(false);
    expect(avisoTasaAlta({ tipo: 'deuda-personal', tasa: '150' })).toMatch(/al mes es muy alto/);
    expect(validarCompromiso({ ...datos, tasa: '600' }).some(e => /no parece una tasa real/i.test(e))).toBe(true);
  });

  it('NO valida campos de deuda para tipo=fijo aunque vengan negativos', () => {
    const datos = {
      ...datosFormValidos, tipo: 'fijo',
      saldoTotal: '-9999', cuotaMensual: '-100', tasa: '-1',
    };
    expect(validarCompromiso(datos)).toEqual([]);
  });

  it('categoria es opcional para deudas: sin categoria no hay error', () => {
    expect(validarCompromiso(datosEntidad)).toEqual([]);
  });

  it('acepta cualquier categoría del catálogo correspondiente al tipo (D.10)', () => {
    for (const cat of CATEGORIAS_DEUDA) {
      expect(validarCompromiso({ ...datosEntidad, categoria: cat })).toEqual([]);
    }
    for (const cat of CATEGORIAS_DEUDA_PERSONAL) {
      expect(validarCompromiso({ ...datosPersonal, categoria: cat })).toEqual([]);
    }
  });

  it('reporta error si la categoría no está en el catálogo de obligación', () => {
    const errores = validarCompromiso({ ...datosEntidad, categoria: 'Inventada' });
    expect(errores.some(e => /categor/i.test(e))).toBe(true);
  });
});

// ── compromisosProximos() ─────────────────────────────────────────

describe('compromisosProximos()', () => {
  it('devuelve array vacío si no hay compromisos', () => {
    expect(compromisosProximos([])).toEqual([]);
  });

  it('incluye compromisos cuyo diaPago es hoy (0 días restantes)', () => {
    const comp = compromisoBase({ diaPago: DIA_HOY });
    const resultado = compromisosProximos([comp], 3);
    expect(resultado).toHaveLength(1);
    expect(resultado[0].diasRestantes).toBe(0);
  });

  it('excluye compromisos con más días que el límite', () => {
    const comp = compromisoBase({ diaPago: DIA_FUTURO }); // 10 días en el futuro
    // DIA_FUTURO está a 10 días → queda fuera del límite de 3
    const resultado = compromisosProximos([comp], 3);
    expect(resultado).toHaveLength(0);
  });

  it('excluye compromisos inactivos', () => {
    const comp = compromisoBase({ diaPago: DIA_HOY, activo: false });
    expect(compromisosProximos([comp], 3)).toHaveLength(0);
  });

  it('usa diasLimite=3 por defecto', () => {
    const comp = compromisoBase({ diaPago: DIA_HOY });
    const resultado = compromisosProximos([comp]);
    expect(resultado).toHaveLength(1);
  });

  it('cada elemento tiene diasRestantes', () => {
    const comp = compromisoBase({ diaPago: DIA_HOY });
    const resultado = compromisosProximos([comp], 3);
    expect(resultado[0]).toHaveProperty('diasRestantes');
    expect(typeof resultado[0].diasRestantes).toBe('number');
  });

  it('ordena de más urgente a menos urgente (menor diasRestantes primero)', () => {
    const hoy     = compromisoBase({ id: 'c1', diaPago: DIA_HOY });
    const futuro  = compromisoBase({ id: 'c2', diaPago: DIA_FUTURO });
    // Solo hoy pasa el límite de 3 días; para probar orden necesitamos 2 con distinto días
    // Usamos diasLimite=100 para incluir ambos y verificar el orden
    const resultado = compromisosProximos([futuro, hoy], 100);
    expect(resultado[0].id).toBe('c1'); // hoy (0 días) primero
    expect(resultado[1].id).toBe('c2'); // futuro después
  });

  it('respeta diasLimite=0 (solo los de hoy)', () => {
    const hoy   = compromisoBase({ id: 'c1', diaPago: DIA_HOY });
    const todos = compromisosProximos([hoy], 0);
    expect(todos).toHaveLength(1);
    expect(todos[0].diasRestantes).toBe(0);
  });
});

// ─── F.4: Estrategias de pago (Avalancha / Bola de Nieve) ────────

const deudaBase = (overrides = {}) => ({
  id:           'd1',
  descripcion:  'Tarjeta Visa',
  frecuencia:   'Mensual',
  diaPago:      15,
  tipo:         'deuda-entidad',
  activo:       true,
  saldoTotal:   1_000_000,
  cuotaMensual: 200_000,
  tasa:         0.30,
  tasaUnidad:   'EA',
  ...overrides,
});

describe('filtrarDeudasPagables', () => {
  it('retorna array vacío si no hay compromisos', () => {
    expect(filtrarDeudasPagables([])).toEqual([]);
  });

  it('excluye compromisos no-deuda', () => {
    const fijo = deudaBase({ id: 'f1', tipo: 'fijo' });
    expect(filtrarDeudasPagables([fijo])).toHaveLength(0);
  });

  it('excluye deudas inactivas', () => {
    const inactiva = deudaBase({ activo: false });
    expect(filtrarDeudasPagables([inactiva])).toHaveLength(0);
  });

  it('excluye deudas sin saldoTotal o saldo<=0', () => {
    const sinSaldo = deudaBase({ id: 'd1', saldoTotal: undefined });
    const cero     = deudaBase({ id: 'd2', saldoTotal: 0 });
    expect(filtrarDeudasPagables([sinSaldo, cero])).toHaveLength(0);
  });

  it('incluye deudas sin tasa (tasa=0 = sin interés)', () => {
    const sinTasa = deudaBase({ tasa: undefined });
    // tasaEADe() devuelve 0 para tasa undefined → sigue siendo una deuda pagable.
    expect(filtrarDeudasPagables([sinTasa])).toHaveLength(1);
    expect(filtrarDeudasPagables([sinTasa])[0].tasaEA).toBe(0);
  });

  it('incluye deudas con tasa=null (desconocida): simula con tasaEA 0', () => {
    const tasaNull = deudaBase({ tasa: null });
    expect(filtrarDeudasPagables([tasaNull])).toHaveLength(1);
    expect(filtrarDeudasPagables([tasaNull])[0].tasaEA).toBe(0);
  });

  it('marca tasaDesconocida=true para deuda-entidad con tasa null', () => {
    const tasaNull = deudaBase({ tasa: null });
    expect(filtrarDeudasPagables([tasaNull])[0].tasaDesconocida).toBe(true);
  });

  it('tasaDesconocida=false cuando la entidad tiene tasa registrada', () => {
    expect(filtrarDeudasPagables([deudaBase()])[0].tasaDesconocida).toBe(false);
  });

  it('tasaDesconocida=false para deuda-personal sin tasa (0 = sin interés real)', () => {
    const personal = deudaBase({ tipo: 'deuda-personal', tasa: 0, tasaUnidad: 'mensual' });
    expect(filtrarDeudasPagables([personal])[0].tasaDesconocida).toBe(false);
  });

  it('mapea al shape esperado', () => {
    const deuda = deudaBase();
    const [d] = filtrarDeudasPagables([deuda]);
    expect(d).toEqual({
      id:              'd1',
      descripcion:     'Tarjeta Visa',
      tipo:            'deuda-entidad',
      saldo:           1_000_000,
      tasaEA:          0.30,
      cuota:           200_000,
      tasaUnidad:      'EA',
      tasaDesconocida: false,
    });
  });

  it('convierte tasa mensual a EA para deuda-personal', () => {
    const gota = deudaBase({
      id: 'g1', tipo: 'deuda-personal', tasa: 0.10, tasaUnidad: 'mensual',
    });
    const [d] = filtrarDeudasPagables([gota]);
    // 10% mensual → EA ≈ 213.84%
    expect(d.tasaEA).toBeCloseTo(Math.pow(1.10, 12) - 1, 6);
  });

  it('tasa=0 (sin interés) es válida', () => {
    const sinInteres = deudaBase({ tasa: 0 });
    expect(filtrarDeudasPagables([sinInteres])).toHaveLength(1);
  });
});

describe('simularEstrategiaPago', () => {
  it('retorna ceros si no hay deudas', () => {
    const r = simularEstrategiaPago([], 100_000, 'avalancha');
    expect(r.meses).toBe(0);
    expect(r.completo).toBe(true);
    expect(r.orden).toEqual([]);
  });

  it('paga una sola deuda sin interés en saldo/cuota meses', () => {
    const deudas = [{ id: 'd1', descripcion: 'X', saldo: 1_000_000, tasaEA: 0, cuota: 100_000 }];
    const r = simularEstrategiaPago(deudas, 0, 'avalancha');
    expect(r.meses).toBe(10);
    expect(r.interesesTotales).toBe(0);
    expect(r.completo).toBe(true);
    expect(r.orden[0].mesPagado).toBe(10);
  });

  it('extra mensual acelera el pago', () => {
    const deudas = [{ id: 'd1', descripcion: 'X', saldo: 1_000_000, tasaEA: 0, cuota: 100_000 }];
    const sinExtra = simularEstrategiaPago(deudas, 0, 'avalancha');
    const conExtra = simularEstrategiaPago(deudas, 100_000, 'avalancha');
    expect(conExtra.meses).toBeLessThan(sinExtra.meses);
  });

  it('avalancha prioriza deuda con tasa más alta', () => {
    const deudas = [
      { id: 'baja',  descripcion: 'Baja',  saldo: 1_000_000, tasaEA: 0.10, cuota: 100_000 },
      { id: 'alta',  descripcion: 'Alta',  saldo: 1_000_000, tasaEA: 0.30, cuota: 100_000 },
    ];
    const r = simularEstrategiaPago(deudas, 100_000, 'avalancha');
    expect(r.orden[0].id).toBe('alta');
    expect(r.orden[1].id).toBe('baja');
    // La de tasa más alta se paga primero (mes menor).
    expect(r.orden[0].mesPagado).toBeLessThan(r.orden[1].mesPagado);
  });

  it('bolaNieve prioriza deuda con saldo más pequeño', () => {
    const deudas = [
      { id: 'grande', descripcion: 'Grande', saldo: 5_000_000, tasaEA: 0.30, cuota: 200_000 },
      { id: 'chica',  descripcion: 'Chica',  saldo: 500_000,   tasaEA: 0.10, cuota: 100_000 },
    ];
    const r = simularEstrategiaPago(deudas, 100_000, 'bolaNieve');
    expect(r.orden[0].id).toBe('chica');
    expect(r.orden[0].mesPagado).toBeLessThan(r.orden[1].mesPagado);
  });

  it('genera intereses positivos cuando tasaEA>0', () => {
    const deudas = [{ id: 'd1', descripcion: 'X', saldo: 1_000_000, tasaEA: 0.30, cuota: 100_000 }];
    const r = simularEstrategiaPago(deudas, 0, 'avalancha');
    expect(r.interesesTotales).toBeGreaterThan(0);
  });

  it('no excede MAX_MESES cuando aporte no cubre intereses (no loop infinito)', () => {
    const deudas = [{ id: 'd1', descripcion: 'X', saldo: 10_000_000, tasaEA: 0.50, cuota: 1, }];
    const r = simularEstrategiaPago(deudas, 0, 'avalancha');
    expect(r.completo).toBe(false);
    expect(r.meses).toBe(600);
  });
});

describe('compararEstrategias', () => {
  it('avalancha ≤ intereses que bolaNieve en escenario clásico', () => {
    const deudas = [
      { id: 'grande_alta',  descripcion: 'Grande Alta',  saldo: 5_000_000, tasaEA: 0.40, cuota: 200_000 },
      { id: 'chica_baja',   descripcion: 'Chica Baja',   saldo: 500_000,   tasaEA: 0.10, cuota: 50_000 },
    ];
    const r = compararEstrategias(deudas, 100_000);
    expect(r.avalancha.interesesTotales).toBeLessThanOrEqual(r.bolaNieve.interesesTotales);
    expect(r.mejor).toBe('avalancha');
    expect(r.ahorroIntereses).toBeGreaterThan(0);
  });

  it('empata cuando todas las deudas tienen misma tasa y saldo', () => {
    const deudas = [
      { id: 'a', descripcion: 'A', saldo: 1_000_000, tasaEA: 0.20, cuota: 100_000 },
      { id: 'b', descripcion: 'B', saldo: 1_000_000, tasaEA: 0.20, cuota: 100_000 },
    ];
    const r = compararEstrategias(deudas, 50_000);
    expect(r.mejor).toBe('empate');
    expect(r.ahorroIntereses).toBe(0);
  });

  it('una sola deuda: ambas estrategias dan idéntico resultado', () => {
    const deudas = [{ id: 'd1', descripcion: 'X', saldo: 1_000_000, tasaEA: 0.25, cuota: 100_000 }];
    const r = compararEstrategias(deudas, 0);
    expect(r.avalancha.meses).toBe(r.bolaNieve.meses);
    expect(r.avalancha.interesesTotales).toBeCloseTo(r.bolaNieve.interesesTotales, 2);
  });
});

// ── recomendarEstrategia() basada en simulación ────────────────────

describe('recomendarEstrategia', () => {
  // Helper: deuda pagable (shape de filtrarDeudasPagables).
  const dp = (o = {}) => ({
    id: 'd', descripcion: 'Deuda', saldo: 1_000_000, tasaEA: 0.20, cuota: 100_000, ...o,
  });
  // 10% mensual expresado como EA exacta (para reproducir el caso del usuario).
  const EA_10_MENSUAL = Math.pow(1.10, 12) - 1;

  it('una sola deuda no genera recomendación', () => {
    const r = recomendarEstrategia([dp()]);
    expect(r.estrategia).toBeNull();
    expect(r.razon).toBe('');
    expect(r.viable).toBe(true);
  });

  it('lista vacia o input invalido devuelve null y viable', () => {
    expect(recomendarEstrategia([]).estrategia).toBeNull();
    expect(recomendarEstrategia(null).estrategia).toBeNull();
    expect(recomendarEstrategia(undefined).viable).toBe(true);
  });

  it('ambas completan y todas sin interés: Bola de nieve', () => {
    const r = recomendarEstrategia([
      dp({ id: 'a', tasaEA: 0, saldo: 1_000_000, cuota: 100_000 }),
      dp({ id: 'b', tasaEA: 0, saldo: 500_000,   cuota: 100_000 }),
    ]);
    expect(r.estrategia).toBe('bolaNieve');
    expect(r.viable).toBe(true);
    expect(r.razon).toMatch(/no cobran inter[eé]s(es)?/i);
  });

  it('ambas completan y avalancha ahorra de forma material: Avalancha', () => {
    const r = recomendarEstrategia([
      dp({ id: 'cara',   tasaEA: 0.40, saldo: 5_000_000, cuota: 200_000 }),
      dp({ id: 'barata', tasaEA: 0.05, saldo: 500_000,   cuota: 50_000 }),
    ], 100_000);
    expect(r.estrategia).toBe('avalancha');
    expect(r.viable).toBe(true);
    expect(r.ahorroIntereses).toBeGreaterThan(0);
  });

  it('ambas completan con tasas iguales (empate): Bola de nieve', () => {
    const r = recomendarEstrategia([
      dp({ id: 'a', tasaEA: 0.10, saldo: 1_000_000, cuota: 100_000 }),
      dp({ id: 'b', tasaEA: 0.10, saldo: 1_000_000, cuota: 100_000 }),
    ], 50_000);
    expect(r.estrategia).toBe('bolaNieve');
    expect(r.viable).toBe(true);
  });

  it('D.11: única deuda con interés y avalancha material → la razón nombra que la elimina', () => {
    const r = recomendarEstrategia([
      dp({ id: 'cara', descripcion: 'Tarjeta',           tasaEA: 0.45, saldo: 5_000_000, cuota: 250_000 }),
      dp({ id: 'cero', descripcion: 'Préstamo familiar', tasaEA: 0,    saldo: 500_000,   cuota: 50_000 }),
    ], 100_000);
    expect(r.estrategia).toBe('avalancha');
    expect(r.razon).toContain('Tarjeta');
    expect(r.razon).toMatch(/única/i);
    expect(r.razon).toMatch(/elimina/i);
  });

  it('D.11: única deuda con interés que además es la más chica → Bola de nieve nombra que la primera elimina los intereses', () => {
    const r = recomendarEstrategia([
      dp({ id: 'chica-cara',  descripcion: 'Crédito tienda',    tasaEA: 0.30, saldo: 400_000,   cuota: 80_000 }),
      dp({ id: 'grande-cero', descripcion: 'Préstamo familiar', tasaEA: 0,    saldo: 2_000_000, cuota: 100_000 }),
    ], 50_000);
    expect(r.estrategia).toBe('bolaNieve');
    expect(r.razon).toContain('Crédito tienda');
    expect(r.razon).toMatch(/única que cobra intereses/i);
  });

  it('D.11: con varias deudas con interés la razón genérica no cambia', () => {
    const r = recomendarEstrategia([
      dp({ id: 'cara',   tasaEA: 0.40, saldo: 5_000_000, cuota: 200_000 }),
      dp({ id: 'barata', tasaEA: 0.05, saldo: 500_000,   cuota: 50_000 }),
    ], 100_000);
    expect(r.estrategia).toBe('avalancha');
    expect(r.razon).toMatch(/tasa más alta/i);
  });

  // Escenario reportado por el usuario: deuda al 10% mensual con cuota que no
  // cubre el interés + deuda sin interés. Ningún orden cierra el plan.
  it('plan inviable: no recomienda estrategia, devuelve diagnóstico', () => {
    const r = recomendarEstrategia([
      dp({ id: 'interes', descripcion: 'Crédito caro', saldo: 200_000, tasaEA: EA_10_MENSUAL, cuota: 10_000 }),
      dp({ id: 'cero',    descripcion: 'Préstamo',     saldo: 200_000, tasaEA: 0,             cuota: 20_000 }),
    ], 0);
    expect(r.viable).toBe(false);
    expect(r.estrategia).toBeNull();
    expect(r.diagnostico).not.toBeNull();
  });

  it('plan inviable: señala la deuda creciente (cuota < interés)', () => {
    const r = recomendarEstrategia([
      dp({ id: 'interes', descripcion: 'Crédito caro', saldo: 200_000, tasaEA: EA_10_MENSUAL, cuota: 10_000 }),
      dp({ id: 'cero',    descripcion: 'Préstamo',     saldo: 200_000, tasaEA: 0,             cuota: 20_000 }),
    ], 0);
    const ids = r.diagnostico.deudasCrecientes.map(d => d.id);
    expect(ids).toContain('interes');
    expect(ids).not.toContain('cero');
    const creciente = r.diagnostico.deudasCrecientes.find(d => d.id === 'interes');
    expect(creciente.deficitMensual).toBeCloseTo(10_000, 0); // 20k interés - 10k cuota
  });

  it('plan inviable: extraMinimo vuelve viable el plan y es mínimo en la grilla', () => {
    const deudas = [
      dp({ id: 'interes', saldo: 200_000, tasaEA: EA_10_MENSUAL, cuota: 10_000 }),
      dp({ id: 'cero',    saldo: 200_000, tasaEA: 0,             cuota: 20_000 }),
    ];
    const r = recomendarEstrategia(deudas, 0);
    const extra = r.diagnostico.extraMinimo;
    expect(extra).toBeGreaterThan(0);
    // Con el extra mínimo, el plan completa.
    expect(simularEstrategiaPago(deudas, extra, 'avalancha').completo).toBe(true);
    // Un escalón menos (10.000) ya no completa: confirma minimalidad en la grilla.
    if (extra >= 10_000) {
      expect(simularEstrategiaPago(deudas, extra - 10_000, 'avalancha').completo).toBe(false);
    }
  });

  it('un extra suficiente convierte un plan inviable en viable', () => {
    const deudas = [
      dp({ id: 'interes', saldo: 200_000, tasaEA: EA_10_MENSUAL, cuota: 10_000 }),
      dp({ id: 'cero',    saldo: 200_000, tasaEA: 0,             cuota: 20_000 }),
    ];
    expect(recomendarEstrategia(deudas, 0).viable).toBe(false);
    const conExtra = recomendarEstrategia(deudas, 500_000);
    expect(conExtra.viable).toBe(true);
    expect(conExtra.estrategia).not.toBeNull();
  });

  it('solo avalancha cierra el plan: la recomienda', () => {
    // Deuda tóxica con saldo grande y tasa muy alta. Bola la deja al final
    // (ataca primero la de menor saldo) y la tóxica crece sin cerrar; Avalancha
    // la ataca primero y sí completa el plan.
    const deudas = [
      dp({ id: 'toxica',  descripcion: 'Gota a gota', saldo: 1_000_000, tasaEA: EA_10_MENSUAL, cuota: 10_000 }),
      dp({ id: 'benigna', descripcion: 'Sin interés', saldo: 900_000,   tasaEA: 0,             cuota: 20_000 }),
    ];
    const avalancha = simularEstrategiaPago(deudas, 100_000, 'avalancha');
    const bola      = simularEstrategiaPago(deudas, 100_000, 'bolaNieve');
    // Precondición del escenario: avalancha cierra, bola no.
    expect(avalancha.completo).toBe(true);
    expect(bola.completo).toBe(false);
    const r = recomendarEstrategia(deudas, 100_000);
    expect(r.estrategia).toBe('avalancha');
    expect(r.viable).toBe(true);
  });

  it('nunca recomienda una estrategia cuyo plan no cierra (invariante)', () => {
    // Si bola completa, avalancha también (avalancha es óptima en intereses):
    // por tanto el motor jamás devuelve estrategia con viable=false.
    const r = recomendarEstrategia([
      dp({ id: 'a', tasaEA: 0.30, saldo: 3_000_000, cuota: 50_000 }),
      dp({ id: 'b', tasaEA: 0.10, saldo: 1_000_000, cuota: 30_000 }),
    ], 0);
    if (r.estrategia !== null) expect(r.viable).toBe(true);
  });
});

// ── recomendarPalanca() (D.15d) ────────────────────────────────────

describe('recomendarPalanca', () => {
  // Helper: deuda pagable (shape de filtrarDeudasPagables).
  const dp = (o = {}) => ({
    id: 'd', descripcion: 'Deuda', saldo: 1_000_000, tasaEA: 0.10, cuota: 100_000, ...o,
  });
  const dos = (a = {}, b = {}) => [
    dp({ id: 'a', cuota: 100_000, ...a }),
    dp({ id: 'b', cuota: 100_000, ...b }),
  ];

  it('lista vacía o inválida: sin recomendación', () => {
    for (const entrada of [[], null, undefined]) {
      const r = recomendarPalanca(entrada, { ingresoMensual: 3_000_000, fijosMensuales: 0 });
      expect(r.principal).toBeNull();
      expect(r.orden).toEqual([]);
      expect(r.capacidad).toBe(0);
      expect(r.tieneCapacidad).toBe(false);
      expect(r.razon).toBe('');
    }
  });

  it('capacidad = ingreso - fijos - Σ cuotas de deuda (margen libre real)', () => {
    const r = recomendarPalanca(dos(), { ingresoMensual: 3_000_000, fijosMensuales: 1_000_000 });
    // 3.000.000 - 1.000.000 - (100.000 + 100.000) = 1.800.000
    expect(r.capacidad).toBe(1_800_000);
    expect(r.tieneCapacidad).toBe(true);
  });

  it('con margen libre → principal Aumentar, aunque las tasas sean altas', () => {
    const r = recomendarPalanca(
      dos({ tasaEA: 0.30 }, { tasaEA: 0.30 }),
      { ingresoMensual: 3_000_000, fijosMensuales: 1_000_000 },
    );
    expect(r.principal).toBe('aumentar');
    expect(r.orden[0]).toBe('aumentar');
    // varias costosas: aumentar primero, consolidar segundo, renegociar tercero.
    expect(r.orden).toEqual(['aumentar', 'consolidar', 'renegociar']);
    expect(r.razon).toMatch(/dinero libre/i);
  });

  it('sin margen + varias deudas caras → principal Consolidar', () => {
    const r = recomendarPalanca(
      dos({ tasaEA: 0.30 }, { tasaEA: 0.30 }),
      { ingresoMensual: 500_000, fijosMensuales: 300_000 }, // capacidad 0
    );
    expect(r.tieneCapacidad).toBe(false);
    expect(r.principal).toBe('consolidar');
    expect(r.orden).toEqual(['consolidar', 'renegociar', 'aumentar']);
    expect(r.razon).toMatch(/un solo cr[eé]dito|consolid|unir/i);
  });

  it('sin margen + una sola deuda cara → principal Renegociar', () => {
    const r = recomendarPalanca(
      dos({ tasaEA: 0.30 }, { tasaEA: 0.10 }), // solo una supera el umbral
      { ingresoMensual: 500_000, fijosMensuales: 300_000 },
    );
    expect(r.principal).toBe('renegociar');
    expect(r.orden).toEqual(['renegociar', 'consolidar', 'aumentar']);
    expect(r.razon).toMatch(/tasa/i);
  });

  it('sin margen + sin tasas altas → principal Aumentar, con razón distinta', () => {
    const r = recomendarPalanca(
      dos({ tasaEA: 0 }, { tasaEA: 0 }),
      { ingresoMensual: 300_000, fijosMensuales: 200_000 }, // capacidad negativa
    );
    expect(r.principal).toBe('aumentar');
    // renegociar no está disponible con todas las tasas en 0%.
    expect(r.orden).toEqual(['aumentar', 'consolidar']);
    expect(r.razon).toMatch(/no cobran tasas altas/i);
  });

  it('capacidad negativa cuando ingreso < fijos + cuotas', () => {
    const r = recomendarPalanca(dos(), { ingresoMensual: 100_000, fijosMensuales: 200_000 });
    expect(r.capacidad).toBe(100_000 - 200_000 - 200_000); // -300.000
    expect(r.tieneCapacidad).toBe(false);
  });

  it('sin contexto: capacidad = -Σ cuotas, sin margen', () => {
    const r = recomendarPalanca(dos());
    expect(r.capacidad).toBe(-200_000);
    expect(r.tieneCapacidad).toBe(false);
  });

  it('disponibilidad: renegociar exige tasa > 0; consolidar exige ≥ 2 deudas', () => {
    // Una sola deuda: consolidar no aplica.
    const una = recomendarPalanca([dp({ tasaEA: 0.30 })], { ingresoMensual: 0, fijosMensuales: 0 });
    expect(una.orden).not.toContain('consolidar');
    expect(una.orden).toContain('aumentar');

    // Todas en 0%: renegociar no aplica.
    const cero = recomendarPalanca(dos({ tasaEA: 0 }, { tasaEA: 0 }), { ingresoMensual: 0, fijosMensuales: 0 });
    expect(cero.orden).not.toContain('renegociar');
  });

  it('umbral de capacidad: 20.000 exactos ya cuentan como margen', () => {
    // 2 cuotas de 100.000, fijos 0. ingreso 220.000 → capacidad 20.000 (umbral).
    const enUmbral = recomendarPalanca(dos({ tasaEA: 0 }, { tasaEA: 0 }), { ingresoMensual: 220_000, fijosMensuales: 0 });
    expect(enUmbral.capacidad).toBe(20_000);
    expect(enUmbral.tieneCapacidad).toBe(true);
    expect(enUmbral.razon).toMatch(/dinero libre/i);

    // Un peso menos ya no alcanza el umbral: cambia la razón.
    const bajoUmbral = recomendarPalanca(dos({ tasaEA: 0 }, { tasaEA: 0 }), { ingresoMensual: 219_999, fijosMensuales: 0 });
    expect(bajoUmbral.tieneCapacidad).toBe(false);
    expect(bajoUmbral.razon).toMatch(/no cobran tasas altas/i);
  });

  it('umbral de tasa alta: 25% EA cuenta como cara; 24% no', () => {
    const alta = recomendarPalanca(
      dos({ tasaEA: 0.25 }, { tasaEA: 0.10 }),
      { ingresoMensual: 500_000, fijosMensuales: 300_000 },
    );
    expect(alta.principal).toBe('renegociar'); // hay una deuda cara

    const noAlta = recomendarPalanca(
      dos({ tasaEA: 0.24 }, { tasaEA: 0.10 }),
      { ingresoMensual: 500_000, fijosMensuales: 300_000 },
    );
    expect(noAlta.principal).toBe('aumentar'); // ninguna supera el umbral
  });

  it('invariante: principal es siempre orden[0] y el orden solo trae palancas disponibles', () => {
    const escenarios = [
      recomendarPalanca(dos({ tasaEA: 0.30 }, { tasaEA: 0.30 }), { ingresoMensual: 3_000_000, fijosMensuales: 0 }),
      recomendarPalanca(dos({ tasaEA: 0.30 }, { tasaEA: 0.05 }), { ingresoMensual: 400_000, fijosMensuales: 300_000 }),
      recomendarPalanca(dos({ tasaEA: 0 }, { tasaEA: 0 }), { ingresoMensual: 0, fijosMensuales: 0 }),
    ];
    for (const r of escenarios) {
      expect(r.principal).toBe(r.orden[0]);
      const permitidas = ['aumentar', 'renegociar', 'consolidar'];
      for (const id of r.orden) expect(permitidas).toContain(id);
      // sin duplicados
      expect(new Set(r.orden).size).toBe(r.orden.length);
    }
  });
});

// ── nivelAlertaMora() (G.3.F5) ─────────────────────────────────────

describe('nivelAlertaMora()', () => {
  it('retorna null cuando el array esta vacio', () => {
    expect(nivelAlertaMora([])).toBeNull();
  });

  it('retorna "high" cuando al menos uno tiene diasRestantes <= 3', () => {
    expect(nivelAlertaMora([{ diasRestantes: 0 }])).toBe('high');
    expect(nivelAlertaMora([{ diasRestantes: 1 }])).toBe('high');
    expect(nivelAlertaMora([{ diasRestantes: 3 }])).toBe('high');
  });

  it('retorna "high" aunque haya mezcla de urgente y no urgente', () => {
    const proximos = [{ diasRestantes: 2 }, { diasRestantes: 5 }];
    expect(nivelAlertaMora(proximos)).toBe('high');
  });

  it('retorna "medium" cuando todos tienen diasRestantes entre 4 y 5', () => {
    expect(nivelAlertaMora([{ diasRestantes: 4 }])).toBe('medium');
    expect(nivelAlertaMora([{ diasRestantes: 5 }])).toBe('medium');
    expect(nivelAlertaMora([{ diasRestantes: 4 }, { diasRestantes: 5 }])).toBe('medium');
  });

  it('el umbral 3 es high y 4 es medium', () => {
    expect(nivelAlertaMora([{ diasRestantes: 3 }])).toBe('high');
    expect(nivelAlertaMora([{ diasRestantes: 4 }])).toBe('medium');
  });
});

// ── detectarFijosSinPagarEsteMes ──────────────────────────────────

describe('detectarFijosSinPagarEsteMes', () => {
  const fijo = (overrides = {}) => ({
    id: 'c1', descripcion: 'Arriendo', monto: 1_500_000,
    tipo: 'fijo', activo: true, diaPago: 1, frecuencia: 'Mensual',
    ...overrides,
  });

  it('devuelve [] con lista vacia', () => {
    expect(detectarFijosSinPagarEsteMes([], '2026-05-15')).toEqual([]);
  });

  it('devuelve [] si hoyISO es invalido', () => {
    expect(detectarFijosSinPagarEsteMes([fijo()], 'no-date')).toEqual([]);
    expect(detectarFijosSinPagarEsteMes([fijo()], null)).toEqual([]);
  });

  it('detecta fijo cuyo dia de pago ya paso', () => {
    // diaPago=5, hoy=15 → diasAtraso=10
    const result = detectarFijosSinPagarEsteMes([fijo({ diaPago: 5 })], '2026-05-15');
    expect(result).toHaveLength(1);
    expect(result[0].diasAtraso).toBe(10);
    expect(result[0].severidad).toBe('moderada');
  });

  it('no incluye fijo cuyo dia de pago aun no llego', () => {
    // diaPago=20, hoy=15 → diasAtraso=-5, no incluye
    const result = detectarFijosSinPagarEsteMes([fijo({ diaPago: 20 })], '2026-05-15');
    expect(result).toHaveLength(0);
  });

  it('detecta fijo con diaPago igual a hoy (diasAtraso=0)', () => {
    const result = detectarFijosSinPagarEsteMes([fijo({ diaPago: 15 })], '2026-05-15');
    expect(result).toHaveLength(1);
    expect(result[0].diasAtraso).toBe(0);
    expect(result[0].severidad).toBe('leve');
  });

  it('asigna severidad correctamente', () => {
    const hoy = '2026-05-20';
    // diasAtraso=1 → leve, 8 → moderada, 15 → urgente
    const r1 = detectarFijosSinPagarEsteMes([fijo({ diaPago: 19 })], hoy);
    const r2 = detectarFijosSinPagarEsteMes([fijo({ diaPago: 12 })], hoy);
    const r3 = detectarFijosSinPagarEsteMes([fijo({ diaPago: 5  })], hoy);
    expect(r1[0].severidad).toBe('leve');
    expect(r2[0].severidad).toBe('moderada');
    expect(r3[0].severidad).toBe('urgente');
  });

  it('ignora compromisos inactivos', () => {
    const result = detectarFijosSinPagarEsteMes(
      [fijo({ activo: false, diaPago: 1 })], '2026-05-15'
    );
    expect(result).toHaveLength(0);
  });

  it('ignora compromisos que no son fijo', () => {
    const result = detectarFijosSinPagarEsteMes(
      [fijo({ tipo: 'deuda-entidad', diaPago: 1 }), fijo({ tipo: 'deuda-personal', diaPago: 1 })],
      '2026-05-15'
    );
    expect(result).toHaveLength(0);
  });

  it('ordena por mayor atraso primero', () => {
    const compromisos = [
      fijo({ id: 'c1', descripcion: 'A', diaPago: 10 }),  // diasAtraso=5
      fijo({ id: 'c2', descripcion: 'B', diaPago: 1  }),  // diasAtraso=14
      fijo({ id: 'c3', descripcion: 'C', diaPago: 14 }),  // diasAtraso=1
    ];
    const result = detectarFijosSinPagarEsteMes(compromisos, '2026-05-15');
    expect(result[0].id).toBe('c2'); // mayor atraso primero
    expect(result[2].id).toBe('c3'); // menor atraso ultimo
  });

  it('respeta umbralDiasAtraso', () => {
    // diaPago=13, hoy=15 → diasAtraso=2. Con umbral=3, no incluye.
    const result = detectarFijosSinPagarEsteMes(
      [fijo({ diaPago: 13 })], '2026-05-15', { umbralDiasAtraso: 3 }
    );
    expect(result).toHaveLength(0);
  });

  it('no marca como vencido un fijo recién creado este mes después de su día de pago', () => {
    // Creado el 26 mayo con diaPago=15. Hoy 26. NO debe contar.
    const result = detectarFijosSinPagarEsteMes(
      [fijo({ diaPago: 15, fechaCreacion: '2026-05-26T10:00:00.000Z' })],
      '2026-05-26'
    );
    expect(result).toHaveLength(0);
  });
});

// ── detectarDeudasDurmiendo ───────────────────────────────────────

describe('detectarDeudasDurmiendo', () => {
  const deuda = (overrides = {}) => ({
    id: 'd1', descripcion: 'Credito banco',
    tipo: 'deuda-entidad', activo: true, diaPago: 5, frecuencia: 'Mensual',
    saldoTotal: 2_000_000, cuotaMensual: 500_000, tasa: 0.28, tasaUnidad: 'EA',
    fechaCreacion: '2024-01-01T00:00:00.000Z', // hace mucho
    ...overrides,
  });

  it('devuelve [] con lista vacia', () => {
    expect(detectarDeudasDurmiendo([], '2026-05-19')).toEqual([]);
  });

  it('devuelve [] si hoyISO es invalido', () => {
    expect(detectarDeudasDurmiendo([deuda()], 'no-date')).toEqual([]);
    expect(detectarDeudasDurmiendo([deuda()], null)).toEqual([]);
  });

  it('detecta deuda antigua con saldo pendiente', () => {
    // fechaCreacion hace 28 meses → durmiendo
    const result = detectarDeudasDurmiendo([deuda()], '2026-05-19');
    expect(result).toHaveLength(1);
    expect(result[0].severidad).toBe('alta'); // >6 meses
    expect(result[0].saldoTotal).toBe(2_000_000);
  });

  it('no incluye deuda reciente (< umbral meses)', () => {
    const result = detectarDeudasDurmiendo(
      [deuda({ fechaCreacion: '2026-04-20T00:00:00.000Z' })], '2026-05-19'
    );
    expect(result).toHaveLength(0);
  });

  it('no incluye deuda sin saldoTotal', () => {
    const result = detectarDeudasDurmiendo(
      [deuda({ saldoTotal: 0 })], '2026-05-19'
    );
    expect(result).toHaveLength(0);
  });

  it('no incluye deuda inactiva', () => {
    const result = detectarDeudasDurmiendo(
      [deuda({ activo: false })], '2026-05-19'
    );
    expect(result).toHaveLength(0);
  });

  it('ignora compromisos que no son deuda', () => {
    const result = detectarDeudasDurmiendo(
      [deuda({ tipo: 'fijo' })], '2026-05-19'
    );
    expect(result).toHaveLength(0);
  });

  it('incluye deuda-personal (no solo entidad)', () => {
    const result = detectarDeudasDurmiendo(
      [deuda({ tipo: 'deuda-personal' })], '2026-05-19'
    );
    expect(result).toHaveLength(1);
  });

  it('asigna severidad correctamente segun meses', () => {
    const hoy = '2026-05-19';
    const d1 = deuda({ id: 'd1', fechaCreacion: '2026-03-01T00:00:00.000Z' });
    const d2 = deuda({ id: 'd2', fechaCreacion: '2026-01-01T00:00:00.000Z' });
    const d3 = deuda({ id: 'd3', fechaCreacion: '2025-09-01T00:00:00.000Z' });
    const r1 = detectarDeudasDurmiendo([d1], hoy);
    const r2 = detectarDeudasDurmiendo([d2], hoy);
    const r3 = detectarDeudasDurmiendo([d3], hoy);
    expect(r1[0].severidad).toBe('baja');
    expect(r2[0].severidad).toBe('media');
    expect(r3[0].severidad).toBe('alta');
  });

  it('sugerencia "liquidar" cuando saldo <= cuota', () => {
    const result = detectarDeudasDurmiendo(
      [deuda({ saldoTotal: 400_000, cuotaMensual: 500_000 })], '2026-05-19'
    );
    expect(result[0].sugerencia).toBe('liquidar');
  });

  it('sugerencia "retomar" cuando saldo > cuota', () => {
    const result = detectarDeudasDurmiendo(
      [deuda({ saldoTotal: 2_000_000, cuotaMensual: 500_000 })], '2026-05-19'
    );
    expect(result[0].sugerencia).toBe('retomar');
  });

  it('ordena alta → media → baja, y por mayor saldo dentro del nivel', () => {
    const hoy = '2026-05-19';
    const compromisos = [
      deuda({ id: 'd1', saldoTotal: 1_000_000, fechaCreacion: '2026-03-01T00:00:00.000Z' }), // baja
      deuda({ id: 'd2', saldoTotal: 3_000_000, fechaCreacion: '2025-09-01T00:00:00.000Z' }), // alta
      deuda({ id: 'd3', saldoTotal: 2_000_000, fechaCreacion: '2025-09-01T00:00:00.000Z' }), // alta
    ];
    const result = detectarDeudasDurmiendo(compromisos, hoy);
    expect(result[0].id).toBe('d2'); // alta + mayor saldo
    expect(result[1].id).toBe('d3'); // alta + menor saldo
    expect(result[2].id).toBe('d1'); // baja
  });

  it('respeta mesesUmbral custom', () => {
    // fechaCreacion hace 3 meses. Con umbral=4, no incluye.
    const result = detectarDeudasDurmiendo(
      [deuda({ fechaCreacion: '2026-02-01T00:00:00.000Z' })],
      '2026-05-19',
      { mesesUmbral: 4 }
    );
    expect(result).toHaveLength(0);
  });
});

// ── detectarVencidosCompletos ─────────────────────────────────────

describe('detectarVencidosCompletos', () => {
  const comp = (overrides = {}) => ({
    id: 'c1', descripcion: 'Arriendo', monto: 1_500_000,
    tipo: 'fijo', activo: true, diaPago: 5, frecuencia: 'Mensual',
    ...overrides,
  });

  it('devuelve [] con lista vacia', () => {
    expect(detectarVencidosCompletos([], '2026-05-15')).toEqual([]);
  });

  it('devuelve [] si hoyISO es invalido', () => {
    expect(detectarVencidosCompletos([comp()], 'no-date')).toEqual([]);
    expect(detectarVencidosCompletos([comp()], null)).toEqual([]);
  });

  it('detecta los tres tipos vencidos: fijo, deuda-entidad y deuda-personal', () => {
    const result = detectarVencidosCompletos([
      comp({ id: 'a', tipo: 'fijo',           diaPago: 1 }),
      comp({ id: 'b', tipo: 'deuda-entidad',  diaPago: 1 }),
      comp({ id: 'c', tipo: 'deuda-personal', diaPago: 1 }),
    ], '2026-05-15');
    expect(result).toHaveLength(3);
    expect(result.map(r => r.tipo).sort()).toEqual(['deuda-entidad', 'deuda-personal', 'fijo']);
  });

  it('expone el tipo en cada item para el render', () => {
    const result = detectarVencidosCompletos(
      [comp({ tipo: 'deuda-entidad', diaPago: 2 })], '2026-05-15'
    );
    expect(result[0].tipo).toBe('deuda-entidad');
  });

  it('expone la cuota mensual como monto en deudas vencidas (regresión: mostraba $0)', () => {
    const result = detectarVencidosCompletos([
      comp({ id: 'a', tipo: 'fijo', diaPago: 1 }),
      comp({
        id: 'b', tipo: 'deuda-entidad', diaPago: 1,
        monto: undefined, cuotaMensual: 410_000, saldoTotal: 5_800_000,
      }),
    ], '2026-05-15');
    expect(result.find(r => r.id === 'a').monto).toBe(1_500_000);
    expect(result.find(r => r.id === 'b').monto).toBe(410_000);
  });

  it('no incluye compromisos cuyo dia de pago aun no llego', () => {
    // diaPago=20, hoy=15 → diasAtraso=-5
    expect(detectarVencidosCompletos(
      [comp({ diaPago: 20 })], '2026-05-15'
    )).toHaveLength(0);
  });

  it('ignora compromisos inactivos sin importar el tipo', () => {
    const result = detectarVencidosCompletos([
      comp({ activo: false, tipo: 'fijo',  diaPago: 1 }),
      comp({ activo: false, tipo: 'deuda', diaPago: 1 }),
    ], '2026-05-15');
    expect(result).toHaveLength(0);
  });

  it('asigna severidad: leve (<=3), moderada (4-10), urgente (>10)', () => {
    const hoy = '2026-05-20';
    const r1 = detectarVencidosCompletos([comp({ diaPago: 18 })], hoy); // 2 → leve
    const r2 = detectarVencidosCompletos([comp({ diaPago: 12 })], hoy); // 8 → moderada
    const r3 = detectarVencidosCompletos([comp({ diaPago: 3  })], hoy); // 17 → urgente
    expect(r1[0].severidad).toBe('leve');
    expect(r2[0].severidad).toBe('moderada');
    expect(r3[0].severidad).toBe('urgente');
  });

  it('ordena por mayor atraso primero', () => {
    const result = detectarVencidosCompletos([
      comp({ id: 'a', diaPago: 10 }), // 5 días
      comp({ id: 'b', diaPago: 1  }), // 14 días
      comp({ id: 'c', diaPago: 14 }), // 1 día
    ], '2026-05-15');
    expect(result.map(r => r.id)).toEqual(['b', 'a', 'c']);
  });

  it('respeta umbralDiasAtraso', () => {
    // diaPago=13, hoy=15 → 2 días. Con umbral=3, no incluye.
    expect(detectarVencidosCompletos(
      [comp({ diaPago: 13 })], '2026-05-15', { umbralDiasAtraso: 3 }
    )).toHaveLength(0);
  });

  it('no marca como vencido un compromiso recién creado este mes después del día de pago', () => {
    // Creado el 26 de mayo con diaPago=15. Hoy es 26. NO debe contar como mora:
    // el ciclo del 15 de mayo no le aplicaba (el compromiso aún no existía).
    const result = detectarVencidosCompletos(
      [comp({ diaPago: 15, fechaCreacion: '2026-05-26T10:00:00.000Z' })],
      '2026-05-26'
    );
    expect(result).toHaveLength(0);
  });

  it('sí marca como vencido si fechaCreacion es de un mes anterior', () => {
    // Creado en abril, hoy 26 mayo, diaPago=15 → debe contar como vencido.
    const result = detectarVencidosCompletos(
      [comp({ diaPago: 15, fechaCreacion: '2026-04-10T10:00:00.000Z' })],
      '2026-05-26'
    );
    expect(result).toHaveLength(1);
    expect(result[0].diasAtraso).toBe(11);
  });

  it('sí marca como vencido si fechaCreacion es del mismo mes pero anterior al día de pago', () => {
    // Creado el 5 de mayo con diaPago=15. Hoy 26 → vencido (lleva 11 días).
    const result = detectarVencidosCompletos(
      [comp({ diaPago: 15, fechaCreacion: '2026-05-05T10:00:00.000Z' })],
      '2026-05-26'
    );
    expect(result).toHaveLength(1);
    expect(result[0].diasAtraso).toBe(11);
  });

  it('mantiene el comportamiento legacy cuando el compromiso no tiene fechaCreacion', () => {
    // Compromisos creados antes de que el campo existiera (o importados) siguen
    // funcionando: si diaPago ya pasó, se marca vencido.
    const result = detectarVencidosCompletos(
      [{ id: 'x', descripcion: 'Legacy', monto: 100, tipo: 'fijo',
         activo: true, diaPago: 5, frecuencia: 'Mensual' }],
      '2026-05-26'
    );
    expect(result).toHaveLength(1);
  });
});

// ── vencidosSinPagar (CAL.5b) ─────────────────────────────────────

describe('vencidosSinPagar', () => {
  const fijo = { id: 'f1', descripcion: 'Arriendo', tipo: 'fijo', monto: 900_000,
                 activo: true, diaPago: 5, frecuencia: 'Mensual' };
  const deuda = { id: 'd1', descripcion: 'Visa', tipo: 'deuda-entidad', cuotaMensual: 300_000,
                  saldoTotal: 2_000_000, activo: true, diaPago: 5, frecuencia: 'Mensual' };

  it('sin gastos devuelve lo mismo que detectarVencidosCompletos', () => {
    expect(vencidosSinPagar([fijo, deuda], [], '2026-06-15').map(v => v.id))
      .toEqual(detectarVencidosCompletos([fijo, deuda], '2026-06-15').map(v => v.id));
  });

  it('esconde el fijo que ya tiene un gasto vinculado este mes', () => {
    const gastos = [{ id: 'g1', compromisoId: 'f1', fecha: '2026-06-05', monto: 900_000 }];
    expect(vencidosSinPagar([fijo, deuda], gastos, '2026-06-15').map(v => v.id)).toEqual(['d1']);
  });

  it('un gasto de otro mes no esconde nada', () => {
    const gastos = [{ id: 'g1', compromisoId: 'f1', fecha: '2026-05-05', monto: 900_000 }];
    expect(vencidosSinPagar([fijo], gastos, '2026-06-15').map(v => v.id)).toEqual(['f1']);
  });

  it('la deuda con abono PARCIAL sigue pendiente; solo sale cuando cubre la cuota', () => {
    const parcial = [{ id: 'g1', compromisoId: 'd1', fecha: '2026-06-07', monto: 100_000 }];
    expect(vencidosSinPagar([deuda], parcial, '2026-06-15').map(v => v.id)).toEqual(['d1']);

    const completo = [{ id: 'g1', compromisoId: 'd1', fecha: '2026-06-07', monto: 300_000 }];
    expect(vencidosSinPagar([deuda], completo, '2026-06-15')).toEqual([]);
  });

  it('tolera entradas inválidas y hoyISO sin forma de fecha', () => {
    expect(vencidosSinPagar([], [], '2026-06-15')).toEqual([]);
    expect(vencidosSinPagar([fijo], null, '2026-06-15').map(v => v.id)).toEqual(['f1']);
  });
});

// ── agruparPorDiasRestantes ───────────────────────────────────────

describe('agruparPorDiasRestantes', () => {
  it('devuelve [] con lista vacia', () => {
    expect(agruparPorDiasRestantes([])).toEqual([]);
    expect(agruparPorDiasRestantes(null)).toEqual([]);
  });

  it('agrupa por dia y etiqueta: Hoy / Mañana / En N días', () => {
    const result = agruparPorDiasRestantes([
      { id: 'a', diasRestantes: 0 },
      { id: 'b', diasRestantes: 1 },
      { id: 'c', diasRestantes: 3 },
    ]);
    expect(result.map(g => g.label)).toEqual(['Hoy', 'Mañana', 'En 3 días']);
  });

  it('fusiona items del mismo dia en un solo grupo', () => {
    const result = agruparPorDiasRestantes([
      { id: 'a', diasRestantes: 0 },
      { id: 'b', diasRestantes: 0 },
      { id: 'c', diasRestantes: 2 },
    ]);
    expect(result).toHaveLength(2);
    expect(result[0].items).toHaveLength(2);
    expect(result[1].items).toHaveLength(1);
  });

  it('ordena los grupos por dias ascendente', () => {
    const result = agruparPorDiasRestantes([
      { diasRestantes: 5 },
      { diasRestantes: 1 },
      { diasRestantes: 0 },
    ]);
    expect(result.map(g => g.dias)).toEqual([0, 1, 5]);
  });

  it('descarta items con diasRestantes no entero o negativo', () => {
    const result = agruparPorDiasRestantes([
      { diasRestantes: 0 },
      { diasRestantes: -1 },
      { diasRestantes: 1.5 },
      { diasRestantes: 'foo' },
    ]);
    expect(result).toHaveLength(1);
    expect(result[0].items).toHaveLength(1);
  });
});

// ── sumarMontos (IN.1) ────────────────────────────────────────────

describe('sumarMontos', () => {
  it('devuelve 0 con lista vacia, nula o invalida', () => {
    expect(sumarMontos([])).toBe(0);
    expect(sumarMontos(null)).toBe(0);
    expect(sumarMontos(undefined)).toBe(0);
    expect(sumarMontos('foo')).toBe(0);
  });

  it('suma el campo monto de cada item', () => {
    const items = [{ monto: 100_000 }, { monto: 50_000 }, { monto: 25_000 }];
    expect(sumarMontos(items)).toBe(175_000);
  });

  it('usa cuotaMensual cuando monto no esta presente (deudas, v6)', () => {
    const items = [{ monto: 100_000 }, { cuotaMensual: 300_000 }];
    expect(sumarMontos(items)).toBe(400_000);
  });

  it('ignora items sin monto ni cuotaMensual valido', () => {
    const items = [{ monto: 100_000 }, { descripcion: 'sin cifra' }, { monto: NaN }];
    expect(sumarMontos(items)).toBe(100_000);
  });
});

// ── aplicarAbonoASaldo() (ADR 002) ───────────────────────────────

describe('aplicarAbonoASaldo()', () => {
  it('resta el monto del saldo', () => {
    expect(aplicarAbonoASaldo(1_000_000, 200_000)).toBe(800_000);
  });

  it('monto > saldo: devuelve 0 (no negativo)', () => {
    expect(aplicarAbonoASaldo(100_000, 500_000)).toBe(0);
  });

  it('monto = saldo: devuelve 0 exacto', () => {
    expect(aplicarAbonoASaldo(500_000, 500_000)).toBe(0);
  });

  it('monto = 0: devuelve saldo intacto', () => {
    expect(aplicarAbonoASaldo(800_000, 0)).toBe(800_000);
  });

  it('saldo NaN: devuelve 0', () => {
    expect(aplicarAbonoASaldo(NaN, 100_000)).toBe(0);
    expect(aplicarAbonoASaldo(undefined, 100_000)).toBe(0);
  });

  it('monto NaN: devuelve 0 (resultado seguro, no propaga NaN)', () => {
    expect(aplicarAbonoASaldo(500_000, NaN)).toBe(0);
    expect(aplicarAbonoASaldo(500_000, undefined)).toBe(0);
  });
});

// ── revertirAbonoDeSaldo() ───────────────────────────────────────

describe('revertirAbonoDeSaldo()', () => {
  it('suma monto al saldo', () => {
    expect(revertirAbonoDeSaldo(300_000, 200_000)).toBe(500_000);
  });

  it('saldo 0: devuelve el monto restaurado', () => {
    expect(revertirAbonoDeSaldo(0, 500_000)).toBe(500_000);
  });

  it('saldo NaN: devuelve el monto', () => {
    expect(revertirAbonoDeSaldo(NaN, 200_000)).toBe(200_000);
    expect(revertirAbonoDeSaldo(undefined, 200_000)).toBe(200_000);
  });

  it('monto NaN: devuelve el saldo intacto', () => {
    expect(revertirAbonoDeSaldo(500_000, NaN)).toBe(500_000);
  });
});

// ── ajustarMontoAbono() ──────────────────────────────────────────

describe('ajustarMontoAbono()', () => {
  it('monto < saldo: monto pasa intacto, no salda', () => {
    expect(ajustarMontoAbono(200_000, 1_000_000))
      .toEqual({ montoAjustado: 200_000, saldaDeuda: false });
  });

  it('monto = saldo: monto pasa intacto, salda', () => {
    expect(ajustarMontoAbono(500_000, 500_000))
      .toEqual({ montoAjustado: 500_000, saldaDeuda: true });
  });

  it('monto > saldo: monto se capa al saldo, salda', () => {
    expect(ajustarMontoAbono(1_500_000, 500_000))
      .toEqual({ montoAjustado: 500_000, saldaDeuda: true });
  });

  it('monto = 0: monto ajustado 0, no salda', () => {
    expect(ajustarMontoAbono(0, 500_000))
      .toEqual({ montoAjustado: 0, saldaDeuda: false });
  });

  it('monto negativo: monto ajustado 0, no salda', () => {
    expect(ajustarMontoAbono(-1000, 500_000))
      .toEqual({ montoAjustado: 0, saldaDeuda: false });
  });

  it('saldo 0: monto ajustado 0, considera deuda saldada', () => {
    expect(ajustarMontoAbono(100_000, 0))
      .toEqual({ montoAjustado: 0, saldaDeuda: true });
  });

  it('monto NaN: monto ajustado 0, no salda', () => {
    expect(ajustarMontoAbono(NaN, 500_000))
      .toEqual({ montoAjustado: 0, saldaDeuda: false });
  });
});

// ── consecuenciaDeAbono() (GAS.2c, ADR 062) ──────────────────────

describe('consecuenciaDeAbono()', () => {
  it('deuda saldada: gana a cualquier saldo restante', () => {
    const r = consecuenciaDeAbono({ saldaDeuda: true, saldoRestante: 0, ocultarSaldo: false });
    expect(r).toEqual({ texto: 'Deuda saldada.', tono: 'ok' });
  });

  it('deuda no saldada: muestra el saldo restante', () => {
    const r = consecuenciaDeAbono({ saldaDeuda: false, saldoRestante: 300_000, ocultarSaldo: false });
    expect(r).toEqual({ texto: 'Te quedan $300.000 por pagar.', tono: 'ok' });
  });

  it('ojo de privacidad activo: ninguna cifra, ni saldada ni restante', () => {
    expect(consecuenciaDeAbono({ saldaDeuda: true, saldoRestante: 0, ocultarSaldo: true })).toBeNull();
    expect(consecuenciaDeAbono({ saldaDeuda: false, saldoRestante: 300_000, ocultarSaldo: true })).toBeNull();
  });
});

// ── validarAbono() ───────────────────────────────────────────────

const deudaValida = (overrides = {}) => ({
  id:           'd1',
  descripcion:  'Tarjeta Visa',
  tipo:         'deuda-entidad',
  saldoTotal:   1_500_000,
  cuotaMensual: 200_000,
  tasa:         0.28,
  tasaUnidad:   'EA',
  frecuencia:   'Mensual',
  diaPago:      15,
  activo:       true,
  ...overrides,
});

const abonoValido = (overrides = {}) => ({
  monto:     '200000',
  cuentaId:  'cta1',
  fecha:     '2026-05-27',
  ...overrides,
});

describe('validarAbono()', () => {
  it('todos los campos OK: devuelve []', () => {
    expect(validarAbono(abonoValido(), deudaValida())).toEqual([]);
  });

  it('monto faltante: error', () => {
    const errs = validarAbono(abonoValido({ monto: '' }), deudaValida());
    expect(errs.some(e => /cuánto abonas/i.test(e))).toBe(true);
  });

  it('monto 0: error', () => {
    const errs = validarAbono(abonoValido({ monto: '0' }), deudaValida());
    expect(errs.some(e => /cuánto abonas/i.test(e))).toBe(true);
  });

  it('monto negativo: error', () => {
    const errs = validarAbono(abonoValido({ monto: '-100' }), deudaValida());
    expect(errs.some(e => /cuánto abonas/i.test(e))).toBe(true);
  });

  it('cuentaId vacío: error (selector de tarjetas restaurado en el form)', () => {
    const errs = validarAbono(abonoValido({ cuentaId: '' }), deudaValida());
    expect(errs.some(e => /cuenta/i.test(e))).toBe(true);
  });

  it('fecha vacía: error', () => {
    const errs = validarAbono(abonoValido({ fecha: '' }), deudaValida());
    expect(errs.some(e => /elige la fecha/i.test(e))).toBe(true);
  });

  it('fecha mal formateada: error de formato', () => {
    const errs = validarAbono(abonoValido({ fecha: '27/05/2026' }), deudaValida());
    expect(errs.some(e => /calendario/i.test(e))).toBe(true);
  });

  it('deuda null: error', () => {
    const errs = validarAbono(abonoValido(), null);
    expect(errs.some(e => /no se encontró esa deuda/i.test(e))).toBe(true);
  });

  it('compromiso tipo "fijo" no es deuda: error', () => {
    const fijo = deudaValida({ tipo: 'fijo' });
    const errs = validarAbono(abonoValido(), fijo);
    expect(errs.some(e => /solo puedes abonar a una deuda/i.test(e))).toBe(true);
  });

  it('deuda inactiva (archivada): error', () => {
    const archivada = deudaValida({ activo: false });
    const errs = validarAbono(abonoValido(), archivada);
    expect(errs.some(e => /archivada/i.test(e))).toBe(true);
  });

  it('deuda con saldo 0: error de ya saldada', () => {
    const saldada = deudaValida({ saldoTotal: 0 });
    const errs = validarAbono(abonoValido(), saldada);
    expect(errs.some(e => /saldada/i.test(e))).toBe(true);
  });

  it('acumula múltiples errores en una sola pasada', () => {
    const errs = validarAbono({ monto: '0', fecha: '' }, null);
    expect(errs.length).toBeGreaterThanOrEqual(3);
  });
});

// ── renderFormAbono() - formulario ───────────────────────────────

describe('renderFormAbono() - formulario', () => {
  const deuda = {
    id: 'd1',
    descripcion: 'Tarjeta de crédito',
    tipo: 'deuda-entidad',
    saldoTotal: 2_000_000,
    cuotaMensual: 200_000,
    activo: true,
  };

  const cuenta = (id, nombre, saldo = 500_000) => ({
    id, nombre, saldo, banco: 'Nequi', tipo: 'Ahorros', activa: true,
  });

  beforeEach(() => {
    S.cuentas = [];
  });

  it('sin cuentas: estado vacío con CTA que lleva a crear la cuenta, sin form', () => {
    S.cuentas = [];
    const html = renderFormAbono(deuda);
    expect(html).not.toContain('form-abono');
    expect(html).toContain('cuenta activa');
    // No se queda en informar: ofrece la acción directa para resolver el bloqueo.
    expect(html).toContain('data-action="ir-a-crear-cuenta"');
    expect(html).toContain('Crear una cuenta');
  });

  it('con cuentas: muestra el form (monto/fecha) con selector de tarjetas', () => {
    S.cuentas = [
      cuenta('c1', 'Bancolombia', 1_000_000),
      cuenta('c2', 'Nequi'),
    ];
    const html = renderFormAbono(deuda);
    expect(html).toContain('form-abono');
    expect(html).toContain('name="monto"');
    // Selector de tarjetas restaurado: una cuenta cubre, si no hay reparto-fallback.
    expect(html).toContain('name="cuentaId"');
    expect(html).toContain('cuenta-sel__lista');
    expect(html).toContain('value="c1"');
    expect(html).toContain('value="c2"');
  });

  it('D.15a: incluye el refuerzo psicológico antes de los botones del modal', () => {
    S.cuentas = [cuenta('c1', 'Bancolombia', 1_000_000)];
    const html = renderFormAbono(deuda);
    expect(html).toContain('un paso real hacia quedar libre de esta deuda');
    const posRefuerzo = html.indexOf('paso real hacia quedar libre');
    const posFooter   = html.indexOf('modal__footer');
    expect(posRefuerzo).toBeGreaterThan(-1);
    expect(posRefuerzo).toBeLessThan(posFooter);
  });

  it('LEC.4b (ADR 228 D9): desde un recibo trae su monto, su fecha y su nota; una fecha futura no entra', () => {
    S.cuentas = [cuenta('c1', 'Bancolombia', 1_000_000)];
    const d = document.createElement('div');
    d.innerHTML = renderFormAbono(deuda, { monto: 350_000, fecha: '2000-01-15', nota: 'Pago tarjeta' });
    expect(d.querySelector('#abono-monto').value).toBe('350.000');
    expect(d.querySelector('.abono-monto .form-hint').textContent).toContain('El valor del recibo');
    expect(d.querySelector('#abono-fecha').value).toBe('2000-01-15');
    expect(d.querySelector('#abono-nota').value).toBe('Pago tarjeta');
    expect(d.querySelector('[data-abono-remate]').textContent).toBe('Abonar $350.000');

    d.innerHTML = renderFormAbono(deuda, { monto: 350_000, fecha: '2999-01-01' });
    expect(d.querySelector('#abono-fecha').value).not.toBe('2999-01-01');
    // Sin recibo, como siempre: la cuota.
    d.innerHTML = renderFormAbono(deuda);
    expect(d.querySelector('#abono-monto').value).toBe('200.000');
    expect(d.querySelector('#abono-nota').value).toBe('');
  });

  // ── BUG-018: la fecha por defecto es la local, no la UTC ────────
  describe('fecha por defecto en hora Colombia (BUG-018)', () => {
    const tzOriginal = process.env.TZ;

    afterEach(() => {
      // Sin TZ previa, asignar `undefined` deja la cadena "undefined" en el
      // entorno y Node cae a UTC para el resto del archivo: los describe de
      // abajo calculan "mañana" con la fecha local del import y lo comparan
      // contra un render que ya corre en UTC, así que después de las 7 p.m.
      // en Bogotá "mañana" pasa a ser "hoy" y el panel lo oculta (IN.7).
      if (tzOriginal === undefined) delete process.env.TZ;
      else                          process.env.TZ = tzOriginal;
      vi.useRealTimers();
    });

    it('a las 11:50 p.m. hora Colombia la fecha por defecto sigue siendo HOY', () => {
      // Reproducción exacta del reporte: abono del 24 de julio a las 11:50 p.m.
      // quedaba guardado y visible en Movimientos como "25 de julio".
      process.env.TZ = 'America/Bogota';
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-07-25T04:50:00.000Z')); // 24 jul 23:50 en Bogotá

      // La lectura UTC, que es la que fallaba, da el día siguiente.
      expect(new Date().toISOString().slice(0, 10)).toBe('2026-07-25');
      expect(new Date().getDate()).toBe(24);

      S.cuentas = [cuenta('c1', 'Bancolombia', 1_000_000)];
      expect(renderFormAbono(deuda)).toContain('value="2026-07-24"');
    });

    it('de día la fecha local y la UTC coinciden y no cambia nada', () => {
      process.env.TZ = 'America/Bogota';
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-07-24T15:00:00.000Z')); // 24 jul 10:00 en Bogotá

      S.cuentas = [cuenta('c1', 'Bancolombia', 1_000_000)];
      expect(renderFormAbono(deuda)).toContain('value="2026-07-24"');
    });
  });
});

// ── renderFormDeuda() - selector de tipo de obligación ────────────

describe('renderFormDeuda() - selector de categoría', () => {
  // FORM.1b (ADR 042 D4): la categoría son chips de ícono (radios reales
  // name="categoria"), no un <select>. El contrato de datos no cambia.

  it('incluye un chip (radio + ícono) por cada categoría de CATEGORIAS_DEUDA (ID.3)', () => {
    const html = renderFormDeuda('deuda-entidad');
    expect(html).not.toContain('<select id="comp-categoria"');
    for (const c of CATEGORIAS_DEUDA) {
      expect(html).toContain(`value="${c}"`);
      // GAS.15b: los chips dicen la etiqueta del lienzo ("Estudio"); el valor no cambia.
      expect(html).toContain(`>${etiquetaCategoriaDeuda(c)}</span>`);
    }
  });

  it('D.10: entidad usa catálogo de producto, personal usa catálogo de relación', () => {
    const htmlEntidad  = renderFormDeuda('deuda-entidad');
    const htmlPersonal = renderFormDeuda('deuda-personal');
    expect(htmlEntidad).toContain('Libre inversión');
    expect(htmlEntidad).not.toContain('Familiar');
    for (const c of CATEGORIAS_DEUDA_PERSONAL.filter(c => c !== 'Natillera')) {
      expect(htmlPersonal).toContain(`value="${c}"`);
    }
    // ADR 259 D5: la natillera es ahorro; solo la ve quien ya la tenía.
    expect(htmlPersonal).not.toContain('value="Natillera"');
    expect(htmlPersonal).not.toContain('Tarjeta de crédito');
  });

  it('en modo edición marca el chip de la categoría guardada', () => {
    const deuda = {
      id: 'd1', descripcion: 'Tarjeta Visa', tipo: 'deuda-entidad',
      saldoTotal: 2_000_000, cuotaMensual: 200_000, frecuencia: 'Mensual',
      diaPago: 5, categoria: 'Tarjeta de crédito', activo: true,
    };
    const html = renderFormDeuda('deuda-entidad', deuda);
    expect(html).toMatch(/value="Tarjeta de crédito"[^>]*checked/);
  });

  it('en modo creación ningún chip de categoría viene marcado', () => {
    const html = renderFormDeuda('deuda-personal');
    const div = document.createElement('div');
    div.innerHTML = html;
    const marcados = div.querySelectorAll('input[name="categoria"]:checked');
    expect(marcados).toHaveLength(0);
  });

  it('D.13: la cuota es opcional (sin required) solo en el form personal', () => {
    const htmlEntidad  = renderFormDeuda('deuda-entidad');
    const htmlPersonal = renderFormDeuda('deuda-personal');
    const cuotaEntidad  = htmlEntidad.match(/<input id="comp-cuota"[\s\S]*?\/>/)[0];
    const cuotaPersonal = htmlPersonal.match(/<input id="comp-cuota"[\s\S]*?\/>/)[0];
    expect(cuotaEntidad).toContain('required');
    expect(cuotaPersonal).not.toContain('required');
  });

  // ── D.15b: reorden del form (categoría/tipo antes que descripción) ──

  it('DEU.2 (ADR 208): con una persona, el nombre se escribe en el papel y quién es para ti es otra pregunta', () => {
    const div = document.createElement('div');
    div.innerHTML = renderFormDeuda('deuda-personal');
    const quien = div.querySelector('[data-pregunta-id="nombre"]');
    expect(quien.querySelector('#comp-descripcion')).not.toBeNull();
    expect('papelEscribe' in quien.dataset).toBe(true);
    expect(quien.querySelector('input[name="categoria"]')).toBeNull();
    expect(div.querySelector('[data-pregunta-id="relacion"] input[name="categoria"]')).not.toBeNull();
  });

  it('FORM.1a/D2 se aplica también aquí: el saldo total vive en un monto hero', () => {
    const html = renderFormDeuda('deuda-entidad');
    expect(html).toContain('monto-hero__box');
    expect(html).toContain('input--big-amount');
  });

  it('FORM.1b: el segmented Entidad/Personal solo aparece al crear, no al editar', () => {
    const deuda = {
      id: 'd1', descripcion: 'Tarjeta Visa', tipo: 'deuda-entidad',
      saldoTotal: 2_000_000, cuotaMensual: 200_000, frecuencia: 'Mensual',
      diaPago: 5, categoria: 'Tarjeta de crédito', activo: true,
    };
    const htmlCrear = renderFormDeuda('deuda-entidad');
    const htmlEditar = renderFormDeuda('deuda-entidad', deuda);
    // GAS.15b: "¿Con quién es?" del lienzo, en lugar del segmented.
    expect(htmlCrear).toContain('class="deuda-con"');
    expect(htmlEditar).not.toContain('class="deuda-con"');
  });

  it('D.15b: el hint de bajo valor "si es una tienda que te fía" se retiró del form personal', () => {
    const html = renderFormDeuda('deuda-personal');
    expect(html).not.toContain('tienda que te fía');
    // El campo de categoría personal ya lista "Fiado" como opción: no hace
    // falta un hint aparte que lo repita.
    expect(html).toContain('Fiado');
  });

  it('D.15b: el hint de tasa desconocida (D.12) se conserva íntegro', () => {
    const html = renderFormDeuda('deuda-entidad');
    expect(html).toContain('¿No conoces tu tasa?');
    expect(html).toContain('comp-tasa-hint');
  });
});

// ── CAT.2d: picker de ícono para la categoría 'Otra'/'Otro' ───────

describe('renderFormDeuda() - picker de ícono (CAT.2d)', () => {
  it('en modo creación, el grupo del picker viene oculto (ninguna categoría elegida aún)', () => {
    const html = renderFormDeuda('deuda-entidad');
    const grupo = html.match(/<div class="form-group"[^>]*id="grupo-comp-icono"[^>]*>/)[0];
    expect(grupo).toContain('hidden');
  });

  it('en modo edición con categoría "Otra" (entidad), el grupo viene visible y con el ícono guardado', () => {
    const deuda = {
      id: 'd1', descripcion: 'Deuda rara', tipo: 'deuda-entidad',
      saldoTotal: 500_000, cuotaMensual: 50_000, frecuencia: 'Mensual',
      diaPago: 5, categoria: 'Otra', icono: 'c-avion', activo: true,
    };
    const html = renderFormDeuda('deuda-entidad', deuda);
    const grupo = html.match(/<div class="form-group"[^>]*id="grupo-comp-icono"[^>]*>/)[0];
    expect(grupo).not.toContain('hidden');
    expect(html).toContain('aria-pressed="true"');
  });

  it('en modo edición con categoría "Otro" (personal), el grupo viene visible', () => {
    const deuda = {
      id: 'd1', descripcion: 'Préstamo raro', tipo: 'deuda-personal',
      saldoTotal: 500_000, cuotaMensual: 50_000, frecuencia: 'Mensual',
      diaPago: 5, categoria: 'Otro', icono: 'c-pesa', activo: true,
    };
    const html = renderFormDeuda('deuda-personal', deuda);
    const grupo = html.match(/<div class="form-group"[^>]*id="grupo-comp-icono"[^>]*>/)[0];
    expect(grupo).not.toContain('hidden');
  });

  it('en modo edición con una categoría fija (no "Otra"), el grupo del picker queda oculto', () => {
    const deuda = {
      id: 'd1', descripcion: 'Tarjeta Visa', tipo: 'deuda-entidad',
      saldoTotal: 500_000, cuotaMensual: 50_000, frecuencia: 'Mensual',
      diaPago: 5, categoria: 'Tarjeta de crédito', activo: true,
    };
    const html = renderFormDeuda('deuda-entidad', deuda);
    const grupo = html.match(/<div class="form-group"[^>]*id="grupo-comp-icono"[^>]*>/)[0];
    expect(grupo).toContain('hidden');
  });

  it('el picker usa el catálogo compartido ICONOS_CATEGORIA_PERSONALIZADA (mismo id que Gastos/Metas/Apartados)', () => {
    const html = renderFormDeuda('deuda-entidad');
    expect(html).toContain('data-icono-picker="comp-icono"');
  });
});

// ── MC.13e-2c: nota opcional (mismo patrón que Meta/Apartado) ─────

describe('renderFormDeuda() - nota opcional (MC.13e-2c)', () => {
  it('incluye el campo de nota, vacío en modo creación', () => {
    const html = renderFormDeuda('deuda-entidad');
    expect(html).toContain('id="comp-nota"');
    expect(html).toContain('name="nota"');
    expect(html).toMatch(/id="comp-nota"[^>]*value=""/);
  });

  it('en modo edición, prellena la nota guardada', () => {
    const deuda = {
      id: 'd1', descripcion: 'Tarjeta Visa', tipo: 'deuda-entidad',
      saldoTotal: 2_000_000, cuotaMensual: 200_000, frecuencia: 'Mensual',
      diaPago: 5, categoria: 'Tarjeta de crédito', activo: true, nota: 'Termina en 4532',
    };
    const html = renderFormDeuda('deuda-entidad', deuda);
    expect(html).toMatch(/id="comp-nota"[^>]*value="Termina en 4532"/);
  });

  it('funciona igual en el form de deuda personal', () => {
    const html = renderFormDeuda('deuda-personal');
    expect(html).toContain('id="comp-nota"');
  });
});

// ── D.14: acreditar la cuenta de origen al crear una deuda ────────

describe('renderFormDeuda() - bloque de cuenta de origen (D.14)', () => {
  const cuenta = (id, nombre, saldo = 500_000) => ({
    id, nombre, saldo, banco: 'Nequi', tipo: 'Ahorros', activa: true,
  });

  beforeEach(() => {
    S.cuentas = [];
  });

  it('sin cuentas activas: no ofrece el bloque (nada que acreditar)', () => {
    S.cuentas = [];
    const html = renderFormDeuda('deuda-entidad');
    expect(html).not.toContain('comp-recibio-dinero');
    expect(html).not.toContain('grupo-comp-cuenta-origen');
  });

  it('con cuentas activas: checkbox apagado por defecto y selector oculto', () => {
    S.cuentas = [cuenta('c1', 'Bancolombia'), cuenta('c2', 'Nequi')];
    const html = renderFormDeuda('deuda-entidad');
    expect(html).toContain('id="comp-recibio-dinero"');
    expect(html).not.toMatch(/id="comp-recibio-dinero"[^>]*checked/);
    expect(html).toMatch(/id="grupo-comp-cuenta-origen"[^>]*hidden/);
    expect(html).toContain('value="c1"');
    expect(html).toContain('value="c2"');
  });

  it('TX.11: el switch usa el componente único .toggle de atoms.css, no .toggle-switch', () => {
    S.cuentas = [cuenta('c1', 'Bancolombia')];
    const html = renderFormDeuda('deuda-entidad');
    expect(html).toContain('class="toggle"');
    expect(html).toContain('toggle__track');
    expect(html).not.toContain('toggle-switch');
  });

  it('solo se ofrece en modo creación, nunca al editar (no reacreditar dos veces)', () => {
    S.cuentas = [cuenta('c1', 'Bancolombia')];
    const deuda = {
      id: 'd1', descripcion: 'Tarjeta Visa', tipo: 'deuda-entidad',
      saldoTotal: 2_000_000, cuotaMensual: 200_000, frecuencia: 'Mensual',
      diaPago: 5, categoria: 'Tarjeta de crédito', activo: true,
    };
    const html = renderFormDeuda('deuda-entidad', deuda);
    expect(html).not.toContain('comp-recibio-dinero');
    expect(html).not.toContain('grupo-comp-cuenta-origen');
  });

  it('cuentas inactivas no cuentan para ofrecer el bloque', () => {
    S.cuentas = [{ ...cuenta('c1', 'Cerrada'), activa: false }];
    const html = renderFormDeuda('deuda-personal');
    expect(html).not.toContain('comp-recibio-dinero');
  });
});

// ── D.10/D.13 - deuda personal: relación y cuota opcional ─────────

describe('D.10/D.13 - validación y normalización de deuda personal', () => {
  const fiado = {
    tipo: 'deuda-personal', descripcion: 'Fiado tienda de don José',
    saldoTotal: '80000', cuotaMensual: '', tasa: '', tasaUnidad: 'mensual',
    frecuencia: 'Mensual', diaPago: '28', categoria: 'Fiado',
  };

  it('acepta una deuda personal sin cuota (fiado se abona libre)', () => {
    expect(validarCompromiso(fiado)).toEqual([]);
  });

  it('si la cuota viene diligenciada debe ser mayor a 0', () => {
    expect(validarCompromiso({ ...fiado, cuotaMensual: '0' }))
      .toContainEqual(expect.stringMatching(/cada mes/i));
    expect(validarCompromiso({ ...fiado, cuotaMensual: '-5' }))
      .toContainEqual(expect.stringMatching(/cada mes/i));
  });

  it('la cuota sigue siendo obligatoria en deuda con entidad', () => {
    const ent = { ...fiado, tipo: 'deuda-entidad', categoria: 'Tarjeta de crédito', tasaUnidad: 'EA' };
    expect(validarCompromiso(ent)).toContainEqual(expect.stringMatching(/cada mes/i));
  });

  it('valida la categoría contra el catálogo del tipo (relación vs producto)', () => {
    expect(validarCompromiso({ ...fiado, categoria: 'Familiar' })).toEqual([]);
    expect(validarCompromiso({ ...fiado, categoria: 'Tarjeta de crédito' }))
      .toContainEqual(expect.stringMatching(/categoría/i));
    const ent = {
      ...fiado, tipo: 'deuda-entidad', cuotaMensual: '100000',
      tasaUnidad: 'EA', categoria: 'Familiar',
    };
    expect(validarCompromiso(ent)).toContainEqual(expect.stringMatching(/categoría/i));
  });

  it('normaliza cuota vacía a 0 y conserva la relación', () => {
    const r = normalizarCompromiso(fiado);
    expect(r.cuotaMensual).toBe(0);
    expect(r.categoria).toBe('Fiado');
    expect(r.tasa).toBe(0);
  });

  it('normaliza a null una categoría fuera del catálogo del tipo', () => {
    const r = normalizarCompromiso({ ...fiado, categoria: 'Vivienda' });
    expect(r.categoria).toBeNull();
  });

  it('una deuda sin cuota queda fuera del simulador de estrategia', () => {
    const deudas = filtrarDeudasPagables([
      { id: 'a', tipo: 'deuda-personal', descripcion: 'Fiado', saldoTotal: 80_000, cuotaMensual: 0, activo: true },
      { id: 'b', tipo: 'deuda-entidad',  descripcion: 'Tarjeta', saldoTotal: 1_000_000, cuotaMensual: 100_000, tasa: 0.3, tasaUnidad: 'EA', activo: true },
    ]);
    expect(deudas.map(d => d.id)).toEqual(['b']);
  });
});

// ── CATEGORIAS_DEUDA_PERSONAL (D.10) ─────────────────────────────

describe('CATEGORIAS_DEUDA_PERSONAL', () => {
  it('contiene las relaciones esperadas, con Fiado incluido (D.13)', () => {
    expect(CATEGORIAS_DEUDA_PERSONAL).toContain('Familiar');
    expect(CATEGORIAS_DEUDA_PERSONAL).toContain('Natillera');
    expect(CATEGORIAS_DEUDA_PERSONAL).toContain('Prestamista particular');
    expect(CATEGORIAS_DEUDA_PERSONAL).toContain('Fiado');
  });

  it('tiene un ícono para cada relación y ninguno huérfano', () => {
    for (const c of CATEGORIAS_DEUDA_PERSONAL) {
      expect(CATEGORIA_DEUDA_PERSONAL_ICONO[c]).toBeTruthy();
    }
    for (const key of Object.keys(CATEGORIA_DEUDA_PERSONAL_ICONO)) {
      expect(CATEGORIAS_DEUDA_PERSONAL).toContain(key);
    }
  });
});

// ── Chips de la lente "Por pagar" - ficha 05, construidos por ADR 080 D6 ──

describe('renderListaCompromisos() - los cuatro chips de la lente', () => {
  const fijo = (overrides = {}) => ({
    id: 'f1', descripcion: 'Arriendo', tipo: 'fijo', monto: 1_200_000,
    frecuencia: 'Mensual', diaPago: 5, categoria: 'Vivienda', activo: true,
    ...overrides,
  });
  const deuda = (overrides = {}) => ({
    id: 'd1', descripcion: 'Tarjeta Visa', tipo: 'deuda-entidad',
    saldoTotal: 2_000_000, cuotaMensual: 200_000, frecuencia: 'Mensual',
    diaPago: 5, categoria: 'Tarjeta de crédito', tasa: 0.28, tasaUnidad: 'EA',
    activo: true, ...overrides,
  });

  beforeEach(() => {
    document.body.innerHTML = '<div id="lista-compromisos"></div>';
    S.compromisos = [];
    S.gastos = [];
    setFiltroPorPagar('todo');
  });

  // El chip es estado del módulo, no del estado del usuario: si una prueba lo
  // deja puesto, las suites que corren después ven una lista filtrada. Mismo
  // apaño que la suite de filtros de Movimientos.
  afterEach(() => setFiltroPorPagar('todo'));

  it('los cuatro chips salen en orden y "Todo" arranca activo', () => {
    S.compromisos = [fijo(), deuda()];
    renderListaCompromisos();
    const chips = [...document.querySelectorAll('.filtros-bar .chip')];
    expect(chips.map(c => c.textContent.trim())).toEqual(['Todo', 'Fijos', 'Deudas', 'Pagado']);
    expect(chips[0].getAttribute('aria-pressed')).toBe('true');
  });

  it('sin nada registrado no hay chips: el estado vacío filtraría un conjunto vacío', () => {
    renderListaCompromisos();
    expect(document.querySelector('.filtros-bar')).toBeNull();
    expect(document.querySelector('.empty-state')).not.toBeNull();
  });

  it('"Fijos" deja solo los fijos y "Deudas" solo las deudas', () => {
    S.compromisos = [fijo(), deuda()];

    setFiltroPorPagar('fijo');
    renderListaCompromisos();
    let ids = [...document.querySelectorAll('.deuda-card')].map(c => c.dataset.id);
    expect(ids).toEqual(['f1']);

    setFiltroPorPagar('deuda');
    renderListaCompromisos();
    ids = [...document.querySelectorAll('.deuda-card')].map(c => c.dataset.id);
    expect(ids).toEqual(['d1']);
  });

  it('un id desconocido cae a "Todo" en vez de dejar la lista vacía sin explicación', () => {
    S.compromisos = [fijo(), deuda()];
    setFiltroPorPagar('inventado');
    expect(getFiltroPorPagar()).toBe('todo');
    renderListaCompromisos();
    expect(document.querySelectorAll('.deuda-card')).toHaveLength(2);
  });

  it('el chip activo se marca con aria-pressed, no solo con la clase', () => {
    S.compromisos = [deuda()];
    setFiltroPorPagar('deuda');
    renderListaCompromisos();
    const activo = document.querySelector('.filtros-bar .chip--active');
    expect(activo.textContent.trim()).toBe('Deudas');
    expect(activo.getAttribute('aria-pressed')).toBe('true');
  });

  it('"Deudas" sin deudas ofrece las dos a la vista: entidad y personal (ADR 137 D2)', () => {
    S.compromisos = [fijo()];
    setFiltroPorPagar('deuda');
    renderListaCompromisos();
    expect(document.querySelectorAll('.deuda-card')).toHaveLength(0);
    const vacio = document.querySelector('.porpagar-vacio-filtro');
    expect(vacio.classList.contains('empty-state--caminos')).toBe(true);
    expect(vacio.querySelector('.empty-state__title').textContent).toBe('Aún no tienes deudas registradas');
    expect([...vacio.querySelectorAll('[data-action="comp-elegir-tipo-nuevo-ir"]')].map(b => b.dataset.tipo))
      .toEqual(['deuda-entidad', 'deuda-personal']);
    // Y sigue habiendo chips: se puede volver a "Todo".
    expect(document.querySelectorAll('.filtros-bar .chip')).toHaveLength(4);
  });

  it('"Fijos" sin gastos fijos trae "Agregar gasto fijo" (ADR 137 D2)', () => {
    S.compromisos = [{ ...fijo(), id: 'd1', tipo: 'deuda-entidad', saldoTotal: 1_000_000, cuotaMensual: 100_000 }];
    setFiltroPorPagar('fijo');
    renderListaCompromisos();
    const boton = document.querySelector('.porpagar-vacio-filtro [data-tipo="fijo"]');
    expect(boton.textContent.trim()).toBe('Agregar gasto fijo');
    expect(boton.classList.contains('btn-primary')).toBe(true);
    setFiltroPorPagar('todo');
  });

  it('"Pagado" sin pagos dice que no hay nada pagado este mes', () => {
    S.compromisos = [fijo()];
    setFiltroPorPagar('pagado');
    renderListaCompromisos();
    expect(document.querySelector('.empty-state__desc').textContent).toContain('Nada pagado este mes');
    setFiltroPorPagar('todo');
  });
});

// ── ADR 117 D1-D2: en el teléfono, por urgencia y en filas ────────

describe('renderListaCompromisos() - en el teléfono, por urgencia y en filas (ADR 117)', () => {
  // happy-dom no tiene viewport real: se falsea `matchMedia`, mismo apaño que
  // la suite del Calendario.
  const matchMediaReal = window.matchMedia;
  const anchoDe = (esMovil) => { window.matchMedia = () => ({ matches: esMovil }); };

  // 15 de junio de 2026, lunes. El día 2 se pagó Netflix; Arriendo (día 5) y
  // Visa (día 10) vencieron; Internet vence mañana y Gimnasio el jueves 25.
  const base = { frecuencia: 'Mensual', activo: true };
  const datos = () => [
    { ...base, id: 'f1', descripcion: 'Arriendo', tipo: 'fijo', monto: 1_200_000, diaPago: 5 },
    { ...base, id: 'd1', descripcion: 'Visa', tipo: 'deuda-entidad', saldoTotal: 2_000_000,
      cuotaMensual: 200_000, diaPago: 10, tasa: 0.28, tasaUnidad: 'EA', categoria: 'Tarjeta de crédito' },
    { ...base, id: 'f2', descripcion: 'Internet', tipo: 'fijo', monto: 90_000, diaPago: 16 },
    { ...base, id: 'f3', descripcion: 'Gimnasio', tipo: 'fijo', monto: 100_000, diaPago: 25 },
    { ...base, id: 'f4', descripcion: 'Netflix', tipo: 'fijo', monto: 40_000, diaPago: 2 },
    { ...base, id: 'd2', descripcion: 'Préstamo de Ana', tipo: 'deuda-personal', saldoTotal: 0,
      cuotaMensual: 100_000, diaPago: 20 },
  ];
  const fila = (id) => document.querySelector(`.deuda-card--fila[data-id="${id}"]`);
  const ids = (grupo) => [...document.querySelectorAll(`[aria-labelledby="porpagar-${grupo}"] .deuda-card--fila`)]
    .map(el => el.dataset.id);

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 15, 10));
    irAMesActualBloque();
    anchoDe(true);
    document.body.innerHTML = '<div id="lista-compromisos"></div>';
    S.compromisos = datos();
    S.gastos = [{ id: 'g1', compromisoId: 'f4', fecha: '2026-06-02', monto: 40_000 }];
    S.config = {};
    setFiltroPorPagar('todo');
  });

  afterEach(() => {
    window.matchMedia = matchMediaReal;
    setFiltroPorPagar('todo');
    vi.useRealTimers();
    irAMesActualBloque();
  });

  it('los grupos se titulan en frase y declaran su orden debajo (ADR 132 D7)', () => {
    renderListaCompromisos();
    const rotulos = [...document.querySelectorAll('.porpagar-grupo__head span[id]')].map(s => s.textContent.trim());
    // OB.1: el primer grupo dice su estado real ("Pagos vencidos"; con lo de
    // hoy dentro diría "Pagos para hoy", AH.1e).
    expect(rotulos).toEqual(['Pagos vencidos', 'Lo que falta este mes', 'Pagado este mes', 'Saldadas']);
    const orden = document.querySelector('[aria-labelledby="porpagar-vencidos"] .porpagar-grupo__orden');
    expect(orden.textContent).toBe('Del más antiguo al más reciente');
    expect(ids('vencidos')).toEqual(['f1', 'd1']);
    expect(ids('mes')).toEqual(['f2', 'f3']);
    expect(ids('pagado')).toEqual(['f4']);
    expect(ids('saldadas')).toEqual(['d2']);
  });

  it('cada fila dice su estado en su renglón y, debajo, el tipo y lo que falta de la deuda (SIT.1b, ADR 202 D6)', () => {
    renderListaCompromisos();
    const estado = (id) => fila(id).querySelector('.deuda-card__urgencia').textContent.replace(/\s+/g, ' ').trim();
    const datos = (id) => [...fila(id).querySelectorAll('.deuda-card__dato')].map(d => d.textContent.replace(/\s+/g, ' ').trim());
    expect(estado('f1')).toBe('Venció hace 10 días');
    expect(datos('f1')).toEqual(['Gasto fijo']);
    expect(estado('d1')).toBe('Venció hace 5 días');
    expect(datos('d1')).toEqual(['Deuda con entidad', `Te faltan ${f(2_000_000)}`]);
    expect(estado('f2')).toBe('Vence mañana');
    expect(estado('f3')).toBe('Jueves 25');
    expect(estado('f4')).toBe('Pagado el 2');
    // La cifra flota antes del nombre; nada se une con punto.
    expect(fila('f1').querySelector('.fila__texto').firstElementChild.classList.contains('fila__der')).toBe(true);
    expect(document.getElementById('lista-compromisos').textContent).not.toContain(' · ');
    expect(fila('f1').querySelector('.deuda-card__urgencia--danger')).not.toBeNull();
    expect(fila('f2').querySelector('.deuda-card__urgencia--warning')).not.toBeNull();
    // Ninguna pastilla: el estado es texto (R89a, "una pastilla por fila").
    expect(document.querySelectorAll('.deuda-card--fila .chip')).toHaveLength(0);
  });

  it('lo que vence hoy va en ámbar, no en rojo: todavía no está vencido', () => {
    vi.setSystemTime(new Date(2026, 5, 10, 10));
    renderListaCompromisos();
    expect(fila('d1').querySelector('.deuda-card__urgencia').textContent).toBe('Vence hoy');
    expect(fila('d1').querySelector('.deuda-card__urgencia--warning')).not.toBeNull();
    expect(fila('d1').querySelector('.porpagar-marca--warning')).not.toBeNull();
  });

  it('el grupo suma lo que falta y su pie paga lo vencido con el mismo monto del lote', () => {
    renderListaCompromisos();
    const vencidos = document.querySelector('[aria-labelledby="porpagar-vencidos"]');
    expect(vencidos.querySelector('.porpagar-grupo__suma').textContent).toBe(f(1_400_000));
    const pie = vencidos.querySelector('[data-action="compromisos-pagar-lote"]');
    // SIT.2b (ADR 203 D5): un renglón, la cifra como unidad.
    expect(pie.textContent.trim()).toBe(`Pagar los 2 por ${f(1_400_000)}`);
    expect(pie.dataset.mes).toBe('2026-06');
    expect(document.querySelector('[aria-labelledby="porpagar-mes"] .porpagar-grupo__suma').textContent)
      .toBe(f(190_000));
  });

  it('con un chip puesto no hay pie: pagaría también lo que el chip esconde', () => {
    setFiltroPorPagar('fijo');
    renderListaCompromisos();
    expect(document.querySelector('[data-action="compromisos-pagar-lote"]')).toBeNull();
  });

  it('lo vencido lleva "Pagar"; lo pendiente, el círculo; tocar la fila abre su hoja (GAS.13e, ADR 188 D5)', () => {
    renderListaCompromisos();
    const visa = fila('d1');
    const marca = visa.querySelector('button.porpagar-pagar');
    expect(marca.dataset.action).toBe('abrir-abono');
    expect(marca.textContent).toBe('Pagar');
    expect(marca.getAttribute('aria-label')).toBe('Pagar Visa');
    expect(visa.querySelector('button.porpagar-marca')).toBeNull();
    const arriendo = fila('f1').querySelector('button.porpagar-pagar, button.porpagar-marca');
    expect(arriendo.dataset.action).toBe('agenda-marcar-pagado-fijo');
    expect(arriendo.dataset.mes).toBe('2026-06');
    expect(fila('f3').querySelector('button.porpagar-marca').className).toBe('porpagar-marca');
    // Ni botón de texto ni acciones escondidas: editar y eliminar son de la hoja.
    expect(visa.querySelector('.deuda-card__acciones, .list-item__action, .list-item__hint')).toBeNull();
    const abrir = visa.querySelector('.list-item__detalle');
    expect(abrir.dataset.action).toBe('compromiso-detalle');
    expect(abrir.dataset.monto).toBe('200000');
    expect(abrir.dataset.mes).toBe('2026-06');
  });

  it('una línea de ayuda dice qué hace el círculo, solo si hay algo por marcar', () => {
    S.gastos = [];
    renderListaCompromisos();
    expect(document.querySelector('.porpagar-ayuda').textContent).toContain('Toca el círculo cuando pagues algo');
    setFiltroPorPagar('pagado');
    renderListaCompromisos();
    expect(document.querySelector('.porpagar-ayuda')).toBeNull();
  });

  // VIS.1b (ADR 168 D5): quien ya pagó algo sabe qué hace el círculo; la
  // línea le quitaba lo próximo de la vista.
  it('la línea de ayuda se va después del primer pago', () => {
    renderListaCompromisos();
    expect(S.gastos.some(g => g.compromisoId)).toBe(true);
    expect(document.querySelector('.porpagar-ayuda')).toBeNull();
    expect(document.querySelector('.porpagar-grupo')).not.toBeNull();
  });

  it('lo pagado y lo saldado muestran el círculo lleno, sin botón', () => {
    renderListaCompromisos();
    for (const id of ['f4', 'd2']) {
      expect(fila(id).querySelector('button.porpagar-marca')).toBeNull();
      expect(fila(id).querySelector('.porpagar-marca--ok').getAttribute('aria-hidden')).toBe('true');
      expect(fila(id).classList.contains('deuda-card--hecha')).toBe(true);
    }
  });

  it('con el ojo puesto se tapan los montos', () => {
    S.config = { ocultarSaldo: true };
    renderListaCompromisos();
    expect(fila('d1').querySelector('.deuda-card__saldo').textContent).not.toContain('200.000');
    expect(fila('d1').querySelector('.deuda-card__estado').textContent).not.toContain('2.000.000');
  });

  it('desde 1024px la lista sigue por tipo y en tarjetas (ADR 073)', () => {
    anchoDe(false);
    renderListaCompromisos();
    expect(document.querySelector('.porpagar-grupo')).toBeNull();
    expect(document.querySelector('.deuda-card--fila')).toBeNull();
    expect(document.querySelectorAll('.deuda-card__chips').length).toBeGreaterThan(0);
  });
});

// ── ADR 132 D7: la hoja de un pago de Por pagar ─────────────────────

describe('htmlDetalleCompromiso() - la hoja de un pago (ADR 132 D7)', () => {
  const visa = {
    id: 'd1', descripcion: 'Tarjeta Bancolombia', tipo: 'deuda-entidad', categoria: 'Tarjeta de crédito',
    saldoTotal: 4_850_000, cuotaMensual: 385_000, diaPago: 25, tasa: 0.021, tasaUnidad: 'mensual',
    frecuencia: 'Mensual', activo: true,
  };
  const arriendo = { id: 'f1', descripcion: 'Arriendo', tipo: 'fijo', monto: 1_350_000, diaPago: 5, frecuencia: 'Mensual', activo: true };
  const hoja = (c, monto) => {
    document.body.innerHTML = `<div id="h">${htmlDetalleCompromiso(c, { prefijoMes: '2026-11', monto })}</div>`;
    return document.getElementById('h');
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 6, 10));
    S.compromisos = [visa, arriendo];
    S.gastos = [];
    S.config = {};
  });
  afterEach(() => vi.useRealTimers());

  // GAS.20g (ADR 209 D13): la ficha de la deuda es su papel; cada renglón
  // abre "Editar deuda" en su pregunta.
  it('una deuda: el papel con quién, "Te falta", la cuota con su vencimiento, cuándo se paga y la tasa; "Abonar" abajo', () => {
    const el = hoja(visa, 385_000);
    expect(el.querySelector('#detalle-fila-titulo').textContent).toBe('Tarjeta Bancolombia');
    expect(el.querySelector('.papel .factura__tipo').textContent).toBe('Deuda');
    expect([...el.querySelectorAll('.papel__quien .papel__v')].map(v => v.textContent)).toEqual(['Tarjeta Bancolombia', 'Tarjeta de crédito']);
    expect(el.querySelector('.papel__cifra .papel__k-cifra').textContent).toBe('Te falta');
    expect(el.querySelector('.papel__cifra .papel__monto').textContent).toBe(f(4_850_000));
    const filas = Object.fromEntries([...el.querySelectorAll('.papel__fila')]
      .map(b => [b.querySelector('.papel__k-chico').textContent, b.querySelector('.papel__v-fila').textContent]));
    // Sin "Cuotas que faltan" escritas, salen de la cuota y la tasa (2026-12-16).
    expect(filas).toEqual({ 'Cuota de noviembre': f(385_000), 'Se paga': 'El 25 de cada mes', 'Tasa de interés': '2,1 % mensual', 'Cuotas que faltan': 'Unas 15 cuotas' });
    expect(el.querySelector('[data-paso="cuota"] .papel__sub').textContent).toBe('Vence el miércoles 25');
    expect(el.querySelector('[data-paso="Cuotas que faltan"] .papel__sub').textContent).toBe('Con tu cuota y tu tasa');
    const pasos = [...el.querySelectorAll('[data-target-action="editar-compromiso"]')].map(b => b.dataset.paso);
    expect(pasos).toEqual(['entidad', 'credito', 'saldo', 'cuota', 'dia', 'Tasa de interés', 'Cuotas que faltan', 'Nota']);
    // ADR 254 D1: debajo del nombre, para qué sirve.
    expect([...el.querySelectorAll('.papel__mas')].map(b => b.textContent.trim())).toEqual(['NotaAlgo que quieras recordar']);
    // Sin abonos no hay barra de lo pagado.
    expect(el.querySelector('.papel__cifra .papel-medidor')).toBeNull();
    // Abajo, "Abonar" con la cifra; eliminar es la papelera junto a la ✕.
    expect(el.querySelector('.ficha-papel__acciones [data-target-action="abrir-abono"]').textContent.trim()).toBe(`Abonar ${f(385_000)}`);
    const papelera = el.querySelector('.ficha-fijo__papelera');
    expect([papelera.dataset.targetAction, papelera.getAttribute('aria-label')]).toEqual(['eliminar-compromiso', 'Eliminar esta deuda']);
    expect(el.querySelector('.detalle-fila__accion--peligro, .detalle-gasto__dato')).toBeNull();
  });

  // 2026-12-16: el total de la deuda, lo pagado y en cuántos pagos.
  it('una deuda con abonos: "Llevas pagado $X de $Y en N pagos" con su barra', () => {
    S.gastos = [
      { id: 'g1', compromisoId: 'd1', monto: 1_000_000, fecha: '2026-09-25' },
      { id: 'g2', compromisoId: 'd1', monto: 1_000_000, fecha: '2026-10-25' },
      { id: 'g3', compromisoId: 'd1', monto: 99_000, fecha: '2026-10-26', consumoTC: true },
    ];
    const prestamo = { ...visa, descripcion: 'Préstamo', categoria: 'Libre inversión', saldoTotal: 6_000_000, cuotaMensual: 1_000_000, tasa: 0, cuotasRestantes: 6 };
    const el = hoja(prestamo, 1_000_000);
    const medidor = el.querySelector('.papel__cifra .papel-medidor');
    expect(medidor.querySelector('.papel-medidor__ley').textContent).toBe(`Llevas pagado ${f(2_000_000)} de ${f(8_000_000)} en 2 pagos`);
    expect(medidor.querySelector('.papel-medidor__usado').getAttribute('style')).toBe('width:25%');
    // Las cuotas que diste mandan sobre la estimación.
    expect(el.querySelector('[data-paso="Cuotas que faltan"] .papel__v-fila').textContent).toBe('6 cuotas');
    expect(el.querySelector('[data-paso="Cuotas que faltan"] .papel__sub')).toBeNull();
  });

  it('GAS.20g (ADR 209 D14): la cuota vencida va en ámbar en su renglón; con pagos, "Ver sus pagos"', () => {
    vi.setSystemTime(new Date(2026, 10, 27, 10));
    S.gastos = [{ id: 'p1', compromisoId: 'd1', fecha: '2026-10-25', monto: 385_000 }];
    const el = hoja(visa, 385_000);
    const cuota = el.querySelector('[data-paso="cuota"]');
    expect(cuota.classList.contains('papel__fila--alerta')).toBe(true);
    expect(cuota.querySelector('.papel__sub').textContent).toBe('Venció el miércoles 25');
    expect(el.querySelector('[data-target-action="compromiso-ver-pagos"]').textContent.trim()).toBe('Ver sus pagos');
  });

  // GAS.15g (ADR 194 D3): la ficha del fijo es la del lienzo: el papel con
  // filas que abren "Editar gasto fijo" en su dato, los pagos y "Registrar el
  // pago de noviembre".
  it('un gasto fijo sin pagar: la papelera, las filas que se tocan y "Registrar el pago de noviembre"', () => {
    const el = hoja(arriendo, 1_350_000);
    expect(el.querySelector('#detalle-fila-titulo').textContent).toBe(arriendo.descripcion);
    // SIT.2b (ADR 203 D7): bajo el título solo "Gasto fijo"; la instrucción, al pie.
    expect(el.querySelector('.ficha-fijo__cab-sub').textContent).toBe('Gasto fijo');
    expect(el.querySelector('.ficha-fijo__pista').textContent).toBe('Toca un dato para cambiarlo.');
    expect(el.querySelector('.factura__tipo').textContent).toBe('Gasto fijo');
    expect(el.querySelector('.ficha-fijo__cada').textContent).toBe('cada mes');
    expect([...el.querySelectorAll('[data-target-action="agenda-editar-fijo"]')].map(b => b.dataset.paso)).toEqual(['monto', 'cuando', 'Nota']);
    expect(el.querySelector('.ficha-fijo__fila[data-paso="cuando"] .ficha-fijo__v').textContent).toBe('El 5 de cada mes');
    expect(el.querySelector('.ficha-fijo__papelera').dataset.targetAction).toBe('agenda-eliminar-fijo');
    const pagar = el.querySelector('[data-target-action="agenda-marcar-pagado-fijo"]');
    expect(pagar.textContent.trim()).toBe('Registrar el pago de noviembre');
    expect(pagar.dataset.mes).toBe('2026-11');
    expect(el.querySelector('.ficha-fijo__pagos')).toBeNull();
  });

  it('pagado este mes: no ofrece pagar otra vez; dice el pago y lleva a Movimientos', () => {
    S.gastos = [{ id: 'g1', compromisoId: 'f1', fecha: '2026-11-03', monto: 1_350_000 }];
    expect(cuandoCompromiso(arriendo, '2026-11')).toBe('Pagado este mes');
    const el = hoja(arriendo, 0);
    expect(el.querySelector('[data-target-action="agenda-marcar-pagado-fijo"]')).toBeNull();
    expect(el.querySelector('.ficha-fijo__pago-mes').textContent).toBe('Noviembre');
    expect(el.querySelector('.ficha-fijo__pago-sub').textContent).toBe('Pagado el 3 nov');
    expect(el.querySelector('[data-target-action="compromiso-ver-pagos"]').textContent.trim()).toBe('Ver todos los pagos en Movimientos');
  });

  it('una deuda saldada se archiva en vez de eliminarse', () => {
    const el = hoja({ ...visa, saldoTotal: 0 }, 0);
    expect(el.querySelector('.papel__cifra .papel__sub').textContent).toBe('Sin saldo pendiente');
    expect(el.querySelector('[data-target-action="archivar-compromiso"]')).not.toBeNull();
    expect(el.querySelector('[data-target-action="abrir-abono"], [data-target-action="eliminar-compromiso"]')).toBeNull();
  });

  it('con el ojo puesto se tapan los montos y el botón dice solo "Abonar"', () => {
    S.config = { ocultarSaldo: true };
    const el = hoja(visa, 385_000);
    expect(el.textContent).not.toContain('385.000');
    expect(el.textContent).not.toContain('4.850.000');
    expect(el.querySelector('[data-target-action="abrir-abono"]').textContent.trim()).toBe('Abonar');
  });

  it('la tasa se lee como en el formulario', () => {
    expect(textoTasa({ tipo: 'deuda-entidad', tasa: null })).toBe('Por confirmar');
    expect(textoTasa({ tipo: 'deuda-personal', tasa: 0 })).toBe('Sin interés');
    expect(textoTasa({ tipo: 'deuda-entidad', tasa: 0.26, tasaUnidad: 'EA' })).toBe('26 % EA');
  });
});

// ── BUG-015 en su casa nueva: el mes visible manda (ficha 08) ──────
//
// La cobertura venía de `agenda.test.js`: el "Marcar pagado" vivía en el
// detalle del día del Calendario, que era la única superficie capaz de pagar un
// mes que no fuera el actual. La ficha 08 dejó ese detalle en solo lectura, así
// que el botón se queda solo acá y esta lista obedece al reloj del bloque.

describe('renderListaCompromisos() - el mes visible manda (BUG-015)', () => {
  const fijo = (overrides = {}) => ({
    id: 'f1', descripcion: 'Arriendo', tipo: 'fijo', monto: 1_200_000,
    frecuencia: 'Mensual', diaPago: 5, categoria: 'Vivienda', activo: true,
    ...overrides,
  });

  /** 'YYYY-MM' de `delta` meses respecto de hoy. */
  const mes = (delta = 0) => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() + delta);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  };

  beforeEach(() => {
    document.body.innerHTML = '<div id="lista-compromisos"></div>';
    S.compromisos = [];
    S.gastos = [];
    setFiltroPorPagar('todo');
    irAMesActualBloque();
  });

  afterEach(() => {
    setFiltroPorPagar('todo');
    irAMesActualBloque();
  });

  it('el botón de pagar viaja con el mes del bloque, no con el del sistema', () => {
    S.compromisos = [fijo()];
    renderListaCompromisos();
    expect(document.querySelector('[data-action="agenda-marcar-pagado-fijo"]').dataset.mes)
      .toBe(mes(0));

    navegarMesBloque(-1);
    renderListaCompromisos();
    expect(document.querySelector('[data-action="agenda-marcar-pagado-fijo"]').dataset.mes)
      .toBe(mes(-1));
    expect(prefijoMesBloque()).toBe(mes(-1));
  });

  it('un fijo pagado en el mes visible pierde su botón, y lo conserva en el otro', () => {
    S.compromisos = [fijo()];
    // El pago del mes pasado ya está registrado con SU fecha.
    S.gastos = [{ id: 'g1', compromisoId: 'f1', fecha: `${mes(-1)}-05`, monto: 1_200_000 }];

    navegarMesBloque(-1);
    renderListaCompromisos();
    expect(document.querySelector('[data-action="agenda-marcar-pagado-fijo"]')).toBeNull();

    // El mes en curso sigue pendiente: el pago del mes pasado no lo cubre.
    irAMesActualBloque();
    renderListaCompromisos();
    const pagar = document.querySelector('[data-action="agenda-marcar-pagado-fijo"]');
    expect(pagar).not.toBeNull();
    expect(pagar.dataset.mes).toBe(mes(0));
  });
});

// ── renderListaCompromisos() - categoría como chip (ID.3, D.16d) ──

describe('renderListaCompromisos() - categoría como chip', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="lista-compromisos"></div>';
    S.compromisos = [];
  });

  it('muestra la categoría como chip tintado y su glifo en la teja (ID.3/D.16d)', () => {
    S.compromisos = [{
      id: 'd1', descripcion: 'Tarjeta Visa', tipo: 'deuda-entidad',
      saldoTotal: 2_000_000, cuotaMensual: 200_000, frecuencia: 'Mensual',
      diaPago: 5, categoria: 'Tarjeta de crédito', tasa: 0.28, tasaUnidad: 'EA', activo: true,
    }];
    renderListaCompromisos();
    const chipCat = document.querySelector('.deuda-card__chip--entidad');
    expect(chipCat).not.toBeNull();
    expect(chipCat.textContent).toContain('Tarjeta de crédito');
    const teja = document.querySelector('.deuda-card__icon .cat-teja');
    expect(teja).not.toBeNull();
    expect(teja.getAttribute('data-dom')).toBe('compromisos');
    expect(teja.innerHTML).toContain(`#${CATEGORIA_DEUDA_ICONO['Tarjeta de crédito']}`);
  });

  it('CAT.2d: categoría "Otra" con ícono elegido por el usuario prevalece sobre el fijo c-otros', () => {
    S.compromisos = [{
      id: 'd1', descripcion: 'Deuda de viaje', tipo: 'deuda-entidad',
      saldoTotal: 2_000_000, cuotaMensual: 200_000, frecuencia: 'Mensual',
      diaPago: 5, categoria: 'Otra', icono: 'c-avion', tasa: 0.28, tasaUnidad: 'EA', activo: true,
    }];
    renderListaCompromisos();
    const teja = document.querySelector('.deuda-card__icon .cat-teja');
    expect(teja.innerHTML).toContain('#c-avion');
    expect(teja.innerHTML).not.toContain('#c-otros');
    const chipCat = document.querySelector('.deuda-card__chip--entidad');
    expect(chipCat.innerHTML).toContain('#c-avion');
  });

  it('CAT.2d: categoría "Otra" sin ícono elegido conserva el fijo c-otros del catálogo', () => {
    S.compromisos = [{
      id: 'd1', descripcion: 'Deuda sin ícono', tipo: 'deuda-entidad',
      saldoTotal: 2_000_000, cuotaMensual: 200_000, frecuencia: 'Mensual',
      diaPago: 5, categoria: 'Otra', tasa: 0.28, tasaUnidad: 'EA', activo: true,
    }];
    renderListaCompromisos();
    const teja = document.querySelector('.deuda-card__icon .cat-teja');
    expect(teja.innerHTML).toContain(`#${CATEGORIA_DEUDA_ICONO['Otra']}`);
  });

  it('sin categoría, el chip muestra el tipo y la tasa va en su propio chip', () => {
    S.compromisos = [{
      id: 'd1', descripcion: 'Tarjeta Visa', tipo: 'deuda-entidad',
      saldoTotal: 2_000_000, cuotaMensual: 200_000, frecuencia: 'Mensual',
      diaPago: 5, categoria: null, tasa: 0.28, tasaUnidad: 'EA', activo: true,
    }];
    renderListaCompromisos();
    const chipCat = document.querySelector('.deuda-card__chip--entidad');
    expect(chipCat.textContent).toContain('Deuda con entidad');
    const chips = document.querySelectorAll('.deuda-card__chips .chip');
    expect([...chips].some(c => c.textContent.includes('28% EA'))).toBe(true);
  });
});

// ── renderListaCompromisos() - teja de marca (MK.2) ───────────────

describe('renderListaCompromisos() - teja de marca en el ícono', () => {
  const deudaBase = (overrides = {}) => ({
    id: 'd1', descripcion: 'Tarjeta Visa', tipo: 'deuda-entidad',
    saldoTotal: 2_000_000, cuotaMensual: 200_000, frecuencia: 'Mensual',
    diaPago: 5, categoria: null, tasa: 0.28, tasaUnidad: 'EA', activo: true,
    ...overrides,
  });

  beforeEach(() => {
    document.body.innerHTML = '<div id="lista-compromisos"></div>';
    S.compromisos = [];
  });

  it('una deuda que nombra una billetera con glifo muestra su teja de marca', () => {
    S.compromisos = [deudaBase({ descripcion: 'Crédito Nequi' })];
    renderListaCompromisos();
    const teja = document.querySelector('.deuda-card__icon .bank-avatar');
    expect(teja).not.toBeNull();
    expect(teja.innerHTML).toContain('#b-nequi');
  });

  it('una deuda que nombra una marca sin glifo muestra sus iniciales sobre su color', () => {
    // Con BR.3 completo, todo banco/billetera real del catálogo ya tiene
    // glifo propio; YouTube Music (MARCAS) sigue sin símbolo y ejemplifica el
    // fallback de iniciales.
    S.compromisos = [deudaBase({ descripcion: 'Suscripción YouTube Music' })];
    renderListaCompromisos();
    const teja = document.querySelector('.deuda-card__icon .bank-avatar');
    expect(teja).not.toBeNull();
    expect(teja.textContent).toBe('YM');
    expect(teja.getAttribute('style')).toContain('background:#EB0000');
  });

  it('sin marca reconocida en el nombre, conserva el ícono genérico del tipo', () => {
    S.compromisos = [deudaBase({ descripcion: 'Tarjeta Visa' })];
    renderListaCompromisos();
    expect(document.querySelector('.deuda-card__icon .bank-avatar')).toBeNull();
    expect(document.querySelector('.deuda-card__icon svg')).not.toBeNull();
  });
});

// ── renderAlertaDeudasDurmiendo() ────────────────────────────────

describe('renderAlertaDeudasDurmiendo() - saldo pendiente (regresión $NaN)', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="nudge-deudas-durmiendo"></div>';
    S.compromisos = [];
  });

  it('muestra el saldoTotal formateado de la deuda, nunca NaN', () => {
    S.compromisos = [{
      id: 'd1', descripcion: 'Préstamo moto', tipo: 'deuda-entidad',
      saldoTotal: 5_800_000, cuotaMensual: 410_000, frecuencia: 'Mensual',
      diaPago: 2, activo: true, fechaCreacion: '2025-01-15T10:00:00Z',
    }];
    renderAlertaDeudasDurmiendo();
    const html = document.getElementById('nudge-deudas-durmiendo').innerHTML;
    expect(html).toContain('$5.800.000 pendiente');
    expect(html).not.toContain('NaN');
  });
});

// ── renderPanelPrioridades() ─────────────────────────────────────

// DSK.1d (ADR 070 D8): desde 1024px estas dos tarjetas se fusionan en "Lo que
// tienes que pagar". Los cinco bloques que siguen cubren la forma de móvil,
// que no cambió, así que falsean el ancho: happy-dom no tiene viewport real y
// su `matchMedia` responde contra 1024x768, o sea el lado de escritorio.
// Mismo apaño que usan agenda.test.js y analisis.test.js.
const _matchMediaReal = window.matchMedia;
const anchoMovil       = () => { window.matchMedia = () => ({ matches: false }); };
const anchoEscritorio  = () => { window.matchMedia = () => ({ matches: true  }); };
const restaurarAncho   = () => { window.matchMedia = _matchMediaReal; };

describe('renderPanelPrioridades() - monto por tipo (regresión: deudas sin cifra)', () => {
  beforeEach(anchoMovil);
  afterEach(restaurarAncho);

  beforeEach(() => {
    document.body.innerHTML = '<div id="panel-prioridades"></div>';
    S.compromisos = [];
    S.personales  = [];
    S.apartados   = [];
  });

  it('muestra la cuota mensual de una deuda próxima a vencer', () => {
    S.compromisos = [{
      id: 'd1', descripcion: 'Préstamo moto', tipo: 'deuda-entidad',
      saldoTotal: 5_800_000, cuotaMensual: 410_000, frecuencia: 'Mensual',
      diaPago: DIA_MANANA, activo: true, fechaCreacion: '2025-01-15T10:00:00Z',
    }];
    renderPanelPrioridades();
    const html = document.getElementById('panel-prioridades').innerHTML;
    expect(html).toContain('Préstamo moto');
    expect(html).toContain('$410.000');
  });

  it('sigue mostrando el monto de los gastos fijos', () => {
    S.compromisos = [compromisoBase({ diaPago: DIA_MANANA })];
    renderPanelPrioridades();
    const html = document.getElementById('panel-prioridades').innerHTML;
    expect(html).toContain('$1.500.000');
  });

  // MV2.15b (ADR 099 D5): el pie dice lo que sale en la semana, no un
  // "total de próximas prioridades".
  it('arriba, lo que sale en la semana (IN.1, ADR 099 D5, ADR 126 D4)', () => {
    S.compromisos = [
      compromisoBase({ id: 'c1', descripcion: 'Arriendo', monto: 1_500_000, diaPago: DIA_MANANA }),
      { id: 'd1', descripcion: 'Préstamo moto', tipo: 'deuda-entidad',
        saldoTotal: 5_800_000, cuotaMensual: 410_000, frecuencia: 'Mensual',
        diaPago: DIA_MANANA, activo: true, fechaCreacion: '2025-01-15T10:00:00Z' },
    ];
    renderPanelPrioridades();
    const totales = document.querySelector('#panel-prioridades .esta-semana__totales').textContent;
    expect(totales).toContain('Sale $1.910.000');
  });

  // INI.3 (ADR 153 D7): sin nada en la semana no hay tarjeta ni "Todo al
  // día" escrito; el vacío lo dice Tino (CSS), y solo si tampoco hay pagos hoy.
  // SIT.1d (ADR 202 D9): el bloque queda con su título, su enlace y una fila
  // con lo próximo; el CSS lo esconde cuando Atención hoy no trae un pago.
  it('sin nada en los próximos 7 días (hay activos), una fila "Nada más esta semana"', () => {
    S.compromisos = [compromisoBase({ diaPago: DIA_FUTURO })]; // fuera de la ventana de 7 días
    renderPanelPrioridades();
    const el = document.getElementById('panel-prioridades');
    expect(el.hidden).toBe(false);
    expect(el.querySelector('.esta-semana--vacia .esta-semana__titulo').textContent).toBe('Esta semana');
    expect(el.querySelector('.esta-semana__vacia-titulo').textContent).toBe('Nada más esta semana');
    expect(el.querySelector('.esta-semana__lista')).toBeNull();
    expect(el.querySelector('.esta-semana__calendario').getAttribute('href')).toBe('#agenda');
  });

  it('no duplica un compromiso que vence hoy: solo vive en Pendientes del mes (IN.7)', () => {
    S.compromisos = [compromisoBase({ id: 'c1', descripcion: 'Arriendo', diaPago: DIA_HOY })];
    renderPanelPrioridades();
    const el = document.getElementById('panel-prioridades');
    expect(el.innerHTML).not.toContain('Arriendo');
    // Con un pago hoy, "Todo al día" sería falso: la semana dice "Nada más".
    expect(el.innerHTML).not.toContain('Todo al día');
    expect(el.querySelector('.esta-semana__lista')).toBeNull();
  });

  // MV2.15a (ADR 099 D2, "hoy es hoy"): lo de hoy vive en "Atención hoy";
  // esta lista empieza mañana. Antes mostraba los préstamos y apartados del
  // día porque no tenían otro panel en móvil.
  it('un préstamo personal que vence hoy no sale; el de mañana sí', () => {
    const local = (n) => {
      const d = new Date();
      d.setDate(d.getDate() + n);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };
    S.compromisos = [];
    S.apartados   = [];
    S.personales  = [
      { id: 'p1', persona: 'Juan', monto: 100_000, pagado: 0, liquidado: false, fechaLimite: local(0) },
      { id: 'p2', persona: 'Ana',  monto:  50_000, pagado: 0, liquidado: false, fechaLimite: local(1) },
    ];
    renderPanelPrioridades();
    const html = document.getElementById('panel-prioridades').innerHTML;
    expect(html).not.toContain('Juan te debe');
    expect(html).toContain('Ana te debe');
  });
});

// -- MOV.1 ficha 14 (C3): la direccion del dinero se lee sin color ---

describe('renderPanelPrioridades() - direccion con flecha y signo (ficha 14)', () => {
  beforeEach(anchoMovil);
  afterEach(restaurarAncho);

  const _fechaEnDias = n => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  beforeEach(() => {
    document.body.innerHTML = '<div id="panel-prioridades"></div>';
    S.compromisos = [];
    S.personales  = [];
    S.apartados   = [];
  });

  const filas = () => [...document.querySelectorAll('.esta-semana__fila')];

  // ADR 126 D4: en el teléfono la dirección la dice el signo del monto; la
  // flecha se queda en escritorio (`_filaObligacion`).
  it('lo que te deben entra: monto con signo mas', () => {
    S.personales = [{ id: 'p1', persona: 'Juan', monto: 150_000, pagado: 0,
      liquidado: false, fechaLimite: _fechaEnDias(2) }];
    renderPanelPrioridades();
    const fila = filas()[0];
    expect(fila.querySelector('.obligacion-dir')).toBeNull();
    expect(fila.querySelector('.esta-semana__monto').textContent.trim()).toBe('+$150.000');
  });

  it('lo que debes sale: monto con signo menos', () => {
    S.compromisos = [compromisoBase({ descripcion: 'Arriendo', monto: 300_000, diaPago: DIA_MANANA })];
    renderPanelPrioridades();
    const fila = filas()[0];
    expect(fila.querySelector('.obligacion-dir')).toBeNull();
    expect(fila.querySelector('.esta-semana__monto').textContent.trim()).toBe('-$300.000');
  });

  it('un apartado no lleva flecha ni signo: no le mueve dinero a nadie', () => {
    S.apartados = [{ id: 'a1', nombre: 'SOAT moto', montoObjetivo: 120_000,
      montoActual: 0, fechaObjetivo: _fechaEnDias(3), completado: false }];
    renderPanelPrioridades();
    const fila = filas()[0];
    expect(fila.querySelector('.obligacion-dir')).toBeNull();
    expect(fila.querySelector('.esta-semana__monto').textContent.trim()).toBe('$120.000');
  });

  // ADR 126 D4: el recuadro del día es decorativo y se escribe una sola vez
  // por día; la fila siguiente del mismo día deja un hueco.
  it('el recuadro del día es decorativo y no se repite el mismo día', () => {
    S.personales = [{ id: 'p1', persona: 'Juan', monto: 150_000, pagado: 0,
      liquidado: false, fechaLimite: _fechaEnDias(2) }];
    S.apartados = [{ id: 'a1', nombre: 'SOAT moto', montoObjetivo: 120_000,
      montoActual: 0, fechaObjetivo: _fechaEnDias(2), completado: false }];
    renderPanelPrioridades();
    const [primero, segundo] = filas().map(f => f.querySelector('.esta-semana__cuando'));
    expect(primero.getAttribute('aria-hidden')).toBe('true');
    expect(primero.querySelector('b')).not.toBeNull();
    expect(segundo.classList.contains('esta-semana__cuando--hueco')).toBe(true);
    expect(segundo.textContent).toBe('');
  });

  it('en escritorio la tarjeta fusionada usa la misma señal', () => {
    anchoEscritorio();
    document.body.innerHTML = '<div id="panel-vencidos"></div>';
    S.personales = [{ id: 'p1', persona: 'Juan', monto: 150_000, pagado: 0,
      liquidado: false, fechaLimite: _fechaEnDias(2) }];
    S.compromisos = [compromisoBase({ descripcion: 'Arriendo', monto: 300_000, diaPago: DIA_MANANA })];
    renderPanelVencidos();
    const montos = [...document.querySelectorAll('.prioridades-card__amount')]
      .map(n => n.textContent.trim());
    expect(montos).toContain('+$150.000');
    // ADR 150 D7: el pago va neutro, sin signo.
    expect(montos).toContain('$300.000');
  });
});

// ── renderPanelVencidos() - total al pie (IN.1) ──────────────────

describe('renderPanelVencidos() - total al pie (IN.1)', () => {
  beforeEach(anchoMovil);
  afterEach(restaurarAncho);

  beforeEach(() => {
    document.body.innerHTML = '<div id="panel-vencidos"></div>';
    S.compromisos = [];
  });

  // La lista mezcla gastos fijos y cuotas de deuda, así que "gastos vencidos"
  // nombraba mal la suma.
  it('muestra el total pendiente de pago al pie', () => {
    // diaPago: 1 siempre vence si hoy es el día 2 o después del mes (nunca choca con hoy).
    S.compromisos = [
      compromisoBase({ id: 'c1', descripcion: 'Arriendo', monto: 900_000, diaPago: 1 }),
      compromisoBase({ id: 'c2', descripcion: 'Servicios', monto: 150_000, diaPago: 1 }),
    ];
    renderPanelVencidos();
    const html = document.getElementById('panel-vencidos').innerHTML;
    expect(html).toContain('Total pendiente de pago');
    expect(html).toContain('$1.050.000');
  });

  it('no renderiza nada (ni total) cuando no hay vencidos', () => {
    renderPanelVencidos();
    const el = document.getElementById('panel-vencidos');
    expect(el.hidden).toBe(true);
    expect(el.innerHTML).toBe('');
  });
});

// ── renderPanelVencidos() - jerarquía sin línea roja (IN.8e, ADR 034 D5) ──

describe('renderPanelVencidos() - jerarquía real sin línea roja (IN.8e, ADR 034 D5)', () => {
  beforeEach(anchoMovil);
  afterEach(restaurarAncho);

  // Todo este bloque necesita un día YA PASADO dentro del mes en curso, y el
  // mes en curso no siempre tiene uno: el día 1 no hay ningún día anterior, y
  // `DIA_PASADO` (que envuelve a módulo 28) devuelve 27, o sea el futuro. El
  // panel salía vacío y 6 tests fallaban los primeros días de cada mes. Se fija
  // el reloj a mitad de mes, misma convención que ya usaban los dos tests de
  // conteo exacto de días.
  const HOY_FIJO = 15;
  const PASADO_FIJO = 13;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 6, HOY_FIJO)); // 15 julio 2026
    document.body.innerHTML = '<div id="panel-vencidos"></div>';
    S.compromisos = [];
  });

  afterEach(() => { vi.useRealTimers(); });

  // OB.1: el panel lista el conjunto del lote (`pagosPendientesDelMes`), que
  // pide lo que una deuda real siempre tiene: cuota y saldo.
  const deuda = { cuotaMensual: 300_000, saldoTotal: 2_000_000 };

  it('el título ya no incluye el conteo; el número vive en el badge circular', () => {
    S.compromisos = [
      compromisoBase({ id: 'c1', descripcion: 'Tarjeta Visa', tipo: 'deuda-entidad', diaPago: PASADO_FIJO, ...deuda }),
      compromisoBase({ id: 'c2', descripcion: 'Netflix', tipo: 'fijo', diaPago: HOY_FIJO }),
    ];
    renderPanelVencidos();
    const html = document.getElementById('panel-vencidos').innerHTML;
    expect(html).toContain('Pendientes del mes');
    expect(html).not.toContain('2 pendientes del mes');
    expect(html).toMatch(/vencidos-card__counter[^>]*>2</);
  });

  it('un ítem vencido hace 2 días muestra "Venció hace 2 días" en danger y badge corto "Deuda"', () => {
    S.compromisos = [
      compromisoBase({ id: 'c1', descripcion: 'Tarjeta Visa', tipo: 'deuda-entidad', diaPago: 13, ...deuda }),
    ];
    renderPanelVencidos();
    const html = document.getElementById('panel-vencidos').innerHTML;
    expect(html).toContain('Venció hace 2 días');
    expect(html).toContain('vencidos-card__estado--danger');
    expect(html).toContain('>Deuda<');
  });

  it('un ítem que vence hoy muestra "Vence hoy" en warning y badge corto "Gasto fijo"', () => {
    S.compromisos = [
      compromisoBase({ id: 'c1', descripcion: 'Netflix', tipo: 'fijo', diaPago: HOY_FIJO }),
    ];
    renderPanelVencidos();
    const html = document.getElementById('panel-vencidos').innerHTML;
    expect(html).toContain('Vence hoy');
    expect(html).toContain('vencidos-card__estado--warning');
    expect(html).toContain('>Gasto fijo<');
  });

  it('una deuda personal también usa el badge corto "Deuda"', () => {
    S.compromisos = [
      compromisoBase({ id: 'c1', descripcion: 'Préstamo primo', tipo: 'deuda-personal', diaPago: PASADO_FIJO, ...deuda }),
    ];
    renderPanelVencidos();
    const html = document.getElementById('panel-vencidos').innerHTML;
    expect(html).toContain('>Deuda<');
  });

  it('vencido hace 1 día dice "Venció ayer"', () => {
    S.compromisos = [
      compromisoBase({ id: 'c1', descripcion: 'Arriendo', tipo: 'fijo', diaPago: 14 }),
    ];
    renderPanelVencidos();
    const html = document.getElementById('panel-vencidos').innerHTML;
    expect(html).toContain('Venció ayer');
  });

  it('sin línea roja de alarma: la tarjeta no lleva border-left en su clase base', () => {
    S.compromisos = [compromisoBase({ diaPago: PASADO_FIJO })];
    renderPanelVencidos();
    const html = document.getElementById('panel-vencidos').innerHTML;
    expect(html).not.toContain('vencidos-card__item--leve');
    expect(html).not.toContain('vencidos-card__item--moderada');
    expect(html).not.toContain('vencidos-card__item--urgente');
  });

  // Ficha 02 (ADR 069): el panel más urgente de Inicio mandaba a Calendario,
  // que ya no es dueño del contenido y además bajó al menú "Más".
  it('"Ver todos" lleva a la lente "Por pagar" (#compromisos), no al calendario', () => {
    S.compromisos = [compromisoBase({ diaPago: PASADO_FIJO })];
    renderPanelVencidos();
    const html = document.getElementById('panel-vencidos').innerHTML;
    expect(html).toContain('href="#compromisos"');
    expect(html).not.toContain('href="#agenda"');
    expect(html).toContain('Ver todos');
    expect(html).not.toContain('calendario');
  });

  // ── CAL.5b: pagar el lote desde Inicio ──────────────────────────

  it('con 2 o más pendientes ofrece "Pagar los N" con la acción del lote', () => {
    S.compromisos = [
      compromisoBase({ id: 'c1', descripcion: 'Arriendo', tipo: 'fijo', diaPago: PASADO_FIJO }),
      compromisoBase({ id: 'c2', descripcion: 'Netflix',  tipo: 'fijo', diaPago: HOY_FIJO }),
    ];
    renderPanelVencidos();
    const btn = document.querySelector('.vencidos-card__pagar');
    expect(btn).not.toBeNull();
    expect(btn.dataset.action).toBe('inicio-pagar-lote');
    expect(btn.textContent.trim()).toBe('Pagar los 2');
  });

  it('con un solo pendiente no ofrece el lote (no ahorra nada)', () => {
    S.compromisos = [compromisoBase({ id: 'c1', tipo: 'fijo', diaPago: PASADO_FIJO })];
    renderPanelVencidos();
    expect(document.querySelector('.vencidos-card__pagar')).toBeNull();
  });

  it('lo ya pagado este mes no se lista ni cuenta para el CTA', () => {
    S.compromisos = [
      compromisoBase({ id: 'c1', descripcion: 'Arriendo', tipo: 'fijo', diaPago: PASADO_FIJO }),
      compromisoBase({ id: 'c2', descripcion: 'Netflix',  tipo: 'fijo', diaPago: HOY_FIJO }),
    ];
    S.gastos = [{ id: 'g1', compromisoId: 'c1', fecha: '2026-07-13', monto: 900_000 }];
    renderPanelVencidos();
    const html = document.getElementById('panel-vencidos').innerHTML;
    expect(html).not.toContain('Arriendo');
    expect(html).toContain('Netflix');
    expect(document.querySelector('.vencidos-card__pagar')).toBeNull();
    S.gastos = [];
  });
});

describe('renderPanelVencidos() - los que no caben se declaran, no se esconden', () => {
  beforeEach(anchoMovil);
  afterEach(restaurarAncho);

  // Mismo motivo que el describe de arriba: el día 1 del mes no tiene ningún
  // día anterior, así que el reloj se fija a mitad de mes para que "vencido"
  // exista siempre.
  const vencidosN = n => Array.from({ length: n }, (_, i) => compromisoBase({
    id: `c${i}`, descripcion: `Fijo ${i}`, monto: 10_000, diaPago: 13,
  }));

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 6, 15)); // 15 julio 2026
    document.body.innerHTML = '<div id="panel-vencidos"></div>';
    S.compromisos = [];
  });

  afterEach(() => { vi.useRealTimers(); });

  it('con 4 o menos: todas las filas, sin fila "Ver los N"', () => {
    S.compromisos = vencidosN(4);
    renderPanelVencidos();
    const panel = document.getElementById('panel-vencidos');
    expect(panel.querySelectorAll('.vencidos-card__item')).toHaveLength(4);
    expect(panel.querySelector('.vencidos-card__ver-mas')).toBeNull();
  });

  it('con 6: 4 filas y la salida explícita a "Por pagar" con el conteo real', () => {
    S.compromisos = vencidosN(6);
    renderPanelVencidos();
    const panel = document.getElementById('panel-vencidos');
    expect(panel.querySelectorAll('.vencidos-card__item')).toHaveLength(4);
    const verMas = panel.querySelector('.vencidos-card__ver-mas');
    expect(verMas.textContent).toBe('Ver los 6');
    expect(verMas.getAttribute('href')).toBe('#compromisos');
    // El contador del header sigue nombrando el total, no lo visible.
    expect(panel.querySelector('.vencidos-card__counter').textContent).toBe('6');
  });

  it('el total suma los 6, no solo las 4 filas visibles', () => {
    S.compromisos = vencidosN(6);
    renderPanelVencidos();
    const panel = document.getElementById('panel-vencidos');
    expect(panel.querySelector('.vencidos-card__total-amount').textContent).toBe('$60.000');
  });
});

// MV2.15b (ADR 099 D5): bajo 1024px la fila de la semana ya no tiene teja ni
// badge; esa anatomía sigue viva en la tarjeta fusionada de escritorio
// (DSK.1d), así que sus regresiones (IV.2c, CAT.2c) se verifican ahí.
describe('Lo que tienes que pagar (escritorio) - anatomía de fila con teja', () => {
  beforeEach(anchoEscritorio);
  afterEach(restaurarAncho);

  // Fecha local (no UTC) a N días de hoy: el panel compara contra el día
  // visible al usuario, igual que la vista.
  const _fechaEnDias = n => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  };

  beforeEach(() => {
    document.body.innerHTML = '<div id="panel-vencidos"></div>';
    S.compromisos = [];
    S.personales  = [];
    S.apartados   = [];
  });

  // AH.1d (ADR 150 D6): la teja de 36, el nombre, el estado en su propia
  // columna y el monto; sin badge ni flecha.
  it('la fila es teja, nombre, estado y monto, sin badge', () => {
    // Del 28 en adelante DIA_MANANA vuelve al 1, que ya pasó: no es "mañana".
    if (DIA_HOY >= 28) return;
    S.compromisos = [compromisoBase({ descripcion: 'Netflix', diaPago: DIA_MANANA })];
    renderPanelVencidos();
    const fila = document.querySelector('#panel-vencidos .prioridades-card__item--fila');
    expect([...fila.children].map(c => c.className)).toEqual([
      'prioridades-card__logo', 'prioridades-card__name', 'prioridades-card__estado', 'prioridades-card__amount',
    ]);
    expect(fila.querySelector('.prioridades-card__logo .bank-avatar use').getAttribute('href')).toBe('#b-netflix');
    expect(fila.querySelector('.dom-badge')).toBeNull();
    expect(fila.querySelector('.obligacion-dir')).toBeNull();
    // Lo que viene es "próximo": la pastilla gris con su fecha.
    const chip = fila.querySelector('.prioridades-card__estado .chip-estado');
    expect(chip.className).toBe('chip-estado chip-estado--proximo');
    expect(chip.textContent).toMatch(/ · mañana$/);
  });

  it('lo vencido lleva su pastilla de vencido, con el texto de toda la app', () => {
    S.compromisos = [compromisoBase({ descripcion: 'Arriendo', diaPago: 1 })];
    // El día 1 ya pasó salvo que hoy sea 1: entonces vence hoy.
    renderPanelVencidos();
    const chip = document.querySelector('#panel-vencidos .prioridades-card__estado .chip-estado');
    if (new Date().getDate() === 1) {
      expect(chip.className).toBe('chip-estado chip-estado--hoy');
    } else {
      expect(chip.className).toBe('chip-estado chip-estado--vencido');
      expect(chip.textContent).toMatch(/^Venció /);
    }
    // Sin marca, la teja de su categoría en el color de Por pagar.
    expect(document.querySelector('#panel-vencidos .prioridades-card__logo .cat-teja').dataset.dom).toBe('compromisos');
  });

  it('un apartado lleva la teja de su sección, no la de un pago', () => {
    S.apartados = [{
      id: 'a1', nombre: 'SOAT moto', montoObjetivo: 120_000, montoActual: 0,
      fechaObjetivo: _fechaEnDias(3), completado: false,
    }];
    renderPanelVencidos();
    const teja = document.querySelector('#panel-vencidos .prioridades-card__logo .cat-teja');
    expect(teja.dataset.dom).toBe('ahorro');
    expect(teja.querySelector('use').getAttribute('href')).toBe('#i-apartados');
  });

  // Regresión: `icono` admite id del catálogo o emoji legacy (CAT.2c). Solo se
  // escapaba, así que el id salía como texto plano dentro del chip.
  it('un apartado con id del catálogo pinta el símbolo, no el texto "c-carro"', () => {
    S.apartados = [{
      id: 'a1', nombre: 'SOAT moto', montoObjetivo: 120_000, montoActual: 0,
      fechaObjetivo: _fechaEnDias(3), completado: false, icono: 'c-carro',
    }];
    renderPanelVencidos();
    const teja = document.querySelector('#panel-vencidos .prioridades-card__logo .cat-teja');
    expect(teja.querySelector('use').getAttribute('href')).toBe('#c-carro');
    expect(teja.textContent).not.toContain('c-carro');
  });

  it('un apartado con emoji legacy lo sigue mostrando tal cual', () => {
    S.apartados = [{
      id: 'a1', nombre: 'SOAT moto', montoObjetivo: 120_000, montoActual: 0,
      fechaObjetivo: _fechaEnDias(3), completado: false, icono: '🛡️',
    }];
    renderPanelVencidos();
    expect(document.querySelector('#panel-vencidos .prioridades-card__logo .cat-teja').textContent.trim())
      .toBe('🛡️');
  });
});

describe('renderPanelPrioridades() - Esta semana (MV2.15b, ADR 099 D5)', () => {
  beforeEach(anchoMovil);
  afterEach(restaurarAncho);

  const _enDias = n => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  };
  const _iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const ingreso = (o = {}) => ({
    id: 'i1', descripcion: 'Salario', monto: 4_200_000, frecuencia: 'Mensual', categoria: 'Salario',
    diaPago: _enDias(1).getDate(), activo: true, fechaCreacion: '2025-01-01T00:00:00.000Z', ...o,
  });
  const panel = () => document.getElementById('panel-prioridades');

  beforeEach(() => {
    document.body.innerHTML = '<div id="panel-prioridades"></div>';
    S.compromisos = [];
    S.personales  = [];
    S.apartados   = [];
    S.ingresos    = [];
  });
  afterEach(() => { S.ingresos = []; });

  it('el título es "Esta semana", sin ícono inline, con salida al Calendario', () => {
    S.compromisos = [compromisoBase({ diaPago: DIA_MANANA })];
    renderPanelPrioridades();
    const titulo = panel().querySelector('.esta-semana__titulo');
    expect(titulo.querySelector('svg')).toBeNull();
    expect(titulo.textContent.trim()).toBe('Esta semana');
    expect(panel().querySelector('.esta-semana__calendario').getAttribute('href')).toBe('#agenda');
  });

  // La fecha real de mañana: DIA_MANANA envuelve en 1..28 y el 29 vale 2.
  it('la teja dice "Mañana" y el número; el tipo y "en N días" solo los oye el lector (SIT.2c, ADR 203 D8)', () => {
    const manana = _enDias(1).getDate();
    S.compromisos = [compromisoBase({ descripcion: 'Arriendo', diaPago: manana })];
    renderPanelPrioridades();
    const fila = panel().querySelector('.esta-semana__fila');
    const teja = fila.querySelector('.esta-semana__cuando');
    expect(teja.querySelector('i').textContent).toBe('Mañana');
    expect(teja.querySelector('b').textContent).toBe(String(manana));
    expect(teja.querySelector('em')).toBeNull();
    expect(teja.classList.contains('esta-semana__cuando--manana')).toBe(true);
    expect(fila.querySelector('.esta-semana__nombre').textContent).toBe('Arriendo');
    expect(fila.querySelector('.esta-semana__tipo')).toBeNull();
    expect(fila.querySelector('.esta-semana__lector').textContent).toMatch(/^Gasto fijo, \p{Lu}\p{Ll}+ \d{1,2}, mañana: -\$/u);
    // El monto flota antes del nombre; nada se une con punto.
    expect(fila.querySelector('.fila__texto').firstElementChild.classList.contains('fila__der')).toBe(true);
    expect(panel().textContent).not.toContain(' · ');
    expect(panel().querySelector('.prioridades-card__group-label')).toBeNull();
  });

  it('pasado mañana la teja dice el día corto, sin "Mañana" (SIT.2c)', () => {
    const fecha = _enDias(2);
    S.compromisos = [compromisoBase({ descripcion: 'Arriendo', diaPago: fecha.getDate() })];
    renderPanelPrioridades();
    const teja = panel().querySelector('.esta-semana__cuando');
    expect(teja.querySelector('i').textContent).not.toBe('Mañana');
    expect(teja.classList.contains('esta-semana__cuando--manana')).toBe(false);
    expect(panel().querySelector('.esta-semana__lector').textContent).toContain('en 2 días');
  });

  // Las filas de escritorio (AH.1d) dicen cuándo como la pastilla de "próximo".
  it('cuandoSemana(): "mañana" y "en N días" desde pasado mañana', () => {
    const lunes = new Date(2026, 10, 16);
    expect(cuandoSemana(3, lunes)).toBe('Jue 19 · en 3 días');
    expect(cuandoSemana(1, lunes)).toBe('Mar 17 · mañana');
  });

  it('el día de pago de un ingreso entra: signo más, color de ingreso y "ingreso"', () => {
    S.ingresos = [ingreso()];
    renderPanelPrioridades();
    const fila = panel().querySelector('.esta-semana__fila');
    expect(fila.querySelector('.esta-semana__nombre').textContent).toBe('Salario');
    expect(fila.querySelector('.esta-semana__lector').textContent).toMatch(/^Ingreso, /);
    const monto = fila.querySelector('.esta-semana__monto');
    expect(monto.textContent.trim()).toBe('+$4.200.000');
    expect(monto.classList.contains('esta-semana__monto--entra')).toBe(true);
    // ADR 126 D4: los totales van arriba de la tarjeta. SIT.2c (ADR 203 D8):
    // "Entra $X" es una unidad, el rótulo y su cifra en línea.
    const totales = panel().querySelector('.esta-semana__totales');
    expect(totales.textContent).toContain('Entra $4.200.000');
    expect(totales.querySelector('.esta-semana__par').classList.contains('fk-unidad')).toBe(true);
    expect(totales.querySelector('.esta-semana__rotulo')).toBeNull();
    expect(totales.textContent).toContain('Sin pagos esta semana');
    expect(totales.nextElementSibling.classList.contains('esta-semana__cuerpo')).toBe(true);
  });

  it('un ingreso que cae hoy no sale: lo dice "Atención hoy"', () => {
    S.ingresos = [ingreso({ diaPago: _enDias(0).getDate() })];
    renderPanelPrioridades();
    expect(panel().innerHTML).not.toContain('Salario');
  });

  it('el mismo día, lo que entra va primero', () => {
    S.compromisos = [compromisoBase({ descripcion: 'Arriendo', diaPago: _enDias(1).getDate() })];
    S.ingresos = [ingreso()];
    renderPanelPrioridades();
    const nombres = [...panel().querySelectorAll('.esta-semana__nombre')].map(n => n.textContent);
    expect(nombres).toEqual(['Salario', 'Arriendo']);
  });

  it('tope de cuatro filas; el resto es la fila de pie y los totales cuentan toda la semana', () => {
    S.personales = [1, 2, 3, 4, 5].map(n => ({
      id: `p${n}`, persona: `Persona ${n}`, monto: 10_000, pagado: 0, liquidado: false, fechaLimite: _iso(_enDias(n)),
    }));
    renderPanelPrioridades();
    expect(panel().querySelectorAll('.esta-semana__fila')).toHaveLength(4);
    const resto = panel().querySelector('.esta-semana__cuerpo .esta-semana__resto');
    expect(resto.textContent).toContain('Y 1 más en el Calendario');
    expect(resto.getAttribute('href')).toBe('#agenda');
    expect(panel().querySelector('.esta-semana__totales').textContent).toContain('Entra $50.000');
  });

  it('un apartado no cuenta en los totales: no le mueve dinero a nadie', () => {
    S.apartados = [{ id: 'a1', nombre: 'SOAT moto', montoObjetivo: 120_000,
      montoActual: 0, fechaObjetivo: _iso(_enDias(3)), completado: false }];
    renderPanelPrioridades();
    const totales = panel().querySelector('.esta-semana__totales').textContent;
    expect(totales).not.toContain('$120.000');
    expect(totales).toContain('Sin pagos esta semana');
  });

  it('sin ninguna fuente activa, el panel no se muestra', () => {
    renderPanelPrioridades();
    expect(panel().hidden).toBe(true);
  });
});

// ── deltasSaldoCompromisoPorEdicionGasto() ───────────────────────

// ── DSK.1d: la tarjeta fusionada de escritorio (ADR 070 D8 y D9) ──

describe('renderPanelVencidos() - "Lo que tienes que pagar" en escritorio (DSK.1d)', () => {
  beforeEach(anchoEscritorio);
  afterEach(restaurarAncho);

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 6, 15)); // 15 julio 2026
    document.body.innerHTML = `
      <div id="panel-vencidos" class="bento__cell bento__cell--flat bento__cell--half"
           aria-label="Deudas y pagos vencidos"></div>
      <div id="panel-prioridades"></div>`;
    S.compromisos = [];
    S.personales  = [];
    S.apartados   = [];
    S.gastos      = [];
  });

  afterEach(() => { vi.useRealTimers(); });

  const panel = () => document.getElementById('panel-vencidos');

  /** Dos vencidos (días 13 y 14) y uno que vence en dos días (día 17). */
  const sembrarMixto = () => {
    S.compromisos = [
      compromisoBase({ id: 'v1', descripcion: 'Crédito Bancolombia', tipo: 'deuda-entidad',
        cuotaMensual: 1_284_500, saldoTotal: 20_000_000, monto: undefined, diaPago: 13 }),
      compromisoBase({ id: 'v2', descripcion: 'Plan Claro', monto: 189_900, diaPago: 14 }),
      compromisoBase({ id: 'p1', descripcion: 'Internet Movistar', monto: 139_900, diaPago: 17 }),
    ];
  };

  // El defecto que corrige: para saber cuánto debía en total, el usuario tenía
  // que sumar dos cifras de dos tarjetas.
  it('una sola tarjeta con lo vencido al frente y lo que viene detrás', () => {
    sembrarMixto();
    renderPanelVencidos();
    renderPanelPrioridades();

    expect(panel().querySelector('.card__title').textContent).toBe('Lo que tienes que pagar');
    const grupos = [...panel().querySelectorAll('.prioridades-card__group-label')]
      .map(l => l.textContent.trim());
    expect(grupos[0]).toBe('Pagos vencidos');
    expect(grupos).toHaveLength(2);
    expect(panel().querySelectorAll('.prioridades-card__item')).toHaveLength(3);

    // Y la celda de al lado se queda sin contenido propio: lo que mostraba
    // vive dentro de esta tarjeta.
    const prioridades = document.getElementById('panel-prioridades');
    expect(prioridades.hidden).toBe(true);
    expect(prioridades.innerHTML).toBe('');
  });

  // D9: la tarjeta ES la celda. Antes iba dentro de una celda `--flat`, con su
  // borde 24px por dentro del de la columna de al lado.
  it('la celda deja de ser un marco: pierde --flat y no lleva tarjeta dentro', () => {
    sembrarMixto();
    renderPanelVencidos();

    expect(panel().classList.contains('bento__cell--flat')).toBe(false);
    expect(panel().classList.contains('obligaciones-card')).toBe(true);
    expect(panel().querySelector('.vencidos-card')).toBeNull();
    expect(panel().getAttribute('aria-label')).toBe('Lo que tienes que pagar');
  });

  // El pie es la corrección de M10: la suma ya está hecha y va en el botón.
  it('el pie lleva la cifra dentro del botón y el resto al lado', () => {
    sembrarMixto();
    renderPanelVencidos();

    const boton = panel().querySelector('.vencidos-card__pagar');
    expect(boton.textContent.trim()).toBe('Pagar los 2 · $1.474.400');
    expect(boton.getAttribute('data-action')).toBe('inicio-pagar-lote');
    expect(panel().querySelector('.obligaciones-card__resto').textContent.trim())
      .toBe('3 pagos · suman $1.614.300');
  });

  // El primer grupo lista exactamente lo que paga el botón: si no, la cifra
  // del botón dejaría de ser cierta, que es el defecto que D8 corrige. OB.1:
  // con lo de hoy dentro, el rótulo ya no dice "Ya se venció".
  it('lo que vence hoy sigue en el grupo del lote, que se rotula por su estado real', () => {
    S.compromisos = [
      compromisoBase({ id: 'v1', descripcion: 'Crédito', tipo: 'deuda-entidad',
        cuotaMensual: 100_000, saldoTotal: 1_000_000, monto: undefined, diaPago: 13 }),
      compromisoBase({ id: 'v2', descripcion: 'Netflix', monto: 44_900, diaPago: 15 }),
    ];
    renderPanelVencidos();

    expect(panel().querySelector('.prioridades-card__group-label').textContent.trim()).toBe('Pagos para hoy');
    // AH.1d (ADR 150 D6): el estado va en su columna, en la pastilla de D1.
    const estados = [...panel().querySelectorAll('.prioridades-card__estado .chip-estado')]
      .map(e => ({ t: e.textContent, vencido: e.classList.contains('chip-estado--vencido') }));
    expect(estados).toEqual([
      { t: 'Venció hace 2 días', vencido: true },
      { t: 'Vence hoy',          vencido: false },
    ]);
    expect(panel().querySelector('.vencidos-card__pagar').textContent.trim())
      .toBe('Pagar los 2 · $144.900');
  });

  // OB.1: el botón cobra lo que falta del mes; una deuda con abono parcial no
  // suma la cuota entera.
  it('una deuda con abono parcial suma lo que falta, como el lote', () => {
    S.compromisos = [
      compromisoBase({ id: 'v1', descripcion: 'Crédito', tipo: 'deuda-entidad',
        cuotaMensual: 100_000, saldoTotal: 1_000_000, monto: undefined, diaPago: 13 }),
      compromisoBase({ id: 'v2', descripcion: 'Netflix', monto: 44_900, diaPago: 14 }),
    ];
    S.gastos = [{ id: 'g1', compromisoId: 'v1', monto: 40_000, fecha: '2026-07-02', categoria: 'Deudas' }];
    renderPanelVencidos();

    expect(panel().querySelector('.vencidos-card__pagar').textContent.trim())
      .toBe('Pagar los 2 · $104.900');
  });

  // Con un solo vencido el lote no ahorra nada (umbral de CAL.5b), pero el
  // resumen del pie sigue diciendo cuánto se debe.
  it('con un solo vencido no hay botón de lote, y el pie se queda', () => {
    S.compromisos = [compromisoBase({ id: 'v1', descripcion: 'Arriendo', monto: 900_000, diaPago: 13 })];
    renderPanelVencidos();

    expect(panel().querySelector('.vencidos-card__pagar')).toBeNull();
    expect(panel().querySelector('.obligaciones-card__resto').textContent.trim())
      .toBe('1 pago · suman $900.000');
  });

  it('sin nada con fecha, la tarjeta se queda y cambia lo que dice dentro', () => {
    S.compromisos = [compromisoBase({ id: 'f1', descripcion: 'Arriendo', monto: 900_000, diaPago: 28 })];
    renderPanelVencidos();

    expect(panel().hidden).toBe(false);
    expect(panel().querySelector('.prioridades-card__empty').textContent.trim())
      .toBe('Todo al día. Sin vencimientos en los próximos 7 días.');
    expect(panel().querySelector('.obligaciones-card__pie')).toBeNull();
  });

  it('sin compromisos activos la celda desaparece de la rejilla', () => {
    renderPanelVencidos();
    expect(panel().hidden).toBe(true);
    expect(panel().innerHTML).toBe('');
  });

  // Los que no caben no desaparecen en silencio: la fila explícita que tenía
  // "Pendientes del mes" viaja con el grupo.
  it('con más de 4 vencidos, 4 filas y la salida a "Por pagar" con el conteo real', () => {
    S.compromisos = Array.from({ length: 6 }, (_, i) => compromisoBase({
      id: `c${i}`, descripcion: `Fijo ${i}`, monto: 10_000, diaPago: 13,
    }));
    renderPanelVencidos();

    const grupoVencido = panel().querySelector('.prioridades-card__group');
    expect(grupoVencido.querySelectorAll('.prioridades-card__item')).toHaveLength(4);
    const verMas = grupoVencido.querySelector('.vencidos-card__ver-mas');
    expect(verMas.textContent).toBe('Ver los 6');
    expect(verMas.getAttribute('href')).toBe('#compromisos');
    // El total del botón cuenta los 6, no los 4 visibles.
    expect(panel().querySelector('.vencidos-card__pagar').textContent.trim())
      .toBe('Pagar los 6 · $60.000');
  });

  // Bajo 1024px nada de esto pasa: es territorio de la auditoría móvil.
  it('bajo el umbral vuelven las dos tarjetas de siempre', () => {
    sembrarMixto();
    anchoMovil();
    renderPanelVencidos();
    renderPanelPrioridades();

    expect(panel().querySelector('.vencidos-card__title').textContent).toContain('Pendientes del mes');
    expect(panel().classList.contains('bento__cell--flat')).toBe(true);
    expect(panel().classList.contains('obligaciones-card')).toBe(false);
    expect(document.getElementById('panel-prioridades').hidden).toBe(false);
    // MV2.15b (ADR 099 D5): la celda de móvil es "Esta semana".
    expect(document.querySelector('.esta-semana__titulo').textContent).toBe('Esta semana');
  });
});

describe('deltasSaldoCompromisoPorEdicionGasto()', () => {
  it('crear gasto con compromisoId: delta negativo (saldo deuda baja)', () => {
    const deltas = deltasSaldoCompromisoPorEdicionGasto(
      null,
      { compromisoId: 'd1', monto: 200_000 }
    );
    expect(deltas).toEqual({ d1: -200_000 });
  });

  it('eliminar gasto con compromisoId: delta positivo (saldo deuda sube)', () => {
    const deltas = deltasSaldoCompromisoPorEdicionGasto(
      { compromisoId: 'd1', monto: 200_000 },
      null
    );
    expect(deltas).toEqual({ d1: 200_000 });
  });

  it('editar solo el monto, mismo compromiso: delta = monto_antes - monto_después', () => {
    const deltas = deltasSaldoCompromisoPorEdicionGasto(
      { compromisoId: 'd1', monto: 200_000 },
      { compromisoId: 'd1', monto: 300_000 }
    );
    expect(deltas).toEqual({ d1: -100_000 });
  });

  it('editar bajando el monto: delta positivo (revertir parte del abono)', () => {
    const deltas = deltasSaldoCompromisoPorEdicionGasto(
      { compromisoId: 'd1', monto: 300_000 },
      { compromisoId: 'd1', monto: 100_000 }
    );
    expect(deltas).toEqual({ d1: 200_000 });
  });

  it('cambiar de un compromiso a otro: revierte el viejo, aplica el nuevo', () => {
    const deltas = deltasSaldoCompromisoPorEdicionGasto(
      { compromisoId: 'd1', monto: 200_000 },
      { compromisoId: 'd2', monto: 300_000 }
    );
    expect(deltas).toEqual({ d1: 200_000, d2: -300_000 });
  });

  it('desvincular (compromisoId pasa a null): revierte el viejo', () => {
    const deltas = deltasSaldoCompromisoPorEdicionGasto(
      { compromisoId: 'd1', monto: 200_000 },
      { compromisoId: null, monto: 200_000 }
    );
    expect(deltas).toEqual({ d1: 200_000 });
  });

  it('vincular (gasto previo sin compromisoId): aplica al nuevo', () => {
    const deltas = deltasSaldoCompromisoPorEdicionGasto(
      { compromisoId: null, monto: 200_000 },
      { compromisoId: 'd1', monto: 200_000 }
    );
    expect(deltas).toEqual({ d1: -200_000 });
  });

  it('mismo compromiso, mismo monto: delta vacío (no hay nada que hacer)', () => {
    const deltas = deltasSaldoCompromisoPorEdicionGasto(
      { compromisoId: 'd1', monto: 200_000 },
      { compromisoId: 'd1', monto: 200_000 }
    );
    expect(deltas).toEqual({});
  });

  it('ambos null: delta vacío', () => {
    const deltas = deltasSaldoCompromisoPorEdicionGasto(null, null);
    expect(deltas).toEqual({});
  });

  it('ambos sin compromisoId: delta vacío', () => {
    const deltas = deltasSaldoCompromisoPorEdicionGasto(
      { compromisoId: null, monto: 100_000 },
      { compromisoId: null, monto: 200_000 }
    );
    expect(deltas).toEqual({});
  });
});

// ── detectarDeudaCreciente() ─────────────────────────────────────

describe('detectarDeudaCreciente()', () => {
  const datos = (overrides = {}) => ({
    tipo:         'deuda-entidad',
    saldoTotal:   '10000000',
    cuotaMensual: '300000',
    tasa:         '24',
    tasaUnidad:   'EA',
    ...overrides,
  });

  it('devuelve null para tipo fijo (no aplica a gastos fijos)', () => {
    expect(detectarDeudaCreciente(datos({ tipo: 'fijo' }))).toBeNull();
  });

  it('devuelve null cuando la tasa es 0', () => {
    expect(detectarDeudaCreciente(datos({ tasa: '0' }))).toBeNull();
  });

  it('devuelve null cuando la tasa está vacía (deuda-personal sin interés)', () => {
    expect(detectarDeudaCreciente(datos({ tipo: 'deuda-personal', tasa: '' }))).toBeNull();
  });

  it('devuelve null cuando el saldo es 0', () => {
    expect(detectarDeudaCreciente(datos({ saldoTotal: '0' }))).toBeNull();
  });

  it('devuelve null cuando la cuota es 0', () => {
    expect(detectarDeudaCreciente(datos({ cuotaMensual: '0' }))).toBeNull();
  });

  it('devuelve null cuando la cuota cubre el interés mensual EA (caso normal)', () => {
    // saldo=10M, EA=24% → interesMensual ~180.900 < cuota=300.000 → sin alerta.
    expect(detectarDeudaCreciente(datos())).toBeNull();
  });

  it('detecta alerta cuando la cuota no cubre el interés mensual EA', () => {
    // saldo=10M, EA=24% → interesMensual ~180.900 > cuota=100.000 → alerta.
    const r = detectarDeudaCreciente(datos({ cuotaMensual: '100000' }));
    expect(r).not.toBeNull();
    expect(r.cuotaMensual).toBe(100_000);
    expect(r.interesMensual).toBeGreaterThan(100_000);
    expect(r.deficit).toBeGreaterThan(0);
    expect(r.deficit).toBeCloseTo(r.interesMensual - r.cuotaMensual, 5);
  });

  it('detecta alerta cuando la cuota no cubre el interés mensual (tasaUnidad mensual)', () => {
    // saldo=1M, tasa=10% mensual → interesMensual=100.000 > cuota=90.000 → alerta.
    const r = detectarDeudaCreciente(datos({
      tipo:         'deuda-personal',
      saldoTotal:   '1000000',
      cuotaMensual: '90000',
      tasa:         '10',
      tasaUnidad:   'mensual',
    }));
    expect(r).not.toBeNull();
    expect(r.interesMensual).toBeCloseTo(100_000, 0);
    expect(r.cuotaMensual).toBe(90_000);
    expect(r.deficit).toBeCloseTo(10_000, 0);
  });

  it('devuelve null cuando la cuota supera el interés mensual (tasaUnidad mensual)', () => {
    // saldo=1M, tasa=10% mensual → interesMensual=100.000 < cuota=110.000 → sin alerta.
    expect(detectarDeudaCreciente(datos({
      tipo:         'deuda-personal',
      saldoTotal:   '1000000',
      cuotaMensual: '110000',
      tasa:         '10',
      tasaUnidad:   'mensual',
    }))).toBeNull();
  });

  it('detecta alerta cuando cuota = interés exacto (la deuda no baja ni sube)', () => {
    // cuota=interés → cuota <= interés → alerta (deficit ≈ 0).
    const r = detectarDeudaCreciente(datos({
      tipo:         'deuda-personal',
      saldoTotal:   '1000000',
      cuotaMensual: '100000',
      tasa:         '10',
      tasaUnidad:   'mensual',
    }));
    expect(r).not.toBeNull();
    expect(r.deficit).toBeCloseTo(0, 5);
  });
});

// ── INTEGRACIÓN: FLUJO COMPLETO DE ABONO ─────────────────────────

describe('integración: flujo completo de abono a deuda', () => {
  const deudaBase = {
    id: 'deuda-1',
    descripcion: 'Tarjeta Visa',
    tipo: 'deuda-entidad',
    activo: true,
    tasa: 0.28,
    tasaUnidad: 'EA',
    saldoTotal: 500_000,
    cuotaMensual: 100_000,
    diaPago: 15,
    frecuencia: 'Mensual',
  };
  const datosBase = { cuentaId: 'c1', fecha: '2026-05-27', nota: '' };

  it('abono parcial: valida, ajusta monto y aplica correctamente', () => {
    const deuda = { ...deudaBase, saldoTotal: 500_000 };
    const datos = { ...datosBase, monto: '200000', compromisoId: deuda.id };

    const errores = validarAbono(datos, deuda);
    expect(errores).toHaveLength(0);

    const { montoAjustado, saldaDeuda } = ajustarMontoAbono(200_000, 500_000);
    expect(montoAjustado).toBe(200_000);
    expect(saldaDeuda).toBe(false);

    const nuevoSaldo = aplicarAbonoASaldo(500_000, montoAjustado);
    expect(nuevoSaldo).toBe(300_000);
  });

  it('abono que salda: monto mayor al saldo se ajusta y deja saldo en 0', () => {
    const deuda = { ...deudaBase, saldoTotal: 100_000 };
    const datos = { ...datosBase, monto: '150000', compromisoId: deuda.id };

    const errores = validarAbono(datos, deuda);
    expect(errores).toHaveLength(0);

    const { montoAjustado, saldaDeuda } = ajustarMontoAbono(150_000, 100_000);
    expect(montoAjustado).toBe(100_000);
    expect(saldaDeuda).toBe(true);

    const nuevoSaldo = aplicarAbonoASaldo(100_000, montoAjustado);
    expect(nuevoSaldo).toBe(0);
  });

  it('revertir abono al eliminar gasto-abono restaura el saldo original', () => {
    const saldoOriginal  = 500_000;
    const montoAbono     = 200_000;

    const saldoTrasAbono = aplicarAbonoASaldo(saldoOriginal, montoAbono);
    expect(saldoTrasAbono).toBe(300_000);

    const saldoRestaurado = revertirAbonoDeSaldo(saldoTrasAbono, montoAbono);
    expect(saldoRestaurado).toBe(500_000);
  });
});

// ── calcularAbonosDelMes ─────────────────────────────────────────

describe('calcularAbonosDelMes()', () => {
  const gastos = [
    { compromisoId: 'deuda-1', fecha: '2026-06-05', monto: 20_000 },
    { compromisoId: 'deuda-1', fecha: '2026-06-20', monto: 30_000 },
    { compromisoId: 'deuda-2', fecha: '2026-06-10', monto: 50_000 },
    { compromisoId: 'deuda-1', fecha: '2026-05-15', monto: 100_000 },
  ];

  it('suma los abonos del mes correcto para un compromiso', () => {
    expect(calcularAbonosDelMes(gastos, 'deuda-1', '2026-06')).toBe(50_000);
  });

  it('no suma abonos de otro mes', () => {
    expect(calcularAbonosDelMes(gastos, 'deuda-1', '2026-05')).toBe(100_000);
  });

  it('no suma abonos de otro compromiso', () => {
    expect(calcularAbonosDelMes(gastos, 'deuda-2', '2026-06')).toBe(50_000);
  });

  it('devuelve 0 si no hay gastos para ese compromiso y mes', () => {
    expect(calcularAbonosDelMes(gastos, 'deuda-99', '2026-06')).toBe(0);
  });

  it('devuelve 0 con array vacío', () => {
    expect(calcularAbonosDelMes([], 'deuda-1', '2026-06')).toBe(0);
  });

  it('devuelve 0 con gastos null/undefined', () => {
    expect(calcularAbonosDelMes(null, 'deuda-1', '2026-06')).toBe(0);
  });

  it('ignora gastos sin compromisoId', () => {
    const g = [{ fecha: '2026-06-01', monto: 999 }];
    expect(calcularAbonosDelMes(g, 'deuda-1', '2026-06')).toBe(0);
  });
});

// ── fechaUltimoAbono (FD1) ───────────────────────────────────────

describe('fechaUltimoAbono()', () => {
  const gastos = [
    { compromisoId: 'deuda-1', fecha: '2026-06-05', monto: 20_000 },
    { compromisoId: 'deuda-1', fecha: '2026-07-22', monto: 30_000 },
    { compromisoId: 'deuda-1', fecha: '2026-05-15', monto: 100_000 },
    { compromisoId: 'deuda-2', fecha: '2026-12-10', monto: 50_000 },
  ];

  it('devuelve la fecha más reciente de los abonos del compromiso', () => {
    expect(fechaUltimoAbono(gastos, 'deuda-1')).toBe('2026-07-22');
  });

  it('no mira los abonos de otro compromiso', () => {
    expect(fechaUltimoAbono(gastos, 'deuda-2')).toBe('2026-12-10');
  });

  it('devuelve null si el compromiso no tiene abonos', () => {
    expect(fechaUltimoAbono(gastos, 'deuda-99')).toBeNull();
  });

  it('devuelve null con entradas vacías o inválidas', () => {
    expect(fechaUltimoAbono([], 'deuda-1')).toBeNull();
    expect(fechaUltimoAbono(null, 'deuda-1')).toBeNull();
    expect(fechaUltimoAbono(gastos, '')).toBeNull();
  });

  it('ignora abonos sin fecha', () => {
    const g = [{ compromisoId: 'deuda-1', monto: 10_000 }];
    expect(fechaUltimoAbono(g, 'deuda-1')).toBeNull();
  });
});

// ── estadoPagoMes ────────────────────────────────────────────────

describe('estadoPagoMes()', () => {
  const deuda = {
    id: 'deuda-1', tipo: 'deuda-entidad', cuotaMensual: 200_000,
  };
  const fijo = {
    id: 'fijo-1', tipo: 'fijo', monto: 500_000,
  };

  const gastoDeuda20k  = [{ compromisoId: 'deuda-1', fecha: '2026-06-10', monto: 20_000 }];
  const gastoDeuda200k = [{ compromisoId: 'deuda-1', fecha: '2026-06-10', monto: 200_000 }];
  const gastoFijo      = [{ compromisoId: 'fijo-1',  fecha: '2026-06-05', monto: 500_000 }];

  it('ninguno: sin gastos vinculados ese mes', () => {
    expect(estadoPagoMes([], deuda, '2026-06')).toBe('ninguno');
  });

  it('parcial: abono de deuda cubre menos que la cuota', () => {
    expect(estadoPagoMes(gastoDeuda20k, deuda, '2026-06')).toBe('parcial');
  });

  it('completo: abono de deuda cubre exactamente la cuota', () => {
    expect(estadoPagoMes(gastoDeuda200k, deuda, '2026-06')).toBe('completo');
  });

  it('completo: abono de deuda supera la cuota', () => {
    const g = [{ compromisoId: 'deuda-1', fecha: '2026-06-10', monto: 250_000 }];
    expect(estadoPagoMes(g, deuda, '2026-06')).toBe('completo');
  });

  it('completo: múltiples abonos que juntos cubren la cuota', () => {
    const g = [
      { compromisoId: 'deuda-1', fecha: '2026-06-05', monto: 100_000 },
      { compromisoId: 'deuda-1', fecha: '2026-06-20', monto: 100_000 },
    ];
    expect(estadoPagoMes(g, deuda, '2026-06')).toBe('completo');
  });

  it('parcial: múltiples abonos que no alcanzan la cuota', () => {
    const g = [
      { compromisoId: 'deuda-1', fecha: '2026-06-05', monto: 50_000 },
      { compromisoId: 'deuda-1', fecha: '2026-06-20', monto: 50_000 },
    ];
    expect(estadoPagoMes(g, deuda, '2026-06')).toBe('parcial');
  });

  it('gasto fijo: cualquier pago vinculado = completo (no tiene cuota parcial)', () => {
    expect(estadoPagoMes(gastoFijo, fijo, '2026-06')).toBe('completo');
  });

  it('gasto fijo: sin gastos vinculados = ninguno', () => {
    expect(estadoPagoMes([], fijo, '2026-06')).toBe('ninguno');
  });

  it('ninguno: compromiso null', () => {
    expect(estadoPagoMes(gastoDeuda20k, null, '2026-06')).toBe('ninguno');
  });

  it('completo: deuda sin cuotaMensual definida, cualquier abono = completo', () => {
    const deudaSinCuota = { id: 'deuda-1', tipo: 'deuda-entidad', cuotaMensual: 0 };
    expect(estadoPagoMes(gastoDeuda20k, deudaSinCuota, '2026-06')).toBe('completo');
  });

  it('ninguno: gastos de otro mes no cuentan', () => {
    const gOtroMes = [{ compromisoId: 'deuda-1', fecha: '2026-05-10', monto: 200_000 }];
    expect(estadoPagoMes(gOtroMes, deuda, '2026-06')).toBe('ninguno');
  });
});

// ── renderResumenExtra() ────────────────────────────────────────

describe('renderResumenExtra()', () => {
  it('sin extra, muestra invitación a probar', () => {
    const html = renderResumenExtra(null, null, 0);
    expect(html).toContain('Escribe un monto');
    expect(html).toContain('resumen-extra');
    expect(html).not.toContain('--activo');
  });

  it('con extra y ahorro real, muestra impacto con clase --activo', () => {
    const sinExtra = {
      avalancha: { meses: 36, interesesTotales: 500_000, completo: true },
      bolaNieve: { meses: 38, interesesTotales: 520_000, completo: true },
    };
    const conExtra = {
      avalancha: { meses: 24, interesesTotales: 300_000, completo: true },
      bolaNieve: { meses: 26, interesesTotales: 320_000, completo: true },
    };
    const html = renderResumenExtra(sinExtra, conExtra, 100_000);
    expect(html).toContain('--activo');
    expect(html).toContain('Impacto de tu pago extra');
    expect(html).toContain('$100.000');
    expect(html).toContain('menos');
  });

  it('con extra pero sin mejora significativa, sugiere monto mayor', () => {
    const base = {
      avalancha: { meses: 12, interesesTotales: 50_000, completo: true },
    };
    const igual = {
      avalancha: { meses: 12, interesesTotales: 50_000, completo: true },
    };
    const html = renderResumenExtra(base, igual, 1000);
    expect(html).toContain('no cambia significativamente');
    expect(html).not.toContain('--activo');
  });

  it('si ambos planes son inviables, no muestra resumen', () => {
    const inviable = {
      avalancha: { meses: 600, interesesTotales: 0, completo: false },
    };
    const html = renderResumenExtra(inviable, inviable, 50_000);
    expect(html).toBe('');
  });
});

// ── Regresión: el impacto no muestra cifras absurdas con plan inviable ────
// Bug reportado: la cuota no cubre el interés → la simulación base diverge
// (saldo crece, interesesTotales explota a ~1e29 y meses se topa en 600). Al
// comparar contra esa base salían "terminas 49 años antes y ahorras $6e29".

describe('impacto de deudas - plan base inviable (regresión cifras absurdas)', () => {
  // Deuda donde la cuota ($50.000) no cubre el interés mensual (~$221.000):
  // sola, su saldo crece mes a mes y nunca se paga.
  const deudasInviables = () => filtrarDeudasPagables([
    deudaBase({ saldoTotal: 10_000_000, cuotaMensual: 50_000, tasa: 0.30, tasaUnidad: 'EA' }),
  ]);

  it('precondición: la base diverge (no completa) y un extra grande sí la vuelve viable', () => {
    const deudas = deudasInviables();
    expect(compararEstrategias(deudas, 0).avalancha.completo).toBe(false);
    expect(compararEstrategias(deudas, 2_000_000).avalancha.completo).toBe(true);
  });

  it('renderResumenExtra: con base inviable explica que sin el extra no se paga, sin cifras absurdas', () => {
    const deudas   = deudasInviables();
    const sinExtra = compararEstrategias(deudas, 0);
    const conExtra = compararEstrategias(deudas, 2_000_000);

    const html = renderResumenExtra(sinExtra, conExtra, 2_000_000);

    expect(html).toContain('Impacto de tu pago extra');
    expect(html).toContain('no se termina de pagar');
    // El bug mostraba "terminas X años antes" y "$...e+29": no deben aparecer.
    expect(html).not.toContain('terminas');
    expect(html).not.toContain('menos en intereses');
    expect(html).not.toContain('e+');
  });

  it('renderImpactoAvalancha: plan incompleto muestra "No se termina de pagar" en vez del total divergente', () => {
    const resultado = compararEstrategias(deudasInviables(), 0);
    const html = renderImpactoAvalancha(resultado, 0);

    expect(html).toContain('No se termina de pagar');
    expect(html).not.toContain('e+');
    // No debe colarse el banner comparativo con un ahorro entre estrategias.
    expect(html).not.toContain('te ahorrarías');
  });

  it('renderImpactoAvalancha: plan completo sigue mostrando el total de intereses normal', () => {
    const deudas = filtrarDeudasPagables([
      deudaBase({ saldoTotal: 1_000_000, cuotaMensual: 200_000, tasa: 0.30, tasaUnidad: 'EA' }),
    ]);
    const resultado = compararEstrategias(deudas, 0);
    expect(resultado.avalancha.completo).toBe(true);

    const html = renderImpactoAvalancha(resultado, 0);
    expect(html).toContain('Total que pagas en intereses');
    expect(html).not.toContain('No se termina de pagar');
  });
});

// ── comparativa D.4: frases que ayudan a decidir Avalancha vs Bola de nieve ──

describe('comparativa Avalancha vs Bola de nieve (D.4)', () => {
  it('escenario clásico: bloque "¿Cómo elegir?" con las dos frases de decisión', () => {
    const deudas = filtrarDeudasPagables([
      deudaBase({ id: 'cara',  descripcion: 'Tarjeta',       saldoTotal: 5_000_000, cuotaMensual: 200_000, tasa: 0.40, tasaUnidad: 'EA' }),
      deudaBase({ id: 'chica', descripcion: 'Crédito chico', saldoTotal: 500_000,   cuotaMensual: 50_000,  tasa: 0.10, tasaUnidad: 'EA' }),
    ]);
    const resultado = compararEstrategias(deudas, 100_000);
    // Precondición: las dos estrategias tienen una ventaja real.
    expect(resultado.ahorroIntereses).toBeGreaterThan(0);

    const html = renderImpactoAvalancha(resultado, 100_000);

    expect(html).toContain('¿Cómo elegir?');
    expect(html).toContain('estrategia-card__decidir');
    // Lado Avalancha: ahorro de dinero.
    expect(html).toContain('Avalancha');
    expect(html).toContain('en intereses');
    // Lado Bola de nieve: impulso temprano (cierra antes la primera deuda).
    expect(html).toContain('Bola de nieve');
    expect(html).toContain('cierras tu primera deuda');
    expect(html).toContain('antes');
    // Nunca cifras divergentes.
    expect(html).not.toContain('e+');
  });

  it('empate con extra > 0: ambas dan lo mismo, sin bloque de decisión', () => {
    const deudas = filtrarDeudasPagables([
      deudaBase({ id: 'a', descripcion: 'A', saldoTotal: 1_000_000, cuotaMensual: 100_000, tasa: 0.20, tasaUnidad: 'EA' }),
      deudaBase({ id: 'b', descripcion: 'B', saldoTotal: 1_000_000, cuotaMensual: 100_000, tasa: 0.20, tasaUnidad: 'EA' }),
    ]);
    const resultado = compararEstrategias(deudas, 50_000);
    const html = renderImpactoAvalancha(resultado, 50_000);

    expect(html).toContain('mismo costo');
    expect(html).not.toContain('¿Cómo elegir?');
  });

  it('empate sin extra: invita a probar la palanca "Aumentar la cuota", sin bloque de decisión', () => {
    const deudas = filtrarDeudasPagables([
      deudaBase({ id: 'a', descripcion: 'A', saldoTotal: 1_000_000, cuotaMensual: 100_000, tasa: 0.20, tasaUnidad: 'EA' }),
      deudaBase({ id: 'b', descripcion: 'B', saldoTotal: 1_000_000, cuotaMensual: 100_000, tasa: 0.20, tasaUnidad: 'EA' }),
    ]);
    const resultado = compararEstrategias(deudas, 0);
    const html = renderImpactoAvalancha(resultado, 0);

    expect(html).toContain('Aumentar la cuota');
    expect(html).not.toContain('¿Cómo elegir?');
  });
});

// ── renderEstrategiaPago: jerarquía D.15d-2 (orden arriba, palancas abajo) ──

describe('renderEstrategiaPago jerarquía: nivel orden arriba, palancas abajo', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="estrategia-pago"></div>';
    setEstrategiaUI({ extraMensual: 0, alternativaActiva: null });
    S.ingresos = [];
    S.compromisos = [
      deudaBase({ id: 'd1', descripcion: 'Deuda A', saldoTotal: 5_000_000, cuotaMensual: 200_000, tasa: 0.28, tasaUnidad: 'EA' }),
      deudaBase({ id: 'd2', descripcion: 'Deuda B', saldoTotal: 1_000_000, cuotaMensual: 100_000, tasa: 0.12, tasaUnidad: 'EA' }),
    ];
  });

  it('el picker de orden aparece antes de la sección de palancas en el DOM', () => {
    renderEstrategiaPago();
    const el = document.getElementById('estrategia-pago');
    const picker = el.querySelector('.estrategia-cards');
    const palancas = el.querySelector('.estrategia-card__palancas');
    expect(picker).not.toBeNull();
    expect(palancas).not.toBeNull();
    expect(picker.compareDocumentPosition(palancas) & 4).toBeTruthy();
  });

  it('la sección de palancas es siempre visible (ya no un <details> acelerador)', () => {
    renderEstrategiaPago();
    expect(document.querySelector('.estrategia-card__acelerador')).toBeNull();
    const palancas = document.querySelector('.estrategia-card__palancas');
    expect(palancas).not.toBeNull();
    expect(palancas.querySelector('.estrategia-card__selector')).not.toBeNull();
  });

  it('el input de extra vive en la palanca "Aumentar la cuota", no arriba de la card', () => {
    setEstrategiaUI({ alternativaActiva: 'aumentar' });
    renderEstrategiaPago();
    const remedio = document.querySelector('.estrategia-card__palancas .estrategia-card__remedio');
    const input = remedio.querySelector('#estrategia-extra');
    expect(input).not.toBeNull();
    const header = document.querySelector('.estrategia-card__header');
    expect(header.compareDocumentPosition(input) & 4).toBeTruthy();
  });

  it('el botón "Aplicar este aumento" está siempre en la palanca Aumentar (absorbe D.15e)', () => {
    setEstrategiaUI({ alternativaActiva: 'aumentar', extraMensual: 0 });
    renderEstrategiaPago();
    const btn = document.querySelector('[data-action="aplicar-aumento-cuota"]');
    expect(btn).not.toBeNull();
    expect(btn.disabled).toBe(true);
    setEstrategiaUI({ extraMensual: 50_000 });
    renderEstrategiaPago();
    expect(document.querySelector('[data-action="aplicar-aumento-cuota"]').disabled).toBe(false);
  });
});

// ── renderEstrategiaPago: D.16b (ADR 036 D2, picker y comparativa visuales) ──

describe('renderEstrategiaPago D.16b: header, picker e íconos', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="estrategia-pago"></div>';
    setEstrategiaUI({ extraMensual: 0 });
    S.compromisos = [
      deudaBase({ id: 'd1', descripcion: 'Deuda A', saldoTotal: 5_000_000, cuotaMensual: 200_000, tasa: 0.28, tasaUnidad: 'EA' }),
      deudaBase({ id: 'd2', descripcion: 'Deuda B', saldoTotal: 1_000_000, cuotaMensual: 100_000, tasa: 0.12, tasaUnidad: 'EA' }),
    ];
  });

  it('eyebrow "Estrategia de pago" arriba de la card + header con Tino pensando y título nuevo', () => {
    renderEstrategiaPago();
    const el = document.getElementById('estrategia-pago');
    expect(el.querySelector('.grupo-eyebrow').textContent.trim()).toBe('Estrategia de pago');
    // ADR 129: la teja del bombillo pasó a Tino pensando.
    expect(el.querySelector('.estrategia-card__tino[data-pose="pensando"]')).not.toBeNull();
    expect(el.querySelector('.estrategia-card__title').textContent.trim()).toBe('¿Cómo salir más rápido?');
  });

  // D9 (regla R1): el encabezado no cambia de nombre según cuántas deudas haya.
  it('D9: con una sola deuda el encabezado es el mismo (eyebrow + "¿Cómo salir más rápido?")', () => {
    S.compromisos = [S.compromisos[0]];
    renderEstrategiaPago();
    const el = document.getElementById('estrategia-pago');
    expect(el.querySelector('.grupo-eyebrow').textContent.trim()).toBe('Estrategia de pago');
    expect(el.querySelector('.estrategia-card__title').textContent.trim()).toBe('¿Cómo salir más rápido?');
    // Lo que cambia es el cuerpo, no la identidad de la card.
    expect(el.querySelector('.estrategia-card__placeholder')).not.toBeNull();
  });

  it('Bola de nieve usa su símbolo propio i-snowball (ya no el círculo genérico)', () => {
    renderEstrategiaPago();
    const pickBola = document.querySelector('[data-estrategia="bolaNieve"]');
    expect(pickBola.innerHTML).toContain('#i-snowball');
    expect(pickBola.innerHTML).not.toContain('#i-circle');
  });

  it('la comparativa usa íconos de sprite en vez de emojis (💰🏆ℹ️ fuera)', () => {
    const deudas = filtrarDeudasPagables(S.compromisos);
    const conVentaja = compararEstrategias(deudas, 100_000);
    const htmlDecidir = renderImpactoAvalancha(conVentaja, 100_000);
    const sinExtra = compararEstrategias(deudas, 0);
    const htmlBase = renderImpactoAvalancha(sinExtra, 0);
    for (const html of [htmlDecidir, htmlBase]) {
      expect(html).not.toMatch(/💰|🏆|ℹ️/u);
    }
  });
});

// ── renderEstrategiaPago: D.16c (ADR 036 D3/D4, acelerador + panel en 2 capas) ──

describe('renderEstrategiaPago D.16c: tiles del selector e íconos sin emoji', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="estrategia-pago"></div>';
    setEstrategiaUI({ extraMensual: 0, panelAlternativasAbierto: true, alternativaActiva: 'renegociar' });
    S.compromisos = [
      deudaBase({ id: 'd1', descripcion: 'Deuda cara', saldoTotal: 10_000_000, cuotaMensual: 50_000, tasa: 0.30, tasaUnidad: 'EA' }),
      deudaBase({ id: 'd2', descripcion: 'Deuda barata', saldoTotal: 500_000, cuotaMensual: 100_000, tasa: 0.10, tasaUnidad: 'EA' }),
    ];
  });

  it('cada opción del selector es un tile con ícono arriba y nombre abajo', () => {
    renderEstrategiaPago();
    const opciones = document.querySelectorAll('.estrategia-card__selector-opcion');
    expect(opciones.length).toBe(3);
    for (const op of opciones) {
      expect(op.querySelector('.estrategia-card__selector-icono')).not.toBeNull();
      expect(op.querySelector('.estrategia-card__selector-nombre')).not.toBeNull();
    }
  });

  it('Renegociar usa i-handshake en el selector y en el título de la herramienta', () => {
    renderEstrategiaPago();
    const tile = document.querySelector('[data-alternativa="renegociar"]');
    expect(tile.innerHTML).toContain('#i-handshake');
    const tool = document.querySelector('.estrategia-card__remedio--renegociar');
    expect(tool.innerHTML).toContain('#i-handshake');
    expect(tool.innerHTML).not.toContain('🤝');
  });

  // FD5 (regla R8) revisa este test de D.16c: los tres confirmadores dejaron
  // btn-primary y visten la identidad de compromisos, como Abonar (ADR 036 D6).
  it('FD5: los botones Aplicar usan .estrategia-card__aplicar, no el primario verde', () => {
    renderEstrategiaPago();
    const btnRenegociar = document.querySelector('.estrategia-card__renegociar-aplicar');
    expect(btnRenegociar.className).toContain('estrategia-card__aplicar');
    expect(btnRenegociar.className).not.toContain('btn-primary');
    setEstrategiaUI({ alternativaActiva: 'consolidar' });
    renderEstrategiaPago();
    const btnConsolidar = document.querySelector('.estrategia-card__consolidar-aplicar');
    expect(btnConsolidar.className).toContain('estrategia-card__aplicar');
    expect(btnConsolidar.className).not.toContain('btn-primary');
    setEstrategiaUI({ alternativaActiva: 'aumentar' });
    renderEstrategiaPago();
    const btnAumentar = document.querySelector('.estrategia-card__aumentar-aplicar');
    expect(btnAumentar.className).toContain('estrategia-card__aplicar');
    expect(btnAumentar.className).not.toContain('btn-primary');
  });

  it('FD5: la card de estrategia no deja ningún .btn-primary visible', () => {
    renderEstrategiaPago();
    expect(document.querySelectorAll('#estrategia-pago .btn-primary').length).toBe(0);
  });

  it('el bloque inviable completo no contiene emojis (🤝🏦🎯 fuera, D.16c)', () => {
    renderEstrategiaPago();
    const html = document.getElementById('estrategia-pago').innerHTML;
    expect(html).not.toMatch(/🤝|🏦|🎯|🔒/u);
  });
});

// ── renderEstrategiaPago: plan inviable (D.8 + D.15d-2: alarma vs palancas) ──

describe('renderEstrategiaPago plan inviable: botón de alerta + palancas', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="estrategia-pago"></div>';
    setEstrategiaUI({ extraMensual: 0, panelAlternativasAbierto: false, alternativaActiva: 'aumentar' });
    S.compromisos = [
      deudaBase({ id: 'd1', descripcion: 'Deuda cara', saldoTotal: 10_000_000, cuotaMensual: 50_000, tasa: 0.30, tasaUnidad: 'EA' }),
      deudaBase({ id: 'd2', descripcion: 'Deuda barata', saldoTotal: 500_000, cuotaMensual: 100_000, tasa: 0.10, tasaUnidad: 'EA' }),
    ];
  });

  it('no muestra el acelerador plegable cuando el plan es inviable', () => {
    renderEstrategiaPago();
    const acelerador = document.querySelector('.estrategia-card__acelerador');
    expect(acelerador).toBeNull();
  });

  it('con el diagnóstico cerrado, se ve el botón de alerta pero no el panel; las palancas sí están', () => {
    renderEstrategiaPago();
    const boton = document.querySelector('.estrategia-card__alerta-boton');
    expect(boton).not.toBeNull();
    expect(boton.getAttribute('aria-expanded')).toBe('false');
    // El diagnóstico (danger) está cerrado...
    expect(document.querySelector('.estrategia-card__alerta')).toBeNull();
    // ...pero la sección de palancas (la solución) es siempre visible.
    expect(document.querySelector('.estrategia-card__palancas')).not.toBeNull();
    expect(document.querySelector('.estrategia-card__remedio')).not.toBeNull();
  });

  it('activar el botón abre el diagnóstico (solo el porqué); el selector vive en las palancas, siempre visible', () => {
    setEstrategiaUI({ panelAlternativasAbierto: true });
    renderEstrategiaPago();
    const boton = document.querySelector('.estrategia-card__alerta-boton');
    expect(boton.getAttribute('aria-expanded')).toBe('true');
    const panel = document.querySelector('.estrategia-card__alerta');
    expect(panel).not.toBeNull();
    expect(panel.textContent).toContain('Por qué tu plan no se sostiene');
    // El selector NO está dentro del diagnóstico (danger): vive en la sección de
    // palancas (la solución), separada y siempre visible.
    expect(panel.querySelector('.estrategia-card__selector')).toBeNull();
    const selector = document.querySelector('.estrategia-card__palancas .estrategia-card__selector');
    expect(selector).not.toBeNull();
    expect(selector.querySelectorAll('.estrategia-card__selector-opcion').length).toBe(3);
  });

  it('con la palanca Aumentar activa, se muestra solo su herramienta', () => {
    setEstrategiaUI({ panelAlternativasAbierto: true });
    renderEstrategiaPago();
    const remedio = document.querySelector('.estrategia-card__remedio');
    expect(remedio).not.toBeNull();
    const input = remedio.querySelector('#estrategia-extra');
    expect(input).not.toBeNull();
    expect(remedio.textContent).toContain('Aumenta tu cuota');
    // Las otras dos alternativas no se muestran a la vez.
    expect(document.querySelector('.estrategia-card__remedio--renegociar')).toBeNull();
    expect(document.querySelector('.estrategia-card__remedio--consolidar')).toBeNull();
  });

  it('el remedio de aumentar cuota vive en la sección de palancas, no en el diagnóstico', () => {
    setEstrategiaUI({ panelAlternativasAbierto: true });
    renderEstrategiaPago();
    const palancas = document.querySelector('.estrategia-card__palancas');
    const remedio = palancas.querySelector('.estrategia-card__remedio');
    expect(remedio).not.toBeNull();
    expect(remedio.textContent).toContain('Aumenta tu cuota');
  });

  it('el resumen de impacto se muestra dentro del remedio activo', () => {
    setEstrategiaUI({ panelAlternativasAbierto: true });
    renderEstrategiaPago();
    const remedio = document.querySelector('.estrategia-card__remedio');
    const resumen = remedio.querySelector('.estrategia-card__resumen-extra');
    expect(resumen).not.toBeNull();
  });

  it('D.9: el botón "Aplicar este aumento" arranca deshabilitado sin extra', () => {
    setEstrategiaUI({ panelAlternativasAbierto: true, extraMensual: 0 });
    renderEstrategiaPago();
    const btn = document.querySelector('[data-action="aplicar-aumento-cuota"]');
    expect(btn).not.toBeNull();
    expect(btn.disabled).toBe(true);
  });

  it('D.9: con un extra > 0 el botón "Aplicar este aumento" se habilita', () => {
    // Extra pequeño: ayuda pero no alcanza a volver viable el plan (sigue
    // mostrándose el bloque inviable con el botón).
    setEstrategiaUI({ panelAlternativasAbierto: true, extraMensual: 10_000 });
    renderEstrategiaPago();
    const btn = document.querySelector('[data-action="aplicar-aumento-cuota"]');
    expect(btn).not.toBeNull();
    expect(btn.disabled).toBe(false);
  });

  it('elegir "renegociar" en el selector muestra solo esa alternativa', () => {
    setEstrategiaUI({ panelAlternativasAbierto: true, alternativaActiva: 'renegociar' });
    renderEstrategiaPago();
    expect(document.querySelector('.estrategia-card__remedio--renegociar')).not.toBeNull();
    expect(document.querySelector('.estrategia-card__remedio--consolidar')).toBeNull();
    // El remedio "aumentar" (genérico) tampoco se muestra a la vez.
    expect(document.querySelector('#estrategia-extra')).toBeNull();
  });

  it('elegir "consolidar" en el selector muestra solo esa alternativa', () => {
    setEstrategiaUI({ panelAlternativasAbierto: true, alternativaActiva: 'consolidar' });
    renderEstrategiaPago();
    expect(document.querySelector('.estrategia-card__remedio--consolidar')).not.toBeNull();
    expect(document.querySelector('.estrategia-card__remedio--renegociar')).toBeNull();
    expect(document.querySelector('#estrategia-extra')).toBeNull();
  });
});

// ── renderEstrategiaPago: BUG-011 (el extra simulado no reestructura la card) ──

describe('renderEstrategiaPago BUG-011: el extra simulado no reestructura la card', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="estrategia-pago"></div>';
    setEstrategiaUI({ extraMensual: 0, panelAlternativasAbierto: true, alternativaActiva: 'aumentar' });
    // Plan inviable: la cuota de la deuda cara no cubre su interés mensual.
    S.compromisos = [
      deudaBase({ id: 'd1', descripcion: 'Deuda cara', saldoTotal: 10_000_000, cuotaMensual: 50_000, tasa: 0.30, tasaUnidad: 'EA' }),
      deudaBase({ id: 'd2', descripcion: 'Deuda barata', saldoTotal: 500_000, cuotaMensual: 100_000, tasa: 0.10, tasaUnidad: 'EA' }),
    ];
  });

  it('un extra que volvería viable el plan NO convierte la card al modo viable en un re-render', () => {
    // 500.000/mes extra alcanza para que ambas estrategias completen el plan.
    // Sin el fix, el re-render leía la simulación como estado real y
    // reemplazaba el bloque inviable (botón + panel) por el acelerador.
    setEstrategiaUI({ extraMensual: 500_000 });
    renderEstrategiaPago();

    expect(document.querySelector('.estrategia-card__acelerador')).toBeNull();
    expect(document.querySelector('.estrategia-card__alerta-boton')).not.toBeNull();
    expect(document.querySelector('#estrategia-panel-alternativas')).not.toBeNull();
  });

  it('cambiar a "Renegociar" con el extra tecleado conserva el panel abierto (repro del reporte)', () => {
    setEstrategiaUI({ extraMensual: 500_000, alternativaActiva: 'renegociar' });
    renderEstrategiaPago();

    expect(document.querySelector('.estrategia-card__remedio--renegociar')).not.toBeNull();
    expect(document.querySelector('.estrategia-card__acelerador')).toBeNull();
  });

  it('la simulación sigue viva dentro del remedio: input con el monto, resumen activo y Aplicar habilitado', () => {
    setEstrategiaUI({ extraMensual: 500_000 });
    renderEstrategiaPago();

    const input = document.querySelector('#estrategia-extra');
    expect(input).not.toBeNull();
    expect(input.value).toBe('500.000'); // ADR 120: con separador de miles
    expect(document.querySelector('.estrategia-card__resumen-extra--activo')).not.toBeNull();
    expect(document.querySelector('[data-action="aplicar-aumento-cuota"]').disabled).toBe(false);
  });

  it('las cuotas registradas no cambian: la simulación nunca muta S', () => {
    setEstrategiaUI({ extraMensual: 500_000, alternativaActiva: 'renegociar' });
    renderEstrategiaPago();
    expect(S.compromisos.map(c => c.cuotaMensual)).toEqual([50_000, 100_000]);
  });

  it('el detalle "Tu impacto" del plan inviable no adopta el extra simulado', () => {
    setEstrategiaUI({ estrategia: 'avalancha', extraMensual: 500_000 });
    renderEstrategiaPago();
    // Con los datos registrados (sin extra) el plan no cierra: la métrica de
    // intereses lo sigue diciendo, en vez del total finito de la simulación.
    expect(document.getElementById('estrategia-pago').textContent).toContain('No se termina de pagar');
  });
});

// ── renderEstrategiaPago: D.15d-2 (sección de palancas siempre visible) ──

describe('renderEstrategiaPago D.15d-2: sección de palancas', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="estrategia-pago"></div>';
    setEstrategiaUI({ extraMensual: 0, alternativaActiva: null });
    S.ingresos = [];
    // Plan viable (ambas cuotas cubren su interés), sin ingresos → sin margen.
    S.compromisos = [
      deudaBase({ id: 'd1', descripcion: 'Tarjeta',  saldoTotal: 3_000_000, cuotaMensual: 200_000, tasa: 0.30, tasaUnidad: 'EA' }),
      deudaBase({ id: 'd2', descripcion: 'Libranza', saldoTotal: 2_000_000, cuotaMensual: 150_000, tasa: 0.12, tasaUnidad: 'EA' }),
    ];
  });

  it('la sección de palancas aparece con un plan viable (antes solo estaba el acelerador)', () => {
    renderEstrategiaPago();
    const palancas = document.querySelector('.estrategia-card__palancas');
    expect(palancas).not.toBeNull();
    // Plan viable: no hay botón de alerta.
    expect(document.querySelector('.estrategia-card__alerta-boton')).toBeNull();
    // Las 3 palancas están a primer plano.
    expect(palancas.querySelectorAll('.estrategia-card__selector-opcion').length).toBe(3);
  });

  it('sin margen + una tasa alta: la principal recomendada es Renegociar', () => {
    renderEstrategiaPago();
    const reco = document.querySelector('.estrategia-card__selector-opcion--recomendada');
    expect(reco).not.toBeNull();
    expect(reco.dataset.alternativa).toBe('renegociar');
    expect(reco.querySelector('.estrategia-card__selector-sub').textContent).toContain('Recomendada');
    // Solo una palanca es la recomendada (pesos visuales distintos).
    expect(document.querySelectorAll('.estrategia-card__selector-opcion--recomendada').length).toBe(1);
  });

  it('muestra la razón de la palanca recomendada', () => {
    renderEstrategiaPago();
    const razon = document.querySelector('.estrategia-card__palancas-razon');
    expect(razon).not.toBeNull();
    expect(razon.textContent).toMatch(/tasa/i);
  });

  it('sin elección del usuario, la palanca activa es la principal y se muestra su herramienta', () => {
    renderEstrategiaPago();
    const activa = document.querySelector('.estrategia-card__selector-opcion--activa');
    expect(activa.dataset.alternativa).toBe('renegociar');
    expect(document.querySelector('.estrategia-card__remedio--renegociar')).not.toBeNull();
  });

  it('con margen libre, la principal es Aumentar la cuota y encabeza los tiles', () => {
    S.ingresos = [{ descripcion: 'Sueldo', monto: 3_000_000, frecuencia: 'Mensual', activo: true }];
    renderEstrategiaPago();
    const reco = document.querySelector('.estrategia-card__selector-opcion--recomendada');
    expect(reco.dataset.alternativa).toBe('aumentar');
    // Mayor peso visual: es el primer tile del selector.
    const primero = document.querySelector('.estrategia-card__palancas .estrategia-card__selector-opcion');
    expect(primero.dataset.alternativa).toBe('aumentar');
  });

  it('la elección del usuario manda sobre la principal (pero la Recomendada no se mueve)', () => {
    setEstrategiaUI({ alternativaActiva: 'consolidar' });
    renderEstrategiaPago();
    const activa = document.querySelector('.estrategia-card__selector-opcion--activa');
    expect(activa.dataset.alternativa).toBe('consolidar');
    expect(document.querySelector('.estrategia-card__remedio--consolidar')).not.toBeNull();
    // La marca "Recomendada" sigue en la principal (renegociar), no en la activa.
    const reco = document.querySelector('.estrategia-card__selector-opcion--recomendada');
    expect(reco.dataset.alternativa).toBe('renegociar');
  });
});

// ── renderEstrategiaPago: D.15a (copy motivador y "cuándo conviene") ──

describe('renderEstrategiaPago D.15a: copy de las simulaciones', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="estrategia-pago"></div>';
    setEstrategiaUI({ extraMensual: 0, estrategia: null });
    S.compromisos = [
      deudaBase({ id: 'd1', descripcion: 'Deuda A', saldoTotal: 5_000_000, cuotaMensual: 200_000, tasa: 0.28, tasaUnidad: 'EA' }),
      deudaBase({ id: 'd2', descripcion: 'Deuda B', saldoTotal: 1_000_000, cuotaMensual: 100_000, tasa: 0.12, tasaUnidad: 'EA' }),
    ];
  });

  it('Avalancha explica "cuándo conviene" en paralelo a Bola de nieve', () => {
    setEstrategiaUI({ estrategia: 'avalancha' });
    renderEstrategiaPago();
    expect(document.getElementById('estrategia-pago').textContent).toMatch(/conviene si tu prioridad es pagar lo menos posible/i);
  });

  it('Bola de nieve explica "cuándo conviene" (impulso/progreso rápido)', () => {
    setEstrategiaUI({ estrategia: 'bolaNieve' });
    renderEstrategiaPago();
    expect(document.getElementById('estrategia-pago').textContent).toMatch(/conviene si necesitas ver progreso rápido/i);
  });
});

// ── simularPagoDeuda: bandera completo (D.3a) ────────────────────

describe('simularPagoDeuda completo', () => {
  it('completo=true cuando la cuota salda la deuda', () => {
    const r = simularPagoDeuda(1_000_000, 0.30, 200_000);
    expect(r.completo).toBe(true);
    expect(r.meses).toBeGreaterThan(0);
  });

  it('completo=false cuando la cuota no cubre el interés (la deuda crece)', () => {
    const r = simularPagoDeuda(10_000_000, 0.30, 50_000);
    expect(r.completo).toBe(false);
  });

  it('completo=true para saldo 0 (nada que pagar)', () => {
    expect(simularPagoDeuda(0, 0.30, 100_000).completo).toBe(true);
  });

  it('completo=false si la cuota total es 0', () => {
    expect(simularPagoDeuda(1_000_000, 0.30, 0, 0).completo).toBe(false);
  });
});

// ── simularRenegociacion (D.3a) ──────────────────────────────────

describe('simularRenegociacion', () => {
  it('bajar la tasa reduce meses e intereses (ambos planes cierran)', () => {
    const r = simularRenegociacion({ saldo: 5_000_000, tasaEA: 0.40, cuota: 300_000 }, 0.20);
    expect(r.actual.completo).toBe(true);
    expect(r.nueva.completo).toBe(true);
    expect(r.ahorroIntereses).toBeGreaterThan(0);
    expect(r.mejora).toBe(true);
  });

  it('una tasa igual no mejora el plan', () => {
    const r = simularRenegociacion({ saldo: 5_000_000, tasaEA: 0.20, cuota: 300_000 }, 0.20);
    expect(r.mejora).toBe(false);
    expect(r.ahorroIntereses).toBe(0);
    expect(r.ahorroMeses).toBe(0);
  });

  it('mejora cualitativa: el plan actual no cierra pero la nueva tasa sí', () => {
    const r = simularRenegociacion({ saldo: 10_000_000, tasaEA: 0.40, cuota: 60_000 }, 0.03);
    expect(r.actual.completo).toBe(false);
    expect(r.nueva.completo).toBe(true);
    expect(r.mejora).toBe(true);
    // No se resta una cifra divergente: el ahorro queda en 0 (mejora cualitativa).
    expect(r.ahorroIntereses).toBe(0);
    expect(r.ahorroMeses).toBe(0);
  });

  it('si la nueva tasa tampoco cubre los intereses, no mejora', () => {
    const r = simularRenegociacion({ saldo: 10_000_000, tasaEA: 0.40, cuota: 50_000 }, 0.35);
    expect(r.nueva.completo).toBe(false);
    expect(r.mejora).toBe(false);
  });

  it('null si la deuda no tiene saldo o cuota válidos', () => {
    expect(simularRenegociacion({ saldo: 0, tasaEA: 0.3, cuota: 100_000 }, 0.2)).toBeNull();
    expect(simularRenegociacion({ saldo: 1_000_000, tasaEA: 0.3, cuota: 0 }, 0.2)).toBeNull();
    expect(simularRenegociacion(null, 0.2)).toBeNull();
  });
});

// ── renderComparativaRenegociacion (D.3a) ────────────────────────

describe('renderComparativaRenegociacion', () => {
  it('sin tasa nueva, invita a escribir', () => {
    expect(renderComparativaRenegociacion(null, 0, 'EA')).toContain('Escribe la tasa');
  });

  it('mejora con ahorro: mensaje ok con "menos" y el plazo nuevo (ícono, sin emoji, D.16c)', () => {
    const sim = simularRenegociacion({ saldo: 5_000_000, tasaEA: 0.40, cuota: 300_000 }, 0.20);
    const html = renderComparativaRenegociacion(sim, 20, 'EA');
    expect(html).toContain('estrategia-card__renegociar-msg--ok');
    expect(html).not.toContain('🎯');
    expect(html).toContain('menos');
  });

  it('plan actual inviable y nueva viable: mensaje cualitativo sin cifras absurdas', () => {
    const sim = simularRenegociacion({ saldo: 10_000_000, tasaEA: 0.40, cuota: 60_000 }, 0.03);
    const html = renderComparativaRenegociacion(sim, 3, 'EA');
    expect(html).toContain('no se termina de pagar');
    expect(html).not.toContain('e+');
    expect(html).not.toContain('menos en intereses');
  });

  it('la nueva tasa tampoco cubre intereses: advierte que la deuda crece', () => {
    const sim = simularRenegociacion({ saldo: 10_000_000, tasaEA: 0.40, cuota: 50_000 }, 0.35);
    const html = renderComparativaRenegociacion(sim, 35, 'EA');
    expect(html).toContain('seguiría creciendo');
  });
});

// ── renderEstrategiaPago: herramienta renegociar en bloque inviable (D.3a) ──

describe('renderRenegociar (D.3a) en el bloque inviable', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="estrategia-pago"></div>';
    // D.8: la herramienta vive detrás del panel de alternativas, en "renegociar".
    setEstrategiaUI({
      extraMensual: 0, renegociarDeudaId: null, renegociarTasaPct: 0,
      panelAlternativasAbierto: true, alternativaActiva: 'renegociar',
    });
    S.compromisos = [
      deudaBase({ id: 'd1', descripcion: 'Deuda cara', saldoTotal: 10_000_000, cuotaMensual: 50_000, tasa: 0.30, tasaUnidad: 'EA' }),
      deudaBase({ id: 'd2', descripcion: 'Deuda barata', saldoTotal: 500_000, cuotaMensual: 100_000, tasa: 0.10, tasaUnidad: 'EA' }),
    ];
  });

  it('muestra la herramienta de renegociar dentro del bloque inviable', () => {
    renderEstrategiaPago();
    const tool = document.querySelector('.estrategia-card__remedio--renegociar');
    expect(tool).not.toBeNull();
    expect(tool.querySelector('#renegociar-tasa')).not.toBeNull();
    expect(tool.textContent).toContain('Renegociar la tasa');
  });

  it('el botón Aplicar arranca deshabilitado (sin tasa nueva)', () => {
    renderEstrategiaPago();
    const btn = document.querySelector('[data-action="aplicar-renegociacion"]');
    expect(btn.disabled).toBe(true);
  });

  it('con una tasa nueva que vuelve viable la deuda, Aplicar se habilita', () => {
    setEstrategiaUI({ renegociarDeudaId: 'd1', renegociarTasaPct: 2 });
    renderEstrategiaPago();
    const btn = document.querySelector('[data-action="aplicar-renegociacion"]');
    expect(btn.disabled).toBe(false);
    expect(btn.dataset.deuda).toBe('d1');
    expect(btn.dataset.unidad).toBe('EA');
  });
});

// ── simularConsolidacion (D.3b) ──────────────────────────────────

describe('simularConsolidacion', () => {
  // Plan viable: dos deudas que se pagan con su cuota actual.
  const viables = () => filtrarDeudasPagables([
    deudaBase({ id: 'a', saldoTotal: 5_000_000, cuotaMensual: 200_000, tasa: 0.40, tasaUnidad: 'EA' }),
    deudaBase({ id: 'b', saldoTotal: 1_000_000, cuotaMensual: 100_000, tasa: 0.30, tasaUnidad: 'EA' }),
  ]);

  it('consolidar a una tasa más baja ahorra intereses (ambos planes cierran)', () => {
    const r = simularConsolidacion(viables(), { tasaEA: 0.15, cuota: 300_000 });
    expect(r.actual.completo).toBe(true);
    expect(r.consolidado.completo).toBe(true);
    expect(r.consolidado.saldo).toBe(6_000_000);
    expect(r.ahorroIntereses).toBeGreaterThan(0);
    expect(r.mejora).toBe(true);
  });

  it('consolidar a una tasa más alta no mejora (no ahorra intereses)', () => {
    const r = simularConsolidacion(viables(), { tasaEA: 0.60, cuota: 300_000 });
    expect(r.consolidado.completo).toBe(true);
    expect(r.mejora).toBe(false);
    expect(r.ahorroIntereses).toBeLessThanOrEqual(0);
  });

  it('si la cuota nueva no cubre el interés, el crédito tampoco se paga', () => {
    const r = simularConsolidacion(viables(), { tasaEA: 0.15, cuota: 5_000 });
    expect(r.consolidado.completo).toBe(false);
    expect(r.mejora).toBe(false);
  });

  it('mejora cualitativa: plan actual inviable que el crédito nuevo vuelve pagable', () => {
    const inviables = filtrarDeudasPagables([
      deudaBase({ id: 'a', saldoTotal: 10_000_000, cuotaMensual: 50_000, tasa: 0.30, tasaUnidad: 'EA' }),
      deudaBase({ id: 'b', saldoTotal: 500_000, cuotaMensual: 100_000, tasa: 0.10, tasaUnidad: 'EA' }),
    ]);
    const r = simularConsolidacion(inviables, { tasaEA: 0.08, cuota: 400_000 });
    expect(r.actual.completo).toBe(false);
    expect(r.consolidado.completo).toBe(true);
    expect(r.mejora).toBe(true);
    expect(r.ahorroIntereses).toBe(0); // no se resta una cifra divergente
  });

  it('null si no hay deudas o la cuota es inválida', () => {
    expect(simularConsolidacion([], { tasaEA: 0.1, cuota: 100_000 })).toBeNull();
    expect(simularConsolidacion(viables(), { tasaEA: 0.1, cuota: 0 })).toBeNull();
  });
});

// ── renderComparativaConsolidacion (D.3b) ────────────────────────

describe('renderComparativaConsolidacion', () => {
  const viables = () => filtrarDeudasPagables([
    deudaBase({ id: 'a', saldoTotal: 5_000_000, cuotaMensual: 200_000, tasa: 0.40, tasaUnidad: 'EA' }),
    deudaBase({ id: 'b', saldoTotal: 1_000_000, cuotaMensual: 100_000, tasa: 0.30, tasaUnidad: 'EA' }),
  ]);

  it('sin simulación, invita a ingresar datos', () => {
    expect(renderComparativaConsolidacion(null)).toContain('Ingresa la tasa');
  });

  it('mejora: mensaje ok con el ahorro en intereses (ícono, sin emoji, D.16c)', () => {
    const sim = simularConsolidacion(viables(), { tasaEA: 0.15, cuota: 300_000 });
    const html = renderComparativaConsolidacion(sim);
    expect(html).toContain('estrategia-card__renegociar-msg--ok');
    expect(html).not.toContain('🎯');
    expect(html).toContain('ahorras');
    expect(html).toContain('en intereses');
  });

  it('sin ahorro: avisa que consolidar así no conviene', () => {
    const sim = simularConsolidacion(viables(), { tasaEA: 0.60, cuota: 300_000 });
    const html = renderComparativaConsolidacion(sim);
    expect(html).toContain('Consolidar así no te ahorra');
  });

  it('cuota demasiado baja: advierte que el crédito tampoco se paga', () => {
    const sim = simularConsolidacion(viables(), { tasaEA: 0.15, cuota: 5_000 });
    const html = renderComparativaConsolidacion(sim);
    expect(html).toContain('tampoco alcanza');
    expect(html).not.toContain('e+');
  });
});

// ── renderEstrategiaPago: herramienta consolidar en bloque inviable (D.3b) ──

describe('renderConsolidar (D.3b) en el bloque inviable', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="estrategia-pago"></div>';
    // D.8: la herramienta vive detrás del panel de alternativas, en "consolidar".
    setEstrategiaUI({
      extraMensual: 0, consolidarTasaPct: 0, consolidarCuota: 0,
      panelAlternativasAbierto: true, alternativaActiva: 'consolidar',
    });
    S.compromisos = [
      deudaBase({ id: 'd1', descripcion: 'Deuda cara', saldoTotal: 10_000_000, cuotaMensual: 50_000, tasa: 0.30, tasaUnidad: 'EA' }),
      deudaBase({ id: 'd2', descripcion: 'Deuda barata', saldoTotal: 500_000, cuotaMensual: 100_000, tasa: 0.10, tasaUnidad: 'EA' }),
    ];
  });

  it('muestra la herramienta de consolidar dentro del bloque inviable', () => {
    renderEstrategiaPago();
    const tool = document.querySelector('.estrategia-card__remedio--consolidar');
    expect(tool).not.toBeNull();
    expect(tool.querySelector('#consolidar-tasa')).not.toBeNull();
    expect(tool.querySelector('#consolidar-cuota')).not.toBeNull();
    expect(tool.textContent).toContain('Consolidar tus deudas');
  });

  it('el botón Consolidar arranca deshabilitado (sin datos)', () => {
    renderEstrategiaPago();
    const btn = document.querySelector('[data-action="aplicar-consolidacion"]');
    expect(btn.disabled).toBe(true);
  });

  it('con tasa + cuota que mejoran el plan, Consolidar se habilita', () => {
    setEstrategiaUI({ consolidarTasaPct: 8, consolidarCuota: 400_000 });
    renderEstrategiaPago();
    const btn = document.querySelector('[data-action="aplicar-consolidacion"]');
    expect(btn.disabled).toBe(false);
  });
});

// ── repartirExtraEnCuotas (D.9) ──────────────────────────────────

describe('repartirExtraEnCuotas', () => {
  // Interés mensual de una deuda con la misma fórmula que la lógica.
  const interesMensual = (saldo, tasaEA) => saldo * (Math.pow(1 + tasaEA, 1 / 12) - 1);

  it('guarda: extra <= 0, deudas vacías o no-array devuelven reparto vacío', () => {
    const deudas = filtrarDeudasPagables([
      deudaBase({ id: 'a', saldoTotal: 1_000_000, cuotaMensual: 50_000, tasa: 0.30, tasaUnidad: 'EA' }),
    ]);
    expect(repartirExtraEnCuotas(deudas, 0)).toEqual({ incrementos: [], totalRepartido: 0 });
    expect(repartirExtraEnCuotas(deudas, -100)).toEqual({ incrementos: [], totalRepartido: 0 });
    expect(repartirExtraEnCuotas([], 50_000)).toEqual({ incrementos: [], totalRepartido: 0 });
    expect(repartirExtraEnCuotas(null, 50_000)).toEqual({ incrementos: [], totalRepartido: 0 });
  });

  it('una sola deuda creciente: el extra (menor que el déficit) sube su cuota', () => {
    const deudas = filtrarDeudasPagables([
      deudaBase({ id: 'cara', descripcion: 'Tarjeta cara', saldoTotal: 10_000_000, cuotaMensual: 50_000, tasa: 0.30, tasaUnidad: 'EA' }),
      deudaBase({ id: 'sana', descripcion: 'Préstamo sano', saldoTotal: 500_000, cuotaMensual: 100_000, tasa: 0.10, tasaUnidad: 'EA' }),
    ]);
    const { incrementos, totalRepartido } = repartirExtraEnCuotas(deudas, 50_000);
    // Solo la deuda que crece recibe el aumento; la sana no se toca.
    expect(incrementos).toHaveLength(1);
    expect(incrementos[0].id).toBe('cara');
    expect(incrementos[0].incremento).toBe(50_000);
    expect(incrementos[0].cuotaNueva).toBe(100_000);
    expect(totalRepartido).toBe(50_000);
  });

  it('cubre primero el déficit y vuelca el remanente a la deuda de mayor tasa', () => {
    // La que crece (B, 20% EA) no es la de mayor tasa (A, 60% EA, pero sana).
    const deudas = filtrarDeudasPagables([
      deudaBase({ id: 'A', descripcion: 'Cara sana',  saldoTotal: 1_000_000,  cuotaMensual: 200_000, tasa: 0.60, tasaUnidad: 'EA' }),
      deudaBase({ id: 'B', descripcion: 'Barata crece', saldoTotal: 10_000_000, cuotaMensual: 50_000,  tasa: 0.20, tasaUnidad: 'EA' }),
    ]);
    const deficitB = interesMensual(10_000_000, 0.20) - 50_000;
    const extra = 300_000; // > déficit de B
    const { incrementos, totalRepartido } = repartirExtraEnCuotas(deudas, extra);

    const incB = incrementos.find(i => i.id === 'B');
    const incA = incrementos.find(i => i.id === 'A');
    expect(incB).toBeDefined();
    expect(incA).toBeDefined();
    // B recibe (al menos) su déficit: con su cuota nueva ya no crece.
    expect(incB.cuotaNueva).toBeGreaterThanOrEqual(interesMensual(10_000_000, 0.20) - 1);
    // El remanente (extra - déficit de B) va a la de mayor tasa, A.
    expect(incA.incremento).toBeCloseTo(extra - deficitB, -1);
    expect(totalRepartido).toBeCloseTo(extra, -1);
  });

  it('extra menor que el déficit total: cubre primero la que más rápido crece', () => {
    // Dos deudas que crecen; B crece más rápido que C.
    const deudas = filtrarDeudasPagables([
      deudaBase({ id: 'B', descripcion: 'Crece mucho', saldoTotal: 10_000_000, cuotaMensual: 50_000, tasa: 0.30, tasaUnidad: 'EA' }),
      deudaBase({ id: 'C', descripcion: 'Crece poco',  saldoTotal: 3_000_000,  cuotaMensual: 40_000, tasa: 0.25, tasaUnidad: 'EA' }),
    ]);
    const deficitB = interesMensual(10_000_000, 0.30) - 50_000;
    const extra = Math.round(deficitB / 2); // alcanza solo para parte de B
    const { incrementos } = repartirExtraEnCuotas(deudas, extra);
    // Todo el extra va a B (la que más rápido crece); C no recibe nada.
    expect(incrementos).toHaveLength(1);
    expect(incrementos[0].id).toBe('B');
    expect(incrementos[0].incremento).toBe(extra);
  });

  it('sin deudas crecientes: todo el extra va a la deuda de mayor tasa', () => {
    const deudas = filtrarDeudasPagables([
      deudaBase({ id: 'alta', saldoTotal: 1_000_000, cuotaMensual: 300_000, tasa: 0.40, tasaUnidad: 'EA' }),
      deudaBase({ id: 'baja', saldoTotal: 1_000_000, cuotaMensual: 300_000, tasa: 0.10, tasaUnidad: 'EA' }),
    ]);
    const { incrementos, totalRepartido } = repartirExtraEnCuotas(deudas, 80_000);
    expect(incrementos).toHaveLength(1);
    expect(incrementos[0].id).toBe('alta');
    expect(incrementos[0].incremento).toBe(80_000);
    expect(totalRepartido).toBe(80_000);
  });

  it('cuotaNueva = cuotaActual + incremento en cada deuda afectada', () => {
    const deudas = filtrarDeudasPagables([
      deudaBase({ id: 'x', saldoTotal: 8_000_000, cuotaMensual: 60_000, tasa: 0.35, tasaUnidad: 'EA' }),
      deudaBase({ id: 'y', saldoTotal: 2_000_000, cuotaMensual: 30_000, tasa: 0.28, tasaUnidad: 'EA' }),
    ]);
    const { incrementos } = repartirExtraEnCuotas(deudas, 400_000);
    for (const i of incrementos) {
      expect(i.cuotaNueva).toBe(i.cuotaActual + i.incremento);
    }
  });
});

// ── resumenDeudas() (D.16a, ADR 036 D1) ───────────────────────────

describe('resumenDeudas()', () => {
  const deudaHero = (overrides = {}) => ({
    id: 'd1', descripcion: 'Tarjeta Visa', tipo: 'deuda-entidad',
    saldoTotal: 2_400_000, cuotaMensual: 220_000, frecuencia: 'Mensual',
    diaPago: 5, tasa: 0.28, tasaUnidad: 'EA', activo: true,
    ...overrides,
  });

  it('suma saldo y cuota de las deudas activas y las cuenta', () => {
    const r = resumenDeudas([
      deudaHero({ id: 'd1' }),
      deudaHero({ id: 'd2', tipo: 'deuda-personal', saldoTotal: 400_000, cuotaMensual: 200_000, tasa: 0 }),
      deudaHero({ id: 'd3', saldoTotal: 1_500_000, cuotaMensual: 180_000, activo: false }),
    ]);
    expect(r.saldoTotal).toBe(2_800_000);
    expect(r.cuotaMensual).toBe(420_000);
    expect(r.cantidad).toBe(2);
  });

  it('excluye los gastos fijos del mismo dominio (el hero habla de deudas)', () => {
    const r = resumenDeudas([
      deudaHero(),
      { id: 'f1', descripcion: 'Arriendo', tipo: 'fijo', monto: 1_500_000, frecuencia: 'Mensual', diaPago: 1, activo: true },
    ]);
    expect(r.cantidad).toBe(1);
    expect(r.saldoTotal).toBe(2_400_000);
    expect(r.cuotaMensual).toBe(220_000);
  });

  it('sin deudas devuelve ceros', () => {
    expect(resumenDeudas([])).toEqual({ saldoTotal: 0, cuotaMensual: 0, cantidad: 0, saldadas: 0 });
  });

  // FD7: el hero necesita separar las saldadas para explicar por qué el total
  // no crece con el conteo de tarjetas de la lista.
  it('FD7: cuenta aparte las deudas ya saldadas, sin sacarlas de `cantidad`', () => {
    const r = resumenDeudas([
      deudaHero({ id: 'd1' }),
      deudaHero({ id: 'd2', saldoTotal: 0, cuotaMensual: 0 }),
      deudaHero({ id: 'd3', saldoTotal: 0, cuotaMensual: 0 }),
    ]);
    expect(r.cantidad).toBe(3);
    expect(r.saldadas).toBe(2);
    expect(r.saldoTotal).toBe(2_400_000);
  });

  it('tolera cuotaMensual ausente (fiado sin cuota, D.13)', () => {
    const r = resumenDeudas([deudaHero({ saldoTotal: 300_000, cuotaMensual: undefined })]);
    expect(r.saldoTotal).toBe(300_000);
    expect(r.cuotaMensual).toBe(0);
    expect(r.cantidad).toBe(1);
  });
});

// ── renderHeroCompromisos() (D.16a, ADR 036 D1/D7; REV.2a, ADR 140) ──

describe('renderHeroCompromisos()', () => {
  // 15 de junio de 2026: sin pagos ni abonos, una deuda que vence el 20 cae
  // en "Lo que falta este mes" con su cuota entera.
  const deudaHero = (overrides = {}) => ({
    id: 'd1', descripcion: 'Tarjeta Visa', tipo: 'deuda-entidad',
    saldoTotal: 2_400_000, cuotaMensual: 220_000, frecuencia: 'Mensual',
    diaPago: 20, tasa: 0.28, tasaUnidad: 'EA', activo: true,
    ...overrides,
  });
  const arriendo = (overrides = {}) => ({
    id: 'f1', descripcion: 'Arriendo', tipo: 'fijo', monto: 1_500_000,
    frecuencia: 'Mensual', diaPago: 25, activo: true, ...overrides,
  });
  const txt = (sel) => document.querySelector(sel)?.textContent.replace(/\s+/g, ' ').trim();

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 15, 10));
    irAMesActualBloque();
    document.body.innerHTML = '<div id="compromisos-hero"></div>';
    S.compromisos = [];
    S.gastos = [];
    S.config = { ...(S.config ?? {}), ocultarSaldo: false };
  });

  afterEach(() => {
    S.config.ocultarSaldo = false;
    vi.useRealTimers();
    irAMesActualBloque();
  });

  it('REV.2a: con solo un arriendo dice cuánto falta pagar este mes, sin la fila de deudas', () => {
    S.compromisos = [arriendo()];
    renderHeroCompromisos();
    // GAS.7b (ADR 179 D2): el mes es la última palabra del rótulo.
    expect(txt('.hero-compromisos__label')).toMatch(/^Te falta pagar en [a-záéíóú]+$/);
    expect(txt('.hero-compromisos__valor')).toBe(f(1_500_000));
    expect(document.querySelector('.hero-compromisos__meta')).toBeNull();
    expect(document.querySelector('#compromisos-saldo-ojo')).not.toBeNull();
  });

  it('con deudas: lo que falta del mes arriba y "Lo que debes en total" con el conteo abajo', () => {
    S.compromisos = [
      deudaHero({ id: 'd1' }),
      deudaHero({ id: 'd2', tipo: 'deuda-personal', saldoTotal: 400_000, cuotaMensual: 200_000, tasa: 0 }),
    ];
    renderHeroCompromisos();
    // GAS.7b (ADR 179 D2): el mes es la última palabra del rótulo.
    expect(txt('.hero-compromisos__label')).toMatch(/^Te falta pagar en [a-záéíóú]+$/);
    expect(txt('.hero-compromisos__valor')).toBe(f(420_000));
    expect(txt('.hero-compromisos__chip')).toBe(`Lo que debes en total: ${f(2_800_000)}`);
    expect(txt('.hero-compromisos__meta-txt')).toBe('en 2 deudas');
    const ojo = document.querySelector('#compromisos-saldo-ojo');
    expect(ojo.getAttribute('aria-pressed')).toBe('false');
    expect(ojo.innerHTML).toContain('#i-eye');
    expect(ojo.innerHTML).not.toContain('#i-eye-off');
  });

  it('REV.2a: la cifra coincide con lo que suman "Vencidos" y "Lo que falta este mes" en la lista', () => {
    const matchMediaReal = window.matchMedia;
    window.matchMedia = () => ({ matches: true });
    document.body.innerHTML = '<div id="compromisos-hero"></div><div id="lista-compromisos"></div>';
    setFiltroPorPagar('todo');
    S.compromisos = [
      arriendo({ diaPago: 5 }),                    // vencido
      deudaHero({ diaPago: 10 }),                  // vencida
      arriendo({ id: 'f2', descripcion: 'Internet', monto: 90_000, diaPago: 16 }),
      arriendo({ id: 'f3', descripcion: 'Netflix', monto: 40_000, diaPago: 2 }),
      deudaHero({ id: 'd2', saldoTotal: 0, cuotaMensual: 0 }),
    ];
    S.gastos = [{ id: 'g1', compromisoId: 'f3', fecha: '2026-06-02', monto: 40_000 }];
    try {
      renderHeroCompromisos();
      renderListaCompromisos();
      const suma = (g) => txt(`[aria-labelledby="porpagar-${g}"] .porpagar-grupo__suma`);
      expect(suma('vencidos')).toBe(f(1_720_000));
      expect(suma('mes')).toBe(f(90_000));
      expect(txt('.hero-compromisos__valor')).toBe(f(1_810_000));
    } finally {
      window.matchMedia = matchMediaReal;
    }
  });

  it('lo ya pagado este mes no cuenta: todo pagado da $0', () => {
    S.compromisos = [arriendo()];
    S.gastos = [{ id: 'g1', compromisoId: 'f1', fecha: '2026-06-03', monto: 1_500_000 }];
    renderHeroCompromisos();
    // GAS.7b (ADR 179 D2): el mes es la última palabra del rótulo.
    expect(txt('.hero-compromisos__label')).toMatch(/^Te falta pagar en [a-záéíóú]+$/);
    expect(txt('.hero-compromisos__valor')).toBe(f(0));
  });

  it('sobre otro mes del bloque dice lo que quedó sin pagar en ese mes', () => {
    S.compromisos = [arriendo()];
    navegarMesBloque(-1);
    renderHeroCompromisos();
    expect(txt('.hero-compromisos__label')).toBe('Sin pagar en mayo');
    expect(txt('.hero-compromisos__valor')).toBe(f(1_500_000));
  });

  it('con el saldo oculto: máscara en las dos cifras, ojo tachado', () => {
    S.compromisos = [deudaHero(), arriendo()];
    S.config.ocultarSaldo = true;
    renderHeroCompromisos();
    const el = document.getElementById('compromisos-hero');
    expect(txt('.hero-compromisos__valor')).toBe('$••••••');
    expect(txt('.hero-compromisos__chip')).toBe('Lo que debes en total: $••••••');
    expect(el.innerHTML).not.toContain('2.400.000');
    expect(el.innerHTML).not.toContain('1.720.000');
    const ojo = el.querySelector('#compromisos-saldo-ojo');
    expect(ojo.getAttribute('aria-pressed')).toBe('true');
    expect(ojo.innerHTML).toContain('#i-eye-off');
  });

  it('sin pagos registrados: "$0" con label de vacío, sin ojo ni fila de metadatos', () => {
    renderHeroCompromisos();
    expect(txt('.hero-compromisos__label')).toBe('No tienes pagos registrados');
    expect(txt('.hero-compromisos__valor')).toBe('$0');
    expect(document.querySelector('#compromisos-saldo-ojo')).toBeNull();
    expect(document.querySelector('.hero-compromisos__meta')).toBeNull();
  });

  it('una sola deuda: "en 1 deuda" en singular; la cuota/mes ya no va en pastilla', () => {
    S.compromisos = [deudaHero()];
    renderHeroCompromisos();
    expect(txt('.hero-compromisos__meta-txt')).toBe('en 1 deuda');
    expect(document.getElementById('compromisos-hero').textContent).not.toContain('/mes');
  });

  // ── FD7: el conteo explica las saldadas ──────────────────────────

  it('FD7: con una saldada dice "en N deudas por pagar · 1 saldada"', () => {
    S.compromisos = [
      deudaHero({ id: 'd1' }),
      deudaHero({ id: 'd2', saldoTotal: 900_000 }),
      deudaHero({ id: 'd3', saldoTotal: 0, cuotaMensual: 0 }),
    ];
    renderHeroCompromisos();
    expect(txt('.hero-compromisos__meta-txt')).toBe('en 2 deudas por pagar · 1 saldada');
  });

  it('FD7: varias saldadas van en plural y una sola por pagar en singular', () => {
    S.compromisos = [
      deudaHero({ id: 'd1' }),
      deudaHero({ id: 'd2', saldoTotal: 0, cuotaMensual: 0 }),
      deudaHero({ id: 'd3', saldoTotal: 0, cuotaMensual: 0 }),
    ];
    renderHeroCompromisos();
    expect(txt('.hero-compromisos__meta-txt')).toBe('en 1 deuda por pagar · 2 saldadas');
  });

  it('FD7: con todas saldadas dice "sin deudas por pagar" y no muestra "Lo que debes en total"', () => {
    S.compromisos = [
      deudaHero({ id: 'd1', saldoTotal: 0, cuotaMensual: 0 }),
      deudaHero({ id: 'd2', saldoTotal: 0, cuotaMensual: 0 }),
    ];
    renderHeroCompromisos();
    const meta = txt('.hero-compromisos__meta-txt');
    expect(meta).toBe('sin deudas por pagar · 2 saldadas');
    expect(meta).not.toContain('en 0');
    expect(document.querySelector('.hero-compromisos__chip')).toBeNull();
  });

  it('FD7: sin saldadas el texto de siempre no cambia', () => {
    S.compromisos = [deudaHero({ id: 'd1' }), deudaHero({ id: 'd2' })];
    renderHeroCompromisos();
    expect(txt('.hero-compromisos__meta-txt')).toBe('en 2 deudas');
  });
});

// ── renderListaCompromisos() - tarjeta de deuda (D.16d, ADR 036 D5/D6/D7) ──

describe('renderListaCompromisos() - tarjeta de deuda D.16d', () => {
  const deudaCard = (overrides = {}) => ({
    id: 'd1', descripcion: 'Tarjeta Visa', tipo: 'deuda-entidad',
    saldoTotal: 2_400_000, cuotaMensual: 220_000, frecuencia: 'Mensual',
    diaPago: 5, categoria: 'Tarjeta de crédito', tasa: 0.28, tasaUnidad: 'EA', activo: true,
    ...overrides,
  });

  beforeEach(() => {
    document.body.innerHTML = '<div id="lista-compromisos"></div>';
    S.compromisos = [];
    // FD1 lee los abonos (gastos con `compromisoId`) para fechar el saldado.
    S.gastos = [];
    S.config = { ...(S.config ?? {}), ocultarSaldo: false };
  });

  afterEach(() => {
    S.config.ocultarSaldo = false;
    S.gastos = [];
  });

  it('pinta la tarjeta con saldo prominente, botón Abonar tintado y eliminar ghost', () => {
    S.compromisos = [deudaCard()];
    renderListaCompromisos();
    const card = document.querySelector('.deuda-card');
    expect(card).not.toBeNull();
    expect(card.querySelector('.deuda-card__saldo').textContent).toBe('$2.400.000');
    const abonar = card.querySelector('.deuda-card__abonar');
    expect(abonar.getAttribute('data-action')).toBe('abrir-abono');
    expect(abonar.textContent).toContain('Abonar');
    expect(card.querySelector('.deuda-card__eliminar')).not.toBeNull();
  });

  it('encabezado "Tus deudas" siempre; el indicador de orden solo con estrategia elegida', () => {
    S.compromisos = [
      deudaCard({ id: 'd1' }),
      deudaCard({ id: 'd2', descripcion: 'Crédito Nu', saldoTotal: 1_500_000, tasa: 0.12 }),
    ];
    setEstrategiaUI({ estrategia: 'bolaNieve' });
    renderListaCompromisos();
    const el = document.getElementById('lista-compromisos');
    expect(el.querySelector('.grupo-eyebrow').textContent.trim()).toBe('Tus deudas');
    const extra = el.querySelector('.grupo-eyebrow-fila__extra');
    expect(extra.textContent).toContain('Orden Bola de nieve');
    expect(extra.innerHTML).toContain('#i-snowball');
  });

  it('el aviso de tasa desconocida es un callout ámbar con ícono, sin emoji ⚠️', () => {
    S.compromisos = [deudaCard({ tasa: null, categoria: null })];
    renderListaCompromisos();
    const aviso = document.querySelector('.deuda-card__aviso');
    expect(aviso).not.toBeNull();
    expect(aviso.textContent).toContain('Tasa por confirmar');
    expect(aviso.innerHTML).toContain('#i-alert');
    expect(document.getElementById('lista-compromisos').innerHTML).not.toContain('⚠️');
    const chipWarn = document.querySelector('.deuda-card__chip--warn');
    expect(chipWarn.textContent).toContain('Tasa por confirmar');
  });

  it('con el ojo activado, el saldo de la tarjeta se enmascara (ADR 036 D7)', () => {
    S.compromisos = [deudaCard()];
    S.config.ocultarSaldo = true;
    renderListaCompromisos();
    const saldo = document.querySelector('.deuda-card__saldo');
    expect(saldo.textContent).toBe('••••');
    expect(document.getElementById('lista-compromisos').innerHTML).not.toContain('2.400.000');
  });

  it('deuda personal: chip de categoría con tinte personales', () => {
    S.compromisos = [deudaCard({ tipo: 'deuda-personal', categoria: 'Familiar', tasa: 0 })];
    renderListaCompromisos();
    const chip = document.querySelector('.deuda-card__chip--personal');
    expect(chip).not.toBeNull();
    expect(chip.textContent).toContain('Familiar');
    const chips = document.querySelectorAll('.deuda-card__chips .chip');
    expect([...chips].some(c => c.textContent.includes('Sin interés'))).toBe(true);
  });

  it('deuda saldada: chip "Saldada" + Archivar, sin Abonar ni saldo', () => {
    S.compromisos = [deudaCard({ saldoTotal: 0 })];
    renderListaCompromisos();
    const card = document.querySelector('.deuda-card');
    expect(card.querySelector('.abono-saldada')).not.toBeNull();
    expect(card.querySelector('.deuda-card__abonar')).toBeNull();
    expect(card.querySelector('.deuda-card__saldo')).toBeNull();
    expect(card.querySelector('[data-action="archivar-compromiso"]')).not.toBeNull();
  });

  it('el badge de orden se superpone en la teja de la tarjeta', () => {
    S.compromisos = [
      deudaCard({ id: 'd1' }),
      deudaCard({ id: 'd2', descripcion: 'Crédito Nu', saldoTotal: 1_500_000, tasa: 0.12 }),
    ];
    setEstrategiaUI({ estrategia: 'avalancha' });
    renderListaCompromisos();
    const badge = document.querySelector('.deuda-card__icon .orden-badge');
    expect(badge).not.toBeNull();
    expect(badge.textContent).toBe('1°');
  });

  // ── D.15b: trigger de editar en la tarjeta ──────────────────────

  it('D.15b: la deuda activa tiene un botón de editar con el id correcto (i-edit)', () => {
    S.compromisos = [deudaCard()];
    renderListaCompromisos();
    const editar = document.querySelector('[data-action="editar-compromiso"]');
    expect(editar).not.toBeNull();
    expect(editar.dataset.id).toBe('d1');
    expect(editar.innerHTML).toContain('#i-edit');
  });

  it('D.15b: la deuda saldada también tiene botón de editar, junto a Archivar', () => {
    S.compromisos = [deudaCard({ saldoTotal: 0 })];
    renderListaCompromisos();
    const card = document.querySelector('.deuda-card');
    expect(card.querySelector('[data-action="editar-compromiso"]')).not.toBeNull();
    expect(card.querySelector('[data-action="archivar-compromiso"]')).not.toBeNull();
  });

  // ── FD1 / FD2 / FD3: una pasada por _renderCompromisoItem ─────────

  // Los dos primeros días del mes no hay un día pasado del mes: DIA_PASADO
  // cae a fin de mes y la cuota aún no vence. Se saltan ese par de días.
  it.skipIf(DIA_HOY <= 2)('FD3: el chip de vencimiento vive en la fila de chips, no dentro del nombre', () => {
    S.compromisos = [deudaCard({ diaPago: DIA_PASADO })];
    renderListaCompromisos();
    const card = document.querySelector('.deuda-card');
    expect(card.querySelector('.deuda-card__nombre .chip')).toBeNull();
    expect(card.querySelector('.deuda-card__nombre').textContent.trim()).toBe('Tarjeta Visa');
    const chips = [...card.querySelectorAll('.deuda-card__chips .chip')];
    // El fixture usa DIA_PASADO, así que desde la ficha 05 el chip afirma el
    // atraso real ("Venció hace N días") en vez de proyectar el próximo pago.
    expect(chips[0].textContent).toMatch(/^Venci(ó|ó hace)/);
  });

  // Ficha 05 (ADR 069): el chip mira lo vencido de ESTE mes antes que el
  // próximo pago. Antes decía "Vence en 21 días" sobre una cuota que venció el
  // 8 y seguía sin pagar, justo debajo de la tarjeta de lote que la anunciaba
  // como vencida: dos cifras del mismo dato, y la de la tarjeta era la falsa.
  it.skipIf(DIA_HOY <= 2)('ficha 05: una cuota vencida y sin pagar afirma el atraso, no el próximo pago', () => {
    S.compromisos = [deudaCard({ diaPago: DIA_PASADO })];
    S.gastos = [];
    renderListaCompromisos();
    const chip = document.querySelector('.deuda-card__chips .chip');
    expect(chip.textContent).toContain('Venció');
    expect(chip.className).toContain('chip-danger');
  });

  it('ficha 05: con la cuota del mes cubierta el chip pasa a neutro y afirma el pago', () => {
    const mes = mesLocal();
    S.compromisos = [deudaCard({ id: 'dc1', diaPago: DIA_PASADO, cuotaMensual: 200_000 })];
    S.gastos = [{ id: 'g1', compromisoId: 'dc1', monto: 200_000, fecha: `${mes}-0${Math.min(DIA_PASADO, 9)}` }];
    renderListaCompromisos();
    const chip = document.querySelector('.deuda-card__chips .chip');
    expect(chip.textContent).toContain('Pagado este mes');
    expect(chip.className).not.toContain('chip-danger');
  });

  it('FD1: la deuda saldada no anuncia ningún vencimiento', () => {
    S.compromisos = [deudaCard({ saldoTotal: 0 })];
    renderListaCompromisos();
    const card = document.querySelector('.deuda-card');
    expect(card.textContent).not.toContain('Vence');
    expect(card.querySelector('.chip-danger')).toBeNull();
    expect(card.querySelector('.chip-warning')).toBeNull();
  });

  it('FD1: la deuda saldada muestra la fecha del último abono como subtítulo', () => {
    const ano = new Date().getFullYear();
    S.compromisos = [deudaCard({ saldoTotal: 0 })];
    S.gastos = [
      { id: 'g1', monto: 100_000, categoria: 'Deudas', fecha: `${ano}-07-10`, compromisoId: 'd1' },
      { id: 'g2', monto: 220_000, categoria: 'Deudas', fecha: `${ano}-07-22`, compromisoId: 'd1' },
      { id: 'g3', monto: 50_000, categoria: 'Deudas', fecha: `${ano}-07-24`, compromisoId: 'otra' },
    ];
    renderListaCompromisos();
    const subtitulo = document.querySelector('.deuda-card__cuota').textContent.trim();
    expect(subtitulo).toBe('Saldada el 22 de jul');
  });

  it('FD1: una saldada de otro año sí lleva el año, para no confundir', () => {
    const anoPasado = new Date().getFullYear() - 1;
    S.compromisos = [deudaCard({ saldoTotal: 0 })];
    S.gastos = [
      { id: 'g1', monto: 220_000, categoria: 'Deudas', fecha: `${anoPasado}-03-04`, compromisoId: 'd1' },
    ];
    renderListaCompromisos();
    const subtitulo = document.querySelector('.deuda-card__cuota').textContent.trim();
    expect(subtitulo).toBe(`Saldada el 4 de mar de ${anoPasado}`);
  });

  it('FD1: sin abonos registrados la saldada no inventa una fecha', () => {
    S.compromisos = [deudaCard({ saldoTotal: 0 })];
    S.gastos = [];
    renderListaCompromisos();
    const subtitulo = document.querySelector('.deuda-card__cuota').textContent.trim();
    expect(subtitulo).toBe('Sin saldo pendiente');
  });

  it('FD1: la deuda activa conserva su subtítulo de cuota y día de pago', () => {
    S.compromisos = [deudaCard()];
    renderListaCompromisos();
    const subtitulo = document.querySelector('.deuda-card__cuota').textContent.trim();
    expect(subtitulo).toBe('Cuota $220.000/mes · día 5');
  });

  it('GAS.14d: una deuda personal sin cuota ni día dice "Sin fecha fija", no "día null"', () => {
    S.compromisos = [deudaCard({ tipo: 'deuda-personal', cuotaMensual: 0, diaPago: null })];
    renderListaCompromisos();
    const card = document.querySelector('.deuda-card');
    expect(card.querySelector('.deuda-card__cuota').textContent.trim()).toBe('Sin fecha fija');
    expect(card.textContent).not.toContain('null');
  });

  it('FD2: archivar usa el ícono del sprite, no el carácter de texto', () => {
    S.compromisos = [deudaCard({ saldoTotal: 0 })];
    renderListaCompromisos();
    const archivar = document.querySelector('[data-action="archivar-compromiso"]');
    expect(archivar.innerHTML).toContain('#i-check-circle');
    expect(archivar.textContent).not.toContain('✓');
  });

  // ── Ficha 05 (ADR 069): un solo CTA para crear cualquiera de los tres tipos ──

  // ADR 132 D6: el vacío ya no pasa por la hoja "¿Qué quieres agregar?": trae
  // los tres caminos y cada uno abre su formulario con la acción de esa hoja.
  it('ficha 05: el estado vacío ofrece los tres caminos de la hoja del encabezado', () => {
    renderListaCompromisos();
    const caminos = [...document.querySelectorAll('.empty-state [data-action="comp-elegir-tipo-nuevo-ir"]')];
    expect(caminos.map(c => c.dataset.tipo)).toEqual(['fijo', 'deuda-entidad', 'deuda-personal']);
    expect(caminos[0].textContent).toContain('Arriendo, servicios, suscripciones');
    expect(document.querySelector('.empty-state').textContent).toContain('¿Qué quieres agregar primero?');
  });
});

// ── DÉBITO AUTOMÁTICO (PA.1a, ADR 052) ────────────────────────────

describe('esDebitoAutomatico() (PA.1a)', () => {
  it('acepta el "on" del checkbox y el true del compromiso guardado', () => {
    expect(esDebitoAutomatico({ debitoAutomatico: 'on' })).toBe(true);
    expect(esDebitoAutomatico({ debitoAutomatico: true })).toBe(true);
  });

  it('todo lo demás es no', () => {
    expect(esDebitoAutomatico({})).toBe(false);
    expect(esDebitoAutomatico(null)).toBe(false);
    expect(esDebitoAutomatico({ debitoAutomatico: 'off' })).toBe(false);
    expect(esDebitoAutomatico({ debitoAutomatico: false })).toBe(false);
  });
});

describe('validarCompromiso() - débito automático (PA.1a)', () => {
  it('exige la cuenta cuando el débito automático está activo', () => {
    const errores = validarCompromiso({ ...datosFormValidos, debitoAutomatico: 'on' });
    expect(errores).toContain('Elige la cuenta de la que sale el débito automático.');
  });

  it('con cuenta elegida no protesta', () => {
    const errores = validarCompromiso({
      ...datosFormValidos, debitoAutomatico: 'on', cuentaDebitoId: 'cta1',
    });
    expect(errores).toEqual([]);
  });

  it('sin débito automático la cuenta no hace falta', () => {
    expect(validarCompromiso(datosFormValidos)).toEqual([]);
  });
});

describe('normalizarCompromiso() - débito automático (PA.1a)', () => {
  it('guarda la marca y la cuenta cuando el toggle viene activo', () => {
    const r = normalizarCompromiso({
      ...datosFormValidos, debitoAutomatico: 'on', cuentaDebitoId: 'cta1',
    });
    expect(r.debitoAutomatico).toBe(true);
    expect(r.cuentaDebitoId).toBe('cta1');
  });

  it('sin toggle escribe false y null explícitos, para que editar() los limpie', () => {
    const r = normalizarCompromiso(datosFormValidos);
    expect(r.debitoAutomatico).toBe(false);
    expect(r.cuentaDebitoId).toBeNull();
  });

  it('con toggle pero sin cuenta deja la cuenta en null (la validación ya lo rechazó)', () => {
    const r = normalizarCompromiso({ ...datosFormValidos, debitoAutomatico: 'on' });
    expect(r.debitoAutomatico).toBe(true);
    expect(r.cuentaDebitoId).toBeNull();
  });

  it('la marca también viaja en una deuda (ADR 052 D3: un solo criterio)', () => {
    const r = normalizarCompromiso({
      ...datosFormValidos, tipo: 'deuda-entidad', saldoTotal: '5000000', cuotaMensual: '300000',
      debitoAutomatico: 'on', cuentaDebitoId: 'cta2',
    });
    expect(r.debitoAutomatico).toBe(true);
    expect(r.cuentaDebitoId).toBe('cta2');
  });
});

// ══════════════════════════════════════════════════════════════════
// FICHA 05 (ADR 069): lo que "Por pagar" heredó del Calendario
// ══════════════════════════════════════════════════════════════════

// ── renderFormGastoFijo() - selector de categoría ─────────────────
// FORM.1c (ADR 042 D5): la categoría son chips de ícono (radios reales
// name="categoria"), no un <select>; mismo lenguaje que Registrar gasto
// (FORM.1a) y Nueva deuda (FORM.1b).

describe('renderFormGastoFijo() - selector de categoría', () => {
  it('incluye un chip de radio para cada categoría de CATEGORIAS_AGENDA (ID.3)', () => {
    const html = renderFormGastoFijo();
    expect(html).toContain('chips-cat');
    expect(html).not.toContain('<select id="gfijo-categoria"');
    // CAT.3c: +1 por el chip sentinela "Categoría nueva" (S.categoriasPersonalizadas
    // sin entradas de sección 'fijo' en este describe, así que no suma más chips).
    const radios = html.match(/name="categoria"/g) ?? [];
    expect(radios).toHaveLength(CATEGORIAS_AGENDA.length + 1);
    for (const c of CATEGORIAS_AGENDA) {
      expect(html).toContain(`value="${c}"`);
      expect(html).toContain(`<use href="#${CATEGORIA_AGENDA_ICONO[c]}"/>`);
    }
  });

  it('CAT.3c, GF.2 y GF.3: el sentinela es "Crear categoría", al final, y avanza como cualquier otra', () => {
    const div = document.createElement('div');
    div.innerHTML = renderFormGastoFijo();
    const radios = [...div.querySelectorAll('[name="categoria"]')];
    const crear = radios.at(-1).closest('label');
    expect(radios.at(-1).value).toBe('__nueva__');
    expect(crear.textContent).toContain('Crear categoría');
    expect(crear.querySelector('use').getAttribute('href')).toBe('#i-plus');
    // GF.3 (ADR 178 D1): "¿Qué es?" ya no frena, así que no necesita `data-avanza`.
    expect(crear.hasAttribute('data-avanza')).toBe(false);
    expect(crear.closest('[data-no-avanza]')).toBeNull();
  });

  it('GF.2 (ADR 177 D2): las categorías van en sus familias, cada una con su rótulo', () => {
    S.categoriasPersonalizadas = [{ id: 'p1', nombre: 'Lavadero', icono: 'c-carro', seccion: 'fijo', fechaCreacion: '2026-01-01' }];
    try {
      const div = document.createElement('div');
      div.innerHTML = renderFormGastoFijo();
      const familias = [...div.querySelectorAll('.familia-cat')];
      expect(familias.map(f => f.dataset.familia)).toEqual(['casa', 'conexion', 'salud', 'estudio', 'propias', 'otros']);
      expect(familias.map(f => f.querySelector('.familia-cat__t').textContent)).toEqual([
        'Casa y familia', 'Conexión y entretenimiento', 'Salud y bienestar', 'Estudio, banco e impuestos', 'Tus categorías', '¿No está en la lista?',
      ]);
      const casa = familias[0];
      expect([...casa.querySelectorAll('[name="categoria"]')].map(r => r.value))
        .toEqual(['Arriendo', 'Administración', 'Servicios públicos', 'Servicio doméstico', 'Parqueadero', 'Ayuda a la familia', 'Donaciones']);
      expect(casa.querySelector('[role="radiogroup"]').getAttribute('aria-labelledby')).toBe(casa.querySelector('.familia-cat__t').id);
      expect(familias[4].querySelector('[name="categoria"]').value).toBe('Lavadero');
      expect([...familias[5].querySelectorAll('[name="categoria"]')].map(r => r.value)).toEqual(['Otros', '__nueva__']);
    } finally {
      S.categoriasPersonalizadas = [];
    }
  });

  it('GF.2: sin categorías propias no hay "Tus categorías"; una retirada al editar sí la abre', () => {
    const nuevo = document.createElement('div');
    nuevo.innerHTML = renderFormGastoFijo();
    expect(nuevo.querySelector('[data-familia="propias"]')).toBeNull();
    const editar = document.createElement('div');
    editar.innerHTML = renderFormGastoFijo({ categoriaActual: 'Mascotas' });
    expect(editar.querySelector('[data-familia="propias"] [value="Mascotas"]')).not.toBeNull();
  });

  it('CAT.3c: suma un chip por cada personalizada de sección fijo, filtrando las de gasto', () => {
    S.categoriasPersonalizadas = [
      { id: 'p1', nombre: 'Netflix', icono: 'c-streaming', seccion: 'fijo', fechaCreacion: '2026-01-01' },
      { id: 'p2', nombre: 'Almuerzo', icono: 'c-mercado', seccion: 'gasto', fechaCreacion: '2026-01-01' },
    ];
    try {
      const html = renderFormGastoFijo();
      expect(html).toContain('value="Netflix"');
      expect(html).not.toContain('value="Almuerzo"');
    } finally {
      S.categoriasPersonalizadas = [];
    }
  });

  it('la categoría es opcional: ningún chip nace marcado', () => {
    const html = renderFormGastoFijo();
    const div = document.createElement('div');
    div.innerHTML = html;
    expect(div.querySelector('input[name="categoria"]:checked')).toBeNull();
  });

  it('AG.4: la categoría va antes que el campo de nombre en el DOM', () => {
    const html = renderFormGastoFijo();
    expect(html.indexOf('id="gfijo-categoria-label"')).toBeLessThan(html.indexOf('id="gfijo-descripcion"'));
  });

  it('AG.4: en el estado por defecto (sin categoría), el campo nace requerido con label "Descripción"', () => {
    const html = renderFormGastoFijo();
    expect(html).toContain('id="gfijo-descripcion-label">Descripción<');
    // ENT.5: la etiqueta trae antes su propósito (`data-texto="nota"`).
    const inputMatch = html.match(/<input [^>]*id="gfijo-descripcion"[^>]*>/);
    expect(inputMatch).not.toBeNull();
    expect(inputMatch[0]).toContain('required');
  });
});

// ── renderFormGastoFijo() - selector de plataforma (SUS.1a, ADR 146 D2) ──

describe('renderFormGastoFijo() - selector de plataforma (SUS.1a)', () => {
  const montar = () => {
    const div = document.createElement('div');
    div.innerHTML = renderFormGastoFijo();
    return div;
  };

  it('un grupo por cada categoría con plataformas, todos ocultos y deshabilitados al nacer', () => {
    const div = montar();
    const grupos = [...div.querySelectorAll('[data-plataforma-grupo]')];
    expect(grupos.map(g => g.dataset.plataformaGrupo)).toEqual([
      'Servicios públicos', 'Internet y TV', 'Celular', 'Streaming', 'Suscripciones', 'Seguros', 'Medicina prepagada', 'Gimnasio',
    ]);
    // `disabled` saca su marcaId de FormData en el navegador (happy-dom no lo
    // aplica, por eso no se prueba acá); si igual llegara uno de otra
    // categoría, `normalizarCompromiso` lo descarta (test de arriba).
    for (const g of grupos) {
      expect(g.hidden).toBe(true);
      expect(g.disabled).toBe(true);
    }
  });

  it('el grupo de Streaming trae la teja de cada plataforma y cierra con "No está aquí"', () => {
    const grupo = montar().querySelector('[data-plataforma-grupo="Streaming"]');
    const chips = [...grupo.querySelectorAll('.chip-cat')];
    expect(chips[0].querySelector('[name="marcaId"]').value).toBe('netflix');
    expect(chips[0].querySelector('.bank-avatar use').getAttribute('href')).toBe('#b-netflix');
    expect(chips[0].textContent).toContain('Netflix');
    const ultimo = chips.at(-1);
    expect(ultimo.querySelector('[name="marcaId"]').value).toBe('');
    expect(ultimo.textContent).toContain('No está aquí');
    expect(grupo.querySelector('legend').textContent).toContain('¿Cuál plataforma?');
    expect(grupo.dataset.plataformaPregunta).toBe('¿Cuál plataforma?');
    expect(grupo.querySelector('legend .form-optional')).not.toBeNull();
  });

  it('GAS.10e (ADR 185 D6): Streaming va por grupos; una categoría de un solo grupo, sin rótulos', () => {
    const div = montar();
    const streaming = div.querySelector('[data-plataforma-grupo="Streaming"]');
    expect([...streaming.querySelectorAll('.marcas-grupo__t')].map(p => p.textContent)).toEqual(['Series y películas', 'Música']);
    const musica = streaming.querySelectorAll('.marcas-grupo__t')[1];
    expect(musica.nextElementSibling.querySelector('[name="marcaId"]').value).toBe('spotify');
    expect(streaming.querySelector('.chip-cat--sin').textContent.trim()).toBe('No está aquí');
    expect(div.querySelector('[data-plataforma-grupo="Gimnasio"] .marcas-grupo__t')).toBeNull();
    // GAS.15h (ADR 195 D4): "No está aquí" es una teja más que no avanza; el
    // nombre se escribe en la misma pantalla, en una tarjeta con sus iniciales.
    expect(streaming.querySelector('.chip-cat--sin').hasAttribute('data-no-avanza')).toBe(true);
    expect(streaming.querySelector('.chip-cat--sin .chip-cat__lapiz')).not.toBeNull();
    const servicio = div.querySelector('#gfijo-sin-empresa');
    expect(servicio.hidden).toBe(true);
    expect(servicio.hasAttribute('data-pregunta')).toBe(false);
    expect(servicio.closest('[data-pregunta-id="empresa"]')).not.toBeNull();
    expect(servicio.querySelector('label[for="gfijo-servicio"]').textContent).toBe('Nombre de la empresa o del servicio');
    expect(servicio.querySelector('[name="nombreServicio"]').placeholder).toBe('Ej. Agua del conjunto');
    expect(servicio.querySelector('#gfijo-servicio-teja')).not.toBeNull();
    expect(div.querySelector('[data-pregunta-id="empresa"]').dataset.seguir).toBe('Continuar');
  });

  it('una plataforma sin glifo muestra sus iniciales', () => {
    const chip = montar().querySelector('[data-plataforma-grupo="Streaming"] .chip-cat:has([value="youtubemusic"])');
    expect(chip.querySelector('.bank-avatar').textContent.trim()).toBe('YM');
  });

  it('GF.2 (ADR 177 D3): la empresa es su propia pregunta, opcional, del paso "Qué es" y sin fila propia', () => {
    const div = montar();
    const empresa = div.querySelector('[data-pregunta-id="empresa"]');
    expect(empresa.querySelector('[data-plataforma-grupo="Streaming"]')).not.toBeNull();
    expect(empresa.hidden).toBe(true);
    // GAS.10e (ADR 185 D6): sin el aviso ni "Sin empresa" en el pie: va al
    // final de la lista; desde GAS.15h (ADR 195 D4) abre el nombre ahí mismo.
    expect(empresa.dataset).toMatchObject({ paso: 'Qué es', resumen: '' });
    expect(empresa.dataset.saltar).toBeUndefined();
    expect(empresa.dataset.ayuda).toBeUndefined();
    // GF.3 (ADR 178 D1): tocar una empresa sigue.
    expect(empresa.hasAttribute('data-no-avanza')).toBe(false);
    // "Qué es" dice la empresa en su fila.
    expect(div.querySelector('[data-pregunta-id="que"] [data-resumen-valor]')).not.toBeNull();
  });
});

// ── renderFormGastoFijo() - lenguaje v2 (FORM.1c, ADR 042 D5) ─────

describe('renderFormGastoFijo() - lenguaje de formularios v2', () => {
  it('el monto vive en el hero con el input grande centrado', () => {
    const html = renderFormGastoFijo();
    expect(html).toContain('monto-hero__box');
    expect(html).toContain('input--big-amount');
  });

  // REV.2b (ADR 141): el orden es la conversación del gasto fijo.
  const formFijo = () => {
    const div = document.createElement('div');
    div.innerHTML = renderFormGastoFijo();
    return div;
  };

  it('REV.2b: el monto va primero, con "¿Cuánto pagas?", y después qué es, cada cuánto y qué día', () => {
    const div = formFijo();
    const campos = [...div.querySelectorAll('[name="monto"], [name="categoria"], [name="frecuenciaOpcion"], [name="diaPago"]')]
      .map(el => el.name)
      .filter((n, i, a) => a.indexOf(n) === i);
    expect(campos).toEqual(['monto', 'categoria', 'frecuenciaOpcion', 'diaPago']);
    expect(div.querySelector('.monto-hero__label').textContent).toBe('¿Cuánto pagas?');
    expect(div.querySelector('#gfijo-categoria-label').textContent).toBe('¿Qué es?');
    // GF.2 (ADR 177 D5): cada cuánto y qué día son una pregunta, "¿Cuándo lo pagas?".
    expect(div.querySelector('#gfijo-frecuencia-label').textContent).toBe('Cada cuánto');
    expect(div.querySelector('label[for="gfijo-dia"]').textContent).toBe('Qué día');
  });

  it('GAS.20b (ADR 209 D7): papel y teclado, sin pasos; el papel con la cifra, qué es y "Se paga"', () => {
    const div = formFijo();
    const form = div.querySelector('form');
    expect('papel' in form.dataset).toBe(true);
    expect(form.dataset.papelColor).toBe('indigo');
    expect(form.dataset.pasos).toBeUndefined();
    expect([...form.querySelectorAll('[data-pregunta]')].map(b => b.dataset.preguntaId)).toEqual(['monto', 'moneda', 'que', 'empresa', 'nueva', 'cuando']);
    const papel = form.querySelector('[data-papel-hoja]');
    expect(papel.querySelector('.factura__tipo').textContent).toBe('Gasto fijo');
    expect([...papel.querySelectorAll('[data-papel-de]')].map(l => [l.id, l.dataset.papelDe, l.dataset.papelFalta])).toEqual([
      ['gfijo-papel-monto', 'monto', 'cuánto pagas'],
      ['gfijo-papel-que', 'que nueva', 'qué es'],
      ['gfijo-papel-cuando', 'cuando', 'cuándo se paga'],
    ]);
    expect(papel.querySelector('[data-papel-cifra]').id).toBe('gfijo-papel-monto');
    // La teja ancha en las categorías; elegir el día ya sigue.
    expect(form.querySelector('.familias-cat').dataset.tejasAncha).toBe('.chip-cat');
    expect(form.querySelector('[data-pregunta-id="que"]').dataset.pregunta).toBe('¿Qué pagas?');
  });

  it('GAS.20b: "¿Cada cuánto y qué día?" en una pregunta; tocar el día sigue; una fila "Se paga" y el aviso', () => {
    const div = formFijo();
    const cuando = div.querySelector('[data-pregunta-id="cuando"]');
    expect(cuando.dataset.pregunta).toBe('¿Cada cuánto y qué día?');
    // ADR 209 D7: el día sigue; "Otra" y "Una sola vez" esperan lo suyo.
    expect(cuando.hasAttribute('data-no-avanza')).toBe(false);
    expect([...cuando.querySelectorAll('label[data-no-avanza] [name="frecuenciaOpcion"]')].map(r => r.value)).toEqual(['otra']);
    expect([...cuando.querySelectorAll('label[data-no-avanza] [name="frecuenciaOtra"]')].map(r => r.value)).toEqual(['Única vez']);
    // En la factura, una sola fila: "Se paga" (la periodicidad va en su valor).
    expect([...cuando.querySelectorAll('[data-resumen-parte]')].map(p => [p.dataset.resumenParte, p.dataset.resumenOrden])).toEqual([['Se paga', '3']]);
    // "Otra" despliega seis, sin repetir Mensual.
    expect([...cuando.querySelectorAll('#gfijo-frecuencia-otra [name="frecuenciaOtra"]')].map(r => r.value))
      .toEqual(['Semanal', 'Bimestral', 'Trimestral', 'Semestral', 'Diario', 'Única vez']);
    expect([...cuando.querySelectorAll('#gfijo-frecuencia-otra .chip-fecha')].map(l => l.textContent.trim()).slice(4)).toEqual(['Todos los días', 'Una sola vez']);
    // "Qué día de la semana": siete, de lunes a domingo, escondido hasta el semanal.
    const semana = cuando.querySelector('#gfijo-semana');
    expect(semana.hidden).toBe(true);
    expect([...semana.querySelectorAll('[name="diaSemana"]')].map(r => r.value)).toEqual(['1', '2', '3', '4', '5', '6', '0']);
    expect([...semana.querySelectorAll('.gfijo-semana__dia > span[aria-hidden]')].map(s => s.textContent)).toEqual(['L', 'M', 'M', 'J', 'V', 'S', 'D']);
    expect(cuando.querySelector('[name="fechaInicio"]').dataset.fila).toBe('Primer pago');
    expect(cuando.querySelector('#gfijo-frecuencia-otra').textContent.replace(/\s+/g, ' ')).toContain('Cada 2 meses');
    expect(cuando.querySelector('[data-control="dia"] [name="diaPago"]')).not.toBeNull();
    expect(cuando.querySelector('[data-resumen-aviso] #gfijo-banner')).not.toBeNull();
    // El orden del resumen: qué es, cuánto pagas, cada cuánto y día de pago.
    expect(div.querySelector('[data-pregunta-id="que"]').dataset.resumenOrden).toBe('1');
    expect(div.querySelector('[data-pregunta-id="monto"]').dataset.resumenOrden).toBe('2');
    expect(cuando.dataset.resumenOrden).toBe('3');
  });

  it('GF.2 (ADR 177 D6): la nota y el débito automático son dos fichas, dentro de "Más opciones" en escritorio', () => {
    S.cuentas = [{ id: 'c1', nombre: 'Ahorros', banco: 'X', tipo: 'Ahorros', saldo: 1_000_000, activa: true }];
    try {
      const div = formFijo();
      const panel = div.querySelector('#gfijo-mas-panel');
      expect([...panel.querySelectorAll('[data-opcional]')].map(b => b.dataset.opcional)).toEqual(['Nota', 'Para pagar', 'Pago automático']);
      expect(div.querySelector('#gfijo-mas').hasAttribute('data-opcional')).toBe(false);
    } finally {
      S.cuentas = [];
    }
  });

  it('REV.2b: "¿Cada cuánto?" ofrece Mensual, Quincenal, Anual y Otra; Mensual nace marcada', () => {
    const div = formFijo();
    const chips = [...div.querySelectorAll('[name="frecuenciaOpcion"]')].map(r => r.value);
    expect(chips).toEqual(['Mensual', 'Quincenal', 'Anual', 'otra']);
    expect(div.querySelector('[name="frecuenciaOpcion"]:checked').value).toBe('Mensual');
  });

  it('REV.2b: el desplegable con las nueve frecuencias es el dato, y nace oculto detrás de "Otra"', () => {
    const div = formFijo();
    const select = div.querySelector('select[name="frecuencia"]');
    expect(select.options).toHaveLength(FRECUENCIAS.length);
    // happy-dom no resuelve `selected` en un div suelto: se mira el atributo.
    expect(select.querySelector('option[selected]').value).toBe('Mensual');
    expect(div.querySelector('#gfijo-frecuencia-otra').hidden).toBe(true);
  });

  it('REV.2b: el débito automático vive en "Más opciones", plegado', () => {
    S.cuentas = [{ id: 'c1', nombre: 'Ahorros', banco: 'X', tipo: 'Ahorros', saldo: 1_000_000, activa: true }];
    try {
      const div = formFijo();
      const mas = div.querySelector('#gfijo-mas');
      expect(mas.hidden).toBe(false);
      expect(mas.querySelector('.form-disclosure__trigger').getAttribute('aria-expanded')).toBe('false');
      expect(div.querySelector('#gfijo-mas-panel').hidden).toBe(true);
      expect(div.querySelector('#gfijo-mas-panel #gfijo-debito-check')).not.toBeNull();
    } finally {
      S.cuentas = [];
    }
  });

  it('REV.2b y PAG.1: sin cuentas no hay débito, pero "Más opciones" sigue con "Para pagar"', () => {
    S.cuentas = [];
    const div = formFijo();
    expect(div.querySelector('#gfijo-mas').hidden).toBe(false);
    expect(div.querySelector('#gfijo-debito-check')).toBeNull();
    expect(div.querySelector('#gfijo-mas-panel [data-opcional="Para pagar"]')).not.toBeNull();
  });

  it('el pie usa el botón primario a lo ancho con el chulo (GAS.10f, como "Guardar gasto")', () => {
    const html = renderFormGastoFijo();
    expect(html).toContain('modal__footer--principal');
    expect(html).toContain('<use href="#i-check-circle"/></svg>Guardar gasto fijo');
  });

  it('GAS.10f (ADR 185 D7): la factura se titula "Nuevo gasto fijo" y lleva lo opcional en línea, en orden', () => {
    const div = formFijo();
    const form = div.querySelector('#form-gasto-fijo');
    expect(form.dataset.facturaTitulo).toBe('Nuevo gasto fijo');
    expect(form.dataset.resumenOpcionales).toBe('Pago automático|Para pagar|Nota');
    // GAS.15i (ADR 195 D6): lo opcional en dos líneas; "Qué es" ya no es una
    // fila: la factura lo dice arriba, con la teja; bajo la cifra, "cada mes".
    expect('resumenOpcionalesDos' in form.dataset).toBe(true);
    expect(form.querySelector('[data-pregunta-id="que"]').dataset.resumen).toBe('');
    expect(form.querySelector('[data-factura-quien]#gfijo-factura-quien')).not.toBeNull();
    expect(form.querySelector('[data-pregunta-id="monto"]').dataset.resumen).toBe('cada mes');
  });

  it('el banner informativo nace con el texto de Mensual sin día (valor por defecto del form)', () => {
    const html = renderFormGastoFijo();
    expect(html).toContain('id="gfijo-banner"');
    expect(html).toContain(textoBannerGastoFijo('Mensual', ''));
  });
});

// ── textoBannerGastoFijo() (FORM.1c, ADR 042 D5) ──────────────────

describe('textoBannerGastoFijo()', () => {
  it('arma la frase con la frecuencia y el día elegidos', () => {
    expect(textoBannerGastoFijo('Mensual', 5)).toBe('Aparecerá cada mes en tu calendario el día 5.');
    expect(textoBannerGastoFijo('Quincenal', '20')).toBe('Aparecerá cada quincena en tu calendario el día 20.');
    expect(textoBannerGastoFijo('Anual', 15)).toBe('Aparecerá cada año en tu calendario el día 15.');
  });

  it('el semanal empieza ese día y sigue cada 7 días (GAS.11c)', () => {
    expect(textoBannerGastoFijo('Semanal', 15)).toBe('Aparecerá cada semana en tu calendario desde el día 15.');
  });

  it('"Única vez" no repite "cada"', () => {
    expect(textoBannerGastoFijo('Única vez', 3)).toBe('Aparecerá una vez en tu calendario el día 3.');
  });

  it('sin día válido, cierra con un texto neutro en vez de inventar una fecha', () => {
    expect(textoBannerGastoFijo('Mensual', '')).toBe('Aparecerá cada mes en tu calendario el día que elijas.');
    expect(textoBannerGastoFijo('Mensual', 0)).toBe('Aparecerá cada mes en tu calendario el día que elijas.');
    expect(textoBannerGastoFijo('Mensual', 32)).toBe('Aparecerá cada mes en tu calendario el día que elijas.');
  });

  it('frecuencia desconocida cae al mismo criterio de "Mensual"', () => {
    expect(textoBannerGastoFijo('', 10)).toBe('Aparecerá cada mes en tu calendario el día 10.');
  });
});

describe('textoFrecuenciaGastoFijo() (GF.2, ADR 177 D6)', () => {
  it('dice la frecuencia como la fila del resumen', () => {
    expect(textoFrecuenciaGastoFijo('Mensual')).toBe('Cada mes');
    expect(textoFrecuenciaGastoFijo('Quincenal')).toBe('Cada quincena');
    expect(textoFrecuenciaGastoFijo('Única vez')).toBe('Una vez');
    expect(textoFrecuenciaGastoFijo('')).toBe('Cada mes');
  });
});

describe('htmlContextoGastoFijo() (GF.2, ADR 177 D1)', () => {
  const div = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };

  it('la pastilla dice cuánto pagas', () => {
    expect(div(htmlContextoGastoFijo('pastilla', { monto: 85_000 })).textContent.trim()).toBe('Pagas $85.000');
  });

  it('la tarjeta de la empresa lleva la familia, el monto, la categoría y "Cambiar"', () => {
    const d = div(htmlContextoGastoFijo('tarjeta', { monto: 85_000, categoria: 'Servicios públicos', familia: 'casa', nombreFamilia: 'Casa', simbolo: 'c-servicios' }));
    expect(d.querySelector('.gfijo-ctx__k').textContent).toBe('Casa · $85.000');
    expect(d.querySelector('.gfijo-ctx__v').textContent).toBe('Servicios públicos');
    expect(d.querySelector('.familia-ico').dataset.familia).toBe('casa');
    expect(d.querySelector('[data-preguntas-volver]').textContent).toBe('Cambiar');
  });

  it('en "¿Cuándo lo pagas?" va la empresa con su teja; sin empresa, la categoría', () => {
    const conMarca = div(htmlContextoGastoFijo('cuando', { monto: 85_000, categoria: 'Servicios públicos', marca: { nombre: 'EPM', color: '#007934', iniciales: 'EP' } }));
    expect(conMarca.textContent.trim()).toBe('EP' + 'EPM · $85.000');
    expect(conMarca.querySelector('.bank-avatar')).not.toBeNull();
    const sinMarca = div(htmlContextoGastoFijo('cuando', { monto: 85_000, categoria: 'Arriendo', familia: 'casa', simbolo: 'i-home' }));
    expect(sinMarca.textContent.trim()).toBe('Arriendo · $85.000');
    expect(sinMarca.querySelector('.familia-ico use').getAttribute('href')).toBe('#i-home');
  });
});

// ── renderFormGastoFijo() - "Otros" sin ícono y la categoría retirada (GF.1) ──

describe('renderFormGastoFijo() - "Otros" y categorías retiradas (GF.1, ADR 167)', () => {
  it('ya no trae el picker de ícono de "Otro"', () => {
    const html = renderFormGastoFijo();
    expect(html).not.toContain('form-group-gfijo-icono');
    expect(html).not.toContain('data-icono-picker="gfijo-icono"');
  });

  it('GAS.20b (ADR 209 D7): el monto se escribe en el papel, no en la cifra de Registrar gasto', () => {
    const div = document.createElement('div');
    div.innerHTML = renderFormGastoFijo();
    expect(div.querySelector('[data-pregunta-id="monto"]').hasAttribute('data-cifra')).toBe(false);
  });

  it('una categoría retirada no se ofrece, salvo al editar un fijo que ya la tiene', () => {
    const nuevo = document.createElement('div');
    nuevo.innerHTML = renderFormGastoFijo();
    expect(nuevo.querySelector('[name="categoria"][value="Mercado"]')).toBeNull();
    const editar = document.createElement('div');
    editar.innerHTML = renderFormGastoFijo({ categoriaActual: 'Mercado' });
    expect(editar.querySelector('[name="categoria"][value="Mercado"]')).not.toBeNull();
    // Una ofrecida no se duplica.
    const arriendo = document.createElement('div');
    arriendo.innerHTML = renderFormGastoFijo({ categoriaActual: 'Arriendo' });
    expect(arriendo.querySelectorAll('[name="categoria"][value="Arriendo"]')).toHaveLength(1);
  });
});

// ── renderFormGastoFijo() - nombre + ícono de categoría nueva (CAT.3c) ──

describe('renderFormGastoFijo() - campos de categoría nueva (CAT.3c)', () => {
  it('incluye el grupo de nombre + ícono, oculto por defecto', () => {
    const html = renderFormGastoFijo();
    expect(html).toMatch(/id="gfijo-categoria-nueva-fields"[^>]*hidden/);
    expect(html).toContain('name="categoriaNuevaNombre"');
    expect(html).toContain('data-icono-picker="gfijo-categoria-nueva-icono"');
  });

  it('GF.2 (ADR 177 D4): "Crea tu categoría" es una pregunta del paso "Qué es", con la grilla de íconos abierta', () => {
    const div = document.createElement('div');
    div.innerHTML = renderFormGastoFijo();
    const nueva = div.querySelector('#gfijo-categoria-nueva-fields');
    expect(nueva.dataset).toMatchObject({ pregunta: 'Crea tu categoría', paso: 'Qué es', seguir: 'Usar esta categoría', resumen: '' });
    expect(nueva.querySelector('label[for="gfijo-categoria-nueva-nombre"]').textContent).toBe('¿Cómo se llama?');
    expect(nueva.querySelector('[name="categoriaNuevaNombre"]').required).toBe(true);
    expect(nueva.querySelector('.icono-picker__recuadro')).toBeNull();
    expect(nueva.querySelector('.icono-picker__panel').hidden).toBe(false);
    expect(nueva.textContent).toContain('La encontrarás en «Tus categorías» al registrar otro gasto fijo.');
  });
});

// ── TARJETA DEL LOTE EN "POR PAGAR" (CAL.5a, mudada en la ficha 05) ──

describe('renderLoteCard() - tarjeta de pago en lote', () => {
  // OB.1: la forma de `pagosPendientesDelMes`, con su estado ya decidido.
  const pend = (overrides = {}) => ({
    id: 'a', descripcion: 'Arriendo', monto: 900_000, dia: 5, tipo: 'fijo', parcial: false,
    diasRestantes: -8, estado: 'vencido', ...overrides,
  });

  it('con 2 o más vencidos muestra el conteo, el total y el CTA con su mes', () => {
    document.body.innerHTML = renderLoteCard(
      [pend(), pend({ id: 'b', descripcion: 'Netflix', monto: 40_000, dia: 12, diasRestantes: -1 })],
      '2026-06',
    );
    const lote = document.querySelector('.cal-lote');
    expect(lote).not.toBeNull();
    expect(lote.querySelector('.cal-lote__title').textContent).toBe('2 pagos vencidos');
    expect(lote.querySelector('.cal-lote__desc').textContent).toContain('Arriendo y Netflix');
    expect(lote.querySelector('.cal-lote__monto').textContent).toContain('940.000');
    const cta = lote.querySelector('[data-action="compromisos-pagar-lote"]');
    expect(cta.dataset.mes).toBe('2026-06');
  });

  // OB.1: el conjunto incluye lo que vence hoy; "ya vencieron" era falso.
  it('con lo de hoy dentro, el título no dice que todo venció', () => {
    document.body.innerHTML = renderLoteCard(
      [pend(), pend({ id: 'b', descripcion: 'Netflix', monto: 40_000, dia: 13, diasRestantes: 0, estado: 'hoy' })],
      '2026-06',
    );
    expect(document.querySelector('.cal-lote__title').textContent).toBe('2 pagos pendientes');
    expect(document.querySelector('.cal-lote__cta').getAttribute('aria-label')).toBe('Pagar juntos los 2 pagos');
  });

  it('con más de dos vencidos resume la lista con "y N más"', () => {
    document.body.innerHTML = renderLoteCard([
      pend(),
      pend({ id: 'b', descripcion: 'Netflix', monto: 40_000, dia: 6 }),
      pend({ id: 'c', descripcion: 'Agua', monto: 60_000, dia: 7 }),
    ], '2026-06');
    expect(document.querySelector('.cal-lote__desc').textContent)
      .toContain('Arriendo, Netflix y 1 más');
  });

  it('con un solo vencido no pinta nada (el CTA de la tarjeta ya lo cubre)', () => {
    expect(renderLoteCard([pend()], '2026-06')).toBe('');
  });

  it('sin vencidos no pinta nada', () => {
    expect(renderLoteCard([], '2026-06')).toBe('');
    expect(renderLoteCard(null, '2026-06')).toBe('');
  });
});

// ── CUERPO DEL MODAL DEL LOTE (CAL.5a/CAL.5b, mudado en la ficha 05) ──

describe('renderFormPagoLote', () => {
  it('pinta una fila por pendiente, todas marcadas, con su monto y día', () => {
    document.body.innerHTML = renderFormPagoLote([
      { id: 'a', descripcion: 'Arriendo', monto: 900_000, dia: 5, diasRestantes: -8 },
      { id: 'b', descripcion: 'Netflix',  monto:  40_000, dia: 12, diasRestantes: -1 },
    ]);
    const filas = document.querySelectorAll('.lote-row');
    expect(filas).toHaveLength(2);
    expect([...document.querySelectorAll('.lote-row__check')].every(c => c.checked)).toBe(true);
    expect(filas[0].querySelector('.lote-row__check').dataset.loteId).toBe('a');
    expect(filas[0].querySelector('.lote-row__check').dataset.loteMonto).toBe('900000');
    expect(filas[0].querySelector('.lote-row__amount').textContent).toContain('900.000');
    // INI.2c (ADR 152 D5 y D9): lo vencido dice su día, en rojo.
    expect(filas[0].querySelector('.lote-row__sub').textContent).toBe('Venció el 5');
    expect(filas[1].querySelector('.lote-row__sub').textContent).toBe('Venció el 12');
    expect(filas[1].querySelector('.lote-row__sub').classList.contains('lote-row__sub--danger')).toBe(true);
  });

  it('lo del día de hoy dice "Vence hoy" en ámbar', () => {
    document.body.innerHTML = renderFormPagoLote([
      { id: 'a', descripcion: 'Plan', monto: 65_000, dia: 13, diasRestantes: 0 },
      { id: 'd', descripcion: 'Visa', monto: 300_000, dia: 13, tipo: 'deuda-entidad', parcial: true, diasRestantes: 0 },
    ]);
    const subs = [...document.querySelectorAll('.lote-row__sub')];
    // INI.2c: a igual día, el de mayor monto arriba.
    expect(subs.map(s => s.textContent)).toEqual(['Resto de la cuota · vence hoy', 'Vence hoy']);
    expect(subs.every(s => s.classList.contains('lote-row__sub--warning'))).toBe(true);
  });

  it('el total va en el pie, sobre el botón, con su rótulo y el conteo (ADR 152 D5)', () => {
    document.body.innerHTML = renderFormPagoLote([{ id: 'a', descripcion: 'X', monto: 1, dia: 1 }]);
    const pie = document.querySelector('.lote-pie-caja');
    expect(pie.querySelector('[data-role="lote-total"]')).not.toBeNull();
    expect(pie.querySelector('[data-role="lote-conteo"]')).not.toBeNull();
    expect(pie.querySelector('.lote-pie__rotulo').textContent).toBe('Total a pagar');
    expect(pie.querySelector('[data-action="compromisos-confirmar-lote"]').classList.contains('lote-pie__pagar')).toBe(true);
  });

  it('cada pago lleva su logo y la caja de su casilla a la derecha (ADR 152 D5)', async () => {
    const { S } = await import('../../modules/core/state.js');
    const antes = S.compromisos;
    S.compromisos = [{ id: 'n', descripcion: 'Netflix', tipo: 'fijo', categoria: 'Entretenimiento', monto: 38_900, diaPago: 16 }];
    document.body.innerHTML = renderFormPagoLote([{ id: 'n', descripcion: 'Netflix', monto: 38_900, dia: 16, diasRestantes: 0 }]);
    S.compromisos = antes;
    const fila = document.querySelector('.lote-row');
    expect(fila.querySelector('.lote-row__logo .bank-avatar use').getAttribute('href')).toBe('#b-netflix');
    expect(fila.lastElementChild.classList.contains('lote-row__caja')).toBe(true);
    expect(fila.querySelector('.lote-row__caja').getAttribute('aria-hidden')).toBe('true');
  });

  it('ordenarLote(): lo vencido primero y, a igual día, el de mayor monto', () => {
    const orden = ordenarLote([
      { id: 'n', diasRestantes: 0, monto: 38_900 },
      { id: 'c', diasRestantes: 0, monto: 65_000 },
      { id: 'a', diasRestantes: -1, monto: 1_350_000 },
    ]).map(p => p.id);
    expect(orden).toEqual(['a', 'c', 'n']);
  });

  it('con `marcados`, vuelve con las mismas casillas (al volver de la cuenta)', () => {
    document.body.innerHTML = renderFormPagoLote([
      { id: 'a', descripcion: 'A', monto: 1, dia: 1 }, { id: 'b', descripcion: 'B', monto: 1, dia: 1 },
    ], ['b']);
    expect([...document.querySelectorAll('.lote-row__check')].map(c => c.checked)).toEqual([false, true]);
  });

  it('el botón de confirmar lleva la acción del lote y los slots vivos', () => {
    document.body.innerHTML = renderFormPagoLote([{ id: 'a', descripcion: 'X', monto: 1, dia: 1 }]);
    expect(document.querySelector('[data-action="compromisos-confirmar-lote"]')).not.toBeNull();
    expect(document.querySelector('[data-role="lote-cta-texto"]')).not.toBeNull();
    expect(document.querySelector('[data-role="lote-total"]')).not.toBeNull();
  });

  // CAL.5b: el modal ya no habla solo de gastos fijos.
  it('una fila de deuda dice que es la cuota', () => {
    document.body.innerHTML = renderFormPagoLote([
      { id: 'd1', descripcion: 'Visa', monto: 300_000, dia: 5, tipo: 'deuda-entidad', parcial: false, diasRestantes: -3 },
    ]);
    expect(document.querySelector('.lote-row__sub').textContent).toBe('Cuota de la deuda · venció el 5');
  });

  it('una deuda con abono previo dice que es el resto de la cuota', () => {
    document.body.innerHTML = renderFormPagoLote([
      { id: 'd1', descripcion: 'Visa', monto: 200_000, dia: 5, tipo: 'deuda-personal', parcial: true, diasRestantes: -3 },
    ]);
    expect(document.querySelector('.lote-row__sub').textContent).toBe('Resto de la cuota · venció el 5');
  });

  // INI.2c (ADR 152 D5): sin frase de explicación bajo el título.
  it('sin frase de explicación: cada fila dice lo que es', () => {
    document.body.innerHTML = renderFormPagoLote([
      { id: 'd1', descripcion: 'Visa', monto: 300_000, dia: 5, tipo: 'deuda-entidad', parcial: false, diasRestantes: -3 },
    ]);
    expect(document.querySelector('.lote-intro')).toBeNull();
  });
});

// ── LISTA MIXTA: FIJOS + DEUDAS (ficha 05, ADR 069) ───────────────

describe('renderListaCompromisos() - fijos y deudas juntos (ficha 05)', () => {
  const fijoCard = (overrides = {}) => ({
    id: 'f1', descripcion: 'Arriendo', tipo: 'fijo', categoria: 'Vivienda',
    monto: 1_200_000, frecuencia: 'Mensual', diaPago: DIA_FUTURO, activo: true,
    ...overrides,
  });
  const deudaCard = (overrides = {}) => ({
    id: 'd1', descripcion: 'Tarjeta Visa', tipo: 'deuda-entidad',
    saldoTotal: 2_400_000, cuotaMensual: 220_000, frecuencia: 'Mensual',
    diaPago: DIA_FUTURO, categoria: 'Tarjeta de crédito', tasa: 0.28, tasaUnidad: 'EA', activo: true,
    ...overrides,
  });

  beforeEach(() => {
    document.body.innerHTML = '<div id="lista-compromisos"></div>';
    S.compromisos = [];
    S.gastos = [];
    S.config = { ...(S.config ?? {}), ocultarSaldo: false };
  });

  it('lista los dos tipos, cada uno bajo su propio rótulo de grupo', () => {
    S.compromisos = [fijoCard(), deudaCard()];
    renderListaCompromisos();
    const grupos = [...document.querySelectorAll('.grupo-eyebrow')].map(e => e.textContent.trim());
    expect(grupos).toEqual(['Tus gastos fijos', 'Tus deudas']);
    expect(document.querySelectorAll('.deuda-card')).toHaveLength(2);
  });

  it('los fijos van primero: es lo que vence sí o sí antes de optimizar deuda', () => {
    S.compromisos = [deudaCard(), fijoCard()];
    renderListaCompromisos();
    const nombres = [...document.querySelectorAll('.deuda-card__nombre')].map(e => e.textContent);
    expect(nombres).toEqual(['Arriendo', 'Tarjeta Visa']);
  });

  it('sin fijos no pinta el rótulo de fijos (ni al revés)', () => {
    S.compromisos = [deudaCard()];
    renderListaCompromisos();
    expect(document.body.textContent).not.toContain('Tus gastos fijos');

    S.compromisos = [fijoCard()];
    renderListaCompromisos();
    expect(document.body.textContent).not.toContain('Tus deudas');
  });

  it('la tarjeta de fijo trae sus tres acciones y su monto, sin saldo ni tasa', () => {
    S.compromisos = [fijoCard()];
    renderListaCompromisos();
    const card = document.querySelector('.deuda-card');
    expect(card.querySelector('.deuda-card__saldo').textContent).toContain('1.200.000');
    expect([...card.querySelectorAll('[data-action]')].map(b => b.dataset.action)).toEqual([
      'agenda-marcar-pagado-fijo', 'agenda-editar-fijo', 'agenda-eliminar-fijo',
    ]);
    expect(card.textContent).not.toContain('EA');
  });

  it('el "Marcar pagado" del fijo viaja con el mes en curso en data-mes', () => {
    S.compromisos = [fijoCard()];
    renderListaCompromisos();
    const btn = document.querySelector('[data-action="agenda-marcar-pagado-fijo"]');
    expect(btn.dataset.mes).toBe(mesLocal());
    expect(btn.dataset.id).toBe('f1');
  });

  it('un fijo ya pagado este mes pierde su botón de pagar (R7, estado terminal)', () => {
    const mes = mesLocal();
    S.compromisos = [fijoCard({ diaPago: 3 })];
    S.gastos = [{ id: 'g1', compromisoId: 'f1', monto: 1_200_000, fecha: `${mes}-03` }];
    renderListaCompromisos();
    expect(document.querySelector('[data-action="agenda-marcar-pagado-fijo"]')).toBeNull();
    expect(document.querySelector('.deuda-card__chips .chip').textContent).toContain('Pagado este mes');
  });

  it('el ojo de privacidad enmascara también el monto del fijo', () => {
    S.compromisos = [fijoCard()];
    S.config.ocultarSaldo = true;
    renderListaCompromisos();
    expect(document.querySelector('.deuda-card__saldo').textContent).not.toContain('1.200.000');
  });

  it('el empty state cubre los tres tipos, no solo las deudas', () => {
    renderListaCompromisos();
    const empty = document.querySelector('.empty-state');
    expect(empty.querySelector('.empty-state__title').textContent).toBe('Nada por pagar todavía');
    // Ya no manda a Calendario a crear el fijo: el alta vive acá (ficha 05).
    expect(empty.textContent).not.toContain('Calendario');
  });
});

// ── FUENTE ÚNICA DEL CONTEO DE VENCIDOS (ficha 05, criterio de la ficha 01) ──
// El chip de cada tarjeta, la tarjeta de lote y la pastilla de la pestaña
// cuentan el mismo conjunto: `vencidosSinPagar`. Antes de este cierre el chip
// comparaba `diaPago` contra hoy por su cuenta, y contaba uno más.

describe('renderListaCompromisos() - el chip no inventa vencidos (ficha 05)', () => {
  const fijo = (overrides = {}) => ({
    id: 'f1', descripcion: 'Internet', tipo: 'fijo', categoria: 'Internet',
    monto: 89_900, frecuencia: 'Mensual', diaPago: 5, activo: true,
    fechaCreacion: '2025-01-01T00:00:00.000Z', ...overrides,
  });

  beforeEach(() => {
    document.body.innerHTML = '<div id="lista-compromisos"></div>';
    S.compromisos = [];
    S.gastos = [];
    S.config = { ...(S.config ?? {}), ocultarSaldo: false };
  });

  it('un compromiso registrado este mes DESPUÉS de su día de pago no está vencido', () => {
    const ahora = new Date();
    const mes   = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}`;
    // Día de pago ayer, pero registrado hoy: ese ciclo no le aplica. Es el caso
    // que `vencidosSinPagar` descarta y que el chip por su cuenta marcaba rojo.
    const ayer = Math.max(1, ahora.getDate() - 1);
    S.compromisos = [fijo({
      diaPago: ayer,
      fechaCreacion: `${mes}-${String(ahora.getDate()).padStart(2, '0')}T10:00:00.000Z`,
    })];
    renderListaCompromisos();
    const chip = document.querySelector('.deuda-card__chips .chip');
    expect(chip.textContent).not.toContain('Venció');
    expect(chip.className).not.toContain('chip-danger');
  });

  it('el mismo compromiso, registrado el año pasado, sí afirma su atraso', () => {
    const ahora = new Date();
    const ayer = Math.max(1, ahora.getDate() - 1);
    S.compromisos = [fijo({ diaPago: ayer })];
    renderListaCompromisos();
    const chip = document.querySelector('.deuda-card__chips .chip');
    expect(chip.textContent).toMatch(/^Venci(ó|ó hace)|^Vence hoy/);
    expect(chip.className).toContain('chip-danger');
  });

  it('los fijos vencidos suben sobre los que aún no vencen', () => {
    // Fecha fija a mitad de mes: con el reloj real, del 29 en adelante "ayer"
    // y "luego" caían los dos en el día 28 y el orden quedaba indefinido.
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 9, 15, 12));
    try {
      const ahora = new Date();
      const ayer  = Math.max(1, ahora.getDate() - 1);
      const luego = Math.min(28, ahora.getDate() + 5);
      S.compromisos = [
        fijo({ id: 'f-futuro', descripcion: 'Gimnasio', diaPago: luego }),
        fijo({ id: 'f-vencido', descripcion: 'Arriendo', diaPago: ayer }),
      ];
      renderListaCompromisos();
      const nombres = [...document.querySelectorAll('.deuda-card__nombre')].map(e => e.textContent);
      expect(nombres).toEqual(['Arriendo', 'Gimnasio']);
    } finally {
      vi.useRealTimers();
    }
  });
});

// ── ADR 119 D1: la entrada al plan de salida ─────────────────────

describe('renderEntradaPlanSalida() - "¿Cómo salir más rápido?" al pie (ADR 119)', () => {
  const deuda = (id, o = {}) => ({
    id, descripcion: `Deuda ${id}`, tipo: 'deuda-entidad', saldoTotal: 1_000_000,
    cuotaMensual: 100_000, frecuencia: 'Mensual', diaPago: 5, tasa: 0.2, tasaUnidad: 'EA', activo: true, ...o,
  });

  beforeEach(() => {
    document.body.innerHTML = '<div id="plan-salida-entrada"></div>';
  });

  it('con dos o más deudas dice en cuántos meses sales con las cuotas de hoy (GAS.7e, ADR 179 D5)', () => {
    S.compromisos = [deuda('a'), deuda('b'), deuda('c')];
    renderEntradaPlanSalida();
    const btn = document.querySelector('#plan-salida-entrada .plan-salida');
    expect(btn.dataset.action).toBe('compromisos-ver-plan');
    expect(btn.textContent).toContain('¿Cómo salir más rápido?');
    expect(btn.textContent).toMatch(/Con tus cuotas de hoy sales en \d+ meses\. Compara Avalancha y Bola de nieve\./);
    expect(btn.textContent).toContain('Ver plan');
  });

  it('si las cuotas de hoy no alcanzan para salir, dice qué compara y que nada cambia hasta confirmar', () => {
    // Una cuota menor que los intereses del mes nunca termina la deuda.
    S.compromisos = [deuda('a', { cuotaMensual: 1_000 }), deuda('b', { cuotaMensual: 1_000 })];
    renderEntradaPlanSalida();
    const btn = document.querySelector('#plan-salida-entrada .plan-salida');
    expect(btn.textContent).toContain('Compara Avalancha y Bola de nieve con tus 2 deudas');
    expect(btn.textContent).toContain('nada cambia hasta que confirmes');
  });

  it('con una sola deuda no hay nada que comparar: no se pinta', () => {
    S.compromisos = [deuda('a')];
    renderEntradaPlanSalida();
    expect(document.getElementById('plan-salida-entrada').innerHTML).toBe('');
  });

  it('GAS.14e: con una tasa desconocida no dice en cuántos meses sales (sería inventado)', () => {
    S.compromisos = [deuda('a'), deuda('b'), deuda('c', { tasa: null })];
    renderEntradaPlanSalida();
    const btn = document.querySelector('#plan-salida-entrada .plan-salida');
    expect(btn.textContent).not.toMatch(/sales en/);
    expect(btn.textContent).toContain('Compara Avalancha y Bola de nieve con tus 3 deudas');
  });

  it('GAS.14e: la tarjeta "Finko revisó tus deudas" dice el resumen del motor', () => {
    S.compromisos = [deuda('a'), deuda('b', { saldoTotal: 500_000 })];
    S.ingresos = [];
    document.body.innerHTML = `<div id="x">${htmlEntradaPlanSalida({ sugerencia: true })}</div>`;
    // SIT.1b (ADR 202 D6): rótulo, titular y el enlace.
    expect(document.querySelector('#x .plan-salida__titulo').textContent).toBe('Finko revisó tus deudas');
    const texto = document.querySelector('#x .plan-salida__titular').textContent;
    expect(texto).toMatch(/^Empieza por la (más pequeña|que más interés cobra): sales de deudas en \d+ meses \(estimado\)\.$/);
    expect(document.querySelector('#x .plan-salida__enlace').textContent).toBe('Ver tu plan');
  });

  it('SIT.1b (ADR 202 D6): lo que crece va en lista, con el titular en palabras y "Mira cómo frenarlas"', () => {
    S.compromisos = [deuda('a', { tasa: 400, tasaUnidad: 'EA', cuotaMensual: 1_000 }), deuda('b', { tasa: 400, tasaUnidad: 'EA', cuotaMensual: 1_000 })];
    S.ingresos = [];
    document.body.innerHTML = `<div id="x">${htmlEntradaPlanSalida({ sugerencia: true })}</div>`;
    const titular = document.querySelector('#x .plan-salida__titular').textContent;
    expect(titular).toBe('Dos deudas crecen cada mes');
    expect(document.querySelectorAll('#x .plan-salida__nombre')).toHaveLength(2);
    expect(document.querySelector('#x .plan-salida__enlace').textContent).toBe('Mira cómo frenarlas');
    expect(document.querySelector('#x').textContent).not.toContain(' · ');
  });
});

// ── GAS.15a (ADR 190): la hoja del plan de deudas, página 8 del lienzo ──

describe('htmlPlanSalida() - la hoja del plan de deudas (GAS.15a, ADR 190)', () => {
  const ui = (extra = {}) => ({ vistaPlan: 'recomendacion', extraMensual: 0, extraElegido: false, extraOtro: false, estrategia: null, alternativaActiva: null, ...extra });
  const visa = { id: 'd1', descripcion: 'Tarjeta Bancolombia', tipo: 'deuda-entidad', saldoTotal: 4_850_000,
    cuotaMensual: 385_000, diaPago: 25, tasa: 0.021, tasaUnidad: 'mensual', frecuencia: 'Mensual', activo: true };
  const marta = { id: 'd2', descripcion: 'Préstamo de la tía Marta', tipo: 'deuda-personal', saldoTotal: 1_200_000,
    cuotaMensual: 100_000, diaPago: 28, tasa: 0, frecuencia: 'Mensual', activo: true };
  const libre = { id: 'd3', descripcion: 'Libre inversión', tipo: 'deuda-entidad', saldoTotal: 3_000_000,
    cuotaMensual: 200_000, diaPago: 10, tasa: 0.2, tasaUnidad: 'EA', frecuencia: 'Mensual', activo: true };
  const pinta = (u = ui()) => {
    document.body.innerHTML = `<div id="h">${htmlPlanSalida(null, u)}</div>`;
    return document.getElementById('h');
  };
  const texto = (h, sel) => h.querySelector(sel)?.textContent.replace(/\s+/g, ' ').trim();

  beforeEach(() => {
    S.compromisos = [visa, marta];
    S.gastos = [];
    S.ingresos = [];
    S.config = {};
  });

  it('la recomendación: el título, lo que Finko recomienda con su porqué, qué cambia y el orden', () => {
    const h = pinta();
    expect(texto(h, '#plan-hoja-titulo')).toBe('Tu plan para salir de deudas');
    expect(texto(h, '.plan-hoja__chip')).toBe('Estimado con tus datos');
    expect(texto(h, '.plan-reco__eyebrow')).toBe('Finko te recomienda');
    expect(['Avalancha', 'Bola de nieve']).toContain(texto(h, '.plan-reco__nombre'));
    expect(texto(h, '.plan-reco__texto').length).toBeGreaterThan(20);
    expect(h.querySelectorAll('.plan-cambia__dato')).toHaveLength(3);
    expect(texto(h, '#plan-cambia-h')).toBe('Qué cambia si lo aplicas');
    const filas = [...h.querySelectorAll('.plan-orden__fila')];
    expect(filas).toHaveLength(2);
    expect(filas[0].querySelector('.plan-orden__num--primera')).not.toBeNull();
    // Sin extra, la primera "va primero"; las demás siguen con su cuota.
    expect(texto(filas[0], '.plan-orden__estado')).toBe('Va primero');
    expect(texto(filas[1], '.plan-orden__estado')).toBe('Sigue con su cuota');
    expect(texto(h, '.plan-hoja__aplicar')).toBe('Aplicar este plan');
    expect(h.querySelector('[data-action="plan-ver-comparar"]')).not.toBeNull();
    expect(h.querySelector('[data-action="plan-ver-como"]')).not.toBeNull();
    expect(texto(h, '.plan-hoja__nota')).toMatch(/Suponen que la tasa de cada deuda no cambia/);
  });

  it('la tasa y la entidad: "28 % E.A.", "2.1 % mensual" y "Sin interés"', () => {
    S.compromisos = [visa, marta, { ...libre, descripcion: 'Libre inversión Davivienda', tasa: 0.28 }];
    const subs = [...pinta().querySelectorAll('.plan-orden__sub')].map(e => e.textContent);
    expect(subs).toContain('2.1 % mensual');
    expect(subs).toContain('Sin interés');
    // El nombre ya dice la entidad: no se repite.
    expect(subs).toContain('28 % E.A.');
  });

  it('con un extra elegido: "Aquí va el extra" y las tres cifras lo dicen', () => {
    const h = pinta(ui({ extraMensual: 150_000, extraElegido: true }));
    expect(texto(h, '.plan-orden__estado--primera')).toBe('Aquí va el extra');
    const datos = [...h.querySelectorAll('.plan-cambia__dato')].map(e => e.textContent.replace(/\s+/g, ' ').trim());
    expect(datos[0]).toMatch(/antes de lo previsto/);
    expect(datos[1]).toMatch(/menos en intereses en todo el plan$/);
    expect(datos[2]).toBe(`${f(150_000)} extra cada mes a ${h.querySelector('.plan-orden__nombre').textContent}`);
  });

  it('la elección del usuario distinta de la recomendada dice "Tu elección"', () => {
    const rec = texto(pinta(), '.plan-reco__nombre');
    const otra = rec === 'Avalancha' ? 'bolaNieve' : 'avalancha';
    const h = pinta(ui({ estrategia: otra }));
    expect(texto(h, '.plan-reco__eyebrow')).toBe('Tu elección');
    expect(texto(h, '.plan-reco__nombre')).toBe(otra === 'avalancha' ? 'Avalancha' : 'Bola de nieve');
  });

  it('una deuda sin tasa va al final de "El orden", fuera del plan, y no entra en las cuentas', () => {
    S.compromisos = [visa, marta, libre, { ...libre, id: 'd9', descripcion: 'Crédito sin tasa', tasa: null }];
    const h = pinta();
    const ultima = [...h.querySelectorAll('.plan-orden__fila')].at(-1);
    expect(ultima.classList.contains('plan-orden__fila--fuera')).toBe(true);
    expect(texto(ultima, '.plan-orden__nombre')).toBe('Crédito sin tasa');
    expect(texto(ultima, '.plan-orden__sub')).toBe('Falta la tasa');
    expect(texto(ultima, '.plan-orden__estado')).toBe('Fuera del plan');
  });

  it('con una sola deuda completa y otra sin tasa: completar los datos, sin cifras ni "Aplicar"', () => {
    S.compromisos = [visa, { ...visa, id: 'd9', descripcion: 'Crédito sin tasa', tasa: null }];
    const h = pinta();
    expect(texto(h, '.plan-reco__nombre')).toBe('Completa los datos de tus deudas');
    expect(h.querySelector('.plan-cambia')).toBeNull();
    expect(h.querySelector('.plan-hoja__aplicar')).toBeNull();
    // Comparar y cómo funciona no se abren sin plan: queda la recomendación.
    expect(texto(pinta(ui({ vistaPlan: 'comparar' })), '#plan-hoja-titulo')).toBe('Tu plan para salir de deudas');
  });

  it('si una deuda crece, la recomendación es frenarla y el extra mínimo ya viene puesto', () => {
    S.compromisos = [
      { ...visa, saldoTotal: 7_000_000, cuotaMensual: 100_000, tasa: 0.03 },
      { ...libre, saldoTotal: 850_000, cuotaMensual: 100_000 },
    ];
    const h = pinta();
    expect(h.querySelector('.plan-reco__nombre .icon use').getAttribute('href')).toBe('#i-alert');
    expect(texto(h, '.plan-reco__nombre')).toMatch(/^Paga \$[\d.]+ más al mes$/);
    expect(texto(h, '.plan-orden__estado--primera')).toBe('Aquí va el extra');
  });

  it('comparar: los chips del extra, las formas de pagar y "Aplicar" con el nombre de la elegida', () => {
    S.compromisos = [visa, marta, libre];
    const h = pinta(ui({ vistaPlan: 'comparar', extraMensual: 150_000, extraElegido: true }));
    expect(texto(h, '#plan-hoja-titulo')).toBe('Compara formas de pagar');
    expect(h.querySelector('[data-action="plan-volver"]')).not.toBeNull();
    const chips = [...h.querySelectorAll('.plan-cmp__chip')];
    expect(chips.map(c => c.dataset.monto)).toEqual(['0', '100000', '150000', '250000', 'otro']);
    expect(chips.find(c => c.getAttribute('aria-pressed') === 'true').dataset.monto).toBe('150000');
    const nombres = [...h.querySelectorAll('.plan-cmp__nombre')].map(e => e.textContent);
    expect(nombres).toEqual(['Avalancha', 'Bola de nieve', 'Unificar deudas', 'Seguir como vas']);
    expect(h.querySelectorAll('.plan-cmp__badge')).toHaveLength(1);
    const activa = h.querySelector('.plan-cmp__opcion--activa');
    expect(activa.getAttribute('aria-pressed')).toBe('true');
    expect(texto(h, '.plan-hoja__aplicar')).toBe(`Aplicar ${activa.querySelector('.plan-cmp__nombre').textContent}`);
    expect(texto(h, '.plan-cmp__opcion--fija')).toMatch(/Terminas [a-z]{3} \d{4}/);
  });

  it('comparar: "Unificar" no aparece si solo una deuda cobra interés (la tía Marta no)', () => {
    const nombres = [...pinta(ui({ vistaPlan: 'comparar' })).querySelectorAll('.plan-cmp__nombre')].map(e => e.textContent);
    expect(nombres).not.toContain('Unificar deudas');
  });

  it('comparar: "Otro" abre el monto con lo escrito', () => {
    const h = pinta(ui({ vistaPlan: 'comparar', extraMensual: 70_000, extraElegido: true }));
    expect(h.querySelector('[data-monto="otro"]').getAttribute('aria-pressed')).toBe('true');
    expect(h.querySelector('#estrategia-extra').value).toBe('70.000');
  });

  it('cómo funciona: una barra por deuda con el plan y como vas hoy, y lo que haces tú', () => {
    S.compromisos = [visa, marta, libre];
    const h = pinta(ui({ vistaPlan: 'como', extraMensual: 150_000, extraElegido: true }));
    expect(texto(h, '.plan-hoja__subtitulo')).toBe('Cómo funciona, mes a mes');
    const filas = [...h.querySelectorAll('.plan-como__fila')];
    expect(filas).toHaveLength(3);
    expect(filas.every(f => f.querySelector('.plan-como__plan') && f.querySelector('.plan-como__hoy'))).toBe(true);
    expect(filas[0].querySelector('.plan-como__pista').getAttribute('aria-label')).toMatch(/con el plan la terminas hacia/);
    expect(h.querySelectorAll('.plan-como__eje > span')).toHaveLength(7);
    const pasos = [...h.querySelectorAll('.plan-como__pasos > li')].map(e => e.textContent.replace(/\s+/g, ' ').trim());
    expect(pasos[0]).toMatch(/Sigue pagando las cuotas de siempre/);
    expect(pasos[1]).toMatch(new RegExp(`Pon ${f(150_000).replace('$', '\\$').replace('.', '\\.')} más en .+ cada mes\\.`));
  });

  it('eleccionDelPlan: sin elegir, el extra es el mínimo que frena; elegido, el elegido (aunque sea 0)', () => {
    S.compromisos = [
      { ...visa, saldoTotal: 7_000_000, cuotaMensual: 100_000, tasa: 0.03 },
      { ...libre, saldoTotal: 850_000, cuotaMensual: 100_000 },
    ];
    const a = analisisDelPlan();
    expect(eleccionDelPlan(a, ui()).extra).toBe(a.principal.extraMinimo);
    expect(eleccionDelPlan(a, ui({ extraMensual: 0, extraElegido: true })).extra).toBe(0);
    expect(eleccionDelPlan(a, ui({ estrategia: 'bolaNieve' })).estrategia).toBe('bolaNieve');
  });
});

describe('repartirExtraEnCuotas: el remanente según el orden (GAS.15a)', () => {
  const deudas = [
    { id: 'a', descripcion: 'Cara', saldo: 3_000_000, tasaEA: 0.3, cuota: 200_000 },
    { id: 'b', descripcion: 'Chica', saldo: 400_000, tasaEA: 0.1, cuota: 100_000 },
  ];
  it('Avalancha a la de mayor tasa; Bola de nieve a la más pequeña', () => {
    expect(repartirExtraEnCuotas(deudas, 50_000).incrementos.map(i => i.id)).toEqual(['a']);
    expect(repartirExtraEnCuotas(deudas, 50_000, 'bolaNieve').incrementos.map(i => i.id)).toEqual(['b']);
  });
});

// ── HF.2a: el abono abre en la cuenta del último abono ───────────

describe('renderFormAbono() - la cuenta habitual (HF.2a)', () => {
  const deuda = { id: 'd1', descripcion: 'Tarjeta', tipo: 'deuda-entidad', saldoTotal: 2_000_000, cuotaMensual: 200_000, activo: true };
  const cuenta = (id, nombre, saldo) => ({ id, nombre, saldo, banco: 'Nequi', tipo: 'Ahorros', activa: true });
  const marcada = (html) => /value="([^"]+)"\s*checked/.exec(html)?.[1] ?? null;

  beforeEach(() => {
    S.cuentas = [cuenta('grande', 'Bancolombia', 5_000_000), cuenta('chica', 'Nequi', 300_000)];
    S.gastos = [];
  });

  it('el segundo abono abre con la cuenta del primero, aunque otra tenga más saldo', () => {
    S.gastos = [{ id: 'g1', compromisoId: 'd1', cuentaId: 'chica', fecha: '2026-10-05', monto: 200_000 }];
    expect(marcada(renderFormAbono(deuda))).toBe('chica');
  });

  it('sin abonos previos, la de mayor saldo, como antes', () => {
    expect(marcada(renderFormAbono(deuda))).toBe('grande');
  });
});


// ── PAG.1 (ADR 175): a dónde se paga ──────────────────────────────

describe('datosPago (PAG.1, ADR 175 D1 y D4)', () => {
  const fijoBase = { tipo: 'fijo', descripcion: '', categoria: 'Arriendo', monto: '1200000', frecuencia: 'Mensual', diaPago: '5' };

  it('se guarda limpio y solo con lo escrito; sin llave, número ni referencia es null', () => {
    expect(normalizarDatosPago({})).toBeNull();
    expect(normalizarDatosPago({ pagoTitular: 'Martha' })).toBeNull();
    expect(normalizarDatosPago({ pagoTitular: ' Martha Gómez ', pagoLlaveTipo: 'Celular', pagoLlaveValor: '300 123 4567' }))
      .toEqual({ titular: 'Martha Gómez', llave: { tipo: 'Celular', valor: '3001234567' } });
    expect(normalizarDatosPago({ pagoEntidad: 'Bancolombia', pagoNumeroCuenta: ' 123 ', pagoReferencia: 'C-99' }))
      .toEqual({ entidad: 'Bancolombia', numeroCuenta: '123', referencia: 'C-99' });
    // La entidad acompaña al número: sola no se guarda.
    expect(normalizarDatosPago({ pagoEntidad: 'Bancolombia', pagoReferencia: 'C-99' })).toEqual({ referencia: 'C-99' });
  });

  it('pide un dato para pagar, revisa la llave y rechaza tarjetas, salvo en la referencia', () => {
    expect(erroresDatosPago({})).toEqual([]);
    expect(erroresDatosPago({ pagoTitular: 'Martha' })).toEqual(['Para pagar: escribe la llave, el número de cuenta o la referencia.']);
    expect(erroresDatosPago({ pagoLlaveTipo: 'Celular', pagoLlaveValor: '123' })[0]).toMatch(/^Para pagar: el celular lleva 10 dígitos/);
    expect(erroresDatosPago({ pagoLlaveTipo: 'Otro', pagoLlaveValor: '4111111111111111' })).toEqual(['Esa llave parece el número de una tarjeta. Finko no la guarda.']);
    expect(erroresDatosPago({ pagoNumeroCuenta: '4111 1111 1111 1111' })).toEqual(['Eso parece el número de una tarjeta. Finko no lo guarda.']);
    expect(erroresDatosPago({ pagoReferencia: '4111111111111111' })).toEqual([]);
  });

  it('el fijo y la deuda con una persona lo guardan; la deuda con una entidad no', () => {
    const datos = { ...fijoBase, pagoLlaveTipo: 'Celular', pagoLlaveValor: '3001234567' };
    expect(validarCompromiso(datos)).toEqual([]);
    expect(normalizarCompromiso(datos).datosPago).toEqual({ llave: { tipo: 'Celular', valor: '3001234567' } });
    expect(validarCompromiso({ ...fijoBase, pagoLlaveTipo: 'Correo', pagoLlaveValor: 'mal' })).toHaveLength(1);
    const entidad = normalizarCompromiso({ tipo: 'deuda-entidad', descripcion: 'Visa', saldoTotal: '100', cuotaMensual: '10', frecuencia: 'Mensual', diaPago: '5', pagoReferencia: 'X' });
    expect(entidad.datosPago).toBeNull();
    expect(normalizarCompromiso({ ...fijoBase }).datosPago).toBeNull();
  });

  it('el formulario de la deuda con una persona lo ofrece; el de una entidad no', () => {
    expect(renderFormDeuda('deuda-personal')).toContain('data-opcional="Para pagar"');
    expect(renderFormDeuda('deuda-entidad')).not.toContain('data-opcional="Para pagar"');
    const conDato = document.createElement('div');
    conDato.innerHTML = renderFormDeuda('deuda-personal', { id: 'd1', tipo: 'deuda-personal', descripcion: 'Tía', saldoTotal: 100, frecuencia: 'Mensual', diaPago: 5,
      datosPago: { titular: 'Rosa', llave: { tipo: 'Correo', valor: 'rosa@correo.com' } } });
    expect(conDato.querySelector('[name="pagoTitular"]').value).toBe('Rosa');
    expect(conDato.querySelector('[name="pagoLlaveTipo"]:checked').value).toBe('Correo');
    expect(conDato.querySelector('[name="pagoLlaveValor"]').value).toBe('rosa@correo.com');
  });

  it('"Para pagar" en la ficha: cada dato con Copiar, el número enmascarado y sin el valor en el HTML', () => {
    S.gastos = [];
    S.config = { ...(S.config ?? {}), ocultarSaldo: false };
    const c = { id: 'f1', tipo: 'fijo', descripcion: 'Arriendo', categoria: 'Arriendo', monto: 1_200_000, frecuencia: 'Mensual', diaPago: 5, activo: true,
      datosPago: { titular: 'Martha Gómez', llave: { tipo: 'Celular', valor: '3001234567' }, entidad: 'Bancolombia', numeroCuenta: '0123456789' } };
    const div = document.createElement('div');
    div.innerHTML = htmlDetalleCompromiso(c, { prefijoMes: '2026-11', monto: 1_200_000 });
    // GAS.13c (ADR 188 D3): el fijo nombra el dato de su tipo, nunca "Para
    // pagar". GAS.15g (ADR 194 D3): cada dato es una fila del papel con su Copiar.
    const filas = [...div.querySelectorAll('.ficha-fijo__fila[data-paso="Para pagar"]')];
    expect(filas.map(f => f.querySelector('.ficha-fijo__k').textContent)).toEqual(['A quién le pagas', 'Llave · Celular', 'Cuenta · Bancolombia']);
    expect(filas.map(f => f.querySelector('.ficha-fijo__v').textContent.trim())).toEqual(['Martha Gómez', '300 123 4567', '•••• 6789']);
    expect([...div.querySelectorAll('.ficha-fijo__copiar')].map(b => b.getAttribute('aria-label')))
      .toEqual(['Copiar la llave de Martha Gómez', 'Copiar el número de cuenta de Martha Gómez']);
    expect(div.innerHTML).not.toContain('0123456789');
  });
});

describe('GAS.13c (ADR 188 D3): el dato para pagar de cada tipo de fijo', () => {
  it('cada tipo dice el dato de su factura; lo que se cobra solo pide la cuenta; lo demás es "Dato para pagar"', () => {
    expect(datoPagoDeFijo('Servicios públicos')).toEqual({ rotulo: 'Número de contrato', ayuda: 'Está en tu factura: 1029 3847' });
    expect(datoPagoDeFijo('Celular').rotulo).toBe('Número de la línea');
    expect(datoPagoDeFijo('Servicio doméstico').rotulo).toBe('A quién le pagas');
    expect(datoPagoDeFijo('Medicina prepagada').rotulo).toBe('Número de póliza');
    expect(datoPagoDeFijo('Impuestos').rotulo).toBe('Placa o ficha catastral');
    expect(datoPagoDeFijo('Streaming')).toMatchObject({ rotulo: 'Pago automático', cobra: true });
    expect(datoPagoDeFijo('Cuota de manejo')).toMatchObject({ rotulo: 'Pago automático', cobra: true });
    expect(datoPagoDeFijo('Otros')).toEqual({ rotulo: 'Dato para pagar', ayuda: 'Referencia, cuenta o lo que necesites' });
    expect(datoPagoDeFijo('Mi categoría')).toEqual(DATO_PAGO_FIJO_OTROS);
  });

  it('la ficha de un servicio con solo la referencia la nombra por su tipo', () => {
    S.gastos = [];
    const c = { id: 'f2', tipo: 'fijo', descripcion: 'EPM', categoria: 'Servicios públicos', monto: 185_000, frecuencia: 'Mensual', diaPago: 24, activo: true,
      datosPago: { referencia: '10293847' } };
    const div = document.createElement('div');
    div.innerHTML = htmlDetalleCompromiso(c, { prefijoMes: '2026-11', monto: 185_000 });
    expect(div.querySelector('.ficha-fijo__fila[data-paso="Para pagar"] .ficha-fijo__k').textContent).toBe('Número de contrato');
  });
});

describe('ADR 254: cada casilla dice para qué sirve', () => {
  it('D1: el catálogo da una frase corta a cada casilla opcional; el rótulo más propio manda', () => {
    expect(paraQueSirve('Pago automático')).toBe('Se descuenta solo de tu cuenta');
    expect(paraQueSirve('Número de contrato')).toBe('Lo tienes a mano cuando vayas a pagar');
    expect(paraQueSirve('Le cobras interés', 'Interés')).toBe('Si le cobras algo por prestarle');
    expect(paraQueSirve('No existe', 'Nota')).toBe('Algo que quieras recordar');
    expect(paraQueSirve('No existe')).toBe('');
  });

  it('D2: el fijo que se cobra solo usa el mismo pago automático, con su interruptor', () => {
    S.cuentas = [{ id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 500_000, activa: true }];
    const div = document.createElement('div');
    div.innerHTML = renderFormGastoFijo();
    const ranura = div.querySelector('#gfijo-ranura-debito');
    expect(ranura.dataset.opcional).toBe('Pago automático');
    expect(ranura.dataset.tituloOpcional).toBe('¿Se descuenta solo de tu cuenta?');
    expect(ranura.querySelector('.toggle-row__label').textContent).toBe('Activar pago automático');
    expect(ranura.querySelector('#grupo-gfijo-debito-cuenta').textContent).toContain('¿De qué cuenta se descuenta?');
  });

  it('D1: la ficha del fijo dice si el pago automático está activado y de dónde se descuenta', () => {
    S.gastos = [];
    S.cuentas = [{ id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 500_000, activa: true }];
    const base = { id: 'f9', tipo: 'fijo', descripcion: 'Netflix', categoria: 'Streaming', monto: 45_000, frecuencia: 'Mensual', diaPago: 5, activo: true };
    const fila = (c) => {
      const div = document.createElement('div');
      div.innerHTML = htmlDetalleCompromiso(c, { prefijoMes: '2026-11', monto: 45_000 });
      return div.querySelector('.ficha-fijo__fila[data-paso="Pago automático"]');
    };
    expect(fila(base).querySelector('.ficha-fijo__v').textContent).toBe('Desactivado. Actívalo si tu banco lo descuenta solo');
    expect(fila({ ...base, debitoAutomatico: true, cuentaDebitoId: 'c1' }).querySelector('.ficha-fijo__v').textContent.trim()).toBe('Se descuenta de Nequi');
  });
});

describe('GAS.14a (ADR 189 D1): la tasa de una deuda no se divide al editarla', () => {
  it('el formulario de edición la muestra en porcentaje y guardar la deja igual', () => {
    const guardada = normalizarCompromiso({ tipo: 'deuda-entidad', descripcion: 'Visa', categoria: 'Tarjeta de crédito', saldoTotal: '1000000', cuotaMensual: '100000', tasa: '28.5', tasaUnidad: 'EA', frecuencia: 'Mensual', diaPago: '5' });
    expect(guardada.tasa).toBeCloseTo(0.285, 10);
    const div = document.createElement('div');
    div.innerHTML = renderFormDeuda('deuda-entidad', { ...guardada, id: 'x' });
    const campo = div.querySelector('#comp-tasa').value;
    expect(campo).toBe('28.5');
    expect(normalizarCompromiso({ ...guardada, tasa: campo, tasaUnidad: 'EA' }).tasa).toBeCloseTo(0.285, 10);
  });

  it('el abono lleva la tasa en porcentaje para su vista del interés', () => {
    S.cuentas = [{ id: 'c', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 500_000, activa: true }];
    const html = renderFormAbono({ id: 'd', tipo: 'deuda-entidad', descripcion: 'Crédito', saldoTotal: 1_000_000, cuotaMensual: 100_000, tasa: 0.285, tasaUnidad: 'EA', activo: true });
    expect(html).toContain('data-tasa="28.5"');
  });
});

describe('GAS.14d (ADR 189 D4): la deuda con una persona pregunta solo lo necesario', () => {
  it('no vuelve a preguntar con quién: pregunta la relación y el nombre; el titular de "Para pagar" no se pide', () => {
    const div = document.createElement('div');
    div.innerHTML = renderFormDeuda('deuda-personal');
    const preguntas = [...div.querySelectorAll('[data-pregunta]')].map(b => b.dataset.pregunta);
    // GAS.15b (ADR 191): el nombre y la relación van juntos en "Quién".
    expect(preguntas).toContain('¿A quién le debes?');
    expect(preguntas).not.toContain('¿Con quién es la deuda?');
    expect(div.querySelector('#comp-pago-titular').closest('.form-group').hidden).toBe(true);
    // La de entidad se nombra con lo elegido: no pregunta el nombre.
    div.innerHTML = renderFormDeuda('deuda-entidad');
    expect([...div.querySelectorAll('[data-pregunta]')].map(b => b.dataset.pregunta)).not.toContain('¿Cómo la reconoces?');
  });

  it('sin cuota, el día de pago es opcional y se guarda sin día', () => {
    const datos = { tipo: 'deuda-personal', descripcion: 'Mamá', categoria: 'Familiar', saldoTotal: '300000', cuotaMensual: '', diaPago: '', frecuencia: 'Mensual' };
    expect(validarCompromiso(datos)).toEqual([]);
    expect(normalizarCompromiso(datos).diaPago).toBeNull();
    // Con cuota, el día sigue siendo obligatorio.
    expect(validarCompromiso({ ...datos, cuotaMensual: '50000' })).toContain('Elige un día del 1 al 31.');
  });
});

// ── GAS.15b (ADR 191): las deudas del lienzo, página 7 ──────────

describe('renderFormDeuda() - los pasos del lienzo (GAS.15b, ADR 191)', () => {
  const pinta = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; };
  beforeEach(() => { S.cuentas = []; });

  // DEU.2 (ADR 208 D2 y D3): papel y teclado. Cada dato es una pregunta: la
  // entidad (con "Otra" como su teja número doce), cuál si es otra (se
  // escribe en el papel), qué crédito es, cuánto debes, la cuota y su día.
  it('con una entidad: el papel y una pregunta por dato', () => {
    const form = pinta(renderFormDeuda('deuda-entidad', null, { sinTarjeta: true, conTipo: true }));
    expect('papel' in form.dataset).toBe(true);
    expect(form.dataset.pasos).toBeUndefined();
    expect([...form.querySelectorAll('[data-pregunta]')].map(b => b.dataset.preguntaId)).toEqual(['entidad', 'otra', 'credito', 'saldo', 'cuota', 'dia']);
    const entidad = form.querySelector('[data-pregunta-id="entidad"]');
    expect(entidad.dataset.pregunta).toBe('¿Con qué entidad es?');
    expect([...entidad.querySelectorAll('.deuda-entidad__n')].map(n => n.textContent))
      .toEqual(['Bancolombia', 'Davivienda', 'BBVA', 'Bogotá', 'Popular', 'Colpatria', 'Occidente', 'AV Villas', 'Nubank', 'Lulo Bank', 'Daviplata', 'Otra']);
    expect([...entidad.querySelectorAll('input[name="entidad"]')].map(i => i.value)).toEqual([...ENTIDADES_DEUDA.map(([id]) => id), 'otra']);
    expect(entidad.querySelector('.deuda-entidad__pista').textContent).toBe('En «Otra»: cooperativas, almacenes, apps y fondos.');
    // "Otra" pregunta cuál, y se escribe en el papel.
    const otra = form.querySelector('[data-pregunta-id="otra"]');
    expect(otra.dataset.pregunta).toBe('¿Cuál entidad?');
    expect('papelEscribe' in otra.dataset).toBe(true);
    expect(otra.hidden).toBe(true);
    const credito = form.querySelector('[data-pregunta-id="credito"]');
    expect(credito.dataset.pregunta).toBe('¿Qué crédito es?');
    expect([...credito.querySelectorAll('.chip-cat__label')].map(l => l.textContent))
      .toEqual(['Libre inversión', 'Vivienda', 'Vehículo', 'Estudio', 'Compra a cuotas', 'Negocio', 'Otro']);
    expect(credito.querySelector('.deuda-sin-tarjeta').textContent.replace(/\s+/g, ' ').trim()).toBe('¿Es una tarjeta de crédito? Agrégala en Mis cuentas');
    // Las dos ayudas: lo que falta y la ⓘ de la tasa.
    expect(form.querySelector('[data-pregunta-id="saldo"]').dataset.ayuda).toBe('Lo que te falta, no lo que te prestaron.');
    expect(form.querySelector('[data-pregunta-id="cuota"]').dataset.ayuda).toBeUndefined();
    expect(form.querySelector('[data-pregunta-id="cuota"] #comp-cuota')).not.toBeNull();
    const dia = form.querySelector('[data-pregunta-id="dia"]');
    expect(dia.dataset.pregunta).toBe('¿Qué día pagas la cuota?');
    expect(dia.dataset.control).toBe('dia');
    // El nombre no se pregunta: sale de lo elegido.
    expect(form.querySelector('#comp-descripcion').type).toBe('hidden');
    // Lo opcional al final del papel; la tasa, sugerida.
    expect(form.dataset.resumenOpcionales.split('|')).toEqual(['Tasa de interés', 'Cuotas que faltan', 'Cupo de la tarjeta', 'Frecuencia', 'Pago automático', 'Recibí este dinero', 'Nota', 'Ícono']);
    expect('papelSugerida' in form.querySelector('#grupo-comp-tasa').dataset).toBe(true);
    // El papel: oculto hasta que el teléfono lo arma, con sus renglones.
    const papel = form.querySelector('[data-papel-hoja]');
    expect(papel.hidden).toBe(true);
    expect([...papel.querySelectorAll('[data-papel-de]')].map(l => l.dataset.papelDe)).toEqual(['entidad', 'credito', 'saldo', 'cuota dia']);
    expect(papel.querySelector('[data-papel-ranura="otra"]')).not.toBeNull();
    expect(papel.querySelector('.factura__tipo').textContent).toBe('Deuda');
  });

  // DEU.2 (ADR 208 D5 y D6).
  it('con una persona: el nombre en el papel, quién es, cuánto y cómo le vas a pagar', () => {
    const form = pinta(renderFormDeuda('deuda-personal', null, { conTipo: true }));
    expect(form.dataset.facturaTipo).toBe('Deuda personal');
    expect([...form.querySelectorAll('[data-pregunta]')].map(b => b.dataset.preguntaId)).toEqual(['nombre', 'relacion', 'saldo', 'como', 'cuota', 'dia', 'fecha']);
    const relacion = form.querySelector('[data-pregunta-id="relacion"]');
    expect(relacion.dataset.pregunta).toBe('¿Quién es para ti?');
    expect([...relacion.querySelectorAll('.chip-cat__label')].map(l => l.textContent))
      .toEqual(['Familiar', 'Amigo', 'Vecino', 'Jefe o empresa', 'Prestamista', 'La tienda (fiado)', 'Otro']);
    expect(form.querySelector('[data-pregunta-id="saldo"]').dataset.pregunta).toBe('¿Cuánto le debes?');
    expect(form.querySelector('[data-pregunta-id="saldo"]').dataset.ayuda).toBe('Lo que te falta, no lo que te prestó.');
    const como = form.querySelector('[data-pregunta-id="como"]');
    expect(como.dataset.pregunta).toBe('¿Cómo le vas a pagar?');
    expect([...como.querySelectorAll('input[name="formaPago"]')].map(i => i.value)).toEqual(['cuota', 'fecha', 'cuando']);
    expect([...como.querySelectorAll('.deuda-forma__t')].map(t => t.textContent)).toEqual(['Una cuota cada mes', 'Todo en una fecha', 'Cuando pueda']);
    // Lo de cada forma es su pregunta, oculta hasta elegirla.
    expect(form.querySelector('[data-pregunta-id="cuota"]').hidden).toBe(true);
    expect(form.querySelector('[data-pregunta-id="dia"]').hidden).toBe(true);
    const fecha = form.querySelector('[data-pregunta-id="fecha"]');
    expect(fecha.hidden).toBe(true);
    expect('elige' in fecha.dataset).toBe(true);
    expect(fecha.querySelector('[data-calendario-finko]#comp-calendario')).not.toBeNull();
    expect(form.dataset.resumenOpcionales.split('|')).toEqual(['Te prestó el', 'Te cobra interés', 'Para pagar', 'Frecuencia', 'Pago automático', 'Recibí este dinero', 'Nota', 'Ícono']);
    expect('resumenFila' in form.querySelector('[data-opcional="Te prestó el"]').dataset).toBe(true);
    expect(form.querySelector('#comp-fecha-prestamo').value).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    // Sin débito automático: es de los bancos.
    expect(form.querySelector('[data-opcional="Pago automático"]')).toBeNull();
    expect(form.querySelector('#comp-cobra-interes-ayuda').hidden).toBe(true);
    const papel = form.querySelector('[data-papel-hoja]');
    expect([...papel.querySelectorAll('[data-papel-de]')].map(l => l.dataset.papelDe)).toEqual(['nombre', 'relacion', 'saldo', 'como cuota dia fecha']);
    expect(papel.querySelector('.factura__tipo').textContent).toBe('Deuda personal');
  });

  it('"¿Con quién es?" solo cuando no se sabe: desde "Agregar deuda con una entidad" no se vuelve a preguntar', () => {
    const sinSaber = pinta(renderFormDeuda('deuda-entidad', null, { sinTarjeta: true }));
    expect(sinSaber.querySelector('.deuda-con[data-pregunta="¿Con quién es?"]')).not.toBeNull();
    expect(sinSaber.querySelector('.deuda-con__tarjeta').textContent).toMatch(/¿Es una tarjeta de crédito\? Se agrega en Mis cuentas/);
    const conTipo = pinta(renderFormDeuda('deuda-entidad', null, { sinTarjeta: true, conTipo: true }));
    expect(conTipo.querySelector('.deuda-con')).toBeNull();
    expect(conTipo.querySelector('[data-pregunta]').dataset.preguntaId).toBe('entidad');
  });

  it('DEU.2 (ADR 208 D4): lo que dice cada renglón del papel', () => {
    expect(htmlRenglonPapel('Tipo de crédito', '')).toBe('<span class="papel__k">Tipo de crédito</span><span class="papel__puntos" aria-hidden="true"></span>');
    expect(htmlRenglonPapel('Entidad', 'Davivienda')).toBe('<span class="papel__v">Davivienda</span>');
    // La teja: el logo, las iniciales de otra entidad o de la persona, o el punteado.
    expect(htmlTejaPapelDeuda({ tipo: 'deuda-entidad', entidad: 'Davivienda' })).toContain('bank-avatar');
    expect(htmlTejaPapelDeuda({ tipo: 'deuda-entidad', entidad: 'Cooperativa Confiar' })).toBe('<span class="papel__teja papel__teja--otra">CC</span>');
    expect(htmlTejaPapelDeuda({ tipo: 'deuda-entidad' })).toBe('<span class="papel__teja papel__teja--otra papel__teja--vacia"></span>');
    expect(htmlTejaPapelDeuda({ tipo: 'deuda-personal', nombre: 'Juan Diego' })).toBe('<span class="papel__teja papel__teja--persona">JD</span>');
    // La cifra con su lectura, o el "$" punteado.
    const cifra = htmlCifraPapel('Debes hoy', 6_000_000);
    expect(cifra).toContain('>$6.000.000<');
    expect(cifra).toContain('>seis millones de pesos<');
    expect(htmlCifraPapel('Le debes', 0)).toContain('papel__monto--vacio');
  });

  it('GAS.20b (ADR 209 D7): la cifra del fijo con "cada mes" y su cursor', () => {
    const cifra = htmlCifraPapel('Pagas', 85_000, { caret: 'monto', sufijo: 'cada mes' });
    expect(cifra).toContain('<span class="papel__monto-fila"><span class="papel__monto" data-papel-caret-de="monto">$85.000</span><span class="papel__sufijo">cada mes</span></span>');
    expect(cifra).toContain('>ochenta y cinco mil pesos<');
    // Sin sufijo, como la de la deuda.
    expect(htmlCifraPapel('Debes hoy', 1_000)).not.toContain('papel__monto-fila');
  });

  it('GAS.20b (ADR 209 D7): "Se paga" con el próximo pago; sin el día, el hueco', () => {
    const txt = (html) => html.replace(/<span class="papel__hueco"[^>]*><\/span>/g, '___').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    expect(txt(htmlSePagaPapel({ frecuencia: 'Mensual', dia: 15, proximo: '2026-12-15', hoyIso: '2026-12-01' })))
      .toBe('Se paga El 15 de cada mes El próximo, el 15 de diciembre');
    expect(htmlSePagaPapel({ frecuencia: 'Mensual', dia: 15, proximo: '2026-12-15' })).toContain('papel__chev');
    expect(txt(htmlSePagaPapel({ frecuencia: 'Mensual' }))).toBe('Se paga El ___ de cada mes');
    expect(htmlSePagaPapel({ frecuencia: 'Mensual' })).not.toContain('papel__chev');
    expect(txt(htmlSePagaPapel({ frecuencia: 'Bimestral' }))).toBe('Se paga El ___ cada dos meses');
    expect(txt(htmlSePagaPapel({ frecuencia: 'Semanal' }))).toBe('Se paga Cada semana');
    expect(txt(htmlSePagaPapel({ frecuencia: 'Única vez', proximo: '2027-01-10', hoyIso: '2026-12-01' }))).toBe('Se paga El 10 ene');
  });

  it('DEU.2 (ADR 208 D4 y D7): el renglón de cómo se paga, con lo que falta punteado', () => {
    const txt = (html) => html.replace(/<span class="papel__hueco"[^>]*><\/span>/g, '___').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    expect(txt(htmlPagoPapel({}))).toBe('Cuota y día');
    expect(txt(htmlPagoPapel({ cuota: 400_000 }))).toBe('Cuota$400.000 el ___ de cada mes');
    expect(txt(htmlPagoPapel({ cuota: 400_000, dia: 28 }))).toBe('Cuota$400.000 el 28 de cada mes');
    expect(txt(htmlPagoPapel({ cuota: 400_000, dia: 31 }))).toBe('Cuota$400.000 el último día de cada mes');
    expect(htmlPagoPapel({ cuota: 400_000, dia: 28 })).toContain('papel__chev');
    expect(htmlPagoPapel({ cuota: 400_000 })).not.toContain('papel__chev');
    expect(txt(htmlPagoPapel({ le: true, forma: '' }))).toBe('Cómo le pagas');
    expect(txt(htmlPagoPapel({ le: true, forma: 'cuota' }))).toBe('Le pagas___ el ___ de cada mes');
    expect(txt(htmlPagoPapel({ le: true, forma: 'fecha' }))).toBe('Le pagasTodo el ___');
    expect(txt(htmlPagoPapel({ le: true, forma: 'fecha', fecha: '2026-12-15', hoyIso: '2026-11-30' }))).toBe('Le pagasTodo el martes 15 de diciembre');
    expect(txt(htmlPagoPapel({ le: true, forma: 'cuando' }))).toBe('Le pagasCuando pueda');
    expect(htmlPagoPapel({ le: true, forma: 'fecha', fecha: '2026-12-15' })).toContain('#i-agenda');
    expect(htmlPagoPapel({ le: true, forma: 'cuando' })).toContain('#i-clock');
  });
  it('al editar: la entidad y el tipo marcados; el nombre propio se conserva hasta cambiarlos', () => {
    const base = { id: 'd1', tipo: 'deuda-entidad', saldoTotal: 6_000_000, cuotaMensual: 400_000, diaPago: 28, frecuencia: 'Mensual', activo: true };
    let form = pinta(renderFormDeuda('deuda-entidad', { ...base, descripcion: 'Libre inversión Davivienda', categoria: 'Libre inversión' }));
    expect(form.querySelector('input[name="entidad"]:checked').value).toBe('Davivienda');
    expect('auto' in form.querySelector('#comp-descripcion').dataset).toBe(true);
    form = pinta(renderFormDeuda('deuda-entidad', { ...base, descripcion: 'Crédito del carro con papá', categoria: 'Vehículo' }));
    expect(form.querySelector('input[name="entidad"]:checked').value).toBe('otra');
    expect('auto' in form.querySelector('#comp-descripcion').dataset).toBe(false);
    expect(form.querySelector('#comp-descripcion').value).toBe('Crédito del carro con papá');
  });

  it('al editar una persona: "Cómo pagas" sale de lo guardado', () => {
    const base = { id: 'p1', tipo: 'deuda-personal', descripcion: 'Juan', categoria: 'Familiar', saldoTotal: 600_000, activo: true, frecuencia: 'Mensual' };
    expect(formaPagoDeDeuda({ ...base, cuotaMensual: 100_000, diaPago: 10 })).toBe('cuota');
    expect(formaPagoDeDeuda({ ...base, cuotaMensual: 600_000, frecuencia: 'Única vez', fechaInicio: '2026-12-15', diaPago: 15 })).toBe('fecha');
    expect(formaPagoDeDeuda({ ...base, cuotaMensual: 0, diaPago: null })).toBe('cuando');
    const form = pinta(renderFormDeuda('deuda-personal', { ...base, cuotaMensual: 100_000, diaPago: 10 }));
    expect(form.dataset.preguntasInicio).toBe('resumen');
    expect(form.querySelector('input[name="formaPago"]:checked').value).toBe('cuota');
    expect(form.querySelector('#comp-dia').value).toBe('10');
    expect(form.querySelector('[data-pregunta-id="cuota"]').hidden).toBe(false);
    expect(form.querySelector('[data-pregunta-id="dia"]').hidden).toBe(false);
    expect(form.querySelector('[data-pregunta-id="fecha"]').hidden).toBe(true);
  });
  it('DEU.1c (ADR 207 D10): una guardada con débito automático lo conserva para poder apagarlo', () => {
    S.cuentas = [{ id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 100_000, activa: true }];
    const base = { id: 'p1', tipo: 'deuda-personal', descripcion: 'Juan', categoria: 'Familiar', saldoTotal: 600_000, cuotaMensual: 100_000, diaPago: 10, activo: true, frecuencia: 'Mensual' };
    expect(pinta(renderFormDeuda('deuda-personal', { ...base, debitoAutomatico: true, cuentaDebitoId: 'c1' })).querySelector('[data-opcional="Pago automático"]')).not.toBeNull();
    expect(pinta(renderFormDeuda('deuda-personal', base)).querySelector('[data-opcional="Pago automático"]')).toBeNull();
  });

  it('DEU.1 (ADR 207 D5 y D9): la línea que confirma cómo se paga', () => {
    expect(htmlConfirmaPagoDeuda({ cuota: 400_000, dia: 28 })).toBe('Pagas <b>$400.000</b> el <b>28</b> de cada mes.');
    expect(htmlConfirmaPagoDeuda({ le: true, cuota: 100_000, dia: 31 })).toBe('Le pagas <b>$100.000</b> el <b>último día</b> de cada mes.');
    expect(htmlConfirmaPagoDeuda({ cuota: 400_000, dia: 0 })).toBe('');
    expect(htmlConfirmaPagoDeuda({ le: true, forma: 'fecha', fecha: '2026-12-15', hoyIso: '2026-11-30' })).toBe('Le pagas todo el <b>martes 15 de diciembre</b>.');
    expect(htmlConfirmaPagoDeuda({ le: true, forma: 'fecha', fecha: '2027-01-05', hoyIso: '2026-11-30' })).toBe('Le pagas todo el <b>martes 5 de enero de 2027</b>.');
    expect(htmlConfirmaPagoDeuda({ le: true, forma: 'fecha', fecha: '' })).toBe('');
    expect(htmlConfirmaPagoDeuda({ le: true, forma: 'cuando' })).toBe('Sin cuota ni fecha: abonas cuando puedas.');
  });

  it('DEU.1c (ADR 207 D10): "Te prestó el" con el mes entero y "Hoy" si es hoy', () => {
    expect(fechaLargaDeuda('2026-11-30', { hoyPrimero: true, hoyIso: '2026-11-30' })).toBe('Hoy, 30 de noviembre');
    expect(fechaLargaDeuda('2026-11-02', { hoyPrimero: true, hoyIso: '2026-11-30' })).toBe('2 de noviembre');
    expect(fechaLargaDeuda('2025-06-15', { hoyIso: '2026-11-30' })).toBe('15 de junio de 2025');
    expect(fechaLargaDeuda('no', {})).toBe('');
  });

  it('el nombre de la deuda con entidad y la cabecera de su factura', () => {
    expect(nombreDeudaEntidad('Libre inversión', 'Davivienda')).toBe('Libre inversión Davivienda');
    expect(nombreDeudaEntidad('Educativo', 'Bancolombia')).toBe('Estudio Bancolombia');
    expect(nombreDeudaEntidad('Otra', 'Confiar')).toBe('Crédito Confiar');
    expect(nombreDeudaEntidad('Tarjeta de crédito', 'Bancolombia')).toBe('Tarjeta Bancolombia');
    const entidad = htmlFacturaQuienDeuda({ tipo: 'deuda-entidad', categoria: 'Libre inversión', entidad: 'Davivienda' });
    expect(entidad).toContain('bank-avatar');
    expect(entidad).toContain('>Libre inversión<');
    expect(entidad).toContain('>Davivienda<');
    expect(htmlFacturaQuienDeuda({ tipo: 'deuda-personal', categoria: 'Fiado', nombre: 'Juan Diego' }))
      .toMatch(/>JD<.*>Juan Diego<.*>La tienda \(fiado\)</);
    expect(htmlFacturaQuienDeuda({ tipo: 'deuda-personal', nombre: '' })).toBe('');
  });
});

describe('datosDeFormaPago() y los campos nuevos (GAS.15b, ADR 191)', () => {
  const persona = { tipo: 'deuda-personal', descripcion: 'Juan', categoria: 'Familiar', saldoTotal: '600000', frecuencia: 'Mensual', fechaPrestamo: '2026-10-02' };

  it('una cuota cada mes: la cuota y el día, mensual', () => {
    const d = datosDeFormaPago({ ...persona, formaPago: 'cuota', cuotaMensual: '100000', diaPago: '10', fechaInicio: '2026-12-15' });
    expect(d).toMatchObject({ frecuencia: 'Mensual', cuotaMensual: '100000', diaPago: '10', fechaInicio: '' });
    expect(validarCompromiso(d)).toEqual([]);
    expect(normalizarCompromiso(d)).toMatchObject({ cuotaMensual: 100_000, diaPago: 10, frecuencia: 'Mensual', fechaInicio: null, fechaPrestamo: '2026-10-02', tasa: 0 });
  });

  it('todo en una fecha: la cuota es todo el saldo, "Única vez", y la fecha es su vencimiento', () => {
    const d = datosDeFormaPago({ ...persona, formaPago: 'fecha', fechaInicio: '2026-12-15' });
    expect(d).toMatchObject({ frecuencia: 'Única vez', cuotaMensual: '600000', diaPago: '15' });
    expect(normalizarCompromiso(d)).toMatchObject({ cuotaMensual: 600_000, diaPago: 15, frecuencia: 'Única vez', fechaInicio: '2026-12-15' });
    expect(validarCompromiso(datosDeFormaPago({ ...persona, formaPago: 'fecha', fechaInicio: '' }))).toContain('Elige la fecha en que le pagas todo.');
  });

  it('cuando pueda: sin cuota ni día', () => {
    const d = datosDeFormaPago({ ...persona, formaPago: 'cuando', cuotaMensual: '100000', diaPago: '10' });
    expect(validarCompromiso(d)).toEqual([]);
    expect(normalizarCompromiso(d)).toMatchObject({ cuotaMensual: 0, diaPago: null, frecuencia: 'Mensual' });
  });

  it('"Te cobra interés": sin marcar, la tasa queda en 0; marcado, la tasa mensual', () => {
    expect(normalizarCompromiso(datosDeFormaPago({ ...persona, formaPago: 'cuando', tasa: '10', tasaUnidad: 'mensual' })).tasa).toBe(0);
    expect(normalizarCompromiso(datosDeFormaPago({ ...persona, formaPago: 'cuando', cobraInteres: 'on', tasa: '10', tasaUnidad: 'mensual' })))
      .toMatchObject({ tasa: 0.1, tasaUnidad: 'mensual' });
  });

  it('con entidad: "Cuotas que faltan" opcional; sin entidad elegida, el error lo dice', () => {
    const entidad = { tipo: 'deuda-entidad', descripcion: 'Libre inversión Davivienda', categoria: 'Libre inversión', saldoTotal: '6000000', cuotaMensual: '400000', diaPago: '28', frecuencia: 'Mensual' };
    expect(datosDeFormaPago(entidad)).toBe(entidad);
    expect(normalizarCompromiso({ ...entidad, cuotasRestantes: '24' })).toMatchObject({ cuotasRestantes: 24, fechaPrestamo: null, fechaInicio: null });
    expect(normalizarCompromiso({ ...entidad, cuotasRestantes: '' }).cuotasRestantes).toBeNull();
    expect(validarCompromiso({ ...entidad, descripcion: '' })).toContain('Elige la entidad de la deuda.');
  });
});

// ── GAS.15c (ADR 191 D8): la lista de Deudas del lienzo ─────────

describe('la lista de Deudas del lienzo (GAS.15c, ADR 191 D8)', () => {
  const deuda = (o = {}) => ({ id: 'd1', tipo: 'deuda-entidad', descripcion: 'Libre inversión Davivienda', categoria: 'Libre inversión',
    saldoTotal: 6_000_000, cuotaMensual: 400_000, diaPago: 28, frecuencia: 'Mensual', tasa: 0.22, tasaUnidad: 'EA', activo: true, ...o });

  it('el título es lo que es y la entidad va debajo', () => {
    expect(tituloDeuda(deuda())).toBe('Libre inversión');
    expect(tituloDeuda(deuda({ descripcion: 'Tarjeta Bancolombia', categoria: 'Tarjeta de crédito' }))).toBe('Tarjeta de crédito');
    expect(tituloDeuda(deuda({ descripcion: 'Crédito del carro', categoria: 'Vehículo' }))).toBe('Crédito del carro');
    expect(tituloDeuda(deuda({ descripcion: 'Davivienda', categoria: 'Educativo' }))).toBe('Estudio');
    expect(tituloDeuda({ ...deuda(), tipo: 'deuda-personal', descripcion: 'Juan Diego' })).toBe('Juan Diego');
  });

  it('las filas (SIT.1b, ADR 202 D6): la entidad sola, "Cuota de $X el día 28", "te falta" bajo el saldo; "Pagar" aparte; "le debes" a una persona', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 10, 22, 10));
    const mm = window.matchMedia;
    window.matchMedia = (q) => ({ matches: q.includes('max-width'), media: q, addEventListener() {}, removeEventListener() {} });
    history.replaceState(null, '', '#deudas');
    try {
      document.body.innerHTML = '<section id="sec-compromisos" data-lente="deuda"><div id="lista-compromisos"></div></section>';
      setGrupoDeudas('entidad');
      S.gastos = [];
      S.compromisos = [deuda({ fechaCreacion: '2026-09-01' }),
        deuda({ id: 'tc', descripcion: 'Tarjeta Bancolombia', categoria: 'Tarjeta de crédito', saldoTotal: 1_450_000, cupoTotal: 3_000_000, cuotaMensual: 180_000, diaPago: 15, fechaCreacion: '2026-09-01' }),
        { id: 'p1', tipo: 'deuda-personal', descripcion: 'Juan Diego', categoria: 'Familiar', saldoTotal: 600_000, cuotaMensual: 100_000, diaPago: 10, frecuencia: 'Mensual', tasa: 0, activo: true, fechaCreacion: '2026-10-02' }];
      renderListaCompromisos();
      const filas = [...document.querySelectorAll('.deuda-inv__fila')];
      const libre = filas.find(f => f.dataset.id === 'd1');
      expect(libre.querySelector('.deuda-inv__nombre').textContent).toBe('Libre inversión');
      const meta = (el) => [...el.querySelectorAll('.deuda-inv__meta')].map(m => m.textContent);
      // SIT.2b (ADR 203 D6): sin la entidad (la dice el logo) ni el día (lo dice el estado).
      expect(meta(libre)).toEqual([`Cuota de ${f(400_000)}`]);
      expect(libre.querySelector('.deuda-inv__falta').textContent).toBe('te falta');
      expect(libre.querySelector('.deuda-inv__avance-texto')).toBeNull();
      expect(libre.querySelector('.deuda-inv__info').firstElementChild.classList.contains('fila__der')).toBe(true);
      const pagar = libre.querySelector('.deuda-inv__pagar');
      expect(pagar?.textContent).toBe('Pagar');
      expect(pagar.dataset.action).toBe('abrir-abono');
      expect(libre.querySelector('.deuda-inv__vencida-texto').textContent).toMatch(/^Cuota vencida hace \d+ días?$/);
      const tarjeta = filas.find(f => f.dataset.id === 'tc');
      expect(tarjeta.querySelector('.deuda-inv__falta').textContent).toBe('usado');
      expect(tarjeta.querySelector('.deuda-inv__avance-texto').textContent).toBe(`Cupo ${f(3_000_000)}`);
      expect([...document.querySelectorAll('.deudas-puerta__sub')].map(e => [...e.children].map(c => c.textContent))).toEqual([['2', f(7_450_000)], ['1', f(600_000)]]);
      setGrupoDeudas('persona');
      renderListaCompromisos();
      const juan = document.querySelector('.deuda-inv__fila[data-id="p1"]');
      expect(meta(juan)).toEqual([`Cuota de ${f(100_000)}`]);
      expect(juan.querySelector('.deuda-inv__falta').textContent).toBe('le debes');
      expect(juan.querySelector('.deuda-inv__avance')).toBeNull();
      expect(document.querySelector('.deudas-pista').textContent).toMatch(/¿Alguien te debe a ti\? Eso va en Me deben/);
    } finally {
      vi.useRealTimers();
      window.matchMedia = mm;
      history.replaceState(null, '', '#');
    }
  });
});

// ── GAS.15i (ADR 195 D5 y D6): "Se paga" y la cabecera de la factura ──

describe('textoSePagaFijo() y htmlFacturaQuienFijo() (GAS.15i, ADR 195 D6)', () => {
  it('dice cuándo se paga y el próximo, según cada cuánto', () => {
    expect(textoSePagaFijo('Mensual', 24, '2026-11-24')).toEqual({ valor: 'El 24 de cada mes', sub: 'próximo 24 nov' });
    expect(textoSePagaFijo('Mensual', 31, '2026-11-30')).toEqual({ valor: 'El último día de cada mes', sub: 'próximo 30 nov' });
    expect(textoSePagaFijo('Quincenal', 20, '2026-12-05')).toEqual({ valor: 'El 5 y el 20 de cada mes', sub: 'próximo 5 dic' });
    expect(textoSePagaFijo('Semanal', 28, '2026-11-28')).toEqual({ valor: 'Cada sábado', sub: 'próximo 28 nov' });
    expect(textoSePagaFijo('Diario', 22, '2026-11-22').valor).toBe('Todos los días');
    expect(textoSePagaFijo('Única vez', 10, '2026-12-10')).toEqual({ valor: 'El 10 dic', sub: 'una sola vez' });
    expect(textoSePagaFijo('Anual', 15, '2027-03-15')).toEqual({ valor: 'El 15 mar, cada año', sub: 'próximo 15 mar' });
    expect(textoSePagaFijo('Bimestral', 5, '').valor).toBe('El 5, cada dos meses');
    expect(textoSePagaFijo('Mensual', '', '')).toEqual({ valor: '', sub: '' });
  });

  it('la cabecera: el logo de la empresa, las iniciales del nombre escrito o el ícono de la categoría', () => {
    const pinta = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };
    const conMarca = pinta(htmlFacturaQuienFijo({ categoria: 'Servicios públicos', familia: 'casa', marca: { id: 'epm', nombre: 'EPM' } }));
    expect(conMarca.querySelector('.factura__quien-n').textContent).toBe('EPM');
    expect(conMarca.querySelector('.factura__quien-s').textContent).toBe('Servicios públicos');
    const escrito = pinta(htmlFacturaQuienFijo({ categoria: 'Servicios públicos', familia: 'casa', servicio: 'Agua del conjunto', iniciales: 'AC' }));
    expect(escrito.querySelector('.gfijo-servicio__iniciales').textContent).toBe('AC');
    expect(escrito.querySelector('.gfijo-servicio__iniciales').dataset.familia).toBe('casa');
    expect(escrito.querySelector('.factura__quien-n').textContent).toBe('Agua del conjunto');
    const solo = pinta(htmlFacturaQuienFijo({ categoria: 'Arriendo', familia: 'casa', simbolo: 'i-home' }));
    expect(solo.querySelector('.familia-ico use').getAttribute('href')).toBe('#i-home');
    expect(solo.querySelector('.factura__quien-s')).toBeNull();
    expect(htmlFacturaQuienFijo({})).toBe('');
  });
});

describe('GAS.20c (ADR 209 D9): abonar a una deuda en papel', () => {
  beforeEach(() => {
    S.cuentas = [{ id: 'c1', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 2_870_000, activa: true }];
    S.gastos = [];
  });

  it('el formulario pregunta cuánto, de qué cuenta y cuándo, con las fichas y el remate con la cifra', () => {
    const div = document.createElement('div');
    div.innerHTML = renderFormAbono({ id: 'd2', tipo: 'deuda-entidad', descripcion: 'Libre inversión Davivienda', categoria: 'Libre inversión', saldoTotal: 6_200_000, cuotaMensual: 410_000 });
    const form = div.querySelector('#form-abono');
    expect('papel' in form.dataset).toBe(true);
    expect(form.dataset.preguntas).toBe('Abonar a una deuda');
    expect('etapasMonto' in form.dataset).toBe(false);
    expect([...form.querySelectorAll('[data-pregunta]')].map(b => b.dataset.preguntaId)).toEqual(['monto', 'cuenta', 'fecha']);
    expect(JSON.parse(form.querySelector('[data-pregunta-id="monto"]').dataset.atajos)).toEqual([
      { t: 'La cuota', v: 410_000 }, { t: 'Toda la deuda', v: 6_200_000 },
    ]);
    expect(form.querySelector('#abono-monto').value).toBe('410.000');
    // La cuenta es su pregunta: la lista no se pliega.
    expect(form.querySelector('.cuenta-sel--plegable')).toBeNull();
    expect(form.querySelector('[data-abono-remate]').textContent).toBe('Abonar $410.000');
    const papel = form.querySelector('[data-papel-hoja]');
    expect(papel.querySelector('.factura__tipo').textContent).toBe('Abono');
    expect([...papel.querySelectorAll('[data-papel-de]')].map(l => [l.id, l.dataset.papelDe, 'papelResumen' in l.dataset])).toEqual([
      ['abono-papel-monto', 'monto', false], ['abono-papel-cuenta', 'cuenta', true], ['abono-papel-fecha', 'fecha', true],
    ]);
    expect(papel.querySelector('.papel__quien').textContent.replace(/\s+/g, ' ').trim()).toBe('Libre inversión Davivienda');
  });

  it('quién es la deuda: qué crédito y con quién, o la persona y quién es', () => {
    expect(quienPapelDeuda({ tipo: 'deuda-entidad', descripcion: 'Libre inversión Davivienda', categoria: 'Libre inversión' }))
      .toMatchObject({ nombre: 'Libre inversión', sub: 'Davivienda' });
    expect(quienPapelDeuda({ tipo: 'deuda-entidad', descripcion: 'Crédito del carro con papá', categoria: 'Vehículo' }))
      .toMatchObject({ nombre: 'Crédito del carro con papá', sub: 'Vehículo' });
    expect(quienPapelDeuda({ tipo: 'deuda-personal', descripcion: 'Andrés', categoria: 'Familiar' }))
      .toMatchObject({ nombre: 'Andrés', sub: 'Familiar' });
    expect(quienPapelDeuda({ tipo: 'deuda-entidad', descripcion: 'Libre inversión Davivienda', categoria: 'Libre inversión' }).teja).toContain('bank-avatar');
  });
});

describe('GAS.20f (ADR 209 D12): pagar varios en papel', () => {
  it('las filas en el papel, "Pagas en total", "Sale de" y el botón', () => {
    document.body.innerHTML = renderFormPagoLote([
      { id: 'a', descripcion: 'Arriendo', monto: 900_000, dia: 5, diasRestantes: -8 },
      { id: 'b', descripcion: 'Netflix', monto: 40_000, dia: 12, diasRestantes: -1 },
    ], null, { papel: true });
    const raiz = document.querySelector('.pago-papel.pago-papel--lote');
    expect(raiz.classList.contains('form-papel')).toBe(true);
    expect(raiz.dataset.papelColor).toBe('indigo');
    expect(raiz.querySelector('.papel .factura__tipo').textContent).toBe('Pagos');
    const filas = raiz.querySelectorAll('.papel .lote-lista--papel .lote-row');
    expect(filas).toHaveLength(2);
    expect([...raiz.querySelectorAll('.lote-row__check')].every(c => c.checked)).toBe(true);
    expect(raiz.querySelector('.papel [data-role="lote-cifra"]')).not.toBeNull();
    const sale = raiz.querySelector('.papel [data-role="lote-sale"]');
    expect(sale.dataset.action).toBe('compromisos-lote-cuenta');
    expect(sale.closest('[data-role="lote-sale-caja"]').hidden).toBe(true);
    const pagar = raiz.querySelector('.papel-teclado .lote-pie__pagar');
    expect(pagar.dataset.action).toBe('compromisos-confirmar-lote');
    expect(pagar.querySelector('[data-role="lote-cta-texto"]')).not.toBeNull();
    // Sin el pie de escritorio.
    expect(document.querySelector('.lote-pie-caja')).toBeNull();
  });
});

describe('avanceDeDeuda() - lo pagado de una deuda (2026-12-16)', () => {
  const base = { id: 'd1', tipo: 'deuda-entidad', saldoTotal: 6_000_000, cuotaMensual: 1_000_000, tasa: 0, tasaUnidad: 'EA' };

  it('suma los abonos sin las compras con la tarjeta; el total es lo que falta más lo pagado', () => {
    const gastos = [
      { compromisoId: 'd1', monto: 1_000_000 }, { compromisoId: 'd1', monto: 1_000_000 },
      { compromisoId: 'd1', monto: 50_000, consumoTC: true }, { compromisoId: 'otro', monto: 9 },
    ];
    expect(avanceDeDeuda(base, gastos)).toEqual({ pagado: 2_000_000, pagos: 2, total: 8_000_000, pct: 25, cuotas: 6, estimadas: true });
  });

  it('lo acreditado al crearla manda si es mayor', () => {
    expect(avanceDeDeuda({ ...base, montoAcreditado: 10_000_000 }, []).total).toBe(10_000_000);
  });

  it('con entidad y sin tasa no estima las cuotas; con una persona sin interés, sí', () => {
    expect(avanceDeDeuda({ ...base, tasa: null }, []).cuotas).toBeNull();
    expect(avanceDeDeuda({ ...base, tipo: 'deuda-personal', tasa: null }, []).cuotas).toBe(6);
  });

  it('las cuotas que dio el usuario mandan; saldada, no hay cuotas', () => {
    expect(avanceDeDeuda({ ...base, cuotasRestantes: 9 }, [])).toMatchObject({ cuotas: 9, estimadas: false });
    expect(avanceDeDeuda({ ...base, saldoTotal: 0 }, []).cuotas).toBeNull();
  });

  it('una cuota que no cubre el interés no da un número', () => {
    expect(avanceDeDeuda({ ...base, tasa: 2, cuotaMensual: 10_000 }, []).cuotas).toBeNull();
  });
});
