"""Junta en pocas laminas las imagenes de la ventana unica, para subirla de una vez al lienzo.

Uso: python3 scripts/lienzo/laminas.py <carpeta>, despues de `pnpm run lienzo`.
"""
import re,os
from PIL import Image
P=__import__('sys').argv[1].rstrip('/')+'/project/';s=open(P+'P-seccion.dc.html').read();os.makedirs(P+'p8',exist_ok=True)
R=re.compile(r'<img src="primera-impresion/([\w-]+)\.jpg" width="(\d+)" height="(\d+)" alt="([^"]*)" style="display: block; width: \d+px; height: \d+px; ([^"]*)">')
K=1.5;hojas=[];lugar={}
for t in ('claro','oscuro'):
    u=list(dict.fromkeys((i,int(w),int(h)) for i,w,h,_,_2 in R.findall(s) if i.endswith(t)))
    u.sort(key=lambda z:-z[2])
    n=0
    while u:
        W=8*397;pl=[];x=y=mh=0;resto=[]
        for i,w,h in u:
            if x+w>W: x=0;y+=mh+4;mh=0
            if y+h>2700: resto.append((i,w,h));continue
            pl.append((i,x,y,w,h));x+=w+4;mh=max(mh,h)
        H=max(y+h for _,x,y,w,h in pl);W2=max(x+w for _,x,y,w,h in pl);nom=f'seccion-{t}-{n}'
        o=Image.new('RGB',(round(W2*K),round(H*K)))
        for i,x,y,w,h in pl:
            o.paste(Image.open(f'{P}primera-impresion/{i}.jpg').convert('RGB').resize((round(w*K),round(h*K)),Image.LANCZOS),(round(x*K),round(y*K)));lugar[i]=(nom,x,y,W2,H)
        o.save(f'{P}p8/{nom}.jpg',quality=84,optimize=True,progressive=True);hojas.append(nom);n+=1;u=resto
def r(m):
    i,w,h,alt,est=m.groups();n,x,y,W,H=lugar[i]
    return f'<div style="position: relative; overflow: hidden; width: {w}px; height: {h}px; {est}"><img src="p8/{n}.jpg" alt="{alt}" width="{W}" height="{H}" style="position: absolute; left: -{x}px; top: -{y}px; width: {W}px; height: {H}px; max-width: none"></div>'
s=R.sub(r,s);assert 'primera-impresion/' not in s
open(P+'P-seccion.dc.html','w').write(s)
print(hojas,[os.path.getsize(f'{P}p8/{h}.jpg')//1024 for h in hojas])
