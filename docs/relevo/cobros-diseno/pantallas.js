/* Muestra, no es código de la app: se monta encima de Mis cuentas para ver cómo quedaría.
   Los textos son los aprobados el 2026-12-30 (docs/relevo/cobros-de-la-tarjeta.md). */
import { resolverMarca } from '/modules/infra/marcas.js';
import { CSS as TARJETA, CHIP, logo, bolsillo, tonos, copiar } from '../tarjetas-ideas/ideas.js';
import { CSS as ORDEN, ordenar } from '../mis-cuentas-orden/orden.js';

export const COBROS = [
  { id: 'manejo', n: 'Cuota de manejo', si: 'No uso la tarjeta', ico: 'i-deudas',
    que: [['Qué es', 'lo que el banco te cobra por tener la tarjeta. En muchos bancos la pagas cada mes, aunque ese mes no compres nada.'], ['Quién recibe el dinero', 'el banco. No baja tu deuda ni sirve para comprar.']],
    ojo: [['Ten en cuenta', 'algunas tarjetas no la cobran, y algunos bancos la quitan si compras cierta cantidad al mes. Las condiciones te las dice tu banco.']],
    cuenta: [['Cada mes', '$30.000'], ['Meses del año', '12'], ['En un año pagas', '$360.000']],
    una: 'Es lo que te cobran por tener la tarjeta, aunque ese mes no compres nada.' },
  { id: 'interes', n: 'Intereses', si: 'Pago a cuotas', ico: 'i-percent',
    que: [['Qué son', 'lo que pagas de más porque el banco te prestó el dinero de la compra.'], ['Cuándo te los cobran', 'casi siempre, al pagar una compra en dos cuotas o más. En la mayoría de las tarjetas, una compra a una sola cuota, pagada a tiempo, no los tiene. Hay tarjetas que los cobran desde la primera.'], ['Quién recibe el dinero', 'el banco.']],
    ojo: [['Ten en cuenta', 'si te atrasas en un pago, se suman otros intereses, llamados "de mora".']],
    cuenta: [['Compra a tres cuotas', '$300.000'], ['Intereses, al 2 % cada mes', '$12.000'], ['Pagas en total', '$312.000']],
    una: 'Es lo que pagas de más porque el banco te prestó el dinero de la compra.' },
  { id: 'moneda', n: 'Comprar en otra moneda', si: 'Compro en dólares', ico: 'i-saldo',
    que: [['Qué es', 'lo que algunos bancos cobran por pasar a pesos una compra hecha en dólares o en otra moneda.'], ['Cuándo te lo cobran', 'al comprar en otro país o en una página que cobra en otra moneda, aunque estés en Colombia.'], ['Quién recibe el dinero', 'el banco o la marca de la tarjeta, como Visa o Mastercard. No es parte del precio.']],
    ojo: [['Ten en cuenta', 'el valor del dólar cambia. Lo que te cobran puede ser distinto de lo que viste al comprar.']],
    cuenta: [['Tu compra, en pesos', '$200.000'], ['El banco cobra el 3 %', '$6.000'], ['Pagas en total', '$206.000']],
    una: 'Es lo que algunos bancos cobran por pasar tu compra a pesos.' },
  { id: 'avance', n: 'Pasar dinero de la tarjeta a tu cuenta', si: 'Paso dinero a mi cuenta o saco efectivo', ico: 'i-retire',
    que: [['Qué es', 'el banco te presta dinero del cupo de tu tarjeta. Puede llegar a tu cuenta o salir en efectivo por un cajero. Los bancos lo llaman "avance".'], ['Qué te cobran', 'intereses desde el primer día, aunque sea a una cuota. Muchos bancos cobran además un valor fijo por cada avance.'], ['Quién recibe el dinero', 'el préstamo, tú. El cobro y los intereses, el banco.']],
    ojo: [['Ten en cuenta', 'algunos bancos lo ponen solos a muchas cuotas. Entre más cuotas, más intereses pagas. Antes de aceptar, pregúntale a tu banco cuánto cobra.']],
    cuenta: [['Pasas a tu cuenta', '$200.000'], ['Por el avance', '$10.000'], ['Intereses de un mes', '$4.000'], ['Devuelves', '$214.000']],
    una: 'No es dinero tuyo: es un préstamo, con intereses desde el primer día.' },
  { id: 'seguro', n: 'Seguro de vida deudor', si: 'Me pasa algo grave', ico: 'zz-sombrilla',
    que: [['Qué es', 'un seguro que cubre lo que debes en la tarjeta. Si tu banco lo cobra, lo pagas cada mes junto con la tarjeta.'], ['Cuándo sirve', 'si mueres, o si una enfermedad o un accidente te deja con una incapacidad total y permanente, ya certificada.'], ['Quién recibe el dinero', 'el banco. La aseguradora le paga lo que debías, según las condiciones del seguro.']],
    ojo: [['Qué no hace', 'no es dinero para ti. Tampoco paga tus cuotas si te quedas sin trabajo.'], ['Ten en cuenta', 'responde con la verdad lo que te pregunten sobre tu salud. Si no, la aseguradora puede negarse a pagar.']],
    cuenta: [['Marta debía', '$2.000.000'], ['El seguro le paga al banco', '$2.000.000'], ['Se cobra de lo que dejó', '$0']],
    una: 'Si mueres o quedas con una incapacidad total y permanente, el seguro le paga tu deuda al banco. Debe aprobar el caso.' },
];

/* Lo que puede cobrar una cuenta, con la misma forma. Fuentes: docs/relevo/cobros-de-la-tarjeta.md, "Lo que cobra una cuenta". El sobregiro, solo en la corriente. */
export const COBROS_CUENTA = [
  { id: 'tener', n: 'Cuota de manejo', si: 'Solo la tengo abierta', t: 'Si solo la tienes abierta', ico: 'i-cuentas',
    que: [['Qué es', 'lo que algunos bancos descuentan cada mes por tener la cuenta o su tarjeta débito.'], ['Quién recibe el dinero', 'el banco. Sale de lo que tienes en la cuenta.']],
    ojo: [['Ten en cuenta', 'muchas cuentas no la cobran, y otras la quitan si te pagan ahí o si dejas cierto dinero. Pregúntale a tu banco cómo no pagarla.']],
    cuenta: [['Cada mes', '$12.000'], ['Meses del año', '12'], ['En un año pagas', '$144.000']],
    una: 'Algunas cuentas cobran cada mes, aunque no las uses. Muchas no cobran nada.' },
  { id: 'cajero', n: 'Retiro en otro cajero', si: 'Saco dinero en el cajero de otro banco', t: 'Si usas el cajero de otro banco', ico: 'i-retire',
    que: [['Qué es', 'lo que muchos bancos cobran cada vez que usas un cajero que no es suyo.'], ['Quién lo cobra', 'tu banco. Sale de tu cuenta, aparte de lo que sacas.']],
    ojo: [['Ten en cuenta', 'si el cajero falla y no te da el dinero, no te pueden cobrar. Ver tu saldo en la app es gratis; en un cajero puede costar. En el de tu banco, el retiro muchas veces es gratis.']],
    cuenta: [['Sacas', '$100.000'], ['El banco cobra', '$7.000'], ['Sale de tu cuenta', '$107.000']],
    una: 'Muchos bancos cobran cada vez que usas un cajero que no es suyo.' },
  { id: 'enviar', n: 'Transferencia', si: 'Envío dinero a otro banco', t: 'Si envías a otro banco', ico: 'i-transferencia',
    que: [['Qué es', 'lo que algunos bancos cobran por enviar dinero a una cuenta de otro banco.'], ['Cómo no pagarlo', 'envía con la llave de Bre-B. Entre personas se ofrece gratis, y llega en segundos.']],
    ojo: [['Ten en cuenta', 'cada banco decide sus tarifas. Mira el costo antes de confirmar el envío.']],
    cuenta: [['Envías, sin usar una llave', '$200.000'], ['El banco cobra', '$8.000'], ['Sale de tu cuenta', '$208.000']],
    una: 'Con una llave de Bre-B, entre personas, se ofrece gratis. Sin ella, muchos bancos cobran.' },
  { id: 'gmf', n: 'El 4x1000', si: 'Sale dinero de mi cuenta', t: 'Cuando sale dinero', ico: 'i-percent',
    que: [['Qué es', 'un impuesto: $4 por cada $1.000 que salen de tu cuenta.'], ['Quién recibe el dinero', 'el Estado. El banco solo lo descuenta.']],
    ojo: [['Cómo no pagarlo', 'puedes pedirle a tu banco que marque una de tus cuentas como exenta. No lo paga hasta cierto monto al mes.'], ['Ten en cuenta', 'entre cuentas a tu nombre no se paga.']],
    cuenta: [['Sacas', '$500.000'], ['El impuesto', '$2.000'], ['Sale de tu cuenta', '$502.000']],
    una: 'Es un impuesto: $4 por cada $1.000. Si la cuenta está exenta, no lo pagas hasta cierto monto al mes.' },
  { id: 'sobre', n: 'Intereses del sobregiro', si: 'Gasto más de lo que tengo', t: 'Si gastas más de lo que tienes', ico: 'i-alert',
    que: [['Qué es', 'un préstamo. El banco te deja gastar cuando se acaba el dinero de tu cuenta corriente.'], ['Quién recibe el dinero', 'el préstamo, tú. Los intereses, el banco.']],
    ojo: [['Ten en cuenta', 'el banco puede pedirte que lo pagues desde el día siguiente. Pregúntale qué plazo te da y cuánto cobra.']],
    cuenta: [['Usas del sobregiro', '$80.000'], ['Intereses', '$1.500'], ['Le debes al banco', '$81.500']],
    una: 'Es un préstamo del banco, y casi siempre cobra intereses.' },
];

