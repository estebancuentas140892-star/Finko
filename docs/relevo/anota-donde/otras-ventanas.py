import numpy as np
from PIL import Image, ImageDraw, ImageFilter
# Uso: python3 otras-ventanas.py <carpeta con los cuatro originales del lienzo>
import sys
D=sys.argv[1]+'/'
F={(c,t):f'cuadro{c}-{t}-{1 if c=="3" else 0}' for c in '34' for t in ('claro','oscuro')}
W,H=590,1310
def rr(box,r,s=4):
    m=Image.new('L',(W*s,H*s)); ImageDraw.Draw(m).rounded_rectangle([v*s for v in box],r*s,fill=255)
    return m.resize((W,H),Image.LANCZOS)
for (c,t),f in F.items():
    im=Image.open(D+f+'.jpg').convert('RGB')
    n=Image.open(f'out/g-{"dia" if t=="claro" else "noche"}.png').convert('RGB'); print(n.size)
    n=n.resize((W,H)) if n.size!=(W,H) else n
    if c=='4':
        a=np.asarray(im.crop((1768,0,1768+W,H))).astype(float); p=np.asarray(im.crop((2948,0,2948+W,H))).astype(float)
        # negro encima: razon por franjas
        z=slice(190,240)
        k=np.array([np.polyfit(p[120:600,:,i].ravel(),a[120:600,:,i].ravel(),1) for i in range(3)]); print(t,k.round(3))
        N=np.asarray(n).astype(float); d=np.clip(N*k[:,0]+k[:,1],0,255).astype('uint8')
        d=Image.fromarray(d)
        old=im.crop((1768,0,1768+W,H))
        d.paste(old,(0,0),rr((0,619,W,H+80),42))
        im.paste(d,(1768,0)); im.paste(n,(2948,0))
    else:
        x=im.width-W; old=im.crop((x,0,x+W,H)); 
        q=np.asarray(n).astype(float).copy(); l=q[100:262,112:124].mean(1,keepdims=True); r=q[100:262,466:478].mean(1,keepdims=True)
        w=np.linspace(0,1,466-124)[None,:,None]; rng=np.random.default_rng(1)
        q[100:262,124:466]=l*(1-w)+r*w+rng.normal(0,.6,(162,342,1)); new=Image.fromarray(q.clip(0,255).astype('uint8'))
        sh=Image.new('L',(W,H)); ImageDraw.Draw(sh).rounded_rectangle((21,20,564,214),31,fill=110)
        sh=sh.filter(ImageFilter.GaussianBlur(9)); new.paste((8,18,28),(0,0),sh)
        new.paste(old,(0,0),rr((22,14,563,208),31)); im.paste(new,(x,0))
    im.save(f'out/p9-cuadro{c}-{t}.jpg',quality=92,subsampling=0)
