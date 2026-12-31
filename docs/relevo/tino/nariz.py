# La nariz de Tino (Esteban, 2026-12-31), calcada de la imagen que mostró: café como su pelo, con su fosa, casi sin brillo y con el labio partido.
# Integrada: nace del pelo, sin anillo, y la silueta no cambia. Reemplaza la de acabados.py y va al final de todo, una sola vez por dibujo.
# python3 docs/relevo/tino/nariz.py <salida> tino-escribe-dia.webp... Un Tino nuevo: su lugar en PON y el borde de su nariz vieja en acabados.BORDE.
import os
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.interpolate import splprep, splev

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
A = __import__('acabados')
mc = A.mc
NARIZ=[(263,262),(284,222),(330,204),(400,194),(470,192),(515,208),(543,245),(546,300),(530,352),(500,396),(458,428),(415,441),(378,436),(340,412),(305,376),(276,335),(261,298)]
LABIO=[(398,462),(440,452),(484,428),(520,402),(512,438),(484,474),(440,504),(400,516),(372,514),(390,492)]
S=8
def suave(P,n=200):
    P=np.array(P+[P[0]],float);t,_=splprep(P.T,s=40,per=True);return np.array(splev(np.linspace(0,1,n),t)).T
def masc(P,M,W,H,mas=0):
    q=P@M[:,:2].T+M[:,2];i=Image.new('L',(W*S,H*S));d=ImageDraw.Draw(i);z=[tuple(v) for v in q*S];d.polygon(z,fill=255)
    a=np.asarray(i)
    if mas:
        x0,y0,x1,y1=[int(v) for v in (*(q.min(0)-mas-4)*S,*(q.max(0)+mas+4)*S)];x0=max(x0,0);y0=max(y0,0)
        b=np.zeros_like(a);b[y0:y1,x0:x1]=(nd.distance_transform_edt(a[y0:y1,x0:x1]==0)<=mas*S)*255;a=b
    return np.asarray(Image.fromarray(a).resize((W,H),Image.BOX))/255.
