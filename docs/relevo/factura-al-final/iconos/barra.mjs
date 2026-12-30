// La barra de abajo con el icono nuevo de Gastos. Uso: node barra.mjs
import { createRequire } from 'module';const {chromium}=createRequire('/home/user/Finko/')('playwright');const {IC}=await import('./anotar-ideas.mjs');
const {estadoBase,sembrar}=await import('/home/user/Finko/tests/e2e/helpers/estado.js');
const b=await chromium.launch();
await Promise.all(['light','dark'].map(async t=>{const x=await b.newContext({viewport:{width:393,height:787},deviceScaleFactor:2}),q=await x.newPage();await x.route(u=>!/localhost/.test(u.host),r=>r.abort());await q.addInitScript(t=>localStorage.setItem('fk_theme',t),t);
await sembrar(q,estadoBase({perfil:{nombre:'Laura'},config:{nivel:'principiante'},cuentas:[{id:'c1',nombre:'Nequi',banco:'Nequi',tipo:'Ahorros',saldo:200000,activa:true}]}));
for(const [n,h] of [['a','#dash'],['b','#gast']]){await q.goto('http://localhost:8081/'+h);await q.reload();await q.waitForTimeout(1000);
if(n==='a')await q.locator('.sidebar').screenshot({path:`/tmp/t/bar-hoy-${t}.png`});
await q.evaluate(d=>{const s=document.querySelector('.nav-item[data-section="gast"] svg');s.innerHTML=`<mask id="mb" maskUnits="userSpaceOnUse" x="-2" y="-2" width="40" height="40"><g transform="scale(.531)">${d}</g></mask><path class="nav-item__trazo" d="M-2-2h38v38H-2z" mask="url(#mb)"/>`},IC.gaste.ideas[5][1]);await q.waitForTimeout(300);
await q.locator('.sidebar').screenshot({path:`/tmp/t/bar-${n}-${t}.png`})}await x.close()}));await b.close();
