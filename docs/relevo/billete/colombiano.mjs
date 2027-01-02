// El sombrero vueltiao del billete de $20.000 a $49.999 (billetes.mjs). Dibujo propio, no copia ninguno real.
const P=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const R=Math.PI/180;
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
