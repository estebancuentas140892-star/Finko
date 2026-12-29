// Arma la pagina para escoger los iconos de Registrar. Uso: node armar-anotar.mjs salida.html. Ronda nueva: sumar ideas al final en anotar-ideas.mjs y subir RONDA en la plantilla.
import {readFileSync,writeFileSync} from 'node:fs';import {IC,C} from './anotar-ideas.mjs';
const col=new Set(['cobre',...Object.values(IC).map(m=>m.color)]);
writeFileSync(process.argv[2],readFileSync(new URL('./escoger-anotar.html',import.meta.url),'utf8').replace('/*IC*/{}',()=>JSON.stringify(IC)).replace('/*C*/{}',()=>JSON.stringify(Object.fromEntries(Object.entries(C).filter(([k])=>col.has(k))))));
