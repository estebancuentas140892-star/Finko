/* Muestra, no es código de la app: la tarjeta mate de Mis cuentas en tres distribuciones, montada sobre la sección real.
   Los datos y los dos botones son los que Esteban ya escogió (docs/relevo/cobros-de-la-tarjeta.md). Cifras inventadas. */
import { coloresDeTarjeta, resolverMarca } from '/modules/infra/marcas.js';

const P = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
let serie = 0;
const PLATA = ['#ffffff', '#d5dade', '#f6f8f9', '#aeb6bc'];
/* El logo de Bancolombia aprobado en "¿Dónde tienes tu dinero?" (ADR 394 D16): franjas más separadas, en el mismo metal. */
const TINTA = ['#837f79', '#352f27', '#1d1a14', '#444036', '#1d1a14'];
const FRANJAS = '<path d="M11.91 19.03c-0.37 0.17 -0.85 0.41 -1.16 0.03c-0.11 -0.14 -0.18 -0.31 -0.23 -0.48l-0.87 -2.71c-0.08 -0.27 -0.18 -0.51 -0.11 -0.79c0.04 -0.14 0.18 -0.29 0.33 -0.35c0.7 -0.3 1.4 -0.53 2.14 -0.73c1.26 -0.36 2.52 -0.66 3.8 -0.95l0.52 -0.11l0.69 -0.15l0.78 -0.16c0.47 -0.1 1.21 -0.32 1.38 0.19l0.2 0.56l0.56 1.68c0.06 0.18 0.06 0.4 -0.01 0.56c-0.11 0.22 -0.33 0.31 -0.54 0.4l-0.81 0.33l-0.78 0.31c-1.77 0.71 -3.55 1.36 -5.3 2.11l-0.3 0.13l-0.28 0.13Z" fill="currentColor" stroke="none"/><path d="M6.18 14.67c-0.3 0.11 -0.57 0.22 -0.88 0.29c-0.2 0.04 -0.54 -0.11 -0.61 -0.35l-0.5 -1.9c-0.1 -0.38 -0.28 -0.95 -0.11 -1.2c0.08 -0.13 0.2 -0.22 0.35 -0.27c2.84 -1.12 6.07 -1.96 9.08 -2.48l1.42 -0.2c0.68 -0.1 1.34 -0.14 2.03 -0.17c0.51 -0.02 1.01 -0.02 1.52 -0.01c0.34 0.01 0.52 0.15 0.63 0.46l0.63 1.73c0.04 0.12 0.07 0.28 0.03 0.4c-0.04 0.13 -0.2 0.22 -0.35 0.24l-3.58 0.75l-0.94 0.19c-1.74 0.35 -3.46 0.77 -5.16 1.31l-3.57 1.22Z" fill="currentColor" stroke="none"/><path d="M11.98 7.63l-0.9 0.17l-0.66 0.14c-0.93 0.2 -1.83 0.44 -2.75 0.71c-0.2 0.06 -0.4 0.13 -0.61 0.08c-0.21 -0.1 -0.3 -0.4 -0.38 -0.65l-0.47 -1.31c-0.05 -0.14 -0.12 -0.32 -0.04 -0.46c0.08 -0.15 0.29 -0.22 0.44 -0.29c0.29 -0.13 0.66 -0.25 0.97 -0.33c1.72 -0.49 3.47 -0.78 5.25 -0.92l0.62 -0.04l0.38 -0.03l3.07 -0.03c0.25 -0 0.47 0.25 0.57 0.47l0.66 1.45c0.04 0.09 0.07 0.22 0.02 0.31c-0.05 0.09 -0.19 0.11 -0.29 0.13l-1.21 0.12l-0.44 0.03l-0.57 0.03l-0.42 0.02l-0.32 0.02l-1.69 0.19l-0.32 0.05l-0.9 0.15Z" fill="currentColor" stroke="none"/>';
/* Los íconos aprobados de Transferí y Retiré (relevo/iconos-una-familia/registrar.json). */
const ICONOS = { transferir: '<path d="M60.500 4.500L4.500 27c-2.700 1.100-2.700 4.700.1 5.700L22 38.500z" fill="#fff"/><path d="M62 7L27 41l-1 15.500c0 2.700 3 3.800 4.700 1.800L38 49.500l11.500 6.300c1.900 1 4 .1 4.500-2L63.500 9z" fill="#fff"/><circle cx="14" cy="50" r="13.500" fill="#000"/><circle cx="14" cy="50" r="11" fill="#fff"/><g transform="translate(14 50) scale(0.9)" fill="none" stroke="#000" stroke-width="2.600" stroke-linecap="round"><path d="M3.900-3.300C3-4.900 1.600-5.300 0-5.300c-2.300 0-4 1-4 2.700C-4 .9 4-.9 4 2.600 4 4.300 2.300 5.300 0 5.300c-1.700 0-3.200-.5-4-2M0-7.800v15.600"/></g>', retirar: '<path d="M6 1h52a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V5a4 4 0 0 1 4-4z" fill="#fff"/><path d="M12 12h40" fill="none" stroke="#000" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/><g transform=""><rect x="18" y="12" width="28" height="34" rx="3.500" fill="#fff" stroke="#000" stroke-width="4" stroke-linejoin="round" paint-order="stroke"/><circle cx="32" cy="29" r="8.12" fill="#000"/><circle cx="32" cy="17" r="1.700" fill="#000"/><circle cx="32" cy="41" r="1.700" fill="#000"/></g><path d="M11 64V50c0-4 2-7 5-10l8-8c4-4 9 1 6 5l-4 6h16c5 0 5 6.500 1 7 3 1 3 6-1 6.500 1 3-1 7.500-4 7.500z" fill="#fff" stroke="#000" stroke-width="5" stroke-linejoin="round" paint-order="stroke"/>' };
const negra = (m) => (m.texto ?? '#fff').toLowerCase() !== '#ffffff';

