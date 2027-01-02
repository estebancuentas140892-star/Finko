// Muestra para tocar de "El viaje" con el diseño de "¿Cómo te llamas?". No es la app. Uso: node viaje-finko.mjs <archivo.html>
import fs from 'node:fs';
const raiz = new URL('../../../', import.meta.url);
const leer = p => fs.readFileSync(new URL(p, raiz));
const uri = (p, tipo) => `data:${tipo};base64,${leer(p).toString('base64')}`;
const webp = p => uri(p, 'image/webp');
const isotipo = leer('index.html').toString().match(/<symbol id="id-isotipo-metal"[\s\S]*?<\/symbol>/)[0];
const IC = ['p-parte-apartados', 'p-celular', 'p-parte-copia', 'p-parte-analisis', 'p-parte-personales', 'p-familia', 'p-parte-fondo', 'p-seguros', 'p-administracion', 'p-parte-agenda'];
const iconos = IC.map(id => (leer('index.html').toString().match(new RegExp(`<symbol id="${id}"[\\s\\S]*?</symbol>`)) || [''])[0]).join('').replaceAll('fill-opacity=".22"', 'fill-opacity=".7"');
const marca = t => t.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[(.+?)\]\(.+?\)/g, '$1');
const secciones = leer('docs/legal/tus-datos.md').toString().split(/^## /m).slice(1).map(s => {
  const [titulo, ...resto] = s.split('\n');
  const cuerpo = resto.join('\n').trim().split(/\n\n+/).map(b => b.startsWith('- ') ? '<ul>' + b.split('\n').map(l => '<li>' + marca(l.slice(2)) + '</li>').join('') + '</ul>' : '<p>' + marca(b) + '</p>').join('');
  return { titulo, cuerpo };
});
const grad = (id, a, b, c) => `<linearGradient id="${id}" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
const pieza = (id, forma) => `<symbol id="${id}" viewBox="0 0 100 100">${forma}</symbol>`;
const defs = isotipo + iconos + `<defs>${grad('g-cobre', '#f3b47d', '#b9641f', '#6e3209')}${grad('g-azul', '#9db8ff', '#3f63c4', '#1b327a')}${grad('g-morado', '#e29cee', '#9a37a6', '#55125e')}${grad('g-rosa', '#ff9dbd', '#c93a6c', '#78112f')}${grad('g-oro', '#ffe9a6', '#f3c13c', '#c98a12')}${grad('g-piedra', '#d3c9b2', '#8a7f68', '#564d3c')}${grad('g-vidrio', '#fffdf6', '#f1e6d2', '#d8c6a6')}</defs>`
  + pieza('o-celular', '<rect x="25" y="4" width="50" height="92" rx="13" fill="url(#g-cobre)"/><rect x="31" y="13" width="38" height="68" rx="6" fill="url(#g-vidrio)"/><rect x="42" y="86" width="16" height="4" rx="2" fill="#fff" opacity=".7"/><rect x="39" y="45" width="22" height="19" rx="5" fill="url(#g-oro)"/><path d="M43 46v-6a7 7 0 0 1 14 0v6" fill="none" stroke="url(#g-oro)" stroke-width="4.5"/><circle cx="50" cy="54" r="3.2" fill="#6e3209"/>')
  + pieza('o-copia', '<path d="M26 79C12 79 4 70 4 59c0-10 7-18 17-19C24 26 36 17 50 17c15 0 27 10 29 24 10 1 17 9 17 19 0 11-8 19-20 19Z" fill="url(#g-azul)"/><path d="M27 40c4-10 13-16 23-16" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/><path d="M39 56l8 8 15-16" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>')
  + pieza('o-foto', '<path d="M33 20h34l8 11h10a11 11 0 0 1 11 11v32a11 11 0 0 1-11 11H15A11 11 0 0 1 4 74V42a11 11 0 0 1 11-11h10Z" fill="url(#g-morado)"/><circle cx="50" cy="56" r="21" fill="url(#g-vidrio)"/><circle cx="50" cy="56" r="13" fill="url(#g-morado)"/><circle cx="45" cy="51" r="4" fill="#fff" opacity=".8"/><circle cx="82" cy="43" r="4" fill="url(#g-oro)"/>')
  + pieza('o-voz', '<rect x="33" y="4" width="34" height="60" rx="17" fill="url(#g-rosa)"/><path d="M39 20h11M39 31h11M39 42h11" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/><path d="M21 45c0 39 58 39 58 0" fill="none" stroke="url(#g-rosa)" stroke-width="8" stroke-linecap="round"/><path d="M50 76v13M33 93h34" stroke="url(#g-rosa)" stroke-width="8" stroke-linecap="round"/>')
  + pieza('o-mandas', '<path d="M50 4 90 18v28c0 25-17 41-40 50C27 87 10 71 10 46V18Z" fill="url(#g-piedra)"/><path d="M20 25 50 15" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/><path d="M31 49l14 14 26-28" fill="none" stroke="url(#g-oro)" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>');
const datos = { cuerpo: [webp('assets/tino/tino-balcon-dia.webp'), webp('assets/tino/tino-balcon-noche.webp')], mano: [webp('assets/tino/tino-balcon-f-dia.webp'), webp('assets/tino/tino-balcon-f-noche.webp')] };
const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>El viaje de tus datos</title>
<meta name="claude:search" content="Muestra para tocar de un recorrido de privacidad de Finko, parada por parada. En cada una se decide si seguir o parar, y se ve a dónde viaja la información.">
<style>
@font-face{font-family:Onest;src:url(${uri('assets/fonts/onest-variable.woff2', 'font/woff2')});font-weight:100 900}
:root{--dia:url(${webp('assets/paisaje/dia.webp')});--noche:url(${webp('assets/paisaje/noche.webp')})}
*{box-sizing:border-box;margin:0;padding:0;border:0;font:inherit;color:inherit}
body{font-family:Onest,system-ui,sans-serif;background:#d8d2c4;color:#222;padding:12px 8px 24px}body.o{background:#0b1119}b{font-weight:800}button{cursor:pointer;background:none}
.mando{display:flex;justify-content:center;margin-bottom:12px}.mando button{min-height:44px;padding:0 20px;border-radius:22px;background:#fffaf1;color:#0d3327;font-weight:800;box-shadow:0 4px 8px -3px rgba(0,0,0,.3)}
.marco{margin:0 auto;width:393px;height:812px}
.tel{--paisaje:var(--dia);--cielo:#e9f2f0;--suelo:#a5d998;--saludo:#0f6b4c;--tinta:#0f3d2b;--letra:#0f3d2b;--hoja:linear-gradient(#f4e6cd,#eddab9);--esquina:rgba(16,78,102,.115);--esquina-honda:inset 0 2px 5px rgba(20,70,92,.17),0 1px 0 rgba(255,255,255,.35);--sombra:0 -7px 16px -2px rgba(38,62,20,.42),0 -2px 4px rgba(38,62,20,.28);--linea:rgba(92,54,18,.24);--tecla:linear-gradient(#fffefb,#fbf0dd);--flota:0 5px 9px -3px rgba(92,54,18,.45),inset 0 1px 0 #fff;--arena:#e6d0ab;--arena-letra:#5a4a2b;--seguir:linear-gradient(100deg,#83c58a,#a9db98);--seguir-letra:#0c3a29;--franja:linear-gradient(#e2c8a1,#e7cfac);--franja-honda:inset 0 6px 9px -4px rgba(92,54,18,.42);
 width:393px;height:812px;overflow:hidden;position:relative;display:flex;flex-direction:column;border-radius:28px;color:var(--tinta);background:var(--cielo);user-select:none;transform-origin:top left}
.o .tel{--paisaje:var(--noche);--cielo:#1f2e42;--suelo:#142f21;--saludo:#f6cf62;--tinta:#fff;--letra:#f3f7f4;--hoja:linear-gradient(#2d4668,#1d2d45);--esquina:rgba(8,18,30,.42);--esquina-honda:inset 0 6px 12px rgba(0,0,0,.5);--sombra:0 -8px 20px -2px rgba(0,4,8,.85);--linea:rgba(165,198,228,.26);--tecla:linear-gradient(#3f5a82,#314a6d);--flota:0 6px 11px -3px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.17);--arena:#22344f;--arena-letra:#b6c5d5;--seguir:linear-gradient(100deg,#48a07a,#66bb92);--seguir-letra:#08281d;--franja:linear-gradient(#0d1828,#121f33);--franja-honda:inset 0 6px 9px -4px rgba(0,4,12,.85)}
.cielo{flex:1 0 0;min-height:0;display:flex;flex-direction:column;margin-bottom:-34px;padding-bottom:34px;position:relative}
.cielo::before{content:'';position:absolute;inset:0;z-index:-1;background:var(--paisaje) 5% 100%/470px auto no-repeat;opacity:.5;-webkit-mask:linear-gradient(transparent 35%,#000 85%);mask:linear-gradient(transparent 35%,#000 85%)}
.cielo.suave::before{opacity:.18}
.esq{position:absolute;z-index:6;top:0;width:66px;height:59px;display:grid;place-items:center;background:var(--esquina);box-shadow:var(--esquina-honda);font-size:30px;font-weight:800}
.volver{left:0;border-radius:0 0 34px 0}.x{right:0;border-radius:0 0 0 34px;font-size:24px}
.logo{width:36px;height:42px;display:block;margin:14px auto 0;flex:none;filter:drop-shadow(0 2px 2px rgba(0,0,0,.25))}
.saludo{margin-top:14px;text-align:center;font-size:17px;font-weight:650;color:var(--saludo)}
h1{text-align:center;font-size:32px;font-weight:800;letter-spacing:-.015em;line-height:1.15;margin-top:4px;padding:0 12px;text-wrap:balance}
.escena{flex:1;min-height:0;position:relative}
/* Tino, como en el nombre: el cuerpo detrás del cuadro y la mano por delante. */
.tino{position:absolute;left:50%;width:322px;margin-left:-161px;top:calc(100% - 302px);pointer-events:none;animation:sube .5s}.tino.mano{z-index:3}
@keyframes sube{from{transform:translateY(40px);opacity:0}}
.hoja{position:relative;z-index:1;flex:none;background:var(--hoja);border-radius:28px 28px 0 0;box-shadow:var(--sombra);color:var(--letra);padding-top:20px}
.dato{text-align:center;padding:0 16px;animation:entra .35s}@keyframes entra{from{opacity:0;transform:translateY(8px)}}
.dato strong{display:block;font-size:26px;font-weight:800;line-height:1.15;margin-bottom:5px}.dato p{font-size:16px;font-weight:500;line-height:1.4}
.fila{display:flex;align-items:center;margin:14px 18px 0;min-height:52px;width:calc(100% - 36px);text-align:left;font-size:16px;font-weight:600}
.fila .marca{flex:none;width:44px;height:44px;border-radius:14px;background:var(--tecla);box-shadow:var(--flota);display:grid;place-items:center;font-size:22px;font-weight:800;margin-right:13px}
.fila .q{flex:1}.fila .ver{flex:none;border-left:1.5px solid var(--linea);padding:12px 2px 12px 14px;font-weight:700}
.banda{position:relative;display:block;width:100%;height:68px;margin-top:16px;background:var(--arena);color:var(--letra);font-size:21px;font-weight:800;overflow:hidden;box-shadow:inset 0 2px 0 rgba(255,255,255,.18),0 -5px 12px -4px rgba(0,0,0,.28)}
.banda i{position:absolute;inset:0 auto 0 0;background:var(--seguir);width:var(--a);animation:llena .6s}@keyframes llena{from{width:var(--de)}}
.banda span{position:relative}.banda.llena{color:var(--seguir-letra)}
.mitades{display:flex;margin-top:16px}.mitades button{flex:1;color:#fff!important;height:96px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;background:var(--seguir);color:var(--seguir-letra);font-size:19px;font-weight:800}.mitades button:first-child{background:linear-gradient(160deg,#a8601f,#6e3209)}.mitades button+button{background:linear-gradient(160deg,#3f63c4,#1b327a)}.mitades button:active{box-shadow:inset 0 6px 12px -2px rgba(0,40,20,.55)}.mitades svg{width:46px;height:46px;filter:drop-shadow(0 3px 3px rgba(0,0,0,.45))}
.franja{display:flex;height:70px;background:var(--franja);box-shadow:var(--franja-honda);font-size:16px;font-weight:650}.franja button{flex:1}.franja button+button{border-left:1.5px solid var(--linea)}
/* El viaje de cada parada: centrado y parejo, sin cuadros */
.viaje{position:absolute;left:0;right:0;top:50%;height:250px;margin-top:-118px}
.obj{position:absolute;filter:drop-shadow(0 12px 9px rgba(0,0,0,.3));animation:flota 3.2s ease-in-out infinite}@keyframes flota{50%{transform:translateY(-6px)}}
.de{width:112px;height:112px;left:28px;top:68px;animation:none}.hasta{width:150px;height:150px;left:215px;top:48px}.solo{width:200px;height:200px;left:50%;margin-left:-100px;top:4px;animation-duration:4s}
.camino{position:absolute;left:0;top:0;width:393px;height:250px;overflow:visible}
.nombre{position:absolute;top:204px;text-align:center;font-size:18px;font-weight:800;color:var(--tinta)}.n-de{left:14px;width:140px}.n-hasta{left:200px;width:180px}.n-solo{left:0;right:0;top:214px}
.cel{--c:#8a4a10}.copia{--c:#163fb5}.foto{--c:#6d1f86}.voz{--c:#9c1a4e}.mandas{--c:#5d5341}
.o .cel{--c:#f3c094}.o .copia{--c:#c0d0ff}.o .foto{--c:#e5bff7}.o .voz{--c:#ffbccd}.o .mandas{--c:#e0d5bb}
.parada .dato{height:176px;display:flex;flex-direction:column;justify-content:center;gap:6px}.parada .dato strong{color:var(--c);font-size:28px;margin:0}.dato p{text-wrap:balance}.dato .tip{font-weight:800;color:var(--c);margin-top:4px}
.parada .banda{margin-top:4px}
/* Leer todo */
.todo{flex:1;min-height:0;display:flex;flex-direction:column;background:var(--cielo)}.todo header{flex:none;position:relative;height:150px}.todo h1{margin-top:12px}
.lista{flex:1;min-height:0;overflow-y:auto;scrollbar-width:none;background:var(--hoja);border-radius:28px 28px 0 0;box-shadow:var(--sombra);color:var(--letra)}
.lista button{display:flex;align-items:center;gap:14px;width:100%;height:65.6px;padding:0 20px;text-align:left;font-size:17px;font-weight:700}.lista button+button{border-top:1.5px solid var(--linea)}.lista button svg{width:34px;height:34px;flex:none;fill:currentColor;color:var(--c)}.lista button span{flex:1;line-height:1.2}.lista button em{font-style:normal;font-size:22px;opacity:.6}
.texto{padding:22px 22px 30px;font-size:16px;line-height:1.5;animation:entra .3s}.texto h2{font-size:24px;font-weight:800;line-height:1.2;margin-bottom:12px}.texto p,.texto ul{margin-bottom:12px}.texto ul{padding-left:20px}.texto li{margin-bottom:6px}
</style></head><body>
<svg style="position:absolute;width:0;height:0">${defs}</svg>
<div class="mando"><button id="tema"></button></div>
<div class="marco" id="marco"><div class="tel" id="tel"></div></div>
<script>
const TINO=${JSON.stringify(datos)};
const tel=document.getElementById('tel'),tema=document.getElementById('tema');
const SEC=${JSON.stringify(secciones)};
let cuenta=null,paso=0,parado=false,antes=0,leer=false,abierta=null;
const TODAS={
 cel:{k:'cel',o:'o-celular',t:'Tu celular',w:'Aquí se queda',d:['Tus cuentas, gastos, deudas y ahorros','Si lo pierdes, solo los salva un respaldo'],tip:'Puedes ponerle un PIN a Finko'},
 copia:{k:'copia',o:'o-copia',t:'La copia',lugar:'Brasil',w:'Viaja a Brasil',d:['La guarda la empresa Supabase','Van los números de cuenta y llaves que anotes'],tip:'Tu PIN y tus fotos no van'},
 foto:{k:'foto',o:'o-foto',t:'La foto de un recibo',lugar:'Estados Unidos',w:'Llega a Estados Unidos',d:['Pasa por Brasil y la lee la inteligencia artificial de Groq','Groq puede guardarla hasta 30 días si hay una falla o un abuso'],tip:'Si no quieres que salga, anota a mano'},
 voz:{k:'voz',o:'o-voz',t:'Tu voz',lugar:'Google o Apple',w:'Puede salir',d:['Tu navegador puede enviarla para volverla texto','Finko no guarda el audio'],tip:'Si no quieres que salga, anota a mano'},
 mandas:{k:'mandas',o:'o-mandas',t:'Tú mandas',w:'Borra cuando quieras',d:['Sin publicidad y sin vender tus datos'],tip:'Todo está en Ajustes'}};
const ruta=()=>(cuenta?['cel','copia','foto','voz','mandas']:['cel','foto','voz','mandas']).map(k=>TODAS[k]);
TODAS.mandas.quien=()=>cuenta?'Ninguna otra cuenta ve lo tuyo. Quien administra Finko podría entrar si pides ayuda o lo exige la ley':'Lo ve solo quien use tu celular';
const obj=(id,cls)=>'<svg class="obj '+cls+'" viewBox="0 0 100 100"><use href="#'+id+'"/></svg>';
const arriba=(saludo,titulo,cls)=>'<button class="esq volver" data-a="atras" aria-label="Volver">‹</button><button class="esq x" data-a="cerrar" aria-label="Cerrar">✕</button><div class="cielo '+(cls||'')+'"><svg class="logo" viewBox="0 0 799.26 940.9"><use href="#id-isotipo-metal"/></svg><p class="saludo">'+saludo+'</p><h1>'+titulo+'</h1>';
const tino=()=>{const n=document.body.classList.contains('o')?1:0;return '<div class="escena"><img class="tino" src="'+TINO.cuerpo[n]+'" alt="Tino"><img class="tino mano" src="'+TINO.mano[n]+'" alt=""></div></div>'};
const franja=(a,ta)=>'<div class="franja"><button data-a="'+a+'">'+ta+'</button><button data-a="leer">Leer todo ›</button></div>';
const banda=(a,texto,de,hasta)=>'<button class="banda'+(hasta>=1?' llena':'')+'" data-a="'+a+'"><i style="--de:'+de*100+'%;--a:'+hasta*100+'%"></i><span>'+texto+'</span></button>';
function inicio(){return arriba('Tus datos son tuyos','¿Hacemos el viaje?')+tino()+'<main class="hoja"><div class="dato"><strong>¿Cómo usas Finko?</strong><p>El camino cambia según tu respuesta</p></div><div class="mitades"><button data-a="sin"><svg viewBox="0 0 100 100"><use href="#o-celular"/></svg>Sin cuenta</button><button data-a="con"><svg viewBox="0 0 100 100"><use href="#o-copia"/></svg>Con cuenta</button></div>'+franja('cerrar','Ahora no')+'</main>'}
function fin(){
 const r=ruta(),faltan=r.length-paso-1;
 if(parado&&faltan)return arriba('Hasta aquí está bien','Seguimos cuando quieras')+tino()+'<main class="hoja"><div class="dato"><strong>'+(faltan===1?'Queda una parada':'Quedan '+faltan+' paradas')+'</strong><p>El viaje queda en Ajustes</p></div>'+banda('seguir','Seguir el viaje',(paso+1)/r.length,(paso+1)/r.length)+franja('cerrar','Salir')+'</main>';
 return arriba('Fin del viaje','¡Ya lo sabes!')+tino()+'<main class="hoja"><div class="dato"><strong>'+(cuenta?3:2)+' cosas pueden salir</strong><p>'+(cuenta?'La copia, la foto y la voz':'La foto y la voz')+'</p></div>'+banda('cerrar','Listo',1,1)+franja('repetir','Repetir el viaje')+'</main>';
}
function escena(x){
 if(!x.lugar)return '<div class="escena"><div class="viaje">'+obj(x.o,'solo')+'<div class="nombre n-solo">'+(x.k==='cel'?'Se queda contigo':'Tú decides')+'</div></div></div></div>';
 const c='M88 70 C125 8 215 8 262 58';
 return '<div class="escena"><div class="viaje"><svg class="camino" viewBox="0 0 393 250"><path d="'+c+'" fill="none" stroke="var(--tinta)" stroke-opacity=".5" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 13"/><circle r="10" fill="url(#g-oro)"><animateMotion dur="1.8s" repeatCount="indefinite" path="'+c+'"/></circle></svg>'+obj('o-celular','de')+obj(x.o,'hasta')+'<div class="nombre n-de">Tu celular</div><div class="nombre n-hasta">'+x.lugar+'</div></div></div></div>';
}
function parada(){
 const r=ruta(),x=r[paso],ultima=paso===r.length-1;
 return '<div class="parada '+x.k+'" style="display:contents">'+arriba('Parada '+(paso+1)+' de '+r.length,x.t,'suave')+escena(x)+'<main class="hoja"><div class="dato"><strong>'+x.w+'</strong>'+x.d.concat(x.quien?[x.quien()]:[]).map(t=>'<p>'+t+'</p>').join('')+'<p class="tip">'+x.tip+'</p></div>'+
 banda('seguir',ultima?'Terminar el viaje':'Seguir el viaje',antes,(paso+1)/r.length)+franja('parar','Hasta aquí')+'</main></div>';
}
const ICS=[['p-parte-apartados','mandas'],['p-celular','cel'],['p-parte-copia','copia'],['p-parte-analisis','foto'],['p-parte-personales','voz'],['p-familia','foto'],['p-parte-fondo','mandas'],['p-seguros','copia'],['p-administracion','cel'],['p-parte-agenda','mandas']];
function todo(){
 const cab='<div class="todo"><header><button class="esq volver" data-a="atras" aria-label="Volver">‹</button><button class="esq x" data-a="cerrar" aria-label="Cerrar">✕</button><svg class="logo" viewBox="0 0 799.26 940.9"><use href="#id-isotipo-metal"/></svg><h1>'+(abierta===null?'Todo sobre tus datos':'Tus datos')+'</h1></header>';
 if(abierta!==null)return cab+'<div class="lista"><div class="texto"><h2>'+SEC[abierta].titulo+'</h2>'+SEC[abierta].cuerpo+'</div></div></div>';
 return cab+'<div class="lista">'+SEC.map((s,n)=>'<button class="'+ICS[n%10][1]+'" data-s="'+n+'"><span>'+s.titulo+'</span><em>›</em></button>').join('')+'</div></div>';
}
function pinta(){
 const v=leer?todo():cuenta===null?inicio():(parado||paso>=ruta().length)?fin():parada();
 tel.innerHTML=v;antes=cuenta===null?0:Math.min(1,(paso+1)/ruta().length);
 tema.textContent=document.body.classList.contains('o')?'Ver de día':'Ver de noche';
}
const reinicia=()=>{cuenta=null;paso=0;parado=false;antes=0;leer=false;abierta=null};
tema.onclick=()=>{document.body.classList.toggle('o');pinta()};
tel.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
 if(b.dataset.s!==undefined)abierta=+b.dataset.s;
 else if(a==='leer'){leer=true;abierta=null}
 else if(leer&&a==='atras'){if(abierta!==null)abierta=null;else leer=false}
 else if(a==='sin'||a==='con'){cuenta=a==='con';paso=0}
 else if(a==='seguir'){if(parado)parado=false;paso++}
 else if(a==='parar'){if(paso>=ruta().length-1)paso=ruta().length;else parado=true}
 else if(a==='atras'){if(parado)parado=false;else if(paso>0){paso--;antes=0}else reinicia()}
 else if(a==='cerrar'||a==='repetir')reinicia();
 else return;
 pinta();
});
function medida(){const k=Math.min(1,(innerWidth-16)/393,Math.max(.55,(innerHeight-80)/812));tel.style.transform='scale('+k+')';const m=document.getElementById('marco');m.style.width=393*k+'px';m.style.height=812*k+'px'}
addEventListener('resize',medida);
const t=document.documentElement.dataset.theme;if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.body.classList.add('o');
pinta();medida();
</script></body></html>`;
fs.writeFileSync(process.argv[2] || '/tmp/viaje.html', html);
