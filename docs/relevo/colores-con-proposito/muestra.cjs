const { chromium } = require('playwright'); const fs = require('fs');
const reg = fs.readFileSync('/tmp/reg.html','utf8');
const sym = id => reg.match(new RegExp(`<symbol id="${id}"[\\s\\S]*?</symbol>`))[0];
const G = { // claro [1,2,3], oscuro [1,2,3]
  coral:[['#de8b7e','#cc4f3b','#941f0d'],['#ffc9bf','#f08a78','#d9604c']],
  ocre:[['#eec768','#a87205','#754e02'],['#ffe9ae','#e8bd55','#c1902a']],
  celeste:[['#7cc0e4','#1f7fb0','#0b557c'],['#d3f0ff','#83c9ee','#4c9dca']],
  pizarra:[['#8c9ba9','#51677c','#2b3e52'],['#eef3f7','#b9c7d4','#8c9dad']] };
const nube = `<symbol id="m-nube" viewBox="0 0 24 24"><path fill-rule="evenodd" d="M6.6 19.6a5.1 5.1 0 0 1-.7-10.15A6.6 6.6 0 0 1 18.5 8.9a5.4 5.4 0 0 1-.6 10.7ZM12 9.2 8.3 13.1h2.4v3.7h2.6v-3.7h2.4Z"/></symbol>`;
const hoja = `<symbol id="m-hoja" viewBox="0 0 24 24"><path fill-rule="evenodd" d="M6.6 2h8.2l4.7 4.7v13A2.3 2.3 0 0 1 17.2 22H6.8a2.3 2.3 0 0 1-2.3-2.3V4.1A2.1 2.1 0 0 1 6.6 2ZM8 9.2v1.9h8V9.2Zm0 3.7v1.9h8v-1.9Zm0 3.7v1.9h5v-1.9Z"/></symbol>`;
const IC = [['m-hoja','pizarra'],['m-nube','celeste'],['i-anota-documento','ocre'],['i-anota-hablar','coral']];
const base = `
.acepta .acepta__cambios{gap:0;padding:6px 0;border-radius:7px;background:var(--fila)}
.acepta .acepta__cambios li{display:grid;grid-template-columns:38px 1fr;align-items:center;gap:13px;min-height:60px;padding:6px 16px;color:var(--tinta);text-wrap:balance}
.acepta .acepta__cambios li::before{display:none}
.acepta .acepta__cambios svg{width:36px;height:36px;overflow:visible;filter:drop-shadow(0 1px 0 rgba(0,0,0,.4)) drop-shadow(0 3px 2px rgba(0,0,0,.25))}
body:not(.kid) #form-aceptacion-legal > .acepta__cabeza.acepta__cabeza{margin:0 0 -2px;border-radius:24px 24px 7px 7px}
.acepta{--fila:#262d34;--tinta:#f3f7f5}
.light-theme .acepta{--fila:#f3f8f3;--tinta:#17201d}`;
const E = { hoy:'', 
 uno: base,
 dos: base+`
 body:not(.kid) #form-aceptacion-legal > .acepta__cabeza.acepta__cabeza{background:radial-gradient(50% 90% at 82% 0,rgba(255,255,255,.18),transparent),linear-gradient(180deg,#35547a,#223b5a)}
 .acepta .acepta__cambios{border-radius:7px}
 .acepta{--fila:#1b2c43}
 .light-theme .acepta{--fila:#e4eef7}`,
 tres: base+`
 .acepta .acepta__cambios{padding:0;overflow:hidden}.acepta .acepta__cambios li{color:#fff;background:var(--fila)}
 .acepta .acepta__cambios li:nth-child(1){--fila:linear-gradient(165deg,#4b5d70,#36475a)}
 .acepta .acepta__cambios li:nth-child(2){--fila:linear-gradient(165deg,#1d5f86,#124766)}
 .acepta .acepta__cambios li:nth-child(3){--fila:linear-gradient(165deg,#76540f,#583d06)}
 .acepta .acepta__cambios li:nth-child(4){--fila:linear-gradient(165deg,#8a3a2c,#6a2519)}` };
