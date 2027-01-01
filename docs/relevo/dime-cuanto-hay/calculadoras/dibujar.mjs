import {createRequire} from 'module'; const {chromium}=createRequire('/home/user/Finko/')('playwright');
const [,,salida,lista]=process.argv; const b=await chromium.launch();
const CIELO=`body #form-lugares.pu--abierto.pu--paisaje>.pu-llegada.pu-llegada{background-image:url(/docs/relevo/tino/paisaje/sin-astro-noche.webp)!important} body.light-theme #form-lugares.pu--abierto.pu--paisaje>.pu-llegada.pu-llegada{background-image:url(/docs/relevo/tino/paisaje/sin-astro-dia.webp)!important}`;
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

/* teclas levantadas */
.X,.L{--t:linear-gradient(#2f4a6c,#233954);--tb:rgba(168,200,238,.34);--ts:0 5px 9px rgba(0,4,12,.6),0 1px 2px rgba(0,4,12,.6);--tl:-3px -3px 7px rgba(140,178,226,.13);--tc:linear-gradient(#c98a4e,#a4672f);--tcl:#231102;--ta:#1b2c44}
.light-theme{--t:linear-gradient(#fffaf0,#f8ead0);--tb:#fff;--ts:3px 5px 9px rgba(104,66,20,.34),0 1px 2px rgba(104,66,20,.3);--tl:-3px -3px 7px rgba(255,252,242,.85);--tc:linear-gradient(#a8632c,#8f4f1f);--tcl:#fff8ec;--ta:#e6cfa6}
.M5{grid-template-columns:repeat(3,1fr);gap:var(--g);padding:var(--p);box-sizing:border-box}
.M5 b,.M5 s,.M5 i,.M5 u{min-height:var(--f);margin:0!important;border-radius:14px;background:var(--t);box-shadow:inset 0 1.5px 0 var(--tb),var(--tl),var(--ts);text-shadow:none;font-size:min(29px,7.6vw)}
.M5 b.z{font-size:min(23px,6.2vw)} .M5 i{font-size:min(17px,4.6vw)}
.M5 u{grid-column:span 2;background:var(--fk-nom-seguir);font-size:min(21px,5.6vw)}
.M5 .del{background:var(--tc);color:var(--tcl)} .M5 .del svg{width:31px;height:31px}
.M5 .ap{transform:translateY(2px) scale(.97);background:var(--ta);box-shadow:0 1px 2px rgba(0,0,0,.35)}
.M5 .on{outline:2px solid var(--fk-val-signo);outline-offset:-2px;color:var(--fk-val-signo)}
.M5 .g{grid-column:1/-1;display:grid;grid-template-columns:repeat(6,1fr);gap:var(--g)} .M5 .g s{min-height:44px;font-size:24px;border-radius:12px} .M5 .g s svg{width:22px;height:22px}

/* como la foto: la tecla es del mismo color del fondo; solo la hacen la luz de arriba a la izquierda y la sombra de abajo a la derecha */
.X,.L{--fl:-3px -3px 5px rgba(130,170,222,.42);--fs:4px 4px 7px rgba(0,4,14,.72);--fr:#e2593a;--fo:inset 3px 3px 6px rgba(0,4,14,.7),inset -2px -2px 5px rgba(122,160,210,.28)}
.light-theme{--fl:-4px -4px 6px rgba(255,251,240,.95);--fs:4px 4px 7px rgba(146,100,44,.5);--fr:#e2593a;--fo:inset 3px 3px 6px rgba(146,100,44,.45),inset -3px -3px 5px rgba(255,251,240,.9)}
.M6{grid-template-columns:repeat(3,1fr);column-gap:var(--gx);row-gap:var(--gy);padding:var(--p);box-sizing:border-box}
.M6 b,.M6 u{min-height:var(--f);margin:0!important;border-radius:11px;background:none;box-shadow:var(--fl),var(--fs);color:inherit;font-weight:300;text-shadow:none;font-size:min(34px,9vw)} .M6 b.z{font-size:min(28px,7.2vw)}
.M6 u{grid-column:1/-1;margin-top:var(--gl)!important;font-size:min(21px,5.6vw);font-weight:500}
.M6 .del{background:var(--fr);color:#fff} .M6 .del svg{width:30px;height:30px;stroke-width:1.9}
.M6 .ap{box-shadow:var(--fo)}
.M6 u.v{background:var(--fk-nom-seguir);color:var(--fk-nom-seguir-letra);font-weight:600}
.X.F #form-lugares .pu-dato{margin-inline:var(--mx)!important;padding-left:78px!important;padding-right:16px!important} .X.F #form-lugares .pu-dato__texto{font-size:min(40px,10.4vw)!important}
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
const five=(g,ap)=>`<div class="M M5">${g?`<div class="g">${DIV}${POR}${MEN}${MAS}<s>%</s><s style="font-size:34px;line-height:.5;padding-bottom:10px;min-height:34px">,</s></div>`:''}${[1,2,3,4,5,6,7,8,9].map(n=>`<b class="${n===ap?'ap':''}">${n}</b>`).join('')}<b class="z">000</b><b>0</b><b class="del">${DEL}</b><i class="${g?'on':''}">Calcular</i><u>${OK}Listo</u></div>`;
H[5]=five(0);H[6]=five(1);H[7]=five(0,5);
const seis=(v,ap)=>`<div class="M M6">${[1,2,3,4,5,6,7,8,9].map(n=>`<b class="${n===ap?'ap':''}">${n}</b>`).join('')}<b class="z">000</b><b>0</b><b class="del">${v?DEL:ic('<path d="M15 4.5L7.5 12l7.5 7.5"/>')}</b><u class="${v?'v':''}">Listo</u></div>`;
H[8]=seis(0);H[9]=seis(1);H[10]=seis(0,5);H[11]=seis(1,5);
const P=lista.split(';').map(async(c,i)=>{const [wh,tema,op,val='420#',letra='100']=c.split(',');const [w,h]=wh.split('x').map(Number);
 const x=await b.newContext({viewport:{width:w,height:h},colorScheme:tema,hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block'});const p=await x.newPage();
 await p.goto('http://localhost:8081/');if(letra!=='100')await p.addStyleTag({content:`html{font-size:${letra}%!important}`});
 await p.fill('#onboarding-nombre','Laura');await p.locator('.pu-casilla__marca').click();await p.evaluate(()=>{document.activeElement?.blur();document.querySelector('#form-onboarding [type=submit]').click()});await p.waitForTimeout(700);
 await p.evaluate(()=>document.querySelector('.pu-lugar[data-lugar=nequi]').click());await p.waitForTimeout(500);await p.locator('#lugar-monto').tap();await p.waitForTimeout(300);
 for(const k of val) if(k!=='_') await p.locator(`.bandeja--flotante [data-tecla="${{'#':'000'}[k]??k}"]`).first().click();
 await p.addStyleTag({content:CIELO});
 if(op!=='0'){await p.addStyleTag({content:CSS});await p.evaluate(([html,op,w,h])=>{const land=w>h;document.documentElement.classList.add(land?'L':'X');const ban=document.querySelector('.bandeja--flotante');const z=ban.querySelector('.kp-zona')||ban;const chico=h<700;
  const V=+op>=5,S=op==='6';const gp=chico||land?8:11,pd=chico||land?8:14;const W=+op>=8,gx=chico||land?16:24,gy=chico||land?10:15,gl=chico||land?4:13,mx=chico?18:land?20:30;if(W){document.documentElement.classList.add('F');document.documentElement.style.setProperty('--mx',mx+'px');}const f=W?(land?Math.floor((h-30-4*gy-gl)/5):chico?48:60):V?(land?Math.floor((h-2*pd-4*gp-(S?44+gp:0))/5):S?(chico?44:48):(chico?48:54)):land?Math.floor((h-58-(op==='1'||op==='4'?48:0))/4):(op==='2'?(chico?48:54):op==='3'?(chico?50:57):(chico?46:50)),l=land?58:(chico?58:66);
  [...ban.children].forEach(e=>e.style.display='none');const d=document.createElement('div');d.innerHTML=html;d.style.cssText=`--f:${f}px;--l:${l}px;--gx:${gx}px;--gy:${gy}px;--gl:${gl}px;--g:${gp}px;--p:${W?`${land?15:12}px ${mx}px ${land?15:chico?14:22}px`:`${land?pd:chico?6:8}px ${pd}px ${pd+(land?0:4)}px`};width:100%`;ban.append(d);if(land){d.querySelectorAll('u,.k').forEach(e=>e.style.marginTop='0')}
  document.documentElement.style.setProperty('--fk-kp-flotante',ban.offsetHeight+'px');},[H[op],op,w,h]);}
 await p.waitForTimeout(400);await p.screenshot({path:`/tmp/s/${salida}-${i}.png`});await x.close();});
await Promise.all(P);await b.close();
