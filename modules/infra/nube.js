/**
 * infra/nube.js - cliente mínimo de Supabase para la nube de Finko (NUBE.1,
 * NUBE.2 y NUBE.2b, ADR 096).
 *
 * Sin librería: la autenticación y la API de datos de Supabase son REST, y
 * para lo que usa la nube (pedir el acceso por correo, entrar, renovar la
 * sesión, leer o escribir registros y borrar la cuenta) alcanza con
 * `fetch`. Menos código de terceros dentro del repo (ADN 1, SECURITY.md
 * sección 4).
 *
 * La sesión (`fk_nube`) y el libro de sincronización (`fk_nube_sync`) viven
 * en sus propias claves, fuera de `fk_v1`: son de este dispositivo y no
 * viajan. El motor de sincronización, puro, está en `infra/nube-sync.js`.
 */

export const NUBE_URL = 'https://dqfpryvnerbluxmboick.supabase.co';

/**
 * Clave pública del proyecto. Va en el cliente por diseño: la barrera son
 * las reglas RLS de cada tabla (SECURITY.md sección 8). La secreta nunca.
 */
export const NUBE_CLAVE_PUBLICA = 'sb_publishable_RtnCD5_Ds3EA0ENJa340Fg_pL8_9goY';

/** Clave de localStorage de la sesión de este dispositivo. */
export const SESION_KEY = 'fk_nube';

/** Segundos antes del vencimiento en que el token se renueva. */
const _MARGEN_S = 60;

/**
 * @typedef {Object} SesionNube
 * @property {string} access_token
 * @property {string} refresh_token
 * @property {number} expires_at   - segundos Unix.
 * @property {string} usuario      - id del usuario en Supabase.
 * @property {string} email
 * @property {boolean} [porDecidir] - recién entró: falta comparar con la nube.
 */

/** Error con un código que la vista traduce a un mensaje humano. */
export class ErrorNube extends Error {
  /**
   * @param {'no-invitado'|'codigo-invalido'|'demasiados-intentos'|'sin-red'|'sesion-vencida'|'sin-sesion'|'servidor'
   *   |'vinculo-invalido'|'nino-sin-sincronizar'|'fuera-del-nino'} codigo
   * @param {string} [detalle]
   */
  constructor(codigo, detalle = '') {
    super(detalle || codigo);
    this.name = 'ErrorNube';
    this.codigo = codigo;
  }
}

// ── SESIÓN ────────────────────────────────────────────────────────

/** @returns {SesionNube | null} */
export function leerSesion() {
  try {
    const s = JSON.parse(localStorage.getItem(SESION_KEY) ?? 'null');
    return s && s.access_token && s.refresh_token ? s : null;
  } catch {
    return null;
  }
}

/** @param {SesionNube} sesion */
export function guardarSesion(sesion) {
  localStorage.setItem(SESION_KEY, JSON.stringify(sesion));
}

/** Olvida la sesión de este dispositivo, sin avisarle al servidor. */
export function olvidarSesion() {
  localStorage.removeItem(SESION_KEY);
}

/**
 * Lee `sub` y `email` del token sin verificarlo: la firma la verifica
 * Supabase en cada pedido; acá solo se muestra a quién pertenece.
 * @param {string} token
 * @returns {{ sub?: string, email?: string, exp?: number }}
 */
