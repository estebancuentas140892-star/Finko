cd /tmp/t; export MOVI=5,18,7,4,6,1,3,3,8 FO=b NO=l OCHO=A
for i in 1 2 3; do (SELLO=$i PASOS=0,1,4 node hablar-sello.mjs 393 787 1 se; SELLO=$i PASOS=0,4 node hablar-sello.mjs 320 568 1 sp;SELLO=$i PASOS=0,4 node hablar-sello.mjs 360 740 1.3 sg) 2>&1 | sed "s/^/$i /" & done; wait
a=();for i in 1 2 3; do for p in 0 1 4; do a+=("g-se$i-P$p-{}.png|$i paso $p");done;done; python3 hoja.py /tmp/h.jpg 300 "${a[@]}"
a=();for i in 1 2 3; do for t in sp sg; do for p in 0 4; do a+=("g-$t$i-P$p-light.png|$t $i $p");done;done;done; python3 hoja.py /tmp/h2.jpg 230 "${a[@]}"