const CSS = `
#zz .modal{background:none!important;border:0!important;box-shadow:none!important}#zz .modal::before,#zz .modal::after{content:none!important}#zz .mini-hoja__velo{background:none}
#zz .mini-hoja__cab{align-items:center}
/* La X y el volver son las esquinas de la ventana, hundidas y sin línea dorada (ADR 394 D21). */
#zz .mini-hoja__panel{box-shadow:var(--fk-hoja-luz)}#zz .mini-hoja__cab{min-height:54px;padding-right:calc(var(--fk-esquina-ancho) + 6px)}
:is(.zz-rej,.zz-dos) button,#zz .zz-solo,#zz .zz-que{text-align:center;justify-content:center}
#zz .mini-hoja__panel{max-height:94%}
#zz .mini-hoja__cuerpo{padding-top:4px}
#zz.con-atras .mini-hoja__cab{padding-left:calc(var(--fk-esquina-ancho) + 6px);text-align:center}
#zz .con-mini .zz-volver.zz-volver{right:auto;left:0;border-radius:var(--fk-esquina-punta,0) 0 var(--fk-esquina-curva) 0}
#zz .zz-volver::after{background-image:var(--fk-glifo-volver)!important}
.ha-busca{display:flex;align-items:center;gap:10px;min-height:52px;padding:0 16px;border-radius:26px;background:var(--fk-pz-suave);box-shadow:inset 0 2px 5px rgb(0 0 0/.2);color:var(--fk-text-secondary)}.ha-busca .icon{--fk-icon-size:22px;width:22px;height:22px;flex:none}.ha-busca .ya{color:var(--fk-text-primary);font-weight:600}
.ha-mes{display:flex;justify-content:space-between;align-items:baseline;margin:16px 6px 8px;font-size:1.125rem}.ha-mes b,.ha-mes span{font-weight:700}
.ha-caja{padding:2px 16px;border-radius:26px;background:var(--fk-pz-neutra);box-shadow:var(--fk-pz-sombra)}.ha-caja+.ha-caja{margin-top:14px}
.ha-f{display:flex;align-items:center;gap:10px;width:100%;min-height:58px;padding:8px 0;border:0;background:none;color:var(--fk-text-primary);font:inherit;text-align:left}.ha-f+.ha-f{border-top:1px solid color-mix(in srgb,var(--fk-text-primary) 14%,transparent)}.ha-f span{flex:1;min-width:0}.ha-f b{display:block;font-weight:600;line-height:1.25}.ha-f small{display:block;font-size:.875rem;color:var(--fk-text-secondary)}.ha-f strong{font-weight:700;white-space:nowrap}.ha-f .icon{flex:none;--fk-icon-size:20px;width:20px;height:20px}.ha-f .ha-foto{--fk-icon-size:24px;width:24px;height:24px;color:#1f7a4d}body:not(.light-theme) .ha-f .ha-foto{color:#7fd6a6}
#zz .fsel__papel{position:relative;margin:2px 4px 14px}#zz .fsel__papel .fsel__sello{width:92px;height:92px}#zz .ha-mini{position:absolute;left:26px;bottom:14px;width:70px;height:94px;padding:4px;border:0;background:#fff;box-shadow:0 3px 8px rgb(0 0 0/.4);transform:rotate(-4deg)}.ha-mini svg,.ha-gran svg{display:block;width:100%;height:100%}
.ha-gran{width:min(100%,280px);margin:0 auto 6px;padding:8px;background:#fff;box-shadow:0 6px 16px rgb(0 0 0/.35)}
.zz-lista{display:flex;flex-direction:column;gap:6px}
.zz-fila{display:flex;align-items:center;gap:14px;width:100%;min-height:62px;padding:9px 16px;border:0;border-radius:14px;background:var(--fk-pz-neutra);box-shadow:var(--fk-pz-sombra);color:var(--fk-text-primary);font:inherit;text-align:left}
.zz-lista>:first-child{border-top-left-radius:28px;border-top-right-radius:28px}
.zz-lista>:last-child{border-bottom-left-radius:28px;border-bottom-right-radius:28px}
.zz-fila>.icon{flex:none;--fk-icon-size:32px;width:32px;height:32px}
.zz-fila b{display:block;font-size:1rem;line-height:1.25;font-weight:600}
.zz-fila small{display:block;margin-top:2px;font-size:.875rem;line-height:1.3;color:var(--fk-text-secondary)}
.zz-fila>span{flex:1;min-width:0}
.zz-fila .zz-va{flex:none;font-weight:600;font-size:1rem;white-space:nowrap}
.zz-fila .zz-pide{text-decoration:underline;text-underline-offset:3px}
.zz-fila>.icon.zz-ch{--fk-icon-size:18px;width:18px;height:18px}
.zz-t{margin:0;font-size:1rem;line-height:1.5;color:var(--fk-text-primary)}
.zz-t b{font-weight:700}
.zz-paso{display:flex;flex-direction:column;gap:12px;padding:6px 6px 4px}
.zz-cuenta{display:flex;flex-direction:column;gap:0;padding:6px 18px 0;border-radius:28px;background:var(--fk-pz-neutra);box-shadow:var(--fk-pz-sombra);overflow:hidden}
.zz-cuenta p{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:42px;margin:0;padding:4px 0;line-height:1.25;font-size:1rem;color:var(--fk-text-primary)}
.zz-cuenta p b{font-weight:600;white-space:nowrap}
.zz-cuenta p:last-child{margin:6px -18px 0;padding:10px 18px;background:var(--fk-pz-suave);font-weight:600}
.zz-cuenta p:last-child b{font-size:1.625rem;font-weight:800;letter-spacing:-.03em}
.zz-partes{display:grid;gap:14px;padding:16px 18px;border-radius:28px;background:var(--fk-pz-neutra);box-shadow:var(--fk-pz-sombra);color:var(--fk-text-primary)}.zz-partes p{display:flex;justify-content:space-between;margin:0 0 6px;font-size:1rem}.zz-partes i{display:block;height:10px;border-radius:5px;background:var(--fk-pz-suave)}.zz-partes u{display:block;height:100%;border-radius:5px;background:currentColor}.zz-partes small{display:block;margin-top:4px;font-size:.875rem;color:var(--fk-text-secondary)}
.zz-rot{margin:0 6px -4px;font-size:.875rem;color:var(--fk-text-secondary)}
.zz-cifra{text-align:center;padding:4px 0 6px}
.zz-cifra strong{display:block;font-size:3rem;line-height:1.05;font-weight:800;letter-spacing:-.045em;color:var(--fk-text-primary)}
.zz-cifra span{font-size:1.0625rem;color:var(--fk-text-primary)}
.zz-cifra p{margin:12px auto 0;max-width:19rem;font-size:.9375rem;line-height:1.45;color:var(--fk-text-secondary);text-wrap:balance}
.zz-rej{display:grid;grid-template-columns:1fr 1fr;gap:7px}
.zz-rej button,.zz-dos button,.zz-solo{min-height:58px;padding:6px 10px;border:0;background:var(--fk-pz-neutra);box-shadow:var(--fk-pz-sombra);color:var(--fk-text-primary);font:inherit;font-size:1rem;font-weight:600}
.zz-rej button:nth-child(1){border-radius:28px 14px 28px 14px}.zz-rej button:nth-child(2){border-radius:14px 28px 14px 28px}
.zz-rej button:nth-child(3){border-radius:14px 28px 28px 14px}.zz-rej button:nth-child(4){border-radius:28px 14px 14px 28px}
.zz-rej button:last-child{grid-column:1/-1;border-radius:14px 14px 28px 28px}
.zz-dos{display:grid;grid-template-columns:1fr 1fr;gap:7px}
.zz-dos button{min-height:52px;font-size:.9375rem}.zz-dos button:first-child{border-radius:26px 14px 14px 26px}.zz-dos button:last-child{border-radius:14px 26px 26px 14px}
#zz .mini-hoja__pie .zz-solo{width:100%;min-height:52px;border-radius:26px}
#zz .zz-que{align-self:center;min-height:44px;border:0;background:none;color:var(--fk-text-primary);font:inherit;font-size:1rem;font-weight:600;text-decoration:underline;text-underline-offset:4px}
#zz .mini-hoja__sub{font-size:.9375rem}#zz.con-atras .mini-hoja__sub{text-align:center}
.zz-total{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin:0 6px 2px}
.zz-total span{font-size:1rem;color:var(--fk-text-primary)}.zz-total b{font-size:1.75rem;font-weight:800;letter-spacing:-.04em}
.zz-signo{display:inline-flex!important;align-items:center;gap:4px;text-decoration:none!important;white-space:nowrap}
.zz-signo .icon{flex:none;--fk-icon-size:17px;width:17px;height:17px}
/* La tarjeta por renglones que escogió Esteban: su dibujo está en ../tarjetas-ideas/ideas.js. */
.tj button{border:0;background:none;padding:0;color:inherit;font:inherit;text-align:inherit}
.tj .tj-bot button{display:grid;place-content:center;text-align:center;min-height:46px;font-size:.9375rem;font-weight:600;line-height:1.15;border-radius:10px 10px 16px 16px}
.tj .tj-bot button.si{font-weight:800;font-size:1.0625rem}
.tj .tj-bot button.no{background:var(--hueco)}.tj .tj-bot .no:first-child{border-radius:10px 10px 10px 16px}.tj .tj-bot .no:last-child{border-radius:10px 10px 16px 10px}
.tj b button:not(.zz-copia),.tj .tj-cob{position:relative;text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1.5px;font-weight:700}
.tj b button::before,.tj .tj-cob::before,.tj .zz-signo::before{content:"";position:absolute;inset:-14px -10px}
.tj .zz-signo{position:relative}.tj .tj-dat .zz-signo .icon{margin:0}
.tj .tj-llave .zz-copia{flex:none;min-height:44px}
.tj .tj-lin{display:flex;justify-content:space-between;gap:12px}
.tj .tj-corr{position:relative;display:inline-flex;align-items:center;gap:8px;font-weight:inherit;letter-spacing:inherit}.tj .tj-corr::before{content:"";position:absolute;inset:-6px -10px}.tj .tj-corr .icon{--fk-icon-size:20px;width:20px;height:20px}
.tj-llave small{margin-left:8px;font-size:.875rem;font-weight:500}
.tj.credito.ab .tj-cu{display:flex;flex-direction:column;justify-content:center;min-height:138px}
@container (max-width:19rem){.tj .tj-dat{gap:10px 8px;font-size:.8125rem}.tj .tj-dat>div{white-space:nowrap}.tj .zz-signo{gap:3px}}
.zz-cajas{display:flex;justify-content:center;gap:8px;padding:8px 0}
.zz-cajas div{display:grid;gap:8px;justify-items:center;font-size:1rem;font-weight:600;color:var(--fk-text-primary)}
.zz-cajas span{display:grid;place-items:center;width:112px;height:76px;background:var(--fk-pz-neutra);box-shadow:var(--fk-pz-sombra);font-size:2.25rem;font-weight:800}
.zz-cajas div:first-child span{border-radius:28px 14px 14px 28px}.zz-cajas div:last-child span{border-radius:14px 28px 28px 14px}
.zz-fecha{padding:14px 18px;border-radius:14px;background:var(--fk-pz-neutra);box-shadow:var(--fk-pz-sombra)}
.zz-fecha:first-child{border-radius:28px 28px 14px 14px}.zz-fecha:last-of-type{border-radius:14px 14px 28px 28px}
.zz-fecha p{margin:0;font-size:1rem;line-height:1.4;color:var(--fk-text-primary)}.zz-fecha p:first-child{display:flex;justify-content:space-between;gap:10px;margin-bottom:4px;font-weight:700}
`;
const SOMBRILLA = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="zz-sombrilla" viewBox="0 0 24 24"><path d="M2 13a10 10 0 0 1 20 0c-1.6-1.7-5-1.7-6.7 0-1.7-1.7-4.9-1.7-6.6 0-1.7-1.7-5.1-1.7-6.7 0z" fill="currentColor" fill-opacity=".22"/><path d="M12 3V1.5M12 12.5v7a2.6 2.6 0 0 1-5.2 0"/></symbol></svg>';

