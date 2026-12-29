# Arma el fondo de la conversacion con las figuras del dibujo del usuario: sin filas, con tamanos y giros distintos.
import sys,random,numpy as np
from PIL import Image,ImageFilter
SRC,OUT,FUERZA,SEM=sys.argv[1],sys.argv[2],float(sys.argv[3]),int(sys.argv[4])
im=Image.open(SRC).convert('RGB');W,H=im.size;a=np.asarray(im).astype(np.float32);k=W/1500
yy,xx=np.mgrid[0:H,0:W].astype(np.float32);u=xx/W*2-1;v=yy/H*2-1
B=lambda u,v:np.stack([np.ones_like(u),u,v,u*u,u*v,v*v,u**3,v**3,u*u*v,u*v*v],-1)
m=np.ones((H,W),bool);s=slice(None,None,8)
for _ in range(6):
    A=B(u[s,s],v[s,s])[m[s,s]];C=np.linalg.lstsq(A,a[s,s][m[s,s]],rcond=None)[0]
    f=B(u,v)@C;d=a-f;m=np.abs(d).max(-1)<9
g=np.abs(d).max(-1)
mk=Image.fromarray(((g>11)*255).astype('uint8')).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.MaxFilter(17))
lab=np.zeros((H,W),np.int32);px=np.asarray(mk)>0
from collections import deque
def comp(x0,y0,x1,y1):
    sub=px[y0:y1,x0:x1];h,w=sub.shape;L=np.zeros((h,w),bool);seen=np.zeros((h,w),bool)
    for sy in range(0,h,5):
        for sx in range(0,w,5):
            if not sub[sy,sx] or seen[sy,sx]:continue
            q=deque([(sy,sx)]);seen[sy,sx]=1;c=[];borde=False
            while q:
                y,x=q.popleft();c.append((y,x));borde|=y in(0,h-1) or x in(0,w-1)
                for Y,X in((y+1,x),(y-1,x),(y,x+1),(y,x-1)):
                    if 0<=Y<h and 0<=X<w and sub[Y,X] and not seen[Y,X]:seen[Y,X]=1;q.append((Y,X))
            if not borde and len(c)>300:
                c=np.array(c);L[c[:,0],c[:,1]]=1
    return L
CAJ=dict(palma=(698,24,848,250),sombrero=(336,46,566,182),hojas=(228,588,374,746),grano=(234,176,322,286),semilla=(572,20,664,108),cafe=(536,132,716,352),tinto=(60,280,212,430),montana=(336,274,560,400),platano=(144,430,400,630),orquidea=(490,440,638,576))
FIG={}
for n,b in CAJ.items():
    x0,y0,x1,y1=[int(t*k) for t in b];L=comp(x0,y0,x1,y1);al=np.asarray(Image.fromarray((L*255).astype('uint8')).filter(ImageFilter.GaussianBlur(2.5))).astype(np.float32)/255
    if n=='montana':al*=np.clip((al.shape[0]*.93-np.arange(al.shape[0]))/(al.shape[0]*.42),0,1)[:,None]
    r=np.where(L.any(1))[0];c=np.where(L.any(0))[0]
    print(n,L.mean().round(2),end='; ')
    if len(r):FIG[n]=(d[y0:y1,x0:x1]*al[...,None])[r[0]:r[-1]+1,c[0]:c[-1]+1],L[r[0]:r[-1]+1,c[0]:c[-1]+1]
