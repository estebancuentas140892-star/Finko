from PIL import Image,ImageDraw,ImageFilter
import numpy as np
i=Image.open('assets/tino/tino-saluda.webp').convert('RGBA');W,H=i.size;K=4
m=Image.new('L',(W*K,H*K));P=[(0,800),(38,852),(47,861),(60,870),(72,876),(84,877),(92,875.5),(110,877),(140,884),(170,891),(190,894),(230,894),(245,890),(258,889),(270,886),(284,879),(289,873),(298,862),(304,842),(306,800)]
ImageDraw.Draw(m).polygon([(x*K,y*K) for x,y in P],fill=255);m=m.filter(ImageFilter.GaussianBlur(14)).point(lambda v:255 if v>127 else 0);m=np.array(m.resize((W,H),Image.LANCZOS)).astype(float)
a=np.array(i);a[...,3]=np.minimum(a[...,3],m);a[:845,:,3]=0
f=np.array(m)/255; filo=(f>0)&(np.array(Image.fromarray((f*255).astype('uint8')).filter(ImageFilter.MinFilter(5)))<250)&(np.arange(H)[:,None]>850);a[filo,:3]=np.minimum(a[filo,:3],(58,24,14))
a[a[...,3]==0]=0;Image.fromarray(a).save('docs/relevo/como-te-llamas/saluda-f.webp',quality=90,method=6)
