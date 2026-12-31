// parado: el paisaje sigue por detras, el cuerpo va detras de la casilla y la mano por delante
window.capas=(t,mas)=>{const L=document.querySelector('.pu-llegada.zl');if(!L||L.closest('.zac'))return;
 // donde mas tienes: grande y cortado en la barriga, bajo la libreta (752 de 760x1129), como en las otras ventanas
 const G=L.querySelector('.pu__tino'),gi=G&&G.offsetWidth&&G.querySelector('img');if(gi&&/anota/.test(gi.currentSrc||gi.src)){const c=document.querySelector('.pu-cuadro.z').getBoundingClientRect().top,l=L.getBoundingClientRect(),h=Math.max(...[...L.closest('.pu').querySelectorAll('h1,h2')].filter(e=>e.offsetWidth&&!e.closest('.pu-cuadro')).map(e=>e.getBoundingClientRect().bottom)),k=Math.min(innerWidth*.88/760,(c-Math.max(h,102)-2)/752);
  const s=(e,o)=>{for(const q in o)e.style.setProperty(q,o[q],'important')};s(G,{position:'absolute',scale:'1',transform:'none',margin:0,left:(innerWidth-760*k)/2-l.left+'px',top:c-752*k-l.top+'px',width:760*k+'px',height:1129*k+'px','max-width':'none','max-height':'none',overflow:'visible'});s(gi,{position:'absolute',left:0,top:0,width:'100%',height:'100%','max-width':'none','max-height':'none',margin:0,transform:'none',translate:'none',scale:'1'});
  const y=document.createElement('style');y.textContent=`html body:not(.kid) #onboarding#onboarding#onboarding#onboarding#onboarding#onboarding .pu.pu .pu-llegada .pu__tino.pu__tino::after{display:none!important}`;document.head.append(y);window.__k=k}const a=L.querySelector('.pu__tino'),d=t=='light';
 const b=a.cloneNode(true);const im=[...a.querySelectorAll('img')],ib=[...b.querySelectorAll('img')];
 const st=(e,o)=>{for(const k in o)e.style.setProperty(k,o[k],'important')};
 st(b,{position:'absolute',left:a.offsetLeft+'px',top:a.offsetTop+'px',width:a.offsetWidth+'px',height:a.offsetHeight+'px',margin:0});a.after(b);b.classList.add('delante');
 im.slice(1).forEach(i=>st(i,{visibility:'hidden'}));st(ib[0],{visibility:'hidden'});
 const S='html body:not(.kid) #onboarding#onboarding#onboarding#onboarding#onboarding .pu.pu.pu',P=S+' .pu-cuadro.z.z.z.z';
 const x=document.createElement('style');x.textContent=`${S} .pu-llegada.zl.zl.zl.zl{z-index:auto!important;isolation:auto!important;border-radius:0!important;margin-bottom:-34px!important;padding-bottom:34px!important}
 ${S} .pu-llegada.zl.zl.zl.zl::after{display:none!important}
 ${S} .pu-llegada .pu__tino.pu__tino{z-index:0!important}${S} .pu-llegada .pu__tino.pu__tino.delante{z-index:4!important}${S} .pu__tino.delante.delante::after{display:none!important}
 ${S} .pu__tino:not(.delante) img:first-of-type{clip-path:none!important}
 ${P}{z-index:1!important;background:none!important}
 ${P}::before{top:-2.5px!important;clip-path:inset(-60px 0 0)!important;border-radius:28px 28px 0 0!important;box-shadow:${mas}!important}`;document.head.append(x)};
