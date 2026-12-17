import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { S, EventBus, createInitialState } from '../../modules/core/state.js';
import {
  loadData,
  save,
  _flushNow,
  restaurarBlob,
  borrarTodo,
  STORAGE_KEY,
  SCHEMA_VERSION,
  LIMITE_LOCALSTORAGE_CHARS,
  evaluarCuota,
  estadoCuota,
} from '../../modules/core/storage.js';

beforeEach(() => {
  // setup.js global ya hace localStorage.clear(); reaseguramos S limpio.
  Object.assign(S, createInitialState());
});

describe('loadData() - localStorage vacío', () => {
  it('deja S en estado inicial válido', () => {
    loadData();
    expect(S).toEqual(createInitialState());
  });

  it('no lanza si localStorage está vacío', () => {
    expect(() => loadData()).not.toThrow();
  });
});

describe('save()', () => {
  it('escribe en localStorage bajo la key fk_v1', () => {
    save();
    _flushNow();

    expect(STORAGE_KEY).toBe('fk_v1');
    expect(localStorage.getItem(STORAGE_KEY)).not.toBeNull();
  });

  it('escribe JSON parseable', () => {
    save();
    _flushNow();

    const raw = localStorage.getItem(STORAGE_KEY);
    expect(() => JSON.parse(raw)).not.toThrow();
  });

  it('persiste mutaciones de S', () => {
    S.onboarded = true;
    S.gastos.push({
      id: 'g1',
      descripcion: 'Café',
      monto: 5000,
      categoria: 'Alimentación',
      fecha: '2026-05-12',
    });

    save();
    _flushNow();

    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    expect(stored.onboarded).toBe(true);
    expect(stored.gastos).toHaveLength(1);
    expect(stored.gastos[0].descripcion).toBe('Café');
  });
});

describe('round-trip save() + loadData()', () => {
  it('restaura los datos persistidos', () => {
    S.perfil.nombre = 'Esteban';
    S.cuentas.push({
      id: 'c1',
      nombre: 'Bolsillo principal',
      banco: 'Nequi',
      tipo: 'Ahorros',
      saldo: 1_000_000,
      activa: true,
      fechaCreacion: '2026-05-12T00:00:00Z',
    });
    save();
    _flushNow();

    // Simular nueva sesión: corromper S en memoria.
    Object.assign(S, createInitialState());
    expect(S.perfil.nombre).toBe('');
    expect(S.cuentas).toHaveLength(0);

    loadData();

    expect(S.perfil.nombre).toBe('Esteban');
    expect(S.cuentas).toHaveLength(1);
    expect(S.cuentas[0].banco).toBe('Nequi');
  });

  it('preserva _version tras save() + loadData()', () => {
    save();
    _flushNow();
    Object.assign(S, createInitialState(), { _version: 999 });

    loadData();

    expect(S._version).toBe(SCHEMA_VERSION);
  });
});

// ── MONITOR DE CUOTA (ADR 030) ────────────────────────────────────

// ── ACTUALIZACIÓN DESDE UNA INSTALACIÓN EXISTENTE (UPD.2) ────────────────────
//
// Los tests de arriba prueban cada migración por separado. Estos prueban lo que
// le pasa a una instalación REAL: alguien que viene usando Finko desde una
// versión vieja, con datos en todas sus colecciones, y que actualiza. La
// pregunta no es "corre la migración", es "sobrevive todo lo que el usuario
// escribió".

describe('Actualización desde una instalación existente (UPD.2)', () => {
  /**
   * Instalación con datos en todas las colecciones que existían en v20, la
   * mitad de la historia del schema. Los montos son distintos entre sí a
   * propósito: si una migración mueve un valor de campo, se nota.
   */
  const instalacionVieja = () => ({
    _version: 20,
    perfil:   { nombre: 'Esteban', smmlv: 1_300_000 },
    onboarded: true,
    cuentas: [
      { id: 'c1', nombre: 'Bancolombia', tipo: 'ahorros',  saldo: 2_412_345, activa: true },
      { id: 'c2', nombre: 'Nequi',       tipo: 'billetera', saldo:   187_600, activa: true },
    ],
    ingresos: [
      { id: 'i1', descripcion: 'Sueldo', monto: 2_600_000, frecuencia: 'Mensual', diaPago: 30, activo: true },
    ],
    gastos: [
      { id: 'g1', descripcion: 'Mercado', monto: 184_300, categoria: 'Alimentación', fecha: '2026-03-11', cuentaId: 'c1' },
      { id: 'g2', descripcion: 'Uber',    monto:  32_100, categoria: 'Transporte',   fecha: '2026-03-12', cuentaId: 'c2' },
    ],
    compromisos: [
      { id: 'f1', tipo: 'fijo', descripcion: 'Arriendo', monto: 1_150_000, frecuencia: 'Mensual', diaPago: 5, activo: true },
    ],
    metas: [
      { id: 'm1', nombre: 'Viaje', montoObjetivo: 3_500_000, montoActual: 1_234_567, completada: false },
    ],
    apartados: [
      { id: 'a1', nombre: 'SOAT', montoObjetivo: 850_000, montoActual: 530_400, completado: false },
    ],
    presupuestos: [
      { id: 'p1', categoria: 'Transporte', montoMensual: 180_000, activo: true },
    ],
    inversiones: [
      { id: 'v1', nombre: 'CDT', monto: 2_000_000 },
    ],
    personales: [
      { id: 'pe1', persona: 'Andrés', monto: 400_000 },
    ],
    ahorro: {
      fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 1_800_000 },
      aportes: [{ id: 'ap1', monto: 150_000, fecha: '2026-03-02' }],
    },
    config: { ocultarSaldo: true },
  });

  it('no pierde ni un dato de ninguna colección', () => {
    const vieja = instalacionVieja();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(vieja));

    loadData();

    expect(S.perfil.nombre).toBe('Esteban');
    expect(S.onboarded).toBe(true);
    expect(S.cuentas).toHaveLength(2);
    expect(S.cuentas[0].saldo).toBe(2_412_345);
    expect(S.cuentas[1].saldo).toBe(187_600);
    expect(S.ingresos[0].monto).toBe(2_600_000);
    expect(S.gastos.map(g => g.monto)).toEqual([184_300, 32_100]);
    expect(S.compromisos[0].descripcion).toBe('Arriendo');
    expect(S.metas[0].montoActual).toBe(1_234_567);
    expect(S.apartados[0].montoActual).toBe(530_400);
    expect(S.presupuestos[0].montoMensual).toBe(180_000);
    expect(S.inversiones[0].monto).toBe(2_000_000);
    expect(S.personales[0].monto).toBe(400_000);
    expect(S.ahorro.fondoEmergencia.montoActual).toBe(1_800_000);
    expect(S.ahorro.aportes[0].monto).toBe(150_000);
  });

  it('respeta las preferencias que el usuario ya tenía puestas', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(instalacionVieja()));

    loadData();

    // El ojo de privacidad estaba activo antes de actualizar y sigue activo.
    expect(S.config.ocultarSaldo).toBe(true);
  });

  it('deja el schema al día y persiste el resultado sin volver a migrar', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(instalacionVieja()));

    loadData();
    expect(S._version).toBe(SCHEMA_VERSION);

    save();
    _flushNow();
    const guardado = JSON.parse(localStorage.getItem(STORAGE_KEY));
    expect(guardado._version).toBe(SCHEMA_VERSION);

    // Segunda carga: mismo estado, sin efectos nuevos.
    const antes = JSON.stringify(S);
    loadData();
    expect(JSON.stringify(S)).toBe(antes);
  });

  it('las colecciones que no existían en la versión vieja llegan como default, no como undefined', () => {
    const vieja = instalacionVieja();
    // Una instalación de v20 no conocía estas dos.
    delete vieja.transferencias;
    delete vieja.categoriasPersonalizadas;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(vieja));

    loadData();

    const base = createInitialState();
    for (const clave of Object.keys(base)) {
      expect(S[clave], `S.${clave} quedó sin valor tras actualizar`).not.toBeUndefined();
    }
    expect(Array.isArray(S.transferencias)).toBe(true);
    expect(Array.isArray(S.categoriasPersonalizadas)).toBe(true);
  });

  // El caso más viejo posible: el primer schema, sin `_version` siquiera.
  it('una instalación de la primera versión conserva sus datos y llega al schema actual', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      perfil:  { nombre: 'Primera', smmlv: 1_000_000 },
      cuentas: [{ id: 'c1', nombre: 'Efectivo', tipo: 'efectivo', saldo: 90_000, activa: true }],
      gastos:  [{ id: 'g1', descripcion: 'Café', monto: 4_500, categoria: 'Otros', fecha: '2025-11-02' }],
    }));

    loadData();

    expect(S._version).toBe(SCHEMA_VERSION);
    expect(S.perfil.nombre).toBe('Primera');
    expect(S.cuentas[0].saldo).toBe(90_000);
    expect(S.gastos[0].monto).toBe(4_500);
    // Y lo que no traía queda en su default, nunca en undefined.
    expect(Array.isArray(S.metas)).toBe(true);
    expect(Array.isArray(S.presupuestos)).toBe(true);
  });

  // Un estado que viene de una versión FUTURA (respaldo de otro dispositivo ya
  // actualizado, o un rollback de la app) no se degrada: las migraciones son
  // "si tu versión es menor que N", así que ninguna se aplica hacia atrás.
  it('un estado de una versión más nueva no se toca ni se degrada', () => {
    const futuro = {
      ...createInitialState(),
      _version: SCHEMA_VERSION + 5,
      perfil: { nombre: 'Del futuro', smmlv: 2_000_000 },
      gastos: [{ id: 'g1', descripcion: 'X', monto: 1_000, categoria: 'Otros', fecha: '2026-08-01' }],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(futuro));

    loadData();

    expect(S.perfil.nombre).toBe('Del futuro');
    expect(S.gastos[0].monto).toBe(1_000);
    expect(S._version).toBe(SCHEMA_VERSION + 5);
  });
});

describe('evaluarCuota()', () => {
  const LIM = 1000;

  it('nivel ok por debajo del 80%', () => {
    expect(evaluarCuota(700, LIM).nivel).toBe('ok');
  });

  it('nivel aviso a partir del 80%', () => {
    expect(evaluarCuota(800, LIM).nivel).toBe('aviso');
    expect(evaluarCuota(940, LIM).nivel).toBe('aviso');
  });

  it('nivel critico a partir del 95%', () => {
    expect(evaluarCuota(950, LIM).nivel).toBe('critico');
    expect(evaluarCuota(5000, LIM).nivel).toBe('critico');
  });

  it('calcula el ratio usados/limite', () => {
    expect(evaluarCuota(500, LIM).ratio).toBe(0.5);
  });

  it('usa el límite por defecto cuando no se pasa uno', () => {
    const r = evaluarCuota(0);
    expect(r.limite).toBe(LIMITE_LOCALSTORAGE_CHARS);
    expect(r.nivel).toBe('ok');
  });

  it('trata valores inválidos como 0 usados / límite por defecto', () => {
    expect(evaluarCuota(-5, LIM).usados).toBe(0);
    expect(evaluarCuota(NaN, LIM).usados).toBe(0);
    expect(evaluarCuota(500, 0).limite).toBe(LIMITE_LOCALSTORAGE_CHARS);
  });
});

