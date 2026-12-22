/**
 * voz.js - oír a la persona con el reconocimiento de voz del navegador
 * (ADR 242, ADR 275 D8). Lo usan la hoja de dictar y "¿Qué anotamos?".
 *
 * El navegador decide dónde se convierte la voz en texto (en Chrome y
 * Safari, en los servidores de Google o de Apple). Sin DOM: quien llama
 * pinta lo que se oye y lo que falla.
 */

/** El reconocimiento de voz del navegador, si lo hay (Chrome, Safari). */
const _Reconocedor = () => globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition ?? null;

/** ¿Este navegador sabe escuchar? */
export const hayVoz = () => Boolean(_Reconocedor());

/**
 * Pide el micrófono con `getUserMedia` cuando la voz respondió `not-allowed`
 * (2026-12-20): en Android, Chrome puede negar la voz sin mostrar la
 * pregunta del permiso; `getUserMedia` sí la muestra. Suelta el micrófono
 * enseguida y dice si quedó permitido.
 * @returns {Promise<'si'|'no'|'sin-microfono'>}
 */
async function _pedirMicrofono() {
  try {
    const flujo = await globalThis.navigator.mediaDevices.getUserMedia({ audio: true });
    flujo.getTracks().forEach(pista => pista.stop());
    return 'si';
  } catch (e) {
    return e?.name === 'NotFoundError' ? 'sin-microfono' : 'no';
  }
}

/**
 * Empieza a oír. Si la voz dice `not-allowed`, pide el permiso una vez y
 * vuelve a empezar sola.
 *
 * `terminar()` no espera al navegador (2026-12-20): en algunos teléfonos
 * `stop()` no corta la escucha ni avisa `onend`. Suelta el micrófono con
 * `abort()` y entrega lo que ya oyó. `soltar()` lo suelta sin entregar nada.
 *
 * @param {{ alOir: (texto: string) => void, alTerminar: (r: { oido: string, fallo: string }) => void }} avisos
 *   `fallo`: el código del navegador; o `voz-negada` (con permiso y aun así
 *   dijo que no), `no-arranca` o '' si no falló. `alTerminar` llega una sola vez.
 * @returns {{ terminar: () => void, soltar: () => void }}
 */
export function escuchar({ alOir, alTerminar }) {
  let vivo = true;
  let actual = null;
  let oido = '';
  let yaPidio = false;

  const desconectar = (abortar) => {
    const era = actual;
    actual = null;
    if (!era) return;
    era.onresult = null;
    era.onerror = null;
    era.onend = null;
    if (abortar) try { era.abort(); } catch { try { era.stop(); } catch { /* ya había parado */ } }
  };
  const entregar = (fallo) => {
    if (!vivo) return;
    vivo = false;
    alTerminar({ oido, fallo });
  };

  const empezar = () => {
    const Reconocedor = _Reconocedor();
    let fallo = '';
    actual = new Reconocedor();
    actual.lang = 'es-CO';
    actual.interimResults = true;
    actual.continuous = false;
    actual.maxAlternatives = 1;
    actual.onresult = (e) => {
      oido = Array.from(e.results).map(r => r[0]?.transcript ?? '').join(' ').trim();
      alOir(oido);
    };
    actual.onerror = (e) => { fallo = e?.error ?? 'otro'; };
    actual.onend = async () => {
      desconectar(false);
      if (oido || fallo !== 'not-allowed') { entregar(oido ? '' : fallo); return; }
      if (yaPidio) { entregar('voz-negada'); return; }
      if (!globalThis.navigator?.mediaDevices?.getUserMedia) { entregar(fallo); return; }
      yaPidio = true;
      const permiso = await _pedirMicrofono();
      if (!vivo) return;
      if (permiso === 'si') empezar();
      else entregar(permiso === 'sin-microfono' ? 'audio-capture' : 'not-allowed');
    };
    try {
      actual.start();
    } catch {
      desconectar(false);
      // Un instante después: quien llama ya tiene con qué soltarla.
      queueMicrotask(() => entregar('no-arranca'));
    }
  };
  empezar();

  return {
    terminar: () => { desconectar(true); entregar(oido ? '' : 'aborted'); },
    soltar: () => { vivo = false; desconectar(true); },
  };
}
