// La mano de Tino que aprieta con tres dedos (Astrid, 2026-12-29). Muestra, falta que escoja: mano-tres-dedos.jpg.
// svg('b', o): 'p' suma el hundido y 'e' las rayitas de esfuerzo. La mano sola pasa por scripts/tino-luz.py.
const B='#42180f',F='#944d24',S='#74371a',L='#b0622f';
// dedo: nudillo k, articulacion j, yema t. La yema se aplasta al apretar.
const dedo=(k,j,t,w,r)=>{const g=(c,o)=>`<path d="M${k}L${j}L${t}" fill="none" stroke="${c}" stroke-width="${w+o*2}" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${j[0]}" cy="${j[1]}" r="${w*.53+o}" fill="${c}"/><ellipse cx="${t[0]}" cy="${t[1]+w*.12}" rx="${w*.57+o}" ry="${w*.46+o}" transform="rotate(${r} ${t[0]} ${t[1]})" fill="${c}"/>`;return [g(B,36),g(F,0),`<path d="M${j[0]-w*.3} ${j[1]+w*.12}q${w*.3} ${w*.2} ${w*.6} 0" fill="none" stroke="${B}" stroke-width="0"/>`]};
const mano=(p)=>{const D=p.d.map(a=>dedo(...a)),T=dedo(...p.th);
 return `${T[0]}${T[1]}${p.orden.map(i=>D[i][0]+D[i][1]+D[i][2]).join('')}<path d="${p.dorso}" fill="${B}" stroke="${B}" stroke-width="72" stroke-linejoin="round"/>${p.orden.map(i=>`<path d="M${p.d[i][0]}L${p.d[i][1]}" stroke="${F}" stroke-width="${p.d[i][3]}" stroke-linecap="butt" fill="none"/>`).join('')}<path d="${p.dorso}" fill="${F}"/><path d="${p.sombra}" fill="${S}"/>${p.lin}`};
const m={
 b:mano({d:[[[430,350],[282,470],[262,690],134,6],[[552,370],[452,512],[436,762],142,3],[[676,370],[632,508],[610,706],132,-3]],orden:[0,2,1],th:[[780,330],[838,420],[812,520],100,8],
  dorso:'M372 372C376 262 480 206 600 176C650 160 676 120 706 76C736 40 896 116 908 166C900 220 886 262 862 312C838 384 772 424 690 412C600 396 452 428 372 372Z',
  sombra:'M908 166C900 220 886 262 862 312C838 384 772 424 706 412C790 360 834 250 842 114C880 128 906 148 908 166Z',
  lin:`<path d="M464 392L424 490M610 404L580 506" stroke="${B}" stroke-width="30" stroke-linecap="round"/>`}),
};
module.exports=m;
const presion=`<ellipse cx="438" cy="800" rx="372" ry="122" fill="#fff6d8" opacity=".55"/><ellipse cx="438" cy="786" rx="352" ry="108" fill="#4a3508" opacity=".5"/><ellipse cx="438" cy="808" rx="300" ry="80" fill="#4a3508" opacity=".35"/>`;
const es=`<g stroke="${B}" stroke-width="34" stroke-linecap="round" fill="none"><path d="M112 610L52 548M72 706L0 690M818 730L892 726"/></g>`;
module.exports.svg=(k,o='')=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-40 -20 1000 1000">${o.includes('p')?presion:''}${m[k]}${o.includes('e')?es:''}</svg>`;