describe('estadoCuota()', () => {
  it('un estado inicial pequeño está en nivel ok, sin fallo', () => {
    const e = estadoCuota();
    expect(e.nivel).toBe('ok');
    expect(e.falloUltimoGuardado).toBe(false);
    expect(e.usados).toBeGreaterThan(0); // S serializado no es vacío
  });

  it('refleja el crecimiento de S en usados', () => {
    const antes = estadoCuota().usados;
    S.gastos = Array.from({ length: 500 }, (_, i) => ({
      id: `g${i}`, monto: 1000, categoria: 'Mercado', fecha: '2026-07-01',
    }));
    expect(estadoCuota().usados).toBeGreaterThan(antes);
  });
});

describe('_flush() - guardado que falla (cupo lleno, ADR 030)', () => {
  it('emite storage:error y marca falloUltimoGuardado en vez de morir en silencio', () => {
    // storage.js lee el global `localStorage` en cada llamada, así que se
    // sustituye el global entero por un stub cuyo setItem simula el cupo lleno
    // (más robusto que espiar el método interno de happy-dom).
    vi.stubGlobal('localStorage', {
      getItem:    () => null,
      setItem:    () => { throw new DOMException('quota', 'QuotaExceededError'); },
      removeItem: () => {},
      clear:      () => {},
    });

    const errores = [];
    const onError = (e) => errores.push(e);
    EventBus.on('storage:error', onError);

    try {
      save();
      _flushNow();
    } finally {
      vi.unstubAllGlobals();
    }

    expect(errores).toHaveLength(1);
    expect(errores[0].falloUltimoGuardado).toBe(true);
    expect(estadoCuota().falloUltimoGuardado).toBe(true);

    EventBus.off('storage:error', onError);

    // Tras un guardado exitoso, el fallo se limpia.
    save();
    _flushNow();
    expect(estadoCuota().falloUltimoGuardado).toBe(false);
  });
});

describe('restaurarBlob() - importar respaldo (PERF.10)', () => {
  // Un restaurarBlob() 'ok' sella el guardado hasta la recarga (ADR 226 D1):
  // cada test arranca como una página recién cargada.
  beforeEach(() => { loadData(); });

  it('escribe el blob bajo fk_v1 y devuelve ok', () => {
    const blob = JSON.stringify({ ...createInitialState(), onboarded: true });

    expect(restaurarBlob(blob)).toBe('ok');
    expect(localStorage.getItem(STORAGE_KEY)).toBe(blob);
  });

  it('un JSON inválido devuelve json-invalido y no escribe nada', () => {
    localStorage.setItem(STORAGE_KEY, '{"previo":true}');

    expect(restaurarBlob('{esto no es json')).toBe('json-invalido');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('{"previo":true}');
  });

  it('un cupo lleno devuelve error-escritura, marca el fallo y emite storage:error', () => {
    // Mismo stub que el test de _flush(): storage.js lee el global en cada
    // llamada. Antes esta ruta reportaba "archivo no válido" y no activaba la
    // salvaguarda del ADR 030 D2.
    vi.stubGlobal('localStorage', {
      getItem:    () => null,
      setItem:    () => { throw new DOMException('quota', 'QuotaExceededError'); },
      removeItem: () => {},
      clear:      () => {},
    });
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const errores = [];
    const onError = (e) => errores.push(e);
    EventBus.on('storage:error', onError);

    let resultado;
    try {
      resultado = restaurarBlob(JSON.stringify(createInitialState()));
    } finally {
      vi.unstubAllGlobals();
      errorSpy.mockRestore();
      EventBus.off('storage:error', onError);
    }

    expect(resultado).toBe('error-escritura');
    expect(errores).toHaveLength(1);
    expect(errores[0].falloUltimoGuardado).toBe(true);
    expect(estadoCuota().falloUltimoGuardado).toBe(true);

    // Un guardado exitoso vuelve a limpiar el fallo.
    save();
    _flushNow();
    expect(estadoCuota().falloUltimoGuardado).toBe(false);
  });
});

describe('borrarTodo() - reset y "olvidé mi PIN" (PERF.10)', () => {
  it('borra fk_v1 y las preferencias de UI', () => {
    localStorage.setItem(STORAGE_KEY, '{"a":1}');
    localStorage.setItem('fk_theme', 'light');

    borrarTodo();

    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem('fk_theme')).toBeNull();
  });

});

describe('la fachada cancela el save() debounced pendiente (PERF.10)', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(()  => { vi.useRealTimers(); });

  it('restaurarBlob(): el save() agendado no pisa el respaldo importado', () => {
    S.perfil.nombre = 'Estado en memoria';
    save(); // debounced 200 ms
    const blob = JSON.stringify({ ...createInitialState(), onboarded: true });

    expect(restaurarBlob(blob)).toBe('ok');
    vi.advanceTimersByTime(500);

    expect(localStorage.getItem(STORAGE_KEY)).toBe(blob);
  });

  it('borrarTodo(): el save() agendado no resucita los datos borrados', () => {
    S.perfil.nombre = 'Esteban';
    save(); // agendado justo antes del borrado

    borrarTodo();
    vi.advanceTimersByTime(500);

    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('borrarTodo(): un save() posterior, antes de la recarga, tampoco escribe (ADR 226 D1)', () => {
    loadData();
    borrarTodo();
    S.perfil.nombre = 'El dólar del día llegó tarde';
    save();
    vi.advanceTimersByTime(500);
    _flushNow(); // el `pagehide` de la recarga
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('restaurarBlob(): un save() posterior no pisa el respaldo; loadData() reabre el guardado', () => {
    loadData();
    const blob = JSON.stringify({ ...createInitialState(), onboarded: true });
    expect(restaurarBlob(blob)).toBe('ok');
    save();
    vi.advanceTimersByTime(500);
    _flushNow();
    expect(localStorage.getItem(STORAGE_KEY)).toBe(blob);

    loadData();
    S.perfil.nombre = 'Tras recargar';
    save();
    vi.advanceTimersByTime(500);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)).perfil.nombre).toBe('Tras recargar');
  });
});

describe('loadData() - corrupción', () => {
  it('resetea a estado inicial si el JSON está corrupto', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    localStorage.setItem(STORAGE_KEY, '{esto no es json válido');

    expect(() => loadData()).not.toThrow();
    expect(S).toEqual(createInitialState());
    expect(warnSpy).toHaveBeenCalled();

    warnSpy.mockRestore();
  });

  it('resetea a estado inicial si el payload es un array', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    localStorage.setItem(STORAGE_KEY, JSON.stringify([1, 2, 3]));

    loadData();

    expect(S).toEqual(createInitialState());
    warnSpy.mockRestore();
  });
});

describe('Migración idempotente', () => {
  it('llamar loadData() dos veces seguidas produce el mismo S', () => {
    S.perfil.nombre = 'Ana';
    save();
    _flushNow();

    loadData();
    const snapshot1 = JSON.stringify(S);

    loadData();
    const snapshot2 = JSON.stringify(S);

    expect(snapshot2).toBe(snapshot1);
  });

  it('un payload sin _version recibe el valor actual del schema', () => {
    const sinVersion = createInitialState();
    delete sinVersion._version;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sinVersion));

    loadData();

    expect(S._version).toBe(SCHEMA_VERSION);
  });

  it('v5 → v6: tipo=deuda se migra a deuda-entidad con saldoTotal+cuotaMensual+tasa+tasaUnidad', () => {
    const v5 = {
      ...createInitialState(),
      _version: 5,
      compromisos: [{
        id: 'd1', descripcion: 'Tarjeta visa', tipo: 'deuda',
        monto: 300_000, frecuencia: 'Mensual', diaPago: 5, activo: true,
        fechaCreacion: '2025-12-01T00:00:00.000Z',
        saldoPendiente: 5_000_000, tasaEA: 0.28,
      }],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v5));

    loadData();

    // El cascade de migraciones lleva al SCHEMA_VERSION actual.
    expect(S._version).toBe(SCHEMA_VERSION);
    expect(S.compromisos[0].tipo).toBe('deuda-entidad');
    expect(S.compromisos[0].saldoTotal).toBe(5_000_000);
    expect(S.compromisos[0].cuotaMensual).toBe(300_000);
    expect(S.compromisos[0].tasa).toBe(0.28);
    expect(S.compromisos[0].tasaUnidad).toBe('EA');
    expect(S.compromisos[0].monto).toBeUndefined();
    expect(S.compromisos[0].saldoPendiente).toBeUndefined();
    expect(S.compromisos[0].tasaEA).toBeUndefined();
  });

  it('v5 → v6: deuda sin saldoPendiente estima saldoTotal como monto*12', () => {
    const v5 = {
      ...createInitialState(),
      _version: 5,
      compromisos: [{
        id: 'd2', descripcion: 'Crédito viejo', tipo: 'deuda',
        monto: 200_000, frecuencia: 'Mensual', diaPago: 10, activo: true,
        fechaCreacion: '2025-12-01T00:00:00.000Z',
      }],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v5));
    loadData();

    expect(S.compromisos[0].saldoTotal).toBe(2_400_000);
    expect(S.compromisos[0].cuotaMensual).toBe(200_000);
    expect(S.compromisos[0].tasa).toBe(0);
    expect(S.compromisos[0].tasaUnidad).toBe('EA');
  });

  it('v5 → v6: tipo=agenda se convierte a fijo con frecuencia=Única vez', () => {
    const v5 = {
      ...createInitialState(),
      _version: 5,
      compromisos: [{
        id: 'a1', descripcion: 'Cumple papá', tipo: 'agenda',
        monto: 50_000, frecuencia: 'Mensual', diaPago: 20, activo: true,
        fechaCreacion: '2026-01-01T00:00:00.000Z',
      }],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v5));
    loadData();

    expect(S.compromisos[0].tipo).toBe('fijo');
    expect(S.compromisos[0].frecuencia).toBe('Única vez');
    expect(S.compromisos[0].monto).toBe(50_000);
  });

  it('v5 → v6: tipo=fijo no se toca', () => {
    const fijo = {
      id: 'f1', descripcion: 'Arriendo', tipo: 'fijo',
      monto: 1_500_000, frecuencia: 'Mensual', diaPago: 1, activo: true,
      fechaCreacion: '2025-01-01T00:00:00.000Z',
    };
    const v5 = {
      ...createInitialState(),
      _version: 5,
      compromisos: [{ ...fijo }],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v5));
    loadData();

    // El cascade de migraciones llega hasta v17, que agrega categoria: null
    // a los fijos sin categoria (no afecta el resto de los campos).
    expect(S.compromisos[0]).toEqual({ ...fijo, categoria: null });
  });
});

