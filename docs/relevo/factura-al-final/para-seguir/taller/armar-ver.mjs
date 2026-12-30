// Arma la pagina para escoger el icono de Ver recibo. Uso: node armar-ver.mjs salida.html
import {readFileSync,writeFileSync} from 'node:fs';import {IC,C} from './ver-ideas.mjs';
writeFileSync(process.argv[2],readFileSync(new URL('./escoger-ver.html',import.meta.url),'utf8').replace('/*IC*/{}',()=>JSON.stringify(IC)).replace('/*C*/{}',()=>JSON.stringify({ocre:C.ocre})));