const ico = (i, c = '') => `<svg class="icon ${c}" aria-hidden="true"><use href="#${i}"/></svg>`;
const parr = (l) => l.map(([k, t]) => `<p class="zz-t"><b>${k}:</b> ${t}</p>`).join('');
const ir = (a) => `data-ir="${a}"`;
const fila = (c, titulo, sub, a, va = ico('i-chevron-right', 'zz-ch')) => `<button class="zz-fila" ${ir(a)}>${ico(c.ico)}<span><b>${titulo}</b>${sub ? `<small>${sub}</small>` : ''}</span>${va}</button>`;
const suma = (c) => `<div class="zz-cuenta">${c.cuenta.map(([k, v]) => `<p><span>${k}</span><b>${v}</b></p>`).join('')}</div>`;
const lista = (h) => `<div class="zz-lista">${h}</div>`;
const opciones = (...l) => lista(l.map((t) => `<button class="zz-fila" ${ir('mis')}><span><b>${t}</b></span></button>`).join(''));
/* Un comprobante inventado, sin banco: es una muestra. */
const CONSIGNA = `<svg viewBox="0 0 200 270" role="img" aria-label="Comprobante de una transferencia"><rect width="200" height="270" fill="#f4f6f8"/><circle cx="100" cy="46" r="20" fill="#2f8f5b"/><path d="m91 46 7 7 12-13" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><g font-family="Onest,sans-serif" text-anchor="middle" fill="#22303a"><text x="100" y="90" font-size="13" font-weight="600">Transferencia exitosa</text><text x="100" y="124" font-size="26" font-weight="800">$120.000</text></g><path d="M20 142H180M20 172H180M20 202H180M20 232H180" stroke="#cfd6dc"/><g font-family="Onest,sans-serif" font-size="11.500" fill="#53626d"><text x="22" y="161">De</text><text x="22" y="191">Para</text><text x="22" y="221">Fecha</text><g text-anchor="end" fill="#22303a" font-weight="600"><text x="178" y="161">Marta</text><text x="178" y="191">Laura</text><text x="178" y="221">30 dic 2026</text></g></g></svg>`;
let sello = () => '';
const listo = (a = 'mis') => `<button class="btn btn-primary" ${ir(a)}>Entendido</button>`;

