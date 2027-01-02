import fs from 'fs';
const J=JSON.parse(fs.readFileSync('/tmp/w/tj.json'));const S=2.4;
const dec=u=>decodeURIComponent(u.replace('data:image/svg+xml,',''));
// Nuestro billete sin margen blanco, doblez ni hilo, con la luz de las tarjetas.
const limpio=(u,k)=>{let t=dec(u).replace(/<svg[^>]*>/,'').replace('</svg>','');t=t.replace(/<rect[^>]*fill="url\(#boh[^>]*>/g,'').replace(/<rect[^>]*fill="url\(#bod[^>]*>/g,'');return t.replace(/id="(\w+)"/g,`id="$1_${k}"`).replace(/url\(#(\w+)\)/g,`url(#$1_${k})`)};
const B='M0 22Q0 0 22 0H64C86 0 88 13 106 13S126 0 148 0H190Q212 0 212 22V';
const cuero=(id,c,f=.9)=>`<filter id="${id}" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feTurbulence type="turbulence" baseFrequency="${f*.62}" numOctaves="3" seed="7" result="r"/><feColorMatrix in="r" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .9 .9 0 0 0" result="h"/><feGaussianBlur in="h" stdDeviation=".35" result="hb"/><feDiffuseLighting in="hb" surfaceScale=".62" diffuseConstant="1.12" lighting-color="${c}" result="l"><feDistantLight azimuth="235" elevation="58"/></feDiffuseLighting><feComposite in="l" in2="SourceAlpha" operator="in"/></filter>`;
const luz=`<radialGradient id="lz" cx=".1" cy="-.08" r="1.15"><stop stop-color="#fff" stop-opacity=".3"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></radialGradient><linearGradient id="so" x1=".2" x2=".75" y2="1"><stop offset=".25" stop-opacity="0"/><stop offset="1" stop-opacity=".5"/></linearGradient>`;
// El surco: una sombra arriba y una luz debajo, del mismo cuero.
const surco=(d)=>`<path d="${d}" fill="none" stroke="#000" stroke-opacity=".42" stroke-width="1.5"/><path d="${d}" transform="translate(.7 1.2)" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width=".9"/>`;
const bolsillo=(y,h,c)=>{const d=B+(h-22)+`Q212 ${h} 190 ${h}H22Q0 ${h} 0 ${h-22}Z`,u=`M9 30Q9 9 27 9H62C82 9 86 22 106 22S130 9 150 9H185Q203 9 203 30V${h-28}Q203 ${h-9} 184 ${h-9}H28Q9 ${h-9} 9 ${h-28}Z`;
 return `<g transform="translate(0 ${y})"><path d="${d}" transform="translate(0 -2)" fill="#000" opacity=".5" filter="url(#bl)"/><path d="${d}" fill="${c}" filter="url(#cu)"/><path d="${d}" fill="url(#lz)"/><path d="${d}" fill="url(#so)"/>${surco(u)}<path d="M.6 24Q.6 .6 22 .6H64C86 .6 88 13.600 106 13.600S126 .6 148 .6H190Q211.400 .6 211.400 24" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="1.1"/></g>`};
const nota=(k,y,r,w=204)=>`<g transform="translate(${(212-w)/2} ${y}) rotate(${r} ${w/2} ${w*.235})"><g filter="url(#sn)"><g clip-path="url(#nc)" transform="scale(${w/343})"><g transform="translate(-9 -9)">${limpio(J.nota[k],k)}</g><rect width="343" height="154" fill="url(#ln)"/></g></g></g>`;
const comun=`<clipPath id="nc"><rect width="343" height="154" rx="9"/></clipPath><linearGradient id="ln" x2=".9" y2="1"><stop stop-color="#fff" stop-opacity=".2"/><stop offset=".4" stop-color="#1a1408" stop-opacity=".04"/><stop offset="1" stop-color="#1a1408" stop-opacity=".26"/></linearGradient><filter id="sn" x="-.1" y="-.2" width="1.2" height="1.4"><feDropShadow dx="0" dy="1" stdDeviation="1.6" flood-color="#0a0502" flood-opacity=".5"/></filter><filter id="bl" x="-.1" y="-.1" width="1.2" height="1.2"><feGaussianBlur stdDeviation="3"/></filter>`;
const pieza=(t,c)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${212*S}" height="${296*S}" viewBox="0 0 212 296"><defs>${comun}${luz}${cuero('cu',c)}</defs>${t}</svg>`;
const PL='<linearGradient id="pl" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".33" stop-color="#d5dade"/><stop offset=".66" stop-color="#f6f8f9"/><stop offset="1" stop-color="#aeb6bc"/></linearGradient>';
const tres=(y,d,e)=>nota(1,y,1.6,198*e)+nota(0,y+d,-1.300,200*e)+nota(2,y+2*d,.4,204*e);
const fondo=c=>`<rect width="212" height="296" rx="22" fill="${c}" filter="url(#cu)"/><rect width="212" height="296" rx="22" fill="#000" opacity=".42"/><rect x=".6" y=".6" width="210.800" height="294.800" rx="21.400" fill="none" stroke="#fff" stroke-opacity=".22"/>`;
const V={
 a:pieza(tres(3,15,1)+bolsillo(112,184,'#a5683f'),'#a5683f'),
 b:pieza(fondo()+tres(17,16,.955)+bolsillo(124,172,'#a5683f'),'#a5683f'),
 c:pieza(fondo()+tres(17,16,.955)+bolsillo(124,172,'#2f6f55'),'#2c7a5a')};
const rv=dec(J.bi[4].rev).replace(/<svg[^>]*>/,'<svg xmlns="http://www.w3.org/2000/svg" width="648" height="368" viewBox="17 16.500 290 151" preserveAspectRatio="none">').replace('</svg>',`<defs>${comun}</defs><rect width="324" height="184" fill="url(#ln)" opacity=".7"/></svg>`);
V.fondo=pieza(fondo(),'#a5683f');V.notas=pieza(tres(17,16,.955),'#a5683f');V.bolsillo=pieza(bolsillo(124,172,'#a5683f'),'#a5683f');V.rev=rv;
V.mini=`<svg xmlns="http://www.w3.org/2000/svg" width="343" height="154" viewBox="0 0 343 154"><defs>${comun}</defs><g clip-path="url(#nc)"><g transform="translate(-9 -9)">${limpio(J.nota[2],9)}</g></g></svg>`;
/*fin*/
import {suelto} from './main/billetes.mjs';
J.n4=[1,3,2,4].map(k=>'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 361 172">${suelto(k,'m'+k)}</svg>`));
const nota4=(i,y,r,w)=>`<g transform="translate(${(212-w)/2} ${y}) rotate(${r} ${w/2} ${w*.235})"><g filter="url(#sn)"><g clip-path="url(#nc)" transform="scale(${w/343})"><g transform="translate(-9 -9)">${limpio(J.n4[i],'q'+i)}</g><rect width="343" height="154" fill="url(#ln)"/></g></g></g>`;
const cuatro=(y,d)=>nota4(0,y,-1.600,192)+nota4(1,y+d,1.500,196)+nota4(2,y+2*d,-1.100,200)+nota4(3,y+3*d,.4,203);
const atras=y=>`<g transform="translate(0 ${y})"><rect width="212" height="${296-y}" rx="22" fill="#a5683f" filter="url(#cu)"/><rect width="212" height="${296-y}" rx="22" fill="#000" opacity=".42"/><rect x=".6" y=".6" width="210.800" height="${294.8-y}" rx="21.400" fill="none" stroke="#fff" stroke-opacity=".22"/></g>`;
const P=bolsillo(160,136,'#a5683f');
const W={
 mas:[fondo('#a5683f'),cuatro(16,24),P],
 bajo:[atras(66),tres(16,26,.955),bolsillo(148,148,'#a5683f')],
 dos:[atras(62),cuatro(14,25),P]};
const O={};for(const k in W)O[k]=W[k].map(t=>pieza(t,'#a5683f'));
fs.writeFileSync('/tmp/w/ef10.json',JSON.stringify(O));
