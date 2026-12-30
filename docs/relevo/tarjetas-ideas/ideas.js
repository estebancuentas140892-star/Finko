/* Muestra, no es código de la app: ideas de aspecto para las tarjetas de Mis cuentas, montadas sobre la sección real.
   Los datos y los dos botones son los que Esteban ya escogió (docs/relevo/cobros-diseno). Cifras inventadas. */
import { coloresDeTarjeta, resolverMarca } from '/modules/infra/marcas.js';
import { tonosDeMarca } from '/modules/infra/tonos.js';

const claro = () => document.body.classList.contains('light-theme');
const P = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
let serie = 0;

/** El logo suelto, en un solo metal. El punto rosado de Nequi no cambia. */
function logo(m, tinta) {
  const g = `tjl${serie++}`, s = document.getElementById(m.simbolo);
  const cuerpo = s.innerHTML.replace(/fill="(?!none|#fe0086)[^"]*"/g, `fill="url(#${g})"`);
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">${tinta.map((c, i) => `<stop offset="${i / (tinta.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient></defs>${cuerpo}</svg>`;
}
const metal = (hex) => { const t = tonosDeMarca(hex); return [t.luz, t.color, t.base, t.color, t.hondo]; };
const PLATA = ['#ffffff', '#d5dade', '#f6f8f9', '#aeb6bc'];
const TINTA = ['#57524a', '#1d1a14', '#3a352c', '#12100c'];
/** Sobre su color: plata, o negro si la letra es negra. Sobre neutro: el color del banco que se vea. */
const sobreColor = (m) => logo(m, (m.texto ?? '#fff').toLowerCase() === '#ffffff' ? PLATA : TINTA);
/* La casa de Davivienda, llena, como en "¿Dónde tienes tu dinero?": solo su contorno de afuera. */
const llena = (m, tinta) => { const l = logo(m, tinta); return m.id === 'Davivienda' ? l.replace(/ d="([^"]*)"/, (_, d) => ` d="${d.slice(0, d.search(/z/i) + 1)}"`).replace(/stroke="#fff"/, 'stroke="none"') : l; };
const metalSobreColor = (m) => llena(m, (m.texto ?? '#fff').toLowerCase() === '#ffffff' ? PLATA : ['#7a7263', '#1d1a14', '#5a5345', '#1d1a14', '#0c0a07']);
function sobreNeutro(m) {
  if (m.id === 'Bancolombia') return logo(m, claro() ? TINTA : metal('#ffd400'));
  if (m.id === 'Nequi') return logo(m, claro() ? ['#6b2f73', '#3a1040', '#59235f', '#260a2b'] : PLATA);
  return llena(m, metal(m.color));
}

/* 2. Lomas y palmas de cera en los tonos del banco; el logo sale como el sol. */
const palma = (x, y, h, o) => `<g transform="translate(${x} ${y})" opacity="${o}"><path d="M-1.3 0L-.7 ${-h}H.7L1.3 0Z"/>${P(9, (i) => { const a = -170 + i * 20, r = h * 0.3, q = (a * Math.PI) / 180, ex = Math.cos(q) * r, ey = Math.sin(q) * r * 0.75 + r * 0.32; return `<path d="M0 ${-h}Q${(ex * 0.55).toFixed(1)} ${(-h + ey - r * 0.5).toFixed(1)} ${ex.toFixed(1)} ${(-h + ey).toFixed(1)}Q${(ex * 0.5).toFixed(1)} ${(-h + ey - r * 0.22).toFixed(1)} 0 ${-h}Z"/>`; })}</g>`;
const lomas = () => `<svg class="lomas" viewBox="0 0 361 190" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<path class="l1" d="M0 118C50 92 96 98 150 112S262 74 361 96V190H0Z"/><g class="p1">${palma(341, 94, 50, 1)}${palma(222, 101, 24, 1)}</g>
<path class="l2" d="M0 142C70 116 130 140 196 134S300 108 361 124V190H0Z"/><g class="p2">${palma(325, 116, 58, 1)}</g>
<path class="l3" d="M0 166C80 146 150 170 230 160S330 148 361 154V190H0Z"/></svg>`;

/* 3. Tejido: cada banco con su figura, punto por punto. */
const FIGURAS = {
  rombo: ['....X....', '...XXX...', '..XX.XX..', '.XX.o.XX.', 'XX.ooo.XX', '.XX.o.XX.', '..XX.XX..', '...XXX...'],
  rayo: ['X...o...X', 'XX.ooo.XX', '.XXo.oXX.', '..XX.XX..', 'o..XXX..o', 'oo..X..oo', '.oo...oo.', '..oo.oo..'],
  grada: ['XXXXXXXXX', '..XXXXX..', '...XXX...', '....X....', 'o.......o', 'ooo...ooo', '..oo.oo..', '...ooo...'],
};
const FIGURA = { Bancolombia: 'rombo', Nequi: 'rayo', Davivienda: 'grada', Nubank: 'rayo' };
function tejido(m) {
  const f = FIGURAS[FIGURA[m.id] ?? 'rombo'], k = 4, id = `tjt${serie++}`;
  const hilo = f.map((r, y) => [...r].map((c, x) => (c === '.' ? '' : `<rect class="${c === 'X' ? 'h1' : 'h2'}" x="${x * k + 0.3}" y="${y * k + 0.3}" width="${k - 0.6}" height="${k - 0.6}" rx="1.1"/>`)).join('')).join('');
  return `<svg class="tejido" aria-hidden="true"><defs><pattern id="${id}" width="${9 * k}" height="${8 * k}" patternUnits="userSpaceOnUse">${hilo}</pattern></defs><rect width="100%" height="100%" fill="url(#${id})"/></svg>`;
}

const CSS = `
.zz{display:flex;flex-direction:column;font-variant-numeric:tabular-nums;line-height:1.2}
#sec-tesoreria .zz-caja{container-type:inline-size;width:100%}
.zz *{box-sizing:border-box}
.tj{position:relative;isolation:isolate;overflow:hidden;border-radius:22px;padding:0 0 26px;color:var(--tj-letra);box-shadow:inset 0 1.5px 0 rgb(255 255 255/.5),inset 0 -2px 3px rgb(0 0 0/.2),0 -3px 8px rgb(0 0 0/.18),0 8px 16px -6px rgb(0 0 0/.42)}
.tj+.tj{margin-top:-18px}.tj:last-child{padding-bottom:10px}.tj.ab{padding-bottom:28px}.tj.ab:last-child{padding-bottom:14px}
.tj:has(+.tj-bot){padding-bottom:10px}.tj p,.tj h3{margin:0;color:inherit}.tj-c,.tj-dos b,.tj-dat b,.tj-n{white-space:nowrap}
.tj-cab{display:flex;flex-wrap:wrap;align-items:center;gap:0 11px;min-height:50px;padding:9px 15px 0 12px}
.tj-cab>div{flex:1 1 auto;min-width:0}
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
.tj-bot{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-bottom:5px}
.tj+.tj-bot{margin-top:10px}
.tj-bot span{display:grid;place-content:center;text-align:center;min-height:46px;font-size:.9375rem;font-weight:600;background:var(--neutro);box-shadow:var(--sombra);color:var(--fk-text-primary)}
.tj-bot small{display:block;font-size:.8125rem;font-weight:500}
.tj-bot span:first-child{border-radius:22px 10px 10px 10px}.tj-bot span:last-child{border-radius:10px 22px 10px 10px}
.tj-bot .si{background:linear-gradient(180deg,rgb(255 255 255/.3),transparent 14px),linear-gradient(155deg,var(--tj-alto),var(--tj-bajo));color:var(--tj-letra)}
.tj-bot+.tj{border-top-left-radius:10px;border-top-right-radius:10px;margin-top:0}
.tj-deco{position:absolute;inset:0;z-index:-1;pointer-events:none}
.zz{--neutro:linear-gradient(180deg,#464c57,#343a44);--sombra:inset 0 1.5px 0 rgb(255 255 255/.16),inset 0 -2px 3px rgb(0 0 0/.3),0 6px 12px -5px rgb(0 0 0/.6);--rojo:#ffb3b0}
.light-theme .zz{--neutro:linear-gradient(180deg,#fff 40%,#e9f1ec);--sombra:inset 0 1.5px 0 #fff,inset 0 -2px 2px rgb(22 66 58/.12),0 6px 12px -5px rgb(22 66 58/.4);--rojo:#a81d29}

/* 1. Metal: casilla neutra, el color va en el logo */
.metal .tj{background:var(--neutro);color:var(--fk-text-primary);--tj-letra:var(--fk-text-primary);box-shadow:var(--sombra),0 -3px 8px rgb(0 0 0/.12)}
.metal .tj-logo svg{width:38px;height:38px}
.metal .ab .tj-logo{display:none}
.metal .ab .tj-cab{padding-left:16px}
.metal .tj-gran{position:absolute;right:14px;top:8px;width:104px;height:104px}.metal .tj-gran svg{width:100%;height:100%;filter:drop-shadow(0 5px 5px rgb(0 0 0/.35))}
.metal :is(.cara1,.vencida) .tj-gran{width:58px;height:58px;top:2px}
.metal .tj-bar{background:color-mix(in srgb,var(--fk-text-primary),transparent 86%)}.metal .tj-bar i{background:linear-gradient(180deg,rgb(255 255 255/.45),transparent 60%),var(--barra)}

/* 5. Actual con el logo en metal (Esteban, 2026-12-30): el fondo de hoy, la franja y el chip; el logo, grande y suelto */
.actual .tj{background:linear-gradient(180deg,rgb(255 255 255/.34),transparent 14px),radial-gradient(120% 90% at 0 0,color-mix(in srgb,var(--tj-luz),transparent 30%),transparent 60%),linear-gradient(155deg,var(--tj-alto),var(--tj-bajo))}
.actual .credito{background:linear-gradient(180deg,rgb(255 255 255/.34),transparent 14px),linear-gradient(118deg,transparent 57%,var(--tj-franja) 57.2%,var(--tj-alto) 72%,transparent 72.2%),linear-gradient(155deg,var(--tj-alto),var(--tj-bajo))}
.actual .ab .tj-logo{display:none}.actual .ab .tj-cab{padding-left:16px}
.actual .tj-gran{position:absolute;right:14px;top:8px;width:104px;height:104px}.actual .tj-gran svg{width:100%;height:100%;filter:drop-shadow(0 1px 0 rgb(255 255 255/.35)) drop-shadow(0 5px 4px rgb(0 0 0/.42))}
.actual :is(.cara1,.vencida) .tj-gran{width:58px;height:58px;top:2px}
.actual .chip{position:absolute;left:196px;top:13px;width:42px;height:32px;border-radius:7px;background:linear-gradient(135deg,#fdf3cf,#d9b866 45%,#f3dea0 60%,#a98439);box-shadow:inset 0 0 0 1px rgb(80 55 10/.55),0 1px 2px rgb(0 0 0/.35)}
.actual .chip::before,.actual .chip::after{content:"";position:absolute;border:solid rgb(80 55 10/.6)}.actual .chip::before{inset:9px 0;border-width:1px 0}.actual .chip::after{inset:0 13px;border-width:0 1px}

/* 2. Paisaje */
.paisaje .tj{background:linear-gradient(180deg,rgb(255 255 255/.3),transparent 12px),linear-gradient(180deg,var(--cielo1),var(--cielo2) 75%)}
.paisaje .lomas{position:absolute;inset:auto 0 0;width:100%;height:100%;min-height:150px}
.paisaje .l1,.paisaje .p1{fill:var(--l1)}.paisaje .l2,.paisaje .p2{fill:var(--l2)}.paisaje .l3{fill:var(--l3)}
.paisaje .sol{position:absolute;right:50px;top:10px;width:92px;height:92px;border-radius:50%;background:radial-gradient(circle at 35% 28%,var(--sol1),var(--sol2));box-shadow:0 0 34px 8px color-mix(in srgb,var(--sol1),transparent 55%);display:grid;place-items:center}
.paisaje .sol svg{width:66px;height:66px;filter:drop-shadow(0 1.5px 1px rgb(0 0 0/.3))}
.paisaje .tj:not(.ab) .sol,.paisaje .cara1 .sol,.paisaje .ab:not(.cara1) .tj-logo{display:none}
.paisaje .ab:not(.cara1) .tj-cab{padding-left:16px}
.paisaje .tj:not(.ab){background:linear-gradient(180deg,rgb(255 255 255/.3),transparent 12px),var(--l1)}.paisaje .tj:not(.ab) .lomas{min-height:0;height:112px}.paisaje .tj:not(.ab) .p1,.paisaje .tj:not(.ab) .p2,.paisaje .cara1 .p1,.paisaje .cara1 .p2{display:none}
.paisaje .vencida .sol{width:54px;height:54px;top:3px;right:14px}.paisaje .vencida .sol svg{width:40px;height:40px}.paisaje .vencida .p1,.paisaje .vencida .p2{display:none}

/* 3. Tejida */
.tejida .tj{background:linear-gradient(180deg,rgb(255 255 255/.28),transparent 12px),linear-gradient(155deg,var(--tj-alto),var(--tj-bajo));padding-right:46px}
.tejida .faja{position:absolute;inset:0 0 0 auto;width:41px;background:var(--faja);border-left:3px solid var(--filo);box-shadow:-3px 0 6px rgb(0 0 0/.25)}
.tejida .faja::before{content:"";position:absolute;inset:0 auto 0 -10px;border-left:2px dashed color-mix(in srgb,var(--tj-letra),transparent 45%)}
.tejida .tejido{position:absolute;inset:0;left:1px;width:36px;height:100%}
.tejida .h1{fill:var(--h1)}.tejida .h2{fill:var(--h2)}
.tejida .tj-cab{padding-right:4px}.tejida .tj-cu{padding-right:6px}

@container (max-width:19rem){.actual .chip{display:none}:is(.metal,.actual) .ab .tj-gran{width:50px;height:50px;top:4px}.paisaje .ab .sol{width:54px;height:54px;top:3px;right:14px}.paisaje .ab .sol svg{width:40px;height:40px}.paisaje .p1,.paisaje .p2{display:none}.tejida .tj-dos,.tiquete .tj-dos{font-size:.8125rem;gap:6px}.zz .tj-c{font-size:1.75rem}.tiquete .tj{grid-template-columns:4.4rem 1fr!important}.tiquete .cabo em:first-child{font-size:.8125rem!important}.tiquete .cabo b{font-size:2.25rem!important}.tiquete .tj-cab{padding-right:11px}.tiquete .tj-cu{padding:7px 11px 0 14px}}

/* 4. Tiquete */
.tiquete .tj{display:grid;grid-template-columns:4.875rem 1fr;padding:0;background:none;box-shadow:none;overflow:visible;filter:drop-shadow(0 6px 7px rgb(0 0 0/.3));color:var(--fk-text-primary)}
.tiquete .tj+.tj{margin-top:6px}
.tiquete .cabo,.tiquete .resto{--m:9px}
.tiquete .cabo{display:grid;place-content:center;justify-items:center;text-align:center;border-radius:22px 0 0 22px;color:var(--tj-letra);background:linear-gradient(180deg,rgb(255 255 255/.32),transparent 12px),linear-gradient(155deg,var(--tj-alto),var(--tj-bajo));-webkit-mask:radial-gradient(circle var(--m) at 100% 0,#0000 98%,#000) top/100% 51% no-repeat,radial-gradient(circle var(--m) at 100% 100%,#0000 98%,#000) bottom/100% 51% no-repeat;font-weight:600;font-size:.875rem}
.tiquete .cabo b{font-size:2.75rem;line-height:.95;font-weight:800;letter-spacing:-.05em}.tiquete .cabo em{font-style:normal;font-size:.875rem;font-weight:700}.tiquete .cabo b+em{font-size:1.0625rem}
.tiquete .cabo svg{width:46px;height:46px;filter:drop-shadow(0 2px 2px rgb(0 0 0/.35))}.tiquete .tj:not(.ab) .cabo svg{width:38px;height:38px}
.tiquete .resto{position:relative;min-width:0;border-radius:0 22px 22px 0;background:var(--neutro);-webkit-mask:radial-gradient(circle var(--m) at 0 0,#0000 98%,#000) top/100% 51% no-repeat,radial-gradient(circle var(--m) at 0 100%,#0000 98%,#000) bottom/100% 51% no-repeat;padding-bottom:9px}
.tiquete .ab .resto{padding-bottom:14px}
.tiquete .resto::before{content:"";position:absolute;left:-1px;top:15px;bottom:15px;border-left:2.5px dotted color-mix(in srgb,var(--fk-text-primary),transparent 62%)}
.tiquete .tj-bot+.tj .cabo{border-top-left-radius:10px}.tiquete .tj-bot+.tj .resto{border-top-right-radius:10px}
.tiquete .tj .tj-logo{display:none}.tiquete .ab .resto .tj-logo{display:grid;width:30px;height:30px;order:2}.tiquete .cuenta.ab .resto .tj-logo{display:none}
.tiquete .tj-bar{--tj-letra:var(--fk-text-primary)}.tiquete .tj-bar i{background:linear-gradient(180deg,rgb(255 255 255/.45),transparent 60%),var(--barra)}
.tiquete .tj-dos b,.tiquete .tj-dat b{font-size:.9375rem}.tiquete .tj-dat{gap:10px 8px}
.tiquete .vencida .cabo{background:linear-gradient(180deg,rgb(255 255 255/.25),transparent 12px),linear-gradient(155deg,#b4232f,#861620);color:#fff}
.tiquete .tj-cab{padding-left:16px}
`;

const mezcla = (a, b, n) => `color-mix(in oklab,${a},${b} ${n}%)`;
/** Los tonos de cada idea, sacados del color del banco. Con letra negra, todo claro; con blanca, todo hondo. */
function tonos(m) {
  const negra = (m.texto ?? '#fff').toLowerCase() !== '#ffffff', A = 'var(--tj-alto)', B = 'var(--tj-bajo)', n = !claro();
  const v = negra
    ? { cielo1: n ? '#f5b41d' : '#ffe680', cielo2: n ? '#ffd65c' : '#fff0b8', sol1: '#fffbe6', sol2: '#ffe27a', l1: '#f7c640', l2: '#f0b429', l3: n ? '#e2a01c' : '#e9a91f', faja: '#241c0c', filo: '#1d1a14', h1: '#ffd21f', h2: '#f4f0e2' }
    : { cielo1: B, cielo2: mezcla(A, 'var(--tj-luz)', 60), sol1: mezcla('var(--tj-luz)', '#fff', 22), sol2: A, l1: mezcla(A, B, 45), l2: B, l3: mezcla(B, '#000', 28), faja: mezcla('#f6efdc', 'var(--tj-luz)', 6), filo: '#fffaf0', h1: A, h2: mezcla(A, '#e0a526', 78) };
  const barra = m.id === 'Nequi' ? '#8a3a94' : tonosDeMarca(m.color).base;
  return `${coloresDeTarjeta(m)};--barra:${barra};${Object.entries(v).map(([k, x]) => `--${k}:${x}`).join(';')}`;
}
const $ = (n) => `$${n.toLocaleString('es-CO')}`;

function cuerpo(d, idea) {
  if (d.tipo === 'cuenta') return `<p class="tj-k">Tienes</p><p class="tj-c">${$(d.saldo)}</p><div class="tj-dat" style="min-height:0;margin-top:11px"><div>4x1000<b>${d.gmf}</b></div><div>Cuota de manejo<b>No cobra</b></div><div class="tj-llave"><div>Tu llave de Bre-B<b><u>•••• 4567</u></b></div><i>Copiar</i></div></div>`;
  if (d.cara) {
    const f = (v) => (v ? v : null), ay = '<svg class="icon"><use href="#i-ayuda"/></svg>';
    return `<div class="tj-dat"><div>Cupo total<b>${$(d.cupo)}</b></div><div><span class="tj-n">Fecha de corte${ay}</span><b>${f(!d.falta && 'Día 20') ?? '<u>Agrégala</u>'}</b></div><div>Cuota de manejo<b>${f(!d.falta && '$32.900 al mes') ?? '<u>Agrégala</u>'}</b></div><div>Vence la tarjeta<b>${f(!d.falta && '10/28') ?? '<u>Agrégalo</u>'}</b></div><div class="tj-cob">¿Qué me cobra esta tarjeta?</div></div>`;
  }
  const cuando = idea === 'tiquete' ? (d.vencida ? 'Debías pagar' : 'Paga') : d.vencida ? 'Debías pagar el 15 de diciembre' : 'Paga hasta el 10 de enero';
  return `<p class="tj-k">${cuando}</p><p class="tj-c">${$(d.pago)}</p><div class="tj-dos"><div>Debes<b>${$(d.debe)}</b></div><div>${idea === 'tiquete' ? 'Te queda' : 'Cupo que te queda'}<b>${$(d.cupo - d.debe)}</b></div></div><div class="tj-bar"><i style="width:${(100 * d.debe) / d.cupo}%"></i></div>`;
}
function deco(d, m, idea) {
  if (idea === 'metal') return d.abierta ? `<div class="tj-gran">${sobreNeutro(m)}</div>` : '';
  if (idea === 'actual') return d.abierta ? `${d.tipo === 'credito' ? '<div class="chip"></div>' : ''}<div class="tj-gran">${metalSobreColor(m)}</div>` : '';
  if (idea === 'paisaje') return `<div class="sol">${sobreColor(m)}</div>${lomas()}`;
  if (idea === 'tejida') return `<div class="faja">${tejido(m)}</div>`;
  return '';
}
function tarjeta(d, idea) {
  const m = resolverMarca(d.banco), credito = d.tipo === 'credito';
  const suLogo = idea === 'actual' ? metalSobreColor(m) : idea === 'metal' || idea === 'tiquete' ? sobreNeutro(m) : sobreColor(m);
  const cifra = d.abierta ? '' : `<b>${credito ? `<small>Debes</small>${$(d.debe)}` : $(d.saldo)}</b>`;
  const cab = `<div class="tj-cab"><span class="tj-logo">${suLogo}</span><div><h3>${d.nombre ?? d.banco}</h3><p>${d.que}</p></div>${cifra}</div>`;
  const dentro = d.abierta ? `<div class="tj-cu">${cuerpo(d, idea)}</div>` : '';
  const cls = `tj ${d.tipo}${d.abierta ? ' ab' : ''}${d.cara ? ' cara1' : ''}${d.vencida ? ' vencida' : ''}`;
  const botones = credito && d.abierta ? `<div class="tj-bot" style="${tonos(m)}"><span class="${d.cara ? '' : 'si'}">Mi pago</span><span class="${d.cara ? 'si' : ''}">Mi tarjeta${d.falta ? '<small>Faltan 3 datos</small>' : ''}</span></div>` : '';
  const html = idea === 'tiquete'
    ? `<article class="${cls}" style="${tonos(m)}"><div class="cabo">${credito && d.abierta ? (d.vencida ? '<em>Venció el</em><b>15</b><em>dic</em>' : '<em>Hasta el</em><b>10</b><em>ene</em>') : sobreColor(m)}</div><div class="resto">${cab}${dentro}</div></article>`
    : `<article class="${cls}" style="${tonos(m)}"><div class="tj-deco">${deco(d, m, idea)}</div>${cab}${dentro}</article>`;
  return botones + html;
}

export function pintar(idea, cuentas, tarjetas) {
  if (!document.getElementById('zz-css')) { const s = document.createElement('style'); s.id = 'zz-css'; s.textContent = CSS; document.head.append(s); }
  const poner = (sel, datos) => {
    const viejas = [...document.querySelectorAll(sel)], caja = document.createElement('div');
    caja.className = `zz ${idea}`;
    caja.innerHTML = datos.map((d) => tarjeta(d, idea)).join('');
    const fuera = document.createElement('div'); fuera.className = 'zz-caja'; fuera.append(caja); viejas[0].before(fuera); viejas.forEach((v) => v.remove());
  };
  poner('.cuenta-card:not(.cuenta-card--tarjeta)', cuentas);
  poner('.cuenta-card--tarjeta', tarjetas);
}