(async()=>{ const b=await chromium.launch(); const only=process.argv.slice(2);
for (const [tema,ti] of [['light',0],['dark',1]]) { const [w,h]=(process.env.VP||'393x873').split('x').map(Number);
 const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,isMobile:true,hasTouch:true,colorScheme:tema,serviceWorkers:'block'});
 await c.addInitScript(t=>localStorage.setItem('fk_theme',t),tema); const p=await c.newPage(); p.setDefaultTimeout(15000);
 await p.goto('http://localhost:8123/'); await p.locator('#onboarding-nombre').fill('Laura'); await p.locator('#onboarding .pu-casilla__marca').click();
 await p.locator('#form-onboarding [type="submit"]').click(); await p.locator('#form-lugares').waitFor();
 await p.locator('#onboarding [data-action="onboarding-despues"]').first().click(); await p.locator('#hero-lugares').waitFor(); await p.waitForTimeout(700);
 await p.evaluate(()=>{const s=JSON.parse(localStorage.fk_v1);s.config.legalAceptado.version='v0';localStorage.fk_v1=JSON.stringify(s)});
 await p.goto('about:blank'); await p.goto('http://localhost:8123/'); await p.locator('#aceptacion-legal[data-open]').waitFor(); await p.waitForTimeout(900);
 for (const [n,css] of Object.entries(E)) { if(only.length&&!only.includes(n)) continue;
  await p.evaluate(([css,n,svg,IC,G,ti])=>{ document.getElementById('mock-css')?.remove(); document.getElementById('mock-svg')?.remove(); document.querySelectorAll('.acepta__cambios svg').forEach(x=>x.remove());
   if(n==='hoy')return; const oscuro=ti||n==='tres'; const s=document.createElement('style'); s.id='mock-css'; s.textContent=css; document.head.append(s);
   const d=document.createElement('div'); d.id='mock-svg'; d.style.cssText='position:absolute;width:0;height:0;overflow:hidden';
   d.innerHTML='<svg width="0" height="0"><defs>'+Object.entries(G).map(([k,v])=>{const[a,m,z]=v[oscuro?1:0];return `<linearGradient id="g-${k}" gradientUnits="userSpaceOnUse" x1="4" y1="1" x2="19" y2="23"><stop offset="0" stop-color="${a}"/><stop offset=".45" stop-color="${m}"/><stop offset=".6" stop-color="${a}"/><stop offset="1" stop-color="${z}"/></linearGradient>`}).join('')+'</defs>'+svg+'</svg>'; document.body.append(d);
   document.querySelectorAll('.acepta__cambios li').forEach((li,i)=>{const t=li.textContent; li.innerHTML=`<svg viewBox="0 0 24 24" style="fill:url(#g-${IC[i][1]})"><use href="#${IC[i][0]}"/></svg><span>${t}</span>`});
  },[css,n,nube+hoja+sym('i-anota-documento')+sym('i-anota-hablar'),IC,G,ti]);
  await p.waitForTimeout(250); 
  const m=await p.evaluate(()=>{const e=document.querySelector('#aceptacion-legal .modal__body');return [e.scrollHeight,e.clientHeight,document.documentElement.scrollWidth]}); console.log(n,tema,m);
  await p.screenshot({path:`/tmp/mock/${n}-${ti?'oscuro':'claro'}${process.env.VP?'-'+w:''}.png`}); }
 await c.close(); }
 // hoja
 if(!process.env.VP&&!only.length){ const L={hoy:'Hoy, por publicar',uno:'1. Color en los dibujos (recomendada)',dos:'2. Azul noche',tres:'3. Un color para cada cambio'};
  for (const [f,ks] of [['opciones',['uno','dos','tres']],['hoy',['hoy']]]) {
  const img=x=>'data:image/png;base64,'+fs.readFileSync(`/tmp/mock/${x}.png`).toString('base64');
  const pg=await b.newPage({viewport:{width:ks.length*410+20,height:1100},deviceScaleFactor:1.6});
  await pg.setContent(`<body style="margin:0;padding:18px 10px;background:#e9ece6;font:700 19px Onest,sans-serif;color:#17201d"><div style="display:grid;grid-template-columns:repeat(${ks.length},1fr);gap:16px 14px">${ks.map(k=>`<div>${L[k]}</div>`).join('')}${['claro','oscuro'].map(t=>ks.map(k=>`<div style="height:560px;overflow:hidden;border-radius:22px;position:relative"><img src="${img(k+'-'+t)}" style="width:100%;position:absolute;bottom:0"></div>`).join('')).join('')}</div>`); await pg.waitForTimeout(400);
  await pg.screenshot({path:`/tmp/mock/${f}.jpg`,type:'jpeg',quality:88,fullPage:true}); } }
 await b.close(); })();