describe('Migración v8 → v9 (perfil fiscal)', () => {
  it('agrega config.perfilFiscal con todos los flags en false cuando es v8', () => {
    const v8 = {
      ...createInitialState(),
      _version: 8,
      config: { notificaciones: false },
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v8));

    loadData();

    expect(S._version).toBe(SCHEMA_VERSION);
    expect(S.config.perfilFiscal).toEqual({
      ivaResponsable:       false,
      obligadoContabilidad: false,
      declaranteObligado:   false,
    });
  });

  it('preserva config.notificaciones existente al migrar de v8', () => {
    const v8 = {
      ...createInitialState(),
      _version: 8,
      config: { notificaciones: true },
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v8));

    loadData();

    expect(S.config.notificaciones).toBe(true);
    expect(S.config.perfilFiscal).toBeDefined();
  });

  it('si config falta en v8, lo crea con perfilFiscal por defecto', () => {
    const v8 = { ...createInitialState(), _version: 8 };
    delete v8.config;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v8));

    loadData();

    expect(S.config.perfilFiscal).toEqual({
      ivaResponsable:       false,
      obligadoContabilidad: false,
      declaranteObligado:   false,
    });
  });

  it('v9 con perfilFiscal existente no se sobreescribe (idempotente)', () => {
    const v9 = {
      ...createInitialState(),
      _version: 9,
      config: {
        notificaciones: false,
        perfilFiscal: { ivaResponsable: true, obligadoContabilidad: false, declaranteObligado: true },
      },
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v9));

    loadData();

    expect(S.config.perfilFiscal.ivaResponsable).toBe(true);
    expect(S.config.perfilFiscal.declaranteObligado).toBe(true);
    expect(S.config.perfilFiscal.obligadoContabilidad).toBe(false);
  });
});

describe('Migración v9 → v10 (datos fiscales)', () => {
  it('agrega config.datosFiscales como objeto vacío cuando es v9', () => {
    const v9 = {
      ...createInitialState(),
      _version: 9,
      config: {
        notificaciones: false,
        perfilFiscal: { ivaResponsable: false, obligadoContabilidad: false, declaranteObligado: false },
      },
    };
    delete v9.config.datosFiscales;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v9));

    loadData();

    expect(S._version).toBe(SCHEMA_VERSION);
    expect(S.config.datosFiscales).toEqual({});
  });

  it('preserva perfilFiscal y notificaciones al migrar de v9', () => {
    const v9 = {
      ...createInitialState(),
      _version: 9,
      config: {
        notificaciones: true,
        perfilFiscal: { ivaResponsable: true, obligadoContabilidad: false, declaranteObligado: true },
      },
    };
    delete v9.config.datosFiscales;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v9));

    loadData();

    expect(S.config.notificaciones).toBe(true);
    expect(S.config.perfilFiscal.ivaResponsable).toBe(true);
    expect(S.config.perfilFiscal.declaranteObligado).toBe(true);
    expect(S.config.datosFiscales).toEqual({});
  });

  it('si config falta en v9, lo crea con datosFiscales vacío', () => {
    const v9 = { ...createInitialState(), _version: 9 };
    delete v9.config;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v9));

    loadData();

    expect(S.config.datosFiscales).toEqual({});
  });

  it('v10 con datosFiscales existente no se sobreescribe (idempotente)', () => {
    const v10 = {
      ...createInitialState(),
      _version: 10,
      config: {
        notificaciones: false,
        perfilFiscal: { ivaResponsable: false, obligadoContabilidad: false, declaranteObligado: false },
        datosFiscales: { 2026: { ingresosBrutos: 50_000_000, consumosTC: 10_000_000 } },
      },
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v10));

    loadData();

    expect(S.config.datosFiscales['2026']).toEqual({ ingresosBrutos: 50_000_000, consumosTC: 10_000_000 });
  });

  it('normaliza datosFiscales corrupto (array) a objeto vacío', () => {
    const v9 = {
      ...createInitialState(),
      _version: 9,
      config: { notificaciones: false, datosFiscales: [1, 2, 3] },
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v9));

    loadData();

    expect(S.config.datosFiscales).toEqual({});
  });
});

describe('Migración v24 → v25 (situación laboral en el perfil, CFG.1)', () => {
  it('agrega perfil.situacionLaboral = "" cuando falta (v24)', () => {
    const v24 = { ...createInitialState(), _version: 24 };
    delete v24.perfil.situacionLaboral;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v24));

    loadData();

    expect(S._version).toBe(SCHEMA_VERSION);
    expect(S.perfil.situacionLaboral).toBe('');
  });

  it('preserva una situación laboral ya registrada (idempotente)', () => {
    const v25 = {
      ...createInitialState(),
      _version: 25,
      perfil: { nombre: 'Ana', smmlv: 1_750_905, situacionLaboral: 'independiente' },
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v25));

    loadData();

    expect(S.perfil.situacionLaboral).toBe('independiente');
    expect(S.perfil.nombre).toBe('Ana');
  });

  it('preserva nombre y SMMLV al migrar de v24', () => {
    const v24 = {
      ...createInitialState(),
      _version: 24,
      perfil: { nombre: 'Carlos', smmlv: 1_500_000 },
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v24));

    loadData();

    expect(S.perfil.nombre).toBe('Carlos');
    expect(S.perfil.smmlv).toBe(1_500_000);
    expect(S.perfil.situacionLaboral).toBe('');
  });

  it('repone un perfil ausente o corrupto con el perfil por defecto', () => {
    const v24 = { ...createInitialState(), _version: 24 };
    delete v24.perfil;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v24));

    loadData();

    expect(S.perfil.nombre).toBe('');
    expect(S.perfil.situacionLaboral).toBe('');
  });
});

describe('Migración v25 → v26 (colección de transferencias, MC.17)', () => {
  it('agrega transferencias = [] cuando falta (v25)', () => {
    const v25 = { ...createInitialState(), _version: 25 };
    delete v25.transferencias;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v25));

    loadData();

    expect(S._version).toBe(SCHEMA_VERSION);
    expect(Array.isArray(S.transferencias)).toBe(true);
    expect(S.transferencias).toHaveLength(0);
  });

  it('preserva transferencias ya existentes (idempotente)', () => {
    const previa = {
      id: 't1', cuentaOrigenId: 'c1', cuentaDestinoId: 'c2',
      monto: 100_000, fecha: '2026-07-10', fechaCreacion: '2026-07-10T09:00:00Z',
    };
    const v26 = { ...createInitialState(), _version: 26, transferencias: [previa] };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v26));

    loadData();

    expect(S.transferencias).toHaveLength(1);
    expect(S.transferencias[0]).toMatchObject(previa);
  });

  it('no toca el resto del estado al migrar de v25', () => {
    const v25 = {
      ...createInitialState(),
      _version: 25,
      cuentas: [{ id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Ahorros', saldo: 300_000, activa: true }],
      gastos:  [{ id: 'g1', monto: 50_000, categoria: 'Mercado', fecha: '2026-07-01' }],
    };
    delete v25.transferencias;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v25));

    loadData();

    expect(S.cuentas).toHaveLength(1);
    expect(S.cuentas[0].saldo).toBe(300_000);
    expect(S.gastos).toHaveLength(1);
    expect(S.transferencias).toEqual([]);
  });
});

describe('Migración v10 → v11 (quitar tipo de cuenta Inversión)', () => {
  it('reasigna cuentas con tipo "Inversión" a "Otro"', () => {
    const v10 = {
      ...createInitialState(),
      _version: 10,
      cuentas: [
        { id: 'c1', nombre: 'CDT', banco: 'Bancolombia', tipo: 'Inversión', saldo: 5_000_000 },
        { id: 'c2', nombre: 'Ahorros', banco: 'Davivienda', tipo: 'Ahorros', saldo: 1_000_000 },
      ],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v10));

    loadData();

    expect(S._version).toBe(SCHEMA_VERSION);
    expect(S.cuentas.find(c => c.id === 'c1').tipo).toBe('Otro');
  });

  it('no toca cuentas con otros tipos', () => {
    const v10 = {
      ...createInitialState(),
      _version: 10,
      cuentas: [
        { id: 'c2', nombre: 'Ahorros', banco: 'Davivienda', tipo: 'Ahorros', saldo: 1_000_000 },
        { id: 'c3', nombre: 'Efectivo', banco: 'Efectivo', tipo: 'Efectivo', saldo: 200_000 },
      ],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v10));

    loadData();

    expect(S.cuentas.find(c => c.id === 'c2').tipo).toBe('Ahorros');
    expect(S.cuentas.find(c => c.id === 'c3').tipo).toBe('Efectivo');
  });

  it('preserva el resto de campos de la cuenta migrada', () => {
    const v10 = {
      ...createInitialState(),
      _version: 10,
      cuentas: [
        { id: 'c1', nombre: 'CDT', banco: 'Bancolombia', tipo: 'Inversión', saldo: 5_000_000, aplica4x1000: true },
      ],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v10));

    loadData();

    const c = S.cuentas.find(c => c.id === 'c1');
    expect(c.nombre).toBe('CDT');
    expect(c.saldo).toBe(5_000_000);
    expect(c.aplica4x1000).toBe(true);
  });

  it('sin cuentas, la migración no falla (no-op)', () => {
    const v10 = { ...createInitialState(), _version: 10, cuentas: [] };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v10));

    loadData();

    expect(S._version).toBe(SCHEMA_VERSION);
    expect(S.cuentas).toEqual([]);
  });

  it('idempotente: ya en v11 con tipos válidos no cambia nada', () => {
    const v11 = {
      ...createInitialState(),
      _version: 11,
      cuentas: [
        { id: 'c1', nombre: 'Ahorros', banco: 'Davivienda', tipo: 'Ahorros', saldo: 1_000_000 },
      ],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v11));

    loadData();

    expect(S.cuentas.find(c => c.id === 'c1').tipo).toBe('Ahorros');
  });
});