/** El logo suelto, en metal. Conserva sus colores el que se reconoce por ellos: el punto de Nequi, el rojo de Banco de Bogotá y la casa de Davivienda. */
function logo(m) {
  if (m.id === 'Banco de Bogotá') return `<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#${m.simbolo}"/></svg>`;
  const g = `tjl${serie++}`, cuerpo = m.id === 'Bancolombia' ? FRANJAS : document.getElementById(m.simbolo).innerHTML;
  const def = (tinta) => `<defs><linearGradient id="${g}" x1="4" y1="1" x2="19" y2="23" gradientUnits="userSpaceOnUse">${tinta.map((c, i) => `<stop offset="${i / (tinta.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient></defs>`;
  if (m.id === 'Davivienda') { const d = cuerpo.match(/ d="([^"]*)"/)[1]; return `<svg viewBox="0 0 24 24" aria-hidden="true">${def(PLATA)}<path d="${d.slice(0, d.search(/z/i) + 1)}" fill="#e5141f" stroke="url(#${g})" stroke-width="1.15" stroke-linejoin="round"/></svg>`; }
  return `<svg viewBox="${m.id === 'Bancolombia' ? '3.4 3.3 17.2 17.2' : '0 0 24 24'}" aria-hidden="true">${def(negra(m) ? TINTA : PLATA)}${cuerpo.replace(/fill="(?!none|#fe0086)[^"]*"/g, `fill="url(#${g})"`)}</svg>`;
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
.tj{position:relative;isolation:isolate;overflow:hidden;border-radius:22px;padding:0 0 26px;color:var(--tj-letra);box-shadow:inset 0 1.5px 0 rgb(255 255 255/.5),inset 0 -2px 3px rgb(0 0 0/.2),0 -3px 8px rgb(0 0 0/.18),0 8px 16px -6px rgb(0 0 0/.42)}
.tj+.tj{margin-top:-18px}.tj:last-child{padding-bottom:10px}.tj.ab{padding-bottom:28px}.tj.ab:last-child{padding-bottom:14px}
.tj p,.tj h3{margin:0;color:inherit}.tj-c,.tj-dos b,.tj-dat b,.tj-n{white-space:nowrap}
.tj-cab{display:flex;flex-wrap:wrap;align-items:center;gap:0 11px;min-height:50px;padding:9px 15px 0 12px}
.tj-cab>div:not(.chip){flex:1 1 auto;min-width:0}
.tj-cab h3{font-size:1.0625rem;font-weight:700;letter-spacing:-.02em}.tj-cab p{font-size:.875rem;font-weight:500}
.tj-cab>b{margin-left:auto;font-size:1.125rem;font-weight:700;letter-spacing:-.02em;white-space:nowrap;text-align:end}
.tj-cab>b small{display:block;font-size:.8125rem;font-weight:500;letter-spacing:0}
.tj-logo{flex:none;display:grid;place-items:center;width:40px;height:40px}.tj-logo svg{width:100%;height:100%;filter:drop-shadow(0 1.5px 1.5px rgb(0 0 0/.35))}
.tj-cu{padding:7px 16px 0}
.tj-k{font-size:.9375rem;font-weight:500}.tj-c{font-size:2.0625rem;font-weight:700;letter-spacing:-.035em;line-height:1.12}
.tj-dos{display:flex;justify-content:space-between;gap:10px;margin-top:10px;font-size:.875rem;font-weight:500}.tj-dos div:last-child{text-align:end}
.tj-dos b,.tj-dat b{display:block;font-size:1rem;font-weight:700;letter-spacing:-.015em}
.tj-dat{display:grid;grid-template-columns:1fr 1fr;gap:10px 14px;font-size:.875rem;font-weight:500;min-height:116px;align-content:center}
.tj-dat .icon{width:17px;height:17px;--fk-icon-size:17px;vertical-align:-3px;margin-left:4px}
.tj-dat u,.tj-cob{text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1.5px}.tj-cob{grid-column:1/-1;font-size:1rem;font-weight:700}
.tj-llave{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between}.tj-llave i{font-style:normal;font-weight:700;font-size:.9375rem;padding:9px 18px;border-radius:18px;background:color-mix(in srgb,currentColor,transparent 86%)}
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
.tj+.credito.ab{margin-top:8px;border-radius:22px}.tj:has(+.credito.ab){padding-bottom:10px}
/* Mate: luz suave y pareja, sin raya. */
.tj{--chapa:linear-gradient(155deg,var(--tj-alto),var(--tj-bajo));background:radial-gradient(130% 120% at 12% -10%,color-mix(in srgb,var(--tj-luz),transparent 25%),transparent 62%),radial-gradient(90% 90% at 100% 110%,rgb(0 0 0/.16),transparent 70%),var(--chapa)}
.ab .tj-cab{padding:9px 16px 0;min-height:0}
.ab .tj-logo svg,.tj-gran svg{filter:drop-shadow(0 1px 0 rgb(255 255 255/.3)) drop-shadow(0 3px 2.5px rgb(0 0 0/.38))}
.tj-gran{flex:none}.tj-gran svg{display:block;width:100%;height:100%}
.chip{flex:none;position:relative;width:44px;height:34px;border-radius:7px;background:linear-gradient(135deg,#fdf3cf,#d9b866 45%,#f3dea0 60%,#a98439);box-shadow:inset 0 0 0 1px rgb(80 55 10/.55),0 1px 2px rgb(0 0 0/.35)}
.chip::before,.chip::after{content:"";position:absolute;border:solid rgb(80 55 10/.6)}.chip::before{inset:10px 0;border-width:1px 0}.chip::after{inset:0 14px;border-width:0 1px}
.onda{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;justify-self:end}
.tj-pago .tj-k{white-space:nowrap}.tj-venc{display:inline-block;margin-bottom:4px;line-height:1.3;padding:2px 10px;border-radius:12px;background:#fff;color:#a81d29;font-weight:700}
.tj-dat{min-height:0;padding:11px 0 3px}
.tj-hueco{margin:7px 8px 0;padding:7px 12px 10px;border-radius:14px;background:var(--fondo);box-shadow:inset 0 2px 5px rgb(0 0 0/.3),inset 0 1px 2px rgb(0 0 0/.25),0 1px 0 rgb(255 255 255/.3)}.tj-hueco .tj-dos{margin:0}
/* Los dos botones, abajo: al alcance del dedo. */
.abajo .tj-bot{padding-top:7px}.abajo .tj-bot span{border-radius:10px 10px 16px 16px}.abajo .tj-bot .no:first-child{border-radius:10px 10px 10px 16px}.abajo .tj-bot .no:last-child{border-radius:10px 10px 16px 10px}
.abajo .credito.ab{padding-bottom:25px}.abajo .credito.ab:last-child{padding-bottom:7px}
/* 1. El logo con su nombre, el pago solo y lo demás hundido */
.renglones .ab .tj-logo{width:46px;height:46px}.renglones .ab .tj-cu{padding-top:4px}
/* 2. Como el plástico: nombre a la izquierda, logo grande a la derecha, chip a media altura */
.plastico .tj-frente{position:relative}.plastico .ab .tj-logo{display:none}.plastico .tj-gran{position:absolute;right:16px;top:8px;width:70px;height:70px}
.plastico .tj-chip{padding-bottom:7px}.plastico .cara1 .tj-gran{width:48px;height:48px;top:6px}
.tj-par{display:flex;justify-content:space-between;align-items:flex-end;gap:10px}.tj-par dl{margin:0;text-align:end;font-size:.875rem;font-weight:500;white-space:nowrap}.tj-par dd{margin:0;font-size:1rem;font-weight:700}.tj-par dd+dt{margin-top:5px}
/* 3. Todo al centro */
.centro .tj-tres{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:6px 18px 0}.centro .tj-gran{width:48px;height:48px;grid-column:2}
.centro .tj-nom{text-align:center;font-size:.9375rem;font-weight:500;padding:3px 10px 0}.centro .tj-nom b{font-weight:700}
.centro .tj-cu{padding-top:4px}.centro .tj-dos{margin-top:5px}.centro .tj-pago{text-align:center}.centro .tj-c{font-size:2.25rem}.centro .cara1 .tj-gran{width:42px;height:42px}
@container (max-width:20.4rem){.tj-par{flex-wrap:wrap}.tj-par>div{width:100%}.tj-par dl{flex:1;display:grid;grid-template-columns:auto auto;grid-auto-flow:column;grid-template-rows:auto auto;justify-content:space-between;text-align:start}.tj-par dt:last-of-type,.tj-par dd:last-of-type{text-align:end;margin-top:0}}
@container (max-width:19rem){.zz .tj-c{font-size:1.75rem}.zz .tj-gran{width:52px;height:52px}.tj-dos{font-size:.8125rem}.tj-par dl{font-size:.8125rem}.tj-hueco{padding-inline:9px}}

/* La billetera: la última tarjeta queda metida en el bolsillo. El de las cuentas lleva "Transferir o retirar". */
.zz{padding:0 5px;--c1:#8f5733;--c2:#54301b;--hilo:#e7c08a}
.zz:not(.light-theme *){--c1:#6d4229;--c2:#371e11}
.bols{position:relative;z-index:1;margin:-22px -5px 0;height:var(--alto);filter:drop-shadow(0 -2px 3px rgb(0 0 0/.4)) drop-shadow(0 7px 7px rgb(0 0 0/.35))}
.bols svg.cuero{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.bols>div{position:absolute;inset:auto 8px 9px;display:grid;grid-template-columns:1fr 1fr}
.bols>div span{display:flex;align-items:center;justify-content:center;gap:10px;min-height:52px;color:#fff;font-size:1.0625rem;font-weight:700;white-space:nowrap}
.bols>div span+span{border-left:1.5px dashed color-mix(in srgb,var(--hilo),transparent 15%)}
.bols .ic{flex:none;width:32px;height:32px;filter:drop-shadow(0 1.5px 1px rgb(0 0 0/.5))}
.zz .tj:nth-last-child(2){padding-bottom:32px}

@container (max-width:17rem){.bols .ic{width:26px;height:26px}.bols>div span{gap:7px;font-size:1rem}.onda{display:none}}
`;

/** El bolsillo de cuero, con su costura y la muesca del dedo. */
function bolsillo(texto) {
  const h = texto ? 84 : 46, u = `tjb${serie++}`;
  const borde = (k) => `M${k} ${22 + k}Q${k} ${6 + k} ${18 + k} ${6 + k}H140C158 ${6 + k} 160 ${20 + k} 185 ${20 + k}S212 ${6 + k} 230 ${6 + k}H${353 - k}Q${371 - k} ${6 + k} ${371 - k} ${22 + k}V${h - 26}Q${371 - k} ${h - k} ${345 - k} ${h - k}H${26 + k}Q${k} ${h - k} ${k} ${h - 26}Z`;
  return `<div class="bols" style="--alto:${h}px"><svg class="cuero" viewBox="0 0 371 ${h}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--c1)"/><stop offset="1" style="stop-color:var(--c2)"/></linearGradient><filter id="${u}f" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.5 0 0 0 -.62"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs><path d="${borde(0)}" fill="url(#${u})"/><path d="${borde(0)}" filter="url(#${u}f)" opacity=".5"/><path d="${borde(1)}" fill="none" stroke="rgb(255 255 255/.28)" stroke-width="1.2"/><path d="${borde(6)}" fill="none" stroke="var(--hilo)" stroke-width="1.5" stroke-dasharray="6 4" opacity=".85" vector-effect="non-scaling-stroke"/></svg>${texto ? `<div><span>${icono('transferir')}Transferir</span><span>${icono('retirar')}Retirar</span></div>` : ''}</div>`;
}

function tonos(m) {
  const n = negra(m);
  return `${coloresDeTarjeta(m)};--hueco:${n ? '#e3a500' : 'color-mix(in oklab,var(--tj-bajo),#000 14%)'};--fondo:${n ? '#efb71c' : 'color-mix(in oklab,var(--tj-bajo),#000 14%)'}`;
}
const $ = (n) => `$${n.toLocaleString('es-CO')}`;
const CHIP = '<div class="chip"></div>', ONDA = '<svg class="onda" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.500q1.800 2.500 0 5M10 7q3.600 5 0 10M14 4.500q5.400 7.500 0 15"/></svg>';

/* Lo de adentro. La distribución solo cambia el orden: los datos son los mismos en las tres. */
const pago = (d) => (d.tipo === 'cuenta'
  ? `<div class="tj-pago"><p class="tj-k">Tienes</p><p class="tj-c">${$(d.saldo)}</p></div>`
  : `<div class="tj-pago"><p class="tj-k">${d.vencida ? '<span class="tj-venc">Venció el 15 de diciembre</span>' : 'Paga hasta el 10 de enero'}</p><p class="tj-c">${$(d.pago)}</p></div>`);
const pares = (d) => (d.tipo === 'cuenta' ? [['4x1000', d.gmf], ['Cuota de manejo', 'No cobra']] : [['Debes', $(d.debe)], ['Cupo que te queda', $(d.cupo - d.debe)]]);
const barra = (d) => (d.tipo === 'cuenta' ? '' : `<div class="tj-bar"><i style="width:${(100 * d.debe) / d.cupo}%"></i></div>`);
const llave = (d) => (d.tipo === 'cuenta' ? '<div class="tj-cu"><div class="tj-dat"><div class="tj-llave"><div>Tu llave de Bre-B<b><u>•••• 4567</u></b></div><i>Copiar</i></div></div></div>' : '');
const dos = (d) => `<div class="tj-dos">${pares(d).map(([k, v]) => `<div>${k}<b>${v}</b></div>`).join('')}</div>`;
function datos(d) {
  const f = (v, t) => (d.falta ? `<u>${t}</u>` : v), ay = '<svg class="icon"><use href="#i-ayuda"/></svg>';
  return `<div class="tj-cu"><div class="tj-dat"><div>Cupo total<b>${$(d.cupo)}</b></div><div><span class="tj-n">Fecha de corte${ay}</span><b>${f('Día 20', 'Agrégala')}</b></div><div>Cuota de manejo<b>${f('$32.900 al mes', 'Agrégala')}</b></div><div>Vence la tarjeta<b>${f('10/28', 'Agrégalo')}</b></div><div class="tj-cob">¿Qué me cobra esta tarjeta?</div></div></div>`;
}
const ARMAR = {
  renglones: (d, m, cab) => cab(d.tipo === 'credito' ? CHIP : '') + (d.cara ? datos(d) : `<div class="tj-cu">${pago(d)}</div><div class="tj-hueco">${dos(d)}${barra(d)}</div>${llave(d)}`),
  plastico: (d, m, cab) => `<div class="tj-gran">${logo(m)}</div>${cab('')}${d.cara ? datos(d) : `<div class="tj-cu"><div class="tj-par"><div>${d.tipo === 'credito' ? `<div class="tj-chip">${CHIP}</div>` : ''}${pago(d)}</div>${d.tipo === 'credito' ? `<dl>${pares(d).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>` : ''}</div>${d.tipo === 'cuenta' ? dos(d) : barra(d)}</div>${llave(d)}`}`,
  centro: (d, m) => `<div class="tj-tres">${d.tipo === 'credito' ? CHIP : ''}<div class="tj-gran">${logo(m)}</div>${d.tipo === 'credito' ? ONDA : ''}</div><p class="tj-nom"><b>${d.banco}</b>, ${d.que.toLowerCase()}</p>${d.cara ? datos(d) : `<div class="tj-cu">${pago(d)}${dos(d)}${barra(d)}</div>${llave(d)}`}`,
};
function tarjeta(d, idea) {
  const m = resolverMarca(d.banco), credito = d.tipo === 'credito';
  const cab = (fin) => `<div class="tj-cab"><span class="tj-logo">${logo(m)}</span><div><h3>${d.banco}</h3><p>${d.que}</p></div>${fin}</div>`;
  const botones = credito && d.abierta ? `<div class="tj-bot"><span class="${d.cara ? 'no' : 'si'}">Mi pago</span><span class="${d.cara ? 'si' : 'no'}">Mi tarjeta${d.falta ? '<small>Faltan 3 datos</small>' : ''}</span></div>` : '';
  const dentro = d.abierta ? `<div class="tj-frente">${ARMAR[idea](d, m, cab)}</div>` : cab(`<b>${credito ? `<small>Debes</small>${$(d.debe)}` : $(d.saldo)}</b>`);
  return `<article class="tj ${d.tipo}${d.abierta ? ' ab' : ''}${d.cara ? ' cara1' : ''}" style="${tonos(m)}">${idea === 'centro' ? botones + dentro : dentro + botones}</article>`;
}

export function pintar(idea, cuentas, tarjetas) {
  if (!document.getElementById('zz-css')) { const s = document.createElement('style'); s.id = 'zz-css'; s.textContent = CSS; document.head.append(s); }
  const poner = (sel, datos, texto) => {
    const viejas = [...document.querySelectorAll(sel)], caja = document.createElement('div');
    caja.className = `zz ${idea}${idea === 'centro' ? '' : ' abajo'}`;
    caja.innerHTML = datos.map((d) => tarjeta(d, idea)).join('') + bolsillo(texto);
    const fuera = document.createElement('div'); fuera.className = 'zz-caja'; fuera.append(caja); viejas[0].before(fuera); viejas.forEach((v) => v.remove());
  };
  poner('.cuenta-card:not(.cuenta-card--tarjeta)', cuentas, true);
  document.getElementById('tesoreria-transferir')?.remove();
  poner('.cuenta-card--tarjeta', tarjetas);
}
