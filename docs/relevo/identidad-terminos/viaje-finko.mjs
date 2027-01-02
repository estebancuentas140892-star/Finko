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
const partes = f => leer(f).toString().split(/^## /m).slice(1).map(s => {
  const [titulo, ...resto] = s.split('\n');
  const cuerpo = resto.join('\n').trim().split(/\n\n+/).map(b => b.startsWith('- ') ? '<ul>' + b.split('\n').map(l => '<li>' + marca(l.slice(2)) + '</li>').join('') + '</ul>' : '<p>' + marca(b) + '</p>').join('');
  return { titulo, cuerpo };
});
const secciones = partes('docs/legal/tus-datos.md');
const terminos = partes('docs/legal/terminos.md');
const claves = leer('docs/legal/terminos.md').toString().split(/^## /m)[0].split('\n').filter(l => l.startsWith('- ')).map(l => l.slice(2));
const grad = (id, a, b, c) => `<linearGradient id="${id}" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
const pieza = (id, forma) => `<symbol id="${id}" viewBox="0 0 100 100">${forma}</symbol>`;
const app = leer('index.html').toString();
const reg = JSON.parse(leer('docs/relevo/iconos-una-familia/registrar.json').toString());
const metal = n => app.match(new RegExp(`<linearGradient id="metal-${n}"[\\s\\S]*?</linearGradient>`))[0];
const propio = n => {
  const t = leer(`assets/svg/iconos/propios/${n}.svg`).toString();
  const vista = t.match(/viewBox="([^"]+)"/)[1];
  const trazo = t.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>[\s\S]*$/, '').replace(/ fill="(?!none)[^"]*"/g, '');
  const pinta = (id, g) => `<symbol id="${id}" viewBox="${vista}"><g fill="${g}">${trazo}</g></symbol>`;
  return pinta(`o-${n}`, `url(#metal-${n})`) + pinta(`o-${n}-noche`, `url(#metal-${n}-noche)`) + pinta(`b-${n}`, '#fff');
};
const suelto = (id, x) => ['L', 'D'].map((m, k) => {
  const t = x[m], u = id + (k ? '-noche' : '');
  return `<linearGradient id="gr-${u}" gradientUnits="userSpaceOnUse" x1="6" y1="4" x2="58" y2="60">${[0, .3, .5, .7, 1].map((o, n) => `<stop offset="${o}" stop-color="${t[n]}"/>`).join('')}</linearGradient><mask id="ma-${u}" maskUnits="userSpaceOnUse" x="-4" y="-4" width="72" height="72">${x.d}</mask><symbol id="o-${u}" viewBox="0 0 64 64"><rect x="-4" y="-4" width="72" height="72" fill="url(#gr-${u})" mask="url(#ma-${u})"/></symbol>`;
}).join('');
const PROPIOS = ['celular', 'parte-copia', 'parte-config', 'internet'];
const defs = isotipo + `<defs>${PROPIOS.map(n => metal(n) + metal(n + '-noche')).join('')}<linearGradient id="g-oro" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#ffe9a6"/><stop offset="1" stop-color="#c98a12"/></linearGradient></defs>`
  + PROPIOS.map(propio).join('') + suelto('foto', reg['Leer documento']) + `<symbol id="o-papel" viewBox="0 0 64 64"><mask id="ma-papel" maskUnits="userSpaceOnUse" x="-4" y="-4" width="72" height="72">${reg['Leer documento'].d}</mask><rect x="-4" y="-4" width="72" height="72" fill="currentColor" mask="url(#ma-papel)"/></symbol>` + suelto('voz', reg['Hablar']);
const datos = { cuerpo: [webp('assets/tino/tino-balcon-dia.webp'), webp('assets/tino/tino-balcon-noche.webp')], mano: [webp('assets/tino/tino-balcon-f-dia.webp'), webp('assets/tino/tino-balcon-f-noche.webp')] };
const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>El viaje de tus datos</title>
<meta name="claude:search" content="Muestra para tocar de un recorrido de privacidad de Finko, parada por parada. En cada una se decide si seguir o parar, y se ve a dónde viaja la información.">
<style>
@font-face{font-family:Onest;src:url(${uri('assets/fonts/onest-variable.woff2', 'font/woff2')});font-weight:100 900}
:root{--grano-dia:${leer('styles/claro.css').toString().match(/--grano: (url\("[^"]*"\))/)[1]};--grano-noche:${leer('styles/oscuro.css').toString().match(/--grano: (url\("[^"]*"\))/)[1]}}
*{box-sizing:border-box;margin:0;padding:0;border:0;font:inherit;color:inherit}
body{font-family:Onest,system-ui,sans-serif;background:#d8d2c4;color:#222;padding:12px 8px 24px}body.o{background:#0b1119}b{font-weight:800}button{cursor:pointer;background:none}
.mando{display:flex;justify-content:center;margin-bottom:12px}.mando button{min-height:44px;padding:0 20px;border-radius:22px;background:#fffaf1;color:#0d3327;font-weight:800;box-shadow:0 4px 8px -3px rgba(0,0,0,.3)}
.marco{margin:0 auto;width:393px;height:812px}
.tel{--fondo:var(--grano-dia),radial-gradient(130% 55% at 50% 0,rgba(255,252,245,.5),transparent),#eed8ba;--saludo:#0c5a3f;--tinta:#0f3d2b;--letra:#0f3d2b;--hoja:var(--grano-dia),linear-gradient(#f3dfbf,#eed6b1);--esquina:rgba(92,54,18,.1);--esquina-honda:inset 0 2px 5px rgba(92,54,18,.22),0 1px 0 rgba(255,255,255,.45);--sombra:0 -7px 16px -4px rgba(92,54,18,.4),0 -2px 4px rgba(92,54,18,.18);--linea:rgba(92,54,18,.24);--tecla:linear-gradient(#f8e8cc,#f0dab6);--flota:0 5px 9px -3px rgba(92,54,18,.45),inset 0 1px 0 #fff;--arena:#e4c89d;--arena-letra:#5a4a2b;--seguir:linear-gradient(100deg,#83c58a,#a9db98);--seguir-letra:#0c3a29;--franja:linear-gradient(#dcbd8e,#e4c89d);--franja-honda:inset 0 6px 9px -4px rgba(92,54,18,.42);
 width:393px;height:812px;overflow:hidden;position:relative;display:flex;flex-direction:column;border-radius:28px;color:var(--tinta);background:var(--fondo);user-select:none;transform-origin:top left}
.o .tel{--fondo:var(--grano-noche),radial-gradient(110% 60% at 50% 0,#34506f,transparent 75%),linear-gradient(180deg,#22374f,#17273c 55%,#0e1927);--saludo:#f6cf62;--tinta:#fff;--letra:#f3f7f4;--hoja:#323b44;--esquina:rgba(8,18,30,.42);--esquina-honda:inset 0 6px 12px rgba(0,0,0,.5);--sombra:0 -8px 20px -2px rgba(0,4,8,.85);--linea:rgba(165,198,228,.26);--tecla:linear-gradient(#49545e,#3b454e);--flota:0 6px 11px -3px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.17);--arena:#3b454e;--arena-letra:#b6c5d5;--seguir:linear-gradient(100deg,#48a07a,#66bb92);--seguir-letra:#08281d;--franja:linear-gradient(#0d1828,#121f33);--franja-honda:inset 0 6px 9px -4px rgba(0,4,12,.85)}
.cielo{flex:1 0 0;min-height:0;display:flex;flex-direction:column;margin-bottom:-34px;padding-bottom:34px;position:relative}
.esq{position:absolute;z-index:6;top:0;width:66px;height:59px;display:grid;place-items:center;background:var(--esquina);box-shadow:var(--esquina-honda);font-size:30px;font-weight:800}
.volver{left:0;border-radius:0 0 34px 0}.x{right:0;border-radius:0 0 0 34px;font-size:24px}
.logo{width:36px;height:42px;display:block;margin:32px auto 0;flex:none;filter:drop-shadow(0 2px 2px rgba(0,0,0,.25))}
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
.mitades{display:flex;margin-top:16px}.mitades button{flex:1;color:#fff!important;height:96px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;background:var(--seguir);color:var(--seguir-letra);font-size:19px;font-weight:800}.mitades button:first-child{background:linear-gradient(160deg,#3864b5,#113a84)}.mitades button+button{background:linear-gradient(160deg,#2c8069,#0f4536)}.mitades button:active{box-shadow:inset 0 6px 12px -2px rgba(0,40,20,.55)}.mitades svg{width:46px;height:46px;filter:drop-shadow(0 3px 3px rgba(0,0,0,.45))}
.franja{display:flex;height:70px;background:var(--franja);box-shadow:var(--franja-honda);font-size:16px;font-weight:650}.franja button{flex:1}.franja button+button{border-left:1.5px solid var(--linea)}
/* El viaje de cada parada: centrado y parejo, sin cuadros */
.viaje{position:absolute;left:0;right:0;top:50%;height:250px;margin-top:-118px}
.obj{position:absolute;filter:drop-shadow(0 4px 0 var(--canto)) drop-shadow(0 12px 9px rgba(0,0,0,.28));animation:flota 3.2s ease-in-out infinite}@keyframes flota{50%{transform:translateY(-6px)}}
.de{width:104px;height:104px;left:32px;top:72px;animation:none}.hasta{width:136px;height:136px;left:222px;top:56px}.solo{width:172px;height:172px;left:50%;margin-left:-86px;top:24px;animation-duration:4s}
.camino{position:absolute;left:0;top:0;width:393px;height:250px;overflow:visible}
.nombre{position:absolute;top:204px;text-align:center;font-size:18px;font-weight:800;color:var(--tinta)}.n-de{left:14px;width:140px}.n-hasta{left:200px;width:180px}.n-solo{left:0;right:0;top:214px}
.cel{--c:#163fb5}.copia{--c:#14614a}.foto{--c:#7a5600}.voz{--c:#a02c24}.mandas{--c:#5d5341}
.o .cel{--c:#b9ceff}.o .copia{--c:#8fe0c2}.o .foto{--c:#ffd873}.o .voz{--c:#ffb3aa}.o .mandas{--c:#e0d5bb}
.k-celular{--canto:#092049}.k-parte-copia{--canto:#01271d}.k-parte-config{--canto:#242018}.k-foto{--canto:#483200}.k-voz{--canto:#5c120d}
.o .k-celular{--canto:#1c3b72}.o .k-parte-copia{--canto:#114235}.o .k-parte-config{--canto:#3f392e}.o .k-foto{--canto:#5b4206}.o .k-voz{--canto:#732520}
.parada .dato{height:176px;display:flex;flex-direction:column;justify-content:center;gap:6px}.parada .dato strong{color:var(--c);font-size:28px;margin:0}.dato p{text-wrap:balance}.dato .tip{font-weight:800;color:var(--c);margin-top:4px}
.parada .banda{margin-top:4px}
/* Leer todo */
.todo{flex:1;min-height:0;display:flex;flex-direction:column}.todo header{flex:none;position:relative;height:166px}.todo h1{margin-top:12px}
.lista{flex:1;min-height:0;overflow-y:auto;scrollbar-width:none;background:var(--hoja);border-radius:28px 28px 0 0;box-shadow:var(--sombra);color:var(--letra)}
.lista button{display:flex;align-items:center;gap:14px;width:100%;height:63.5px;padding:0 20px;text-align:left;font-size:17px;font-weight:700}.lista button+button{border-top:1.5px solid var(--linea)}.lista button svg{width:34px;height:34px;flex:none;fill:currentColor;color:var(--c)}.lista button span{flex:1;line-height:1.2}.lista button em{font-style:normal;font-size:22px;opacity:.6}
.todo .banda{flex:none;margin:0;height:64px;background:var(--arena)}.todo .franja{flex:none;height:64px;color:var(--letra)}.todo .lista:has(.texto){box-shadow:var(--sombra)}.grupos section+section{border-top:6px solid var(--arena)}.grupos h3{display:flex;align-items:center;gap:12px;height:54px;padding:4px 20px 0;font-size:19px;font-weight:800;color:var(--c)}.grupos h3 svg{width:32px;height:32px;filter:drop-shadow(0 2px 0 var(--canto))}.lista.grupos button{height:46px;padding:0 20px 0 64px;font-size:15.5px;font-weight:600}.lista.grupos button+button{border-top:1px solid var(--linea)}.grupos section:last-child{padding-bottom:10px}.obj.apagado{opacity:.4;animation:none}.k-internet{--canto:#022e41}.o .k-internet{--canto:#0f4f6e}.sinred{--c:#8a4d00}.o .sinred{--c:#ffc871}.sinred .banda{height:84px}.dos{display:flex;gap:34px}.dos svg{width:124px;height:124px;filter:drop-shadow(0 6px 0 rgba(0,0,0,.26))}.mitades.docs svg{color:#fff}.mitades.docs button:first-child{background:linear-gradient(160deg,#9a7212,#5e4300)}.mitades.docs button+button{background:linear-gradient(160deg,#3864b5,#113a84)}
.corta header{height:150px!important}.corta .claves{list-style:none;padding:14px 20px 12px;border-bottom:6px solid var(--arena)}.corta .claves li{font-size:15px;font-weight:600;line-height:1.35;padding-left:16px;position:relative;margin-bottom:3px}.corta .claves li:before{content:'';position:absolute;left:0;top:8px;width:7px;height:7px;border-radius:50%;background:var(--saludo)}.corta .grupos h3{height:46px}.corta .lista.grupos button{height:42px}
.cambio header{height:200px!important}.cambio .saludo{margin-top:12px}.cambio .lista{display:flex;flex-direction:column;overflow:hidden}.cambio ul{list-style:none;flex:1;display:flex;flex-direction:column;justify-content:center}.cambio li{display:flex;align-items:center;gap:18px;padding:0 24px;flex:1;max-height:92px;font-size:17px;font-weight:600;line-height:1.35}.cambio li+li{border-top:1px solid var(--linea)}.cambio li svg{width:46px;height:46px;flex:none;filter:drop-shadow(0 2px 0 var(--canto))}
.lista .acepto{display:flex;align-items:center;gap:14px;height:86px;padding:0 22px;text-align:left;font-size:16px;font-weight:600;line-height:1.35;border-top:6px solid var(--arena)}.acepto i{flex:none;width:44px;height:44px;border-radius:14px;background:var(--arena);box-shadow:inset 0 4px 8px -2px rgba(60,30,0,.5)}.todo .franja{flex:none}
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
 cel:{k:'cel',o:'celular',t:'Tu celular',w:'Aquí se queda',d:['Tus cuentas, gastos, deudas y ahorros','Si lo pierdes, solo los salva un respaldo'],tip:'Puedes ponerle un PIN a Finko'},
 copia:{k:'copia',o:'parte-copia',t:'La copia',lugar:'Brasil',w:'Viaja a Brasil',d:['La guarda la empresa Supabase','Van los números de cuenta y llaves que anotes'],tip:'Tu PIN y tus fotos no van'},
 foto:{k:'foto',o:'foto',t:'La foto de un recibo',lugar:'Estados Unidos',w:'Llega a Estados Unidos',d:['Pasa por Brasil y la lee la inteligencia artificial de Groq','Groq puede guardarla hasta 30 días si hay una falla o un abuso'],tip:'Si no quieres que salga, anota a mano'},
 voz:{k:'voz',o:'voz',t:'Tu voz',lugar:'Google o Apple',w:'Puede salir',d:['Tu navegador puede enviarla para volverla texto','Finko no guarda el audio'],tip:'Si no quieres que salga, anota a mano'},
 mandas:{k:'mandas',o:'parte-config',t:'Tú mandas',w:'Borra cuando quieras',d:['Sin publicidad y sin vender tus datos'],tip:'Todo está en Ajustes'}};
const ruta=()=>(cuenta?['cel','copia','foto','voz','mandas']:['cel','foto','voz','mandas']).map(k=>TODAS[k]);
TODAS.mandas.quien=()=>cuenta?'Ninguna otra cuenta ve lo tuyo. Quien administra Finko podría entrar si pides ayuda o lo exige la ley':'Lo ve solo quien use tu celular';
const obj=(id,cls)=>'<svg class="obj k-'+id+' '+cls+'"><use href="#o-'+id+(document.body.classList.contains('o')?'-noche':'')+'" width="100%" height="100%"/></svg>';
const arriba=(saludo,titulo,cls)=>'<button class="esq volver" data-a="atras" aria-label="Volver">‹</button><button class="esq x" data-a="cerrar" aria-label="Cerrar">✕</button><div class="cielo '+(cls||'')+'"><svg class="logo" viewBox="0 0 799.26 940.9"><use href="#id-isotipo-metal"/></svg><p class="saludo">'+saludo+'</p><h1>'+titulo+'</h1>';
const tino=()=>{const n=document.body.classList.contains('o')?1:0;return '<div class="escena"><img class="tino" src="'+TINO.cuerpo[n]+'" alt="Tino"><img class="tino mano" src="'+TINO.mano[n]+'" alt=""></div></div>'};
const franja=(a,ta)=>'<div class="franja"><button data-a="'+a+'">'+ta+'</button><button data-a="leer">Leer todo ›</button></div>';
const banda=(a,texto,de,hasta)=>'<button class="banda'+(hasta>=1?' llena':'')+'" data-a="'+a+'"><i style="--de:'+de*100+'%;--a:'+hasta*100+'%"></i><span>'+texto+'</span></button>';
function inicio(){return arriba('Tus datos son tuyos','¿Hacemos el viaje?')+tino()+'<main class="hoja"><div class="dato"><strong>¿Cómo usas Finko?</strong><p>El camino cambia según tu respuesta</p></div><div class="mitades"><button data-a="sin"><svg><use href="#b-celular"/></svg>Sin cuenta</button><button data-a="con"><svg><use href="#b-parte-copia"/></svg>Con cuenta</button></div>'+franja('cerrar','Ahora no')+'</main>'}
function fin(){
 const r=ruta(),faltan=r.length-paso-1;
 if(parado&&faltan)return arriba('Hasta aquí está bien','Seguimos cuando quieras')+tino()+'<main class="hoja"><div class="dato"><strong>'+(faltan===1?'Queda una parada':'Quedan '+faltan+' paradas')+'</strong><p>El viaje queda en Ajustes</p></div>'+banda('seguir','Seguir el viaje',(paso+1)/r.length,(paso+1)/r.length)+franja('cerrar','Salir')+'</main>';
 return arriba('Fin del viaje','¡Ya lo sabes!')+tino()+'<main class="hoja"><div class="dato"><strong>'+(cuenta?3:2)+' cosas pueden salir</strong><p>'+(cuenta?'La copia, la foto y la voz':'La foto y la voz')+'</p></div>'+banda('cerrar','Listo',1,1)+franja('repetir','Repetir el viaje')+'</main>';
}
function escena(x){
 if(!x.lugar)return '<div class="escena"><div class="viaje">'+obj(x.o,'solo')+'<div class="nombre n-solo">'+(x.k==='cel'?'Se queda contigo':'Tú decides')+'</div></div></div></div>';
 const c='M88 70 C125 8 215 8 262 58';
 return '<div class="escena"><div class="viaje"><svg class="camino" viewBox="0 0 393 250"><path d="'+c+'" fill="none" stroke="var(--tinta)" stroke-opacity=".5" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 13"/><circle r="10" fill="url(#g-oro)"><animateMotion dur="1.8s" repeatCount="indefinite" path="'+c+'"/></circle></svg>'+obj('celular','de')+obj(x.o,'hasta')+'<div class="nombre n-de">Tu celular</div><div class="nombre n-hasta">'+x.lugar+'</div></div></div></div>';
}
function parada(){
 const r=ruta(),x=r[paso],ultima=paso===r.length-1;
 return '<div class="parada '+x.k+'" style="display:contents">'+arriba('Parada '+(paso+1)+' de '+r.length,x.t,'suave')+escena(x)+'<main class="hoja"><div class="dato"><strong>'+x.w+'</strong>'+x.d.concat(x.quien?[x.quien()]:[]).map(t=>'<p>'+t+'</p>').join('')+'<p class="tip">'+x.tip+'</p></div>'+
 banda('seguir',ultima?'Terminar el viaje':'Seguir el viaje',antes,(paso+1)/r.length)+franja('parar','Hasta aquí')+'</main></div>';
}
const GRUPOS=[['cel','celular','Lo que se guarda',[0,1,9]],['voz','voz','Lo que sale y quién lo ve',[2,3,4,5]],['mandas','parte-config','Lo que tú decides',[6,7,8]]];
const ORD=GRUPOS.flatMap(g=>g[3]);
const ICS=[['p-parte-apartados','mandas'],['p-celular','cel'],['p-parte-copia','copia'],['p-parte-analisis','foto'],['p-parte-personales','voz'],['p-familia','foto'],['p-parte-fondo','mandas'],['p-seguros','copia'],['p-administracion','cel'],['p-parte-agenda','mandas']];
function todo(){
 const cab='<div class="todo"><header><button class="esq volver" data-a="atras" aria-label="Volver">‹</button><button class="esq x" data-a="cerrar" aria-label="Cerrar">✕</button><svg class="logo" viewBox="0 0 799.26 940.9"><use href="#id-isotipo-metal"/></svg><h1>'+(abierta===null?'Todo sobre tus datos':'Pregunta '+(ORD.indexOf(abierta)+1)+' de '+SEC.length)+'</h1></header>';
 if(abierta!==null){const pos=ORD.indexOf(abierta),ult=pos===SEC.length-1;return cab+'<div class="lista"><div class="texto"><h2>'+SEC[abierta].titulo+'</h2>'+SEC[abierta].cuerpo+'</div></div>'+banda(ult?'lista':'otra',ult?'Volver a las preguntas':'Siguiente pregunta',pos/SEC.length,(pos+1)/SEC.length)+'<div class="franja"><button data-a="lista">Todas las preguntas</button><button data-a="cerrar">Salir</button></div></div>';}
 const n=document.body.classList.contains('o')?'-noche':'';
 return cab+'<div class="lista grupos">'+GRUPOS.map(g=>'<section class="'+g[0]+'"><h3><svg class="k-'+g[1]+'"><use href="#o-'+g[1]+n+'"/></svg>'+g[2]+'</h3>'+g[3].map(q=>'<button data-s="'+q+'"><span>'+SEC[q].titulo+'</span><em>›</em></button>').join('')+'</section>').join('')+'</div></div>';
}
// "Sin internet, abre los términos", con la forma del viaje (se ve con #sin-internet)
function sinRed(){
 return '<div class="parada sinred" style="display:contents">'+arriba('Lo que aceptas','Términos de uso')+'<div class="escena"><div class="viaje"><svg class="camino" viewBox="0 0 393 250"><path d="M88 70 C112 30 150 18 178 22" fill="none" stroke="var(--tinta)" stroke-opacity=".5" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 13"/><path d="M228 25 C242 30 254 42 262 56" fill="none" stroke="var(--tinta)" stroke-opacity=".18" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 13"/></svg>'+obj('celular','de')+obj('internet','hasta apagado')+'<div class="nombre n-de">Tu celular</div><div class="nombre n-hasta">Sin señal</div></div></div></div><main class="hoja"><div class="dato"><strong>No hay internet</strong><p>Conéctate para leer los términos</p></div>'+banda('red','Intentar otra vez',1,1)+'</main></div>';
}
// Lo demás que se acepta, con la forma del viaje (se ven con #aceptas, #terminos, #terminos-q y #cambio)
const TER=${JSON.stringify(terminos)},CLAVES=${JSON.stringify(claves)};
const GT=[['mandas','parte-config','Qué es Finko',[0,6,7]],['cel','celular','Tú y tu cuenta',[3,4,2]],['foto','foto','Lo que debes saber',[1,5,8]]];
const ORDT=GT.flatMap(g=>g[3]);
const esquinas='<button class="esq volver" aria-label="Volver">‹</button><button class="esq x" aria-label="Cerrar">✕</button>';
const logo='<svg class="logo" viewBox="0 0 799.26 940.9"><use href="#id-isotipo-metal"/></svg>';
const noche=()=>document.body.classList.contains('o')?'-noche':'';
const icono=k=>'<svg class="k-'+k+'"><use href="#o-'+k+noche()+'"/></svg>';
function aceptas(){return arriba('Antes de aceptar','Lo que aceptas')+'<div style="flex:1;display:flex;align-items:center;justify-content:center"><div class="dos">'+icono('foto')+icono('celular')+'</div></div><main class="hoja"><div class="dato"><strong>¿Qué quieres leer?</strong><p>Corto y por preguntas</p></div><div class="mitades docs"><button><svg viewBox="0 0 64 64"><use href="#o-papel"/></svg>Términos de uso</button><button><svg><use href="#b-celular"/></svg>Tus datos</button></div></main>'}
function listaT(){return '<div class="todo corta"><header>'+esquinas+logo+'<h1>Términos de uso</h1></header><div class="lista grupos"><ul class="claves">'+CLAVES.map(c=>'<li>'+c+'</li>').join('')+'</ul>'+GT.map(g=>'<section class="'+g[0]+'"><h3>'+icono(g[1])+g[2]+'</h3>'+g[3].map(q=>'<button><span>'+TER[q].titulo+'</span><em>›</em></button>').join('')+'</section>').join('')+'</div></div>'}
function preguntaT(){const q=1,pos=ORDT.indexOf(q);return '<div class="todo"><header>'+esquinas+logo+'<h1>Pregunta '+(pos+1)+' de '+TER.length+'</h1></header><div class="lista"><div class="texto"><h2>'+TER[q].titulo+'</h2>'+TER[q].cuerpo+'</div></div>'+banda('x','Siguiente pregunta',pos/TER.length,(pos+1)/TER.length)+'<div class="franja"><button>Todas las preguntas</button><button>Salir</button></div></div>'}
function cambio(){const C=[['parte-config','Los términos ahora son cortos, por preguntas'],['parte-copia','Si creas una cuenta, queda una copia en la nube'],['foto','La foto de un recibo se lee fuera de tu celular'],['voz','“Hablar” usa el servicio de voz de tu navegador']];
 return '<div class="todo cambio"><header>'+logo+'<p class="saludo">¡Hola, Laura!</p><h1>Lo que cambió</h1></header><div class="lista"><ul>'+C.map(c=>'<li>'+icono(c[0])+'<span>'+c[1]+'</span></li>').join('')+'</ul><button class="acepto"><i></i><span>Acepto los términos y el tratamiento de mis datos</span></button></div>'+banda('x','Aceptar y continuar',0,0)+'<div class="franja"><button>Términos de uso ›</button><button>Tus datos ›</button></div></div>'}
const VISTAS={'#sin-internet':sinRed,'#aceptas':aceptas,'#terminos':listaT,'#terminos-q':preguntaT,'#cambio':cambio};
function pinta(){
 const v=VISTAS[location.hash]?VISTAS[location.hash]():leer?todo():cuenta===null?inicio():(parado||paso>=ruta().length)?fin():parada();
 tel.innerHTML=v;antes=cuenta===null?0:Math.min(1,(paso+1)/ruta().length);
 tema.textContent=document.body.classList.contains('o')?'Ver de día':'Ver de noche';
}
const reinicia=()=>{cuenta=null;paso=0;parado=false;antes=0;leer=false;abierta=null};
tema.onclick=()=>{document.body.classList.toggle('o');pinta()};
tel.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
 if(b.dataset.s!==undefined)abierta=+b.dataset.s;
 else if(a==='leer'){leer=true;abierta=null}
 else if(a==='otra')abierta=ORD[ORD.indexOf(abierta)+1];
 else if(a==='lista')abierta=null;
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
