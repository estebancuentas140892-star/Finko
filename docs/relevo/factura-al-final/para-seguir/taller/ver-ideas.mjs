// Ideas para "Ver recibo", en la factura que se abre despues. Blanco = metal, negro = recorte. Lienzo 64x64.
import {C,pinta} from './mov2.mjs';import {IC as F} from './foto-ideas.mjs';
const W='fill="#fff"',K='fill="#000"',k=n=>`fill="none" stroke="#000" stroke-width="${n}" stroke-linecap="round" stroke-linejoin="round"`,w=n=>`fill="none" stroke="#fff" stroke-width="${n}" stroke-linecap="round" stroke-linejoin="round"`;
const tira=(x,y,a,h,s=5)=>{const p=a/s;let d=`M${x} ${y+3}a3 3 0 0 1 3-3h${a-6}a3 3 0 0 1 3 3v${h-3}`;for(let i=0;i<s;i++)d+=`l${-p/2}-4.500l${-p/2} 4.500`;return`<path d="${d}z" ${W}/>`};
const ojo=(x,y,a,b)=>`M${x-a} ${y}Q${x} ${y-2*b} ${x+a} ${y}Q${x} ${y+2*b} ${x-a} ${y}z`;
const grano=(x,y,s,f='#fff',r='#000')=>`<g transform="translate(${x} ${y}) rotate(28) scale(${s})"><ellipse rx="8.500" ry="12" fill="${f}"/><path d="M1.500-12c-6 8 5 15-2 24" fill="none" stroke="${r}" stroke-width="${3.4/s}" stroke-linecap="round"/></g>`;
// sombrero vueltiao: ala curva y copa con sus vueltas
const sombrero=(x,y,s,r=0)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-30 4C-26 15 26 15 30 4 24 5 19 4 15 2L12.500-14c-.8-4.500-6-5-12.500-3-6.500-2-11.700-1.500-12.500 3L-15 2c-4 2-9 3-15 2z" fill="#fff" stroke="#000" stroke-width="7" stroke-linejoin="round" paint-order="stroke"/><path d="M-13.800-5.500c8 3.500 19.600 3.500 27.600 0M-12.500 3c8 3 17 3 25 0" ${k(3)}/></g>`;
const rec=(n='M14 14h24M14 24h24M14 34h11')=>`${tira(5,2,42,59)}<path d="${n}" ${k(3.800)}/>`;
const disco=(x=46,y=46,r=16)=>`<circle cx="${x}" cy="${y}" r="${r+3.500}" ${K}/><circle cx="${x}" cy="${y}" r="${r}" ${W}/>`;
export const IC={ver:{t:'Ver recibo',color:'ocre',rec:1,ideas:[
['Recibo con sombrero vueltiao',`${tira(12,25,40,37)}<path d="M21 40h22M21 49h13" ${k(4)}/>${sombrero(32,19,1.030,-5)}`],
['Ojo con grano de café',`${tira(9,1,46,61)}<path d="M18 11h28" ${k(4)}/><path d="${ojo(32,34,30.500,17)}" ${K} stroke="#000" stroke-width="6"/><path d="${ojo(32,34,30.500,17)}" ${W}/>${grano(32,34,1.12,'#000','#fff')}`],
['Recibo con ojo',`${tira(9,1,46,61)}<path d="M18 11h28" ${k(4)}/><path d="${ojo(32,34,30.500,17)}" ${K} stroke="#000" stroke-width="6"/><path d="${ojo(32,34,30.500,17)}" ${W}/><circle cx="32" cy="34" r="10" ${K}/><circle cx="32" cy="34" r="5" ${W}/>`],
['Recibo con lupa',`${rec('M14 14h24M14 24h12')}<circle cx="39" cy="38" r="17.500" ${K}/><path d="M50 49l9.500 9.500" ${k(14)}/><circle cx="39" cy="38" r="11.500" ${w(5.600)}/><path d="M49 48l10 10" ${w(7.500)}/>`],
['Recibo con pesos',`${tira(8,1,48,62)}<path d="M41.500 20c-2-4.500-6-5.500-9.500-5.500-5 0-9.500 2.500-9.500 7.500 0 10 19.500 5.500 19.500 16 0 5-4.500 7.500-10 7.500-4 0-8.500-1.500-10.500-6M32 9v43" ${k(5.200)}/>`],
['Recibo en la mano',`<g transform="rotate(7 34 24)">${tira(17,0,34,46,4)}<path d="M25 11h18M25 20h18" ${k(3.800)}/></g><path d="M2 38h12c5 0 7 3 11 3h13c8 0 8 9 0 9h16c9 0 9 12 0 12H18c-7 0-9-3-16-3z" fill="#fff" stroke="#000" stroke-width="7" stroke-linejoin="round" paint-order="stroke"/><path d="M27 50h12" ${k(3.200)}/>`],
['Recibo con tinto',`${rec('M14 13h24M14 23h24')}<path d="M19 33h40v31H19z" ${K}/><path d="M23 38h28v13a11 11 0 0 1-11 11h-6a11 11 0 0 1-11-11z" ${W}/><path d="M52 43h2.500a5 5 0 0 1 0 10H51" ${w(4.400)}/>`],
['Recibo con chulito',`${rec()}${disco()}<path d="M38 46.500l6 6 10.500-12" ${k(5.600)}/>`],
['Sale del carriel',`${tira(18,-1,28,40,4)}<path d="M25 9h14M25 17h14" ${k(3.600)}/><path d="M0 26h64v38H0z" ${K}/><path d="M9 29h46a5 5 0 0 1 5 4.500l2 21a7 7 0 0 1-7 7.500H9a7 7 0 0 1-7-7.500l2-21A5 5 0 0 1 9 29z" ${W}/><path d="M4 36c8 13 48 13 56 0" ${k(3.600)}/><circle cx="32" cy="48" r="8" ${K}/><circle cx="32" cy="48" r="4.500" ${W}/>`],
['Dos recibos',`<g transform="rotate(12 44 30)"><path d="M22 3h36v52H22z" ${W}/></g><path d="M1 8h46v57H1z" ${K}/>${tira(4,11,40,51)}<path d="M13 23h22M13 33h22M13 43h12" ${k(3.800)}/>`]]}};
export const HOY=F.foto.ideas[16];export {C,pinta};