/* Qué palabras llevan signo de pregunta en cada nivel (Esteban, 2026-12-30). La misma palabra, una vez por tarjeta. */
const SIGNOS = { principiante: ['cupo', 'fechas', 'C-manejo', 'gmf', 'manejo', 'llave', 'sobregiro'], intermedio: ['fechas', 'gmf', 'sobregiro'], avanzado: [] };
let nivel = 'intermedio';
const signo = (texto, a) => (SIGNOS[nivel].includes(a) ? `<button type="button" class="zz-signo" ${ir(a)} aria-label="Qué es: ${texto}">${texto} ${ico('i-ayuda')}</button>` : texto);

/** Cada pantalla: título, línea, cuerpo, pie y a dónde vuelve. */
export function pantalla(id) {
  const [op, cual, paso] = id.split('-');
  const c = [...COBROS, ...COBROS_CUENTA].find((x) => x.id === cual);
  if (op === 'A' && !cual) return { t: '¿Qué me cobran si...?', s: 'Escoge lo que haces con tu cuenta', c: lista(COBROS_CUENTA.filter((x) => x.id !== 'sobre' || paso === 'corriente').map((x) => fila(x, x.si, '', `A-${x.id}`)).join('')) };
  if (id === 'cual') return { t: '¿Cuál tarjeta tienes?', s: 'Casi siempre está escrito en la tarjeta', c: `<div class="zz-rej">${['Clásica', 'Oro', 'Platinum', 'Black', 'Otra, o no sé'].map((n, i) => `<button ${ir(i === 4 ? 'otro' : 'confirma')}>${n}</button>`).join('')}</div>` };
  if (id === 'pagar' || id === 'compras') return { t: id === 'pagar' ? '¿Cuál vas a pagar?' : '¿De cuál tarjeta?', c: `<div class="zz-lista">${[...document.querySelectorAll('.tj.credito')].map((t) => `<button class="zz-fila" ${ir('mis')}><span><b>${t.querySelector('h3').textContent}</b><small>Debes ${t.querySelector('.tj-cab>b').lastChild.data}</small></span>${ico('i-chevron-right', 'zz-ch')}</button>`).join('')}</div>` };
  if (id === 'cupo') return { t: '¿Qué es el cupo?', c: `<p class="zz-t" style="margin:0 6px 2px">Es lo máximo que el banco te presta con esta tarjeta. No es dinero tuyo: lo que uses, lo debes.</p><p class="zz-rot">En tu tarjeta</p>${suma({ cuenta: [['Cupo total', '$4.000.000'], ['Debes', '$1.944.000'], ['Te queda', '$2.056.000']] })}`, p: listo() };
  if (id === 'gmf') return { t: '¿Qué es el 4x1000?', c: `<p class="zz-t" style="margin:0 6px 2px">Es un impuesto: $4 por cada $1.000 que sacas o transfieres.</p><p class="zz-rot">Ejemplo</p>${suma({ cuenta: [['Sacas', '$500.000'], ['El impuesto', '$2.000'], ['Sale de tu cuenta', '$502.000']] })}<p class="zz-t" style="margin:2px 6px 0">Si tu cuenta dice "Exenta", no lo pagas hasta cierto monto al mes. Entre cuentas a tu nombre tampoco.</p>`, p: listo() };
  if (id === 'sobregiro') return { t: '¿Qué es el sobregiro?', c: '<p class="zz-t" style="margin:0 6px 2px">Dinero que algunos bancos te prestan cuando se acaba el de tu cuenta corriente. Lo debes, y casi siempre cobra intereses.</p>', p: listo() };
  if (id === 'recibe') return { t: '¿Aquí recibes tu sueldo o tu pensión?', c: opciones('Sí', 'No') };
  if (id === 'exenta') return { t: '¿Está exenta del 4x1000?', atras: 'recibe', c: `${opciones('Sí, está exenta', 'No está exenta', 'No sé, lo miro después')}<p class="zz-t" style="margin:4px 6px 0;text-align:center;text-wrap:balance">Casi siempre es la cuenta donde te pagan, pero no es automático: se lo pides al banco</p>` };
  if (id === 'tienesobregiro') return { t: '¿Tu banco te deja usar más de lo que tienes?', atras: 'recibe', c: opciones('Sí', 'No', 'No sé, lo miro después') };
  if (id === 'llave') return { t: '¿Qué es una llave?', s: 'La usas en Bre-B', c: `<div class="zz-paso">${parr([['Qué es', 'el dato que das para que te envíen dinero, aunque la otra persona use otro banco.'], ['Cuál puede ser', 'tu celular, tu documento, tu correo o un código que empieza con @.'], ['Ten en cuenta', 'para recibir dinero nunca tienes que dar tu clave.']])}</div>`, p: listo() };
  if (id === 'manejo') return { t: '¿Qué es la cuota de manejo?', c: '<p class="zz-t" style="margin:0 6px 2px">Lo que el banco te descuenta cada mes por tener la cuenta. Algunas cuentas no la cobran.</p>', p: listo() };
  if (id === 'fechas') return { t: 'Son dos fechas distintas', c: `<div class="zz-lista"><div class="zz-fecha"><p><span>Fecha de corte</span><span>Día 20</span></p><p>El banco cierra la cuenta del mes y suma lo que compraste.</p></div><div class="zz-fecha"><p><span>Paga hasta</span><span>10 de enero</span></p><p>Es el último día para pagar sin atrasarte.</p></div></div><p class="zz-t" style="margin:2px 6px 0">Lo que compres después del corte pasa, casi siempre, a la cuenta del mes siguiente.</p>`, p: listo() };
  if (id === 'vence' || id === 'nueva') return { t: '¿Cuándo vence tu tarjeta?', s: 'Opcional. Está escrito en ella', c: `<div class="zz-cajas"><div>Mes<span>${id === 'nueva' ? '01' : '10'}</span></div><div>Año<span>${id === 'nueva' ? '32' : '28'}</span></div></div><p class="zz-t" style="text-align:center;text-wrap:balance">Finko nunca te pide los números de la tarjeta ni el código de seguridad.</p>`, p: `<button class="btn btn-primary" ${ir('mis')}>Guardar</button>` };
  if (id === 'confirma') return { t: '¿Te cobran esta cuota de manejo?', atras: 'cual',
    c: `<div class="zz-cifra"><strong>$32.900</strong><span>al mes</span><p>Es la de Bancolombia Clásica desde el 1 de diciembre de 2026, sin IVA. Compárala con tu extracto.</p></div><button class="zz-que" ${ir('C-manejo')}>¿Qué es la cuota de manejo?</button>`,
    p: `<button class="btn btn-primary" ${ir('mis')}>Sí, me cobran eso</button><div class="zz-dos"><button ${ir('otro')}>Es otro valor</button><button ${ir('gratis')}>No me la cobran</button></div>` };
  if (op === 'C' && !cual) return { t: '¿Qué me cobran si...?', s: 'Escoge lo que haces con tu tarjeta', c: lista(COBROS.map((x) => fila(x, x.si, '', `C-${x.id}`)).join('')) };
  if (op === 'A' && !paso) return { t: c.t, s: `Se llama: ${c.n.replace(/^El /, '').replace(/^[A-Z]/, (l) => l.toLowerCase())}`, atras: 'A',
    c: `<p class="zz-t" style="margin:0 6px 2px">${c.una}</p><p class="zz-rot">Ejemplo</p>${suma(c)}`, p: `${listo('A')}<button class="zz-solo" ${ir(`A-${cual}-mas`)}>Saber más</button>` };
  if (op === 'A') return { t: c.n, atras: `A-${cual}`, c: `<div class="zz-paso">${parr([...c.que, ...c.ojo])}</div>`, p: listo('A') };
  if (op === 'C' && !paso) return { t: c.id === 'seguro' ? 'Si te pasa algo grave' : ({ manejo: 'Si no usas la tarjeta', interes: 'Si pagas a cuotas', moneda: 'Si compras en dólares', avance: 'Si pasas dinero a tu cuenta' })[c.id], s: `Se llama: ${c.id === 'avance' ? 'avance' : c.id === 'moneda' ? 'comisión por compra en otra moneda' : c.n.toLowerCase()}`, atras: 'C',
    c: `<p class="zz-t" style="margin:0 6px 2px">${c.una}</p><p class="zz-rot">Ejemplo</p>${suma(c)}`, p: `${listo('C')}<button class="zz-solo" ${ir(`C-${cual}-mas`)}>Saber más</button>` };
  if (op === 'C') return { t: c.n, atras: `C-${cual}`, c: `<div class="zz-paso">${parr([...c.que, ...c.ojo])}</div>`, p: listo('C') };
  if (op === 'I') return {
    ficha: { t: 'Tu sueldo fijo', s: 'Te llega en 3 días', c: `${suma({ cuenta: [['Cada cuánto', 'Cada mes, el 30'], ['Llega a', 'Bancolombia'], ['El último', '30 de noviembre'], ['Te llegan', '$2.600.000']] })}`, p: `<button class="btn btn-primary" ${ir('mis')}>Ya me llegó</button><button class="zz-solo" ${ir('mis')}>Cambiar estos datos</button>` },
    hoy: { t: '¿Ya te llegó el sueldo?', s: '$2.600.000 a Bancolombia', c: opciones('Sí, completo', 'Sí, pero otro valor', 'Todavía no') },
    otro: { t: '¿Cuánto te llegó?', s: 'Esperabas $2.600.000', atras: 'I-hoy', c: '<div class="zz-cifra"><strong>$2.450.000</strong><p>Te llegaron $150.000 menos</p></div><p class="zz-t" style="margin:6px 6px 8px;text-align:center">¿Los próximos también serán así?</p>', p: `<button class="btn btn-primary" ${ir('mis')}>Solo esta vez</button><button class="zz-solo" ${ir('mis')}>Sí, de ahora en adelante</button>` },
    mas: { t: '¿Qué quieres anotar?', s: 'En Mis cuentas', c: lista([['i-me-llego', 'Me llegó dinero', 'Sueldo, una venta'], ['i-transferi', 'Pasé dinero', 'Entre tus cuentas'], ['i-cuentas', 'Una cuenta o tarjeta', 'Banco, billetera o crédito']].map(([ico2, t, x]) => fila({ ico: ico2 }, t, x, 'mis')).join('')) },
    cada: { t: '¿Cada cuánto te llega?', s: '$2.600.000 a Bancolombia', c: opciones('Solo esta vez', 'Cada mes', 'Cada quincena', 'Cada semana', 'Otra') },
    dia: { t: '¿Qué día te llega?', s: 'Cada mes', atras: 'I-cada', c: opciones('El 30', 'El último día del mes', 'Otro día') },
  }[cual];
  if (op === 'T') return {
    que: { t: '¿Qué hiciste con el dinero?', s: 'Salió de una de tus cuentas', c: opciones('Lo pasé a otra cuenta mía', 'Le pagué algo a alguien', 'Le presté a alguien') },
    falta: { t: 'No te alcanza en Nequi', s: 'Escoge cómo seguir', c: suma({ cuenta: [['Quieres pasar', '$600.000'], ['Tienes', '$420.000'], ['Te faltan', '$180.000']] }), p: `<button class="btn btn-primary" ${ir('mis')}>Pasar solo $420.000</button><button class="zz-solo" ${ir('mis')}>Escoger otra cuenta</button>` },
    cajero: { t: '¿Te cobró el cajero?', s: 'Sacaste $100.000 de Bancolombia', c: opciones('No me cobró', 'Sí, escribo cuánto', 'No sé, lo miro después') },
  }[cual];
  if (op === 'E') return {
    parte: { t: 'Cómo se reparte tu dinero', s: 'En total tienes $1.850.000', c: `<div class="zz-partes">${[['Bancolombia', 1350000, 73], ['Nequi', 420000, 23], ['Efectivo', 80000, 4]].map(([a, v, n]) => `<div><p><b>${a}</b><span>${pesos(v)}</span></p><i><u style="width:${n}%"></u></i><small>${n} de cada $100</small></div>`).join('')}</div>`, p: listo() },
    cobros: { t: 'Lo que te cobraron en 2026', s: 'Por tus cuentas', c: `${suma({ cuenta: [['Cuota de manejo', '$144.000'], ['4x1000', '$68.000'], ['Cajeros', '$21.000'], ['En total', '$233.000']] })}<p class="zz-t" style="margin:4px 6px 0">Es lo que anotaste. La cuota de manejo es lo que más pesa: pregúntale a tu banco cómo no pagarla.</p>`, p: listo() },
  }[cual];
  if (op === 'R') return {
    plan: { t: 'Reparte tus $2.600.000', s: 'Con lo que tienes anotado', c: `${suma({ cuenta: [['Tus pagos de este mes', '$1.140.000'], ['Para guardar', '$260.000'], ['Para gastar', '$1.200.000']] })}<p class="zz-t" style="margin:4px 6px 0">Son unos $40.000 al día hasta el próximo sueldo.</p>`, p: `<button class="btn btn-primary" ${ir('mis')}>Así está bien</button><button class="zz-solo" ${ir('R-cuanto')}>Cambiar lo que guardo</button>` },
    cuanto: { t: '¿Cuánto quieres guardar?', s: 'Después de tus pagos quedan $1.460.000', atras: 'R-plan', c: `<div class="zz-rej">${['$100.000', '$260.000', '$400.000', '$500.000', 'Otro valor'].map((x) => `<button type="button" ${ir('R-para')}>${x}</button>`).join('')}</div>`, p: `<button class="zz-solo" ${ir('mis')}>Este mes no guardo</button>` },
    para: { t: '¿Para qué lo guardas?', s: '$260.000', atras: 'R-cuanto', c: lista([['i-ahorro', 'Tu fondo', 'Hoy cubre 2 meses'], ['i-metas', 'Viaje a Cartagena', 'Te faltan $740.000'], ['i-apartados', 'SOAT de la moto', 'En marzo. Te faltan $180.000']].map(([i, t, x]) => fila({ ico: i }, t, x, 'mis')).join('')) },
    falta: { t: 'No alcanza para todos tus pagos', s: 'Te llegaron $2.600.000', c: `${suma({ cuenta: [['Tus pagos de este mes', '$2.900.000'], ['Te llegaron', '$2.600.000'], ['Te faltan', '$300.000']] })}<p class="zz-t" style="margin:4px 6px 0">Finko te muestra qué pagar primero y qué puede esperar.</p>`, p: `<button class="btn btn-primary" ${ir('mis')}>Ver qué pago primero</button><button class="zz-solo" ${ir('mis')}>Ahora no</button>` },
  }[cual];
  if (op === 'K') return {
    saldo: { t: '¿Cuánto hay en Bancolombia?', s: 'Míralo en la app de tu banco', c: '<div class="zz-cifra"><strong>$1.300.000</strong><p>Finko tenía $1.350.000</p></div>', p: `<button class="btn btn-primary" ${ir('K-menos')}>Seguir</button>` },
    menos: { t: 'Hay $50.000 menos', s: '¿Sabes qué pasó?', atras: 'K-saldo', c: opciones('Olvidé anotar un gasto', 'El banco me cobró algo', 'No sé, solo corrígelo') },
    mas: { t: 'Hay $50.000 más', s: '¿Sabes qué pasó?', atras: 'K-saldo', c: opciones('Me llegó dinero', 'Anoté un gasto de más', 'No sé, solo corrígelo') },
    archivar: { t: '¿Ya no usas Nequi?', s: 'Todavía tiene $420.000', c: opciones('Pasé ese dinero a otra cuenta', 'Me lo gasté', 'Sigue ahí, pero no la uso') + '<p class="zz-t" style="margin:4px 6px 0">Sus movimientos se conservan, y puedes volver a usarla cuando quieras.</p>' },
    cero: { t: '¿Ya no usas Nequi?', s: 'No tiene dinero', c: '<p class="zz-t" style="margin:0 6px 6px">Deja de salir en tu billetera. Sus movimientos se conservan, y puedes volver a usarla cuando quieras.</p>', p: `<button class="btn btn-primary" ${ir('mis')}>Dejar de usarla</button><button class="zz-solo" ${ir('mis')}>Seguir usándola</button>` },
    archivadas: { t: 'Cuentas que ya no usas', s: 'No suman a tu dinero', c: `<div class="zz-lista">${[['Nequi', 'Billetera digital'], ['Davivienda', 'Cuenta de ahorros']].map(([a, b]) => `<button type="button" class="zz-fila" ${ir('mis')}><span><b>${a}</b><small>${b}</small></span><span class="zz-va zz-pide">Volver a usar</span></button>`).join('')}</div>` },
  }[cual];
  /* El historial completo: buscar quién pagó, cada mes, y cada ingreso con la foto de la consignación. */
  if (op === 'H') {
    const nueva = (n, sub, v, foto, a = 'H-sin') => `<button class="ha-f" ${ir(a)}><span><b>${n}</b><small>${sub}</small></span>${foto ? ico('i-camara', 'ha-foto') : ''}<strong>${v}</strong></button>`;
    const busca = (t) => `<div class="ha-busca">${ico('i-search')}<span class="${t ? 'ya' : ''}">${t || 'Quién te pagó o por qué'}</span></div>`;
    const papel = (foto) => `<article class="fac fsel__papel"><div class="fac__hoja"><div class="fac__cab"><span>Finko</span><b>Me llegó</b></div><p class="fsel__que">Arreglé una nevera</p><p class="fac__cuanto fsel__total"><span class="fac__total">Total</span><b style="--n:8">$120.000</b></p>${[['Te pagó', 'Marta'], ['Llegó a', 'Nequi'], ['Fecha', '30 de diciembre'], ['Foto', foto ? 'Guardada' : 'Sin foto']].map(([a, b]) => `<p class="fac__fila"><span>${a}</span> <b>${b}</b></p>`).join('')}<div class="fsel__pie"><span></span>${sello('2026-12-30')}</div></div>${foto ? `<button class="ha-mini" ${ir('H-foto')} aria-label="Ver la foto">${CONSIGNA}</button>` : ''}</article>`;
    const dos = `<div class="zz-dos"><button ${ir('mis')}>Corregir</button><button ${ir('mis')}>Borrar</button></div>`;
    return {
      todo: { t: 'Lo que te ha llegado', c: `${busca()}<p class="ha-mes"><b>Diciembre</b><span>$1.240.000</span></p><div class="ha-caja">${nueva('Domicilios', 'Hoy, a Nequi', '$35.000')}${nueva('Arreglé una nevera', 'Ayer, de Marta', '$120.000', 1, 'H-recibo')}${nueva('Domicilios', 'Martes 29, a Nequi', '$45.000')}${nueva('Vendí una bicicleta', 'Lunes 28, de Julián', '$60.000', 1)}</div><div class="ha-caja">${[['Noviembre', '$1.085.000'], ['Octubre', '$970.000']].map(([m, v]) => `<button class="ha-f" ${ir('mis')}><span><b>${m}</b></span><strong>${v}</strong>${ico('i-chevron-down')}</button>`).join('')}</div>` },
      busca: { t: 'Lo que te ha llegado', c: `${busca('Marta')}<p class="ha-mes"><b>Te pagó 3 veces</b><span>$290.000</span></p><div class="ha-caja">${nueva('Arreglé una nevera', '30 de diciembre', '$120.000', 1, 'H-recibo')}${nueva('Arreglé una lavadora', '14 de noviembre', '$90.000', 1)}${nueva('Arreglé una estufa', '3 de octubre', '$80.000')}</div>` },
      sin: { t: 'Arreglé una nevera', atras: 'H-todo', c: papel(false), p: `<button class="btn btn-primary" ${ir('H-recibo')}>${ico('i-camara')} Agregar la foto</button>${dos}` },
      recibo: { t: 'Arreglé una nevera', atras: 'H-todo', c: papel(true), p: `<button class="btn btn-primary" ${ir('H-foto')}>Ver la foto</button>${dos}` },
      foto: { t: 'La foto de este pago', s: 'Guardada solo en este celular', atras: 'H-recibo', c: `<div class="ha-gran">${CONSIGNA}</div>`, p: `<div class="zz-dos"><button ${ir('mis')}>Descargar</button><button ${ir('H-sin')}>Quitar</button></div>` },
    }[cual];
  }
  /* El historial de lo que llega, por día. Cada uno abre su factura; los otros meses están en Movimientos. */
  if (op === 'L') {
    const fijo = cual === 'fijo', dias = fijo
      ? [['Ayer', [['Tu sueldo', 'A Bancolombia', '$2.600.000'], ['Clases de inglés', 'A Nequi', '$200.000']]], ['Martes 15', [['Vendí la bicicleta', 'En efectivo', '$150.000']]]]
      : [['Hoy', [['Domicilios', 'A Nequi', '$35.000']]], ['Ayer', [['Arreglé una nevera', 'En efectivo', '$120.000']]], ['Martes 29', [['Domicilios', 'A Nequi', '$45.000']]]];
    return { t: 'Te llegó en diciembre', s: fijo ? '$2.950.000. De eso, $350.000 fue extra' : '$1.240.000. Unos $40.000 al día', c: dias.map(([d, l]) => `<p class="zz-rot">${d}</p>${lista(l.map(([a, b, v]) => `<button class="zz-fila" ${ir('mis')}><span><b>${a}</b><small>${b}</small></span><span class="zz-va">${v}</span></button>`).join(''))}`).join(''), p: `<button class="zz-solo" ${ir('mis')}>Ver otros meses</button>` };
  }
  if (op === 'D') return { t: 'Tus ingresos fijos', s: 'Al mes suman $3.300.000', c: lista([['Tus clases de inglés', '$700.000. El 5, a Nequi'], ['Tu sueldo', '$2.600.000. El 30, a Bancolombia']].map(([t, x]) => fila({ ico: 'i-me-llego' }, t, x, 'I-ficha')).join('')) };
  if (op === 'S') return {
    usar: { t: 'No te alcanza en esta cuenta', s: 'Banco de Bogotá, cuenta corriente', c: `${suma({ cuenta: [['Vas a gastar', '$120.000'], ['Tienes', '$40.000'], ['El banco te presta', '$80.000']] })}<p class="zz-t" style="margin:4px 6px 0">Ese préstamo es tu sobregiro. Casi siempre cobra intereses. En Nequi sí te alcanza.</p>`, p: `<button class="btn btn-primary" ${ir('mis')}>Pagar con Nequi</button><button class="zz-solo" ${ir('mis')}>Usar el sobregiro</button>` },
    pasa: { t: 'No te alcanza en esta cuenta', s: 'Ni usando todo tu sobregiro', c: `${suma({ cuenta: [['Vas a gastar', '$700.000'], ['Tienes', '$40.000'], ['El banco te presta hasta', '$500.000'], ['Te faltan', '$160.000']] })}`, p: `<button class="btn btn-primary" ${ir('mis')}>Escoger otra cuenta</button><button class="zz-solo" ${ir('mis')}>Corregir el valor</button>` },
    detalle: { t: 'Sobregiro', s: 'Banco de Bogotá, cuenta corriente', c: `${suma({ cuenta: [['El banco te presta hasta', '$500.000'], ['Te queda', '$420.000'], ['Debes', '$80.000']] })}<p class="zz-t" style="margin:4px 6px 0">Se paga con lo próximo que entre a esa cuenta. También puedes pasarle dinero ahora.</p>`, p: `<button class="btn btn-primary" ${ir('mis')}>Pasar dinero</button>` },
    entra: { t: 'Ya no debes el sobregiro', s: 'Banco de Bogotá, cuenta corriente', c: `${suma({ cuenta: [['Te llegaron', '$500.000'], ['Pagaste del sobregiro', '$80.000'], ['Tienes', '$420.000']] })}<p class="zz-t" style="margin:4px 6px 0">Si el banco te cobró intereses, anótalos como un gasto.</p>`, p: `${listo()}<button class="zz-solo" ${ir('mis')}>Deshacer</button>` },
  }[cual];
  if (op === 'V') return { t: 'Qué te puede cobrar', s: 'Con los valores de tu tarjeta', c: `<div class="zz-total"><span>Tenerla un año te cuesta</span><b>$454.800</b></div>${lista([['$32.900', 'Al mes'], ['2,1 %', 'Al mes. Lo escribiste tú'], ['3 %', 'De cada compra. Lo escribiste tú'], ['$10.000', 'Por cada uno. Lo escribiste tú'], ['$5.000', 'Al mes. Lo escribiste tú']].map(([v, s], i) => fila(COBROS[i], ['Cuota de manejo', 'Intereses', 'Otra moneda', 'Avance', 'Seguro de vida'][i], s, `C-${COBROS[i].id}`, `<span class="zz-va">${v}</span>`)).join(''))}<p class="zz-rot" style="margin-top:2px">Es la cuota más el seguro, por 12 meses. No cuenta intereses ni compras.</p>`, p: listo() };
}

