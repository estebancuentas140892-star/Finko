// Los casos de Gaste: lo que pasa cuando algo falta, no cuadra o se corrige. Lo llama casos-tres.mjs con CASOS=5, 6 u 8.
import {css as css12,poner as poner12,LAP} from './doce.mjs';
const L='body.light-theme ',D='body:not(.light-theme) ';
const claro='background:linear-gradient(180deg,#fff,#f7faf8 50%,#d6e1db)!important;box-shadow:inset 0 2px 0 #fff,inset 0 -3px 0 rgb(13 74 56/.2),0 0 6px rgb(13 60 44/.2),0 2px 3px rgb(13 60 44/.2),0 10px 18px -3px rgb(13 60 44/.42)!important;color:#0d3327!important',
piedra='background:linear-gradient(165deg,#4d565f,#3a424a 50%,#2b3239)!important;box-shadow:inset 0 1.5px 0 rgb(255 255 255/.2),inset 0 -2px 0 rgb(0 0 0/.28),0 0 8px rgb(0 0 0/.35),0 7px 14px rgb(0 0 0/.42)!important;color:#f3f7f5!important';
const P='.mano .preg-panel.casos',M='.mano[data-pantalla="preguntas"]:has(.casos)';
export const css=`
.mano .duda{background:linear-gradient(180deg,#ffe3a3,#f8c868)!important;color:#4a2a00!important;box-shadow:inset 0 2px 3px rgb(120 70 0/.28),0 4px 9px rgb(60 62 42/.3)!important}
.mano .mano-valor__campo.duda,.mano .mano-valor__campo.duda :is(input,span){color:#4a2a00!important}
.mano .mano-valor__campo.duda{background:linear-gradient(180deg,#ffe3a3,#f8c868)!important}
.mano .preg-yo.antes span{text-decoration:line-through;text-decoration-thickness:2.5px;opacity:.85}
.mano .preg-yo .cambio{display:inline-grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#1f8a5b;color:#fff;margin-left:8px;flex:none}
.mano .preg-yo .cambio svg{width:16px;height:16px}
.mano .linea{margin:0;padding:0 14px 2px;text-align:center;font-size:min(1.125rem,4.7vw);line-height:1.25;font-weight:600;color:#fff}${L}.mano .linea{color:#0d3327}
${P}{display:flex!important;flex-direction:column!important;gap:8px!important;flex:none!important}
${P} .op{border:0;border-radius:14px;min-height:70px;padding:8px 20px;display:flex;align-items:center;gap:16px;text-align:left;font:600 min(1.25rem,5.2vw)/1.15 Onest!important}
${P} .op small{display:block;font-size:min(1rem,4.1vw);font-weight:400;opacity:.88;margin-top:3px}${P} .op svg{width:40px;height:40px;flex:none}
${L}${P} .op{${claro}}${D}${P} .op{${piedra}}
${P} .op:first-child{border-radius:28px 28px 14px 14px}${P} .op:last-child{border-radius:14px 14px 28px 28px}
${P} .op b{margin-left:auto;font-weight:700;white-space:nowrap}
${P} .si{border:0;display:block!important;text-align:center!important;min-height:66px;border-radius:14px 14px 28px 28px;font:600 min(1.375rem,5.8vw) Onest;color:#ffe28c;box-shadow:inset 0 1.5px 0 rgb(255 255 255/.22),inset 0 -3px 0 rgb(0 0 0/.42),0 7px 12px rgb(0 0 0/.36);background:radial-gradient(70% 120% at 80% 0,#2b6657,transparent),linear-gradient(180deg,#17473b,#0c2c25)}${D}${P} .si{background:radial-gradient(70% 120% at 80% 0,#3b8a70,transparent),linear-gradient(180deg,#256552,#133d30)}
${P}[data-w="2"] .op:nth-child(3){border-radius:14px}
${P} .dos{position:relative;width:40px;height:40px;flex:none}${P} .dos svg{position:absolute;width:26px;height:26px;left:-3px;top:-1px}${P} .dos svg+svg{left:17px;top:17px}
${P} .falta{color:#8a4b00!important;opacity:1!important;font-weight:600!important}${D}${P} .dos{position:relative;width:40px;height:40px;flex:none}${P} .dos svg{position:absolute;width:26px;height:26px;left:-3px;top:-1px}${P} .dos svg+svg{left:17px;top:17px}
${P} .falta{color:#ffc860!important}
${M} .mano-arriba{flex:1 1 0!important;height:auto!important;min-height:0!important}
body:not(.kid) ${M} .anotar__resto{flex:none!important}
.mano .preg__q{white-space:pre-line}.mano .preg-lista>button{position:relative}.mano .preg-lista.preg-lista>button.duda:not(.preg-otra){background:linear-gradient(180deg,#ffe3a3,#f8c868)!important;color:#4a2a00!important}.mano .preg-lista.preg-lista>button.duda.duda :is(small,b){color:#4a2a00!important}body:not(.light-theme) .mano .preg-lista.preg-lista>button.duda.duda.duda :is(small,b,span){color:#4a2a00!important}.mano .chulo{position:absolute;right:-3px;top:-6px;display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:#1f8a5b;color:#fff;box-shadow:0 2px 4px rgb(0 0 0/.35)}.mano .chulo svg{width:18px;height:18px}`;
const CH='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.500l5 5 9-11"/></svg>';
export async function correr(q,n,tema,tag,w){
 const foto=async(v,e)=>{if(e?.length)console.log(v,tema,w,e);await q.waitForTimeout(300);await q.evaluate(()=>{const c=document.querySelector('.preg-charla');if(c)c.scrollTop=1e5});await q.screenshot({path:`/tmp/t/g-${tag}-${v}-${tema}.png`})};
 await q.addStyleTag({content:css});
 const h=await q.evaluate(()=>document.querySelector('.mano').innerHTML),volver=()=>q.evaluate(h=>{document.querySelector('.mano').innerHTML=h},h);
 const no='[...document.querySelectorAll(".casos button,.preg-yo,.preg-ella,.preg__q,.linea,#mano-pie button,.mano-valor__campo")].filter(b=>b.scrollWidth>b.clientWidth+1||b.getBoundingClientRect().right>innerWidth).map(b=>b.className+b.textContent.slice(0,30))';
 if(n==='5')for(const v of ['cambiar','vacio','cero','mucho','tenia']){await volver();
  await q.evaluate(([v])=>{const s=x=>document.querySelector(x),val=s('.mano-valor__campo'),i=s('#mano-monto'),pone=(t)=>{i.setAttribute('value',t);i.value=t;val.style.setProperty('--letras',Math.max(4,t.length));val.style.setProperty('--n',(t.length*.56+.3).toFixed(2))},sub=t=>{s('#preg-sub').innerHTML=t?`<p class="linea">${t}</p>`:''};
   if(v==='cambiar'){const y=s('.preg-turno .preg-yo');s('.preg-turno .preg-ella').textContent='¿Cuánto fue?';y.classList.add('antes');y.innerHTML='<span>$50.000</span>';s('.preg-ahora>label').textContent='¿Cuál es el valor?';pone('80.000');s('#mano-pie button span').textContent='Cambiar';}
   else if(v==='tenia'){const y=s('.preg-turno .preg-yo');s('.preg-turno .preg-ella').innerHTML='Tienes $200.000<br>¿Qué pasó?';y.innerHTML='<span>Tenía más en Nequi</span>';s('.preg-ahora>label').textContent='¿Cuánto tenías?';pone('400.000');sub('Te quedan $50.000')}
   else{val.classList.add('duda');pone(v==='mucho'?'50.000.000':'0');if(v==='mucho')[...val.children].forEach(e=>e.style.setProperty('font-size','min(2.6rem,10.4vw)','important'));sub({vacio:'Escribe cuánto te costó',cero:'Si fue gratis, no hace falta anotarlo',mucho:'Son cincuenta millones de pesos'}[v]);
    if(v==='mucho'){s('.preg-ahora>label').textContent='¿Fue tanto?';s('#mano-pie button span').textContent='Sí, seguir'}}},[v]);await foto(v,await q.evaluate(no))}
 if(n==='6')for(const v of ['volver','n1','n2','n3','lista','dos']){await volver();
  await q.evaluate(([v,CH])=>{const s=x=>document.querySelector(x),B=[...document.querySelectorAll('.preg-lista>button')];if(v==='volver'){B[1].insertAdjacentHTML('beforeend',`<span class="chulo">${CH}</span>`);return}
   const yo=document.querySelectorAll('.preg-turno .preg-yo')[1];yo.innerHTML='<span>$350.000</span>';
   const logo=B.map(b=>b.querySelector('svg').outerHTML),p=s('.preg-panel');
   if(v==='lista'||v==='n3'){B.slice(1).forEach((b,i)=>{b.querySelector('small').innerHTML+=''});if(v==='n3'){const P=p;P.classList.add('casos');s('.preg__q').textContent='En Nequi no alcanza. ¿Con qué pagaste?';B[1].classList.add('duda');B[1].querySelector('small').textContent='Nequi, te faltan $150.000';P.classList.remove('casos')}return}
   const t=document.querySelectorAll('.preg-turno')[1].cloneNode(true);t.querySelector('.preg-ella').textContent='¿Con qué pagaste?';const y=t.querySelector('.preg-yo');y.innerHTML=`${logo[1].replace('class="lg"','class="lg" width="30" height="30" style="width:30px;height:30px;margin-left:-4px"')}<span>Nequi</span>`;s('#preg-lleva').append(t);y.querySelectorAll('path').forEach(p=>{if(p.getBBox().width>8)p.setAttribute('fill','#fff'),p.style.fill='#fff'});
   if(v==='dos'){const u=t.cloneNode(true);u.querySelector('.preg-ella').innerHTML='Tienes $200.000<br>¿Qué pasó?';u.querySelector('.preg-yo').innerHTML='<span>Pagué con dos cuentas</span>';s('#preg-lleva').append(u);s('.preg__q').textContent='Faltan $150.000\n¿Con cuál más?';B[1].remove();B[2].querySelector('small').textContent='Efectivo, no alcanza';return}
   p.classList.add('casos');p.dataset.w=v[1];
   if(v==='n1'){s('.preg__q').textContent='Tienes $200.000\n¿Qué pasó?';p.innerHTML=[[logo[1],'Tenía más en Nequi','Corriges lo que tenías'],[`<span class="dos">${logo[1]}${logo[0]}</span>`,'Pagué con dos cuentas','Una parte con cada una'],[logo[0],'Fue con otra cuenta','La escoges de nuevo']].map(([l,a,b])=>`<button class="op">${l}<span>${a}<small>${b}</small></span></button>`).join('')}
   else{s('.preg__q').textContent='Faltan $150.000\n¿Fue así?';p.innerHTML=`<button class="op">${logo[1]}<span>Nequi<small>Todo lo que tienes</small></span><b>$200.000</b></button><button class="op">${logo[0]}<span>Bancolombia<small>Lo que faltaba</small></span><b>$150.000</b></button><button class="op" style="justify-content:center">No, fue de otra forma</button><button class="si">Sí, así fue</button>`}},[v,CH]);await foto(v,await q.evaluate(no))}
 if(n==='7'){await q.evaluate(()=>{const T=[...document.querySelectorAll('.preg-turno .preg-yo')],y=T.at(-1),g=y.querySelector('svg')?.outerHTML||'';T.find(x=>/50\.000/.test(x.textContent)).innerHTML='<span>$350.000</span>';y.innerHTML='<span style="display:grid;grid-template-columns:auto auto;gap:2px 14px"><span>Nequi</span><b style="font-weight:600">$200.000</b><span>Bancolombia</span><b style="font-weight:600">$150.000</b></span>'});await foto('dosya',await q.evaluate(no))}
 if(n==='8'){await q.addStyleTag({content:css12});await q.evaluate(poner12,['1',LAP]);await q.evaluate(([CH])=>{const y=[...document.querySelectorAll('.preg-yo')].find(x=>/50\.000/.test(x.textContent));y.innerHTML=`<span>$80.000</span><i class="cambio">${CH}</i>`;document.querySelector('.guia').textContent='Cambiaste cuánto fue';document.querySelector('#mano-pie button span').textContent='Listo'},[CH]);await foto('cambiado',await q.evaluate(no))}
}