describe('Migración v11 → v12 (diaPago en ingresos)', () => {
  it('ingresos existentes reciben diaPago: null', () => {
    const v11 = {
      ...createInitialState(),
      _version: 11,
      ingresos: [
        { id: 'i1', descripcion: 'Salario', monto: 3_500_000, frecuencia: 'Mensual', activo: true },
      ],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v11));

    loadData();

    expect(S.ingresos.find(i => i.id === 'i1').diaPago).toBeNull();
    expect(S._version).toBe(SCHEMA_VERSION);
  });

  it('ingresos con diaPago ya seteado no se sobreescriben (idempotente)', () => {
    const v11 = {
      ...createInitialState(),
      _version: 11,
      ingresos: [
        { id: 'i1', descripcion: 'Salario', monto: 2_000_000, frecuencia: 'Mensual', activo: true, diaPago: 30 },
      ],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v11));

    loadData();

    expect(S.ingresos.find(i => i.id === 'i1').diaPago).toBe(30);
  });

  it('sin ingresos en el snapshot → no lanza', () => {
    const v11 = { ...createInitialState(), _version: 11, ingresos: [] };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v11));

    expect(() => loadData()).not.toThrow();
    expect(S.ingresos).toEqual([]);
  });

  it('varios ingresos: todos reciben diaPago: null si no lo tenían', () => {
    const v11 = {
      ...createInitialState(),
      _version: 11,
      ingresos: [
        { id: 'i1', descripcion: 'Salario', monto: 3_000_000, frecuencia: 'Mensual', activo: true },
        { id: 'i2', descripcion: 'Arriendo', monto: 800_000, frecuencia: 'Mensual', activo: true },
      ],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v11));

    loadData();

    expect(S.ingresos.every(i => 'diaPago' in i)).toBe(true);
    expect(S.ingresos.find(i => i.id === 'i1').diaPago).toBeNull();
    expect(S.ingresos.find(i => i.id === 'i2').diaPago).toBeNull();
  });
});

describe('Migración v12 → v13 (dominio Apartados)', () => {
  it('snapshot sin apartados recibe la colección vacía', () => {
    const v12 = { ...createInitialState(), _version: 12 };
    delete v12.apartados;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v12));

    loadData();

    expect(Array.isArray(S.apartados)).toBe(true);
    expect(S.apartados).toEqual([]);
    expect(S._version).toBe(SCHEMA_VERSION);
  });

  it('apartados existentes se preservan (idempotente)', () => {
    const v12 = {
      ...createInitialState(),
      _version: 12,
      apartados: [
        { id: 'a1', nombre: 'SOAT', icono: '🚗', montoObjetivo: 360_000,
          montoActual: 60_000, fechaObjetivo: '2026-12-10',
          frecuenciaAporte: 'Quincenal', completado: false },
      ],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v12));

    loadData();

    expect(S.apartados).toHaveLength(1);
    expect(S.apartados[0].id).toBe('a1');
    expect(S.apartados[0].montoActual).toBe(60_000);
  });

  it('apartados con valor no-array se normaliza a []', () => {
    const v12 = { ...createInitialState(), _version: 12, apartados: null };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v12));

    expect(() => loadData()).not.toThrow();
    expect(S.apartados).toEqual([]);
  });
});

describe('Migración v13 → v14 (recurrencia en apartados)', () => {
  it('apartados existentes pasan a no recurrentes', () => {
    const v13 = {
      ...createInitialState(),
      _version: 13,
      apartados: [
        { id: 'a1', nombre: 'SOAT', icono: '🚗', montoObjetivo: 360_000,
          montoActual: 60_000, fechaObjetivo: '2026-12-10',
          frecuenciaAporte: 'Quincenal', completado: false },
      ],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v13));

    loadData();

    expect(S.apartados[0].recurrente).toBe(false);
    expect(S.apartados[0].periodoMeses).toBeNull();
    expect(S._version).toBe(SCHEMA_VERSION);
  });

  it('apartados con recurrencia ya seteada no se sobreescriben (idempotente)', () => {
    const v13 = {
      ...createInitialState(),
      _version: 13,
      apartados: [
        { id: 'a1', nombre: 'SOAT', icono: '🚗', montoObjetivo: 360_000,
          montoActual: 0, fechaObjetivo: '2026-12-10',
          frecuenciaAporte: 'Quincenal', completado: false,
          recurrente: true, periodoMeses: 12 },
      ],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v13));

    loadData();

    expect(S.apartados[0].recurrente).toBe(true);
    expect(S.apartados[0].periodoMeses).toBe(12);
  });

  it('sin apartados en el snapshot no lanza', () => {
    const v13 = { ...createInitialState(), _version: 13, apartados: [] };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v13));

    expect(() => loadData()).not.toThrow();
    expect(S.apartados).toEqual([]);
  });
});

describe('Migración v16 → v17 (categoria en gastos fijos de Agenda)', () => {
  it('compromisos tipo=fijo sin categoria quedan con categoria: null', () => {
    const v16 = {
      ...createInitialState(),
      _version: 16,
      compromisos: [
        { id: 'c1', descripcion: 'Arriendo', monto: 1_500_000, frecuencia: 'Mensual',
          diaPago: 5, tipo: 'fijo', activo: true },
      ],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v16));

    loadData();

    expect(S.compromisos[0].categoria).toBeNull();
    expect(S._version).toBe(SCHEMA_VERSION);
  });

  it('compromisos con categoria ya seteada no se sobreescriben (idempotente)', () => {
    const v16 = {
      ...createInitialState(),
      _version: 16,
      compromisos: [
        { id: 'c1', descripcion: 'Internet hogar', monto: 89_000, frecuencia: 'Mensual',
          diaPago: 5, tipo: 'fijo', activo: true, categoria: 'Internet' },
      ],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v16));

    loadData();

    // v17 no la toca; v55 (GF.1) la renombra a su nombre nuevo.
    expect(S.compromisos[0].categoria).toBe('Internet y TV');
    expect(S.compromisos[0].descripcion).toBe('Internet hogar');
  });

  it('la migración v16→v17 en sí no toca deudas (lo hace v17→v18, ver siguiente describe)', () => {
    const v16 = {
      ...createInitialState(),
      _version: 16,
      compromisos: [
        { id: 'c1', descripcion: 'Tarjeta', saldoTotal: 1_000_000, cuotaMensual: 100_000,
          frecuencia: 'Mensual', diaPago: 5, tipo: 'deuda-entidad', activo: true },
      ],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v16));

    loadData();

    // El cascade de migraciones llega hasta v18, que sí agrega categoria: null
    // a las deudas (no es que v16→v17 la haya tocado).
    expect(S.compromisos[0].categoria).toBeNull();
  });

  it('sin compromisos en el snapshot no lanza', () => {
    const v16 = { ...createInitialState(), _version: 16, compromisos: [] };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v16));

    expect(() => loadData()).not.toThrow();
    expect(S.compromisos).toEqual([]);
  });
});

describe('Migración v17 → v18 (categoria/tipo de obligación en deudas)', () => {
  it('deudas (entidad y personal) sin categoria quedan con categoria: null', () => {
    const v17 = {
      ...createInitialState(),
      _version: 17,
      compromisos: [
        { id: 'c1', descripcion: 'Tarjeta Visa', saldoTotal: 2_000_000, cuotaMensual: 200_000,
          frecuencia: 'Mensual', diaPago: 5, tipo: 'deuda-entidad', activo: true },
        { id: 'c2', descripcion: 'Préstamo de mamá', saldoTotal: 500_000, cuotaMensual: 50_000,
          frecuencia: 'Mensual', diaPago: 10, tipo: 'deuda-personal', activo: true },
      ],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v17));

    loadData();

    expect(S.compromisos[0].categoria).toBeNull();
    expect(S.compromisos[1].categoria).toBeNull();
    expect(S._version).toBe(SCHEMA_VERSION);
  });

  it('deudas con categoria ya seteada no se sobreescriben (idempotente)', () => {
    const v17 = {
      ...createInitialState(),
      _version: 17,
      compromisos: [
        { id: 'c1', descripcion: 'Tarjeta Visa', saldoTotal: 2_000_000, cuotaMensual: 200_000,
          frecuencia: 'Mensual', diaPago: 5, tipo: 'deuda-entidad', activo: true,
          categoria: 'Tarjeta de crédito' },
      ],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v17));

    loadData();

    expect(S.compromisos[0].categoria).toBe('Tarjeta de crédito');
  });

  it('no agrega categoria a gastos fijos (campo exclusivo de deudas en esta migración)', () => {
    const v17 = {
      ...createInitialState(),
      _version: 17,
      compromisos: [
        { id: 'c1', descripcion: 'Arriendo', monto: 1_500_000, frecuencia: 'Mensual',
          diaPago: 5, tipo: 'fijo', activo: true, categoria: null },
      ],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v17));

    loadData();

    expect(S.compromisos[0].categoria).toBeNull();
  });

  it('sin compromisos en el snapshot no lanza', () => {
    const v17 = { ...createInitialState(), _version: 17, compromisos: [] };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v17));

    expect(() => loadData()).not.toThrow();
    expect(S.compromisos).toEqual([]);
  });
});

