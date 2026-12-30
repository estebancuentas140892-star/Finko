/* Muestra, no es código de la app: se monta encima de la hoja de un fijo o de una deuda para ver
   cómo queda el dato para pagar, pegado al valor (opción 1, escogida por Esteban el 2026-12-30).
   El aviso y la hoja chica son los de la app. Al programarlo, copiar es `pago-copiar`, que ya existe. */
const CSS = `
.dp{display:flex;flex-wrap:wrap;align-items:center;gap:12px;min-height:72px;box-sizing:border-box;padding:10px 10px 10px 16px;border-radius:8px;background:var(--fk-pz-neutra);color:var(--fk-text-primary);margin-top:6px}
.dp1 .fijo-papel{border-bottom-left-radius:8px;border-bottom-right-radius:8px}
.dp1 .fijo-papel+.dp{margin-top:-6px}.dp1 .dp+.dp{margin-top:-6px}
.dp1 .dp--fin{border-bottom-left-radius:var(--fk-forma-ficha);border-bottom-right-radius:var(--fk-forma-ficha)}
.dp>.icon{--fk-icon-size:26px;flex:none}
.dp__txt{flex:1 1 7.25rem;min-width:0;display:flex;flex-direction:column}
.dp__k{font-size:.9375rem;line-height:1.3;color:var(--fk-text-secondary)}
.dp__v{align-self:flex-start;max-width:100%;min-height:30px;position:relative;padding:0;border:0;background:none;color:inherit;font:inherit;font-size:1.25rem;line-height:1.3;font-weight:700;text-align:left;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.dp__v::after{content:'';position:absolute;inset:-8px -12px}
.dp__cambia{align-self:flex-start;min-height:44px;padding:0;border:0;background:none;color:inherit;font:inherit;font-size:1rem;font-weight:600;text-decoration:underline;text-underline-offset:4px}
.dp__copia{flex:0 1 auto;margin-left:auto;min-height:48px;padding:0 20px;border:0;border-radius:24px;background:var(--fk-azul-noche);color:var(--fk-noche-tinta);font:inherit;font-size:1rem;font-weight:700;box-shadow:var(--fk-noche-borde)}
.dp--pide{flex-wrap:nowrap;width:100%;border:0;font:inherit;text-align:left}
.dp--pide b{font-size:1.0625rem;line-height:1.3;font-weight:700}
.dp--pide .icon:last-child{--fk-icon-size:18px;margin-right:8px}
.dp__que{position:relative;display:inline-flex;align-items:center;gap:4px;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left}
.dp__que::after{content:'';position:absolute;inset:-14px -8px -8px}
.dp__que .icon{flex:none;--fk-icon-size:18px}
.dp-par{margin:0;font-size:1.0625rem;line-height:1.45;color:var(--fk-text-primary)}
.dp-campo{display:flex;align-items:center;min-height:64px;padding:0 20px;border-radius:28px;background:var(--fk-pz-neutra);box-shadow:inset 0 0 0 2.5px var(--fk-border-focus);font-size:1.375rem;font-weight:700;color:var(--fk-text-primary);overflow-wrap:anywhere}
.dp-campo i{width:2px;height:28px;margin-left:2px;background:currentColor}
.dp-rot{margin:0 8px -4px;font-size:1rem;line-height:1.35;color:var(--fk-text-primary)}
.dp-mal{display:flex;flex-direction:column;gap:2px;margin:0;font-size:1rem;line-height:1.35;color:var(--fk-text-primary);text-align:center;text-wrap:balance}
.dp-mal .icon{vertical-align:-5px;--fk-icon-size:22px;flex:none;color:var(--fk-pz-limite)}
.dp-banco{display:flex;align-items:center;justify-content:space-between;min-height:56px;padding:0 20px;border:0;border-radius:28px;background:var(--fk-pz-neutra);box-shadow:var(--fk-pz-sombra);color:var(--fk-text-primary);font:inherit;font-size:1.0625rem;font-weight:600}
.dp-tipos{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-top:4px}
.dp-tipos button{min-height:58px;padding:4px 6px;border:0;border-radius:10px;background:var(--fk-pz-neutra);box-shadow:var(--fk-pz-sombra);color:var(--fk-text-primary);font:inherit;font-size:.9375rem;line-height:1.2;font-weight:600;text-align:center}
.dp-tipos button:first-child{border-radius:28px 10px 10px 28px}.dp-tipos button:last-child{border-radius:10px 28px 28px 10px}
.dp-tipos [aria-pressed=true]{background:var(--fk-pz-dinero);color:var(--fk-pz-sobre)}
`;
const ico = (i) => `<svg class="icon" aria-hidden="true"><use href="#${i}"/></svg>`;
const junto = (t) => t.replace('Bre-B', '<span style="white-space:nowrap">Bre-B</span>');
const llave = (valor, tapado) => ({ rotulo: 'Su llave de Bre-B', que: 'la llave de Andrés', valor, tapado, ico: 'i-key', tipo: 0 });
const ref = (rotulo, que, valor) => ({ rotulo, que, valor, tapado: `•••• ${valor.slice(-4)}`, ico: 'i-doc', tipo: 1 });
const CUENTA = { rotulo: 'Cuenta de Bancolombia', que: 'la cuenta de Andrés', valor: '12345678901', tapado: '•••• 8901', ico: 'i-cuentas', tipo: 2 };
/** Los datos inventados: a quién se le paga y con qué. */
const QUIEN = {
  andres: { a: '¿Cómo le pagas a Andrés?', d: [llave('300 123 4567', '•••• 4567')] },
  largo: { a: '¿Cómo le pagas a Andrés?', d: [llave('andresfelipe.gomezrestrepo@ejemplo.com', '•••• .com')] },
  dos: { a: '¿Cómo le pagas a Andrés?', d: [llave('300 123 4567', '•••• 4567'), CUENTA] },
  claro: { a: '¿Con qué número pagas Claro?', d: [ref('Referencia', 'la referencia de Claro', '8001234567')] },
  epm: { a: '¿Con qué número pagas EPM?', d: [ref('Contrato', 'el contrato de EPM', '10293847')] },
  jfk: { a: '¿Con qué número pagas JFK?', d: [ref('Referencia', 'la referencia de JFK', '00457788')] },
};
/* El signo de pregunta, según el nivel (docs/contexto/niveles.md): la llave, solo en Principiante. */
const signo = (t) => `<button type="button" class="dp__que" aria-label="Qué es: llave de Bre-B">${junto(t)} ${ico('i-ayuda')}</button>`;
const QUE_ES = [['Qué es', 'el dato que te da una persona para que le envíes dinero, aunque use otro banco.'], ['Cuál puede ser', 'su celular, su documento, su correo o un código que empieza con @.'], ['Ten en cuenta', 'una llave no es una clave.']];
const fila = (d, ver, fin, que) => `<div class="dp${fin ? ' dp--fin' : ''}">${ico(d.ico)}<div class="dp__txt"><span class="dp__k">${que ? signo(d.rotulo) : junto(d.rotulo)}</span><button type="button" class="dp__v">${ver ? d.valor : d.tapado}</button>${ver ? '<button type="button" class="dp__cambia">Cambiar</button>' : ''}</div><button type="button" class="dp__copia">Copiar</button></div>`;
const pide = (d) => `<button type="button" class="dp dp--pide dp--fin">${ico(d.ico)}<span class="dp__txt"><b>Guarda el dato para pagar</b><span class="dp__k">${d.tipo === 0 ? 'Su llave o su cuenta' : 'La referencia o el contrato'}</span></span>${ico('i-chevron-right')}</button>`;
const TIPOS = ['Llave de <span style="white-space:nowrap">Bre-B</span>', 'Referencia o contrato', 'Número de cuenta'];
const PREGUNTA = ['Su llave de Bre-B', 'Cópialo de tu recibo o factura', 'Su número de cuenta'];

