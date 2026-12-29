// Las poses de la Primera impresion para `guia.cjs`: solo brazos, lo que lleva y notas. La silueta la pone la guia.
// Aca no van casillas debajo de la linea: sigue el titulo de la ventana.
const CADERA='M186 676C168 660 172 630 190 602L226 544C300 549 380 559 424 569 438 604 440 674 424 718 380 738 330 733 205 710 184 708 176 692 186 676Z',
 APOYO='M300 492C262 540 258 596 290 618 325 638 372 648 396 632 412 618 408 592 388 580 360 566 340 562 334 545L366 512';
const RAMITA=['M460 48C424 50 392 32 380 4 418 -6 452 14 460 48Z','M460 48C446 26 452 4 478 -10 498 12 490 38 460 48Z'];
module.exports={nombre:{titulo:'Tino en "¿Cómo te llamas?"',color:'none',radio:29,monedas:[[430,72],[492,72]],rayas:'M197 590L424 628M188 608L426 648M704 512C756 514 806 500 848 480',
 encima:[...RAMITA,CADERA,APOYO,'M556 452C580 516 620 548 676 544L716 520 736 556C690 606 630 606 583 592Z',
  'M650 566C640 526 890 462 926 500 940 546 690 616 650 566Z','M708 530C694 470 716 430 752 446 776 424 832 426 852 496 812 516 756 532 708 530Z','M700 560C716 546 744 548 752 562 758 580 744 594 724 594 704 592 694 576 700 560Z'],
 notas:[[556,52,'La ramita de café quedó en su cabeza, y él no se ha dado cuenta'],[480,160,'La cabeza, igual a la del SVG'],[600,330,'La boca, abierta y feliz, como en el SVG'],[800,540,'Se quita el sombrero para saludar, lejos del hocico'],[340,602,'La otra mano descansa en el carriel. Los brazos, delgados'],[300,690,'El carriel, completo: cuelga un poco de la línea'],[520,680,'Cuerpo delgado, detrás de la línea dorada: sin raya oscura abajo']]},
donde:{titulo:'Tino en "¿Dónde tienes tu dinero?"',color:'none',radio:29,
 monedas:[[430,72],[492,72]],
 encima:['M460 48C424 50 392 32 380 4 418 -6 452 14 460 48Z','M460 48C446 26 452 4 478 -10 498 12 490 38 460 48Z',
  'M572 470C598 526 640 556 690 562 724 562 738 538 724 512L660 440C672 420 656 400 632 404 606 398 584 412 586 434 588 452 604 458 618 456L650 508C622 498 602 478 590 452Z',
  'M418 548L380 470C414 448 474 446 502 458L548 536Z',
  'M412 552C412 524 672 524 672 552V698C672 724 646 732 614 732H470C438 732 412 724 412 698Z','M412 552C412 578 672 578 672 552',
  'M300 492C250 545 258 604 310 612 356 612 384 586 410 552 432 534 428 502 402 496 378 492 366 502 356 516'],
 notas:[[556,52,'Una ramita de café con dos frutos rojos y dos hojas, entre las orejas'],[480,160,'La cabeza, igual a la del SVG. Sube una ceja y mira adentro del carriel'],[556,352,'La boca, cerrada y torcida: está haciendo memoria'],[768,540,'Una mano en la barbilla, pensativo, con el codo en el carriel'],[290,574,'La otra mano sostiene la tapa abierta. Los brazos, delgados'],[540,654,'El carriel, abierto y completo: cuelga un poco de la línea'],[330,684,'Cuerpo delgado, detrás de la línea dorada: sin raya oscura abajo']]}};
