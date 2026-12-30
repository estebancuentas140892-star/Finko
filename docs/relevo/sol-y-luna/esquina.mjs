/**
 * El sol y la luna en la esquina de la primera vez, como los escogió Carlos Mario
 * (2026-12-30). Es una muestra: no está aprobada ni en la app.
 *
 * Para una captura del lienzo, después de los toques de la persona:
 *   import { ponerEsquina } from '../../docs/relevo/sol-y-luna/esquina.mjs';
 *   await ponerEsquina(page);
 */

// La flecha y la X, en verde oscuro: la plateada no se ve sobre el cielo claro.
const glifo = (trazo) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='${trazo}' fill='none' stroke='#0f4a3b' stroke-width='3.6' stroke-linecap='round' stroke-linejoin='round'/></svg>`)}")`;

export const CSS = `
@media (max-width: 1023px) {
  body.light-theme:not(.kid) .primer-uso {
    --fk-volver-cielo: rgba(16, 78, 102, 0.115);
    --fk-esquina-honda-izq: inset 0 2px 5px rgba(20, 70, 92, 0.17), 0 1px 0 rgba(255, 255, 255, 0.35);
    --fk-esquina-honda: inset 0 2px 5px rgba(20, 70, 92, 0.17);
    --fk-glifo-volver: ${glifo('M14.6 5.4 8.4 12l6.2 6.6')};
    --fk-glifo-cerrar: ${glifo('M6 6l12 12M18 6L6 18')};
  }
  .muestra-tema { position: fixed; top: 0; z-index: 2; display: grid; place-items: center; width: 66px; height: 59px; border-radius: 0 0 0 var(--fk-esquina-curva); background: var(--fk-volver-cielo); box-shadow: var(--fk-esquina-honda-izq); }
  .muestra-tema svg { width: 30px; height: 30px; overflow: visible; filter: drop-shadow(0 1.5px 1.5px rgba(0, 0, 0, 0.25)); }
}`;

const en = (r, a) => `${(12 + r * Math.sin(a)).toFixed(2)} ${(12 - r * Math.cos(a)).toFixed(2)}`;
const RAYOS = Array.from({ length: 8 }, (_, i) => {
  const a = (i * Math.PI) / 4;
  const w = (11 * Math.PI) / 180;
  const l = i % 2 ? 10.1 : 11.5;
  return `M${en(6.9, a - w * 1.35)}L${en(l, a - w * 0.32)}Q${en(l + 0.35, a)} ${en(l, a + w * 0.32)}L${en(6.9, a + w * 1.35)}Q${en(7.15, a)} ${en(6.9, a - w * 1.35)}Z`;
}).join('');
const metal = (id, tonos) => `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="2.2" y1="1.5" x2="21.8" y2="22.5">${tonos.map((t, i) => `<stop offset="${[0, 0.3, 0.5, 0.7, 1][i]}" stop-color="${t}"/>`).join('')}</linearGradient></defs>`;

/** Dorado, con un borde fino para que se vea sobre el cielo claro. */
export const SOL = `<svg viewBox="0 0 24 24">${metal('m-sol', ['#fff0b8', '#f6c945', '#cf9414', '#f3c13c', '#cf9414'])}<g fill="url(#m-sol)" stroke="#7a4d00" stroke-width="1.15" stroke-linejoin="round" paint-order="stroke"><circle cx="12" cy="12" r="5.7"/><path d="${RAYOS}"/></g></svg>`;
/** Plateada, con su lucero. */
export const LUNA = `<svg viewBox="0 0 24 24">${metal('m-luna', ['#ffffff', '#cfd7de', '#98a4af', '#dfe5ea', '#98a4af'])}<g fill="url(#m-luna)"><path d="M10.3 2.1a.8.8 0 0 1 .8 1.25A8 8 0 0 0 20.9 14.9a.8.8 0 0 1 1.15.95A10.2 10.2 0 1 1 10.3 2.1Z"/><path d="M17.6 3.2l1 2.35 2.35 1-2.35 1-1 2.35-1-2.35-2.35-1 2.35-1z"/></g></svg>`;

/** Pinta la esquina en la pantalla abierta: el sol en claro, la luna en oscuro. */
export async function ponerEsquina(page) {
  await page.addStyleTag({ content: CSS });
  await page.evaluate(({ sol, luna }) => {
    const paisaje = document.querySelector('#onboarding :is(.pu--saludo, .pu--lugares) .pu-llegada');
    if (!paisaje) return;
    const claro = document.body.classList.contains('light-theme');
    const { right, width } = paisaje.getBoundingClientRect();
    // Acostado con el teclado, el paisaje queda de 62 px: solo cabe Volver.
    if (width < 200) return;
    const e = document.createElement('div');
    e.className = 'muestra-tema';
    e.innerHTML = claro ? sol : luna;
    e.style.right = `${Math.max(0, innerWidth - right)}px`;
    paisaje.closest('.pu').append(e);
    // Un saludo que llega hasta la esquina se acomoda: "Soy Tino" se centra entre el logo y ella; "Mucho gusto" baja a dos renglones.
    const globo = paisaje.querySelector('.pu-globo');
    if (!globo) return;
    const letras = document.createRange();
    letras.selectNodeContents(globo.querySelector('b'));
    const [t, c] = [letras.getBoundingClientRect(), e.getBoundingClientRect()];
    if (t.right <= c.left || t.top >= c.bottom - 8) return;
    if (!paisaje.closest('.pu--saludo')) { globo.style.setProperty('padding-inline', '56px', 'important'); return; }
    globo.style.transform = 'translateX(-18px)';
    if (innerWidth < 380) globo.querySelector('b').style.setProperty('font-size', '27px', 'important');
  }, { sol: SOL, luna: LUNA });
}
