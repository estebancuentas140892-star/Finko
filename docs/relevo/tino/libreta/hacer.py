import sys,os,types
import numpy as np
from PIL import Image
os.chdir('/home/user/Finko');T='docs/relevo/tino/';O='/tmp/li/'
sys.path.insert(0,T)
# 1. pelo y luz, con la misma receta de donde
src=open(T+'donde/pelo.py').read();src=src[:src.index('# Las capas.')]
V=sys.argv[1];im=Image.open(O+('e-sin.png' if V=='sin' else 'e.png')).convert('RGBA');im=im.copy()
sys.argv=['pelo',O+('e-sin.png' if V=='sin' else 'e.png'),'/tmp/li'];G={};exec(compile(src,'pelo','exec'),G)
o=G['o'];H,W=o.shape[:2];Image.fromarray(o.astype('uint8')).resize((760,round(H*760/W)),Image.LANCZOS).save(O+'base.png')
# 2. luz de dia y de noche
s=open(T+'donde/luz.py').read();s=s[:s.index('\nbase = lee')];L={};exec(compile(s,'luz','exec'),L)
b=np.array(Image.open(O+'base.png')).astype(float)
A=__import__('acabados');mc=A.mc;n='libreta'
A.LIBRETA[n]=(505,545,712,808);A.EJE[n]=((456,500),(588,712),13);A.CORREA[n]=((128,418,360,617),)
A.OJOS[n]=A.OJOS['donde'];A.PUPILA[n]=((421,313,22),(531,319,15));A.BORDE[n]=A.BORDE['donde']
N=__import__('nariz');N.PON[n]=N.PON['donde']
from scipy import ndimage as nd
from PIL import ImageDraw
plano=np.array(Image.open(O+'e.png').convert('RGBA').crop(Image.open(O+'e.png').getbbox()).resize((760,o.shape[0]*760//o.shape[1]+1),Image.LANCZOS)).astype(float)
def papel(g):
    global plano
    p=np.array(Image.fromarray(plano.astype('uint8')).resize((g.shape[1],g.shape[0]))).astype(float)
    l,c,h=mc.lch(p[...,:3]);z=(l>84)&(c>8)&(c<30)&(h>70);z[:545]=0;z[:,:505]=0
    w=nd.gaussian_filter(z.astype(float),.5)[...,None]*z[...,None]
    g[...,:3]=g[...,:3]*(1-w)+np.array([232,205,158.])*w
for t in('dia','noche'):
    g=L['ojos'](L['luz'](L['cafe'](b),**L[t.upper()]),b,(.99,.985,.96) if t=='dia' else(.93,.93,.91))
    g=g.clip(0,255)
    meta=mc.medir(mc.lee(T+f'finales/tino-balcon-{t}.webp'))
    meta['oreja']=mc.medir(g)['oreja'];de=mc.medir(g);g=mc.pasar(g,de,meta).clip(0,255)
    k=.93 if t=='noche' else 1;tres=A.OREJA['canela']
    A.oreja(g,tres,k)
    papel(g);A.libreta(g,n,k);A.lapiz(g,A.EJE[n],tres,k);V=='con' and A.cuero(g,n,k);A.ojos(g,n,k)
    g=N.nariz(g,n,k)
    d=mc.medir(g);print(t,{q:(d[q]-meta[q]).round(1).tolist() for q in('pelo','brillo','pecho','contorno')})
    Image.fromarray(g.clip(0,255).round().astype('uint8')).save(O+f'tino-{V}-{t}.webp',quality=92,method=6)
    print(g.shape)