export function leerToken(token) {
  try {
    const parte = String(token).split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(Array.from(atob(parte), c => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`).join(''));
    return JSON.parse(json);
  } catch {
    return {};
  }
}

/**
 * Arma la sesión desde la respuesta de Supabase (verificar o renovar).
 * @param {any} r
 * @param {number} [ahora] - segundos Unix.
 * @returns {SesionNube}
 */
// ── ESTADO DE LA SINCRONIZACIÓN (ADR 121 D2) ─────────────────────

/**
 * Lo último que se sabe de la sincronización, para quien lo muestra fuera de
 * Ajustes (la hoja del avatar). Lo anota `config/nube.js` cada vez que cambia.
 */
const _sync = { ultimaSubida: '', pendiente: false };

/** @param {{ ultimaSubida?: string, pendiente?: boolean }} cambios */
export function anotarEstadoSync(cambios) {
  Object.assign(_sync, cambios);
}

/** @returns {{ ultimaSubida: string, pendiente: boolean }} */
export function estadoSync() {
  return { ..._sync };
}

/**
 * "hace un momento", "hace 5 min", "hace 2 h" o la fecha. Vivía en la vista
 * de la nube de Ajustes; sube acá porque también la usa la hoja del avatar.
 * @param {string} iso
 * @param {Date} [ahora]
 */
export function haceCuanto(iso, ahora = new Date()) {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return '';
  const min = Math.floor((ahora.getTime() - t) / 60000);
  if (min < 1) return 'hace un momento';
  if (min < 60) return `hace ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = new Date(t);
  return `el ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

export function sesionDesdeRespuesta(r, ahora = Math.floor(Date.now() / 1000)) {
  const datos = leerToken(r.access_token);
  return {
    access_token:  r.access_token,
    refresh_token: r.refresh_token,
    expires_at:    Number(r.expires_at) || ahora + (Number(r.expires_in) || 3600),
    usuario:       r.user?.id ?? datos.sub ?? '',
    email:         r.user?.email ?? datos.email ?? '',
  };
}

/**
 * El enlace del correo vuelve a Finko con la sesión en el hash
 * (`#access_token=...&refresh_token=...`), que choca con las rutas de la
 * app. Se llama en el arranque, antes del router: guarda la sesión y deja
 * el hash en `#config`. Devuelve qué encontró.
 *
 * @param {Location} [loc]
 * @returns {'sesion'|'error'|null}
 */
export function capturarEnlaceDeAcceso(loc = location) {
  const hash = String(loc.hash || '');
  if (!hash.includes('access_token=') && !hash.includes('error_description=')) return null;
  const p = new URLSearchParams(hash.slice(1));
  const destino = `${loc.pathname}${loc.search}#config`;
  history.replaceState(null, '', destino);
  if (!p.get('access_token') || !p.get('refresh_token')) {
    _resultadoEnlace = 'error';
    return 'error';
  }
  guardarSesion({
    ...sesionDesdeRespuesta(Object.fromEntries(p)),
    porDecidir: true,
  });
  _resultadoEnlace = 'sesion';
  return 'sesion';
}

/** @type {'sesion'|'error'|null} */
let _resultadoEnlace = null;

/** Qué encontró `capturarEnlaceDeAcceso()` en este arranque. */
export function resultadoEnlace() {
  return _resultadoEnlace;
}

// ── PEDIDOS ──────────────────────────────────────────────────────

/** Los avisos que pueden lanzar las funciones de la familia. */
const _ERRORES_FUNCION = new Set(['codigo-invalido', 'vinculo-invalido', 'nino-sin-sincronizar', 'fuera-del-nino', 'sin-sesion']);

/**
 * @param {string} ruta
 * @param {RequestInit & { token?: string }} opciones
 */
async function _pedir(ruta, { token, headers = {}, ...resto } = {}) {
  let res;
  try {
    res = await fetch(`${NUBE_URL}${ruta}`, {
      ...resto,
      headers: {
        apikey: NUBE_CLAVE_PUBLICA,
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    });
  } catch (err) {
    throw new ErrorNube('sin-red', String(err?.message ?? err));
  }
  if (res.ok) return res.status === 204 ? null : res.text().then(t => (t ? JSON.parse(t) : null));

  let cuerpo = {};
  try { cuerpo = await res.json(); } catch { /* cuerpo vacío */ }
  const codigo = cuerpo.error_code ?? cuerpo.code ?? '';
  const detalle = cuerpo.msg ?? cuerpo.message ?? cuerpo.error_description ?? `HTTP ${res.status}`;
  // Las funciones de la familia (supabase/002-familia.sql) avisan con un
  // mensaje propio.
  if (codigo === 'P0001' && _ERRORES_FUNCION.has(detalle)) throw new ErrorNube(detalle, detalle);
  if (res.status === 429 || codigo === 'over_email_send_rate_limit') throw new ErrorNube('demasiados-intentos', detalle);
  if (codigo === 'otp_disabled' || codigo === 'signup_disabled' || /signups not allowed/i.test(detalle)) {
    throw new ErrorNube('no-invitado', detalle);
  }
  if (codigo === 'otp_expired' || (ruta.startsWith('/auth/v1/verify') && res.status < 500)) {
    throw new ErrorNube('codigo-invalido', detalle);
  }
  throw new ErrorNube('servidor', detalle);
}

/**
 * Manda el correo de acceso. Si el correo no tiene cuenta, la crea: el
 * registro es abierto (ADR 096, resolución del 2026-12-19). Si el proyecto
 * tiene el registro apagado, responde `no-invitado`.
 *
 * @param {string} email
 * @param {string} [volverA] - adónde lleva el enlace del correo.
 */
export async function pedirAcceso(email, volverA = `${location.origin}${location.pathname}`) {
  await _pedir(`/auth/v1/otp?redirect_to=${encodeURIComponent(volverA)}`, {
    method: 'POST',
    body: JSON.stringify({ email: String(email).trim(), create_user: true }),
  });
}

/**
 * Entra con el código del correo.
 * @param {string} email
 * @param {string} codigo
 * @returns {Promise<SesionNube>}
 */
export async function entrarConCodigo(email, codigo) {
  const r = await _pedir('/auth/v1/verify', {
    method: 'POST',
    body: JSON.stringify({ type: 'email', email: String(email).trim(), token: String(codigo).replace(/\s/g, '') }),
  });
  const sesion = { ...sesionDesdeRespuesta(r), porDecidir: true };
  guardarSesion(sesion);
  return sesion;
}

/**
 * Token vigente, renovándolo si está por vencer. Si la renovación falla
 * porque la sesión ya no existe, la olvida.
 * @param {number} [ahora] - segundos Unix.
 * @returns {Promise<SesionNube>}
 */
export async function sesionVigente(ahora = Math.floor(Date.now() / 1000)) {
  const s = leerSesion();
  if (!s) throw new ErrorNube('sin-sesion');
  if (s.expires_at - _MARGEN_S > ahora) return s;
  try {
    // Conserva lo que el dispositivo anotó en la sesión (porDecidir, ultimaSubida).
    const nueva = { ...s, ...(await _renovar(s, ahora)) };
    guardarSesion(nueva);
    return nueva;
  } catch (err) {
    if (err instanceof ErrorNube && err.codigo !== 'sin-red') {
      olvidarSesion();
      throw new ErrorNube('sesion-vencida', err.message);
    }
    throw err;
  }
}

/** Pide un token nuevo con el de renovación. */
async function _renovar(s, ahora) {
  const r = await _pedir('/auth/v1/token?grant_type=refresh_token', {
    method: 'POST',
    body: JSON.stringify({ refresh_token: s.refresh_token }),
  });
  return sesionDesdeRespuesta(r, ahora);
}

// ── SESIÓN DEL LECTOR (ADR 241, resolución del 2026-12-19) ────────

/**
 * Clave de localStorage de la sesión anónima que solo usa el lector con IA.
 * Va aparte de `fk_nube` a propósito: no es una cuenta, no sincroniza nada
 * y no aparece en Ajustes.
 */
export const LECTOR_KEY = 'fk_nube_lector';

function _leerLector() {
  try {
    const s = JSON.parse(localStorage.getItem(LECTOR_KEY) ?? 'null');
    return s && s.access_token && s.refresh_token ? s : null;
  } catch {
    return null;
  }
}

/**
 * Token para leer un recibo con IA, sin pedirle nada a la persona. Con cuenta,
 * el de la cuenta. Sin cuenta, una sesión anónima que Finko crea sola la
 * primera vez y renueva después. Así nadie tiene que registrarse para que la
 * IA lea, y la función `leer-recibo` sigue cerrada a quien no traiga un token
 * del proyecto.
 *
 * @param {number} [ahora] - segundos Unix.
 * @returns {Promise<SesionNube>}
 */
export async function sesionParaLeer(ahora = Math.floor(Date.now() / 1000)) {
  if (leerSesion()) return sesionVigente(ahora);
  const s = _leerLector();
  if (s && s.expires_at - _MARGEN_S > ahora) return s;
  if (s) {
    try {
      const nueva = await _renovar(s, ahora);
      localStorage.setItem(LECTOR_KEY, JSON.stringify(nueva));
      return nueva;
    } catch (err) {
      if (err instanceof ErrorNube && err.codigo === 'sin-red') throw err;
      localStorage.removeItem(LECTOR_KEY);
    }
  }
  const r = await _pedir('/auth/v1/signup', { method: 'POST', body: '{}' });
  const nueva = sesionDesdeRespuesta(r, ahora);
  localStorage.setItem(LECTOR_KEY, JSON.stringify(nueva));
  return nueva;
}

/**
 * Cierra la sesión: en este dispositivo o en todos. La local se olvida
 * aunque el servidor no conteste.
 * @param {{ todos?: boolean }} [opciones]
 */
export async function cerrarSesion({ todos = false } = {}) {
  const s = leerSesion();
  olvidarSesion();
  if (!s) return;
  try {
    await _pedir(`/auth/v1/logout?scope=${todos ? 'global' : 'local'}`, { method: 'POST', token: s.access_token });
  } catch { /* la sesión local ya se olvidó */ }
}

// ── REGISTROS (NUBE.2) ───────────────────────────────────────────

/** Clave de localStorage del libro de sincronización de este dispositivo. */
export const LIBRO_KEY = 'fk_nube_sync';

/** Filas por pedido, al bajar y al subir. */
const _LOTE = 500;

const _COLUMNAS = 'coleccion,id,datos,borrado,cambiado,version_schema,dispositivo,actualizado';

/** @returns {import('./nube-sync.js').Libro | null} */
export function leerLibro() {
  try {
    const l = JSON.parse(localStorage.getItem(LIBRO_KEY) ?? 'null');
    return l && typeof l.r === 'object' ? l : null;
  } catch {
    return null;
  }
}

/** @param {import('./nube-sync.js').Libro} libro */
export function guardarLibro(libro) {
  localStorage.setItem(LIBRO_KEY, JSON.stringify(libro));
}

export function olvidarLibro() {
  localStorage.removeItem(LIBRO_KEY);
}

/** ¿Hay algo del usuario en la nube? */
export async function hayRegistros() {
  const s = await sesionVigente();
  const filas = await _pedir('/rest/v1/registros?select=id&borrado=eq.false&limit=1', { token: s.access_token });
  return Array.isArray(filas) && filas.length > 0;
}

/**
 * El último cambio en la nube: cuándo y desde qué dispositivo.
 * @returns {Promise<{ actualizado: string, dispositivo?: string } | null>}
 */
export async function ultimoCambioNube() {
  const s = await sesionVigente();
  const filas = await _pedir('/rest/v1/registros?select=actualizado,dispositivo&order=actualizado.desc&limit=1', {
    token: s.access_token,
  });
  return Array.isArray(filas) && filas.length ? filas[0] : null;
}

/**
 * Baja lo que cambió en la nube desde `desde` (todo si es null), en orden.
 * @param {string|null} desde - ISO.
 * @returns {Promise<import('./nube-sync.js').Fila[]>}
 */
export async function bajarRegistros(desde) {
  const s = await sesionVigente();
  const filtro = desde ? `&actualizado=gt.${encodeURIComponent(desde)}` : '';
  const todas = [];
  for (let offset = 0; ; offset += _LOTE) {
    const lote = await _pedir(
      `/rest/v1/registros?select=${_COLUMNAS}${filtro}&order=actualizado.asc&limit=${_LOTE}&offset=${offset}`,
      { token: s.access_token },
    );
    if (!Array.isArray(lote)) break;
    todas.push(...lote);
    if (lote.length < _LOTE) break;
  }
  return todas;
}

/**
 * Sube filas: crea o reemplaza cada registro del usuario.
 * @param {import('./nube-sync.js').Fila[]} filas
 */
export async function subirRegistros(filas) {
  const s = await sesionVigente();
  for (let i = 0; i < filas.length; i += _LOTE) {
    const lote = filas.slice(i, i + _LOTE).map(f => ({ ...f, usuario: s.usuario }));
    await _pedir('/rest/v1/registros?on_conflict=usuario,coleccion,id', {
      method: 'POST',
      token: s.access_token,
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(lote),
    });
  }
}

/** Borra todo lo del usuario en la nube. */
export async function borrarRegistros() {
  const s = await sesionVigente();
  await _pedir(`/rest/v1/registros?usuario=eq.${encodeURIComponent(s.usuario)}`, {
    method: 'DELETE',
    token: s.access_token,
  });
}

/**
 * Borra la cuenta completa (NUBE.2b): el usuario de autenticación y, en
 * cascada, todo lo suyo en la nube. La función del servidor
 * (`supabase/003-borrar-cuenta.sql`) solo borra a quien la llama, con su
 * propio token: la clave secreta no hace falta. La sesión de este
 * dispositivo se olvida, porque ya no existe.
 */
export async function borrarCuenta() {
  const s = await sesionVigente();
  await _pedir('/rest/v1/rpc/borrar_mi_cuenta', { method: 'POST', token: s.access_token, body: '{}' });
  olvidarSesion();
}

// ── LEER UN RECIBO CON IA (LEC.8, ADR 241) ────────────────────────

/**
 * Manda la foto de un recibo a la función `leer-recibo`
 * (supabase/funciones/leer-recibo.js), que la lee con un modelo de visión
 * abierto (Qwen en Groq) y devuelve el texto. Va con un token del proyecto
 * (`sesionParaLeer()`): la clave del modelo vive solo en Supabase.
 *
 * @param {string} imagen - data URL JPEG.
 * @param {{ senal?: AbortSignal }} [opciones]
 * @returns {Promise<string>} el texto del recibo, línea por línea.
 */
export async function leerReciboEnLaNube(imagen, { senal } = {}) {
  const s = await sesionParaLeer();
  const r = await _pedir('/functions/v1/leer-recibo', {
    method: 'POST',
    token: s.access_token,
    body: JSON.stringify({ imagen }),
    signal: senal,
  });
  const texto = typeof r?.texto === 'string' ? r.texto.trim() : '';
  if (!texto) throw new ErrorNube('servidor', 'la función no devolvió texto');
  return texto;
}

// ── FAMILIA (NUBE.3) ─────────────────────────────────────────────

/** Clave de localStorage del vínculo del teléfono de un niño. */
export const VINCULO_KEY = 'fk_nube_nino';

/** @returns {{ token: string, ninoId: string } | null} */
export function leerVinculo() {
  try {
    const v = JSON.parse(localStorage.getItem(VINCULO_KEY) ?? 'null');
    return v && v.token && v.ninoId ? v : null;
  } catch {
    return null;
  }
}

/** @param {{ token: string, ninoId: string }} v */
export function guardarVinculo(v) {
  localStorage.setItem(VINCULO_KEY, JSON.stringify(v));
}

export function olvidarVinculo() {
  localStorage.removeItem(VINCULO_KEY);
}

/**
 * El padre pide un código para el teléfono de un niño que ya está en su nube.
 * @param {string} ninoId
 * @param {object} autorizacion - lo que aceptó, con versión y fecha.
 * @returns {Promise<string>} el código de 8 letras.
 */
export async function crearCodigoNino(ninoId, autorizacion) {
  const s = await sesionVigente();
  return _pedir('/rest/v1/rpc/crear_codigo_nino', {
    method: 'POST',
    token: s.access_token,
    body: JSON.stringify({ p_nino_id: ninoId, p_autorizacion: autorizacion }),
  });
}

/**
 * El teléfono del niño canjea el código: sin sesión, solo con la clave pública.
 * @param {string} codigo
 * @param {string} dispositivo
 * @returns {Promise<{ token: string, ninoId: string }>}
 */
export async function canjearCodigoNino(codigo, dispositivo) {
  const filas = await _pedir('/rest/v1/rpc/canjear_codigo_nino', {
    method: 'POST',
    body: JSON.stringify({ p_codigo: String(codigo), p_dispositivo: dispositivo }),
  });
  const f = Array.isArray(filas) ? filas[0] : filas;
  if (!f?.token || !f?.nino) throw new ErrorNube('codigo-invalido');
  return { token: f.token, ninoId: f.nino };
}

/**
 * Lo que baja el teléfono del niño: su perfil y lo suyo, desde `desde`.
 * @param {string} token
 * @param {string|null} desde
 * @returns {Promise<import('./nube-sync.js').Fila[]>}
 */
export async function ninoBajar(token, desde) {
  const todas = [];
  for (let offset = 0; ; offset += _LOTE) {
    const lote = await _pedir('/rest/v1/rpc/nino_bajar', {
      method: 'POST',
      body: JSON.stringify({ p_token: token, p_desde: desde, p_offset: offset }),
    });
    if (!Array.isArray(lote)) break;
    todas.push(...lote);
    if (lote.length < _LOTE) break;
  }
  return todas;
}

/**
 * Lo que sube el teléfono del niño. La función rechaza lo que no es suyo.
 * @param {string} token
 * @param {import('./nube-sync.js').Fila[]} filas
 */
export async function ninoSubir(token, filas) {
  for (let i = 0; i < filas.length; i += _LOTE) {
    await _pedir('/rest/v1/rpc/nino_subir', {
      method: 'POST',
      body: JSON.stringify({ p_token: token, p_filas: filas.slice(i, i + _LOTE) }),
    });
  }
}

/**
 * Los teléfonos vinculados del padre.
 * @returns {Promise<{ nino_id: string, dispositivo?: string, creado: string, ultimo_uso?: string }[]>}
 */
export async function vinculosNino() {
  const s = await sesionVigente();
  const filas = await _pedir('/rest/v1/vinculos_nino?select=nino_id,dispositivo,creado,ultimo_uso&order=creado.desc', {
    token: s.access_token,
  });
  return Array.isArray(filas) ? filas : [];
}

/** Desvincula los teléfonos de un niño: dejan de sincronizar. */
export async function desvincularNino(ninoId) {
  const s = await sesionVigente();
  await _pedir(`/rest/v1/vinculos_nino?nino_id=eq.${encodeURIComponent(ninoId)}`, {
    method: 'DELETE',
    token: s.access_token,
  });
}

// ── DECISIONES PURAS ─────────────────────────────────────────────

/** Colecciones que cuentan como "datos" del usuario. */
const _COLECCIONES = [
  'cuentas', 'ingresos', 'ingresosPuntuales', 'transferencias', 'gastos', 'compromisos',
  'metas', 'apartados', 'presupuestos', 'personales', 'inversiones', 'perfiles', 'ajustesSaldo',
];

/**
 * ¿Hay algo que perder en este dispositivo? Un estado recién instalado (o
 * solo con el onboarding) no tiene registros.
 * @param {any} estado
 */
export function hayDatosLocales(estado) {
  return _COLECCIONES.some(c => Array.isArray(estado?.[c]) && estado[c].length > 0);
}

/**
 * Qué hacer al entrar: subir lo de acá, traer lo de la nube o preguntar.
 * Nunca se pisa nada sin preguntar cuando los dos lados tienen datos.
 * @param {{ local: any, hayEnNube: boolean }} p
 * @returns {'subir'|'traer'|'preguntar'}
 */
export function decidirAlEntrar({ local, hayEnNube }) {
  if (!hayEnNube) return 'subir';
  if (!hayDatosLocales(local)) return 'traer';
  return 'preguntar';
}

/**
 * Nombre corto del dispositivo, para decir de dónde viene un respaldo.
 * @param {string} [ua]
 */
export function nombreDispositivo(ua = typeof navigator !== 'undefined' ? navigator.userAgent : '') {
  if (/iPhone/i.test(ua)) return 'iPhone';
  if (/iPad/i.test(ua)) return 'iPad';
  if (/Android/i.test(ua)) return /Mobile/i.test(ua) ? 'Celular Android' : 'Tableta Android';
  if (/Windows/i.test(ua)) return 'Computador Windows';
  if (/Mac OS X|Macintosh/i.test(ua)) return 'Mac';
  if (/Linux/i.test(ua)) return 'Computador Linux';
  return 'Otro dispositivo';
}
