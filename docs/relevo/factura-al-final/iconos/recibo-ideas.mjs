// Ideas para guardar el recibo con el gasto ("Una foto", 7.8). La opcion guarda la imagen o el PDF: no lo lee. Sin marcos de enfoque. Blanco = metal, negro = recorte. Lienzo 64x64.
import {C,pinta} from './anotar-ideas.mjs';
const W='fill="#fff"',K='fill="#000"',k=n=>`fill="none" stroke="#000" stroke-width="${n}" stroke-linecap="round" stroke-linejoin="round"`,w=n=>`fill="none" stroke="#fff" stroke-width="${n}" stroke-linecap="round" stroke-linejoin="round"`;
const papel=(x,y,a,h,r=3.500)=>`<path d="M${x} ${y+r}a${r} ${r} 0 0 1 ${r}-${r}h${a-2*r}a${r} ${r} 0 0 1 ${r} ${r}v${h-r}h-${a}z" ${W}/>`;
const tira=(x,y,a,h,s=4)=>{const p=a/s;let d=`M${x} ${y+3}a3 3 0 0 1 3-3h${a-6}a3 3 0 0 1 3 3v${h-3}`;for(let i=0;i<s;i++)d+=`l${-p/2}-4.500l${-p/2} 4.500`;return`<path d="${d}z" ${W}/>`};
export const IC={foto:{t:'Guardar recibo',s:'Foto o archivo',color:'ocre',rec:0,ideas:[
['Carpeta con el recibo',`${papel(17,2,30,34)}<path d="M24 10.500h16M24 18h10" ${k(3.400)}/><path d="M0 24h64v40H0z" ${K}/><path d="M7 27h14a4 4 0 0 1 3 1.400L27.500 33H57a5 5 0 0 1 5 5.400l-1.600 18.200A5 5 0 0 1 55.500 61h-47a5 5 0 0 1-5-4.400L2 32.600A5 5 0 0 1 7 27z" ${W}/><path d="M12 50h16" ${k(3.400)}/>`],
['Recibo con gancho',`<g transform="translate(7 0)">${tira(4,8,44,54,5)}<path d="M29 22h11M29 31h11M13 44h27" ${k(3.600)}/><path d="M7 0h18v36H7z" fill="none"/><path d="M22 13v18a5.500 5.500 0 0 1-11 0V9" ${k(10)}/><path d="M22 12v19a5.500 5.500 0 0 1-11 0V8a4 4 0 0 1 8-.500V28" ${w(3.600)}/></g>`],
['Recibo en un sobre',`${papel(13,2,38,36)}<path d="M21 11h22M21 19h13" ${k(3.400)}/><path d="M0 27l32 21 32-21v37H0z" ${K}/><path d="M3 30.500l27 18a4 4 0 0 0 4.400 0L61 30.500V56a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z" ${W}/>`],
['Al carriel',`${papel(19,1,27,30)}<path d="M26 9h13M26 16.500h8" ${k(3.200)}/><path d="M5 31C3 17 8 9 12 7M59 31c2-14-3-22-7-24" ${w(4)}/><path d="M0 22h64v42H0z" ${K}/><path d="M11 25h42c4 0 6.500 2.500 7 6l2 20c.5 6-3 10-8.500 10h-43C5 61 1.500 57 2 51l2-20c.5-3.500 3-6 7-6z" ${W}/><path d="M4 34c5 11 15 14 28 14s23-3 28-14" ${k(3.200)}/><rect x="24" y="40" width="16" height="16" rx="4" ${K}/><rect x="27" y="43" width="10" height="10" rx="2" ${W}/>`],
['Foto pegada',`<g transform="rotate(-5 32 35)"><rect x="6" y="9" width="52" height="52" rx="5" ${W}/><rect x="12.500" y="17" width="39" height="30" rx="2" ${K}/>${tira(23,19.500,18,27,3)}<path d="M27.500 26h9M27.500 32h9" ${k(2.800)}/></g><g transform="rotate(-9 32 9)"><rect x="16" y="1" width="32" height="16" rx="2" ${K}/><rect x="19" y="3.500" width="26" height="10.500" rx="1.500" ${W}/></g>`],
['Archivador',`<path d="M11 2h42a5 5 0 0 1 5 5v50a5 5 0 0 1-5 5H11a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5z" ${W}/><path d="M22 2v60" ${k(3)}/><rect x="29" y="11" width="22" height="20" rx="2.500" ${K}/><path d="M34 18h12M34 25h7" ${w(3)}/><circle cx="40" cy="47" r="7" ${K}/><circle cx="40" cy="47" r="3" ${W}/>`]]}};
// Los otros dos, ya escogidos: solo para verlos juntos.
import {IC as Q} from './algo-mas-ideas.mjs';
IC.detalle={...Q.detalle,ideas:[Q.detalle.ideas[2]],rec:0,fijo:1};IC.cambiar={...Q.cambiar,ideas:[Q.cambiar.ideas[4]],rec:0,fijo:1};
export {C,pinta};
