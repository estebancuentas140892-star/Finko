import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { bancoAvatar, bancoClaseEmoji, bancosParaEscoger, entidadesParaEscoger, nombreCortoBanco } from '../../modules/infra/bancos.js';
import { BANCOS_CO } from '../../modules/core/constants.js';

/**
 * MK.1 (ADR 025): la teja de marca. bancoAvatar() devuelve el glifo oficial
 * del sprite cuando la entrada del catálogo tiene `simbolo`, y las iniciales
 * como fallback cuando no. Es HTML puro (string), sin DOM.
 */

describe('bancoAvatar - teja de marca (ADR 025)', () => {
  it('banco con simbolo renderiza el glifo del sprite, no las iniciales', () => {
    const html = bancoAvatar('Nequi');
    expect(html).toContain('<use href="#b-nequi"/>');
    expect(html).toContain('bank-avatar__glifo');
    expect(html).not.toContain('Nq');
  });

  it('Nubank usa su glifo oficial b-nubank', () => {
    const html = bancoAvatar('Nubank');
    expect(html).toContain('<use href="#b-nubank"/>');
  });

  it('Efectivo reusa el icono estructural i-saldo', () => {
    const html = bancoAvatar('Efectivo');
    expect(html).toContain('<use href="#i-saldo"/>');
  });

  it('banco sin simbolo cae a las iniciales (regla de fidelidad D5)', () => {
    // Con BR.3 completo, todo banco/billetera real del catálogo tiene glifo
    // propio; 'Otro' es la única entrada de BANCOS_CO sin `simbolo` (a
    // diferencia de un id inexistente, sí pasa por BANCOS_CO.find() real).
    const html = bancoAvatar('Otro');
    expect(html).toContain('?');
    expect(html).not.toContain('<use');
  });

  it('la teja lleva los colores corporativos como estilo inline', () => {
    const html = bancoAvatar('Nequi');
    expect(html).toContain('background:linear-gradient(150deg, #3a1040, #1f0020)');
    expect(html).toContain('color:var(--fk-logo-letra,#ffffff)');
  });

  it('banco desconocido devuelve la teja generica con "?" y gris', () => {
    const html = bancoAvatar('Banco Inventado');
    expect(html).toContain('?');
    expect(html).toContain('background:#6B7280');
    expect(html).not.toContain('<use');
  });

  it('la teja se marca como decorativa (aria-hidden)', () => {
    expect(bancoAvatar('Nequi')).toContain('aria-hidden="true"');
    expect(bancoAvatar('Bancolombia')).toContain('aria-hidden="true"');
  });
});

// ── CAT.2e: ícono elegido por el usuario para el banco "Otro" ────

describe('bancoAvatar - ícono elegido para "Otro" (CAT.2e)', () => {
  it('con banco "Otro" y un ícono, renderiza el glifo elegido en vez de las iniciales', () => {
    const html = bancoAvatar('Otro', 'c-avion');
    expect(html).toContain('<use href="#c-avion"/>');
    expect(html).not.toContain('>?<');
  });

  it('con banco "Otro" sin ícono, conserva el fallback de iniciales "?"', () => {
    const html = bancoAvatar('Otro', null);
    expect(html).toContain('?');
    expect(html).not.toContain('<use');
  });

  it('un banco con glifo oficial (no "Otro") ignora el ícono aunque se pase uno', () => {
    // Nequi ya tiene su propio simbolo (b-nequi); un `icono` legado no debe
    // pisarlo (protege contra datos viejos del campo `cuenta.icono`).
    const html = bancoAvatar('Nequi', 'c-avion');
    expect(html).toContain('<use href="#b-nequi"/>');
    expect(html).not.toContain('c-avion');
  });

  it('banco desconocido con ícono no aplica el ícono (solo "Otro" lo admite)', () => {
    const html = bancoAvatar('Banco Inventado', 'c-avion');
    expect(html).toContain('?');
    expect(html).not.toContain('c-avion');
  });

  it('un emoji legado en "Otro" (dato de antes de CAT.2e) no se trata como símbolo, cae a "?"', () => {
    // _iconoPorBanco() (retirado) guardaba un emoji en cuenta.icono para
    // TODOS los bancos; para 'Otro' devolvía el fallback '🏦'. Ese dato viejo
    // no tiene forma de id de sprite y no debe romper un <use href="#🏦">.
    const html = bancoAvatar('Otro', '🏦');
    expect(html).not.toContain('<use');
    expect(html).toContain('?');
  });
});