// Ver mas: las otras nueve, en la misma cuadricula. Los dibujos, de iconos-una-familia (PR 298), en vermas.json
import {readFileSync} from 'node:fs';
const V=JSON.parse(readFileSync(new URL('./vermas.json',import.meta.url)));
export async function vermas(q,tema,tag){await q.evaluate(D=>{[...document.querySelectorAll('.preg-rejilla>button')].forEach((b,i)=>{const [n,s]=D[i],l=b.querySelector('.ano-logo'),v=l.querySelector('svg').getBoundingClientRect(),t=b.lastElementChild;l.innerHTML=s;const g=l.firstChild;g.style.width=g.style.height=v.width+'px';t.textContent=n;t.style.setProperty('--letras',Math.max(...n.split(' ').map(x=>x.length)))})},V[tema==='light'?0:1]);
 console.log('vermas',tema,await q.evaluate(()=>[...document.querySelectorAll('.preg-rejilla>button')].filter(b=>[...b.children].some(c=>c.scrollWidth>c.clientWidth+1&&c.tagName!=='SVG')||b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1).map(b=>b.textContent)));await q.waitForTimeout(250);await q.screenshot({path:`/tmp/t/g-${tag}-vermas-${tema}.png`})}
// Cerrar a la mitad y Deshacer: el aviso, del color de Gaste (ADR 391); despues, el + dice en que iba.
const cssAviso=`body .fk-toast.fk-toast::before{background:radial-gradient(70% 120% at 80% 0,#8a431d,transparent),linear-gradient(180deg,#612d11,#3e1a07)!important}body .fk-toast.fk-toast :is(.fk-toast__titulo){color:#ffe28c!important}body .fk-toast.fk-toast .fk-toast__detalle{color:#fff!important}body .fk-toast.fk-toast .fk-toast__cerrar{background:#2a1003!important;color:#fff!important}body .fk-toast.fk-toast .fk-toast__icono{background:none!important;box-shadow:none!important}.fk-toast .fk-toast__icono svg{width:44px!important;height:44px!important}`;
export async function cerrar(q,tema,tag,nuevos,f,P6){const L=tema==='light',S=n=>q.screenshot({path:`/tmp/t/g-${tag}-${n}-${tema}.png`});
 const {IC,pinta}=await import('./mov2.mjs'),{iconos}=await import('./nueve.mjs'),F=await import('./fac-ideas.mjs');const cu={gaste:pinta(IC.gaste.ideas[5][1],'cobre',false,44),des:pinta(F.IC.deshacer.ideas[3][1],'cobre',false,44)};
 await q.click('.mano .ent-punta--cerrar');await q.waitForTimeout(900);await q.addStyleTag({content:cssAviso});
 const av=(i,t,d,b)=>q.evaluate(([i,t,d,b])=>{const a=document.querySelector('.fk-toast');a.querySelector('.fk-toast__icono').innerHTML=i;a.querySelector('.fk-toast__titulo').textContent=t;a.querySelector('.fk-toast__detalle').textContent=d;a.querySelector('.fk-toast__pie button').textContent=b},[i,t,d,b]);
 await av(cu.gaste,'Quedó a medias','Restaurantes, $50.000','Seguir');await S('cerrar');
 await av(cu.des,'Quitaste este gasto','Nequi vuelve a $200.000','Volver a ponerlo');await S('deshacer');
 await q.evaluate(()=>document.querySelector('.fk-toast')?.remove());await q.click('.nav-item--registrar');await q.waitForTimeout(700);await nuevos([0,5]);
 await q.evaluate(()=>{document.querySelector('.ent-cuadro--gasto small').textContent='Sigue: Restaurantes, $50.000'});await S('reabrir')}

