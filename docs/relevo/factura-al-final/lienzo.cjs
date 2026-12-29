const {chromium}=require('playwright');const fs=require('fs');
// Dibuja la pagina "3 Registrar" del lienzo con muestra.html, mientras no este en la app.
// Uso, desde la raiz: node docs/relevo/factura-al-final/lienzo.cjs <carpeta>. Deja <carpeta>/project y nuevo.json,
// con los tableros (T) y las notas (N) que se unen a canvas.json. Reglas: docs/relevo/lienzo-al-dia.md
const S=require('path').resolve(process.argv[2]||'lienzo');fs.mkdirSync(S+'/project/registrar',{recursive:true});
const src=fs.readFileSync('scripts/lienzo.mjs','utf8');
const LETRA='/_blob/0e66619a8cdf59660c3deef7cc9a995a';
const corte=src.slice(src.indexOf('const telefono ='),src.indexOf('function tableroSugerencia'))+src.slice(src.indexOf('const documento ='),src.indexOf('// ── EL ÍNDICE'));
const PAPEL={claro:{fondo:'#E9ECE6',tinta:'#17201D',apoyo:'#4A554F'},oscuro:{fondo:'#16211D',tinta:'#EEF3F0',apoyo:'#B4C0BA'}};
const esc=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const {tableroGrupo,tableroTocar,documento}=new Function('PAPEL','esc','LETRA',corte.replace(/Por mejorar: sugerencia \$\{x\.mejora\}/,'${esc(x.mejora)}')+';return{tableroGrupo,tableroTocar,documento}')(PAPEL,esc,LETRA);
const P=S+'/project/',img=(id,t)=>`registrar/${id}-${t}.jpg`;
const K=s=>s.split(' ').map(k=>`[data-k="${k}"]`),es=k=>`[data-es=${k}]`,x=k=>`#extra [data-x=${k}]`,v=k=>`.rej [data-v="${k}"]`,ok='#b-ok';
const G=[es('gasto'),x('mano')],GV=[...G,...K('1 8 000')],GC=[...GV,ok,v('Restaurantes')],GF=[...GC,v('Nequi'),ok];
const FI=['#a-x','#b-fij','#b-mas'],FV=[...FI,x('mano'),...K('1 2 0 000')],FQ=[...FV,ok,v('Internet')],FD=[...FQ,...K('6')];
const f=(id,titulo,dice,h,toca={},o={})=>({id,titulo,dice,h,toca,...o});
const falta='Falta el dibujo de Tino';
const grupos=[
{id:'empezar',titulo:'1. Qué y cómo, desde Inicio',pasos:[
 f('que','Tocó el + en Inicio','Primero, qué quiere anotar. Cada cuadro lleva el color de su sección, un dibujo y una frase.',[],{[es('gasto')]:'como-gasto',[es('ingreso')]:'como-ingreso',[es('prestamo')]:'como-prestamo',[es('retiro')]:'como-retiro',[es('transf')]:'como-transf'}),
 f('como-gasto','Tocó “Gasté”','Después, cómo lo anota. Gasté va en el café de Día a día.',[es('gasto')],{'#b-x':'que',[x('voz')]:'voz',[x('doc')]:'doc',[x('msj')]:'mensaje',[x('mano')]:'cuanto'},{mejora:falta}),
 f('como-ingreso','Tocó “Me llegó”','El azul de Mis cuentas. Igual en Retiré y Transferí.',[es('ingreso')],{'#b-x':'que',[x('mano')]:'ingreso'}),
 f('como-prestamo','Tocó “Presté”','El violeta de Me deben.',[es('prestamo')],{'#b-x':'que',[x('mano')]:'prestamo'}),
]},
{id:'rapido',titulo:'2. Hablar, leer o pegar un mensaje',pasos:[
 f('voz','Tocó “Hablar”','Le muestra cómo decirlo: qué, cuánto y con qué. El micrófono lo enciende la persona.',[es('gasto'),x('voz')],{'#v-x':'como-gasto','#v-ok':'oye'}),
 f('oye','Mientras habla','Dice qué entendió y qué falta.',[es('gasto'),x('voz'),'#v-ok',1000],{'#v-x':'como-gasto','#v-ok':'oyo'}),
 f('oyo','Terminó de hablar','Todo queda lleno. Solo revisa y aprueba.',[es('gasto'),x('voz'),'#v-ok',2900,'#v-ok'],{'#b-ok':'factura-voz'}),
 f('doc','Tocó “Leer documento”','Toma la foto o escoge el archivo.',[es('gasto'),x('doc')],{'#b-tx':'como-gasto','[data-fue=foto]':'leido'}),
 f('leido','Finko leyó la factura','Los datos ya están puestos. La persona corrige, no llena.',[es('gasto'),x('doc'),'[data-fue=foto]']),
 f('mensaje','Pegó un mensaje del banco','Finko saca el valor, la categoría y la cuenta.',[es('gasto'),x('msj')]),
]},
{id:'mano',titulo:'3. A mano, tres preguntas',pasos:[
 f('cuanto','¿Cuánto fue?','La respuesta va en grande. Arriba se lee; abajo se toca.',G,{'#b-x':'como-gasto','[data-k="1"]':'valor'}),
 f('valor','Escribió el valor','Los puntos se ponen solos.',GV,{'#b-x':'que',[ok]:'categoria'}),
 f('categoria','¿En qué fue?','Escoge una categoría, o le pone nombre.',[...GV,ok],{'#b-x':'valor',[v('Restaurantes')]:'cuenta','[data-v="*"]':'mas'}),
 f('mas','Tocó “Ver más”','Todas las categorías.',[...GV,ok,'[data-v="*"]'],{'#b-tx':'categoria',[v('Restaurantes')]:'cuenta'}),
 f('cuenta','¿Con qué pagaste?','Cada cuenta dice cuánto tiene. Ya está completo.',GC,{'#b-x':'categoria',[v('Nequi')]:'listo',[ok]:'factura'}),
 f('listo','Cambió la cuenta','Dice cuánto le queda. “Aprobar” lo guarda.',[...GC,v('Nequi')],{'#b-x':'categoria',[ok]:'factura'}),
]},
{id:'factura',titulo:'4. La factura, al aprobar',pasos:[
 f('sale','Sale la factura','La primera vez se imprime despacio. Después, rápido.',[...GF,520],{},{mov:1}),
 f('factura','Cae el sello','“Anotado”, con la fecha. El papel va sin íconos y cada dato en su casilla.',[...GF,2000],{'[data-a=donde]':'lista','[data-a=deshacer]':'deshecho','[data-a=otro]':'que'}),
 f('lista','Tocó “Ver dónde quedó”','El papel se enrolla y queda en Día a día.',[...GF,2000,'[data-a=donde]',900],{'.fila':'abre'}),
 f('abre','Tocó un registro','Se abre la misma factura, ya sellada. Ahí se corrige o se borra.',[...GF,2000,'[data-a=donde]',900,'.fila',900],{'[data-a=cerrar]':'lista'}),
 f('deshecho','Tocó “Deshacer”','No queda anotado, y los datos siguen para corregirlos.',[...GF,2000,'[data-a=deshacer]'],{}),
]},
{id:'cuentas',titulo:'5. Me llegó, Presté, Retiré y Transferí',pasos:[
 f('ingreso','Me llegó','¿Cuánto te llegó?, ¿de qué fue? y ¿a dónde llegó?',[es('ingreso'),x('mano'),...K('1 2 0 000')],{'#b-x':'que'}),
 f('ingreso-de','¿De qué fue?','Lo más común ya está. Lo demás se escribe.',[es('ingreso'),x('mano'),...K('1 2 0 000'),ok]),
 f('prestamo','Presté','¿Cuánto prestaste?, ¿a quién? y ¿de dónde salió?',[es('prestamo'),x('mano'),...K('5 0 000'),ok]),
 f('como-retiro','Tocó “Retiré”','Del banco a efectivo. Por eso la última respuesta ya está puesta.',[es('retiro')],{'#b-x':'que',[x('mano')]:'retiro'}),
 f('retiro','Retiré','¿De dónde lo sacaste?',[es('retiro'),x('mano'),...K('2 0 0 000'),'[data-paso="1"]']),
 f('como-transf','Tocó “Transferí”','Entre sus propias cuentas.',[es('transf')],{'#b-x':'que',[x('mano')]:'transf'}),
 f('transf','Transferí','¿De dónde salió? y ¿a dónde llegó?',[es('transf'),x('mano'),...K('1 0 0 000'),'[data-paso="1"]']),
 f('factura-ingreso','La factura de Me llegó','Dice cuánto tiene ahora esa cuenta.',[es('ingreso'),x('mano'),...K('1 2 0 000'),ok,v('Una venta'),ok,2000]),
]},
{id:'fijos',titulo:'6. Desde una sección: Fijos',pasos:[
 f('fijo-como','Tocó el + en Fijos','Va directo a cómo: ya se sabe qué anota. El color es el de Fijos.',FI),
 f('fijo-que','¿Qué pago es?','Las opciones son las de esa sección.',[...FV,ok]),
 f('fijo-dia','¿Qué día se paga?','Escribe solo el día.',FD),
 f('fijo-factura','La factura del fijo','Dice que se paga cada mes. Queda en Fijos.',[...FD,ok,2000]),
]},
{id:'errores',titulo:'7. Si se equivoca, y casos extremos',pasos:[
 f('sin-valor','Siguió sin escribir cuánto','Lo pide ahí mismo.',[...G,ok]),
 f('sin-que','No escogió en qué fue','Le dice dónde escogerlo.',[...GV,ok,ok]),
 f('no-alcanza','En esa cuenta no alcanza','Dice cuánto hay, para que escoja otra.',[...G,...K('9 0 0 000'),ok,v('Mercado'),v('Nequi')]),
 f('muy-grande','Un valor muy grande','No deja seguir escribiendo.',[...G,...K('9 9 9 9 9 9 9 9 9 9 9')]),
 f('salio','Cerró a la mitad','No se pierde: puede seguir llenándolo.',[...GV,'#b-x','#a-x']),
 f('larga','Un nombre larguísimo','Con foto y una corrección. El papel se aprieta y cabe completo.',[...GF,2000,'LARGA']),
]},
{id:'tamanos',titulo:'8. En otros celulares',soloClaro:1,pasos:[
 ...[[320,568],[360,640],[430,932]].flatMap(([w,h])=>[
  f(`t${w}-que`,`${w} de ancho`,w<430?'La información va primero. Tino sale solo si cabe grande.':'Tino, en proporción.',[],{},{ancho:w,alto:h}),
  f(`t${w}-factura`,`Factura en ${w}`,'Cabe completa.',[...GF,2000],{},{ancho:w,alto:h})]),
]}];
const HTML=fs.readFileSync(__dirname+'/muestra.html','utf8').replace('const arranca=d=>{','window.papel=papel;const arranca=d=>{');fs.writeFileSync(S+'/muestra.html',HTML);
(async()=>{
const b=await chromium.launch();const zonas={},mal=[];
const todos=grupos.flatMap(g=>g.pasos);todos.forEach(p=>Object.values(p.toca).forEach(t=>{if(t!='factura-voz'&&!todos.some(q=>q.id==t))mal.push('sin destino '+t)}));
todos.find(p=>p.id=='oyo').toca={'#b-ok':'factura'};
const cola=grupos.flatMap(g=>g.pasos.flatMap(p=>(g.soloClaro?['claro']:['claro','oscuro']).map(t=>[p,t])));
await Promise.all([1,2,3,4,5,6].map(async()=>{for(let c;c=cola.shift();){const[p,t]=c;const q=await b.newPage({viewport:{width:p.ancho||393,height:p.alto||873},deviceScaleFactor:1.5,isMobile:true,hasTouch:true,colorScheme:t=='claro'?'light':'dark'});q.setDefaultTimeout(4000);q.on('pageerror',e=>mal.push(p.id+' '+e.message));
 try{await q.goto('file://'+S+'/muestra.html');await q.evaluate(()=>document.fonts.ready);await q.waitForTimeout(250);
 for(const s of p.h){if(typeof s=='number')await q.waitForTimeout(s);else if(s=='LARGA')await q.evaluate(()=>{const z={tipo:'gasto',a:'Restaurantes',b:'Bancolombia',monto:'1234567',dia:0,foto:1,corregida:1,nombre:'Almuerzo de cumpleaños con toda la familia'};z.queda=['Te quedan','$265.433'];document.getElementById('papel').innerHTML=papel(z)});else await q.locator(s+':visible').first().click()}
 if(!p.mov)await q.waitForTimeout(350);
 await q.screenshot({path:P+img(p.id,t),quality:78,type:'jpeg'});
 if(t=='claro')zonas[p.id]=await Promise.all(Object.entries(p.toca).map(async([s,va])=>{const r=await q.locator(s+':visible').first().boundingBox();return{va,x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}}));
 }catch(e){mal.push(p.id+' '+t+' '+String(e).slice(0,160))}await q.close()}}));
// tableros
const r=await b.newPage();const letra=fs.readFileSync('assets/fonts/onest-variable.woff2').toString('base64');
const mide=async h=>{await r.setContent(`<style>@font-face{font-family:Onest;src:url(data:font/woff2;base64,${letra});font-weight:400 800}body{margin:0}</style>${h}`);await r.evaluate(()=>document.fonts.ready);return r.evaluate(()=>Math.ceil(document.body.firstElementChild.getBoundingClientRect().height)+8)};
const T=[];const agrega=async(d,t)=>{const h=t.h||await mide(t.html);fs.writeFileSync(P+d.archivo,documento(d.titulo,t.html,t.w,h,t.clase));T.push({...d,w:t.w,h})};
for(const g of grupos)for(const t of g.soloClaro?['claro']:['claro','oscuro'])await agrega({archivo:`R-${g.id}-${t}.dc.html`,titulo:`3 Registrar · ${g.titulo}, ${t}`,g:g.id,t},tableroGrupo(g,t,img));
await agrega({archivo:'R-tocar.dc.html',titulo:'Tócalo: Registrar',tocar:1},tableroTocar(grupos.filter(g=>!g.soloClaro).flatMap(g=>g.pasos),zonas,img));
const N={},pg='registrar',ti=(id,x,y,text,maxW,size)=>N[`${pg}-${id}`]={kind:'title1',page:pg,x,y,w:240,maxW,text,size};
const nota=(id,x,y,w,size,fill,text)=>N[id]={page:pg,x,y,w,size,fill,text};
N['cambios-registrar-t']={page:pg,x:-3120,y:-215,text:'Cambios',kind:'title1',size:120,w:240,maxW:2040};
nota('cambios-registrar',-3120,0,1000,60,'pink','ESCRIBE AQUÍ lo que quieres cambiar en Registrar:\n\n1. \n2. \n3. ');
nota('cambios-registrar-van',-2080,0,1000,60,'blue','CÓMO VAN (esto lo escribe Claude)\n\nTodavía no hay cambios.');
ti('aprobado',0,-620,'3 Registrar, aprobado: todavía no está en la app',3400,150);
nota('registrar-aprobado-n',3560,-640,900,40,'orange','Aprobado el 28 de diciembre de 2026. Son imágenes de la muestra, no de la app.\n\nCómo es hoy en la app se agrega en su turno. A la izquierda, en claro; a la derecha, en oscuro.');
nota('registrar-pendiente',4540,-640,900,40,'pink','FALTAN DOS DIBUJOS DE TINO\n\n1. Gasté: va donde está la silueta punteada.\n\n2. Carro, con la cabrilla completa. Sale en Día a día, no en estas pantallas.');
const xo=Math.max(...T.filter(t=>t.t=='claro').map(t=>t.w))+240;let y=0;
for(const g of grupos){const F=T.filter(t=>t.g==g.id);for(const t of F){t.x=t.t=='claro'?0:xo;t.y=y;ti(`${g.id}-${t.t}`,t.x,y-170,g.soloClaro?g.titulo:`${g.titulo}, en ${t.t}`,Math.max(t.w,1400),96)}y+=Math.max(...F.map(t=>t.h))+360}
const to=T.find(t=>t.tocar);to.x=0;to.y=y;ti('tocar',0,y-170,'Tócalo: recorre todo como en el celular',2400,96);
fs.writeFileSync(S+'/nuevo.json',JSON.stringify({T,N}));
console.log(T.length,'tableros',fs.readdirSync(P+'registrar').length,'imagenes',mal);
// hojas de revision
for(const g of grupos){for(const t of g.soloClaro?['claro']:['claro','oscuro']){await r.setViewportSize({width:g.pasos.length*250,height:560});const im=g.pasos.map(p=>`<img style="height:550px" src="data:image/jpeg;base64,${fs.readFileSync(P+img(p.id,t)).toString('base64')}">`).join('');await r.setContent(`<body style="margin:0;display:flex;gap:4px;background:#888">${im}`);await r.waitForTimeout(150);await r.screenshot({path:`${S}/rev-${g.id}-${t}.png`})}}
await b.close()})()