describe('BANCOS_CO - integridad del campo simbolo', () => {
  it('todo simbolo declarado apunta a un symbol del sprite (prefijo b- o i-)', () => {
    for (const b of BANCOS_CO) {
      if ('simbolo' in b) {
        expect(typeof b.simbolo, `${b.id}: simbolo debe ser string`).toBe('string');
        expect(b.simbolo, `${b.id}: prefijo b-/i-`).toMatch(/^(b|i)-[a-z0-9-]+$/);
      }
    }
  });

  it('toda entrada conserva iniciales como fallback aunque tenga simbolo', () => {
    for (const b of BANCOS_CO) {
      expect(typeof b.iniciales, `${b.id}: iniciales`).toBe('string');
      expect(b.iniciales.length, `${b.id}: iniciales no vacias`).toBeGreaterThan(0);
    }
  });

  it('color y texto son hex validos en toda entrada', () => {
    for (const b of BANCOS_CO) {
      expect(b.color, `${b.id}: color`).toMatch(/^#[0-9a-fA-F]{6}$/);
      expect(b.texto, `${b.id}: texto`).toMatch(/^#[0-9a-fA-F]{6}$/);
    }
  });

  it('todo simbolo declarado existe como <symbol> en el sprite de index.html', () => {
    const indexHtml = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
    for (const b of BANCOS_CO) {
      if ('simbolo' in b) {
        expect(indexHtml, `${b.id}: falta <symbol id="${b.simbolo}"> en el sprite`)
          .toContain(`<symbol id="${b.simbolo}"`);
      }
    }
  });
});

describe('bancoClaseEmoji', () => {
  it('devuelve el emoji de la clase de la entidad', () => {
    expect(bancoClaseEmoji('Efectivo')).toBe('💵');
    expect(bancoClaseEmoji('Bancolombia')).toBe('🏦');
    expect(bancoClaseEmoji('Nequi')).toBe('📱');
  });

  it('entidad desconocida cae al emoji de "otro"', () => {
    expect(bancoClaseEmoji('Banco Inventado')).toBe('🔹');
  });
});

describe('los bancos para escoger (ADR 315)', () => {
  const ids = lista => lista.map(b => b.id);
  const EN_ORDEN = ['Nequi', 'Daviplata', 'Bancolombia', 'Davivienda', 'Nubank', 'BBVA Colombia', 'Banco de Bogotá', 'Banco Popular', 'Banco AV Villas', 'Banco de Occidente', 'Lulo Bank', 'PayPal', 'Mercado Pago'];

  it('salen los más usados primero, con PayPal y Mercado Pago', () => {
    expect(ids(entidadesParaEscoger())).toEqual(EN_ORDEN);
    expect(ids(bancosParaEscoger())).toEqual(['Efectivo', ...EN_ORDEN, 'Otro']);
  });

  it('el que ya no atiende solo sale si es el que está puesto, y conserva su logo', () => {
    expect(ids(bancosParaEscoger('Scotiabank Colpatria'))).toContain('Scotiabank Colpatria');
    expect(ids(entidadesParaEscoger('Scotiabank Colpatria'))).toHaveLength(14);
    expect(bancoAvatar('Scotiabank Colpatria')).toContain('#b-scotiabank-colpatria');
  });

  it('donde la persona ya tiene una cuenta va de primero; una archivada no cuenta', () => {
    const cuentas = [{ banco: 'Lulo Bank' }, { banco: 'Bancolombia', activa: true }, { banco: 'Banco Popular', activa: false }, { banco: 'Efectivo' }];
    expect(ids(entidadesParaEscoger(null, cuentas)).slice(0, 4)).toEqual(['Bancolombia', 'Lulo Bank', 'Nequi', 'Daviplata']);
    expect(entidadesParaEscoger(null, cuentas)).toHaveLength(13);
    // PayPal no presta en Colombia: tenerlo no lo sube.
    expect(ids(entidadesParaEscoger(null, [{ banco: 'PayPal' }, { banco: 'Mercado Pago' }])).slice(0, 2)).toEqual(['Mercado Pago', 'Nequi']);
  });

  it('bajo el logo va el nombre que cabe', () => {
    expect(EN_ORDEN.map(nombreCortoBanco)).toEqual(['Nequi', 'Daviplata', 'Bancolombia', 'Davivienda', 'Nu', 'BBVA', 'Bogotá', 'Popular', 'AV Villas', 'Occidente', 'Lulo Bank', 'PayPal', 'Mercado Pago']);
    expect(nombreCortoBanco('Cooperativa Confiar')).toBe('Cooperativa Confiar');
  });
});
