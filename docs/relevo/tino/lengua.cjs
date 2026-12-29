// El boceto de la correccion de "Dime cuanto hay": el dibujo de Astrid y, numerado, lo unico que cambia (2026-12-29).
// Uso, desde la raiz: node docs/relevo/tino/lengua.cjs <salida.png>
const{chromium}=require('playwright'),fs=require('fs');const L=fs.readFileSync('assets/fonts/onest-variable.woff2').toString('base64');
const T='data:image/webp;base64,'+fs.readFileSync('docs/relevo/tino/dime-para-corregir.webp').toString('base64');
const R='stroke="#ffe08a" stroke-width="7" stroke-dasharray="16 10" stroke-linecap="round" stroke-linejoin="round"';
const N=[[800,300,'Los ojos bajan al papel: solo se mueven las pupilas'],[385,560,'La boca se cierra en una sonrisa'],[640,690,'La puntita de la lengua asoma por un lado: se la muerde, concentrado'],[395,770,'La hebilla de la correa se ve completa, encima de la mano'],[968,905,'La libreta es de Tino: el espiral queda de nuestro lado y él escribe para él']];
const ARO=[600,672,744,816,884].map(x=>`<circle cx="${x}" cy="886" r="7" fill="#3d1a12"/><path d="M${x} 885V914" stroke="#3d1a12" stroke-width="15" stroke-linecap="round"/><path d="M${x} 885V914" stroke="#b9b3b4" stroke-width="7" stroke-linecap="round"/>`).join('');
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1200,height:1375}});
await p.setContent(`<style>@font-face{font-family:O;src:url(data:font/woff2;base64,${L});font-weight:100 900}*{box-sizing:border-box}body{margin:0;background:#c4d3c8;color:#0d3327;font:400 30px/1.3 O;padding:24px 46px}h1{font-size:44px;margin:0;line-height:1.2}p{margin:2px 0 12px}.g{position:relative;width:1000px;margin:0 auto}svg{display:block;border-radius:28px}.g b{position:absolute;width:54px;height:54px;border-radius:50%;background:#f2bc38;color:#2c1c02;font-size:32px;display:grid;place-items:center;translate:-50% -50%;box-shadow:0 3px 8px rgb(0 0 0/.4)}ol{margin:16px 0 0;padding:0 0 0 46px;font-size:29px;line-height:1.42}li::marker{font-weight:700}</style><h1>Se muerde la lengua de concentrado</h1><p>Es tu mismo dibujo. Solo cambia lo numerado</p><div class=g><svg viewBox="0 0 1000 950" width="1000" height="950"><image href="${T}" x="${-50*5/3}" y="${-250*5/3}" width="${704*5/3}" height="${1409*5/3}"/>
<ellipse cx="543" cy="381" rx="56" ry="68" fill="#fff"/><ellipse cx="566" cy="402" rx="36" ry="43" fill="#3d1a12"/><circle cx="580" cy="386" r="10" fill="#fff"/><ellipse cx="566" cy="402" rx="44" ry="51" fill="none" ${R}/>
<path d="M512 492C545 560 590 588 640 602 630 640 604 666 578 664 548 660 520 620 508 560Z" fill="#f5b271"/>
<path d="M494 482C532 560 580 592 642 604" fill="none" stroke="#3d1a12" stroke-width="9" stroke-linecap="round"/><path d="M494 482C532 560 580 592 642 604" fill="none" ${R} stroke-width="4"/>
<path d="M534 548C528 578 530 606 548 612 570 618 584 602 586 580 566 572 548 560 534 548Z" fill="#f8705a" ${R}/><path d="M558 570 556 592" stroke="#c2473a" stroke-width="5" stroke-linecap="round"/>
<path d="M470 700 536 690 546 744 478 756Z" fill="none" ${R}/>
<path d="M634 758H842V782H634Z" fill="#12382e"/><path d="M636 786H838V806H642Z" fill="#f6eac8"/><path d="M634 784H842" stroke="#3d1a12" stroke-width="7"/>
<path d="M662 806H838L840 846 892 866V890H668Z" fill="#f6eac8"/>
<path d="M664 870c18-7 34 5 54 0s36-5 54 0 36 5 54 0 26-3 40 0" fill="none" stroke="#a3946c" stroke-width="4" stroke-linecap="round"/>${ARO}
<path d="M604 440 652 770M652 770 628 750M652 770 668 744" fill="none" ${R} stroke-opacity=".75"/></svg>${N.map(([x,y],i)=>`<b style="left:${x}px;top:${y}px">${i+1}</b>`).join('')}</div><ol>${N.map(n=>`<li>${n[2]}</li>`).join('')}</ol>`);
await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);await p.screenshot({path:process.argv[2]});await b.close()})()
