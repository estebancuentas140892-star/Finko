// El billete de la app enrollado como un tubito, para el boceto del prompt 46. Uso, desde la raiz: node docs/relevo/tino/billete-enrollado.cjs <salida.png> [escala]
const{chromium}=require('playwright'),path=require('path');(async()=>{const{billete}=await import(path.resolve('docs/relevo/billete/colombiano.mjs'));const b=await chromium.launch(),p=await b.newPage({viewport:{width:760,height:200},deviceScaleFactor:+process.argv[3]||1});
const hat=billete().match(/<g transform="translate\(292 86\) scale\(\.94\)">[\s\S]*?(?=<path d="M240 137)/)[0].replace(/<\/g>\s*$/,'').trim();
const K='stroke="#42180F" stroke-width="13" stroke-linejoin="round" stroke-linecap="round"',V='fill="none" stroke="#14512f" stroke-width="7" stroke-linecap="round"';
// Extremo izquierdo: la boca del rollo, con su espiral. El borde suelto del papel corre a lo largo.
await p.setContent(`<style>body{margin:0}</style><svg width=760 height=200 viewBox="0 0 760 200" xmlns="http://www.w3.org/2000/svg">
<path d="M60 36H696C726 36 740 66 740 100S726 164 696 164H60Z" fill="#edf3dc" ${K}/>
<path d="M66 134H727C720 150 710 157 696 157H66Z" fill="#c3d9a9"/>
<path d="M126 56H706" ${V}/><path d="M126 56C114 80 114 104 122 124" ${V}/>
<ellipse cx="226" cy="93" rx="70" ry="31" fill="#dfeacb" stroke="#14512f" stroke-width="6"/><g fill="none" transform="translate(45 41) scale(.62)">${hat}</g></g>
<path d="M100 129L728 129" fill="none" stroke="#42180F" stroke-width="8"/>
<ellipse cx="60" cy="100" rx="42" ry="64" fill="#c3d9a9" ${K}/><path d="M60 146C34 140 30 76 58 68 84 64 90 120 64 124 48 124 46 92 62 92" fill="none" stroke="#42180F" stroke-width="8" stroke-linecap="round"/></svg>`);
await p.screenshot({path:process.argv[2],omitBackground:true});await b.close()})()
