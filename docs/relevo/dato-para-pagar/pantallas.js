/* Muestra, no es código de la app: se monta encima de la hoja de un fijo o de una deuda para ver
   cómo quedaría el dato para pagar. Opciones: 1, pegado al valor; 2, junto al botón; 3, en su ventana.
   El aviso y la hoja chica son los de la app. Al programarlo, copiar es `pago-copiar`, que ya existe. */
const CSS = `
.dp{display:flex;flex-wrap:wrap;align-items:center;gap:12px;min-height:72px;box-sizing:border-box;padding:10px 10px 10px 16px;background:var(--fk-pz-neutra);color:var(--fk-text-primary)}
.dp>.icon{--fk-icon-size:26px;flex:none}
.dp__txt{flex:1 1 7.25rem;min-width:0;display:flex;flex-direction:column}
.dp__k{font-size:.9375rem;line-height:1.3;color:var(--fk-text-secondary)}
.dp__v{align-self:flex-start;max-width:100%;padding:0;border:0;background:none;color:inherit;font:inherit;font-size:1.25rem;line-height:1.3;font-weight:700;text-align:left;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
button.dp__v{min-height:30px;position:relative}button.dp__v::after{content:'';position:absolute;inset:-8px -12px}
.dp__copia{flex:0 1 auto;margin-left:auto;min-height:48px;padding:0 20px;border:0;border-radius:24px;background:var(--fk-azul-noche);color:var(--fk-noche-tinta);font:inherit;font-size:1rem;font-weight:700;box-shadow:var(--fk-noche-borde)}
.dp--pide{flex-wrap:nowrap;width:100%;border:0;font:inherit;text-align:left}
.dp--pide b{font-size:1.0625rem;line-height:1.3;font-weight:700}
.dp--pide .icon:last-child{--fk-icon-size:18px;margin-right:8px}
.dp1 .fijo-papel{border-bottom-left-radius:8px;border-bottom-right-radius:8px}
.dp1 .dp{margin-top:-6px;border-radius:8px 8px var(--fk-forma-ficha) var(--fk-forma-ficha)}
.dp2{display:flex;flex-direction:column;gap:6px}
.dp2__q{margin:0;text-align:center;font-size:1rem;line-height:1.35;color:var(--fk-text-primary)}
.dp2__q button{padding:0;border:0;background:none;color:inherit;font:inherit;font-weight:700;position:relative;white-space:nowrap}.dp2__q button::after{content:'';position:absolute;inset:-12px -8px}
.dp2__par{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.dp2__par .ini-boton{min-width:0;width:100%;margin:0;padding-inline:8px}
.dp2__par .ini-boton:first-child{border-radius:30px 10px 10px 30px!important}.dp2__par .ini-boton:last-child{border-radius:10px 30px 30px 10px!important}
.dp2__copia{border:0;min-height:58px;background:var(--fk-azul-noche)!important;color:var(--fk-noche-tinta)!important;font:inherit;font-size:1.0625rem;font-weight:700;box-shadow:var(--fk-noche-borde)!important}
.dp3{display:flex;flex-direction:column;gap:6px}
.dp3 .dp{border-radius:10px}.dp3 .dp:first-child{border-radius:28px 28px 10px 10px}.dp3 .dp:last-child{border-radius:10px 10px 28px 28px}
.dp-nota{margin:10px 6px 0;font-size:.9375rem;line-height:1.4;color:var(--fk-text-secondary);text-align:center;text-wrap:balance}
.dp-campo{display:flex;align-items:center;min-height:64px;padding:0 20px;border-radius:28px;background:var(--fk-pz-neutra);box-shadow:inset 0 0 0 2.5px var(--fk-border-focus);font-size:1.375rem;font-weight:700;color:var(--fk-text-primary)}
.dp-campo i{width:2px;height:28px;margin-left:2px;background:currentColor}
.dp-rot{margin:0 8px 6px;font-size:1rem;line-height:1.35;color:var(--fk-text-primary)}
.dp-tipos{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-top:14px}
.dp-tipos button{min-height:58px;padding:4px 6px;border:0;border-radius:10px;background:var(--fk-pz-neutra);box-shadow:var(--fk-pz-sombra);color:var(--fk-text-primary);font:inherit;font-size:.9375rem;line-height:1.2;font-weight:600;text-align:center}
.dp-tipos button:first-child{border-radius:28px 10px 10px 28px}.dp-tipos button:last-child{border-radius:10px 28px 28px 10px}
.dp-tipos [aria-pressed=true]{background:var(--fk-pz-dinero);color:var(--fk-pz-sobre)}
`;
const ico = (i) => `<svg class="icon" aria-hidden="true"><use href="#${i}"/></svg>`;
/** Los datos inventados: qué se le dice a cada quién. */
export const QUIEN = {
  andres: { a: 'a Andrés', de: 'de Andrés', rotulo: 'Su llave de Bre-B', corto: 'Copiar llave', aviso: 'Copiaste la llave de Andrés', valor: '300 123 4567', tapado: '•••• 4567', ico: 'i-key', monto: '$200.000', montoDe: 'Cuota de este mes', tipo: 0 },
  claro: { a: 'Claro', de: 'de Claro', rotulo: 'Referencia', corto: 'Copiar número', aviso: 'Copiaste la referencia de Claro', valor: '8001234567', tapado: '•••• 4567', ico: 'i-doc', monto: '$62.900', montoDe: 'Valor de este mes', tipo: 1 },
  epm: { a: 'EPM', de: 'de EPM', rotulo: 'Contrato', corto: 'Copiar número', aviso: 'Copiaste el contrato de EPM', valor: '10293847', tapado: '•••• 3847', ico: 'i-doc', monto: '$236.400', montoDe: 'Cerca de', tipo: 1 },
  largo: { a: 'a Andrés', de: 'de Andrés', rotulo: 'Su llave de Bre-B', corto: 'Copiar llave', aviso: 'Copiaste la llave de Andrés', valor: 'andresfelipe.gomezrestrepo@ejemplo.com', tapado: '•••• .com', ico: 'i-key', monto: '$200.000', montoDe: 'Cuota de este mes', tipo: 0 },
  jfk: { a: 'JFK', de: 'de JFK', rotulo: 'Referencia', corto: 'Copiar número', aviso: 'Copiaste la referencia de JFK', valor: '0045 7788', tapado: '•••• 7788', ico: 'i-doc', monto: '$410.000', montoDe: 'Cuota de este mes', tipo: 1 },
};
const junto = (t) => t.replace('Bre-B', '<span style="white-space:nowrap">Bre-B</span>');
const dato = (q, ver) => `<button type="button" class="dp__v" data-ir="${ver ? 'con' : 'ver'}" aria-label="${ver ? 'Tapar' : 'Ver completo'} el dato">${ver ? q.valor : q.tapado}</button>`;
const fila = (q, ver) => `<div class="dp">${ico(q.ico)}<div class="dp__txt"><span class="dp__k">${junto(q.rotulo)}</span>${dato(q, ver)}</div><button type="button" class="dp__copia" data-ir="copio">Copiar</button></div>`;
const pide = (q) => `<button type="button" class="dp dp--pide" data-ir="pone">${ico(q.ico)}<span class="dp__txt"><b>Guarda el dato para pagar</b><span class="dp__k">${q.tipo === 0 ? 'Su llave o su cuenta' : 'La referencia o el contrato'}</span></span>${ico('i-chevron-right')}</button>`;

