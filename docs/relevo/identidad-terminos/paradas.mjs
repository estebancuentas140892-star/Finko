// Muestra para tocar de "El viaje" por paradas. No es la app. Uso: node paradas.mjs <archivo.html>
import fs from 'node:fs';
const raiz = new URL('../../../', import.meta.url);
const leer = p => fs.readFileSync(new URL(p, raiz));
const uri = (p, tipo) => `data:${tipo};base64,${leer(p).toString('base64')}`;
const ICONOS = ['p-celular', 'p-parte-copia', 'i-cloud', 'i-camara', 'i-micro', 'i-lock', 'p-parte-apartados', 'p-parte-tesoreria', 'p-parte-analisis', 'i-sun', 'i-moon'];
const todo = leer('index.html').toString();
const defs = ICONOS.map(id => (todo.match(new RegExp(`<symbol id="${id}"[\\s\\S]*?</symbol>`)) || [''])[0]).join('')
  .replaceAll('fill-opacity=".22"', 'fill-opacity=".7"');
const T = n => uri(`assets/tino/tino-${n}.webp`, 'image/webp');
const datos = Object.fromEntries(['saluda', 'cierra', 'avion', 'foto', 'oreja', 'tranquilo', 'asomado', 'explica'].map(n => [n, T(n)]));
const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>El viaje de tus datos</title>
<meta name="claude:search" content="Muestra para tocar de un recorrido de privacidad de Finko, por paradas, con tres aspectos. En cada parada se decide si seguir o parar.">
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
.tinoviejo{position:absolute;left:50%;bottom:-26px;transform:translateX(-50%);height:100%;max-height:300px;width:100%;object-fit:contain;object-position:bottom;transition:transform .35s}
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

