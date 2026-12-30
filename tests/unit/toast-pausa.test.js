/**
 * toast-pausa.test.js - el aviso con "Deshacer" espera (TEL.1c, ADR 199 D16)
 * y dice cada dato en su línea (ADR 301 D7).
 *
 * En el teléfono no hay puntero encima: el aviso se pausa mientras el dedo o
 * el foco están en él y sigue al soltar.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mostrarToast } from '../../modules/ui/toast.js';

const aviso = () => document.querySelector('.fk-toast');
const puntero = (tipo, pointerType = 'touch') => aviso().dispatchEvent(new window.PointerEvent(tipo, { bubbles: true, pointerType }));

describe('el aviso lleva el logo del lugar del que habla (ADR 391)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    document.body.innerHTML = '';
  });
  afterEach(() => {
    vi.runAllTimers();
    vi.useRealTimers();
  });

  it('con un lugar, su logo suelto reemplaza el chulo (D6)', () => {
    mostrarToast({ titulo: 'Quitaste Nequi', lugar: { banco: 'Nequi' } });
    expect(aviso().classList.contains('fk-toast--lugar')).toBe(true);
    expect(aviso().querySelector('svg.logo-suelto')).not.toBeNull();
    expect(aviso().querySelector('.fk-toast__icono')).toBeNull();
    expect(aviso().querySelector('.bank-avatar')).toBeNull();
  });

  it('cada banco lleva el suyo', () => {
    mostrarToast({ titulo: 'Guardaste Bancolombia', lugar: { banco: 'Bancolombia' } });
    expect(aviso().querySelector('svg.logo-franjas')).not.toBeNull();
  });

  it.each([['sin lugar', null], ['otro lugar sin dibujo', { banco: 'Otro', icono: null }]])('%s, va con su chulo', (_, lugar) => {
    mostrarToast({ titulo: 'Pagaste la luz', lugar });
    expect(aviso().classList.contains('fk-toast--lugar')).toBe(false);
    expect(aviso().querySelector('.fk-toast__icono')).not.toBeNull();
  });
});

describe('el aviso con "Deshacer" espera al dedo y al foco', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    document.body.innerHTML = '';
    mostrarToast({ titulo: 'Gasto eliminado', accion: { texto: 'Deshacer', alTocar: () => {} } });
  });
  afterEach(() => {
    vi.runAllTimers();
    vi.useRealTimers();
  });

  it('sin tocarlo se cierra a los 8 s', () => {
    vi.advanceTimersByTime(8_100);
    expect(aviso().classList.contains('fade')).toBe(true);
  });

  it('con el dedo encima no se cierra; al soltar le queda lo que le faltaba', () => {
    vi.advanceTimersByTime(3_000);
    puntero('pointerdown');
    vi.advanceTimersByTime(20_000);
    expect(aviso().classList.contains('fade')).toBe(false);
    puntero('pointerup');
    vi.advanceTimersByTime(4_900);
    expect(aviso().classList.contains('fade')).toBe(false);
    vi.advanceTimersByTime(200);
    expect(aviso().classList.contains('fade')).toBe(true);
  });

  it('con el foco en "Deshacer" no se cierra; al salir el foco, sigue', () => {
    const boton = aviso().querySelector('.fk-toast__accion');
    boton.focus();
    boton.dispatchEvent(new window.FocusEvent('focusin', { bubbles: true }));
    vi.advanceTimersByTime(20_000);
    expect(aviso().classList.contains('fade')).toBe(false);
    boton.blur();
    boton.dispatchEvent(new window.FocusEvent('focusout', { bubbles: true, relatedTarget: document.body }));
    vi.advanceTimersByTime(8_100);
    expect(aviso().classList.contains('fade')).toBe(true);
  });
});

describe('el aviso que cede su lugar (ADR 309)', () => {
  const con = (titulo, x) => mostrarToast({ titulo, accion: { texto: 'Deshacer', alTocar: () => {} }, ...x });
  const titulos = () => [...document.querySelectorAll('.fk-toast:not(.fade) .fk-toast__titulo')].map(e => e.textContent);
  beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] }); document.body.innerHTML = ''; });
  afterEach(() => { vi.runAllTimers(); vi.useRealTimers(); });

  it('"Queda para después" se va apenas llega otro, y el que llega dura completo', () => {
    con('Queda para después', { cede: true });
    vi.advanceTimersByTime(1_000);
    con('Pagaste Netflix');
    vi.advanceTimersByTime(450);
    expect(titulos()).toEqual(['Pagaste Netflix']);
    vi.advanceTimersByTime(7_500);
    expect(titulos()).toEqual(['Pagaste Netflix']);
  });

  it('los demás conservan su turno', () => {
    con('Pagaste Netflix');
    con('Queda para después', { cede: true });
    vi.advanceTimersByTime(1_000);
    expect(titulos()).toEqual(['Pagaste Netflix']);
    vi.advanceTimersByTime(7_500);
    expect(titulos()).toEqual(['Queda para después']);
  });

  it('uno que ya se leyó le da paso a lo que la persona hizo después; con el dedo encima, no (ADR 310)', () => {
    con('Pasaste el internet a Fijos');
    vi.advanceTimersByTime(2_500);
    con('Pasaste el internet a Día a día');
    vi.advanceTimersByTime(450);
    expect(titulos()).toEqual(['Pasaste el internet a Día a día']);
    vi.advanceTimersByTime(2_500);
    puntero('pointerdown');
    con('Borraste el internet');
    vi.advanceTimersByTime(5_000);
    expect(titulos()).toEqual(['Pasaste el internet a Día a día']);
    puntero('pointerup');
  });

  it('si llegó antes de que el otro se leyera, espera justo hasta ahí; si llegaron juntos, cada uno su tiempo', () => {
    con('Pasaste el internet a Fijos');
    vi.advanceTimersByTime(1_000);
    con('Pasaste el internet a Día a día');
    vi.advanceTimersByTime(900);
    expect(titulos()).toEqual(['Pasaste el internet a Fijos']);
    vi.advanceTimersByTime(550);
    expect(titulos()).toEqual(['Pasaste el internet a Día a día']);
    con('Otro de lo mismo');
    vi.advanceTimersByTime(7_000);
    expect(titulos()).toEqual(['Pasaste el internet a Día a día']);
  });
});

describe('lo que dice el aviso', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] }); document.body.innerHTML = ''; });
  afterEach(() => { vi.runAllTimers(); vi.useRealTimers(); });
  const detalle = () => aviso().querySelector('.fk-toast__detalle');

  it('dos datos van en dos líneas; uno solo, de corrido', () => {
    mostrarToast({ titulo: 'Pagaste la cuota', detalle: ['Debes $5.000.000', '', 'Bancolombia <b> queda en $3.000.000'] });
    expect([...detalle().querySelectorAll('.linea')].map(l => l.textContent)).toEqual(['Debes $5.000.000', 'Bancolombia <b> queda en $3.000.000']);
    vi.runAllTimers();
    mostrarToast({ titulo: 'Pagaste la cuota', detalle: 'Quedó en Fijos.' });
    expect(detalle().innerHTML).toBe('Quedó en Fijos');
    vi.runAllTimers();
    mostrarToast({ titulo: 'Cambiaste la hora', detalle: 'Suena a las 6 p. m. del martes. Tu dinero no se movió.' });
    expect([...detalle().querySelectorAll('.linea')].map(l => l.textContent)).toEqual(['Suena a las 6 p. m. del martes', 'Tu dinero no se movió']);
    vi.runAllTimers();
    mostrarToast({ titulo: 'Pagaste la cuota', detalle: [] });
    expect(detalle()).toBeNull();
  });

  it('cómo quedó cada lugar: qué es y cuánto, con su logo (ADR 349)', () => {
    mostrarToast({ titulo: 'Pagaste la cuota', cifras: [{ logo: '<i></i>', texto: 'Te queda en <b>', valor: '$2.460.000' }] });
    expect([...aviso().querySelectorAll('.fk-toast__cifra')].map(c => c.textContent.trim())).toEqual(['Te queda en <b> $2.460.000']);
    expect(aviso().querySelector('.fk-toast__cifra > i')).not.toBeNull();
    expect(detalle()).toBeNull();
  });

  it('"Deshacer" va primero y al lado lo otro que se puede hacer', () => {
    const cobraron = vi.fn();
    mostrarToast({ titulo: 'Pagaste la cuota', accion: { texto: 'Deshacer', alTocar: () => {} }, enlace: { texto: 'Me cobraron más', alTocar: cobraron } });
    expect([...aviso().querySelectorAll('.fk-toast__pie button')].map(b => b.textContent)).toEqual(['Deshacer', 'Me cobraron más']);
    aviso().querySelector('.fk-toast__enlace').click();
    expect(cobraron).toHaveBeenCalledOnce();
  });
});
