import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { normalizarAlias, resolverMarca, tejaMarca, marcasDeCategoriaAgenda, marcaPorId, marcaEnCategoriaAgenda, nombreDelServicio, servicioPorNombre } from '../../modules/infra/marcas.js';
import { MARCAS, BANCOS_CO } from '../../modules/core/constants.js';

/**
 * MK.2 (ADR 025 D4): resolución de marca por nombre libre. resolverMarca()
 * compara aliases normalizados por palabra o frase completa contra el texto
 * del usuario, buscando primero en MARCAS y después en bancos y billeteras
 * de BANCOS_CO. tejaMarca() es el render único de la teja (D1).
 */

describe('normalizarAlias', () => {
  it('pasa a minúsculas y quita tildes y diacríticos', () => {
    expect(normalizarAlias('Telefonía Móvil')).toBe('telefonia movil');
    expect(normalizarAlias('EDUCACIÓN')).toBe('educacion');
  });

  it('colapsa signos y símbolos a un espacio', () => {
    expect(normalizarAlias('Disney+ Premium')).toBe('disney premium');
    expect(normalizarAlias('  Netflix - plan (familiar) ')).toBe('netflix plan familiar');
  });

  it('con entrada vacía o nula devuelve cadena vacía', () => {
    expect(normalizarAlias('')).toBe('');
    expect(normalizarAlias(null)).toBe('');
    expect(normalizarAlias(undefined)).toBe('');
  });
});

describe('resolverMarca - marcas globales', () => {
  it('resuelve el nombre exacto de la marca', () => {
    expect(resolverMarca('Netflix')?.id).toBe('netflix');
    expect(resolverMarca('Spotify')?.id).toBe('spotify');
  });

  it('resuelve la marca dentro de una frase ("Netflix Premium")', () => {
    expect(resolverMarca('Netflix Premium')?.id).toBe('netflix');
    expect(resolverMarca('Plan familiar de Spotify')?.id).toBe('spotify');
  });

  it('normaliza mayúsculas y signos antes de comparar', () => {
    expect(resolverMarca('NETFLIX')?.id).toBe('netflix');
    expect(resolverMarca('Disney+')?.id).toBe('disneyplus');
    expect(resolverMarca('disney plus')?.id).toBe('disneyplus');
  });

  it('matchea aliases de frase completa ("Mercado Pago", "mercadopago")', () => {
    expect(resolverMarca('Cuota Mercado Pago')?.id).toBe('mercadopago');
    expect(resolverMarca('mercadopago')?.id).toBe('mercadopago');
  });

  it('el orden del catálogo decide: "Google Gemini" es Gemini, "Google One" es Google', () => {
    expect(resolverMarca('Google Gemini')?.id).toBe('gemini');
    expect(resolverMarca('Google One')?.id).toBe('google');
  });

  it('match por palabra completa, nunca substring ("clarooscuro" no es Claro)', () => {
    expect(resolverMarca('clarooscuro')).toBeNull();
    expect(resolverMarca('reclamo del servicio')).toBeNull();
    expect(resolverMarca('Claro hogar')?.id).toBe('claro');
  });

  it('sin match devuelve null (fallback a la teja de categoría)', () => {
    expect(resolverMarca('Arriendo')).toBeNull();
    expect(resolverMarca('Tarjeta Visa')).toBeNull();
  });

  it('con entrada vacía o nula devuelve null', () => {
    expect(resolverMarca('')).toBeNull();
    expect(resolverMarca('   ')).toBeNull();
    expect(resolverMarca(null)).toBeNull();
    expect(resolverMarca(undefined)).toBeNull();
  });
});