describe('Migración v18 → v19 (curación de Tipo de deuda, ADR 015)', () => {
  it('remapea los valores viejos de categoria a los nuevos', () => {
    const v18 = {
      ...createInitialState(),
      _version: 18,
      compromisos: [
        { id: 'c1', descripcion: 'Tarjeta', saldoTotal: 2_000_000, cuotaMensual: 200_000,
          frecuencia: 'Mensual', diaPago: 5, tipo: 'deuda-entidad', activo: true,
          categoria: 'Crédito de consumo' },
        { id: 'c2', descripcion: 'Gota a gota', saldoTotal: 500_000, cuotaMensual: 50_000,
          frecuencia: 'Mensual', diaPago: 10, tipo: 'deuda-personal', activo: true,
          categoria: 'Gota a gota' },
        { id: 'c3', descripcion: 'Casa', saldoTotal: 100_000_000, cuotaMensual: 1_000_000,
          frecuencia: 'Mensual', diaPago: 1, tipo: 'deuda-entidad', activo: true,
          categoria: 'Crédito hipotecario' },
      ],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v18));

    loadData();

    expect(S.compromisos[0].categoria).toBe('Libre inversión');
    expect(S.compromisos[1].categoria).toBe('Libre inversión');
    expect(S.compromisos[2].categoria).toBe('Vivienda');
    expect(S._version).toBe(SCHEMA_VERSION);
  });

  it('preserva los valores que no cambian de etiqueta (Tarjeta de crédito) y deja null sin tocar', () => {
    const v18 = {
      ...createInitialState(),
      _version: 18,
      compromisos: [
        { id: 'c1', descripcion: 'Visa', saldoTotal: 1_000_000, cuotaMensual: 100_000,
          frecuencia: 'Mensual', diaPago: 5, tipo: 'deuda-entidad', activo: true,
          categoria: 'Tarjeta de crédito' },
        { id: 'c2', descripcion: 'Sin tipo', saldoTotal: 300_000, cuotaMensual: 30_000,
          frecuencia: 'Mensual', diaPago: 8, tipo: 'deuda-personal', activo: true,
          categoria: null },
      ],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v18));

    loadData();

    expect(S.compromisos[0].categoria).toBe('Tarjeta de crédito');
    expect(S.compromisos[1].categoria).toBeNull();
  });

  it('es idempotente: un valor ya curado (Vivienda) no se altera', () => {
    const v19 = {
      ...createInitialState(),
      _version: 19,
      compromisos: [
        { id: 'c1', descripcion: 'Casa', saldoTotal: 100_000_000, cuotaMensual: 1_000_000,
          frecuencia: 'Mensual', diaPago: 1, tipo: 'deuda-entidad', activo: true,
          categoria: 'Vivienda' },
      ],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v19));

    loadData();

    expect(S.compromisos[0].categoria).toBe('Vivienda');
  });

  it('no toca la categoria de los gastos fijos', () => {
    const v18 = {
      ...createInitialState(),
      _version: 18,
      compromisos: [
        { id: 'c1', descripcion: 'Arriendo', monto: 1_500_000, frecuencia: 'Mensual',
          diaPago: 5, tipo: 'fijo', activo: true, categoria: 'Crédito de consumo' },
      ],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v18));

    loadData();

    // El remapeo solo aplica a deudas; un fijo con ese string raro se deja igual.
    expect(S.compromisos[0].categoria).toBe('Crédito de consumo');
  });
});

describe('Migración v19 → v20 (frecuencia de la cuota de manejo, BUG-005)', () => {
  it('capitaliza la frecuencia "mensual" de las cuotas de manejo ya guardadas', () => {
    const v19 = {
      ...createInitialState(),
      _version: 19,
      compromisos: [
        { id: 'cm1', descripcion: 'Cuota de manejo Nequi', monto: 15_000, frecuencia: 'mensual',
          diaPago: 5, tipo: 'fijo', activo: true, cuentaId: 'c1', esCuotaManejo: true },
      ],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v19));

    loadData();

    expect(S.compromisos[0].frecuencia).toBe('Mensual');
    expect(S._version).toBe(SCHEMA_VERSION);
  });

  it('no toca la frecuencia de un gasto fijo normal que no es cuota de manejo', () => {
    const v19 = {
      ...createInitialState(),
      _version: 19,
      compromisos: [
        // Un fijo normal jamás tuvo 'mensual' en minúscula (el form usa el catálogo
        // 'Mensual'); pero aunque lo tuviera por corrupción, sin esCuotaManejo se deja igual.
        { id: 'f1', descripcion: 'Arriendo', monto: 1_500_000, frecuencia: 'mensual',
          diaPago: 5, tipo: 'fijo', activo: true },
      ],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v19));

    loadData();

    expect(S.compromisos[0].frecuencia).toBe('mensual');
  });

  it('es idempotente: una cuota de manejo ya en "Mensual" no se altera', () => {
    const v20 = {
      ...createInitialState(),
      _version: 20,
      compromisos: [
        { id: 'cm1', descripcion: 'Cuota de manejo Davivienda', monto: 12_000, frecuencia: 'Mensual',
          diaPago: 3, tipo: 'fijo', activo: true, cuentaId: 'c1', esCuotaManejo: true },
      ],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v20));

    loadData();

    expect(S.compromisos[0].frecuencia).toBe('Mensual');
  });

  it('sin compromisos, la migración no falla (no-op)', () => {
    const v19 = { ...createInitialState(), _version: 19, compromisos: [] };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v19));

    loadData();

    expect(S._version).toBe(SCHEMA_VERSION);
  });
});

describe('Migración v20 → v21 (tasa de interés en préstamos personales, PE.1)', () => {
  it('los préstamos existentes quedan sin tasa y con acumuladores derivados de pagado', () => {
    const v20 = {
      ...createInitialState(),
      _version: 20,
      personales: [
        { id: 'p1', persona: 'Tía Marta', monto: 100_000, pagado: 40_000,
          fecha: '2026-01-01', liquidado: false, fechaCreacion: '2026-01-01T10:00:00Z' },
      ],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v20));

    loadData();

    const p = S.personales[0];
    expect(p.tasa).toBeNull();
    expect(p.capitalPagado).toBe(40_000);      // todo lo cobrado fue capital
    expect(p.interesPagado).toBe(0);
    expect(p.interesPendiente).toBe(0);
    expect(S._version).toBe(SCHEMA_VERSION);
  });

  it('clampea capitalPagado a monto si pagado venía inflado', () => {
    const v20 = {
      ...createInitialState(),
      _version: 20,
      personales: [
        { id: 'p1', persona: 'X', monto: 100_000, pagado: 250_000,
          fecha: '2026-01-01', liquidado: true, fechaCreacion: '2026-01-01T10:00:00Z' },
      ],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v20));

    loadData();

    expect(S.personales[0].capitalPagado).toBe(100_000);
  });

  it('es idempotente: no sobreescribe campos ya presentes', () => {
    const v21 = {
      ...createInitialState(),
      _version: 21,
      personales: [
        { id: 'p1', persona: 'X', monto: 1_000_000, pagado: 50_000,
          fecha: '2026-05-01', tasa: 2, capitalPagado: 30_000,
          interesPagado: 20_000, interesPendiente: 1_500,
          liquidado: false, fechaCreacion: '2026-05-01T10:00:00Z' },
      ],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v21));

    loadData();

    const p = S.personales[0];
    expect(p.tasa).toBe(2);
    expect(p.capitalPagado).toBe(30_000);
    expect(p.interesPagado).toBe(20_000);
    expect(p.interesPendiente).toBe(1_500);
  });

  it('sin préstamos personales, la migración no falla (no-op)', () => {
    const v20 = { ...createInitialState(), _version: 20, personales: [] };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v20));

    loadData();

    expect(S._version).toBe(SCHEMA_VERSION);
  });
});

describe('Migración v21 → v22 (ingresos puntuales, NAV.A1)', () => {
  it('un estado sin ingresosPuntuales recibe la colección vacía', () => {
    const v21 = { ...createInitialState(), _version: 21 };
    delete v21.ingresosPuntuales;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v21));

    loadData();

    expect(S.ingresosPuntuales).toEqual([]);
    expect(S._version).toBe(SCHEMA_VERSION);
  });

  it('es idempotente: no borra ingresos puntuales ya presentes', () => {
    const existente = {
      id: 'ip1', descripcion: 'Venta bici', monto: 300_000, categoria: 'Venta',
      cuentaId: 'c1', fecha: '2026-07-01', fechaCreacion: '2026-07-01T10:00:00Z',
    };
    const v22 = { ...createInitialState(), _version: 22, ingresosPuntuales: [existente] };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v22));

    loadData();

    expect(S.ingresosPuntuales).toEqual([existente]);
  });
});

describe('Migración v22 → v23 (accesos rápidos de Inicio, IN.4a)', () => {
  // El default cambió con la ficha 02 (ADR 069): un atajo solo se gana Inicio
  // si ahorra al menos un toque, y con la barra nueva Ahorro y Límites ya no
  // lo ahorran.
  it('un estado sin config.accesosInicio recibe el default (Mis cuentas, Por pagar, Me deben)', () => {
    const v22 = { ...createInitialState(), _version: 22 };
    delete v22.config.accesosInicio;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v22));

    loadData();

    expect(S.config.accesosInicio).toEqual(['tesoreria', 'compromisos', 'personales']);
    expect(S._version).toBe(SCHEMA_VERSION);
  });

  it('un estado v22 sin config en absoluto no revienta la migración', () => {
    const v22 = { ...createInitialState(), _version: 22 };
    delete v22.config;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v22));

    loadData();

    expect(S.config.accesosInicio).toEqual(['tesoreria', 'compromisos', 'personales']);
  });

  it('es idempotente: no pisa una personalización ya guardada', () => {
    const v23 = { ...createInitialState(), _version: 23 };
    v23.config.accesosInicio = ['analisis', 'compromisos'];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v23));

    loadData();

    expect(S.config.accesosInicio).toEqual(['analisis', 'compromisos']);
  });
});

describe('Migración v23 → v24 (categorías de gasto personalizadas, TX.9b)', () => {
  it('un estado sin categoriasPersonalizadas recibe el array vacío', () => {
    const v23 = { ...createInitialState(), _version: 23 };
    delete v23.categoriasPersonalizadas;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v23));

    loadData();

    expect(S.categoriasPersonalizadas).toEqual([]);
    expect(S._version).toBe(SCHEMA_VERSION);
  });

  it('es idempotente: no borra categorías personalizadas ya creadas', () => {
    const existente = { id: 'cat1', nombre: 'Gimnasio', icono: 'c-pesa', fechaCreacion: '2026-07-05T10:00:00Z' };
    const v24 = { ...createInitialState(), _version: 24, categoriasPersonalizadas: [existente] };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v24));

    loadData();

    // El cascade llega hasta SCHEMA_VERSION: v30 → v31 (CAT.3a) le suma `seccion: 'gasto'`.
    expect(S.categoriasPersonalizadas).toEqual([{ ...existente, seccion: 'gasto' }]);
  });
});

describe('Migración v32 → v33 (aceptación legal versionada, LEG.2)', () => {
  it('un usuario existente (con datos guardados) queda grandfathered: legalAceptado con la versión histórica, no null', () => {
    const v32 = { ...createInitialState(), _version: 32 };
    delete v32.config.legalAceptado;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v32));

    loadData();

    expect(S._version).toBe(SCHEMA_VERSION);
    expect(S.config.legalAceptado).not.toBeNull();
    expect(S.config.legalAceptado.version).toBe('Borrador v0.1');
    expect(typeof S.config.legalAceptado.fecha).toBe('string');
  });

  it('un estado v32 sin config en absoluto no revienta la migración', () => {
    const v32 = { ...createInitialState(), _version: 32 };
    delete v32.config;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v32));

    expect(() => loadData()).not.toThrow();
    expect(S.config.legalAceptado).not.toBeNull();
  });

  it('es idempotente: no sobrescribe una aceptación ya registrada', () => {
    const v33 = { ...createInitialState(), _version: 33 };
    v33.config.legalAceptado = { version: 'Borrador v0.2', fecha: '2026-08-01' };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v33));

    loadData();

    expect(S.config.legalAceptado).toEqual({ version: 'Borrador v0.2', fecha: '2026-08-01' });
  });

  it('idempotente también cuando ya quedó explícitamente en null (usuario nuevo migrado a mitad de camino)', () => {
    const v33 = { ...createInitialState(), _version: 33 };
    v33.config.legalAceptado = null;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v33));

    loadData();

    expect(S.config.legalAceptado).toBeNull();
  });
});

