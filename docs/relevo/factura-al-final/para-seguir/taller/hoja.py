import sys
from PIL import Image,ImageDraw,ImageFont
# hoja.py salida ancho "archivo|titulo" ...
F=lambda z:(lambda f:(f.set_variation_by_axes([700]),f)[1])(ImageFont.truetype('/home/user/hablar-muestra/onest-variable.woff2',z))
out,W=sys.argv[1],int(sys.argv[2]);T=[a.split('|') for a in sys.argv[3:]]
cs=['light','dark'] if any('{}' in a for a,_ in T) else ['']
ims=[[Image.open(a.format(c)).convert('RGB') for a,_ in T] for c in cs];H=max(round(i.height*W/i.width) for r in ims for i in r)
o=Image.new('RGB',(len(T)*(W+24)+24,len(cs)*(H+24)+90),'#d9e4d8');d=ImageDraw.Draw(o)
for i,(a,t) in enumerate(T):
    x=24+i*(W+24);r='recomiendo' in t;z=round(W*.046);f=F(z)
    while d.textlength(t,font=f)>W-16: z-=1;f=F(z)
    if r:d.rounded_rectangle((x,14,x+W,76),20,fill='#17473b')
    d.text((x+W/2-d.textlength(t,font=f)/2,45-z*.65),t,font=f,fill='#ffe28c' if r else '#0d3527')
    for j in range(len(cs)):
        m=ims[j][i];o.paste(m.resize((W,round(m.height*W/m.width)),Image.LANCZOS),(x,90+j*(H+24)))
o.save(out,quality=90);print(o.size)