.x{position:absolute;z-index:6;top:0;right:0;width:64px;height:60px;border-radius:0 0 0 26px;background:var(--hoja);box-shadow:var(--sombra);display:grid;place-items:center;font-size:28px;font-weight:800}
.tel header{padding-top:66px}header h1{font-size:30px;text-wrap:balance}
.tino{position:absolute;left:0;width:100%;bottom:-24px;height:calc(100% - 4px);max-height:330px;object-fit:contain;object-position:bottom;animation:llega .45s}
@keyframes llega{from{opacity:0;transform:translateX(70px)}}
.hoja{padding:14px 16px 16px}
.ruta{display:flex;align-items:center;justify-content:center;margin-bottom:10px}
.ruta button{width:48px;height:48px;display:grid;place-items:center;opacity:.38;transition:.25s}.ruta button.vi{opacity:1}.ruta button.ya{opacity:1;transform:scale(1.28)}.ruta .ic{width:34px;height:34px}
.ruta i{width:26px;border-top:5px dotted currentColor;opacity:.35}
.dato{text-align:center;min-height:104px;display:flex;flex-direction:column;justify-content:center;gap:3px;animation:entra .3s}
.dato strong{font-size:24px;font-weight:800;line-height:1.15}.dato p{font-size:16px;font-weight:600;line-height:1.35}
.que{display:block;margin:6px auto 12px;min-height:44px;padding:0 20px;border-radius:22px;background:var(--pieza);box-shadow:var(--sombra);font-size:15px;font-weight:800}
.dos{display:grid;grid-template-columns:1fr 1.5fr;gap:6px}
.dos button{min-height:58px;font-size:17px;font-weight:800;box-shadow:var(--sombra);border-radius:30px 10px 10px 30px;background:linear-gradient(#1d3c73,#122750);color:#fff}
.dos button+button{border-radius:10px 30px 30px 10px;background:linear-gradient(100deg,#7cc28a,#a9db98);color:#0b3527}
.dos.igual{grid-template-columns:1fr 1fr}.dos.igual button{min-height:104px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px}
.dos.igual button:first-child{background:linear-gradient(160deg,#a8541c,#6e2f0c)}.dos.igual button+button{background:linear-gradient(160deg,#3f63c4,#162d72);color:#fff}
footer{height:66px;font-size:16px}
/* 2. Tarjeta del lugar */
.f1 .escena{flex:1}.carta{position:relative;z-index:2;flex:none;margin:0 26px 14px;height:250px;border-radius:32px;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;text-align:center;padding:16px;box-shadow:0 14px 20px -10px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.35);animation:llega .4s}
.carta .ic{width:76px;height:76px}.carta strong{font-size:26px;font-weight:800;line-height:1.15}.carta p{font-size:16px;font-weight:600;line-height:1.4}
.t-cafe{background:linear-gradient(160deg,#a8541c,#6e2f0c)}.t-azul{background:linear-gradient(160deg,#3f63c4,#162d72)}.t-morado{background:linear-gradient(160deg,#9a37a6,#57135f)}.t-rosa{background:linear-gradient(160deg,#c93a6c,#7c1238)}
/* 3. Camino */
.mapa{flex:1;min-height:0;position:relative;margin-top:6px}
.mapa>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.hito{position:absolute;width:78px;margin:-39px 0 0 -39px;display:flex;flex-direction:column;align-items:center;font-size:13px;font-weight:800;opacity:.45}
.hito .ic{width:46px;height:46px;filter:drop-shadow(0 4px 3px rgba(0,0,0,.3))}.hito.vi{opacity:1}.hito.ya{opacity:1;transform:scale(1.2)}
.mapa img{position:absolute;width:150px;height:150px;object-fit:contain;object-position:bottom;transition:left .5s,top .5s}
</style></head><body>
<svg style="display:none">${defs}</svg>
<div class="mando" id="formas"></div>
<div class="marco" id="marco"><div class="tel" id="tel"></div></div>
<script>
const TINO=${JSON.stringify(datos)};
const tel=document.getElementById('tel');
let forma=0,cuenta=null,paso=0,ayuda=false,parado=false;
const ic=(i,c)=>'<svg class="ic '+(i==='i-camara'||i==='i-micro'?'trazo':'')+'"'+(c?' style="color:var(--'+c+')"':'')+'><use href="#'+i+'"/></svg>';
const TODAS={
 cel:{i:'p-celular',c:'cafe',n:'Celular',t:'Tu celular',w:'Aquí se queda',d:['Aquí viven tus cuentas','Si lo pierdes, sirve tu respaldo'],q:'¿Y qué hago?',a:'Descarga un respaldo<br>de vez en cuando',tino:'cierra'},
 copia:{i:'i-cloud',c:'azul',n:'Copia',t:'La copia',w:'Viaja a Brasil',d:['Para ver tus cuentas en otro celular','Tu PIN y tus fotos no van'],q:'¿La puedo borrar?',a:'Sí, la borras cuando quieras<br>También puedes borrar tu cuenta',tino:'avion'},
 foto:{i:'i-camara',c:'morado',n:'Recibo',t:'La foto de un recibo',w:'Llega a EE. UU.',d:['La lee una inteligencia artificial','Solo si la escaneas con internet'],q:'¿Lo puedo evitar?',a:'Sí: anota a mano<br>y la foto no sale',tino:'foto'},
 voz:{i:'i-micro',c:'rosa',n:'Voz',t:'Tu voz',w:'Puede salir',d:['Tu navegador puede enviarla a Google o Apple','Finko no guarda el audio'],q:'¿Lo puedo evitar?',a:'Sí: anota a mano<br>y tu voz no sale',tino:'oreja'}};
const ruta=()=>(cuenta?['cel','copia','foto','voz']:['cel','foto','voz']).map(k=>TODAS[k]);
const esquinas='<button class="volver" data-a="atras" aria-label="Volver">‹</button><button class="x" data-a="cerrar" aria-label="Cerrar">✕</button>';
const cab=(a,b,c)=>esquinas+'<header><p'+(c?' style="color:var(--'+c+')"':'')+'>'+a+'</p><h1>'+b+'</h1></header>';
const pie='<footer>'+ic('p-parte-analisis')+'<span>Leer todo el detalle ›</span></footer>';
const img=n=>'<img class="tino" src="'+TINO[n]+'" alt="Tino">';
const dos=(a,ta,b,tb)=>'<div class="dos"><button data-a="'+a+'">'+ta+'</button><button data-a="'+b+'">'+tb+'</button></div>';
function inicio(){return cab('Tus datos son tuyos','¿Hacemos el viaje de tu información?')+'<div class="escena">'+img('saluda')+'</div><main class="hoja"><div class="dato"><strong>¿Cómo usas Finko?</strong><p>El camino cambia según tu respuesta</p></div><div class="dos igual"><button data-a="sin">'+ic('p-celular')+'Sin cuenta</button><button data-a="con">'+ic('i-cloud')+'Con cuenta</button></div></main>'+pie}
function fin(){
 const r=ruta(),faltan=r.length-paso-1;
 if(parado&&faltan)return cab('Hasta aquí está bien','Tú decides cuándo seguir')+'<div class="escena">'+img('tranquilo')+'</div><main class="hoja">'+puntos(r)+'<div class="dato"><strong>'+(faltan===1?'Queda una parada':'Quedan '+faltan+' paradas')+'</strong><p>'+(faltan===1?'Te espera':'Te esperan')+' en Ajustes</p></div>'+dos('cerrar','Salir','seguir','Seguir el viaje')+'</main>'+pie;
 return cab('Fin del viaje','Ya sabes hasta dónde llega')+'<div class="escena">'+img('asomado')+'</div><main class="hoja">'+puntos(r)+'<div class="dato"><strong>'+(cuenta?'3 cosas':'2 cosas')+' pueden salir</strong><p>'+(cuenta?'La copia, el recibo y la voz':'El recibo y la voz')+'</p></div>'+dos('repetir','Repetir','cerrar','Listo')+'</main>'+pie;
}
const puntos=r=>'<div class="ruta">'+r.map((p,n)=>(n?'<i></i>':'')+'<button class="'+(n===paso?'ya':n<paso?'vi':'')+'" data-p="'+n+'" aria-label="'+p.t+'">'+ic(p.i,p.c)+'</button>').join('')+'</div>';
const texto=x=>ayuda?'<strong>'+x.q+'</strong><p>'+x.a+'</p>':'<strong>'+x.w+'</strong>'+x.d.map(t=>'<p>'+t+'</p>').join('');
const que=x=>'<button class="que" data-a="ayuda">'+(ayuda?'Volver a la parada':x.q)+'</button>';
const botones=r=>dos('parar','Hasta aquí','seguir',paso===r.length-1?'Terminar el viaje':'Seguir el viaje');
function parada(){
 const r=ruta(),x=r[paso],arriba=cab('Parada '+(paso+1)+' de '+r.length,x.t,x.c);
 if(forma===0)return arriba+'<div class="escena">'+img(x.tino)+'</div><main class="hoja">'+puntos(r)+'<div class="dato">'+texto(x)+'</div>'+que(x)+botones(r)+'</main>'+pie;
 if(forma===1)return arriba+'<div class="escena">'+img(x.tino)+'</div><div class="carta t-'+x.c+'">'+ic(x.i)+texto(x).replaceAll('<p>','<p>')+'</div><main class="hoja">'+puntos(r)+que(x)+botones(r)+'</main>';
 const pos=r.length===4?[[16,88],[82,68],[18,46],[76,28]]:[[18,86],[80,58],[24,30]];
 const d=pos.map((p,n)=>(n?'S'+(n%2?p[0]:p[0])+' '+(p[1]+16)+' ':'M')+p[0]+' '+p[1]).join(' ');
 const t=pos[paso],lado=t[0]<50?t[0]+30:t[0]-30;
 return arriba+'<div class="mapa"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="'+d+'" fill="none" stroke="var(--letra)" stroke-opacity=".28" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 11" vector-effect="non-scaling-stroke"/></svg>'+
 r.map((p,n)=>'<div class="hito '+(n===paso?'ya':n<paso?'vi':'')+'" style="left:'+pos[n][0]+'%;top:'+pos[n][1]+'%">'+ic(p.i,p.c)+'<span>'+p.n+'</span></div>').join('')+
 '<img src="'+TINO.explica+'" alt="Tino" style="left:calc('+lado+'% - 75px);top:max(0px,calc('+t[1]+'% - 96px))"></div><main class="hoja"><div class="dato">'+texto(x)+'</div>'+que(x)+botones(r)+'</main>';
}
function pinta(){
 tel.className='tel f'+forma;
 tel.innerHTML=cuenta===null?inicio():(parado||paso>=ruta().length)?fin():parada();
 document.getElementById('formas').innerHTML=['1. Con Tino','2. Tarjeta','3. Camino'].map((t,n)=>'<button data-f="'+n+'" aria-pressed="'+(n===forma)+'">'+t+'</button>').join('')+'<button data-t="1" aria-pressed="false">'+(document.body.classList.contains('o')?'Ver de día':'Ver de noche')+'</button>';
}
const reinicia=()=>{cuenta=null;paso=0;ayuda=false;parado=false};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.f!==undefined){forma=+d.f;ayuda=false}
 else if(d.t)document.body.classList.toggle('o');
 else if(d.p!==undefined){paso=+d.p;ayuda=false;parado=false}
 else if(d.a==='sin'||d.a==='con'){cuenta=d.a==='con';paso=0}
 else if(d.a==='ayuda')ayuda=!ayuda;
 else if(d.a==='seguir'){if(parado)parado=false;paso++;ayuda=false}
 else if(d.a==='parar'){if(paso>=ruta().length-1)paso=ruta().length;else parado=true;ayuda=false}
 else if(d.a==='atras'){if(parado)parado=false;else if(paso>0)paso--;else reinicia();ayuda=false}
 else if(d.a==='cerrar'||d.a==='repetir')reinicia();
 else return;
 pinta();
});
function medida(){const k=Math.min(1,(innerWidth-16)/393,Math.max(.55,(innerHeight-90)/812));tel.style.transform='scale('+k+')';const m=document.getElementById('marco');m.style.width=393*k+'px';m.style.height=812*k+'px'}
addEventListener('resize',medida);
const t=document.documentElement.dataset.theme;if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.body.classList.add('o');
pinta();medida();
</script></body></html>`;
fs.writeFileSync(process.argv[2] || '/tmp/viaje.html', html);
