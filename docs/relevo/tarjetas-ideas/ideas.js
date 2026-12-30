/* Muestra, no es código de la app: la tarjeta mate de Mis cuentas, montada sobre la sección real.
   Los datos y los dos botones son los que Esteban ya escogió (docs/relevo/cobros-de-la-tarjeta.md). Cifras inventadas. */
import { coloresDeTarjeta, resolverMarca } from '/modules/infra/marcas.js';

const P = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
let serie = 0;
const PLATA = ['#ffffff', '#d5dade', '#f6f8f9', '#aeb6bc'];
/* El logo de Bancolombia aprobado en "¿Dónde tienes tu dinero?" (ADR 394 D16): franjas más separadas, en el mismo metal. */
const TINTA = ['#837f79', '#352f27', '#1d1a14', '#444036', '#1d1a14'];
const FRANJAS = '<path d="M11.91 19.03c-0.37 0.17 -0.85 0.41 -1.16 0.03c-0.11 -0.14 -0.18 -0.31 -0.23 -0.48l-0.87 -2.71c-0.08 -0.27 -0.18 -0.51 -0.11 -0.79c0.04 -0.14 0.18 -0.29 0.33 -0.35c0.7 -0.3 1.4 -0.53 2.14 -0.73c1.26 -0.36 2.52 -0.66 3.8 -0.95l0.52 -0.11l0.69 -0.15l0.78 -0.16c0.47 -0.1 1.21 -0.32 1.38 0.19l0.2 0.56l0.56 1.68c0.06 0.18 0.06 0.4 -0.01 0.56c-0.11 0.22 -0.33 0.31 -0.54 0.4l-0.81 0.33l-0.78 0.31c-1.77 0.71 -3.55 1.36 -5.3 2.11l-0.3 0.13l-0.28 0.13Z" fill="currentColor" stroke="none"/><path d="M6.18 14.67c-0.3 0.11 -0.57 0.22 -0.88 0.29c-0.2 0.04 -0.54 -0.11 -0.61 -0.35l-0.5 -1.9c-0.1 -0.38 -0.28 -0.95 -0.11 -1.2c0.08 -0.13 0.2 -0.22 0.35 -0.27c2.84 -1.12 6.07 -1.96 9.08 -2.48l1.42 -0.2c0.68 -0.1 1.34 -0.14 2.03 -0.17c0.51 -0.02 1.01 -0.02 1.52 -0.01c0.34 0.01 0.52 0.15 0.63 0.46l0.63 1.73c0.04 0.12 0.07 0.28 0.03 0.4c-0.04 0.13 -0.2 0.22 -0.35 0.24l-3.58 0.75l-0.94 0.19c-1.74 0.35 -3.46 0.77 -5.16 1.31l-3.57 1.22Z" fill="currentColor" stroke="none"/><path d="M11.98 7.63l-0.9 0.17l-0.66 0.14c-0.93 0.2 -1.83 0.44 -2.75 0.71c-0.2 0.06 -0.4 0.13 -0.61 0.08c-0.21 -0.1 -0.3 -0.4 -0.38 -0.65l-0.47 -1.31c-0.05 -0.14 -0.12 -0.32 -0.04 -0.46c0.08 -0.15 0.29 -0.22 0.44 -0.29c0.29 -0.13 0.66 -0.25 0.97 -0.33c1.72 -0.49 3.47 -0.78 5.25 -0.92l0.62 -0.04l0.38 -0.03l3.07 -0.03c0.25 -0 0.47 0.25 0.57 0.47l0.66 1.45c0.04 0.09 0.07 0.22 0.02 0.31c-0.05 0.09 -0.19 0.11 -0.29 0.13l-1.21 0.12l-0.44 0.03l-0.57 0.03l-0.42 0.02l-0.32 0.02l-1.69 0.19l-0.32 0.05l-0.9 0.15Z" fill="currentColor" stroke="none"/>';
/* La casa de Davivienda, de la misma pantalla: maciza, en su rojo y sin línea. Para que se vea, su tarjeta va en vino. */
const ROJO = ['#ff9a94', '#ff2a36', '#d90d1b', '#ff4d55', '#c00917'];
const VINO = '--tj-alto:#6d0710;--tj-bajo:#2e0106;--tj-luz:#8d101b';
const CASA = '<path fill="currentColor" fill-rule="evenodd" d="M15.44 5.54l-.06 .28l-.05 0l-1.38-.66l-.55-.22l-.68-.21l-.41-.08l-.31-.02l-.31 .03l-.32 .07l-1.06 .35l-.85 .35l-.89 .44l-1.1 .63l-1.06 .68l-1.03 .74l-1.31 1.06l-.28 .31l-.3 .47l-.11 .24l-.05 .2l-.01 .2l.03 .19l.11 .26l.12 .17l.15 .14l.27 .18l.45 .17l.49 .09l.96 .01l.04 .04l-.1 .56l-.19 .56l-.35 .68l-.56 .8l-.19 .32l-.2 .52l-.1 .54l.01 .55l.08 .37l.12 .34l.14 .32l.18 .29l.21 .28l.47 .47l.27 .2l.6 .33l.65 .24l.69 .15l.48 .05l.5 0l1.13-.14l.64 .15l.65 .09l.65 .05l.65 0l.97-.09l.96-.2l.66 .1l.67 .04l.66-.05l.65-.12l.62-.2l.58-.3l.53-.38l.51-.53l.27-.41l.2-.46l.08-.36l.04-.37l-.03-.56l-.16-.54l-.17-.35l-.57-.84l-.4-.71l-.15-.38l-.12-.38l-.1-.58l.04-.04l.62 .02l.65-.07l.45-.13l.29-.14l.3-.24l.12-.16l.09-.18l.06-.3l-.01-.21l-.05-.21l-.24-.46l-.36-.45l-.76-.65l-1.2-.92l.06-.56l.24-1.19l-.02-.26l-.12-.24l-.24-.12l-.23-.05l-1.81 0l-.22 .07l-.17 .14z"/>';
/* Los íconos aprobados de Transferí y Retiré (relevo/iconos-una-familia/registrar.json). */
const TARJ = (y) => `<rect x="3" y="${y}" width="50" height="35" rx="5.500" fill="#fff"/><path d="M3 ${y + 11}h50" stroke="#000" stroke-width="6"/><path d="M10 ${y + 26}h10" stroke="#000" stroke-width="4" stroke-linecap="round"/>`;
/* Pagar deuda: la tarjeta con su visto. Ver compras: la bolsa con su valor. Dibujos nuevos, falta su visto. */
const ICONOS = {
  pagar: `${TARJ(9)}<circle cx="47" cy="44" r="17.500" fill="#000"/><circle cx="47" cy="44" r="14" fill="#fff"/><path d="M40 44.500l5 5 9.500-10.500" fill="none" stroke="#000" stroke-width="4.600" stroke-linecap="round" stroke-linejoin="round"/>`,
  compras: `<path d="M22 24v-7a10 10 0 0 1 20 0v7" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M11 19h42a3.500 3.500 0 0 1 3.500 3.200l3 34a5 5 0 0 1-5 5.800H9.500a5 5 0 0 1-5-5.800l3-34A3.500 3.500 0 0 1 11 19z" fill="#fff"/><path d="M22 19v7M42 19v7" stroke="#000" stroke-width="4" stroke-linecap="round"/><g transform="translate(32 43) scale(1.45)" fill="none" stroke="#000" stroke-width="2.600" stroke-linecap="round"><path d="M3.900-3.300C3-4.900 1.600-5.300 0-5.300c-2.300 0-4 1-4 2.700C-4 .9 4-.9 4 2.600 4 4.300 2.300 5.300 0 5.300c-1.700 0-3.200-.5-4-2M0-7.800v15.600"/></g>`,
  copiar: '<rect x="6" y="4" width="36" height="42" rx="7" fill="#fff"/><rect x="17" y="14" width="44" height="50" rx="10" fill="#000"/><rect x="21" y="18" width="36" height="42" rx="7" fill="#fff"/><path d="M30 31h18M30 40h18M30 49h11" stroke="#000" stroke-width="4.6" stroke-linecap="round"/>',
  transferir: '<path d="M60.500 4.500L4.500 27c-2.700 1.100-2.700 4.700.1 5.700L22 38.500z" fill="#fff"/><path d="M62 7L27 41l-1 15.500c0 2.700 3 3.800 4.700 1.800L38 49.500l11.500 6.300c1.900 1 4 .1 4.500-2L63.500 9z" fill="#fff"/><circle cx="14" cy="50" r="13.500" fill="#000"/><circle cx="14" cy="50" r="11" fill="#fff"/><g transform="translate(14 50) scale(0.9)" fill="none" stroke="#000" stroke-width="2.600" stroke-linecap="round"><path d="M3.900-3.300C3-4.900 1.600-5.300 0-5.300c-2.300 0-4 1-4 2.700C-4 .9 4-.9 4 2.600 4 4.300 2.300 5.300 0 5.300c-1.700 0-3.200-.5-4-2M0-7.800v15.600"/></g>', retirar: '<path d="M6 1h52a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V5a4 4 0 0 1 4-4z" fill="#fff"/><path d="M12 12h40" fill="none" stroke="#000" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/><g transform=""><rect x="18" y="12" width="28" height="34" rx="3.500" fill="#fff" stroke="#000" stroke-width="4" stroke-linejoin="round" paint-order="stroke"/><circle cx="32" cy="29" r="8.12" fill="#000"/><circle cx="32" cy="17" r="1.700" fill="#000"/><circle cx="32" cy="41" r="1.700" fill="#000"/></g><path d="M11 64V50c0-4 2-7 5-10l8-8c4-4 9 1 6 5l-4 6h16c5 0 5 6.500 1 7 3 1 3 6-1 6.500 1 3-1 7.500-4 7.500z" fill="#fff" stroke="#000" stroke-width="5" stroke-linejoin="round" paint-order="stroke"/>' };