describe('Migración v33 → v34 (historial de abonos en Personal, PE.6b)', () => {
  const prestamoBase = {
    id: 'p1', persona: 'Tía Marta', monto: 500_000, fecha: '2026-03-10',
    liquidado: false, fechaCreacion: '2026-03-10T10:00:00.000Z',
  };

  it('un préstamo con pagos previos recibe UN abono agrupado que refleja el acumulado, sin tocarlo', () => {
    const v33 = { ...createInitialState(), _version: 33 };
    v33.personales = [{ ...prestamoBase, pagado: 200_000, ultimoPago: '2026-06-15' }];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v33));

    loadData();

    expect(S._version).toBe(SCHEMA_VERSION);
    // El acumulado es la exigencia de D3: la migración lo conserva intacto.
    expect(S.personales[0].pagado).toBe(200_000);
    expect(S.personales[0].abonos).toEqual([{
      fecha: '2026-06-15', monto: 200_000, aCapital: 200_000, aInteres: 0, agrupado: true,
    }]);
  });

  it('con tasa, el abono agrupado reparte capital e interés con lo que `interesPagado` ya acumulaba', () => {
    const v33 = { ...createInitialState(), _version: 33 };
    v33.personales = [{
      ...prestamoBase, pagado: 120_000, ultimoPago: '2026-06-15',
      tasa: 2, capitalPagado: 100_000, interesPagado: 20_000, interesPendiente: 0,
    }];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v33));

    loadData();

    expect(S.personales[0].abonos).toEqual([{
      fecha: '2026-06-15', monto: 120_000, aCapital: 100_000, aInteres: 20_000, agrupado: true,
    }]);
  });

  it('sin abonos previos el historial nace vacío: no hay nada que agrupar', () => {
    const v33 = { ...createInitialState(), _version: 33 };
    v33.personales = [{ ...prestamoBase, pagado: 0 }];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v33));

    loadData();

    expect(S.personales[0].abonos).toEqual([]);
  });

  it('sin `ultimoPago` la fecha del abono agrupado cae a la del préstamo', () => {
    const v33 = { ...createInitialState(), _version: 33 };
    v33.personales = [{ ...prestamoBase, pagado: 50_000 }];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v33));

    loadData();

    expect(S.personales[0].abonos[0].fecha).toBe('2026-03-10');
  });

  it('es idempotente: un historial ya presente no se reescribe', () => {
    const historial = [
      { fecha: '2026-05-01', monto: 80_000, aCapital: 80_000, aInteres: 0 },
      { fecha: '2026-06-15', monto: 120_000, aCapital: 120_000, aInteres: 0 },
    ];
    const v34 = { ...createInitialState(), _version: 34 };
    v34.personales = [{ ...prestamoBase, pagado: 200_000, abonos: historial }];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v34));

    loadData();

    expect(S.personales[0].abonos).toEqual(historial);
  });

  it('un historial vacío tampoco se rellena con un abono sintético', () => {
    const v34 = { ...createInitialState(), _version: 34 };
    v34.personales = [{ ...prestamoBase, pagado: 200_000, abonos: [] }];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v34));

    loadData();

    expect(S.personales[0].abonos).toEqual([]);
  });

  it('sin préstamos personales, la migración no falla (no-op)', () => {
    const v33 = { ...createInitialState(), _version: 33 };
    delete v33.personales;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v33));

    expect(() => loadData()).not.toThrow();
    expect(S._version).toBe(SCHEMA_VERSION);
  });
});

describe('save() - debounce', () => {
  it('no escribe inmediatamente: requiere esperar al timer o forzar _flushNow', () => {
    vi.useFakeTimers();

    save();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();

    vi.advanceTimersByTime(200);
    expect(localStorage.getItem(STORAGE_KEY)).not.toBeNull();

    vi.useRealTimers();
  });

  it('llamadas sucesivas colapsan en una sola escritura', () => {
    vi.useFakeTimers();
    // happy-dom 15+ implementa setItem como propiedad propia del objeto, no del prototype.
    const setSpy = vi.spyOn(localStorage, 'setItem');

    save();
    save();
    save();

    vi.advanceTimersByTime(200);

    // Una sola escritura para la key fk_v1 (filtramos por si otros setters corren).
    const writes = setSpy.mock.calls.filter(([key]) => key === STORAGE_KEY);
    expect(writes).toHaveLength(1);

    setSpy.mockRestore();
    vi.useRealTimers();
  });
});

describe('Migración v26 → v27 (cuenta de destino del ingreso fijo, MC.13d)', () => {
  it('sube la versión sin tocar los ingresos existentes (migración no-op)', () => {
    const v26 = {
      ...createInitialState(),
      _version: 26,
      ingresos: [
        { id: 'i1', descripcion: 'Salario', monto: 3_500_000, frecuencia: 'Mensual', categoria: null, diaPago: 30, activo: true, fechaCreacion: '2026-01-01' },
      ],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v26));

    loadData();

    expect(S._version).toBe(SCHEMA_VERSION);
    expect(S.ingresos).toHaveLength(1);
    expect(S.ingresos[0].descripcion).toBe('Salario');
    expect(S.ingresos[0].monto).toBe(3_500_000);
  });

  it('NO inventa la cuenta de un ingreso viejo: cuentaId queda ausente', () => {
    // Sin backfill a propósito: adivinar la cuenta de mayor saldo guardaría un
    // dato del usuario que nadie confirmó, y dirigiría mal al asistente.
    const v26 = {
      ...createInitialState(),
      _version: 26,
      cuentas:  [{ id: 'c1', nombre: 'Bancolombia', saldo: 900_000, activa: true }],
      ingresos: [{ id: 'i1', descripcion: 'Salario', monto: 3_500_000, frecuencia: 'Mensual', categoria: null, diaPago: 30, activo: true, fechaCreacion: '2026-01-01' }],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v26));

    loadData();

    expect(S.ingresos[0].cuentaId).toBeUndefined();
  });

  it('preserva un cuentaId ya elegido (idempotente)', () => {
    const v27 = {
      ...createInitialState(),
      _version: 27,
      cuentas:  [{ id: 'c1', nombre: 'Nequi', saldo: 100_000, activa: true }],
      ingresos: [{ id: 'i1', descripcion: 'Salario', monto: 3_500_000, frecuencia: 'Mensual', categoria: null, diaPago: 30, activo: true, fechaCreacion: '2026-01-01', cuentaId: 'c1' }],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v27));

    loadData();

    expect(S.ingresos[0].cuentaId).toBe('c1');
  });

  it('un ingreso sin cuenta y otro con cuenta conviven tras migrar', () => {
    const v26 = {
      ...createInitialState(),
      _version: 26,
      cuentas:  [{ id: 'c1', nombre: 'Nequi', saldo: 100_000, activa: true }],
      ingresos: [
        { id: 'i1', descripcion: 'Salario', monto: 3_500_000, frecuencia: 'Mensual', categoria: null, diaPago: 30, activo: true, fechaCreacion: '2026-01-01' },
        { id: 'i2', descripcion: 'Arriendo', monto: 800_000, frecuencia: 'Mensual', categoria: null, diaPago: 5, activo: true, fechaCreacion: '2026-01-01', cuentaId: 'c1' },
      ],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v26));

    loadData();

    expect(S.ingresos[0].cuentaId).toBeUndefined();
    expect(S.ingresos[1].cuentaId).toBe('c1');
  });
});

describe('Migración v30 → v31 (seccion en categoría personalizada, CAT.3a, ADR 058)', () => {
  it('una personalizada existente sin seccion recibe "gasto" (única sección que las creaba)', () => {
    const existente = { id: 'cat1', nombre: 'Gimnasio', icono: 'c-pesa', fechaCreacion: '2026-07-05T10:00:00Z' };
    const v30 = { ...createInitialState(), _version: 30, categoriasPersonalizadas: [existente] };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v30));

    loadData();

    expect(S.categoriasPersonalizadas[0].seccion).toBe('gasto');
    expect(S._version).toBe(SCHEMA_VERSION);
  });

  it('es idempotente: no sobrescribe una seccion ya presente', () => {
    const existente = { id: 'cat1', nombre: 'Netflix', icono: 'c-streaming', fechaCreacion: '2026-07-05T10:00:00Z', seccion: 'fijo' };
    const v31 = { ...createInitialState(), _version: 31, categoriasPersonalizadas: [existente] };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v31));

    loadData();

    expect(S.categoriasPersonalizadas[0].seccion).toBe('fijo');
  });
});

describe('Migración v31 → v32 (ultimaVersionVista en config, UPD.1)', () => {
  it('un usuario existente arranca "al día" (sin novedades acumuladas)', () => {
    const v31 = { ...createInitialState(), _version: 31 };
    delete v31.config.ultimaVersionVista;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v31));

    loadData();

    expect(typeof S.config.ultimaVersionVista).toBe('number');
    expect(S._version).toBe(SCHEMA_VERSION);
  });

  it('un estado v31 sin config en absoluto no revienta la migración', () => {
    const v31 = { ...createInitialState(), _version: 31 };
    delete v31.config;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v31));

    expect(() => loadData()).not.toThrow();
    expect(typeof S.config.ultimaVersionVista).toBe('number');
  });

  it('es idempotente: no sobrescribe ultimaVersionVista ya presente', () => {
    const v32 = { ...createInitialState(), _version: 32 };
    v32.config.ultimaVersionVista = 999;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v32));

    loadData();

    expect(S.config.ultimaVersionVista).toBe(999);
  });
});

describe('Migración v35 → v36 (candado de acceso en config, CFG.5a)', () => {
  it('un usuario existente arranca sin candado', () => {
    const v35 = { ...createInitialState(), _version: 35 };
    delete v35.config.bloqueo;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v35));

    loadData();

    expect(S.config.bloqueo).toBeNull();
    expect(S._version).toBe(SCHEMA_VERSION);
  });

  it('un estado v35 sin config en absoluto no revienta la migración', () => {
    const v35 = { ...createInitialState(), _version: 35 };
    delete v35.config;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v35));

    expect(() => loadData()).not.toThrow();
    expect(S.config.bloqueo).toBeNull();
  });

  it('es idempotente: no sobrescribe un candado ya configurado', () => {
    const v36 = { ...createInitialState(), _version: 36 };
    v36.config.bloqueo = { hash: 'abc', salt: 'def', creado: '2026-08-12' };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v36));

    loadData();

    expect(S.config.bloqueo).toEqual({ hash: 'abc', salt: 'def', creado: '2026-08-12' });
  });
});

