/* Muestra, no es código de la app: acabados de tarjeta real para Mis cuentas, montados sobre la sección real.
   Los datos y los dos botones son los que Esteban ya escogió (docs/relevo/cobros-diseno). Cifras inventadas. */
import { coloresDeTarjeta, resolverMarca } from '/modules/infra/marcas.js';

const P = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
let serie = 0;
const PLATA = ['#ffffff', '#d5dade', '#f6f8f9', '#aeb6bc'], ORO = ['#fff0a8', '#ffd400', '#ffe875', '#d9a400'];
const TINTA = ['#7a7263', '#1d1a14', '#5a5345', '#1d1a14', '#0c0a07'];
const negra = (m) => (m.texto ?? '#fff').toLowerCase() !== '#ffffff';

/** El logo suelto, en metal. Conserva sus colores el que se reconoce por ellos: el punto de Nequi, el rojo de Banco de Bogotá y la casa de Davivienda. */
function logo(m, idea) {
  if (m.id === 'Banco de Bogotá') return `<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#${m.simbolo}"/></svg>`;
  const g = `tjl${serie++}`, cuerpo = document.getElementById(m.simbolo).innerHTML;
  const def = (tinta) => `<defs><linearGradient id="${g}" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">${tinta.map((c, i) => `<stop offset="${i / (tinta.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient></defs>`;
  if (m.id === 'Davivienda') { const d = cuerpo.match(/ d="([^"]*)"/)[1]; return `<svg viewBox="0 0 24 24" aria-hidden="true">${def(PLATA)}<path d="${d.slice(0, d.search(/z/i) + 1)}" fill="#e5141f" stroke="url(#${g})" stroke-width="1.15" stroke-linejoin="round"/></svg>`; }
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${def(!negra(m) ? PLATA : idea === 'negra' ? ORO : TINTA)}${cuerpo.replace(/fill="(?!none|#fe0086)[^"]*"/g, `fill="url(#${g})"`)}</svg>`;
}

/* Líneas finas grabadas, como las de seguridad de un plástico. */
const lineas = () => `<svg class="lin" viewBox="0 0 361 230" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${P(26, (i) => { let d = ''; for (let x = -4; x <= 366; x += 6) d += `${d ? 'L' : 'M'}${x} ${(i * 10 - 12 + (10 + i * 0.7) * Math.sin(x / 52 + i * 0.13) + 5 * Math.sin(x / 21 - i * 0.2)).toFixed(1)}`; return `<path d="${d}"/>`; })}</svg>`;

const CSS = `
.zz{display:flex;flex-direction:column;font-variant-numeric:tabular-nums;line-height:1.2}
#sec-tesoreria .zz-caja{container-type:inline-size;width:100%}
.zz *{box-sizing:border-box}
.tj{position:relative;isolation:isolate;overflow:hidden;border-radius:22px;padding:0 0 26px;color:var(--tj-letra);box-shadow:inset 0 1.5px 0 rgb(255 255 255/.5),inset 0 -2px 3px rgb(0 0 0/.2),0 -3px 8px rgb(0 0 0/.18),0 8px 16px -6px rgb(0 0 0/.42)}
.tj+.tj{margin-top:-18px}.tj:last-child{padding-bottom:10px}.tj.ab{padding-bottom:28px}.tj.ab:last-child{padding-bottom:14px}
.tj p,.tj h3{margin:0;color:inherit}.tj-c,.tj-dos b,.tj-dat b,.tj-n{white-space:nowrap}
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
.tj-deco{position:absolute;inset:0;z-index:-1;pointer-events:none}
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
/* Chip y logo, cada uno en su lado: el chip a la izquierda, junto al pago; el logo, arriba a la derecha. */
.tj{--chapa:linear-gradient(155deg,var(--tj-alto),var(--tj-bajo));background:var(--chapa)}
.ab .tj-cab{padding:6px 16px 0;min-height:46px}.cuenta.ab .tj-cab{padding-top:12px}.ab .tj-logo{display:none}
.tj-gran{position:absolute;right:16px;top:-2px;width:74px;height:74px}.tj-gran svg{width:100%;height:100%;filter:drop-shadow(0 1px 0 rgb(255 255 255/.3)) drop-shadow(0 4px 3px rgb(0 0 0/.42))}
.tj-frente{position:relative}.cuenta .tj-gran{top:8px;width:92px;height:92px}.cara1 .tj-gran,.vencida .tj-gran{width:50px;height:50px;top:2px}
.tj-pago{display:flex;align-items:center;gap:13px}
.chip{flex:none;position:relative;width:44px;height:34px;border-radius:7px;background:linear-gradient(135deg,#fdf3cf,#d9b866 45%,#f3dea0 60%,#a98439);box-shadow:inset 0 0 0 1px rgb(80 55 10/.55),0 1px 2px rgb(0 0 0/.35)}
.chip::before,.chip::after{content:"";position:absolute;border:solid rgb(80 55 10/.6)}.chip::before{inset:10px 0;border-width:1px 0}.chip::after{inset:0 14px;border-width:0 1px}
.cara1 .tj-dat{min-height:112px}
@container (max-width:19rem){.zz .tj-c{font-size:1.75rem}.tj-gran{width:46px!important;height:46px!important;top:2px!important}.chip{width:36px;height:28px}.chip::before{inset:8px 0}.chip::after{inset:0 11px}.tj-pago{gap:10px}.vencida .chip{display:none}.tj-dos{font-size:.8125rem}}

/* La billetera: la última tarjeta queda metida en el bolsillo. El de las cuentas lleva "Transferir o retirar". */
.zz{padding:0 5px;--c1:#8f5733;--c2:#54301b;--hilo:#e7c08a}
.zz:not(.light-theme *){--c1:#6d4229;--c2:#371e11}
.bols{position:relative;z-index:1;margin:-22px -5px 0;height:var(--alto);filter:drop-shadow(0 -2px 3px rgb(0 0 0/.4)) drop-shadow(0 7px 7px rgb(0 0 0/.35))}
.bols svg.cuero{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.bols>p{position:absolute;inset:auto 22px 12px;margin:0;display:flex;align-items:center;gap:11px;min-height:44px;color:#fff;font-size:1rem;font-weight:600;line-height:1.2}
.bols>p .icon{width:26px;height:26px;--fk-icon-size:26px;color:var(--hilo)}.bols>p .fin{margin-left:auto;width:18px;height:18px;--fk-icon-size:18px;color:#fff}
.bols>p small{display:block;font-size:.875rem;font-weight:500}
.zz .tj:nth-last-child(2){padding-bottom:32px}

@container (max-width:19rem){.bols>p small{display:none}}
@container (max-width:17rem){.tj-pago .chip{display:none}}

/* 1. Mate: luz suave y pareja, sin raya */
.mate .tj{background:radial-gradient(130% 120% at 12% -10%,color-mix(in srgb,var(--tj-luz),transparent 25%),transparent 62%),radial-gradient(90% 90% at 100% 110%,rgb(0 0 0/.16),transparent 70%),var(--chapa)}
/* 2. Metal cepillado */
.cepillado .tj{background:linear-gradient(100deg,transparent 4%,rgb(255 255 255/var(--brillo)) 24%,transparent 46%,rgb(0 0 0/.12) 66%,rgb(255 255 255/calc(var(--brillo)*.6)) 90%,transparent),var(--chapa);box-shadow:inset 0 0 0 1.5px rgb(255 255 255/.34),inset 0 -2px 3px rgb(0 0 0/.3),0 -3px 8px rgb(0 0 0/.18),0 8px 16px -6px rgb(0 0 0/.5)}
.cepillado .tj-deco{background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300'%3E%3Cfilter id='a'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.006 1.1' numOctaves='2'/%3E%3CfeColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 1.6 0 0 0 -.35'/%3E%3C/filter%3E%3Cfilter id='b'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.006 1.1' numOctaves='2' seed='4'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 2.4 0 0 0 -1'/%3E%3C/filter%3E%3Crect width='400' height='300' filter='url(%23b)'/%3E%3C/svg%3E");opacity:var(--grano);border-radius:inherit}
/* 3. Líneas grabadas */
.lineas .lin{position:absolute;inset:0;width:100%;height:100%}.lineas .lin path{fill:none;stroke:var(--tj-letra);stroke-width:.8;opacity:var(--raya)}
/* 4. Negra, con el canto y el botón del color del banco */
.negra .tj{color:#fff;--tj-letra:#fff;background:radial-gradient(120% 110% at 10% -10%,#4a4f57,transparent 60%),linear-gradient(155deg,#2b2f35,#101215);box-shadow:inset 0 0 0 2px var(--canto),inset 0 -3px 4px rgb(0 0 0/.4),0 -3px 8px rgb(0 0 0/.2),0 8px 16px -6px rgb(0 0 0/.5)}
.negra .tj-bar i{background:linear-gradient(180deg,rgb(255 255 255/.4),transparent 60%),var(--canto)}
.negra .tj-bot .no{background:color-mix(in oklab,#0c0e10,var(--canto) 16%)}
`;

/** El bolsillo de cuero, con su costura y la muesca del dedo. */
function bolsillo(texto) {
  const h = texto ? 84 : 46, u = `tjb${serie++}`;
  const borde = (k) => `M${k} ${22 + k}Q${k} ${6 + k} ${18 + k} ${6 + k}H140C158 ${6 + k} 160 ${20 + k} 185 ${20 + k}S212 ${6 + k} 230 ${6 + k}H${353 - k}Q${371 - k} ${6 + k} ${371 - k} ${22 + k}V${h - 26}Q${371 - k} ${h - k} ${345 - k} ${h - k}H${26 + k}Q${k} ${h - k} ${k} ${h - 26}Z`;
  return `<div class="bols" style="--alto:${h}px"><svg class="cuero" viewBox="0 0 371 ${h}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--c1)"/><stop offset="1" style="stop-color:var(--c2)"/></linearGradient><filter id="${u}f" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.5 0 0 0 -.62"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs><path d="${borde(0)}" fill="url(#${u})"/><path d="${borde(0)}" filter="url(#${u}f)" opacity=".5"/><path d="${borde(1)}" fill="none" stroke="rgb(255 255 255/.28)" stroke-width="1.2"/><path d="${borde(6)}" fill="none" stroke="var(--hilo)" stroke-width="1.5" stroke-dasharray="6 4" opacity=".85" vector-effect="non-scaling-stroke"/></svg>${texto ? '<p><svg class="icon"><use href="#i-transferencia"/></svg><span>Transferir o retirar<small>Entre tus cuentas o a efectivo</small></span><svg class="icon fin"><use href="#i-chevron-right"/></svg></p>' : ''}</div>`;
}

function tonos(m) {
  const A = 'var(--tj-alto)', B = 'var(--tj-bajo)', mez = (a, b, n) => `color-mix(in oklab,${a},${b} ${n}%)`;
  const v = negra(m)
    ? { hueco: '#e3a500', brillo: 0.42, grano: 0.5, raya: 0.13 }
    : { hueco: mez(B, '#000', 14), brillo: 0.13, grano: 0.13, raya: 0.16 };
  const canto = { Bancolombia: '#ffd400', Davivienda: '#e5141f', Nequi: '#c3479f', 'Banco de Bogotá': '#2f6fc4', Nubank: '#8f3fe0' }[m.id];
  return `${coloresDeTarjeta(m)};--canto:${canto};${Object.entries(v).map(([k, x]) => `--${k}:${x}`).join(';')}`;
}
const $ = (n) => `$${n.toLocaleString('es-CO')}`;

function cuerpo(d) {
  if (d.tipo === 'cuenta') return `<p class="tj-k">Tienes</p><p class="tj-c">${$(d.saldo)}</p><div class="tj-dat" style="min-height:0;margin-top:11px"><div>4x1000<b>${d.gmf}</b></div><div>Cuota de manejo<b>No cobra</b></div><div class="tj-llave"><div>Tu llave de Bre-B<b><u>•••• 4567</u></b></div><i>Copiar</i></div></div>`;
  if (d.cara) {
    const f = (v) => (v ? v : null), ay = '<svg class="icon"><use href="#i-ayuda"/></svg>';
    return `<div class="tj-dat"><div>Cupo total<b>${$(d.cupo)}</b></div><div><span class="tj-n">Fecha de corte${ay}</span><b>${f(!d.falta && 'Día 20') ?? '<u>Agrégala</u>'}</b></div><div>Cuota de manejo<b>${f(!d.falta && '$32.900 al mes') ?? '<u>Agrégala</u>'}</b></div><div>Vence la tarjeta<b>${f(!d.falta && '10/28') ?? '<u>Agrégalo</u>'}</b></div><div class="tj-cob">¿Qué me cobra esta tarjeta?</div></div>`;
  }
  return `<div class="tj-pago"><div class="chip"></div><div><p class="tj-k">${d.vencida ? 'Debías pagar el 15 de diciembre' : 'Paga hasta el 10 de enero'}</p><p class="tj-c">${$(d.pago)}</p></div></div><div class="tj-dos"><div>Debes<b>${$(d.debe)}</b></div><div>Cupo que te queda<b>${$(d.cupo - d.debe)}</b></div></div><div class="tj-bar"><i style="width:${(100 * d.debe) / d.cupo}%"></i></div>`;
}
function tarjeta(d, idea) {
  const m = resolverMarca(d.banco), credito = d.tipo === 'credito';
  const cifra = d.abierta ? '' : `<b>${credito ? `<small>Debes</small>${$(d.debe)}` : $(d.saldo)}</b>`;
  const cab = `<div class="tj-cab"><span class="tj-logo">${logo(m, idea)}</span><div><h3>${d.nombre ?? d.banco}</h3><p>${d.que}</p></div>${cifra}</div>`;
  const botones = credito && d.abierta ? `<div class="tj-bot"><span class="${d.cara ? 'no' : 'si'}">Mi pago</span><span class="${d.cara ? 'si' : 'no'}">Mi tarjeta${d.falta ? '<small>Faltan 3 datos</small>' : ''}</span></div>` : '';
  const dentro = d.abierta ? `<div class="tj-frente"><div class="tj-gran">${logo(m, idea)}</div>${cab}<div class="tj-cu">${cuerpo(d)}</div></div>` : cab;
  return `<article class="tj ${d.tipo}${d.abierta ? ' ab' : ''}${d.cara ? ' cara1' : ''}${d.vencida ? ' vencida' : ''}" style="${tonos(m)}"><div class="tj-deco">${idea === 'lineas' ? lineas() : ''}</div>${botones}${dentro}</article>`;
}

export function pintar(idea, cuentas, tarjetas) {
  if (!document.getElementById('zz-css')) { const s = document.createElement('style'); s.id = 'zz-css'; s.textContent = CSS; document.head.append(s); }
  const poner = (sel, datos, texto) => {
    const viejas = [...document.querySelectorAll(sel)], caja = document.createElement('div');
    caja.className = `zz ${idea}`;
    caja.innerHTML = datos.map((d) => tarjeta(d, idea)).join('') + bolsillo(texto);
    const fuera = document.createElement('div'); fuera.className = 'zz-caja'; fuera.append(caja); viejas[0].before(fuera); viejas.forEach((v) => v.remove());
  };
  poner('.cuenta-card:not(.cuenta-card--tarjeta)', cuentas, true);
  document.getElementById('tesoreria-transferir')?.remove();
  poner('.cuenta-card--tarjeta', tarjetas);
}
