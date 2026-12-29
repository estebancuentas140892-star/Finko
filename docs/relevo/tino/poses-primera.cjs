// Las poses de la Primera impresion para `guia.cjs`: solo brazos, lo que lleva y notas. La silueta la pone la guia.
// Aca no van casillas debajo de la linea: sigue el titulo de la ventana.
const grano=(x,y,g)=>{const a=g*Math.PI/180,c=Math.cos(a),s=Math.sin(a),p=(u,v)=>`${Math.round(x+u*c-v*s)} ${Math.round(y+u*s+v*c)}`;
 return `M${p(-35,0)}C${p(-35,-30)} ${p(35,-30)} ${p(35,0)}C${p(35,30)} ${p(-35,30)} ${p(-35,0)}ZM${p(-24,0)}C${p(-8,-9)} ${p(8,9)} ${p(24,0)}`};
module.exports={donde:{titulo:'Tino en "¿Dónde tienes tu dinero?"',color:'none',monedas:[],
 encima:['M634 652A44 44 0 1 1 722 652A44 44 0 1 1 634 652Z',
  'M416 548L380 470C414 448 474 446 502 458L548 536Z',
  'M412 552C412 524 672 524 672 552V698C672 724 646 732 614 732H470C438 732 412 724 412 698Z','M412 552C412 578 672 578 672 552',
  'M300 492C268 540 262 590 294 614 322 634 362 630 392 612 430 592 462 578 490 566L470 520C440 532 408 546 380 560 362 568 346 562 344 548L366 512',
  'M664 520C688 512 712 520 712 536 716 552 708 562 698 564 702 580 686 588 668 582',
  grano(632,476,-40),grano(722,462,15),grano(806,506,-60)],
 notas:[[480,150,'La cabeza, igual a la del SVG. Sube una ceja y mira adentro del carriel'],[568,372,'La boca, cerrada, con la puntita de la lengua afuera'],[300,580,'Una mano se mete en el carriel hasta la muñeca, con el brazo delgado'],[764,424,'Tres granos de café, grandes, saltan debajo del hocico'],[766,652,'Una sola moneda asoma por este lado, y él no la ve'],[540,650,'El carriel, abierto y completo. La otra mano lo sostiene por el borde'],[330,684,'Cuerpo delgado, como en el SVG. Termina en la línea dorada']]}};
