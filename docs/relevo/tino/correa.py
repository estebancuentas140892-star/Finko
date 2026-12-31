# Va al final, despues de acabados.py y adelante.py: lee de antes/ lo que ellos dejan y escribe aca.
# La correa del carriel pasa por detras de Tino. Usa la misma correa del dibujo: la mueve y la alarga, no dibuja otra.
import numpy as np,sys
from PIL import Image,ImageDraw
from scipy import ndimage as nd
from scipy.interpolate import splprep,splev
def curva(P,n=600):
  t,_=splprep(np.array(P,float).T,s=0,k=min(3,len(P)-1));u=np.linspace(0,1,4000);x,y=splev(u,t);L=np.r_[0,np.cumsum(np.hypot(np.diff(x),np.diff(y)))]
  v=np.interp(np.linspace(0,L[-1],n),L,u);x,y=splev(v,t);a,b=splev(v,t,der=1);h=np.hypot(a,b);return np.c_[x,y],np.c_[-b/h,a/h],L[-1]
def poli(P,s,k=4):
  m=Image.new('L',(s[1]*k,s[0]*k),0);ImageDraw.Draw(m).polygon([(x*k,y*k) for x,y in P],fill=255);return np.asarray(m.resize((s[1],s[0]),1))/255.
VIEJA=[(379,690),(392,709),(410,724),(432,736),(455,743),(478,741),(498,730)]
def cinta(im,N,s0,s1,w=11.5):
  # textura de la correa vieja entre s0 y s1, puesta a lo largo de N
  H,W=im.shape[:2];C,n,_=curva(VIEJA);D,m,_=curva(N,900)
  y0,y1,x0,x1=700,775,315,515;yy,xx=np.mgrid[y0*3:y1*3,x0*3:x1*3];q=np.c_[(xx.ravel()+.5)/3-.5,(yy.ravel()+.5)/3-.5]
  from scipy.spatial import cKDTree
  d,i=cKDTree(D).query(q);o=((q-D[i])*m[i]).sum(1);ok=(np.abs(o)<=w)&(d<=w+.6)
  s=s0+(s1-s0)*i/899.;j=np.clip(s*599,0,599);jx=lambda A:np.interp(j,np.arange(600),A)
  px=jx(C[:,0])+o*jx(n[:,0]);py=jx(C[:,1])+o*jx(n[:,1]);out=np.zeros((q.shape[0],4))
  R=im.copy();mala=R[...,3]<.98;ix=nd.distance_transform_edt(mala,return_indices=True)[1];R=R[ix[0],ix[1]]
  for c in range(3):out[:,c]=nd.map_coordinates(R[...,c],[py,px],order=1)
  borde=np.clip((np.abs(o)-(w-4.2))/1.2,0,1)[:,None];col=np.array(im[int(705),int(425)][:3])
  out[:,:3]=out[:,:3]*(1-borde)+np.array(LIN)*borde;out[:,3]=ok
  al=out[:,3:];z=np.c_[out[:,:3]*al,al].reshape(y1-y0,3,x1-x0,3,4).mean((1,3));Z=np.zeros((H,W,4));Z[y0:y1,x0:x1]=np.dstack([z[...,:3]/np.maximum(z[...,3:],1e-6),z[...,3:]]);return Z
def bajo(a,b):
  A=a[...,3:];B=b[...,3:];o=A+B*(1-A);return np.dstack([(a[...,:3]*A+b[...,:3]*B*(1-A))/np.maximum(o,1e-6),o])
LIN=None
def quita(s):
  izq=poli([(364,687.8),(402,683.8),(414,694),(430,706),(456,722),(474,719),(484,713),(489,713),(492,719),(500,723),(503,731),(490,745),(460,752),(420,748),(376,722)],s)
  der=poli([(668.5,707.5),(674,703.5),(684,699.5),(695,697.8),(704,699.3),(710,697.5),(714,691),(724,691),(724,720),(708,745),(684,756),(679.3,750),(671.5,729)],s)
  return (1-izq)*(1-der)
def arma(f,modo):
  global LIN
  im=np.asarray(Image.open(f).convert('RGBA')).astype(float)/255;H,W=im.shape[:2];LIN=im[780,362,:3]
  a=im.copy()
  if modo=='B':
    # fuera la vieja, desde el brazo hasta cerca del aro, y la del otro lado
    a[...,3]*=quita((H,W))
    n=cinta(im,[(320,722),(352,739),(392,749),(432,752),(466,747),(488,735),(503,722)],.12,.97)
    a=bajo(a,n)
  return Image.fromarray((a.clip(0,1)*255).round().astype('uint8'))
if __name__=='__main__':
  for y,(t,c) in enumerate((('dia',(170,215,150,255)),('noche',(24,60,46,255)))):
    i=arma(f'antes/tino-donde-{t}.webp','B')
    if t=='dia':I0=i
    else: # la lengueta de noche salia doble: es la de dia, con la luz de noche
      A=np.asarray(I0).astype(float);B=np.asarray(i).astype(float).copy();k=np.median(B[712:745,530:580,:3].reshape(-1,3),0)/np.median(A[712:745,530:580,:3].reshape(-1,3),0)
      m=np.zeros(A.shape[:2]);m[753:822,582:645]=1;m=nd.gaussian_filter(m,1.5)[...,None];B[...,:3]=B[...,:3]*(1-m)+A[...,:3]*k*m;i=Image.fromarray(B.clip(0,255).round().astype('uint8'));LG=(A[...,:3]*k,m)
    i.save(f'tino-donde-{t}.webp',quality=95,method=6,exact=True)
    f=np.asarray(Image.open(f'antes/tino-donde-f-{t}.webp').convert('RGBA')).astype(float);f[...,3]*=quita(f.shape[:2])
    if t=='noche':f[...,:3]=f[...,:3]*(1-LG[1])+LG[0]*LG[1]
    Image.fromarray(f.clip(0,255).round().astype('uint8')).save(f'tino-donde-f-{t}.webp',quality=95,method=6)
