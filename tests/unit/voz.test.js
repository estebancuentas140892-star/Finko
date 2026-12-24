/** voz.test.js - oír a la persona y soltar el micrófono (ADR 275 D8). */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { hayVoz, escuchar } from '../../modules/ui/voz.js';

let oidos;
class Reconocedor {
  constructor() { oidos.push(this); }
  start() {}
  stop() {}
  abort() { this.suelto = true; }
}
const decir = (r, texto) => r.onresult({ results: [[{ transcript: texto }]] });

beforeEach(() => { oidos = []; globalThis.SpeechRecognition = Reconocedor; });
afterEach(() => { delete globalThis.SpeechRecognition; vi.unstubAllGlobals(); });

describe('voz', () => {
  it('dice si el navegador sabe escuchar', () => {
    expect(hayVoz()).toBe(true);
    delete globalThis.SpeechRecognition;
    expect(hayVoz()).toBe(false);
  });
  it('terminar entrega lo oído una sola vez y suelta el micrófono', () => {
    const alOir = vi.fn(); const alTerminar = vi.fn();
    const e = escuchar({ alOir, alTerminar });
    decir(oidos[0], 'almuerzo 22 mil');
    e.terminar(); e.terminar();
    expect(alOir).toHaveBeenCalledWith('almuerzo 22 mil');
    expect(alTerminar).toHaveBeenCalledTimes(1);
    expect(alTerminar).toHaveBeenCalledWith({ oido: 'almuerzo 22 mil', fallo: '' });
    expect(oidos[0].suelto).toBe(true);
  });
  it('soltar no entrega nada', () => {
    const alTerminar = vi.fn();
    escuchar({ alOir: () => {}, alTerminar }).soltar();
    expect(alTerminar).not.toHaveBeenCalled();
    expect(oidos[0].suelto).toBe(true);
  });
  it('si niegan la voz pide el micrófono y vuelve a empezar sola', async () => {
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [{ stop() {} }] }) } });
    escuchar({ alOir: () => {}, alTerminar: () => {} });
    oidos[0].onerror({ error: 'not-allowed' });
    oidos[0].onend?.();
    await vi.waitFor(() => expect(oidos.length).toBe(2));
  });
});