describe('resolverMarca - bancos y billeteras (BANCOS_CO)', () => {
  it('una deuda que nombra un banco hereda su identidad', () => {
    const m = resolverMarca('Tarjeta Bancolombia');
    expect(m?.id).toBe('Bancolombia');
    expect(m?.iniciales).toBe('BC');
  });

  it('una deuda que nombra una billetera con glifo trae su simbolo', () => {
    expect(resolverMarca('Crédito Nequi')?.simbolo).toBe('b-nequi');
  });

  it('respeta los aliases cortos del catálogo de bancos', () => {
    expect(resolverMarca('Tarjeta BBVA')?.id).toBe('BBVA Colombia');
    expect(resolverMarca('Crédito Colpatria')?.id).toBe('Scotiabank Colpatria');
    expect(resolverMarca('Tarjeta Nu')?.id).toBe('Nubank');
  });

  it('las tildes del nombre del banco no impiden el match', () => {
    expect(resolverMarca('Cuota Banco de Bogotá')?.id).toBe('Banco de Bogotá');
    expect(resolverMarca('cuota banco de bogota')?.id).toBe('Banco de Bogotá');
  });

  it('Efectivo y Otro nunca matchean ("otro" es palabra común)', () => {
    expect(resolverMarca('Otro gasto')).toBeNull();
    expect(resolverMarca('Pago en efectivo')).toBeNull();
  });
});

