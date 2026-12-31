// Sobre montaje.js: el valor abajo con las teclas, Tino con la libreta en ese borde, y una sola linea bajo el valor.
(()=>{const r=document.documentElement;document.body.classList.add('x-app');if(!r.hasAttribute('data-teclado'))return;
const $=s=>document.querySelector(s),s=(e,k,v)=>e.style.setProperty(k,v,'important'),b=$('.bandeja--flotante'),m=$('.pu--abierto .pu-monto'),D=m.closest('.pu-dato'),T=$('.pu--abierto .pu-total'),F=D.querySelector('.pu-falta'),mal=D.querySelector('.kp-cuenta__mal');
D.querySelectorAll('#lugar-nota').forEach(n=>{n.textContent=n.textContent.replace(/\.$/,'')});
if(mal)mal.insertAdjacentHTML('afterbegin','<span class="pu-falta" style="display:inline!important;margin:0!important;padding:0!important;width:auto!important"><svg class="icon" aria-hidden="true"><use href="#i-alert"/></svg></span>');
if(F){F.querySelector('span').textContent='Si no hay nada, escribe 0';F.querySelector('.pu-idea')?.remove();m.after(F);s(F,'margin','0')}
else if(!T.hidden&&!D.querySelector('.kp-cuenta')){const l=document.createElement('span');l.className='kp-cuenta';l.innerHTML='<span class="kp-cuenta__t">En total tienes <b></b></span>';l.querySelector('b').textContent=T.querySelector('b').textContent;m.after(l);s(T,'display','none');T.hidden=true}
if(innerHeight<innerWidth)return;const c=getComputedStyle(b);s(document.body,'--pa',c.background);s(document.body,'--ps',c.boxShadow);document.body.style.setProperty('--pa',c.background);document.body.style.setProperty('--ps',c.boxShadow);s(b,'background','none');s(b,'box-shadow','none')})()