describe('Migración v36 → v37 (subcategoría de meta, MT.6b)', () => {
  it('una meta existente arranca sin subcategoría', () => {
    const v36 = { ...createInitialState(), _version: 36 };
    v36.metas = [{ id: 'm1', nombre: 'Viaje', montoObjetivo: 1000, montoActual: 0, completada: false }];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v36));

    loadData();

    expect(S.metas[0].subcategoriaId).toBeNull();
    expect(S._version).toBe(SCHEMA_VERSION);
  });

  it('un estado v36 sin metas en absoluto no revienta la migración', () => {
    const v36 = { ...createInitialState(), _version: 36 };
    delete v36.metas;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v36));

    expect(() => loadData()).not.toThrow();
  });

  it('es idempotente: no sobrescribe una subcategoría ya guardada', () => {
    const v37 = { ...createInitialState(), _version: 37 };
    v37.metas = [{ id: 'm1', nombre: 'Carro', montoObjetivo: 1000, montoActual: 0, completada: false, subcategoriaId: 'vehiculo-carro' }];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v37));

    loadData();

    expect(S.metas[0].subcategoriaId).toBe('vehiculo-carro');
  });
});

describe('Migración v39 → v40 (avisosPorSeccion y ultimoAvisoISO en config, CFG.3c)', () => {
  it('un usuario existente arranca con las cinco secciones activas', () => {
    const v39 = { ...createInitialState(), _version: 39 };
    delete v39.config.avisosPorSeccion;
    delete v39.config.ultimoAvisoISO;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v39));

    loadData();

    expect(S.config.avisosPorSeccion).toEqual({
      compromisos: true, presupuesto: true, apartados: true, personales: true, tesoreria: true,
    });
    expect(S.config.ultimoAvisoISO).toBeNull();
    expect(S._version).toBe(SCHEMA_VERSION);
  });

  it('un estado v39 sin config en absoluto no revienta la migración', () => {
    const v39 = { ...createInitialState(), _version: 39 };
    delete v39.config;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v39));

    expect(() => loadData()).not.toThrow();
    expect(S.config.avisosPorSeccion.compromisos).toBe(true);
    expect(S.config.ultimoAvisoISO).toBeNull();
  });

  it('es idempotente: no sobrescribe una preferencia ya apagada ni un sello ya escrito', () => {
    const v40 = { ...createInitialState(), _version: 40 };
    v40.config.avisosPorSeccion = { compromisos: false, presupuesto: true, apartados: true, personales: true, tesoreria: true };
    v40.config.ultimoAvisoISO = '2026-08-13';
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v40));

    loadData();

    expect(S.config.avisosPorSeccion.compromisos).toBe(false);
    expect(S.config.ultimoAvisoISO).toBe('2026-08-13');
  });
});

describe('Migración v41 → v42 (ultimoRespaldoISO y primerUsoISO en config, CFG.4b)', () => {
  it('un usuario existente arranca sin sello de respaldo pero con primerUsoISO anclado al día de la migración', () => {
    const v41 = { ...createInitialState(), _version: 41 };
    delete v41.config.ultimoRespaldoISO;
    delete v41.config.primerUsoISO;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v41));

    const hoyISO = new Date().toISOString().slice(0, 10);
    loadData();

    expect(S.config.ultimoRespaldoISO).toBeNull();
    expect(S.config.primerUsoISO).toBe(hoyISO);
    expect(S._version).toBe(SCHEMA_VERSION);
  });

  it('un estado v41 sin config en absoluto no revienta la migración', () => {
    const v41 = { ...createInitialState(), _version: 41 };
    delete v41.config;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v41));

    expect(() => loadData()).not.toThrow();
    expect(S.config.ultimoRespaldoISO).toBeNull();
    expect(typeof S.config.primerUsoISO).toBe('string');
  });

  it('es idempotente: no sobrescribe un sello de respaldo ya guardado', () => {
    const v41 = { ...createInitialState(), _version: 41 };
    v41.config.ultimoRespaldoISO = '2026-08-01';
    v41.config.primerUsoISO = '2026-01-15';
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v41));

    loadData();

    expect(S.config.ultimoRespaldoISO).toBe('2026-08-01');
    expect(S.config.primerUsoISO).toBe('2026-01-15');
  });
});

describe('Migración v43 → v44 (Gasto.sinEfectoSaldo, HF.0c)', () => {
  it('es no-op: un gasto existente queda sin la marca y conserva su efecto en el saldo', () => {
    const v43 = { ...createInitialState(), _version: 43 };
    v43.gastos = [{ id: 'g1', descripcion: 'Mercado de prueba', monto: 120_000, categoria: 'Mercado', fecha: '2026-10-05', cuentaId: 'c1' }];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v43));

    loadData();

    expect(S._version).toBe(SCHEMA_VERSION);
    expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(44);
    expect(S.gastos[0]).not.toHaveProperty('sinEfectoSaldo');
  });

  it('la marca de un gasto importado sobrevive a guardar y cargar', () => {
    const v44 = { ...createInitialState(), _version: 44 };
    v44.gastos = [{ id: 'g1', descripcion: '', monto: 45_000, categoria: 'Transporte', fecha: '2026-10-08', cuentaId: 'c2', sinEfectoSaldo: true }];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v44));

    loadData();

    expect(S.gastos[0]).toMatchObject({ cuentaId: 'c2', sinEfectoSaldo: true });
  });
});

describe('Migración v45 → v46 (config.hormiga, APR.1b)', () => {
  it('un usuario existente arranca con el tope de siempre y sin límite', () => {
    const v45 = { ...createInitialState(), _version: 45 };
    delete v45.config.hormiga;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v45));

    loadData();

    expect(S._version).toBe(SCHEMA_VERSION);
    expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(46);
    expect(S.config.hormiga).toEqual({ tope: 20_000, limite: null, conceptos: {} });
  });

  it('es idempotente: conserva un tope y un límite ya puestos', () => {
    const v46 = { ...createInitialState(), _version: 46 };
    v46.config = { ...v46.config, hormiga: { tope: 15_000, limite: 150_000 } };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v46));

    loadData();

    expect(S.config.hormiga).toEqual({ tope: 15_000, limite: 150_000, conceptos: {} });
  });
});

describe('Migración v44 → v45 (aprende, APR.1a)', () => {
  it('un usuario existente arranca con Aprende vacío', () => {
    const v44 = { ...createInitialState(), _version: 44 };
    delete v44.aprende;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v44));

    loadData();

    expect(S._version).toBe(SCHEMA_VERSION);
    expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(45);
    expect(S.aprende).toEqual({ hechas: {}, sabidas: [], semanas: [], enCurso: null, ubicacion: null });
  });

  it('normaliza un aprende a medias campo por campo', () => {
    const v44 = { ...createInitialState(), _version: 44 };
    v44.aprende = { hechas: { 'u3-l2': '2026-10-01' }, sabidas: 'u1', enCurso: { paso: 2 } };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v44));

    loadData();

    expect(S.aprende).toEqual({ hechas: { 'u3-l2': '2026-10-01' }, sabidas: [], semanas: [], enCurso: null, ubicacion: null });
  });

  it('es idempotente: un aprende v45 válido sobrevive a guardar y cargar', () => {
    const v45 = { ...createInitialState(), _version: 45 };
    v45.aprende = { hechas: { 'u3-l2': '2026-10-01' }, sabidas: ['u1'], semanas: ['2026-W40'], enCurso: { id: 'u3-l2', paso: 3 } };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v45));

    loadData();

    expect(S.aprende).toEqual({ ...v45.aprende, ubicacion: null });
  });
});

describe('Migración v47 → v48 (perfiles, APR.3a)', () => {
  it('un usuario existente arranca sin niños: Finko abre como siempre', () => {
    const v47 = { ...createInitialState(), _version: 47 };
    delete v47.perfiles;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v47));

    loadData();

    expect(S._version).toBe(SCHEMA_VERSION);
    expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(48);
    expect(S.perfiles).toEqual([]);
  });

  it('descarta los perfiles sin id o sin nombre y conserva los válidos', () => {
    const v47 = { ...createInitialState(), _version: 47 };
    v47.perfiles = [{ id: 'n-1', nombre: 'Sofía', edad: 8 }, { id: '', nombre: 'X' }, { id: 'n-2', nombre: '  ' }, 'basura'];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v47));

    loadData();

    expect(S.perfiles.map(p => p.id)).toEqual(['n-1']);
  });

  it('es idempotente: un perfil v48 sobrevive a guardar y cargar', () => {
    const v48 = { ...createInitialState(), _version: 48 };
    v48.perfiles = [{ id: 'n-1', nombre: 'Sofía', edad: 8, dibujo: 'cometa', teNombra: 'Papá', creado: '2026-10-25' }];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v48));

    loadData();

    expect(S.perfiles).toEqual(v48.perfiles);
  });
});

describe('Migración v46 → v47 (aprende.ubicacion, APR.2b)', () => {
  it('un usuario existente queda sin prueba hecha y conserva lo demás', () => {
    const v46 = { ...createInitialState(), _version: 46 };
    v46.aprende = { hechas: { 'u3-l2': '2026-10-01' }, sabidas: [], semanas: ['2026-W40'], enCurso: null };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v46));

    loadData();

    expect(S._version).toBe(SCHEMA_VERSION);
    expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(47);
    expect(S.aprende).toEqual({ ...v46.aprende, ubicacion: null });
  });

  it('es idempotente: conserva la fecha de una prueba hecha', () => {
    const v47 = { ...createInitialState(), _version: 47 };
    v47.aprende = { hechas: {}, sabidas: ['u1'], semanas: [], enCurso: null, ubicacion: '2026-10-24' };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v47));

    loadData();

    expect(S.aprende).toEqual(v47.aprende);
  });
});

describe('Migración v42 → v43 (respaldoCifrado en config, CFG.4c)', () => {
  it('un usuario existente sigue con el respaldo en claro: ausente = false', () => {
    const v42 = { ...createInitialState(), _version: 42 };
    delete v42.config.respaldoCifrado;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v42));

    loadData();

    expect(S.config.respaldoCifrado).not.toBe(true);
    expect(S._version).toBe(SCHEMA_VERSION);
  });

  it('es idempotente: no apaga una preferencia ya encendida', () => {
    const v42 = { ...createInitialState(), _version: 42 };
    v42.config.respaldoCifrado = true;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v42));

    loadData();

    expect(S.config.respaldoCifrado).toBe(true);
  });

  it('la contraseña nunca entra al estado persistido', () => {
    const v43 = { ...createInitialState(), _version: 43 };
    v43.config.respaldoCifrado = true;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v43));

    loadData();

    expect(JSON.stringify(S.config)).not.toMatch(/contrase|password|clave/i);
  });
});