/** El aviso en Inicio, montado sobre un pago pendiente: sale desde un mes antes de que venza la tarjeta. */
const cambiar = (l) => { const w = document.createTreeWalker(document.body, 4); while (w.nextNode()) for (const [a, b] of l) w.currentNode.data = w.currentNode.data.replace(a, b); };
export function avisar() {
  cambiar([['TestUser', 'Laura'], [/^T$/, 'L']]);
  const c = document.querySelector('.gru-cosa');
  c.querySelector('.gru-franja span').textContent = 'Vence el 31 de enero';
  c.querySelector('h3').textContent = 'Tu tarjeta Bancolombia está por vencer';
  c.querySelector('.gru-cosa__monto').outerHTML = '<p style="margin:10px 0 14px;font-size:1rem;line-height:1.4;text-wrap:balance;color:var(--fk-text-primary)">Pregúntale a tu banco cuándo te llega la nueva</p>';
  c.querySelector('.ini-boton').lastChild.data = 'Ya la tengo';
}

/** El sobregiro que debe, en Inicio: sobre el mismo aviso de un pago pendiente. */
export function avisarSobregiro() {
  cambiar([['TestUser', 'Laura'], [/^T$/, 'L']]);
  const c = document.querySelector('.gru-cosa');
  c.querySelector('.gru-franja span').textContent = 'Mientras lo debas';
  c.querySelector('h3').textContent = 'Debes tu sobregiro de Banco de Bogotá';
  c.querySelector('.gru-cosa__monto').insertAdjacentHTML('afterend', '<p style="margin:0;font-size:1rem;line-height:1.4;text-wrap:balance;color:var(--fk-text-primary)">Casi siempre cobra intereses hasta que lo pagues</p>');
  c.querySelector('.ini-boton').lastChild.data = 'Pasar dinero';
  c.querySelector('.ini-boton .icon')?.remove();
}

