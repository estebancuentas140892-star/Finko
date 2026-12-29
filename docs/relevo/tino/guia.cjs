// El boceto de cada Tino: solo la silueta punteada con notas. Nunca se dibuja a Tino (regla de Astrid, 2026-12-28).
// Uso, desde la raiz: node docs/relevo/tino/guia.cjs <pose> <salida.png>. Lienzo de 1000 x 1000; el borde esta a 880.
const{chromium}=require('playwright');const fs=require('fs');
// La silueta NO se inventa: es el contorno de assets/tino/tino-saluda.svg a 1000 px de alto, medido punto a punto. Asi cada
// boceto tiene la misma cabeza, el mismo hocico y el mismo cuerpo (regla de Astrid, 2026-12-28). Solo cambian los brazos y lo que lleva.
const CARA='523,0 531,0 545,5 565,24 575,41 581,58 585,80 585,101 624,132 653,166 680,210 692,246 705,274 717,291 765,334 774,347 774,359 765,376 749,389 721,400 688,401 670,397 622,375 608,396 588,412 568,414 552,406',
 NUCA='365,413 381,381 386,360 387,339 377,292 375,289 369,294 364,289 364,266 369,247 360,246 359,241 362,231 353,240 341,242 332,238 325,227 326,217 374,159 352,144 337,125 330,107 329,86 335,71 344,61 354,56 369,56 377,59 383,40 397,32 412,32 429,38 447,52 460,70 492,40 506,11 515,3';
const FRENTE='554,445 564,495 575,545 581,590 583,625 596,650 608,678 616,715',ESPALDA='247,715 236,670 228,625 228,585 240,548 268,517 300,489 330,456';
const CUERPO='M'+[CARA,FRENTE,ESPALDA,NUCA].join(' ').replace(/ /g,'L')+'Z';
// Ojos, nariz y boca: donde estan en el original, para que no se corran
const RASGOS='M547 173C572 173 599 205 601 245 601 268 594 282 588 284 565 262 540 250 515 246 502 205 520 173 547 173ZM651 182C668 184 684 235 682 268 655 250 640 205 651 182ZM718 350C725 336 750 334 766 337 776 350 766 376 738 386 722 376 716 362 718 350ZM508 298C520 288 535 288 546 297 580 340 620 365 688 385';
// El brazo de la derecha con la palma abierta; el de la izquierda apoyado en el carriel, y el carriel cerrado
const PALMA='M556 452C578 520 618 566 668 574 662 552 678 546 690 560 706 574 738 578 758 566 770 548 790 554 785 574 774 606 742 622 706 616 660 624 616 616 583 592',
 CADERA='M186 652C168 636 172 606 190 578L226 520C300 525 380 535 424 545 438 580 440 650 424 700 380 722 330 716 205 690 184 684 176 668 186 652Z',
 APOYO='M300 492C262 540 258 596 290 618 325 638 372 648 396 632 412 618 408 592 388 580 360 566 340 562 334 545L366 512';