/** @param {keyof QUIEN} quien @param {'sin'|'vacio'|'pone'|'mal'|'cuenta'|'con'|'ver'|'copio'|'falla'|'cambia'|'quito'|'signo'|'que'} paso */
export async function pintar(quien, paso) {
  const { htmlMiniHoja, abrirMiniHoja } = await import('/modules/ui/mini-hoja.js');
  const { mostrarToast } = await import('/modules/ui/toast.js');
  const q = QUIEN[quien];
  const [d] = q.d;
  const hoja = document.querySelector(':is(#modal-fijo,#modal-deuda)[data-open]');
  document.head.insertAdjacentHTML('beforeend', `<style>${CSS}</style>`);
  hoja.querySelectorAll('.detalle-cuenta__rotulo,.detalle-cuenta__llaves').forEach((x) => x.remove());
  const papel = hoja.querySelector('.fijo-papel');
  papel.parentElement.classList.add('dp1');
  const sinDato = ['sin', 'vacio', 'pone', 'mal', 'cuenta', 'quito'].includes(paso);
  papel.insertAdjacentHTML('afterend', sinDato ? pide(d) : q.d.map((x, i) => fila(x, paso === 'ver' && i === 0, i === q.d.length - 1, paso === 'signo' || paso === 'que')).join(''));
  if (['vacio', 'pone', 'mal', 'cuenta', 'cambia'].includes(paso)) {
    const tipo = paso === 'cuenta' ? 2 : d.tipo;
    const escrito = { vacio: '', mal: '4111 1111 1111 1111', cuenta: CUENTA.valor }[paso] ?? d.valor;
    hoja.querySelector('#fijo-mini,#deuda-mini').innerHTML = htmlMiniHoja({ id: 'dp-mini', titulo: q.a, sub: null,
      cuerpo: `<p class="dp-rot">${junto(PREGUNTA[tipo])}</p><div class="dp-campo">${escrito}<i></i></div>${paso === 'mal' ? `<p class="dp-mal"><b>${ico('i-alert')} Parece el número de una tarjeta</b><span>Finko no lo guarda</span></p>` : ''}${tipo === 2 ? `<button type="button" class="dp-banco"><span>Bancolombia</span>${ico('i-chevron-down')}</button>` : ''}<div class="dp-tipos" role="group" aria-label="Qué dato es">${TIPOS.map((t, i) => `<button type="button" aria-pressed="${i === tipo}">${t}</button>`).join('')}</div>`,
      pie: `<button type="button" class="ini-boton ini-boton--dinero"${paso === 'vacio' || paso === 'mal' ? ' disabled' : ''}>Guardar</button>${paso === 'cambia' ? `<button type="button" class="ini-hoja__enlace" style="align-self:center;gap:8px">${ico('i-trash')}<span>Quitar este dato</span></button>` : ''}` });
    abrirMiniHoja(document.getElementById('dp-mini'));
    document.activeElement?.blur();
  }
  if (paso === 'que') {
    hoja.querySelector('#fijo-mini,#deuda-mini').innerHTML = htmlMiniHoja({ id: 'dp-que', titulo: '¿Qué es una llave?', sub: 'Se usa en Bre-B',
      cuerpo: QUE_ES.map(([a, b]) => `<p class="dp-par"><b>${a}:</b> ${b}</p>`).join(''), pie: '<button type="button" class="ini-boton ini-boton--dinero">Entendido</button>' });
    abrirMiniHoja(document.getElementById('dp-que'));
    document.activeElement?.blur();
  }
  if (paso === 'copio') mostrarToast({ titulo: `Copiaste ${d.que}` });
  if (paso === 'falla') mostrarToast({ titulo: 'No se pudo copiar', detalle: `Aquí está ${d.que}: ${d.valor}`, tono: 'alerta' });
  if (paso === 'quito') mostrarToast({ titulo: `Quitaste ${d.que}`, accion: { texto: 'Deshacer', alTocar() {} } });
}
