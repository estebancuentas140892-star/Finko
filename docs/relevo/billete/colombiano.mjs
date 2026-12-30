// Billete de Efectivo, aprobado el 2026-12-29. Inventado, con cosas de Colombia: no copia ninguno real ni nombra a quien los emite.
const P=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const R=Math.PI/180;
export const W=361,H=172;
const S='font-family="Georgia,DejaVu Serif,serif" font-weight="700"',F='font-family="Onest,Arial"';
const T=(x,y,s,t,c,o='')=>`<text x="${x}" y="${y}" font-size="${s}" fill="${c}" stroke="none" ${o}>${t}</text>`;
const ondas=(n,a,l,c,w,o)=>P(n,i=>{let d='';for(let x=0;x<=W;x+=4)d+=(d?'L':'M')+x+' '+(i*(H+16)/n-6+a*Math.sin(x/l+i*.42)*(.7+.3*Math.cos(x/70))).toFixed(1);return`<path d="${d}" stroke="${c}" stroke-width="${w}" opacity="${o}"/>`});
const roseta=(cx,cy,r,k,n,c,w,o)=>P(n,i=>{let d='';const q0=r*(1-i*.06);for(let t=0;t<=360;t+=2){const q=q0*(.8+.2*Math.sin(k*t*R+i*.42));d+=(d?'L':'M')+(cx+q*Math.cos(t*R)).toFixed(1)+' '+(cy+q*Math.sin(t*R)).toFixed(1)}return`<path d="${d}Z" stroke="${c}" stroke-width="${w}" opacity="${o}"/>`});
const tricolor=x=>`<g opacity=".95"><rect x="${x}" width="4" height="${H}" fill="#f2c230"/><rect x="${x+4}" width="2.4" height="${H}" fill="#1c4fa0"/><rect x="${x+6.4}" width="2.4" height="${H}" fill="#c4262e"/></g>`;
const motivo={
// Vueltiao: ala ancha y volteada a los lados, anillos tejidos claros y oscuros en el ala y en la copa
sombrero:(id,c,p)=>{
const ala='M-52 -11C-47 17 -22 29 0 29C22 29 47 17 52 -11C53.500 -15 48 -15 45 -11C36 -4 20 -7 0 -7C-20 -7 -36 -4 -45 -11C-48 -15 -53.500 -15 -52 -11Z';
const an=(k,f)=>`<path d="${ala}" transform="translate(0 ${(1-k)*3}) scale(${k} ${k})" fill="${f}"/>`;
const ab=(x,y,b)=>y+b*(1-(x/26)*(x/26));
const franja=(y,h,f)=>`<path d="M-30 ${y-1}Q0 ${y+9} 30 ${y-1}V${y+h-1}Q0 ${y+h+9} -30 ${y+h-1}Z" fill="${f}"/>`;
const pintas=(y,a,m,f)=>`<path d="${P(m,i=>{const w=50/m,x=-25+i*w,q=z=>ab(z,y,4);return`M${x.toFixed(1)} ${q(x).toFixed(1)}L${(x+w/2).toFixed(1)} ${(q(x+w/2)-a).toFixed(1)}L${(x+w).toFixed(1)} ${q(x+w).toFixed(1)}L${(x+w/2).toFixed(1)} ${(q(x+w/2)+a).toFixed(1)}Z`})}" fill="${f}"/>`;
const dientes=(k,m)=>`<path d="${P(m,i=>{const a0=(8+i*164/m)*R,a1=(8+(i+1)*164/m)*R,am=(a0+a1)/2,q=(z,r)=>(50*r*Math.cos(z)).toFixed(1)+' '+(3+(25.500*Math.sin(z)-11*Math.pow(Math.abs(Math.cos(z)),2.500))*r).toFixed(1);return`M${q(a0,k)}L${q(am,k+.085)}L${q(a1,k)}Z`})}" fill="${p}"/>`;
const copa='M-25 0C-26 -14 -24 -30 -17 -36C-11 -40 -5 -36 0 -35C5 -36 11 -40 17 -36C24 -30 26 -14 25 0C14 7 -14 7 -25 0Z';
return`<g transform="translate(292 86) scale(.94)">${[[1,c],[.955,p],[.89,c],[.845,p],[.79,c]].map(q=>an(...q)).join('')}${dientes(.665,20)}${[[.655,p],[.6,c],[.555,p],[.49,c],[.445,p],[.38,c],[.335,p]].map(q=>an(...q)).join('')}
<clipPath id="${id}s"><path d="${copa}"/></clipPath><g clip-path="url(#${id}s)"><rect x="-30" y="-42" width="60" height="54" fill="${p}"/>${franja(-38,1.5,c)}${franja(-34,1.500,c)}${franja(-30,6,c)}${pintas(-27,2.100,11,p)}${franja(-21.500,1.500,c)}${franja(-17.500,9.500,c)}${pintas(-12.800,3.800,8,p)}${pintas(-12.800,1.600,8,c)}${franja(-5.500,1.500,c)}${franja(-1.800,1.500,c)}</g><path d="${copa}" stroke="${c}" stroke-width="1.3"/><path d="M0 -35C-3 -29 -3 -24 -1 -19" stroke="${c}" stroke-width=".9"/></g>`},
};
export const sombrero=(c,p)=>motivo.sombrero('sv',c,p);
/** Una sola tinta, marco doble, medallon y la bandera en el hilo. */
export const billete=(cual='sombrero',valor='$95.000',{x=24}={})=>{const id='bi',c='#14512f',p='#edf3dc',t='#0b331d';
return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" class="bil" aria-hidden="true"><rect width="${W}" height="${H}" fill="${p}"/><g fill="none">${ondas(15,5,30,'#4c8d5e',.45,.3)}${roseta(112,98,64,12,9,'#3f8a57',.5,.3)}
<rect x="6" y="6" width="${W-12}" height="${H-12}" stroke="${c}" stroke-width="2.2"/><rect x="10" y="10" width="${W-20}" height="${H-20}" stroke="${c}" stroke-width=".6"/>
${tricolor(206)}<ellipse cx="292" cy="80" rx="55" ry="63" fill="${p}" stroke="${c}" stroke-width=".7"/><ellipse cx="292" cy="80" rx="52" ry="60" fill="#dfeacb" stroke="${c}" stroke-width="1.8"/>${motivo[cual](id,c,'#f6f8e8')}
<path d="M240 137H344L338 146.500L344 156H240L246 146.500Z" fill="${c}"/></g>${T(292,150.3,10.5,'COLOMBIA',p,`${S} text-anchor="middle" letter-spacing="1.8"`)}
${T(x,37,17.5,'Efectivo',t,`${F} font-weight="700"`)}${T(x,56,14,'Lo que llevas encima',t,`${F} font-weight="500"`)}${T(x,85,15,'Tienes',t,`${F} font-weight="500"`)}${T(x-1,125,38,valor,t,`${F} font-weight="800" letter-spacing="-1.2"`)}${T(x,149,8.5,'PESOS COLOMBIANOS',c,`${S} letter-spacing="1.2"`)}</svg>`};
/** Cerrado: la parte de arriba del mismo billete, del alto de las demas. */
export const orilla=(valor='$95.000')=>{const c='#14512f',p='#edf3dc',t='#0b331d';return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} 66" class="bil" aria-hidden="true"><rect width="${W}" height="66" fill="${p}"/><g fill="none">${ondas(15,5,30,'#4c8d5e',.45,.3)}<path d="M6 66V6H${W-6}V66" stroke="${c}" stroke-width="2.2"/><path d="M10 66V10H${W-10}V66" stroke="${c}" stroke-width=".6"/>${tricolor(206)}${roseta(36,36,17,9,6,c,.55,.9)}<circle cx="36" cy="36" r="11.500" fill="${c}"/></g>${T(36,42,17,'$',p,`${S} text-anchor="middle"`)}${T(62,32,17,'Efectivo',t,`${F} font-weight="600"`)}${T(62,51,14,'Lo que llevas encima',t,`${F} font-weight="500"`)}${T(343,42,19,valor,t,`${F} font-weight="600" text-anchor="end"`)}</svg>`};