/** El sobregiro en la lista de Deudas: no tiene cuotas ni fecha. */
export function enDeudas() {
  cambiar([['$960.000', '$80.000'], [/^Terminas en .*/, 'Es tu sobregiro'], ['Si pagas tus cuotas a tiempo.', 'Se paga con lo próximo que entre a esa cuenta'], [/^Te quedan 12 cuotas$/, 'Se paga con lo próximo que entre']]);
  [...document.querySelectorAll('#sec-compromisos .fijo-bloque')].find((b) => b.querySelector('h2')?.textContent === 'Este mes')?.remove();
  document.querySelectorAll('#sec-compromisos .deu-barra').forEach((b) => b.remove());
}

const pide = (texto) => `<button type="button" class="cuenta-card__pide">${texto}</button>`;
const pares = (l) => `<div class="tj-dos">${l.map(([k, v]) => `<div>${k}<b>${v}</b></div>`).join('')}</div>`;
const leer = (a) => [...a.querySelectorAll('.cuenta-card__dato')].map((d) => [d.querySelector('dt').textContent, d.querySelector('dd').innerHTML]);

const pesos = (n) => `$${n.toLocaleString('es-CO')}`;
const faltanEn = (filas) => filas.filter(([, v]) => v.includes('cuenta-card__pide')).length;
const dosCaras = (una, otra, n) => `<div class="tj-bot"><button type="button" class="si" aria-pressed="true">${una}</button><button type="button" class="no" aria-pressed="false">${otra}${n ? `<small>${n === 1 ? 'Falta 1 dato' : `Faltan ${n} datos`}</small>` : ''}</button></div>`;

