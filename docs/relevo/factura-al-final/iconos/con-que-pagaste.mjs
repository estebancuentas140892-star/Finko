// Muestra de la 7.6. Antes: servidor en 8081, casas.py a /tmp/t/casas.json y efectivo.py a /tmp/t/ef.json. Sin color de fondo: usar solo la parte .lg de css.
import { createRequire } from 'module';import {readFileSync} from 'fs';
const {chromium}=createRequire('/home/user/Finko/')('playwright');
const {tonosDeMarca}=await import('/home/user/Finko/modules/infra/tonos.js');
const {estadoBase,sembrar}=await import('/home/user/Finko/tests/e2e/helpers/estado.js');
const EF=JSON.parse(readFileSync('/tmp/t/ef.json'));
const T={Bancolombia:['#ffd400',20,26],Davivienda:['#b3202a',24,34],Daviplata:['#ff5fa2',20,28],Nequi:['#5a1a70',20,26],Efectivo:['#159447',20,26],Nubank:['#6c05b0',20,26]};
const css=Object.entries(T).map(([n,[k,a,b]])=>`.mano .preg-lista>button[data-n="${n}"]{background:linear-gradient(color-mix(in srgb,${k} ${a}%,transparent),color-mix(in srgb,${k} ${b}%,transparent)),var(--fk-metal-plata)!important}`).join('')+`.lg{flex:none;width:clamp(46px,7.4dvh,60px);height:clamp(46px,7.4dvh,60px);overflow:visible}.preg-lista--dos .lg{width:min(42px,11vw);height:min(42px,11vw)}.preg-lista--dos>button{gap:6px!important}`;
const M={Bancolombia:'#ffd400',Davivienda:'#d30f1a',Daviplata:'#f5001a',Nequi:'#4a1457',Efectivo:'#159447',Nubank:'#6c05b0'};
const mz=(h,p)=>'#'+[1,3,5].map(i=>Math.round(p>=0?parseInt(h.slice(i,i+2),16)*(1-p)+255*p:parseInt(h.slice(i,i+2),16)*(1+p)).toString(16).padStart(2,'0')).join('');
const tono=h=>[mz(h,.42),mz(h,.05),mz(h,-.32),mz(h,.12),mz(h,-.32),mz(h,-.6)];
const data={CA:JSON.parse(readFileSync('/tmp/t/casas.json')),EF,G:Object.fromEntries(Object.entries(M).map(([k,h])=>[k,tono(k==='Bancolombia'?'#ffcc00':h)])),N:tono('#2a261d')};
const poner=([d,modo,ef])=>{document.querySelectorAll('.preg-lista>button').forEach((b,ix)=>{const n=b.querySelector('span:last-child').firstChild.textContent;b.dataset.n=n;const av=b.querySelector('.bank-avatar');if(!av)return;
 const sb=document.querySelector(av.querySelector('use').getAttribute('href'));const g=d.G[n],id='z'+ix;
 const gr=(i,c)=>`<linearGradient id="${i}" gradientUnits="userSpaceOnUse" x1="4" y1="1" x2="19" y2="23">${[0,.3,.55,.75,1].map((o,k)=>`<stop offset="${o}" stop-color="${c[k]}"/>`).join('')}</linearGradient>`;
 const blanco=['#ffffff','#fbfdfc','#cfd6d3','#ffffff','#c3cbc7'];
 let ps=[...sb.querySelectorAll('path')].map(p=>({d:p.getAttribute('d'),f:p.getAttribute('fill')}));
 const canto=(c,q=1)=>`filter:drop-shadow(0 ${.5*q}px 0 ${c}) drop-shadow(0 ${.5*q}px 0 ${c}) drop-shadow(0 ${2.6*q}px ${2*q}px rgb(0 0 0/.36))`;
 let s;
 if(modo==='sin'){
  const cuerpo={Bancolombia:d.N}[n]||g;let c;
  if(n==='Efectivo')c=`<path fill="url(#${id})" fill-rule="evenodd" d="${d.EF[ef]}"/>`;
  else if(n==='Davivienda'||n==='Daviplata')c=`<path fill="url(#${id})" fill-rule="evenodd" d="${d.CA[n]}"/>`;
  else c=ps.map(p=>`<path fill="${p.f==='#fe0086'?'#fe0086':`url(#${id})`}" d="${p.d}"/>`).join('');
  const bb={Bancolombia:'4.6 4.4 14.8 14.8',Nequi:'2.600 2.600 18.800 18.800',Davivienda:'2.600 2.600 18.800 18.800',Daviplata:'2.300 2.300 19.400 19.400',Nubank:'1.4 1.4 21.2 21.2',Efectivo:'0 0 24 24'}[n];
  s=`<svg class="lg" viewBox="${bb}" style="${canto(cuerpo[5],1.3)}"><defs>${gr(id,cuerpo)}${gr('w'+id,blanco)}</defs>${c}</svg>`;
 }else{
  const osc=n==='Bancolombia'?d.N:blanco;
  const dib=n==='Efectivo'?`<g transform="translate(4.200 4) scale(.65)"><path fill="url(#w${id})" fill-rule="evenodd" d="${d.EF[ef]}"/></g>`:`<g transform="translate(12 12) scale(${n==='Bancolombia'||n==='Nequi'?.92:.86}) translate(-12 -12)">${ps.map(p=>`<path fill="${p.f==='#fe0086'?'#fe0086':`url(#w${id})`}" ${n==='Davivienda'?'stroke="#fff" stroke-width=".6"':n==='Daviplata'?'stroke="#fff" stroke-width=".2"':''} d="${p.d}"/>`).join('')}</g>`;
  s=`<svg class="lg" viewBox="0 0 24 24" style="${canto(g[5],1.3)}"><defs>${gr(id,g)}${gr('w'+id,osc)}</defs><rect x=".6" y=".6" width="22.800" height="22.8" rx="6.6" fill="url(#${id})"/><g style="filter:drop-shadow(0 .5px 0 ${n==='Bancolombia'?'#8a6a00':g[5]}) drop-shadow(0 .8px .5px rgb(0 0 0/.35))">${dib}</g></svg>`;}
 av.outerHTML=s;})};
const tarjeta={id:'t',tipo:'deuda-entidad',descripcion:'Nubank',categoria:'Tarjeta de crédito',saldoTotal:900000,cuotaMensual:100000,cupoTotal:3000000,tasaEA:0,diaPago:20,activo:true,fechaCreacion:'2026-11-01'};
const cta=(nombre,saldo,i)=>({id:'c'+i,nombre,banco:nombre,tipo:'Ahorros',saldo,activa:true});
const C={a:[['Bancolombia',1e6],['Nequi',2e5],['Efectivo',8e4]],b:[['Davivienda',3e5],['Daviplata',45e4],['Efectivo',8e4]],c:[['Bancolombia',1e6],['Nequi',2e5],['Davivienda',3e5],['Daviplata',12345678901],['Efectivo',8e4]]};
const b=await chromium.launch();const J=[];
for(const [t,c,W,H] of [['light','a',393,787],['light','b',393,787],['dark','b',393,787],['light','c',320,640],['dark','a',393,787]])J.push([t,c,W,H]);
await Promise.all([0,1,2].map(async()=>{let j;while(j=J.shift()){const [tema,c,W,H]=j;const x=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:2});const q=await x.newPage();q.setDefaultTimeout(9000);await q.clock.setFixedTime(new Date('2026-12-22T10:00:00'));await q.addInitScript(t=>localStorage.setItem('fk_theme',t),tema);
await sembrar(q,estadoBase({perfil:{nombre:'Laura'},config:{nivel:'principiante'},cuentas:C[c].map(([n,s],i)=>cta(n,s,i)),compromisos:c==='a'?[]:[tarjeta]}));await q.goto('http://localhost:8081/');await q.waitForTimeout(900);await q.addStyleTag({content:css});
try{await q.click('.nav-item--registrar');await q.click('.ent [data-tipo="gasto"]');await q.waitForTimeout(500);await q.click('.ent [data-action="apunte-escribir"]');await q.waitForTimeout(500);await q.click('.preg-panel [data-valor="Restaurantes"]');await q.waitForTimeout(500);await q.click('.preg-opciones [data-valor="gusto"]');await q.waitForTimeout(500);
for(const t of ['5','0','000'])await q.click(`#mano-teclas [data-tecla="${t}"]`);await q.click('#mano-pie button');await q.waitForTimeout(900);
const html=await q.evaluate(()=>document.querySelector('.preg-lista').innerHTML);
for(const [m,ef] of (c==='a'?[['sin','vueltiao'],['sin','bolsillo'],['sin','fajo'],['sin','monedas']]:[['sin','vueltiao']])){await q.evaluate(h=>{document.querySelector('.preg-lista').innerHTML=h},html);await q.evaluate(poner,[data,m,ef]);await q.waitForTimeout(150);await q.screenshot({path:`/tmp/t/lg-${m}-${ef}-${tema}-${c}.png`})}}catch(e){console.log(j,e.message.slice(0,300))}await x.close()}}));await b.close();