hx=lambda s:np.array([int(s[i:i+2],16) for i in(0,2,4)],float)
SOM,MED,LUZ,FOSA,BRI=hx('3a1c10'),hx('613224'),hx('8a4e36'),hx('2c1209'),hx('cf9674')
# escala, giro en grados y a dónde va el centro
PON={'balcon':(.2,2,(649,460)),'escribe':(.204,14,(639,566)),'donde':(.166,14,(594,467)),'anota':(.16,4,(661,418))}
def nariz(g,n,k,cfg=None):
    H,W=g.shape[:2];e,r,(cx,cy)=cfg or PON[n];r=np.deg2rad(r);R=e*np.array([[np.cos(r),-np.sin(r)],[np.sin(r),np.cos(r)]])
    M=np.c_[R,np.array([cx,cy])-R@np.array([405,315])];gr=31*e*1.16
    a,b=suave(NARIZ),suave(LABIO)
    l,c,h=mc.lch(g[...,:3]);op=g[...,3]>250;cont=np.median(g[(l<22)&op][:,:3],0)
    A4=np.asarray(Image.fromarray(g[...,3].astype('uint8')).resize((W*4,H*4),Image.BICUBIC))
    hondo=nd.zoom(nd.distance_transform_edt(np.pad(nd.gaussian_filter(A4.astype(float),2)>128,1))[1:-1,1:-1]/4,.25,order=1)[:H,:W]
    borde=np.clip(hondo-gr*.95+.5,0,1)                      # 0 en el contorno de siempre
    N=np.minimum(masc(a,M,W,H),borde);L=np.minimum(masc(b,M,W,H),np.clip(hondo-gr*.9+.5,0,1))
    fino=gr*.42;C=masc(a,M,W,H,fino);CL=masc(b,M,W,H,gr*.55)
    # 1. piel limpia donde estaba la nariz de antes y su halo
    i=Image.new('L',(W,H));ImageDraw.Draw(i).polygon(A.BORDE[n],fill=1);v=np.asarray(i)>0
    Y,X=np.mgrid[:H,:W];zona=nd.binary_dilation(v,iterations=int(gr*2.1))&(hondo>gr*1.0)
    bueno=op&~nd.binary_dilation(v,iterations=int(gr*2.1)+1)&nd.binary_erosion(l>40,iterations=2)&(hondo>gr*1.6)&(h>40)
    cerca=nd.binary_dilation(zona,iterations=26);w=(bueno&cerca).astype(float)
    # relleno por difusion, para que cafe y crema sigan su camino
    f=g[...,:3].copy();ix=nd.distance_transform_edt(~bueno,return_distances=False,return_indices=True);f0=g[ix[0],ix[1],:3];f[zona]=f0[zona]
    for _ in range(60):
        q=np.stack([nd.gaussian_filter(f[...,j],1.5) for j in range(3)],-1);f[zona]=q[zona]
    ruido=g[...,:3]-np.stack([nd.gaussian_filter(g[...,j],2.5) for j in range(3)],-1)
    ruido=np.where(bueno[...,None],np.clip(ruido,-9,9),0);tr=np.roll(ruido,(int(gr*1),int(gr*8)),(0,1));f+=tr*zona[...,None]*.8
    m=np.clip(nd.gaussian_filter(zona.astype(float),1.0)*1.6-.3,0,1)[...,None]*(hondo>gr*.95)[...,None]
    g[...,:3]=g[...,:3]*(1-m)+f*m
    piel=g[...,:3].copy()
    # 2. sombra suave del pelo que cae hacia la nariz
    d=nd.distance_transform_edt(masc(a,M,W,H)<.5);s=np.exp(-(d/(gr*1.25))**2)[...,None]*.42*(hondo>gr*.8)[...,None]
    g[...,:3]=g[...,:3]*(1-s)+(hx('5a2f18')*k)*s
    # 3. entre la nariz y la silueta, el contorno de siempre
    fuera=np.maximum(C,CL)*1.;ext=masc(a,M,W,H,gr*1.6)*np.clip(gr*1.25-hondo,0,1);ext=np.maximum(ext,masc(b,M,W,H,gr*1.4)*np.clip(gr*1.1-hondo,0,1))
    fuera=np.maximum(fuera,ext)[...,None];g[...,:3]=g[...,:3]*(1-fuera)+cont*fuera
    # 4. la nariz
    P=np.stack([X,Y],-1)-M[:,2];P=P@np.linalg.inv(R).T;u,v2=(P[...,0]-405)/142,(P[...,1]-315)/124
    bola=np.sqrt(np.clip(1-(u*u+v2*v2)*.72,0,1));gn=nd.gaussian_filter(np.random.default_rng(3).normal(size=(H,W)),.8);gn/=gn.std()
    q=np.clip(.05+.62*bola-.27*v2+.05*u+gn*.03,0,1)[...,None]
    col=np.where(q<.5,SOM+(MED-SOM)*q*2,MED+(LUZ-MED)*(q-.5)*2)
    def el(uo,vo,ru,rv,gi,po=2):
        t=np.deg2rad(gi);U,V=u-uo,v2-vo;return np.sqrt(((U*np.cos(t)+V*np.sin(t))/ru)**2+((-U*np.sin(t)+V*np.cos(t))/rv)**2)
    b1=np.exp(-el(.36,-.52,.5,.22,3)**2)[...,None]*.36;col=col*(1-b1)+BRI*b1
    # la fosa: una coma, honda adentro y suave en la orilla
    t=np.deg2rad(35);U,V=u+.43,v2-.24;p1=U*np.cos(t)+V*np.sin(t);p2=-U*np.sin(t)+V*np.cos(t)-.75*p1*p1
    di=np.sqrt((p1/.30)**2+(p2/(.17-.13*np.clip(p1,-.3,.3)))**2)
    ho=nd.gaussian_filter(np.clip((1.12-di)*2.1,0,1),.6)[...,None]*.8
    ri=np.exp(-((di-1.45)/.35)**2)[...,None]*(p2<0)[...,None]*.14;ri=nd.gaussian_filter(ri,(.7,.7,0));col=col*(1-ri)+LUZ*1.08*ri
    col=col*(1-ho)+FOSA*ho
    g[...,:3]=g[...,:3]*(1-N[...,None])+col*k*N[...,None]
    # 5. el labio, de la misma piel de su hocico
    p=np.median(piel[(L<.1)&(l>50)&(h>50)&nd.binary_dilation(L>.5,iterations=22)],0)
    t=np.clip((P[...,1]-400)/110,0,1)[...,None];lab=p*(.8+.2*t);g[...,:3]=g[...,:3]*(1-L[...,None])+lab*L[...,None]
    return g

if __name__=='__main__':
    os.makedirs(sys.argv[1],exist_ok=True)
    for f in sys.argv[2:]:
        _,n,t=os.path.basename(f)[:-5].split('-');g=nariz(mc.lee(f),n,1 if t=='dia' else .93)
        Image.fromarray(g.clip(0,255).round().astype('uint8')).save(os.path.join(sys.argv[1],os.path.basename(f)),quality=92,method=6)