const RAYAS='M197 566L424 604M188 584L426 624';
const POSES={gaste:{titulo:'Tino en Gasté',color:'#8a3d12',monedas:[],rayas:RAYAS,
 encima:[CADERA,'M556 452C580 512 624 540 676 536 700 532 716 540 716 554 716 568 700 572 684 572 660 600 616 606 583 592','M702 446L806 460 786 616 682 602Z','M338 482C320 540 332 600 370 634 408 662 450 676 470 700L476 732C479 750 490 748 490 738L494 782C496 796 512 796 512 782L512 712C506 680 472 650 440 624 408 598 392 562 400 512'],
 notas:[[470,120,'La cabeza, igual a la del SVG. Solo cambia la mirada: hacia abajo'],[752,494,'El recibo de lo que compró, lejos del hocico'],[366,590,'Un brazo delgado cuelga al centro y señala con un dedo'],[290,664,'El carriel, cerrado y debajo del brazo'],[556,672,'Cuerpo delgado, como en el SVG. Solo la mano baja de la línea']]},
llego:{titulo:'Tino en Me llegó',color:'#1f3f8f',radio:27,
 encima:['M470 548C470 520 740 520 740 548V680C740 708 712 715 680 715H530C498 715 470 708 470 680Z','M470 548C470 574 740 574 740 548','M474 540L436 462C470 442 530 440 556 452L600 530Z','M300 492C262 545 272 600 326 606 372 606 402 580 432 548 456 530 452 498 424 492 400 488 382 500 366 512','M728 612C728 584 780 582 786 612 790 648 770 658 740 654'],
 monedas:[[812,452],[762,500],[690,470]],
 notas:[[470,120,'La cabeza, igual a la del SVG. Solo cambia la mirada: ve las monedas'],[852,452,'Tres monedas caen hacia el carriel, lejos del hocico'],[505,488,'Una mano abre la tapa hacia su barriga'],[606,640,'El carriel, abierto y completo. La otra mano lo sostiene'],[400,670,'Cuerpo delgado, como en el SVG. Termina en la línea dorada']]},
preste:{titulo:'Tino en Presté',color:'#7a2682',encima:[CADERA,APOYO,PALMA],rayas:RAYAS,
 monedas:[[704,532],[752,532],[728,488]],
 notas:[[470,120,'La cabeza, igual a la del SVG. Mira a la derecha, a quien le presta'],[708,596,'La mano ofrece tres monedas, sin tocar el hocico'],[340,602,'La otra mano descansa sobre el carriel'],[520,670,'Cuerpo y carriel terminan en la línea dorada: nada baja de ahí']]},
retire:{titulo:'Tino en Retiré',color:'#1f3f8f',monedas:[],rayas:RAYAS,
 encima:[CADERA,APOYO,'M684 560H800V715H684Z','M556 452C578 500 616 522 660 516 700 498 750 500 774 530 782 556 770 580 748 576 744 592 722 590 718 574 700 590 650 610 583 592'],
 notas:[[470,120,'La cabeza, igual a la del SVG. Solo cambia la mirada: ve el billete'],[742,548,'La mano toma el billete por arriba y lo hala, lejos del hocico'],[742,652,'Un solo billete, de pie: sale de la línea dorada'],[340,602,'La otra mano descansa sobre el carriel'],[520,670,'Cuerpo, carriel y billete terminan en la línea dorada: nada baja de ahí']]},
transf:{titulo:'Tino en Transferí',color:'#1f3f8f',radio:28,monedas:[[640,470]],rayas:RAYAS,
 encima:[CADERA,'M300 492C262 540 262 592 296 610 350 630 420 632 474 622 512 618 540 600 546 578 534 564 516 574 500 584 460 588 410 580 366 545',PALMA],
 notas:[[470,120,'La cabeza, igual a la del SVG. Solo cambia la mirada: ve la moneda'],[470,602,'Una mano, abierta: acaba de lanzar la moneda'],[694,470,'Una sola moneda en el aire, lejos del hocico'],[708,596,'La otra mano, abierta: la va a recibir'],[290,664,'El carriel, cerrado y debajo del brazo'],[545,670,'Cuerpo y carriel terminan en la línea dorada: nada baja de ahí']]}};
// Del contorno al cuadrado de 1000: la linea dorada (715) queda a 880
const K=1.12,DX=-57,DY=79;
const p=POSES[process.argv[2]],letra=fs.readFileSync('assets/fonts/onest-variable.woff2').toString('base64');
const svg=`<svg viewBox="0 0 1000 1000"><rect width="1000" height="880" fill="#164438"/><rect y="880" width="1000" height="120" fill="#e0e9df"/><path d="M0 880H1000" stroke="#e9bd48" stroke-width="6"/><path d="M35 917H497V1000H35ZM510 917H965V1000H510Z" fill="${p.color}"/><g fill="rgb(255 255 255/.1)" stroke="#f7dc94" stroke-width="8" stroke-dasharray="22 14" stroke-linejoin="round" stroke-linecap="round"><g transform="translate(${DX} ${DY}) scale(${K})"><path d="${CUERPO}"/><path d="${RASGOS}" fill="none" stroke-width="5" stroke-dasharray="11 8"/>${p.encima.map(d=>`<path d="${d}" fill="rgb(50 98 84)"/>`).join('')}${p.rayas?`<path d="${p.rayas}" fill="none" stroke-width="5" stroke-dasharray="11 8"/>`:''}${p.monedas.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${p.radio||24}" stroke-dasharray="13 9" stroke-width="6"/>`).join('')}</g></g></svg>`;
(async()=>{const b=await chromium.launch(),z=await b.newPage({viewport:{width:1200,height:1345+(p.notas.length-4)*44}});
await z.setContent(`<style>@font-face{font-family:Onest;src:url(data:font/woff2;base64,${letra});font-weight:100 900}*{box-sizing:border-box}body{margin:0;background:#c4d3c8;color:#0d3327;font:400 30px/1.3 Onest;padding:24px 46px}h1{font-size:44px;margin:0;line-height:1.2}p{margin:2px 0 12px}.g{position:relative;width:1000px;margin:0 auto}svg{display:block;border-radius:28px}.g b{position:absolute;width:54px;height:54px;border-radius:50%;background:#f2bc38;color:#2c1c02;font-size:32px;display:grid;place-items:center;translate:-50% -50%;box-shadow:0 3px 8px rgb(0 0 0/.4)}ol{margin:16px 0 0;padding:0 0 0 58px;font-size:31px;line-height:1.42}li::marker{font-weight:700}</style><h1>${p.titulo}: qué dibujar</h1><p>Un cuadrado. La línea dorada es el borde de la ventana</p><div class="g">${svg}${p.notas.map(([x,y],i)=>`<b style="left:${x*K+DX}px;top:${y*K+DY}px">${i+1}</b>`).join('')}</div><ol>${p.notas.map(n=>`<li>${n[2]}</li>`).join('')}</ol>`);
await z.evaluate(()=>document.fonts.ready);await z.screenshot({path:process.argv[3]});await b.close()})()
