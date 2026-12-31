# Pone el pelo y la luz al Tino de "¿Dónde tienes tu dinero?" sin mover su forma ni sus colores,
# y saca sus dos capas. Desde la raíz: python3 docs/relevo/tino/donde/pelo.py dibujo.png
# El dibujo.png es ../tino-donde.svg con viewBox "195 28 254 308" a 2032 x 2464, con fondo transparente.
import importlib.util, sys
from collections import Counter
import numpy as np
from PIL import Image
from scipy import ndimage as nd
spec=importlib.util.spec_from_file_location('luz','scripts/tino-luz.py');luz=importlib.util.module_from_spec(spec);spec.loader.exec_module(luz)
p=Image.open(sys.argv[1]).convert('RGBA');p=p.crop(p.getbbox());p=p.resize((round(p.width*2048/p.height),2048),Image.LANCZOS)
im=np.array(p).astype(float)
q=im.copy()
hx=lambda t:np.array([int(t[k:k+2],16) for k in (0,2,4)],float)
CA=[hx(t) for t in luz.CAFE];
for src,dst,lim in (((167,68,11),CA[0],26),((248,155,80),hx(luz.PANZA[0]),26),((66,10,8),np.array(luz.LINEA,float),14)):
    dd=np.linalg.norm(q[...,:3]-np.array(src),axis=-1);w=np.clip((lim-dd)/lim*3,0,1)[...,None]*(dd<lim)[...,None]
    if src[0]==248:
        k=1647/1608;w[int(1560*k):,int(575*k):]=0
    q[...,:3]=q[...,:3]*(1-w)+(q[...,:3]-np.array(src)+dst)*w
o=np.array(luz.con_luz(Image.fromarray(q.clip(0,255).astype('uint8')),'donde')).astype(float)
print(p.size)
cuenta=Counter(map(tuple,im[im[...,3]==255][:,:3].astype(int)))
print(cuenta.most_common(24))
tonos=np.array([c for c,_ in cuenta.most_common(24)],float)
dist=((im[...,None,:3]-tonos[None,None])**2).sum(-1);zona,opaco=dist.argmin(-1),im[...,3]>250
aj=np.ones(im.shape[:2]+(3,))
for i,c in enumerate(tonos):
    m=(zona==i)&opaco&(dist.min(-1)<30)
    if m.sum()>500: aj[zona==i]=np.clip(c/np.maximum(o[m][:,:3].mean(0),1),.6,1.5)
aj=np.dstack([nd.gaussian_filter(aj[...,k],1.2) for k in range(3)])
o[...,:3]=np.clip(o[...,:3]*aj,0,255)

from PIL import ImageDraw
k=1647/1608
ma=Image.new('L',p.size);d=ImageDraw.Draw(ma)
for pol in ([(320,345),(425,290),(560,345),(615,405),(445,540),(330,460)],[(725,90),(795,-5),(935,55),(955,190),(890,232),(768,300),(760,150)]):
    d.polygon([(x*k,y*k) for x,y in pol],fill=255)
# solo papel: ni el cafe de la oreja ni el del pelo
r,g,b=im[...,0],im[...,1],im[...,2]
cafe=(r-g>40)
m=(np.array(ma)>0)&~nd.binary_opening(cafe,iterations=2)
m=nd.gaussian_filter(m.astype(float),1)[...,None]
op=im[...,3]/255
br=o[...,:3].mean(-1)/np.maximum(im[...,:3].mean(-1),8)
su=(nd.gaussian_filter(br*op,13)/np.maximum(nd.gaussian_filter(op,13),.02))[...,None]
o[...,:3]=np.clip(o[...,:3]*(1-m)+im[...,:3]*np.clip(su,.85,1.12)*m,0,255)

# capas
H,W=im.shape[:2]
y=np.arange(H)
pie=int(np.argmax([ (im[r,5:300,3]>128).sum()<20 and r>1800 for r in range(H)]))
print('pie',pie,W,H)
# borde izquierdo del contorno del carriel: primer pixel de linea hacia la izquierda desde dentro
lin=np.linalg.norm(im[...,:3]-np.array([66,10,8]),axis=-1)<60
top=1860
b=[]
for r in range(H):
    if top<=r<pie:
        x=575
        while not lin[r,x]: x-=1
        while lin[r,x] : x-=1
        b.append(x+1)
    else: b.append(0)
b=np.array(b,float);print(b[top:pie:8])
deja=np.clip(np.arange(W)[None]-b[:,None]+.5,0,1)*(y>=top)[:,None]
f=o.copy();f[...,3]=np.minimum(f[...,3],deja*255)
w,h=760,round(H*760/W)
Image.fromarray(o.clip(0,255).astype('uint8')).resize((w,h),Image.LANCZOS).save('docs/relevo/tino/tino-donde.webp',quality=82,alpha_quality=80,method=6)
g=np.array(Image.open('docs/relevo/tino/tino-donde.webp').convert('RGBA'));md=np.array(Image.fromarray((deja*255).astype('uint8')).resize((w,h),Image.LANCZOS));g[...,3]=np.minimum(g[...,3],md);g[g[...,3]==0]=0
Image.fromarray(g).save('docs/relevo/tino/tino-donde-f.webp',quality=90,method=6)
print(w,h,'cuelga %',(H-pie)/H*100,'linea al ancho',pie/W)

