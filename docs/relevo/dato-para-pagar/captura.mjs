/* Saca las pantallas de la propuesta: node docs/relevo/dato-para-pagar/captura.mjs <carpeta> '[["nombre",1,"andres","con","light"]]'
   Cada una: nombre, opción, quién, paso, tema, ancho, alto, letra, nivel, detalle. */
import { chromium } from '@playwright/test';
import { levantarServidor } from '../../../scripts/capturas.mjs';
import { sembrar, estadoBase } from '../../../tests/e2e/helpers/estado.js';
const srv = await levantarServidor();
const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
const b={frecuencia:'Mensual',activo:true,fechaCreacion:'2026-12-01'};
const comp=[
 {id:'epm',tipo:'fijo',descripcion:'EPM',categoria:'Servicios públicos',monto:236400,diaPago:28,...b},
 {id:'claro',tipo:'fijo',descripcion:'Claro',categoria:'Celular',monto:62900,diaPago:29,...b},
 {id:'andres',tipo:'deuda-personal',descripcion:'Andrés',categoria:'Familiar',saldoTotal:800000,cuotaMensual:200000,tasa:0,diaPago:28,...b},
 {id:'jfk',tipo:'deuda-entidad',descripcion:'JFK',categoria:'Libre inversión',saldoTotal:6200000,cuotaMensual:410000,tasa:0.22,tasaUnidad:'EA',diaPago:29,...b}];
const out=process.argv[2]; const jobs=JSON.parse(process.argv[3]);
const res={};
const cola=[...jobs];await Promise.all(Array.from({length:4},async()=>{while(cola.length){
 const [n,op,q,paso,tema='light',w=393,h=852,letra=100,nivel='intermedio',dsf=2]=cola.shift();
 const c = await nav.newContext({viewport:{width:w,height:h},deviceScaleFactor:dsf,isMobile:true,hasTouch:true,locale:'es-CO',colorScheme:tema,serviceWorkers:'block'});
 const p = await c.newPage(); p.on('pageerror',e=>console.log('ERR',n,e.message));
 await c.addInitScript(t=>localStorage.setItem('fk_theme',t),tema);
 await p.clock.setFixedTime(new Date('2026-12-22T12:00:00'));
 await sembrar(p, estadoBase({config:{nombre:'Laura',nivel,tema},cuentas:[{id:'c1',nombre:'Nequi',banco:'Nequi',tipo:'Nequi',saldo:1420000,activa:true}],compromisos:comp}));
 await p.goto(srv.url+'/'+(['epm','claro'].includes(q)?'#fijos':'#deudas')); await p.waitForTimeout(700);
 if(letra>100) await p.addStyleTag({content:`html{font-size:${letra}%!important}`});
 await p.evaluate(i=>document.querySelector(`[data-action="compromiso-detalle"][data-id="${i}"],[data-action="fijo-ver"][data-id="${i}"],[data-action="deuda-ver"][data-id="${i}"]`).click(),q==='largo'?'andres':q);
 await p.waitForTimeout(700);
 if(op) await p.evaluate(async a=>(await import('/docs/relevo/dato-para-pagar/pantallas.js')).pintar(...a),[op,q,paso]);
 await p.waitForTimeout(450);
 if(h<600) await p.evaluate(()=>(document.querySelector('.dp')??document.querySelector('.dp2')).scrollIntoView({block:'center'}));
 await p.waitForTimeout(100);
 res[n]=await p.evaluate(()=>[...document.querySelectorAll('[data-ir]')].filter(e=>e.checkVisibility()).map(e=>{const r=e.getBoundingClientRect();return [e.dataset.ir,r.x,r.y,r.width,r.height].map(v=>typeof v==='number'?Math.round(v):v)}));
 await p.screenshot({path:`${out}/${n}.jpg`,type:'jpeg',quality:82});
 await c.close();
}}));
await nav.close(); srv.cerrar();
await (await import('node:fs/promises')).writeFile(`${out}/zonas.json`,JSON.stringify(res));
