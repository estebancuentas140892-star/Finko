cd /tmp/t; export MOVI=5,18,7,4,6,1,3,3,8 FO=b NO=l OCHO=A SELLO=3
for i in ${CUALES:-1 2 3}; do (PREG=$i PASOS=0,1,3,4 node hablar-preguntas.mjs 393 787 1 q; PREG=$i PASOS=0,4 node hablar-preguntas.mjs 320 568 1 qp;PREG=$i LARGO=1 PASOS=0,4 node hablar-preguntas.mjs 360 740 1.3 qg) 2>&1 | sed "s/^/$i /" & done; wait
a=();for i in ${CUALES:-1 2 3}; do for p in 0 1 3; do a+=("g-q$i-P$p-{}.png|$i paso $p");done;done; python3 hoja.py /tmp/h.jpg 300 "${a[@]}"
a=();for i in ${CUALES:-1 2 3}; do for t in qp qg; do for p in 0 4; do a+=("g-$t$i-P$p-light.png|$t $i $p");done;done;done; python3 hoja.py /tmp/h2.jpg 260 "${a[@]}"
