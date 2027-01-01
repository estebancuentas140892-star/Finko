import sys,os
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
T='/home/user/Finko/docs/relevo/tino/';sys.path.insert(0,T);A=__import__('acabados');mc=A.mc
r=Image.open(T+'tino-retire.webp').convert('RGBA')
def rec(caja,z,pol):  # una pieza de Retire, recortada por su contorno
    b=r.crop(caja);m=Image.new('L',(b.width*4,b.height*4));ImageDraw.Draw(m).polygon([(x/z*4,y/z*4) for x,y in pol],fill=255)
    b.putalpha(Image.fromarray(np.minimum(np.asarray(m.resize(b.size,Image.BOX)),np.asarray(b.getchannel('A')))));return b
BAG=rec((0,540,330,833),2.2,[(40,345),(-5,440),(-5,500),(25,545),(130,583),(150,618),(180,614),(200,608),(430,648),(480,643),(560,632),(610,622),(643,612),(662,560),(679,412),(640,415),(560,385),(513,335),(478,300),(440,230),(426,164),(230,137),(190,114),(120,118),(25,270)])
COR=rec((200,360,460,660),2.5,[(575,222),(612,285),(618,350),(602,420),(602,470),(550,542),(380,750),(255,750),(265,706),(380,585),(463,485),(461,452),(512,390),(530,385),(548,300)])
def pega(a,b,e,x,y,ver):
    b=b.resize((round(b.width*e),round(b.height*e)),3);c=Image.new('RGBA',a.size);c.paste(b,(x,y))
    m=Image.new('L',(a.width*4,a.height*4),0);ImageDraw.Draw(m).polygon([(p*4,q*4) for p,q in ver],fill=255)
    m=np.asarray(m.resize(a.size,Image.BOX))/255.
    k=np.asarray(c.getchannel('A'))*m;c.putalpha(Image.fromarray(k.astype('uint8')));o=a.copy();o.alpha_composite(c);return o,k
def raya(g,pts,a0,a1):
    from scipy.interpolate import CubicSpline
    p=np.array(pts,float);q=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];c=CubicSpline(q/q[-1],p);l=mc.lch(g[...,:3])[0];con=np.median(g[(l<22)&(g[...,3]>250)][:,:3],0)
    m=Image.new('L',(g.shape[1]*4,g.shape[0]*4));d=ImageDraw.Draw(m)
    for u in np.linspace(0,1,300):
        x,y=c(u)*4;w=(a0+(a1-a0)*u)*2;d.ellipse((x-w,y-w,x+w,y+w),fill=255)
    m=np.asarray(m.resize((g.shape[1],g.shape[0]),Image.BOX))[...,None]/255.;g[...,:3]=g[...,:3]*(1-m)+con*m
def pon(n,t,correa,bolso,brazo=None):
    a=Image.open(n).convert('RGBA')
    a,k1=pega(a,COR,*correa);a,k2=pega(a,BAG,*bolso);g=np.array(a).astype(float);g0=g.copy()
    k=.93 if t=='noche' else 1
    l,c,h=mc.lch(g[...,:3]);z=(1-mc.rampa(c,13,21))*(1-mc.rampa(l,55,66))*mc.rampa(l,15,22)
    col=A.tono(np.clip((l-14)/46+.12,0,.85),A.CUERO,1);z=z[...,None];g[...,:3]=g[...,:3]*(1-z)+col*z
    l,c,h=mc.lch(g[...,:3]);z=mc.rampa(l,66,76)*(1-mc.rampa(c,14,22));z=z[...,None];g[...,:3]=g[...,:3]*(1-z)+g[...,:3]*np.array([1,.96,.90])*z
    w=np.maximum(k1,k2)[...,None]/255.
    f=g.copy();f[...,:3]=f[...,:3]*(.97 if t=='dia' else .86)
    g=g0*(1-w)+f*w;g[...,3]=g0[...,3]
    if brazo:raya(g,*brazo)
    return Image.fromarray(g.clip(0,255).astype('uint8'))
def limpia(im,t,bigotes=(),cajas=((444,485,606,722),)):
    from scipy import ndimage as nd
    g=np.array(im).astype(float);l,c,h=mc.lch(g[...,:3]);con=np.median(g[(l<22)&(g[...,3]>250)][:,:3],0)
    y=g[...,:3]@[.3,.59,.11];w=(1-mc.rampa(l,24,36))[...,None]*(h<50)[...,None];zz=np.zeros(l.shape);zz[488:815,444:735]=1;zz[455:520,425:490]=1;w=w*zz[...,None]
    liso=con*np.clip(y/(con@[.3,.59,.11]),.75,1.9)[...,None];g[...,:3]=g[...,:3]*(1-w)+liso*w   # el contorno, de un solo tono
    for x0,y0,x1,y1 in cajas:   # la orilla del lapiz, sin puntos
        s=g[y0:y1,x0:x1];ys=s[...,:3]@[.3,.59,.11];m=np.stack([nd.median_filter(s[...,q],3) for q in range(3)],-1)
        Y,X=np.mgrid[y0:y1,x0:x1];ux,uy=.528,.849;k=((np.abs(ys-m@[.3,.59,.11])>9)&(np.abs((X-456)*-uy+(Y-500)*ux)<17))[...,None];s[...,:3]=np.where(k,m,s[...,:3])
    if t=='noche':
        a=g[...,3]>90;cuerpo=nd.binary_dilation(nd.binary_opening(a,iterations=6),iterations=2)
        for x0,y0,x1,y1 in bigotes:
            z=np.zeros(a.shape);z[y0:y1,x0:x1]=1;z=z*(~cuerpo)*(g[...,3]>0);z=np.clip(nd.gaussian_filter(z,1)*1.6,0,1)[...,None]
            g[...,:3]=g[...,:3]*(1-z)+np.array(COBRE)*z
    return Image.fromarray(g.clip(0,255).astype('uint8'))
COBRE=(181,116,76)
