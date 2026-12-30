// Cuarta ronda: el apreton de manos de Preste, con dos tonos, dedos gruesos y punos de camisa.
const W='#fff',G='#fff',cap=(x1,y1,x2,y2,a,c=W,h=4)=>`<path d="M${x1} ${y1}L${x2} ${y2}" fill="none" stroke="#000" stroke-width="${a+h}" stroke-linecap="round"/><path d="M${x1} ${y1}L${x2} ${y2}" fill="none" stroke="${c}" stroke-width="${a}" stroke-linecap="round"/>`;
const peso=(x,y,s=1,c='#000')=>`<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${c}" stroke-width="2.800" stroke-linecap="round"><path d="M3.900-3.300C3-4.900 1.600-5.300 0-5.300c-2.300 0-4 1-4 2.700C-4 .9 4-.9 4 2.600 4 4.300 2.300 5.300 0 5.300c-1.700 0-3.200-.5-4-2M0-7.800v15.600"/></g>`;
const mon=(x,y,r,s,h=0)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#000" stroke-width="${h}" paint-order="stroke"/>${peso(x,y,s)}`;
// a: giro de los brazos. La izquierda abraza con cuatro dedos y va en el tono claro; la derecha pone el pulgar encima.
const piezas=(a,D,I)=>{
const der=`<g transform="rotate(${-a} 36 38)"><rect x="55.500" y="23" width="8.500" height="26" rx="2.500" fill="${D}"/><path d="M53.500 28.500v19c-3 0-4 1-6 2.500-2 1.500-4 2-7 2H34c-8 0-13-6-13-14s5-14 13-14h7c3 0 5 1 7 2.500 1.700 1.400 3 2 5.500 2z" fill="${D}"/></g>`;
const izq=`<g transform="rotate(${a} 28 38)"><rect x="0" y="25" width="8.500" height="26" rx="2.500" fill="${I}"/><path d="M10.500 28.500c3 0 4-1 6-2.500 2-1.500 4-2 7-2h3c7 0 11 6 11 14s-4 14-11 14h-3c-3 0-5-1-7-2.500-1.700-1.300-3-2-6-2z" fill="${I}" stroke="#000" stroke-width="4.400" paint-order="stroke"/></g>`;
const dedos=[30.500,37,43.500,49.500].map((y,i)=>cap(24,y,[38,41,40.500,36.500][i],y,4.900,I,3.600)).join('')+`<path d="M14 28.500h10v23.300H14z" fill="${I}"/>`;
const pulgar=`<path d="M53.500 24.500H42c-6 0-13 1.500-18 4-4.500 2.300-2.500 8.300 2.500 7.500 5-.8 9-2.500 14-2.500 2 0 3.500 1 4 3l3 11h6z" fill="${D}" stroke="#000" stroke-width="4" stroke-linejoin="round" paint-order="stroke"/><path d="M44 30h9.700v17.300l-5.200 1.700-3-3z" fill="${D}"/>`;
return der+izq+dedos+`<g transform="rotate(${-a} 40 38)">${pulgar}</g>`};
const ap=(a,t,extra='')=>[[`<g transform="${t}">${piezas(a,'#fff','#fff')}</g>${extra}`,`<g transform="${t}">${piezas(a,'#000','#fff')}</g>`]];
const flecha=`<path d="M14 15C20 5 34 2 46 9" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M50 1l3 15-15-1.500z" fill="#fff" stroke="#fff" stroke-width="2.500" stroke-linejoin="round"/>`;
export const APRETON=[
['Apretón con moneda',...ap(0,'translate(0 7)',mon(32,11,10.500,.9))],
['Apretón grande',...ap(0,'translate(-4 -10.500) scale(1.125)')],
['Apretón de frente',...ap(-16,'translate(0 6)',mon(32,10.500,10,.86))],
['Trato que vuelve',...ap(0,'translate(0 8)',flecha)],
['Apretón y billete',...ap(0,'translate(0 9)','<rect x="13" y="0" width="38" height="24" rx="4" fill="#fff"/><circle cx="32" cy="12" r="7" fill="#000"/><circle cx="18.500" cy="12" r="2" fill="#000"/><circle cx="45.500" cy="12" r="2" fill="#000"/>')],
];
