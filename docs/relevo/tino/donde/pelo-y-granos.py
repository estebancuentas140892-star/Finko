"""Pelo, granos en la frente y las dos capas de tino-donde.svg (ADR 389).

Uso, desde la raiz: pinta tino-donde.svg a 1570 x 2048 sin fondo como donde.png, aca mismo, y corre este archivo.
Deja tino-donde.webp y tino-donde-f.webp (el carriel, que pasa por delante de la linea).
"""
import sys,importlib.util,numpy as np
from PIL import Image
R=importlib.util.spec_from_file_location('luz','scripts/tino-luz.py');luz=importlib.util.module_from_spec(R);R.loader.exec_module(luz)
im=Image.open('donde.png').convert('RGBA');caja=im.getbbox();im=im.crop(caja)
o=luz.con_luz(im,'donde')
esc=2048/1796.57;S0=1300/1003.73;B=1796.57/1300;X0=(1300-1377.26/B)/2
a,tx,ty=1.30899,-259.355,20.6459;sx=(1300-662.34*S0)/2
k=S0*a*B*esc;ex=((sx*a+tx)-X0)*B*esc-caja[0];ey=ty*B*esc-caja[1]
g=Image.open('docs/relevo/tino/donde/grano.png').convert('RGBA')
from PIL import ImageFilter
if len(sys.argv)<2:
  for x,y,r in ((306,102,24),(354,86,4),(402,92,-14),(447,118,-38)):
    w=43*k;q=g.resize((round(w),round(w*g.height/g.width)),Image.LANCZOS).rotate(-r,expand=True,resample=Image.BICUBIC)
    P=(round(x*k+ex-q.width/2),round(y*k+ey-q.height/2))
    s=Image.new('RGBA',o.size);m=Image.new('L',o.size);m.paste(q.getchannel('A'),(P[0]+3,P[1]+8));m=m.filter(ImageFilter.GaussianBlur(6))
    m=np.minimum(np.array(m)*.5,np.array(o.getchannel('A')));s=Image.new('RGBA',o.size,(40,14,8,255));s.putalpha(Image.fromarray(m.astype('uint8')))
    o=Image.alpha_composite(o,s);c=Image.new('RGBA',o.size);c.paste(q,P);o=Image.alpha_composite(o,c)
W=760;H=round(o.height*W/o.width);t=o.resize((W,H),Image.LANCZOS);t.save('tino-donde.webp',quality=80,alpha_quality=80,method=6)
y=np.arange(im.height)+caja[1]
e=np.interp(y,[1840,1864,1888,1900,1912,1924,1936,1950],[418,417,420,424,428,436,448,470])
m=np.clip(np.arange(im.width)[None]+caja[0]-e[:,None]+.5,0,1)*(y>=1850)[:,None]
f=np.array(o);f[...,3]=np.minimum(f[...,3],m*255);f=np.array(Image.fromarray(f).resize((W,H),Image.LANCZOS));f[f[...,3]==0]=0
Image.fromarray(f).save('tino-donde-f.webp',quality=90,method=6)
print(o.size,W,H,'linea al',(im.height-(1932-caja[1]))/im.height)
