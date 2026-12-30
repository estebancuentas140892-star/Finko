// Ideas para Deshacer y Anotar otro, en la factura. Blanco = metal, negro = recorte. Lienzo 64x64.
import {C,pinta} from './anotar-ideas.mjs';import {IC as Q} from './algo-mas-ideas.mjs';
const W='fill="#fff"',K='fill="#000"',k=n=>`fill="none" stroke="#000" stroke-width="${n}" stroke-linecap="round" stroke-linejoin="round"`,w=n=>`fill="none" stroke="#fff" stroke-width="${n}" stroke-linecap="round" stroke-linejoin="round"`;
const lap=t=>`<g transform="${t}"><path d="M-6-27H6a2.500 2.500 0 0 1 2.500 2.500V13L0 29-8.500 13v-37.500A2.500 2.500 0 0 1-6-27z" ${W}/><path d="M-8.500-17H8.500M-8.500 13H8.500" ${k(2.600)}/></g>`;
const recibo=(x,y,a,h,s=5)=>{const p=a/s;let d=`M${x} ${y+3}a3 3 0 0 1 3-3h${a-6}a3 3 0 0 1 3 3v${h-3}`;for(let i=0;i<s;i++)d+=`l${-p/2}-4.500l${-p/2} 4.500`;return`<path d="${d}z" ${W}/>`};
const mas=(x,y,r=13)=>`<circle cx="${x}" cy="${y}" r="${r+3.500}" ${K}/><circle cx="${x}" cy="${y}" r="${r}" ${W}/><path d="M${x} ${y-r*.5}v${r}M${x-r*.5} ${y}h${r}" ${k(4.600)}/>`;
const atras=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s}) translate(-32 -32)"><path d="M20 4.500L4.500 19a3 3 0 0 0 0 4.400L20 38a2.600 2.600 0 0 0 4.400-1.900V28H37a9.500 9.500 0 0 1 0 19H17a4.500 4.500 0 0 0-4.500 4.500v4A4.500 4.500 0 0 0 17 60h20a22.500 22.500 0 0 0 0-45H24.400V6.400A2.600 2.600 0 0 0 20 4.500z" fill="#fff" stroke="#000" stroke-width="9" stroke-linejoin="round" paint-order="stroke"/></g>`;
export const IC={
deshacer:{t:'Deshacer',color:'pizarra',rec:0,ideas:[
['Flecha que se devuelve',Q.cambiar.ideas[3][1]],
['Recibo que se devuelve',`${recibo(20,2,41,60)}<path d="M37 13h16M42 22h11" ${k(3.400)}/>${atras(20,41,.66)}`],
['Papel arrugado',`<path d="M24 5l13-2 11 7 9 5 1 13 4 10-8 9-3 10-14 1-9 4-10-6-11-3-1-13-4-9 7-9 2-11z" ${W} stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M12 20l14 5 11-13M26 25l-7 14 13 9 8-15-14-8M40 33l14-6M32 48l3 11M32 48l18-1M19 39L7 41" ${k(2.900)}/>`],
['Recibo rasgado',`<path d="M10 1h44a3 3 0 0 1 3 3v18l-8.500 7-8.500-7-8 7-8-7-8.500 7L7 22V4a3 3 0 0 1 3-3z" ${W}/><g transform="rotate(10 32 48) translate(1 0)"><path d="M7 33l8.500 7 8.500-7 8 7 8-7 8.500 7 8.500-7v26l-6.250-4-6.250 4-6.250-4-6.250 4-6.250-4-6.250 4-6.250-4L7 59z" ${W}/><path d="M18 48h27" ${k(4)}/></g><path d="M17 11h30" ${k(4)}/>`],
['Reloj que retrocede',`<path d="M9.500 19A27 27 0 1 1 5 34" ${w(6)}/><path d="M4 4.500v17A2.500 2.500 0 0 0 6.500 24h17z" ${W} stroke="#fff" stroke-width="2.500" stroke-linejoin="round"/><path d="M32 19v14.500l10 6.500" ${w(5.500)}/>`],
['Sello tachado',`<circle cx="32" cy="32" r="29" ${W}/><circle cx="32" cy="32" r="22.500" ${k(2.600)}/><path d="M22.500 22.500l19 19M41.500 22.500l-19 19" ${k(6)}/>`]]},
otro:{t:'Anotar otro',color:'ocre',rec:0,ideas:[
['Recibo con más',`${recibo(6,2,42,60)}<path d="M15 14h24M15 24h24M15 34h11" ${k(3.600)}/>${mas(47,46,15)}`],
['Rollo de recibos',`<path d="M14 4h34a13 13 0 0 1 0 26H14a13 13 0 0 1 0-26z" ${W}/><circle cx="14" cy="17" r="7.500" ${k(2.800)}/><circle cx="14" cy="17" r="2.300" ${K}/><path d="M22 34h36v27l-6-4.500-6 4.500-6-4.500-6 4.500-6-4.500-6 4.500z" ${W}/><path d="M26 25h22" ${k(0)}/><path d="M30 41h20M30 49h12" ${k(3.200)}/>`],
['Dos recibos',`<g transform="translate(16 0)">${recibo(4,2,38,48)}</g><path d="M3 12h46v56H3z" ${K}/>${recibo(6,15,38,47)}<path d="M14 27h22M14 36h22M14 45h12" ${k(3.400)}/>`],
['Lápiz con más',`${lap('translate(26 38) rotate(45) scale(.94)')}<path d="M50 40v20M40 50h20" ${w(6.500)}/>`],
['Libreta con más',`<path d="M12 5h32a6 6 0 0 1 6 6v44a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6V11a6 6 0 0 1 6-6z" ${W}/><path d="M16 1v10M28 1v10M40 1v10" ${k(7)}/><path d="M16 2.500v7M28 2.500v7M40 2.500v7" ${w(3.800)}/><path d="M14 22h28M14 31h20M14 40h12" ${k(3.400)}/>${mas(48,47,12.500)}`],
['Más',`<path d="M26 5h12a4 4 0 0 1 4 4v13h13a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4H42v13a4 4 0 0 1-4 4H26a4 4 0 0 1-4-4V42H9a4 4 0 0 1-4-4V26a4 4 0 0 1 4-4h13V9a4 4 0 0 1 4-4z" ${W}/>`]]}};
// Ronda 2 (2026-12-30): "Guardar recibo" es ahora un recibo con flecha; este no puede ser otro recibo dorado.
import {IC as M} from './anotar-ideas.mjs';
const caja=(e)=>`<g transform="translate(-1 -1) scale(.86)">${M.gaste.ideas[5][1]}</g>${e}`;
IC.otro.nuevo=IC.otro.ideas.length;IC.otro.color='cobre';IC.otro.rec=IC.otro.nuevo;IC.otro.ideas.push(
['La caja, con más',caja(mas(48,48,14))],
['Más en un círculo',`<circle cx="32" cy="32" r="29" ${W}/><path d="M32 17v30M17 32h30" ${k(7.500)}/>`],
['Lápiz y línea',`${lap('translate(37 25) rotate(45) scale(.98)')}<path d="M6 57h34M50 48v14M43 55h14" ${w(5.500)}/>`],
['Moneda con más',`<circle cx="27" cy="27" r="25" ${W}/><circle cx="27" cy="27" r="19.500" ${k(2.600)}/><path d="M33.500 20.500c-1-3-3.500-4-6.500-4-3.700 0-6.500 1.700-6.500 5 0 7 13.500 3.500 13.500 10.700 0 3.400-3 5.300-7 5.300-3.600 0-6.300-1.400-7-4.700M27 12.500v29" ${k(3.200)}/>${mas(48,48,14)}`],
['Hoja en blanco con más',`<path d="M12 2h25l15 15v43a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3z" ${W}/><path d="M36 2v16h16" ${k(3)}/><path d="M30.500 27v24M18.500 39h24" ${k(6)}/>`],
['Otra vuelta',`<path d="M55 22A25.500 25.500 0 1 0 57.500 34" ${w(6.500)}/><path d="M60 5v19.500a2.500 2.500 0 0 1-2.500 2.500H39z" ${W} stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M32 22v20M22 32h20" ${w(6)}/>`]);
IC.deshacer={...IC.deshacer,ideas:[IC.deshacer.ideas[3]],rec:0};
export {C,pinta};
