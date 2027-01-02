// Muestra para tocar de "El viaje" con piezas de Finko. No es la app. Uso: node muestra.mjs <archivo.html>
import fs from 'node:fs';
const raiz = new URL('../../../', import.meta.url);
const leer = p => fs.readFileSync(new URL(p, raiz));
const uri = (p, tipo) => `data:${tipo};base64,${leer(p).toString('base64')}`;
const ICONOS = ['p-celular', 'p-parte-copia', 'i-cloud', 'i-camara', 'i-micro', 'i-lock', 'p-parte-apartados', 'p-parte-tesoreria', 'p-parte-analisis', 'i-sun', 'i-moon'];
const todo = leer('index.html').toString();
const defs = ICONOS.map(id => (todo.match(new RegExp(`<symbol id="${id}"[\\s\\S]*?</symbol>`)) || [''])[0]).join('')
  .replaceAll('fill-opacity=".22"', 'fill-opacity=".7"');
const T = n => uri(`assets/tino/tino-${n}.webp`, 'image/webp');
const datos = {
  tinos: { libreta: [T('libreta-dia'), T('libreta-noche')], escribe: [T('escribe-dia'), T('escribe-noche')], asomado: [T('asomado'), T('asomado')], cara: [T('asomado'), T('asomado')] },
};
const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>El viaje de tus datos</title>
<meta name="claude:search" content="Muestra para tocar de una pantalla de privacidad de Finko, con tres formas. Se cambia entre sin cuenta y con cuenta y se toca cada destino para ver a dónde llega la información.">
<style>
@font-face{font-family:Onest;src:url(${uri('assets/fonts/onest-variable.woff2', 'font/woff2')});font-weight:100 900}
:root{--dia:url(${uri('assets/paisaje/sin-astro-dia.webp', 'image/webp')});--noche:url(${uri('assets/paisaje/sin-astro-noche.webp', 'image/webp')})}
*{box-sizing:border-box;margin:0;padding:0;border:0;font:inherit;color:inherit}
body{font-family:Onest,system-ui,sans-serif;background:#d8d2c4;color:#222;padding:16px 8px 32px}
body.o{background:#0b1119;color:#eee}
.mando{display:flex;justify-content:center;gap:6px;flex-wrap:wrap;margin-bottom:16px}
.mando button{min-height:46px;padding:0 18px;border-radius:12px;background:#fffaf1;color:#0d3327;font-weight:800;cursor:pointer;box-shadow:0 4px 8px -3px rgba(0,0,0,.3)}
.mando button:first-child{border-radius:24px 12px 12px 24px}.mando button:last-child{border-radius:12px 24px 24px 12px}
.mando button[aria-pressed=true]{background:linear-gradient(100deg,#7cc28a,#a9db98)}
button{cursor:pointer;background:none}
.marco{margin:0 auto;width:393px;height:812px}
.tel{--cielo:var(--dia);--hoja:#f2e2c6;--franja:#e7cca5;--pieza:linear-gradient(#fffefb,#fbf2e3);--letra:#0d3327;--saludo:#1c6a4a;--sombra:0 6px 12px -4px rgba(92,54,18,.42),inset 0 1px 0 #fff;--cafe:#6b3d12;--azul:#163fb5;--morado:#521c88;--rosa:#8a0f45;--verde:#146c41;
  width:393px;height:812px;overflow:hidden;position:relative;display:flex;flex-direction:column;border-radius:28px;color:var(--letra);background:var(--cielo) center 40%/cover;user-select:none;transform-origin:top left}
.o .tel{--cielo:var(--noche);--hoja:#2a4263;--franja:#121f33;--pieza:linear-gradient(165deg,#3f5a82,#314a6d);--letra:#f3f7f5;--saludo:#ffd667;--sombra:0 7px 13px -4px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.17);--cafe:#f3c094;--azul:#c0d0ff;--morado:#e5bff7;--rosa:#ffbccd;--verde:#a6fca6}
.volver{position:absolute;z-index:6;top:0;left:0;width:64px;height:60px;border-radius:0 0 26px 0;background:var(--hoja);box-shadow:var(--sombra);display:grid;place-items:center;font-size:32px;font-weight:800}
header{text-align:center;flex:none;padding:68px 20px 0}header p{font-size:17px;font-weight:700;color:var(--saludo)}header h1{font-size:28px;font-weight:800;line-height:1.15;margin-top:2px}
.ic{width:46px;height:46px;flex:none;fill:currentColor}.trazo{fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.escena{flex:1;min-height:0;position:relative}
.tino{position:absolute;left:50%;bottom:-26px;transform:translateX(-50%);height:100%;max-height:300px;width:100%;object-fit:contain;object-position:bottom;transition:transform .35s}
.tino.salta{height:calc(100% - 58px);animation:salta .45s}b{font-weight:800}@keyframes salta{40%{transform:translate(-50%,-14px)}}
.hoja{position:relative;z-index:2;flex:none;background:var(--hoja);border-radius:34px 34px 0 0;box-shadow:0 -10px 18px -10px rgba(0,0,0,.35);padding:16px 14px}
.par{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:0 22px 14px}
.par button{min-height:46px;font-size:15px;font-weight:800;background:var(--pieza);box-shadow:var(--sombra);border-radius:24px 10px 10px 24px}.par button+button{border-radius:10px 24px 24px 10px}
.par button[aria-pressed=true]{background:linear-gradient(100deg,#7cc28a,#a9db98);color:#0b3527}
.lugares{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}
.lugar{display:flex;flex-direction:column;align-items:center;gap:5px;padding:10px 2px 8px;border-radius:22px;font-size:14px;font-weight:700;min-height:132px}
.lugar .ic{width:54px;height:54px;transition:transform .2s}.lugar:active .ic{transform:scale(.86)}
.lugar em{font-style:normal;font-size:15px;font-weight:800;line-height:1.15}.lugar i{font-style:normal;height:18px;font-size:17px;font-weight:900;color:var(--verde)}
.lugar.sel{background:var(--pieza);box-shadow:var(--sombra)}.lugar.no .ic,.lugar.no span{opacity:.4}
.total{text-align:center;margin-top:8px}.total small{display:block;font-size:15px;font-weight:600}.total b{display:block;font-size:30px;font-weight:800;line-height:1.15}
footer{position:relative;z-index:4;flex:none;height:78px;background:var(--franja);display:flex;align-items:center;justify-content:center;gap:12px;font-size:17px;font-weight:750;box-shadow:0 -6px 12px -8px rgba(0,0,0,.35)}footer .ic{width:28px;height:28px}
.globo{position:absolute;z-index:3;left:18px;right:18px;top:6px;padding:12px 18px;border-radius:24px;background:var(--pieza);box-shadow:var(--sombra);text-align:center;font-size:16px;font-weight:650;line-height:1.35;animation:entra .3s}
.globo b{display:block;font-weight:800;font-size:18px}.globo:after{content:'';position:absolute;left:50%;bottom:-11px;margin-left:-11px;border:11px solid transparent;border-bottom:0;border-top-color:#fbf2e3}.o .globo:after{border-top-color:#314a6d}
@keyframes entra{from{opacity:0;transform:translateY(8px) scale(.96)}}
/* Carrusel */
.pista{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:12px;padding:2px 74px 14px;scrollbar-width:none;margin:0 -14px}.pista::-webkit-scrollbar{display:none}
.tarj{flex:0 0 245px;min-width:0;scroll-snap-align:center;height:258px;border-radius:30px;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;padding:14px;box-shadow:0 12px 18px -9px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.35)}
.tarj .ic{width:82px;height:82px}.tarj h2{font-size:25px;font-weight:800;line-height:1.15}.tarj p{font-size:15px;line-height:1.4;font-weight:600}
.tarj button{min-height:44px;padding:0 20px;border-radius:22px;background:rgba(255,255,255,.22);font-size:15px;font-weight:800;color:#fff}
.tarj:not(.en)>h2,.tarj:not(.en)>p,.tarj:not(.en)>button{visibility:hidden}
.tarj.no{filter:grayscale(.85);opacity:.75}
.t-cafe{background:linear-gradient(160deg,#a8541c,#6e2f0c)}.t-azul{background:linear-gradient(160deg,#3f63c4,#162d72)}.t-morado{background:linear-gradient(160deg,#9a37a6,#57135f)}.t-rosa{background:linear-gradient(160deg,#c93a6c,#7c1238)}.t-verde{background:linear-gradient(160deg,#23945c,#0a5232)}
.fila{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.fila button{display:flex;flex-direction:column;align-items:center;gap:5px;padding:8px 2px;border-radius:20px;font-size:13px;font-weight:700}.fila .ic{width:36px;height:36px}.fila .sel{background:var(--pieza);box-shadow:var(--sombra)}
/* Conversación */
.barra{position:relative;z-index:5;flex:none;height:58px;display:flex;align-items:center;justify-content:center;background:var(--franja);border-radius:0 0 22px 22px;font-size:17px;font-weight:800;box-shadow:0 4px 8px -4px rgba(0,0,0,.35)}
.barra .volver{height:58px;width:58px;background:rgba(0,0,0,.07);box-shadow:inset 0 2px 5px rgba(0,0,0,.18)}
.hilo{flex:1;min-height:0;overflow-y:auto;scrollbar-width:none;display:flex;flex-direction:column;gap:10px;padding:14px 14px 16px}.hilo>:first-child{margin-top:auto}.hilo.corto{flex:none}
.msj{display:flex;align-items:flex-end;gap:8px;flex:none;animation:entra .3s}.msj.yo{justify-content:flex-end}
.cara{width:34px;height:34px;flex:none;border-radius:50%;overflow:hidden;position:relative;background:#f6dfae;box-shadow:var(--sombra)}.cara img{position:absolute;width:62px;left:-16px;top:-3px}
.dice{max-width:290px;padding:11px 16px;border-radius:20px 20px 20px 6px;background:var(--pieza);box-shadow:var(--sombra);font-size:16px;font-weight:650;line-height:1.35}
.yo .dice{border-radius:20px 20px 6px 20px;background:linear-gradient(#2b55c4,#193a92);color:#fff}
.opc{display:grid;grid-template-columns:1fr 1fr;gap:8px}.opc button{height:96px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;color:#fff;font-size:15px;font-weight:800;border-radius:14px;box-shadow:var(--sombra)}
.opc button:nth-child(1){border-radius:32px 14px 32px 14px}.opc button:nth-child(2){border-radius:14px 32px 14px 32px}.opc button:nth-child(3){border-radius:14px 32px 14px 32px}.opc button:nth-child(4){border-radius:32px 14px 32px 14px}
.opc .entera{grid-column:1/-1;height:58px;border-radius:30px;flex-direction:row}
</style></head><body>
<svg style="display:none">${defs}</svg>
<div class="mando" id="formas"></div>
<div class="marco" id="marco"><div class="tel" id="tel"></div></div>
<script>
const TINO=${JSON.stringify(datos.tinos)};
const tel=document.getElementById('tel');
let forma=0,cuenta=false,sel=0,visto=false,chat=[];
const ic=(i,cls)=>'<svg class="ic '+(i==='i-camara'||i==='i-micro'?'trazo ':'')+(cls||'')+'"><use href="#'+i+'"/></svg>';
const col=(i,c)=>'<span style="color:var(--'+c+');display:contents">'+ic(i)+'</span>';
const oscuro=()=>document.body.classList.contains('o');
const tino=(n,cls)=>'<img class="tino '+(cls||'')+'" src="'+TINO[n][oscuro()?1:0]+'" alt="Tino">';
const L=()=>[
 {i:'p-celular',c:'cafe',n:'Celular',v:'Se queda',si:true,sale:false,t:'Tu celular',d:'Aquí viven tus cuentas<br>Si lo pierdes, sirve tu respaldo',evita:'Descarga un respaldo de vez en cuando'},
 {i:'i-cloud',c:'azul',n:'Copia',v:cuenta?'Brasil':'No hay',si:cuenta,sale:cuenta,t:cuenta?'La copia, en Brasil':'No hay copia',d:cuenta?'Para ver tus cuentas en otro celular<br>Tu PIN y tus fotos no van':'Sin cuenta, nada se copia',evita:cuenta?'Puedes borrar la copia cuando quieras':'Solo se crea si abres una cuenta'},
 {i:'i-camara',c:'morado',n:'Recibo',v:'EE. UU.',si:true,sale:true,t:'La foto de un recibo',d:'La lee una inteligencia artificial en EE. UU.<br>Solo si la escaneas con internet',evita:'¿No quieres que salga? Anota a mano'},
 {i:'i-micro',c:'rosa',n:'Voz',v:'Google o Apple',si:true,sale:true,t:'Tu voz',d:'Tu navegador puede enviarla<br>Finko no guarda el audio',evita:'¿No quieres que salga? Anota a mano'}];
const cabeza=(a,b)=>'<button class="volver" aria-label="Volver">‹</button><header><p>'+a+'</p><h1>'+b+'</h1></header>';
const par=()=>'<div class="par"><button data-c="0" aria-pressed="'+!cuenta+'">Sin cuenta</button><button data-c="1" aria-pressed="'+cuenta+'">Con cuenta</button></div>';
const pie=()=>'<footer>'+ic('p-parte-analisis')+'<span>Leer todo el detalle ›</span></footer>';
function anota(){
 const l=L(),x=l[sel],salen=l.filter(d=>d.sale).length;
 return cabeza('Tus datos son tuyos','¿Hasta dónde llegan?')+
 '<div class="escena">'+(visto?'<div class="globo"><b>'+x.t+'</b>'+x.d+'</div>':'')+tino(visto?'escribe':'libreta',visto?'salta':'')+'</div>'+
 '<main class="hoja">'+par()+'<div class="lugares">'+l.map((d,n)=>'<button class="lugar '+(visto&&n===sel?'sel ':'')+(d.si?'':'no')+'" data-s="'+n+'">'+col(d.i,d.c)+'<span>'+d.n+'</span><i>'+(d.si?'✓':'')+'</i><em>'+d.v+'</em></button>').join('')+'</div>'+
 '<div class="total"><small>Pueden salir de tu celular</small><b>'+salen+' cosas</b></div></main>'+pie();
}
function cartas(){
 const l=L();
 return cabeza('Tus datos son tuyos','¿Hasta dónde llegan?')+
 '<div class="escena">'+tino('asomado')+'</div><main class="hoja">'+par()+
 '<div class="pista" id="pista">'+l.map((d,n)=>'<div class="tarj t-'+d.c+(d.si?'':' no')+(n===sel?' en':'')+'">'+ic(d.i)+'<h2>'+d.t+'</h2><p>'+(visto&&n===sel?d.evita:d.d)+'</p><button data-e="'+n+'">'+(visto&&n===sel?'Volver':(d.sale?'¿Lo puedo evitar?':'¿Y qué hago?'))+'</button></div>').join('')+'</div>'+
 '<div class="fila">'+l.map((d,n)=>'<button class="'+(n===sel?'sel':'')+'" data-s="'+n+'">'+col(d.i,d.c)+'<span>'+d.n+'</span></button>').join('')+'</div></main>'+pie();
}
const dice=t=>'<div class="msj"><i class="cara"><img src="'+TINO.cara[0]+'" alt=""></i><div class="dice">'+t+'</div></div>';
const yo=t=>'<div class="msj yo"><div class="dice">'+t+'</div></div>';
function charla(){
 const l=L();
 let h=dice('¿Usas Finko con cuenta?');
 chat.forEach(m=>h+=m);
 const op=chat.length?'<div class="opc">'+l.map((d,n)=>'<button class="t-'+d.c+'" data-s="'+n+'">'+ic(d.i)+'<span>'+d.n+'</span></button>').join('')+'<button class="entera t-verde" data-r="1">Empezar de nuevo</button></div>'
   :'<div class="opc"><button class="t-cafe" data-c="0">'+ic('p-celular')+'<span>No, sin cuenta</span></button><button class="t-azul" data-c="1">'+ic('i-cloud')+'<span>Sí, con cuenta</span></button></div>';
 return '<div class="barra"><button class="volver" aria-label="Volver">‹</button>Tus datos</div>'+(chat.length?'':'<div class="escena">'+tino('asomado')+'</div>')+'<div class="hilo '+(chat.length?'':'corto')+'" id="hilo">'+h+'</div><main class="hoja">'+op+'</main>';
}
function pinta(){
 tel.innerHTML=[anota,cartas,charla][forma]();
 const p=document.getElementById('pista');
 if(p){const c=p.children[sel];p.scrollLeft=c.offsetLeft-p.offsetLeft-(p.clientWidth-c.clientWidth)/2;
  let t;p.addEventListener('scroll',()=>{clearTimeout(t);t=setTimeout(()=>{const m=p.scrollLeft+p.clientWidth/2;let k=0,min=1e9;[...p.children].forEach((e,n)=>{const d=Math.abs(e.offsetLeft-p.offsetLeft+e.clientWidth/2-m);if(d<min){min=d;k=n}});if(k!==sel){sel=k;visto=false;pinta()}},140)})}
 const h=document.getElementById('hilo');if(h)h.scrollTop=h.scrollHeight;
 formas();
}
function formas(){
 document.getElementById('formas').innerHTML=['1. Anota','2. Tarjetas','3. Charla'].map((t,n)=>'<button data-f="'+n+'" aria-pressed="'+(n===forma)+'">'+t+'</button>').join('')+'<button data-t="1" aria-pressed="false">'+(oscuro()?'Ver de día':'Ver de noche')+'</button>';
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.f!==undefined){forma=+d.f;sel=0;visto=false;chat=[]}
 else if(d.t){document.body.classList.toggle('o')}
 else if(d.c!==undefined){cuenta=d.c==='1';if(forma===2)chat=[yo(cuenta?'Sí, con cuenta':'No, sin cuenta'),dice(cuenta?'Entonces tus cuentas tienen una copia en Brasil':'Entonces tus cuentas se quedan en tu celular'),dice('Toca lo que quieras revisar')]}
 else if(d.s!==undefined){sel=+d.s;visto=forma===0;if(forma===2){const x=L()[sel];chat.push(yo(x.n),dice('<b>'+x.t+'</b><br>'+x.d+'<br>'+x.evita))}}
 else if(d.e!==undefined){visto=!(visto&&sel===+d.e);sel=+d.e}
 else if(d.r){chat=[]}
 else return;
 pinta();
});
function medida(){const k=Math.min(1,(innerWidth-16)/393,Math.max(.55,(innerHeight-90)/812));tel.style.transform='scale('+k+')';const m=document.getElementById('marco');m.style.width=393*k+'px';m.style.height=812*k+'px'}
addEventListener('resize',medida);
const t=document.documentElement.dataset.theme;if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.body.classList.add('o');
pinta();medida();
</script></body></html>`;
fs.writeFileSync(process.argv[2] || '/tmp/viaje.html', html);
