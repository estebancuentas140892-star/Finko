// El boceto de Tino de cerca: el dibujo real en su lugar y, punteado, solo lo que cambia (Astrid, 2026-12-29).
// Uso, desde la raiz: node docs/relevo/tino/mano.cjs <saluda|escribe> <salida.png>. Lienzo de 1000 x 1000; la linea esta a 880.
const{chromium}=require('playwright'),fs=require('fs');const L=fs.readFileSync('assets/fonts/onest-variable.woff2').toString('base64');
const T='data:image/svg+xml;base64,'+fs.readFileSync('assets/tino/tino-saluda.svg').toString('base64');
const R='stroke="#ffe08a" stroke-width="8" stroke-dasharray="20 12" stroke-linecap="round" stroke-linejoin="round"',C='fill="rgb(148 77 36/.92)"';
const POSES={
saluda:{titulo:'Tino saluda: solo cambia una mano',dice:'Lo punteado es la mano nueva. La línea dorada es el borde de la ventana',
 notas:[[655,215,'La cabeza y la cara, iguales a las del SVG'],[770,745,'Esta mano saluda, igual a la del SVG'],[268,846,'La otra mano descansa sobre la línea: el pulgar y tres dedos cuelgan un poco'],[355,735,'Su brazo baja del hombro a esa mano, delgado'],[545,770,'La correa se ve. El carriel no: queda detrás del borde'],[610,846,'El cuerpo queda detrás de la línea, sin raya oscura abajo']],
 encima:`<path d="M190 884C184 838 214 808 262 808 312 808 344 838 338 884V898C338 908 304 908 304 898 304 908 268 908 268 898 268 908 232 908 232 898 232 904 190 904 190 896Z" ${C} ${R}/><path d="M232 896V872M268 898V872M304 898V872" fill="none" ${R}/>`},
escribe:{titulo:'Tino escribe con el papel sobre la línea',dice:'Lo punteado es lo que cambia. La línea dorada es su mesa',
 notas:[[700,250,'La cabeza y la sonrisa, iguales a las del SVG'],[668,392,'Solo las pupilas bajan: mira lo que escribe'],[392,262,'Aquí ya no hay lápiz: es el que tiene en la mano'],[400,836,'El brazo que escribe, delgado, con el codo cerca de la línea'],[596,745,'El lápiz: la punta toca el papel'],[930,792,'La otra mano sostiene la libreta por la esquina'],[770,858,'La libreta, acostada en la línea: cuelga un poco por delante'],[470,770,'La correa se ve. El carriel no']],
 // Tapa la mano que saluda y el lapiz de la oreja: en este dibujo no van.
 debajo:'<path d="M588 690 640 676 700 664 760 662 815 654 862 654 1000 700V880H596Z" fill="#164438"/>',
 encima:`<path d="M250 392 360 292" fill="none" stroke="#ffe08a" stroke-width="8" stroke-dasharray="4 14" stroke-linecap="round"/>
<path d="M606 742C660 772 716 776 772 762L806 814C740 838 660 836 596 806Z" ${C} ${R}/>
<path d="M606 776H880L934 906H598Z" fill="rgb(255 241 205/.95)" ${R}/><path d="M634 776V758M676 776V758M718 776V758M760 776V758M802 776V758M844 776V758" fill="none" stroke="#ffe08a" stroke-width="8" stroke-linecap="round"/><path d="M690 820H846M692 852H800" fill="none" stroke="#b08a4a" stroke-width="7" stroke-linecap="round"/>
<path d="M850 816C842 778 868 752 904 758 940 764 952 800 938 830 928 852 902 858 886 846 872 852 856 840 850 816Z" ${C} ${R}/>
<path d="M286 742C330 716 372 730 392 766L432 806 548 780 568 838 424 880H300C262 852 256 780 286 742Z" ${C} ${R}/>
<path d="M664 846 556 668 590 648 686 830Z" fill="rgb(247 176 40/.95)" ${R}/>
<path d="M538 794C548 756 590 742 622 758 650 772 650 812 624 832 594 854 540 846 538 794Z" ${C} ${R}/>
<path d="M600 470 676 700M676 700 648 684M676 700 688 670" fill="none" ${R}/>`}};
const{titulo,dice,notas:N,encima,debajo=''}=POSES[process.argv[2]];
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1200,height:1205+42*N.length}});
await p.setContent(`<style>@font-face{font-family:O;src:url(data:font/woff2;base64,${L});font-weight:100 900}*{box-sizing:border-box}body{margin:0;background:#c4d3c8;color:#0d3327;font:400 30px/1.3 O;padding:24px 46px}h1{font-size:44px;margin:0;line-height:1.2}p{margin:2px 0 12px}.g{position:relative;width:1000px;margin:0 auto}svg{display:block;border-radius:28px}.g b{position:absolute;width:54px;height:54px;border-radius:50%;background:#f2bc38;color:#2c1c02;font-size:32px;display:grid;place-items:center;translate:-50% -50%;box-shadow:0 3px 8px rgb(0 0 0/.4)}ol{margin:16px 0 0;padding:0 0 0 46px;font-size:29px;line-height:1.42}li::marker{font-weight:700}</style><h1>${titulo}</h1><p>${dice}</p><div class=g><svg viewBox="0 0 1000 1000" width="1000" height="1000"><defs><clipPath id="c"><rect width="1000" height="880"/></clipPath></defs><rect width="1000" height="880" fill="#164438"/><rect y="880" width="1000" height="120" fill="#e0e9df"/><g clip-path="url(#c)"><image href="${T}" x="22" y="68" width="957" height="1450"/>${debajo}</g><path d="M0 880H1000" stroke="#e9bd48" stroke-width="6"/>
${encima}</svg>${N.map(([x,y],i)=>`<b style="left:${x}px;top:${y}px">${i+1}</b>`).join('')}</div><ol>${N.map(n=>`<li>${n[2]}</li>`).join('')}</ol>`);
await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);await p.screenshot({path:process.argv[3]});await b.close()})()
