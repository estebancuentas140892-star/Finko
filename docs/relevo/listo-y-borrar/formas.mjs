export const sel='#onboarding:has(.pu--abierto) ~ .bandeja.bandeja--flotante .kp';
const L=`.light-theme ${sel}`, N=sel;
const fuerte=`${N} > .kp__accion.kp__accion.kp__accion{background:linear-gradient(135deg,#7fe3b0,#4fc78d)!important;color:#05271a!important}
${L} > .kp__accion.kp__accion.kp__accion{background:linear-gradient(135deg,#1f7d57,#0f5439)!important;color:#fff!important}`;
const clara=`${N} > [data-tecla="borrar"].kp__k.kp__k{background:none!important;color:inherit!important}`;
export const css={hoy:'',
1:fuerte+clara+`${N} > [data-tecla="borrar"] svg{width:34px;height:34px;color:#f2a77e}${L} > [data-tecla="borrar"] svg{color:#8a421c}`,
2:fuerte+clara,
3:fuerte+clara+`${N} > [data-tecla="borrar"].kp__k.kp__k{grid-area:4/4!important}${N} > .kp__accion.kp__accion.kp__accion{grid-area:5/3/auto/span 2!important;flex-direction:row!important;gap:8px!important;padding:0!important;font-size:min(1.3rem,5.4vw)!important}`};
export const icono='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6-7z"/><path d="m12 9.5 5 5m0-5-5 5"/></svg>';