describe('MARCAS - integridad del catálogo', () => {
  it('color y texto son hex válidos en toda entrada', () => {
    for (const m of MARCAS) {
      expect(m.color, `${m.id}: color`).toMatch(/^#[0-9a-fA-F]{6}$/);
      expect(m.texto, `${m.id}: texto`).toMatch(/^#[0-9a-fA-F]{6}$/);
    }
  });

  it('toda entrada tiene iniciales de fallback (ADR 025 D2)', () => {
    for (const m of MARCAS) {
      expect(typeof m.iniciales, `${m.id}: iniciales`).toBe('string');
      expect(m.iniciales.length, `${m.id}: iniciales no vacias`).toBeGreaterThan(0);
    }
  });

  it('todo alias viene ya normalizado (minúsculas, sin tildes, sin signos)', () => {
    for (const m of MARCAS) {
      expect(Array.isArray(m.aliases) && m.aliases.length > 0, `${m.id}: aliases`).toBe(true);
      for (const alias of m.aliases) {
        expect(alias, `${m.id}: alias "${alias}" sin normalizar`).toBe(normalizarAlias(alias));
      }
    }
  });

  // Mercado Pago y PayPal son las dos cosas: una cuenta y la marca que sale en un cobro (ADR 315).
  it('ningún alias se repite entre marcas ni choca con un banco', () => {
    const vistos = new Map();
    const registrar = (alias, dueno) => {
      expect(vistos.has(alias), `alias "${alias}" repetido: ${vistos.get(alias)} y ${dueno}`).toBe(false);
      vistos.set(alias, dueno);
    };
    for (const m of MARCAS) {
      for (const alias of m.aliases) registrar(alias, m.id);
    }
    for (const b of BANCOS_CO) {
      if ((b.clase !== 'banco' && b.clase !== 'billetera') || b.tambienCobra) continue;
      registrar(normalizarAlias(b.id), b.id);
      for (const alias of b.aliases ?? []) registrar(alias, b.id);
    }
  });

  it('todo simbolo declarado existe como <symbol> b-* en el sprite de index.html', () => {
    const indexHtml = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
    for (const m of MARCAS) {
      if ('simbolo' in m) {
        expect(m.simbolo, `${m.id}: prefijo b-`).toMatch(/^b-[a-z0-9-]+$/);
        expect(indexHtml, `${m.id}: falta <symbol id="${m.simbolo}"> en el sprite`)
          .toContain(`<symbol id="${m.simbolo}"`);
      }
    }
  });
});

describe('tejaMarca - render de la teja (ADR 025 D1)', () => {
  it('marca con simbolo renderiza el glifo del sprite', () => {
    const html = tejaMarca(MARCAS.find(m => m.id === 'netflix'));
    expect(html).toContain('<use href="#b-netflix"/>');
    expect(html).toContain('bank-avatar__glifo');
    expect(html).toContain('background:#E50914');
  });

  // BR.7: el logo de una marca llena la teja; un ícono de Finko (Efectivo)
  // conserva su margen.
  it('un logo de marca lleva la clase que lo hace llenar la teja; un ícono de Finko no', () => {
    expect(tejaMarca(MARCAS.find(m => m.id === 'disneyplus'))).toContain('bank-avatar__glifo--logo');
    const icono = tejaMarca({ color: '#123456', texto: '#ffffff', simbolo: 'i-saldo' });
    expect(icono).toContain('bank-avatar__glifo');
    expect(icono).not.toContain('bank-avatar__glifo--logo');
  });

  it('marca sin simbolo cae a las iniciales', () => {
    // Entrada sintética: el catálogo se va llenando de glifos y una marca
    // real sin símbolo deja de existir en cuanto llega su vector.
    const html = tejaMarca({ color: '#123456', texto: '#ffffff', iniciales: 'ZZ' });
    expect(html).toContain('ZZ');
    expect(html).toContain('background:#123456');
    expect(html).not.toContain('<use');
  });

  it('entrada null devuelve la teja genérica con "?" y gris', () => {
    const html = tejaMarca(null);
    expect(html).toContain('?');
    expect(html).toContain('background:#6B7280');
  });

  it('la teja se marca como decorativa (aria-hidden)', () => {
    expect(tejaMarca(MARCAS[0])).toContain('aria-hidden="true"');
  });
});

// ── SUS.1a (ADR 146 D3 y D4): el catálogo por categoría de gasto fijo ──

describe('MARCAS - tags y nombres (SUS.1a)', () => {
  const TAGS = new Set(['streaming', 'musica', 'ia', 'nube', 'telefonia', 'pagos', 'transporte', 'domicilios', 'gaming', 'educacion',
    // GF.1 (ADR 167 D5)
    'servicios', 'tv', 'internet', 'salud', 'seguros', 'gimnasio', 'movil', 'software', 'inversion']);

  it('toda marca declara sus tags, todos conocidos', () => {
    for (const m of MARCAS) {
      expect(Array.isArray(m.categorias), `${m.id}: categorias`).toBe(true);
      for (const t of m.categorias) expect(TAGS.has(t), `${m.id}: tag "${t}"`).toBe(true);
    }
  });

  it('el nombre de cada marca resuelve a esa misma marca (el fijo con plataforma se llama así)', () => {
    for (const m of MARCAS) {
      expect(resolverMarca(m.nombre)?.id, `${m.nombre}`).toBe(m.id);
    }
  });

  it('los ids no se repiten', () => {
    const ids = MARCAS.map(m => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('el nombre compuesto gana a la genérica que contiene', () => {
    expect(resolverMarca('YouTube Music Premium')?.id).toBe('youtubemusic');
    expect(resolverMarca('YouTube Premium')?.id).toBe('youtube');
    expect(resolverMarca('Apple TV+')?.id).toBe('appletv');
    expect(resolverMarca('Apple Music familiar')?.id).toBe('applemusic');
    expect(resolverMarca('Apple One')?.id).toBe('apple');
    expect(resolverMarca('Amazon Music Unlimited')?.id).toBe('amazonmusic');
    expect(resolverMarca('Amazon Prime')?.id).toBe('primevideo');
  });

  it('los vectores de Esteban (BR.6 y BR.6b) traen glifo y la teja usa el fondo del archivo', () => {
    // El `color` de la teja es el fondo del propio SVG (README de assets/svg
    // 6b): si divergen, se ve un marco de otro color alrededor del logo.
    // Apple Music es silueta monocroma: su `color` es el de la teja.
    const esperado = {
      chatgpt: '#000000', claro: '#cc2229', disneyplus: '#0f5a69', primevideo: '#0c7aff',
      rappi: '#f04e46', tigo: '#27348b', xbox: '#0f7c10',
      applemusic: '#fa243c', appletv: '#000000', deezer: '#ffffff', paramountplus: '#0064ff',
      spotify: '#1ed760',
      // MK.6: trece empresas dejan las iniciales.
      epm: '#008237', etb: '#ffffff', directv: '#031742', starlink: '#000000',
      movilexito: '#f7e036', virginmobile: '#ffffff', kalleymovil: '#ffffff',
      microsoft365: '#ffffff', mcafee: '#d9140e', vix: '#ffffff',
      winfutbol: '#ffffff', youtubemusic: '#ff0000', amazonmusic: '#ffffff',
    };
    for (const [id, fondo] of Object.entries(esperado)) {
      const m = MARCAS.find(x => x.id === id);
      expect(m.simbolo, id).toBe(`b-${id}`);
      expect(m.color.toLowerCase(), id).toBe(fondo);
      expect(tejaMarca(m)).toContain(`<use href="#b-${id}"/>`);
    }
  });

  it('las plataformas que esperan su vector siguen con iniciales', () => {
    for (const id of ['enel', 'roblox']) {
      const m = MARCAS.find(x => x.id === id);
      expect(m, id).toBeDefined();
      expect(m.simbolo, id).toBeUndefined();
      expect(tejaMarca(m)).toContain(`>${m.iniciales}</span>`);
    }
  });
});

describe('marcasDeCategoriaAgenda / marcaPorId / marcaEnCategoriaAgenda (SUS.1a)', () => {
  it('Streaming ofrece primero el video y después la música, sin repetir', () => {
    const ids = marcasDeCategoriaAgenda('Streaming').map(m => m.id);
    expect(ids.slice(0, 4)).toEqual(['netflix', 'primevideo', 'disneyplus', 'hbomax']);
    expect(ids).toContain('spotify');
    expect(ids.indexOf('spotify')).toBeGreaterThan(ids.indexOf('crunchyroll'));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('Suscripciones ofrece IA, nube, juegos, educación y domicilios', () => {
    const ids = marcasDeCategoriaAgenda('Suscripciones').map(m => m.id);
    for (const id of ['claude', 'chatgpt', 'icloud', 'playstation', 'duolingo', 'rappi']) expect(ids).toContain(id);
    expect(ids).not.toContain('netflix');
  });

  it('Celular e Internet y TV ofrecen los operadores (GF.1)', () => {
    // MK.3a (ADR 172 D1): los operadores solo móviles, después de los cuatro.
    expect(marcasDeCategoriaAgenda('Celular').map(m => m.id)).toEqual(['claro', 'movistar', 'tigo', 'etb', 'movilexito', 'virginmobile', 'kalleymovil']);
    expect(marcasDeCategoriaAgenda('Internet y TV').map(m => m.id)).toEqual(['claro', 'movistar', 'tigo', 'etb', 'directv', 'starlink']);
  });

  it('GF.1 (ADR 167 D5): las empresas colombianas de cada categoría', () => {
    const ids = (cat) => marcasDeCategoriaAgenda(cat).map(m => m.id);
    expect(ids('Servicios públicos').slice(0, 4)).toEqual(['epm', 'enel', 'vanti', 'eaab']);
    expect(ids('Medicina prepagada')).toEqual(['colsanitas', 'colmedica', 'sura', 'coomeva', 'allianz']);
    expect(ids('Seguros')).toEqual(['sura', 'allianz', 'segurosbolivar', 'mapfre', 'axacolpatria', 'hdi', 'segurosdelestado', 'previsora']);
    expect(ids('Gimnasio')).toEqual(['smartfit', 'bodytech', 'spinningcenter']);
    expect(ids('Streaming')).toContain('winfutbol');
  });

  it('GF.1: los aliases son frase propia; palabras comunes no pintan una empresa', () => {
    expect(resolverMarca('Pago EPM octubre')?.id).toBe('epm');
    expect(resolverMarca('factura codensa')?.id).toBe('enel');
    expect(resolverMarca('Parqueadero calle Bolívar')).toBeNull();
    expect(resolverMarca('Trámite del Estado')).toBeNull();
  });

  it('una categoría sin tags no ofrece nada', () => {
    expect(marcasDeCategoriaAgenda('Arriendo')).toEqual([]);
    expect(marcasDeCategoriaAgenda('')).toEqual([]);
    expect(marcasDeCategoriaAgenda(undefined)).toEqual([]);
  });

  it('marcaPorId devuelve la fila o null', () => {
    expect(marcaPorId('netflix')?.nombre).toBe('Netflix');
    expect(marcaPorId('no-existe')).toBeNull();
    expect(marcaPorId(null)).toBeNull();
  });

  it('marcaEnCategoriaAgenda solo acepta marcas de esa categoría', () => {
    expect(marcaEnCategoriaAgenda('netflix', 'Streaming')).toBe(true);
    expect(marcaEnCategoriaAgenda('spotify', 'Streaming')).toBe(true);
    expect(marcaEnCategoriaAgenda('netflix', 'Celular')).toBe(false);
    expect(marcaEnCategoriaAgenda('claro', 'Streaming')).toBe(false);
    expect(marcaEnCategoriaAgenda('', 'Streaming')).toBe(false);
    expect(marcaEnCategoriaAgenda(null, 'Streaming')).toBe(false);
  });
});


// ── MK.3a (ADR 172 D1 a D4): las marcas que faltaban ─────────────

describe('MK.3a - operadores móviles, software, Roblox y ViX', () => {
  const ids = (cat) => marcasDeCategoriaAgenda(cat).map(m => m.id);

  it('Suscripciones ofrece Microsoft 365, McAfee y Roblox; Streaming, ViX después de Crunchyroll', () => {
    expect(ids('Suscripciones')).toEqual(expect.arrayContaining(['microsoft365', 'mcafee', 'roblox']));
    expect(ids('Suscripciones').indexOf('roblox')).toBe(ids('Suscripciones').indexOf('xbox') + 1);
    expect(ids('Streaming').indexOf('vix')).toBe(ids('Streaming').indexOf('crunchyroll') + 1);
  });

  it('cada nombre resuelve a su marca, y los alias comunes no pintan una teja ajena', () => {
    expect(resolverMarca('Plan Móvil Éxito')?.id).toBe('movilexito');
    expect(resolverMarca('Recarga Virgin')?.id).toBe('virginmobile');
    expect(resolverMarca('Office 365 familia')?.id).toBe('microsoft365');
    expect(resolverMarca('ViX Premium')?.id).toBe('vix');
    expect(resolverMarca('Mercado en el Éxito')?.id).not.toBe('movilexito');
    expect(resolverMarca('Televisor Kalley')?.id).not.toBe('kalleymovil');
    expect(resolverMarca('Robux')?.id).not.toBe('roblox');
    expect(resolverMarca('Microsoft Store')?.id).not.toBe('microsoft365');
  });

  it('trii y Wenia son plataformas de inversión, fuera de los fijos', () => {
    expect(marcaPorId('trii')?.categorias).toEqual(['inversion']);
    expect(marcaPorId('wenia')?.categorias).toEqual(['inversion']);
    for (const cat of ['Celular', 'Suscripciones', 'Streaming', 'Internet y TV']) expect(ids(cat)).not.toContain('trii');
  });
});

// ── GAS.17 (ADR 198): las iniciales de una marca se leen (WCAG 1.4.3) ───

describe('GAS.17: las iniciales de las marcas con contraste AA', () => {
  const lum = (hex) => {
    const n = hex.replace('#', '');
    const c = [0, 2, 4].map(i => parseInt(n.slice(i, i + 2), 16) / 255)
      .map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const contraste = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };

  it('toda marca que se muestra con iniciales (sin logo dibujado) llega a 4,5:1', () => {
    const conIniciales = [...MARCAS, ...BANCOS_CO]
      .filter(m => !m.simbolo && /^#[0-9a-f]{6}$/i.test(m.color ?? '') && /^#[0-9a-f]{6}$/i.test(m.texto ?? ''));
    expect(conIniciales.length).toBeGreaterThan(5);
    const bajas = conIniciales
      .map(m => `${m.id}: ${m.texto} sobre ${m.color} = ${contraste(m.color, m.texto).toFixed(2)}`)
      .filter((_, i) => contraste(conIniciales[i].color, conIniciales[i].texto) < 4.5);
    expect(bajas).toEqual([]);
  });
});


// ── ADR 291: el servicio por su nombre corto ─────────────────────

describe('un servicio por su nombre corto o mal escrito (ADR 291)', () => {
  it.each([
    ['Win+', 'Win+ Fútbol'], ['win más', 'Win+ Fútbol'], ['win sport', 'Win+ Fútbol'], ['prime', 'Prime Video'], ['disney', 'Disney+'],
    ['hbo', 'HBO Max'], ['netflis', 'Netflix'], ['espotifai', 'Spotify'], ['yutú', 'YouTube'], ['gpt', 'ChatGPT'], ['epm', 'EPM'],
  ])('%s es %s', (corto, nombre) => {
    expect(nombreDelServicio(corto)).toBe(nombre);
    expect(resolverMarca(corto)?.nombre).toBe(nombre);
  });

  it('lo que también es otra cosa solo cuenta como nombre de un fijo', () => {
    for (const [corto, id] of [['Max', 'hbomax'], ['Amazon', 'primevideo'], ['Smart', 'smartfit'], ['Office', 'microsoft365']]) {
      expect(nombreDelServicio(corto), corto).toBe(corto);
      expect(resolverMarca(corto), corto).toBeNull();
      expect(servicioPorNombre(corto, { fijo: true })?.id, corto).toBe(id);
    }
    expect(servicioPorNombre('Suscripción de Max', { fijo: true })?.id).toBe('hbomax');
    expect(servicioPorNombre('Paseador de Max', { fijo: true })).toBeNull();
  });

  it.each(['Netflix con mi hermana', 'Netflix y Spotify', 'Netflix familiar', 'Game Pass', 'Prima', 'Carne prime', 'Windows', 'Almuerzo', ''])('"%s" se queda como se escribió', (nombre) => {
    expect(nombreDelServicio(nombre)).toBe(nombre);
  });

  it('un nombre corto no es de dos empresas', () => {
    const todos = MARCAS.flatMap(m => [...m.aliases, ...(m.aSolas ?? [])]);
    expect(todos.filter((a, i) => todos.indexOf(a) !== i)).toEqual([]);
    expect(todos.filter(a => normalizarAlias(a) !== a)).toEqual([]);
  });
});

// ── ADR 311: los logos, parejos y con brillo ─────────────────────

describe('el cuadro de una marca en el teléfono (ADR 311)', () => {
  const conLogo = [...MARCAS, ...BANCOS_CO].filter(m => m.simbolo?.startsWith('b-'));

  it('el dibujo no trae fondo: el color lo pone el cuadro', () => {
    const indexHtml = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
    for (const { simbolo } of conLogo) {
      const dibujo = indexHtml.match(new RegExp(`<symbol id="${simbolo}"[^>]*>(.*?)</symbol>`, 's'))?.[1] ?? '';
      expect(dibujo, simbolo).toMatch(/<(path|circle|polygon)/);
      expect(dibujo, simbolo).not.toMatch(/<rect[^>]*width="24"[^>]*height="24"/);
    }
  });

  it('cada logo lleva su medida; el que es cuadrado, la de siempre', () => {
    const medida = id => tejaMarca(conLogo.find(m => m.id === id)).match(/--fk-logo-escala:([\d.]+)/)?.[1];
    expect(medida('netflix')).toBe('0.74');
    expect(medida('Bancolombia')).toBe('0.84');
    expect(medida('duolingo')).toBe('1');
    expect(medida('spotify')).toBeUndefined();
  });

  it('el que pesa más de un lado se corre hasta verse en el centro', () => {
    const corrido = id => tejaMarca(conLogo.find(m => m.id === id)).match(/--fk-logo-corrido:([^;"]+)/)?.[1];
    expect(corrido('applemusic')).toBe('-3% 0');
    expect(corrido('Nequi')).toBe('-4.9% 0');
    expect(corrido('deezer')).toBe('0 4%');
    expect(corrido('spotify')).toBeUndefined();
  });

  it('cada cuadro trae los cuatro tonos de su color, y solo el blanco lleva borde', () => {
    const teja = id => tejaMarca(conLogo.find(m => m.id === id));
    expect(teja('netflix')).toMatch(/--marca-color:#[0-9a-f]{6};--marca-luz:#[0-9a-f]{6};--marca-base:#[0-9a-f]{6};--marca-hondo:#[0-9a-f]{6}/);
    expect(conLogo.filter(m => tejaMarca(m).includes('bank-avatar--claro')).map(m => m.color.toLowerCase())).toEqual(expect.arrayContaining(['#ffffff']));
    expect(teja('deezer')).toContain('bank-avatar--claro');
    expect(teja('uber')).not.toContain('bank-avatar--claro');
  });
});