describe('Migración v53 → v54 (suscripciones revisadas, SUS.1c)', () => {
  it('arranca en null y conserva un mes válido', () => {
    const v53 = { ...createInitialState(), _version: 53 };
    delete v53.config.suscripcionesRevisadas;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v53));
    loadData();
    expect(S.config.suscripcionesRevisadas).toBeNull();

    const otro = { ...createInitialState(), _version: 53 };
    otro.config = { ...otro.config, suscripcionesRevisadas: '2026-11' };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(otro));
    loadData();
    expect(S.config.suscripcionesRevisadas).toBe('2026-11');
  });
});

describe('Migración v54 → v55 (categorías de gasto fijo, GF.1)', () => {
  const fijo = (extra) => ({ monto: 50_000, frecuencia: 'Mensual', diaPago: 5, tipo: 'fijo', activo: true, ...extra });

  it('renombra Internet, Telefonía y Otro; el nombre automático sigue a la categoría', () => {
    const v54 = { ...createInitialState(), _version: 54 };
    v54.compromisos = [
      fijo({ id: 'a', descripcion: 'Internet', categoria: 'Internet' }),
      fijo({ id: 'b', descripcion: 'Claro', categoria: 'Telefonía', marcaId: 'claro' }),
      fijo({ id: 'c', descripcion: 'Otro', categoria: 'Otro', icono: 'c-cohete' }),
      { id: 'd', descripcion: 'Tarjeta', tipo: 'deuda-personal', categoria: 'Otro', saldoTotal: 1, cuotaMensual: 1, frecuencia: 'Mensual', diaPago: 1, activo: true },
    ];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v54));
    loadData();
    const [a, b, c, d] = S.compromisos;
    expect([a.categoria, a.descripcion]).toEqual(['Internet y TV', 'Internet y TV']);
    expect([b.categoria, b.descripcion, b.marcaId]).toEqual(['Celular', 'Claro', 'claro']);
    expect([c.categoria, c.descripcion, c.icono]).toEqual(['Otros', 'Otros', null]);
    // Una deuda personal conserva su "Otro": es otro catálogo.
    expect(d.categoria).toBe('Otro');
  });

  it('un "Otro" con nombre propio queda sin categoría, con su nombre y su ícono', () => {
    const v54 = { ...createInitialState(), _version: 54 };
    v54.compromisos = [fijo({ id: 'p', descripcion: 'Pensión colegio', categoria: 'Otro', icono: 'c-birrete' })];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v54));
    loadData();
    expect(S.compromisos[0]).toMatchObject({ categoria: null, descripcion: 'Pensión colegio', icono: 'c-birrete' });
  });

  it('Mercado, Transporte y Mascotas no se tocan', () => {
    const v54 = { ...createInitialState(), _version: 54 };
    v54.compromisos = [fijo({ id: 'm', descripcion: 'Mercado', categoria: 'Mercado' })];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v54));
    loadData();
    expect(S.compromisos[0]).toMatchObject({ categoria: 'Mercado', descripcion: 'Mercado' });
  });

  it('una categoría propia de fijos que ahora es nativa se retira y sus fijos toman la nativa', () => {
    const v54 = { ...createInitialState(), _version: 54 };
    v54.categoriasPersonalizadas = [
      { id: 'cp1', nombre: 'impuestos', icono: 'c-recibo', seccion: 'fijo' },
      { id: 'cp2', nombre: 'Club', icono: 'c-pesa', seccion: 'fijo' },
      { id: 'cp3', nombre: 'Celular', icono: 'c-telefono', seccion: 'gasto' },
    ];
    v54.compromisos = [fijo({ id: 'i', descripcion: 'impuestos', categoria: 'impuestos' })];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v54));
    loadData();
    expect(S.categoriasPersonalizadas.map(c => c.nombre)).toEqual(['Club', 'Celular']);
    expect(S.compromisos[0]).toMatchObject({ categoria: 'Impuestos', descripcion: 'Impuestos' });
  });

  it('es idempotente: un estado ya en v55 no cambia', () => {
    const v55 = { ...createInitialState(), _version: 55 };
    v55.compromisos = [fijo({ id: 'x', descripcion: 'Internet', categoria: 'Internet' })];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v55));
    loadData();
    expect(S.compromisos[0].categoria).toBe('Internet');
  });
});

describe('Migración v52 → v53 (lo aprendido por concepto, SUS.2c)', () => {
  it('arranca sin respuestas y conserva las válidas de un estado ya migrado', () => {
    const v52 = { ...createInitialState(), _version: 52 };
    v52.config = { ...v52.config, hormiga: { tope: 20_000, limite: null } };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v52));
    loadData();
    expect(S.config.hormiga.conceptos).toEqual({});

    const otro = { ...createInitialState(), _version: 52 };
    otro.config = { ...otro.config, hormiga: { tope: 20_000, limite: null, conceptos: { 'c:Otros|recarga': 'necesidad', x: 'raro' } } };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(otro));
    loadData();
    expect(S.config.hormiga.conceptos).toEqual({ 'c:Otros|recarga': 'necesidad' });
  });
});

describe('Migración v51 → v52 (subcategoría y carácter del gasto, SUS.2a)', () => {
  it('un gasto viejo sigue igual y uno nuevo conserva lo que guardó', () => {
    const v51 = { ...createInitialState(), _version: 51 };
    v51.gastos = [
      { id: 'g1', monto: 5_000, categoria: 'Café', fecha: '2026-11-01' },
      { id: 'g2', monto: 4_000, categoria: 'Mecato', subcategoriaId: 'mecato-helado', caracter: null, fecha: '2026-11-02' },
    ];
    v51.categoriasPersonalizadas = [{ id: 'p1', nombre: 'Videojuegos', icono: 'c-computador', seccion: 'gasto', caracter: 'gusto', fechaCreacion: '2026-11-01' }];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v51));

    loadData();

    expect(S.gastos[0].subcategoriaId).toBeUndefined();
    expect(S.gastos[1].subcategoriaId).toBe('mecato-helado');
    expect(S.categoriasPersonalizadas[0].caracter).toBe('gusto');
    expect(S._version).toBe(SCHEMA_VERSION);
  });
});

describe('Migración v50 → v51 (marcaId en el gasto fijo, SUS.1a)', () => {
  it('un fijo guardado sigue igual: sin plataforma y con su nombre', () => {
    const v50 = { ...createInitialState(), _version: 50 };
    v50.compromisos = [{ id: 'c1', tipo: 'fijo', descripcion: 'Streaming', nota: 'Netflix', categoria: 'Streaming', monto: 45_000, frecuencia: 'Mensual', diaPago: 5, activo: true }];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v50));

    loadData();

    expect(S.compromisos[0].marcaId).toBeUndefined();
    expect(S.compromisos[0].descripcion).toBe('Streaming');
    expect(S._version).toBe(SCHEMA_VERSION);
  });

  it('conserva un marcaId ya guardado', () => {
    const v51 = { ...createInitialState(), _version: 51 };
    v51.compromisos = [{ id: 'c1', tipo: 'fijo', descripcion: 'Netflix', categoria: 'Streaming', marcaId: 'netflix', monto: 45_000, frecuencia: 'Mensual', diaPago: 5, activo: true }];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v51));

    loadData();

    expect(S.compromisos[0].marcaId).toBe('netflix');
  });
});

describe('Migración v37 → v38 (plan de aportes de meta, MT.6c)', () => {
  it('una meta existente arranca sin plan de aportes', () => {
    const v37 = { ...createInitialState(), _version: 37 };
    v37.metas = [{ id: 'm1', nombre: 'Viaje', montoObjetivo: 1000, montoActual: 0, completada: false, subcategoriaId: null }];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v37));

    loadData();

    expect(S.metas[0].planAportes).toEqual([]);
    expect(S._version).toBe(SCHEMA_VERSION);
  });

  it('un estado v37 sin metas en absoluto no revienta la migración', () => {
    const v37 = { ...createInitialState(), _version: 37 };
    delete v37.metas;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v37));

    expect(() => loadData()).not.toThrow();
  });

  it('es idempotente: no sobrescribe un plan de aportes ya guardado', () => {
    const v38 = { ...createInitialState(), _version: 38 };
    v38.metas = [{
      id: 'm1', nombre: 'Carro', montoObjetivo: 1000, montoActual: 0, completada: false,
      planAportes: [{ fecha: '2026-08-01', monto: 500 }],
    }];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v38));

    loadData();

    expect(S.metas[0].planAportes).toEqual([{ fecha: '2026-08-01', monto: 500 }]);
  });
});

describe('Migración v59 → v60 (GAS.14a, ADR 189 D1): las tasas que editar dividió', () => {
  const cargar = (compromisos) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...createInitialState(), _version: 59, compromisos }));
    loadData();
    return S.compromisos;
  };
  const deuda = (id, tipo, tasa, tasaUnidad) => ({ id, tipo, descripcion: id, saldoTotal: 1_000_000, cuotaMensual: 100_000, tasa, tasaUnidad, frecuencia: 'Mensual', diaPago: 5, activo: true });

  it('repara las tasas divididas una o varias veces y deja las reales y el 0 %', () => {
    const r = cargar([
      deuda('una', 'deuda-entidad', 0.00285, 'EA'),
      deuda('dos', 'deuda-entidad', 0.0000285, 'EA'),
      deuda('bien', 'deuda-entidad', 0.285, 'EA'),
      deuda('cero', 'deuda-entidad', 0, 'EA'),
      deuda('nula', 'deuda-entidad', null, 'EA'),
      deuda('mama', 'deuda-personal', 0.0002, 'mensual'),
      deuda('amigo', 'deuda-personal', 0.02, 'mensual'),
      { id: 'f', tipo: 'fijo', descripcion: 'Netflix', monto: 44_900, frecuencia: 'Mensual', diaPago: 2, activo: true },
    ]);
    const tasa = (id) => r.find(c => c.id === id).tasa;
    expect(tasa('una')).toBeCloseTo(0.285, 8);
    expect(tasa('dos')).toBeCloseTo(0.285, 8);
    expect(tasa('bien')).toBeCloseTo(0.285, 8);
    expect(tasa('cero')).toBe(0);
    expect(tasa('nula')).toBeNull();
    expect(tasa('mama')).toBeCloseTo(0.02, 8);
    expect(tasa('amigo')).toBeCloseTo(0.02, 8);
    expect(S._version).toBe(SCHEMA_VERSION);
  });
});
