const {vent,acos,hoja}=require('./ventana.cjs'),O='/mnt/project-files/anota-donde/';require('fs').mkdirSync(O,{recursive:true});(async()=>{
for(const [t,n] of [['dia','de-dia'],['noche','de-noche']])await hoja(O+n+'.jpg',[['Como está hoy','hoy'],['1. Dos líneas<br>(recomendada)','2'],['2. Una línea','1'],['3. A la izquierda','3']].map(([a,o])=>[a.includes('<br>')?a:a+'<br>&nbsp;',vent({w:393,h:873,t,op:o})]),{dsf:1.5});
const v=(w,h,t,op)=>vent({w,h,t,op});
await hoja(O+'pequenos.jpg',[['320 px, hoy',v(320,568,'dia','hoy')],['320 px, nueva',v(320,568,'dia','1')],['360 px, hoy',v(360,640,'noche','hoy')],['360 px, nueva',v(360,640,'noche','1')],['360 px alto, nueva',v(360,780,'dia','2')],['430 px, nueva',v(430,932,'noche','2')]],{dsf:1.2});
await hoja(O+'acostado.jpg',[['Acostado, de día',acos({w:780,h:360,t:'dia'})],['Pequeño acostado, de noche',acos({w:568,h:320,t:'noche'})]],{dsf:1.5})})()
