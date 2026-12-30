import {createRequire} from 'node:module';const {chromium}=createRequire('/home/user/Finko/')('playwright');
import {estadoBase,sembrar} from '/home/user/Finko/tests/e2e/helpers/estado.js';
const cta=(nombre,saldo,i)=>({id:'c'+i,nombre,banco:nombre,tipo:'Ahorros',saldo,activa:true});
const b=await chromium.launch();const F=['Almuerzo 18 mil con Nequi','Almuerzo 18 mil','me fue bien hoy'];
for(const [i,fr] of F.entries()){const x=await b.newContext({viewport:{width:393,height:787}});const q=await x.newPage();q.setDefaultTimeout(8000);await x.route(u=>!/localhost/.test(u.host),r=>r.abort());
await q.addInitScript(fr=>{localStorage.setItem('fk_theme','light');class R{start(){setTimeout(()=>this.onstart?.(),5);if(!window.__ya){window.__ya=1;setTimeout(()=>{const r=[{transcript:fr,confidence:1}];r.isFinal=true;const l=[r];const e={results:l,resultIndex:0};this.onresult?.(e);this.dispatch?.('result',e)},100)}}stop(){setTimeout(()=>this.onend?.(),5)}abort(){this.stop()}addEventListener(t,f){this['on'+t]=f}}window.SpeechRecognition=window.webkitSpeechRecognition=R},fr);
await sembrar(q,estadoBase({perfil:{nombre:'Laura'},config:{nivel:'principiante'},cuentas:[['Bancolombia',1e6],['Nequi',2e5],['Efectivo',8e4]].map(([n,s],i)=>cta(n,s,i))}));
await q.goto('http://localhost:8081/');await q.waitForTimeout(700);const s=n=>q.screenshot({path:`voz-${i}-${n}.png`});
await q.click('.nav-item--registrar');await q.waitForTimeout(400);await q.click('[data-es="gasto"]');await q.waitForTimeout(400);await q.click('[data-action="apunte-hablar"]');await q.waitForTimeout(400);await s(0);
await q.click('#mano-pie button');await q.waitForTimeout(600);await s(1);await q.click('#mano-pie button');await q.waitForTimeout(900);await s(2);console.log(fr,'|',(await q.innerText('#modal-mano')).replace(/\s+/g,' ').slice(0,500));await x.close()}
await b.close();
