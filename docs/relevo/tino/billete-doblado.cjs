// El billete de la app doblado en dos, para el boceto del prompt 45. Uso, desde la raiz: node docs/relevo/tino/billete-doblado.cjs <salida.png> [escala]
const{chromium}=require('playwright'),path=require('path');(async()=>{const{billete}=await import(path.resolve('docs/relevo/billete/colombiano.mjs'));const b=await chromium.launch(),p=await b.newPage({viewport:{width:460,height:460},deviceScaleFactor:+process.argv[3]||1});
const hat=billete().match(/<g transform="translate\(292 86\) scale\(\.94\)">[\s\S]*?(?=<path d="M240 137)/)[0].replace(/<\/g>\s*$/,'').trim();
const K='stroke="#42180F" stroke-width="13" stroke-linejoin="round" stroke-linecap="round"';
// El doblez queda arriba: la hoja de atras nace de ahi y se abre un poco a la derecha. Las puntas las tapa la oreja.
await p.setContent(`<style>body{margin:0}</style><svg width=460 height=460 viewBox="0 0 460 460" xmlns="http://www.w3.org/2000/svg"><g transform="translate(215 430)">
<path d="M-70 -312C-20 -342 70 -346 108 -318C138 -292 120 -170 150 0H40L20 -290Z" fill="#b5cf9b" ${K}/><path d="M116 -262C116 -180 114 -100 126 -20" fill="none" stroke="#14512f" stroke-width="7"/>
<path d="M-96 0C-88 -100 -104 -200 -96 -290C-94 -312 -82 -318 -62 -312Q10 -296 74 -312C94 -318 102 -306 100 -288C90 -190 104 -100 96 0Z" fill="#edf3dc" ${K}/>
<path d="M-72 0C-65 -100 -79 -200 -72 -282Q2 -264 76 -282C68 -190 80 -100 73 0" fill="none" stroke="#14512f" stroke-width="7"/><ellipse cx="2" cy="-168" rx="57" ry="74" fill="#dfeacb" stroke="#14512f" stroke-width="7"/><g fill="none" transform="translate(-300 -255) scale(1.03)">${hat}</g></g></svg>`);
await p.screenshot({path:process.argv[2],omitBackground:true});await b.close()})()