w,h=1290,(int(sys.argv[5]) if len(sys.argv)>5 else 1200);base=np.asarray(Image.fromarray(np.clip(f,0,255).astype('uint8')).resize((w,h),Image.LANCZOS)).astype(np.float32)
lum=np.zeros((h,w,3),np.float32);oc=np.zeros((h,w),bool);R=random.Random(SEM);pos=[]
G=(-14,14);T=[('platano',1.45,(-16,8)),('palma',1.45,(-7,7)),('sombrero',1.2,(-12,10)),('cafe',1.35,(-16,16)),('montana',1.4,(-3,3)),('orquidea',1.3,G),('tinto',1.15,(-10,8)),('hojas',1.2,G),('palma',1.05,(-9,9)),('platano',1,G),('cafe',.95,G),('sombrero',.85,G),('orquidea',.9,G),('tinto',.85,G),('montana',.95,(-3,3)),('hojas',.9,G)]+[('grano',.95,G),('hojas',.75,G),('orquidea',.65,G),('grano',.75,G),('cafe',.75,G),('semilla',1,G)]*3+[('hojas',.65,G),('semilla',.9,G),('orquidea',.55,G),('grano',.6,G),('cafe',.62,G)]*6+[('semilla',.8,G),('grano',.5,G)]*8
pos4=[]
if h>1200:T=sorted(T+T,key=lambda t:-t[1])  # alto: la pregunta que ocupa toda la pantalla
for i,(n,e,gi) in enumerate(T):
    D,L=FIG[n];e*=1.13*R.uniform(.93,1.07)*w/W;an=R.uniform(*gi);sz=(max(1,int(D.shape[1]*e)),max(1,int(D.shape[0]*e)))
    ch=[Image.fromarray(D[...,c]).resize(sz,Image.LANCZOS).rotate(an,Image.BICUBIC,expand=True) for c in range(3)]
    D2=np.stack([np.asarray(c) for c in ch],-1);M=Image.fromarray((L*255).astype('uint8')).resize(sz).rotate(an,expand=True)
    aire=25 if e*W/w>.8 else 17
    P=Image.new('L',(M.width+2*aire,M.height+2*aire));P.paste(M,(aire,aire));P=P.resize((P.width//3,P.height//3)).filter(ImageFilter.MaxFilter(2*(aire//3)+1)).resize(P.size);P=np.asarray(P)>40
    dh,dw=D2.shape[:2];mej=None
    for _ in range(260):
        x=R.randint(-int(dw*.35),w-int(dw*.65));y=R.randint(-int(dh*.35),h-int(dh*.65));X,Y=x-aire,y-aire
        a0,b0,a1,b1=max(0,X),max(0,Y),min(w,X+P.shape[1]),min(h,Y+P.shape[0])
        if oc[b0:b1,a0:a1][P[b0-Y:b1-Y,a0-X:a1-X]].any():continue
        cx,cy=x+dw/2,y+dh/2;ig=min([((cx-p)**2+(cy-q)**2)**.5 for t,p,q in pos if t==n] or [900])
        if ig<(300 if len(T)-i>26 else 210):continue
        rr=(dw*dh)**.5*.42;pt=min([((cx-p)**2+(cy-q)**2)**.5-r0-rr for t,p,q,r0 in pos4] or [0])+.18*min(ig,600)-abs(cx-w/2)/w*40
        if mej is None or pt>mej[0]:mej=(pt,x,y)
    if not mej:continue
    _,x,y=mej;pos.append((n,x+dw/2,y+dh/2));pos4.append((n,x+dw/2,y+dh/2,(dw*dh)**.5*.42));a0,b0,a1,b1=max(0,x),max(0,y),min(w,x+dw),min(h,y+dh)
    lum[b0:b1,a0:a1]+=D2[b0-y:b1-y,a0-x:a1-x];Z=np.asarray(M)>40;oc[b0:b1,a0:a1]|=Z[b0-y:b1-y,a0-x:a1-x]
print(len(pos));Image.fromarray(np.clip(base+lum*FUERZA,0,255).astype('uint8')).save(OUT)
# De noche: el mismo relieve sobre el verde oscuro (n) o con luz de luna (l)
g=lum.mean(-1,keepdims=True);Y,X=np.mgrid[0:h,0:w].astype(np.float32);t=(Y/h)[...,None]
c=lambda x:np.array([int(x[i:i+2],16) for i in(1,3,5)],np.float32)
for n,ar,ab,lz,luz in(('n','#1a4a40','#0f2f28','#9fd8bf',.0),('l','#19464a','#0e2c30','#aadccf',1)):
    b=c(ar)*(1-t)+c(ab)*t
    r=np.sqrt(((X-w*.74)/(w*.62))**2+((Y-h*.16)/(h*.62))**2)[...,None];gl=np.clip(1-r,0,1)**1.6*luz
    b=b+gl*np.array([30,54,56],np.float32)
    out=b+np.clip(g,0,None)*c(lz)/255*(.95+.9*gl)+np.clip(g,None,0)*np.array([.32,.5,.46],np.float32)*.9
    out+=np.random.default_rng(1).normal(0,.6,(h,w,1))
    Image.fromarray(np.clip(out,0,255).astype('uint8')).save(OUT.replace('.png','-'+n+'.png'))
