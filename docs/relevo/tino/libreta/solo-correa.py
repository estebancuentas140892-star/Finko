# Tino de la libreta: solo la correa, que sigue por detras del brazo y baja hacia la cadera. El carriel queda debajo de la linea.
from lib import *
from scipy import ndimage as nd
AFUERA=(.9,10,2000,BOL[3])
REF,DIR,ANCHO=(337,553),(-.60,.80),24      # donde la correa se ve recta, hacia donde va y medio ancho
INI,FIN=(262,640),(128,846)
VER=[(178,590),(203,617),(230,641),(262,672),(292,694),(330,700),(330,833),(0,833),(0,590)]
def correa(im):
    g=np.array(im).astype(float);H,W=g.shape[:2];Y,X=np.mgrid[:H,:W].astype(float)
    d=np.array(FIN,float)-INI;L=np.hypot(*d);d/=L;n=np.array((-d[1],d[0]));r=np.array(DIR);rn=np.array((-r[1],r[0]))
    s=(X-INI[0])*d[0]+(Y-INI[1])*d[1];t=(X-INI[0])*n[0]+(Y-INI[1])*n[1]
    u=np.abs(((s/1.0)%28)-14)-7             # el cuero, de ida y vuelta, sin que se note la union
    c=np.stack([nd.map_coordinates(g[...,q],[REF[1]+r[1]*u+rn[1]*t,REF[0]+r[0]*u+rn[0]*t],order=1) for q in range(3)],-1)
    m=Image.new('L',(W*4,H*4));ImageDraw.Draw(m).polygon([(x*4,y*4) for x,y in VER],fill=255);m=np.asarray(m.resize((W,H),Image.BOX))/255.
    w=np.clip(ANCHO+.5-np.abs(t),0,1)*np.clip(19.5-t,0,1)*m*(g[...,3]>200)
    g[...,:3]=g[...,:3]*(1-w[...,None])+c*w[...,None];return Image.fromarray(g.clip(0,255).astype('uint8'))
if __name__=='__main__':
    o=Image.new('RGB',(1560,1500),'#cfe8dc');o.paste(Image.new('RGB',(780,1500),'#1d4a46'),(780,0))
    for j,t in enumerate(('dia','noche')):
        a=limpia(correa(pon(f'tino-sin-{t}.webp',t,COR_,AFUERA)),t,((632,452,710,520),(432,466,486,510)));a.save(f'tino-libreta-{t}.png')
        o.paste(a,(10+j*780,0),a);z=a.crop((80,440,440,785)).resize((720,690),3);o.paste(z,(10+j*780,805),z)
    o.save('/tmp/v.jpg',quality=93)