/** @param {1|2|3} op @param {keyof QUIEN} quien @param {'sin'|'pone'|'con'|'ver'|'copio'|'va'} paso */
export async function pintar(op, quien, paso) {
  const { htmlMiniHoja, abrirMiniHoja } = await import('/modules/ui/mini-hoja.js');
  const q = QUIEN[quien];
  const hoja = document.querySelector(':is(#modal-fijo,#modal-deuda)[data-open]');
  if (!document.getElementById('dp-css')) document.head.insertAdjacentHTML('beforeend', `<style id="dp-css">${CSS}</style>`);
  hoja.querySelectorAll('.detalle-cuenta__rotulo,.detalle-cuenta__llaves').forEach((x) => x.remove());
  const papel = hoja.querySelector('.fijo-papel');
  const pie = hoja.querySelector('.ini-hoja__pie');
  const pagar = pie.querySelector('.ini-boton');
  const tiene = !['sin', 'pone'].includes(paso);
  const ver = paso === 'ver';
  const caja = document.createElement('div');
  if (op === 1 || !tiene) {
    caja.innerHTML = tiene ? fila(q, ver) : pide(q);
    papel.parentElement.classList.add('dp1');
    papel.after(caja.firstElementChild);
  } else if (op === 2) {
    caja.className = 'dp2';
    caja.innerHTML = `<p class="dp2__q">${junto(q.rotulo)}: <button type="button" data-ir="${ver ? 'con' : 'ver'}">${ver ? q.valor : q.tapado}</button></p><div class="dp2__par"><button type="button" class="ini-boton dp2__copia" data-ir="copio">${q.corto}</button></div>`;
    pagar.before(caja);
    caja.querySelector('.dp2__par').append(pagar);
  } else {
    const b = pagar.cloneNode(true); b.removeAttribute('data-action'); b.dataset.ir = 'va'; b.textContent = 'Ir a pagar';
    pagar.replaceWith(b);
  }
  const mini = (h) => {
    hoja.querySelector('#fijo-mini,#deuda-mini').innerHTML = h;
    abrirMiniHoja(document.getElementById('dp-mini'));
    document.activeElement?.blur();
    document.querySelector('#dp-mini .mini-hoja__cerrar').dataset.ir = tiene ? 'con' : 'sin';
  };
  if (paso === 'pone') {
    const persona = q.tipo === 0;
    mini(htmlMiniHoja({ id: 'dp-mini', titulo: persona ? `¿Cómo le pagas ${q.a}?` : `¿Con qué número pagas ${q.a}?`, sub: null,
      cuerpo: `<p class="dp-rot">${persona ? 'Su llave de Bre-B' : 'Cópialo de tu recibo o factura'}</p><div class="dp-campo">${q.valor}<i></i></div><div class="dp-tipos" role="group" aria-label="Qué dato es">${['Llave de <span style="white-space:nowrap">Bre-B</span>', 'Referencia o contrato', 'Número de cuenta'].map((t, i) => `<button type="button" aria-pressed="${i === q.tipo}">${t}</button>`).join('')}</div>`,
      pie: '<button type="button" class="ini-boton ini-boton--dinero" data-ir="con">Guardar</button>' }));
  }
  if (op === 3 && (paso === 'va' || paso === 'ver' || paso === 'copio')) {
    mini(htmlMiniHoja({ id: 'dp-mini', titulo: `Para pagar ${q.a}`, sub: null,
      cuerpo: `<div class="dp3"><div class="dp">${ico('i-saldo')}<div class="dp__txt"><span class="dp__k">${q.montoDe}</span><span class="dp__v">${q.monto}</span></div><button type="button" class="dp__copia">Copiar</button></div>${fila(q, ver).replace('data-ir="con"', 'data-ir="va"')}</div><p class="dp-nota">Paga en la app de tu banco y vuelve</p>`,
      pie: '<button type="button" class="ini-boton ini-boton--dinero">Ya lo pagué</button>' }));
  }
  if (paso === 'copio') (await import('/modules/ui/toast.js')).mostrarToast({ titulo: q.aviso });
}