function marco({ debe = '', marca, nombre, que, abierta, credito, fin, dentro = '', botones = '' }) {
  const cab = `<div class="tj-cab"><span class="tj-logo">${logo(marca)}</span><div><h3>${nombre}</h3><p>${que}</p></div>${fin}</div>`;
  return `<article data-debe="${debe.replace(/\D/g, '')}" class="tj ${credito ? 'credito' : 'cuenta'}${abierta ? ' ab' : ''}" style="${tonos(marca)}">${abierta ? `<div class="tj-frente">${cab}${dentro}</div>${botones}` : cab}</article>`;
}

/** Una tarjeta de crédito, con lo que la app ya calcula. */
function credito(a, S) {
  const t = S.compromisos.find((x) => x.id === a.dataset.id), abierta = a.classList.contains('cuenta-card--abierta');
  const datos = leer(a), de = (re) => datos.find(([k]) => re.test(k)) ?? ['', ''];
  const debe = a.querySelector('.cuenta-card__cifra').textContent;
  const comun = { debe, marca: resolverMarca(t.acreedor), nombre: t.descripcion.replace(/^Tarjeta /, ''), que: 'Tarjeta de crédito', abierta, credito: true };
  if (!abierta) return marco({ ...comun, fin: `<b><small>Debes</small>${debe}</b>` });
  const [cuando, pago] = de(/^(Paga|Venció)/), queda = de(/Cupo/)[1], sinVence = document.documentElement.dataset.sinVence;
  const total = [debe, queda].reduce((s, v) => s + Number(v.replace(/\D/g, '')), 0).toLocaleString('es-CO');
  const filas = [['Cupo total', `$${total}`], [signo('Fecha de corte', 'fechas'), de(/corte/)[1] || pide('Agrégala')], [signo('Cuota de manejo', 'C-manejo'), de(/Cuota/)[1] || pide('Agrégala')], ['Vence la tarjeta', sinVence ? pide('Agrégalo') : '10/28']];
  const uso = a.querySelector('.cuenta-card__barra-uso').dataset.pct;
  const k = /^Venció/.test(cuando) ? `<span class="tj-venc">${cuando}</span>` : cuando.replace(/^Paga el/, 'Paga hasta el');
  const caras = `<div class="tj-cu" data-cara="0"><div class="tj-pago"><p class="tj-k">${k}</p><p class="tj-c">${pago}</p></div>${pares([['Debes', debe], [signo('Cupo que te queda', 'cupo'), queda]])}<div class="tj-bar"><i style="width:${uso}%"></i></div></div>`
    + `<div class="tj-cu" data-cara="1" style="display:none"><div class="tj-dat">${filas.map(([c, v]) => `<div>${c}<b>${v}</b></div>`).join('')}<button type="button" class="tj-cob" ${ir('C')}>¿Qué me cobra esta tarjeta?</button></div></div>`;
  return marco({ ...comun, fin: CHIP, dentro: caras, botones: dosCaras('Mi pago', 'Mi tarjeta', faltanEn(filas)) });
}

