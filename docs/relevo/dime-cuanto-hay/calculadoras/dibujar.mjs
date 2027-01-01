import {createRequire} from 'module'; const {chromium}=createRequire('/home/user/Finko/')('playwright');
const [,,salida,lista]=process.argv; const b=await chromium.launch();
const CSS=`
/* saludo junto a la pregunta, la flecha sola en su fila */
.X #form-lugares .pu-globo{margin-top:48px!important}
.X #form-lugares .pu-globo>b{height:auto!important;margin:0 12px!important;padding:0!important;font-size:min(1.25rem,5vw)!important}
.X #form-lugares .pu__titulo{margin-top:1px!important}
.X #form-lugares .pu__tino{margin-top:10px!important}
@media(max-height:600px){.X #form-lugares .pu-globo{margin-top:40px!important}}
.M{display:grid;width:100%;color:inherit;font-family:var(--fk-font-display)}
.M b,.M s,.M i,.M u{display:flex;align-items:center;justify-content:center;text-decoration:none;font-style:normal;font-weight:600;min-height:var(--f);font-size:min(33px,8.6vw);text-shadow:var(--fk-val-numero)}
.M b.z{font-size:min(25px,6.6vw)} .M b.c{font-size:min(44px,11vw);line-height:.5;padding-bottom:12px;box-sizing:border-box}
.M s{color:var(--fk-val-signo);font-size:min(33px,8.6vw);text-shadow:none} .M s svg{width:29px;height:29px;stroke-width:2.6}
.M i{font-size:min(18px,4.9vw);text-shadow:none}
.M u{grid-column:1/-1;gap:9px;min-height:var(--l);margin-top:10px;background:var(--fk-nom-seguir);box-shadow:var(--fk-val-listo-hondo);color:var(--fk-nom-seguir-letra);font-size:min(21px,5.6vw);font-weight:700;text-shadow:none}
.M u svg{width:20px;height:20px;stroke-width:3}
.M .del svg{width:33px;height:33px;stroke-width:2.1}
.M1{grid-template-columns:repeat(6,1fr)} .M1 b{grid-column:span 2} .M1 s{min-height:48px}
.M1 s svg{width:25px;height:25px} .M1 s{font-size:27px}
.M2{grid-template-columns:repeat(5,1fr)} .M2 .d{grid-column:span 2} .M2 i{color:inherit;font-size:min(20px,5.4vw)}
.M3{grid-template-columns:repeat(3,1fr)} .M3 u{grid-column:span 2} .M3 .k{min-height:var(--l);margin-top:10px;background:var(--fk-val-por);box-shadow:var(--fk-val-por-hondo)}
.M3 .k.on{background:var(--fk-val-casilla);box-shadow:var(--fk-val-casilla-honda)}
.M3 .g{grid-column:1/-1;display:grid;grid-template-columns:repeat(6,1fr)} .M3 .g>*{min-height:48px} .M3 .g s{font-size:27px} .M3 .g s svg{width:25px;height:25px}
`;
const ic=(p)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const DIV=`<s>${ic('<path d="M5 12h14"/><circle cx="12" cy="6.4" r=".8" fill="currentColor"/><circle cx="12" cy="17.6" r=".8" fill="currentColor"/>')}</s>`,POR=`<s>${ic('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>')}</s>`,MEN=`<s>${ic('<path d="M5 12h14"/>')}</s>`,MAS=`<s>${ic('<path d="M5 12h14M12 5v14"/>')}</s>`;
const DEL=ic('<path d="M21 5.5H9.2a2 2 0 0 0-1.5.7L3 12l4.7 5.8a2 2 0 0 0 1.5.7H21a1 1 0 0 0 1-1v-11a1 1 0 0 0-1-1z"/><path d="M12 9.5l5 5M17 9.5l-5 5"/>');
const OK=ic('<path d="M5 12.5l4.5 4.5L19 7.5"/>'); const B=n=>`<b>${n}</b>`;
const H={
 1:`<div class="M M1">${DIV}${POR}${MEN}${MAS}<s>%</s><s class="del">${DEL}</s>${[1,2,3,4,5,6,7,8,9].map(B).join('')}<b class="c">,</b><b>0</b><b class="z">000</b><u>${OK}Listo</u></div>`,
 2:`<div class="M M2">${B(1)+B(2)+B(3)+DIV+POR+B(4)+B(5)+B(6)+MEN+MAS+B(7)+B(8)+B(9)}<s class="d">%</s><b class="c">,</b><b>0</b><b class="z">000</b><i class="d">Borrar</i><u>${OK}Listo</u></div>`,
 3:`<div class="M M3">${[1,2,3,4,5,6,7,8,9].map(B).join('')}<b class="z">000</b><b>0</b><b class="del">${DEL}</b><i class="k">Calcular</i><u>${OK}Listo</u></div>`,
 4:`<div class="M M3"><div class="g">${DIV}${POR}${MEN}${MAS}<s>%</s><s style="font-size:38px;line-height:.5;padding-bottom:12px;min-height:36px">,</s></div>${[1,2,3,4,5,6,7,8,9].map(B).join('')}<b class="z">000</b><b>0</b><b class="del">${DEL}</b><i class="k on">Calcular</i><u>${OK}Listo</u></div>`};
const P=lista.split(';').map(async(c,i)=>{const [wh,tema,op,val='420#',letra='100']=c.split(',');const [w,h]=wh.split('x').map(Number);
 const x=await b.newContext({viewport:{width:w,height:h},colorScheme:tema,hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block'});const p=await x.newPage();
 await p.goto('http://localhost:8081/');if(letra!=='100')await p.addStyleTag({content:`html{font-size:${letra}%!important}`});
 await p.fill('#onboarding-nombre','Laura');await p.locator('.pu-casilla__marca').click();await p.evaluate(()=>{document.activeElement?.blur();document.querySelector('#form-onboarding [type=submit]').click()});await p.waitForTimeout(700);
 await p.evaluate(()=>document.querySelector('.pu-lugar[data-lugar=nequi]').click());await p.waitForTimeout(500);await p.locator('#lugar-monto').tap();await p.waitForTimeout(300);
 for(const k of val) if(k!=='_') await p.locator(`.bandeja--flotante [data-tecla="${{'#':'000'}[k]??k}"]`).first().click();
 if(op!=='0'){await p.addStyleTag({content:CSS});await p.evaluate(([html,op,w,h])=>{const land=w>h;if(!land)document.documentElement.classList.add('X');const ban=document.querySelector('.bandeja--flotante');const z=ban.querySelector('.kp-zona')||ban;const chico=h<700;
  const f=land?Math.floor((h-58-(op==='1'||op==='4'?48:0))/4):(op==='2'?(chico?48:54):op==='3'?(chico?50:57):(chico?46:50)),l=land?58:(chico?58:66);
  [...ban.children].forEach(e=>e.style.display='none');const d=document.createElement('div');d.innerHTML=html;d.style.cssText=`--f:${f}px;--l:${l}px;width:100%`;ban.append(d);if(land){d.querySelectorAll('u,.k').forEach(e=>e.style.marginTop='0')}
  document.documentElement.style.setProperty('--fk-kp-flotante',ban.offsetHeight+'px');},[H[op],op,w,h]);}
 await p.waitForTimeout(400);await p.screenshot({path:`/tmp/s/${salida}-${i}.png`});await x.close();});
await Promise.all(P);await b.close();