// Otro dia: el calendario, con la barra cafe de Gaste y el panel de la misma pantalla
export async function otro(q,tema,tag){await q.click('.preg-otra');await q.waitForTimeout(700);
 await q.addStyleTag({content:`#mano-hoja{background:none!important}#mano-hoja::before,#mano-hoja>:not(.mini-hoja__panel){opacity:0!important}
.mini-hoja__panel{height:404px!important;max-height:none!important;padding:0!important;border-radius:28px 28px 0 0!important;overflow:visible!important}
${L}.mini-hoja__panel{background:linear-gradient(180deg,#d2e5d8,#d9e9de 90px,#e2e9df 260px)!important;box-shadow:inset 0 16px 20px -14px rgb(255 212 100/.8),0 0 0 8px #7fa793!important}
${D}.mini-hoja__panel{background:linear-gradient(180deg,#343c44,#15181c)!important;box-shadow:inset 0 16px 20px -15px rgb(255 200 74/.22),0 0 0 8px #050607!important}
.mini-hoja__panel>:not(.mini-hoja__cuerpo){display:none!important}.mini-hoja__cuerpo{height:404px!important;padding:14px 12px!important}
.calf.calf{flex:1!important;border-radius:28px!important;padding:10px 10px 8px!important}${L}.calf.calf{${claro}}${D}.calf.calf{${piedra}}
.calf__rejilla{flex:1!important;justify-content:space-between!important}.calf__semana>span{height:48px!important}.calf .calf__dia{font-size:1.1875rem!important;width:44px!important;height:44px!important;margin:auto!important}
.calf .calf__dia:is([aria-pressed=true],[aria-current],.calf__dia--elegido,[aria-selected=true]){background:linear-gradient(180deg,#8a431d,#5a290f)!important;color:#ffe28c!important;border-color:#c98a4a!important;box-shadow:0 3px 6px rgb(0 0 0/.35)!important}`});
 await q.evaluate(()=>{document.querySelector('.preg__q').textContent='¿Qué día fue?'});await q.waitForTimeout(250);
 await q.screenshot({path:`/tmp/t/g-${tag}-otro-${tema}.png`})}
