cd /tmp/t; export MOVI=5,18,7,4,6,1,3,3,8 FO=b NO=l OCHO=A
node once-tres.mjs t11 g 1 A light >l1 2>&1 & node once-tres.mjs t11 g 1 A dark >l2 2>&1; wait; cat l1 l2 | cut -c1-300

python3 - <<'P'
from PIL import Image,ImageDraw,ImageFont
F=lambda z:(lambda f:(f.set_variation_by_axes([700]),f)[1])(ImageFont.truetype('/home/user/hablar-muestra/onest-variable.woff2',z))
def hoja(cs,vs,T,out,W=590):
 H=round(1574*W/786);o=Image.new('RGB',(len(vs)*(W+24)+24,len(cs)*(H+24)+96),'#d9e4d8');d=ImageDraw.Draw(o)
 for i,(v,t) in enumerate(zip(vs,T)):
  x=24+i*(W+24);r='recomiendo' in t
  if r:d.rounded_rectangle((x,16,x+W,78),20,fill='#17473b')
  f=F(27);d.text((x+W/2-d.textlength(t,font=f)/2,29),t,font=f,fill='#ffe28c' if r else '#0d3527')
  for j,c in enumerate(cs):
   n=f'g-hoy11-{c}.png' if v=='H' else f'g-t11-{v}-{c}.png'
   o.paste(Image.open(n).convert('RGB').resize((W,H),Image.LANCZOS),(x,96+j*(H+24)))
 o.save(out,quality=90);print(o.size)
hoja(('light','dark'),'123T',['1. Con su chulito (recomiendo)','2. Solo lo que falta','3. Casilla hundida','La 1, con el recibo también'],'/mnt/project-files/registrar/ya-escrito-tres-opciones.jpg')
P
