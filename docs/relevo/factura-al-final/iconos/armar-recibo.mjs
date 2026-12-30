// Arma la pagina para escoger el icono de guardar el recibo. Uso: node armar-recibo.mjs salida.html
import {readFileSync,writeFileSync} from 'node:fs';import {IC,C} from './recibo-ideas.mjs';
const col=new Set(['cobre',...Object.values(IC).map(m=>m.color)]);
writeFileSync(process.argv[2],readFileSync(new URL('./escoger-recibo.html',import.meta.url),'utf8').replace('/*IC*/{}',()=>JSON.stringify(IC)).replace('/*C*/{}',()=>JSON.stringify(Object.fromEntries(Object.entries(C).filter(([k])=>col.has(k))))));
