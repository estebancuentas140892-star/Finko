# quita la correa del dibujo plano
from PIL import Image,ImageDraw
import numpy as np
im=Image.open('/tmp/li/e.png').convert('RGBA');a=np.array(im).astype(float)
K=4;X0,Y0,W,H=140,500,360,320
C=(170,56,1);P=(251,140,61);L=(66,3,1)
def m(pts):
    i=Image.new('L',(W*K*2,H*K*2));ImageDraw.Draw(i).polygon([(x*2,y*2) for x,y in pts],fill=255)
    return np.asarray(i.resize((W,H),Image.BOX))/255.
def sm(pts,n=12):
    from scipy.interpolate import CubicSpline
    p=np.array(pts,float);t=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];c=CubicSpline(t,p);return [tuple(v) for v in c(np.linspace(0,t[-1],n*len(p)))]
s=a[Y0:Y0+H,X0:X0+W]
def pon(k,c):s[...,:3]=s[...,:3]*(1-k[...,None])+np.array(c)*k[...,None];s[...,3]=np.maximum(s[...,3],255*k)
baja=sm([(565,428),(640,492),(712,585),(800,727),(872,848),(960,972),(1058,1068)])
sube=sm([(565,428),(672,474),(752,566),(842,712),(912,832),(1000,948),(1085,1034),(1192,1068)])
# todo el ancho de la correa, a cafe
arr=sm([(300,90),(380,100),(520,165),(690,310),(830,462)])
aba=sm([(590,452),(480,385),(360,325),(190,330)])
pon(m(arr+[(900,520),(1215,1066),(1192,1068)]+sube[::-1]+aba+[(150,330),(300,90)]),C)
# la crema del pecho llega hasta el brazo
pon(m([(826,440),(822,500),(800,565),(806,655)]+[q for q in sube if q[1]>600]+[(1212,1068),(1000,640),(850,466)]),P)
pon(m([(900,500),(820,468),(800,565),(806,655),(1180,1060),(1212,1066)]),P)
from scipy import ndimage as nd
reg=nd.binary_dilation(m(arr+[(900,520),(1215,1066),(1192,1068)]+sube[::-1]+aba+[(150,330),(300,90)])>0,iterations=3)
q=s[...,:3].copy();d=np.stack([np.abs(q-np.array(c)).sum(-1) for c in(C,P)],-1);cl=nd.median_filter((d[...,1]<d[...,0]).astype(float),7)
suav=nd.gaussian_filter((nd.median_filter(cl,5)>.5).astype(float),.6)[...,None];osc=q.sum(-1)<150
sel=(reg&~nd.binary_opening(osc,iterations=2))[...,None]
s[...,:3]=np.where(sel,np.array(C)*(1-suav)+np.array(P)*suav,q)
pon(m(baja+[(1150,1095),(1240,1085),(1192,1066)]+sube[::-1]),L)
# la espalda, una sola linea
ext=sm([(300,-4),(244,112),(165,255),(97,392),(40,540)]);inte=sm([(372,-4),(318,112),(228,268),(160,410),(105,560)])
fuera=m([(-5,-5)]+ext+[(-5,540)]);s[...,3]*=1-fuera
pon(m(ext+inte[::-1]),L)
a[Y0:Y0+H,X0:X0+W]=s
Image.fromarray(a.clip(0,255).round().astype('uint8')).save('/tmp/li/e-sin.png')