const negra = (m) => (m.texto ?? '#fff').toLowerCase() !== '#ffffff';

/** El logo suelto, en metal. Conserva sus colores el que se reconoce por ellos: el punto de Nequi y el rojo de Banco de Bogotá. */
function logo(m) {
  if (m.id === 'Banco de Bogotá') return `<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#${m.simbolo}"/></svg>`;
  const g = `tjl${serie++}`;
  const [cuerpo, tinta, caja] = { Bancolombia: [FRANJAS, TINTA, '3.4 3.3 17.2 17.2'], Davivienda: [CASA, ROJO, '2.9 2.9 18.2 18.2'] }[m.id] ?? [document.getElementById(m.simbolo).innerHTML, PLATA, '0 0 24 24'];
  return `<svg viewBox="${caja}" aria-hidden="true"><defs><linearGradient id="${g}" x1="4" y1="1" x2="19" y2="23" gradientUnits="userSpaceOnUse">${tinta.map((c, i) => `<stop offset="${i / (tinta.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient></defs>${cuerpo.replace(/fill="(?!none|#fe0086)[^"]*"/g, `fill="url(#${g})"`)}</svg>`;
}
/** Un ícono de la familia, en el metal del hilo: lo negro del dibujo es hueco. */
function icono(n) {
  const g = `tji${serie++}`;
  return `<svg class="ic" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0cf"/><stop offset=".45" stop-color="#e7c08a"/><stop offset=".7" stop-color="#f6dcae"/><stop offset="1" stop-color="#c89552"/></linearGradient><mask id="${g}m" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">${ICONOS[n]}</mask></defs><rect width="64" height="64" fill="url(#${g})" mask="url(#${g}m)"/></svg>`;
}

const CSS = `
.zz{display:flex;flex-direction:column;font-variant-numeric:tabular-nums;line-height:1.2}
#sec-tesoreria .zz-caja{container-type:inline-size;width:100%}
.zz *{box-sizing:border-box}
.tj{position:relative;isolation:isolate;overflow:hidden;border-radius:22px;padding:0 0 56px;color:var(--tj-letra);box-shadow:inset 0 1.5px 0 rgb(255 255 255/.5),inset 0 -2px 3px rgb(0 0 0/.2),0 -3px 8px rgb(0 0 0/.18),0 8px 16px -6px rgb(0 0 0/.42)}
/* Cada tarjeta sigue recta por detrás de la siguiente: así no se le ven las esquinas de abajo. */
.tj+.tj{margin-top:-48px}
/* La que sale sigue por detrás de la siguiente, pero termina ahí: se le ven las puntas redondas de abajo. */
.tj.ab{padding-bottom:28px}.tj.ab+.tj{margin-top:-18px}
.tj p,.tj h3{margin:0;color:inherit}.tj-c,.tj-dos b,.tj-dat b,.tj-n{white-space:nowrap}
.tj-cab{display:flex;flex-wrap:wrap;align-items:center;gap:0 11px;min-height:50px;padding:9px 15px 0 12px}
.tj-cab>div:not(.chip){flex:1 1 auto;min-width:0}
.tj-cab h3{font-size:1.0625rem;font-weight:700;letter-spacing:-.02em}.tj-cab p{font-size:.875rem;font-weight:500}
.tj-cab>b{margin-left:auto;font-size:1.125rem;font-weight:700;letter-spacing:-.02em;white-space:nowrap;text-align:end}
.tj-cab>b small{display:block;font-size:.8125rem;font-weight:500;letter-spacing:0}
.tj-logo{flex:none;display:grid;place-items:center;width:40px;height:40px}.tj-logo svg{width:100%;height:100%;filter:drop-shadow(0 1.5px 1.5px rgb(0 0 0/.35))}
.tj-cu{padding:7px 16px 0}
.tj-k{font-size:.9375rem;font-weight:500}.tj-c{font-size:2.0625rem;font-weight:700;letter-spacing:-.035em;line-height:1.12}
.tj-dos{display:flex;justify-content:space-between;gap:10px;margin-top:10px;font-size:.875rem;font-weight:500}.tj-dos div+div{text-align:end}
.tj-dos b,.tj-dat b{display:block;font-size:1rem;font-weight:700;letter-spacing:-.015em}
.tj-dat{display:grid;grid-template-columns:1fr 1fr;gap:10px 14px;font-size:.875rem;font-weight:500;min-height:116px;align-content:center}
.tj-dat .icon{width:17px;height:17px;--fk-icon-size:17px;vertical-align:-3px;margin-left:4px}
.tj-dat u,.tj-cob{text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1.5px}.tj-cob{grid-column:1/-1;font-size:1rem;font-weight:700}
.tj-llave{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between}/* Copiar, del mismo cuero que la billetera. */
.tj-llave i{font-style:normal}
.cop{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:7px;width:calc(var(--w)*.0625rem);height:2.875rem;color:#fff;font-size:1rem;font-weight:700}
.cop .piel{position:absolute;inset:0;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 1px 1px rgb(0 0 0/.35)) drop-shadow(0 4px 4px rgb(0 0 0/.38))}
.cop .ic{position:relative;width:21px;height:21px;filter:drop-shadow(0 1px .5px rgb(0 0 0/.35))}.cop span{position:relative}
.cop1{padding-left:18px}.cop2{padding-left:26px;margin-right:-16px}
.tj-bar{height:9px;margin-top:8px;border-radius:9px;overflow:hidden;background:color-mix(in srgb,var(--tj-letra),transparent 76%);box-shadow:inset 0 1px 2px rgb(0 0 0/.3)}.tj-bar i{display:block;height:100%;border-radius:9px;background:var(--tj-letra)}
.zz{--neutro:linear-gradient(180deg,#464c57,#343a44);--sombra:inset 0 1.5px 0 rgb(255 255 255/.16),inset 0 -2px 3px rgb(0 0 0/.3),0 6px 12px -5px rgb(0 0 0/.6);--rojo:#ffb3b0}
.light-theme .zz{--neutro:linear-gradient(180deg,#fff 40%,#e9f1ec);--sombra:inset 0 1.5px 0 #fff,inset 0 -2px 2px rgb(22 66 58/.12),0 6px 12px -5px rgb(22 66 58/.4);--rojo:#a81d29}
/* La tarjeta abierta trae los dos botones adentro: el que se ve es la misma tarjeta; el otro, un hueco en su color. */
.tj-bot{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:7px 7px 0}
.tj-bot span{display:grid;place-content:center;text-align:center;min-height:44px;font-size:.9375rem;font-weight:600;line-height:1.15}
.tj-bot small{display:block;font-size:.8125rem;font-weight:500}
.tj-bot .si{font-weight:800;font-size:1.0625rem}
.tj-bot .no{background:var(--hueco);box-shadow:inset 0 3px 6px rgb(0 0 0/.42),inset 0 1px 2px rgb(0 0 0/.35),0 1px 0 rgb(255 255 255/.38)}
.tj-bot .no:first-child{border-radius:16px 10px 10px 10px}.tj-bot .no:last-child{border-radius:10px 16px 10px 10px}
/* Mate: luz suave y pareja, sin raya. */
.tj{--chapa:linear-gradient(155deg,var(--tj-alto),var(--tj-bajo));background:radial-gradient(130% 120% at 12% -10%,color-mix(in srgb,var(--tj-luz),transparent 25%),transparent 62%),radial-gradient(90% 90% at 100% 110%,rgb(0 0 0/.16),transparent 70%),var(--chapa)}
.ab .tj-cab{padding:9px 16px 0;min-height:0}
.ab .tj-logo svg{filter:drop-shadow(0 1px 0 rgb(255 255 255/.3)) drop-shadow(0 3px 2.5px rgb(0 0 0/.38))}
.chip{flex:none;position:relative;width:44px;height:34px;border-radius:7px;background:linear-gradient(135deg,#fdf3cf,#d9b866 45%,#f3dea0 60%,#a98439);box-shadow:inset 0 0 0 1px rgb(80 55 10/.55),0 1px 2px rgb(0 0 0/.35)}
.chip::before,.chip::after{content:"";position:absolute;border:solid rgb(80 55 10/.6)}.chip::before{inset:10px 0;border-width:1px 0}.chip::after{inset:0 14px;border-width:0 1px}
.tj-pago .tj-k{white-space:nowrap}.tj-venc{display:inline-block;margin-bottom:4px;line-height:1.3;padding:2px 10px;border-radius:12px;background:#fff;color:#a81d29;font-weight:700}
.tj-dat{min-height:0;padding:11px 0 3px}
/* Los dos botones, abajo: al alcance del dedo. */
.tj-bot{padding-top:7px}.tj-bot span{border-radius:10px 10px 16px 16px}.tj-bot .no:first-child{border-radius:10px 10px 10px 16px}.tj-bot .no:last-child{border-radius:10px 10px 16px 10px}
/* Las dos caras miden casi igual: al cambiar, la tarjeta no salta. */
.tj.ab{padding-bottom:25px}.cuenta .tj-frente{min-height:10.75rem}.tj-ancha{grid-column:1/-1}
/* Por renglones: el logo con su nombre, el pago y lo demás, todo en el mismo margen. */
.ab .tj-logo{width:46px;height:46px}.ab .tj-cu{padding-top:4px}
@container (max-width:19rem){.zz .tj-c{font-size:1.75rem}.tj-dos{font-size:.8125rem}}

/* La billetera: la última tarjeta queda metida en el bolsillo. El de las cuentas lleva "Transferir o retirar". */
.zz{padding:0 5px;--c1:#8f5733;--c2:#54301b;--hilo:#e7c08a}
.zz:not(.light-theme *){--c1:#6d4229;--c2:#371e11}
.bols{position:relative;z-index:1;margin:-52px -5px 0;height:var(--alto);filter:drop-shadow(0 -2px 3px rgb(0 0 0/.4)) drop-shadow(0 7px 7px rgb(0 0 0/.35))}
.bols svg.cuero{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.bols>div{position:absolute;inset:auto 8px 9px;display:grid;grid-template-columns:1fr 1fr}
.bols>div span{display:flex;align-items:center;justify-content:center;gap:10px;min-height:52px;color:#fff;font-size:1.0625rem;font-weight:700;white-space:nowrap}
.bols>div span+span{border-left:1.5px dashed color-mix(in srgb,var(--hilo),transparent 15%)}
.bols .ic{flex:none;width:32px;height:32px;filter:drop-shadow(0 1.5px 1px rgb(0 0 0/.5))}
.zz .tj:not(.ab):nth-last-child(2){padding-bottom:62px}
.ab+.bols{margin-top:-20px}

@container (max-width:19.5rem){.bols .ic{width:25px;height:25px}.bols>div span{gap:6px;font-size:1rem}}
@container (max-width:16rem){.bols .ic,.chip{display:none}}
`;

/** El bolsillo de cuero, con su costura y la muesca del dedo. */
function bolsillo(opciones) {
  const h = 84, u = `tjb${serie++}`;
  const borde = (k) => `M${k} ${22 + k}Q${k} ${6 + k} ${18 + k} ${6 + k}H140C158 ${6 + k} 160 ${20 + k} 185 ${20 + k}S212 ${6 + k} 230 ${6 + k}H${353 - k}Q${371 - k} ${6 + k} ${371 - k} ${22 + k}V${h - 26}Q${371 - k} ${h - k} ${345 - k} ${h - k}H${26 + k}Q${k} ${h - k} ${k} ${h - 26}Z`;
  return `<div class="bols" style="--alto:${h}px"><svg class="cuero" viewBox="0 0 371 ${h}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--c1)"/><stop offset="1" style="stop-color:var(--c2)"/></linearGradient><filter id="${u}f" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.5 0 0 0 -.62"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs><path d="${borde(0)}" fill="url(#${u})"/><path d="${borde(0)}" filter="url(#${u}f)" opacity=".5"/><path d="${borde(1)}" fill="none" stroke="rgb(255 255 255/.28)" stroke-width="1.2"/><path d="${borde(6)}" fill="none" stroke="var(--hilo)" stroke-width="1.5" stroke-dasharray="6 4" opacity=".85" vector-effect="non-scaling-stroke"/></svg><div>${opciones.map(([i, t]) => `<span>${icono(i)}${t}</span>`).join('')}</div></div>`;
}

function tonos(m) {
  const n = negra(m);
  return `${coloresDeTarjeta(m)};${m.id === 'Davivienda' ? VINO : ''};--hueco:${n ? '#e3a500' : 'color-mix(in oklab,var(--tj-bajo),#000 14%)'}`;
}
const $ = (n) => `$${n.toLocaleString('es-CO')}`;
const CHIP = '<div class="chip"></div>';

const pago = (d) => (d.tipo === 'cuenta'
  ? `<div class="tj-pago"><p class="tj-k">Tienes</p><p class="tj-c">${$(d.saldo)}</p></div>`
  : `<div class="tj-pago"><p class="tj-k">${d.vencida ? '<span class="tj-venc">Venció el 15 de diciembre</span>' : 'Paga hasta el 10 de enero'}</p><p class="tj-c">${$(d.pago)}</p></div>`);
const pares = (d) => [['Debes', $(d.debe)], ['Cupo que te queda', $(d.cupo - d.debe)]];
const barra = (d) => `<div class="tj-bar"><i style="width:${(100 * d.debe) / d.cupo}%"></i></div>`;
/** El botón Copiar: un pedazo de cuero cosido. */
const FORMAS = {
  1: [124, 'M17 1H112Q123 1 123 12V34Q123 45 112 45H17Q12 45 9.500 41L2 27Q0 23 2 19L9.500 5Q12 1 17 1Z', 'M18 5.500H111Q118.500 5.500 118.500 13V33Q118.500 40.500 111 40.500H18Q15 40.500 13.500 38L6.500 25.500Q5 23 6.500 20.500L13.500 8Q15 5.500 18 5.500Z'],
  2: [142, 'M23 1H150V45H23A22 22 0 0 1 23 1Z', 'M150 5.500H23A17.500 17.500 0 0 0 23 40.500H150'],
  3: [118, 'M23 1H113Q117 1 117 5V23A22 22 0 0 1 95 45H5Q1 45 1 41V23A22 22 0 0 1 23 1Z', 'M23 5.500H112.500V23A17.500 17.500 0 0 1 95 40.500H5.500V23A17.500 17.500 0 0 1 23 5.500Z'],
};
function copiar() {
  const n = window.COP ?? 2, [w, borde, hilo] = FORMAS[n], u = `tjc${serie++}`;
  const metal = `<radialGradient id="${u}m" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff6d8"/><stop offset=".5" stop-color="#e0b873"/><stop offset="1" stop-color="#8f6329"/></radialGradient>`;
  const pieza = { 1: `<circle cx="16" cy="23" r="5.500" fill="url(#${u}m)"/><circle cx="16" cy="23" r="2.800" fill="#2a160b"/>`, 2: `<circle cx="22" cy="24" r="9" fill="#000" opacity=".35"/><circle cx="22" cy="23" r="8.500" fill="url(#${u}m)"/><circle cx="22" cy="23" r="5.200" fill="none" stroke="#7d5522" stroke-width="1.2" opacity=".7"/>`, 3: '' }[n];
  return `<i class="cop cop${n}" style="--w:${w}"><svg class="piel" viewBox="0 0 ${w} 46" preserveAspectRatio="none" aria-hidden="true"><defs>${metal}<linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--c1)"/><stop offset="1" style="stop-color:var(--c2)"/></linearGradient><filter id="${u}f" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.5 0 0 0 -.62"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs><path d="${borde}" fill="url(#${u})"/><path d="${borde}" filter="url(#${u}f)" opacity=".5"/><path d="${borde}" fill="none" stroke="rgb(255 255 255/.28)" stroke-width="1.2"/><path d="${hilo}" fill="none" stroke="var(--hilo)" stroke-width="1.5" stroke-dasharray="5 3.5" opacity=".9"/>${pieza}</svg>${icono('copiar')}<span>Copiar</span></i>`;
}
const llave = () => `<div class="tj-cu"><div class="tj-dat"><div class="tj-llave"><div>Tu llave de Bre-B<b><u>•••• 4567</u></b></div>${copiar()}</div></div></div>`;
const dos = (d) => `<div class="tj-dos">${pares(d).map(([k, v]) => `<div>${k}<b>${v}</b></div>`).join('')}</div>`;
/* El sobregiro, solo en una corriente: es dinero prestado y nunca suma a "Tienes". */
const usado = (d) => (d.usado ? `<div class="tj-dos"><div>Debes de sobregiro<b>${$(d.usado)}</b></div><div>Te queda<b>${$(d.sobregiro - d.usado)}</b></div></div><div class="tj-bar"><i style="width:${(100 * d.usado) / d.sobregiro}%"></i></div>` : '');
const faltan = (n) => (n ? `<small>${n > 1 ? `Faltan ${n} datos` : 'Falta 1 dato'}</small>` : '');
/** "Mi cuenta": lo que cobra el banco y, en una corriente, su sobregiro. */
const datosCuenta = (d) => `<div class="tj-cu"><div class="tj-dat"><div>4x1000<b>${d.gmf ?? '<u>¿Es exenta?</u>'}</b></div><div>Cuota de manejo<b>No cobra</b></div>${d.recibe ? `<div class="tj-ancha">Aquí recibes<b>${d.recibe}</b></div>` : ''}${'sobregiro' in d ? `<div class="tj-ancha">Cupo de sobregiro<b>${d.sobregiro ? $(d.sobregiro) : '<u>¿Tienes?</u>'}</b></div>` : ''}<div class="tj-cob">¿Qué me cobra esta cuenta?</div></div></div>`;
function datos(d) {
  const f = (v, t) => (d.falta ? `<u>${t}</u>` : v), ay = '<svg class="icon"><use href="#i-ayuda"/></svg>';
  return `<div class="tj-cu"><div class="tj-dat"><div>Cupo total<b>${$(d.cupo)}</b></div><div><span class="tj-n">Fecha de corte${ay}</span><b>${f('Día 20', 'Agrégala')}</b></div><div>Cuota de manejo<b>${f('$32.900 al mes', 'Agrégala')}</b></div><div>Vence la tarjeta<b>${f('10/28', 'Agrégalo')}</b></div><div class="tj-cob">¿Qué me cobra esta tarjeta?</div></div></div>`;
}
function tarjeta(d) {
  const m = resolverMarca(d.banco), credito = d.tipo === 'credito';
  const cab = (fin) => `<div class="tj-cab"><span class="tj-logo">${logo(m)}</span><div><h3>${d.banco}</h3><p>${d.que}</p></div>${fin}</div>`;
  const [una, otra, faltas] = credito ? ['Mi pago', 'Mi tarjeta', d.falta ? 3 : 0] : ['Mi dinero', 'Mi cuenta', (d.gmf ? 0 : 1) + ('sobregiro' in d && !d.sobregiro ? 1 : 0)];
  const cara = d.cara ? (credito ? datos(d) : datosCuenta(d)) : `<div class="tj-cu">${pago(d)}${credito ? dos(d) + barra(d) : usado(d)}</div>${credito ? '' : llave()}`;
  const dentro = d.abierta ? `<div class="tj-frente">${cab(d.que === 'Billetera digital' ? '' : CHIP)}${cara}</div><div class="tj-bot"><span class="${d.cara ? 'no' : 'si'}">${una}</span><span class="${d.cara ? 'si' : 'no'}">${otra}${faltan(faltas)}</span></div>` : cab(`<b>${credito ? `<small>Debes</small>${$(d.debe)}` : $(d.saldo)}</b>`);
  return `<article class="tj ${d.tipo}${d.abierta ? ' ab' : ''}" style="${tonos(m)}">${dentro}</article>`;
}

export function pintar(cuentas, tarjetas) {
  if (!document.getElementById('zz-css')) { const s = document.createElement('style'); s.id = 'zz-css'; s.textContent = CSS; document.head.append(s); }
  const poner = (sel, datos, opciones) => {
    const viejas = [...document.querySelectorAll(sel)], caja = document.createElement('div');
    caja.className = 'zz';
    caja.innerHTML = datos.map((d) => tarjeta(d)).join('') + bolsillo(opciones);
    const fuera = document.createElement('div'); fuera.className = 'zz-caja'; fuera.append(caja); viejas[0].before(fuera); viejas.forEach((v) => v.remove());
  };
  poner('.cuenta-card:not(.cuenta-card--tarjeta)', cuentas, [['transferir', 'Transferir'], ['retirar', 'Retirar']]);
  document.getElementById('tesoreria-transferir')?.remove();
  const total = document.querySelector('#sec-tesoreria .hero-tesoreria__valor'); if (total) total.textContent = $(cuentas.reduce((n, c) => n + c.saldo, 0));
  document.getElementById('tesoreria-gmf-marcada')?.remove(); /* La pregunta va en su cuenta. */
  poner('.cuenta-card--tarjeta', tarjetas, [['pagar', 'Pagar deuda'], ['compras', 'Ver compras']]);
}
