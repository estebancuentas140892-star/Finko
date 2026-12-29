import {readFileSync} from 'fs';
export default src=>{const mz=(h,p)=>'#'+[1,3,5].map(i=>Math.round(p>=0?parseInt(h.slice(i,i+2),16)*(1-p)+255*p:parseInt(h.slice(i,i+2),16)*(1+p)).toString(16).padStart(2,'0')).join('');
const tono=h=>[mz(h,.42),mz(h,.05),mz(h,-.32),mz(h,.12),mz(h,-.32),mz(h,-.6)];
const LP=JSON.parse(readFileSync('/tmp/t/lp.json'));
const MAS=src.match(/const MAS='([^']+)'/)[1];
const a={OT:JSON.parse(readFileSync('/tmp/t/otro.json')),AZ:process.env.NUEVO,LP,MAS,O:tono('#c08a1e'),C:tono('#8f4e24'),B:tono('#bd5f35'),V:tono('#2d6ea6'),G:{nequi:tono('#4a1457'),daviplata:tono('#f5001a'),davivienda:tono('#d30f1a'),bancolombia:tono('#2a261d'),efectivo:tono('#159447')}};
const f=d=>document.querySelectorAll('.pu--lugares .pu-lugares>.pu-lugar').forEach((b,ix)=>{const n=b.dataset.lugar??'otro',av=b.querySelector('.bank-avatar');if(!av)return;const g=d.G[n]??d.V,id='z'+ix;
const gr=(i,c)=>`<linearGradient id="${i}" gradientUnits="userSpaceOnUse" x1="4" y1="1" x2="19" y2="23">${[0,.3,.55,.75,1].map((o,k)=>`<stop offset="${o}" stop-color="${c[k]}"/>`).join('')}</linearGradient>`;
const canto=c=>`filter:drop-shadow(0 .5px 0 ${c}) drop-shadow(0 .5px 0 ${c}) drop-shadow(0 2.4px 2px rgb(0 0 0/.3))`;
const capas=n==='otro'?d.OT[d.AZ]:d.LP[{davivienda:'Davivienda',daviplata:'Daviplata',efectivo:'billetera'}[n]];let c;
if(capas)c=capas.map(([k,t])=>`<g style="${canto(({o:d.O,c:d.C,b:d.B}[k]||g)[5])}"><path fill="url(#${'pv'.includes(k)?id:k+id})" fill-rule="evenodd" d="${t}"/></g>`).join('');
else{const sb=document.querySelector(av.querySelector('use').getAttribute('href'));c=`<g style="${canto(g[5])}">`+[...sb.querySelectorAll('path')].map(p=>{const r=p.getAttribute('fill')==='#fe0086'?'#fe0086':`url(#${id})`;return `<path fill="${r}" ${n==='nequi'?`stroke="${r}" stroke-width=".5" stroke-linejoin="round"`:''} d="${p.getAttribute('d')}"/>`}).join('')+'</g>'}
const bb={bancolombia:'4 3.9 16 16',nequi:'2.7 2.9 18.2 18.2',davivienda:'2.9 2.9 18.2 18.2',daviplata:'2.1 2.4 19.3 19.3',efectivo:'0 0 24 24',otro:d.AZ==='mas'?'-1 -1 26 26':'-.6 -.4 24.8 24.8'}[n];
av.outerHTML=`<svg class="lg" viewBox="${bb}" aria-hidden="true"><defs>${gr(id,g)}${gr('o'+id,d.O)}${gr('c'+id,d.C)}${gr('b'+id,d.B)}</defs>${c}</svg>`});
const css=`body:not(.kid) .pu--lugares .pu-lugares>.pu-lugar.pu-lugar{background:var(--plata)!important;box-shadow:var(--plata-b);color:var(--plata-t)!important;font-weight:var(--fk-font-semibold)}
.pu--lugares{--plata:linear-gradient(180deg,#fff,#f7faf8 50%,#d6e1db);--plata-t:#0d3327;--plata-b:inset 0 2px 0 #fff,inset 0 -3px 0 rgb(13 74 56/.2),0 0 6px rgb(13 60 44/.2),0 2px 3px rgb(13 60 44/.2),0 8px 14px -3px rgb(13 60 44/.36)}
body:not(.light-theme) .pu--lugares{--plata:radial-gradient(60% 90% at 85% 0,#fff,transparent),linear-gradient(165deg,#f1f5f4,#cdd6d3 50%,#9aa8a3);--plata-t:#1c2a26;--plata-b:inset 0 1.5px 0 #fff,inset 0 -3px 0 rgb(0 30 24/.3),0 5px 12px rgb(0 0 0/.35)}
.pu--lugares .lg{flex:none;width:min(62px,15.6vw,8.6dvh);height:min(62px,15.6vw,8.6dvh);overflow:visible}
.pu--lugares.pu--nombre .pu__salidas>.pu-despues,.pu--lugares .pu__salidas>.pu-despues{background:rgb(13 74 56/.09)!important;box-shadow:none!important;color:var(--fk-text-primary)!important;font-weight:var(--fk-font-semibold)!important}body:not(.light-theme) .pu--lugares .pu__salidas>.pu-despues{background:rgb(255 255 255/.07)!important}`;
return{css,f,a}}