/** Una cuenta. Copiar la llave es la acción que la app ya tiene. */
function cuenta(a, S) {
  const c = S.cuentas.find((x) => x.id === a.dataset.id), abierta = a.classList.contains('cuenta-card--abierta'), saldo = `$${c.saldo.toLocaleString('es-CO')}`;
  const comun = { marca: resolverMarca(c.banco), nombre: c.nombre, que: c.tipo === 'billetera' ? 'Billetera digital' : c.tipo === 'Corriente' ? 'Cuenta corriente' : 'Cuenta de ahorros', abierta };
  if (!abierta) return marco({ ...comun, fin: `<b>${saldo}</b>` });
  const l = c.datosTransferencia?.llaves ?? [], v = String(l[0]?.valor ?? '');
  const filas = leer(a).map(([k, x]) => [k === '4x1000' ? signo(k, 'gmf') : k === 'Cuota de manejo' ? signo(k, 'manejo') : k, x]);
  if (c.recibe) filas.push(['Aquí recibes', c.recibe]);
  if (c.tipo === 'Corriente') filas.push([signo('Cupo de sobregiro', 'sobregiro'), c.sobregiro ? pesos(c.sobregiro) : pide('¿Tienes?')]);
  const llave = `<div class="tj-dat"><div class="tj-llave"><div>${signo('Tu llave de Bre-B', 'llave')}<b>${v ? `<button type="button" class="zz-ver" data-v="${v}" aria-label="Ver la llave completa">•••• ${v.slice(-4)}</button>${l.length > 1 ? `<small>y ${l.length - 1} más</small>` : ''}` : pide('Agrégala')}</b></div>${v ? `<button type="button" class="zz-copia" data-action="cuenta-llave-copiar" data-cuenta-id="${c.id}" data-llave="0">${copiar()}</button>` : ''}</div></div>`;
  const usado = c.usado ? `${pares([['Debes de sobregiro', pesos(c.usado)], ['Te queda', pesos(c.sobregiro - c.usado)]])}<div class="tj-bar"><i style="width:${(100 * c.usado) / c.sobregiro}%"></i></div>` : '';
  const caras = `<div class="tj-cu" data-cara="0"><div class="tj-pago"><p class="tj-k">Tienes</p><p class="tj-c"><button type="button" class="tj-corr" ${ir('K-saldo')} aria-label="Corregir ${saldo}">${saldo}${ico('i-edit')}</button></p></div>${usado}${llave}</div>`
    + `<div class="tj-cu" data-cara="1" style="display:none"><div class="tj-dat">${filas.map(([k, x], i) => `<div${i > 1 ? ' class="tj-ancha"' : ''}>${k}<b>${x}</b></div>`).join('')}<div class="tj-ancha tj-lin"><button type="button" class="tj-cob" ${ir(c.tipo === 'Corriente' ? 'A--corriente' : 'A')}>¿Qué me cobra?</button><button type="button" class="tj-cob" ${ir('K-archivar')}>Ya no la uso</button></div></div></div>`;
  return marco({ ...comun, fin: c.tipo === 'billetera' ? '' : CHIP, dentro: caras, botones: dosCaras('Mi dinero', 'Mi cuenta', faltanEn(filas)) });
}

/** Cambia las tarjetas de la app por las que escogió Esteban, cada grupo en su billetera. */
function montar(S) {
  for (const [sel, hacer, dos] of [['.cuenta-card:not(.cuenta-card--tarjeta)', cuenta, [['transferir', 'Transferir'], ['retirar', 'Retirar']]], ['.cuenta-card--tarjeta', credito, [['pagar', 'Pagar deuda'], ['compras', 'Ver compras']]]]) {
    const viejas = [...document.querySelectorAll(sel)];
    if (!viejas.length) continue;
    viejas[0].insertAdjacentHTML('beforebegin', `<div class="zz-caja"><div class="zz">${viejas.map((a) => hacer(a, S)).join('')}${bolsillo(dos)}</div></div>`);
    viejas.forEach((a) => a.remove());
  }
  document.getElementById('tesoreria-transferir')?.remove();
  document.getElementById('tesoreria-gmf-marcada')?.remove(); /* La pregunta va en su cuenta. */
  document.querySelectorAll('.tj-bot button').forEach((b, i) => b.addEventListener('click', () => {
    const n = i % 2;
    [...b.parentNode.children].forEach((x, j) => { x.className = j === n ? 'si' : 'no'; x.setAttribute('aria-pressed', j === n); });
    b.closest('.tj').querySelectorAll('[data-cara]').forEach((x) => { x.style.display = Number(x.dataset.cara) === n ? '' : 'none'; });
  }));
  document.querySelectorAll('.zz-ver').forEach((b) => b.addEventListener('click', () => { b.textContent = b.dataset.v.replace(/^(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3'); }));
}

/** Pinta una pantalla sobre Mis cuentas. `mis` es la sección, con la fila nueva. */
export async function pintar(id, orden) {
  if (!document.getElementById('zz-css')) { const s = document.createElement('style'); s.id = 'zz-css'; s.textContent = TARJETA + CSS + ORDEN; document.head.append(s); document.body.insertAdjacentHTML('beforeend', SOMBRILLA); }
  document.getElementById('zz')?.remove();
  const { S } = await import('/modules/core/state.js');
  nivel = S.config?.nivel ?? nivel;
  if (!document.querySelector('.zz')) { montar(S); ordenar(S, orden); }
  if (id === 'mis' || id === 'hoy') return;
  return encima(id);
}

/** La ventana sola, sobre la pantalla que esté abierta. */
export async function encima(id) {
  const { htmlMiniHoja } = await import('/modules/ui/mini-hoja.js');
  if (!document.getElementById('zz-css')) { const s = document.createElement('style'); s.id = 'zz-css'; s.textContent = CSS; document.head.append(s); }
  if (id[0] === 'H') sello = (await import('/modules/ui/factura-sellada.js')).htmlSello;
  const x = pantalla(id);
  const o = document.createElement('div'); o.id = 'zz'; o.className = `modal-overlay${x.atras ? ' con-atras' : ''}`; o.setAttribute('data-open', '');
  o.innerHTML = `<div class="modal con-mini" style="height:100%"><form>${htmlMiniHoja({ id: 'zz-mini', titulo: x.t, sub: x.s ?? null, cuerpo: x.c, pie: x.p ?? '' })}</form></div>`;
  document.body.append(o);
  const mini = document.getElementById('zz-mini'); mini.hidden = false;
  mini.querySelector('.mini-hoja__cerrar').dataset.ir = 'mis';
  if (x.atras) mini.querySelector('.mini-hoja__cab').insertAdjacentHTML('afterbegin', `<button type="button" class="mini-hoja__cerrar zz-volver" aria-label="Volver" ${ir(x.atras)}><svg class="icon"></svg></button>`);
}
