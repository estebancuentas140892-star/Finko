from PIL import Image
X=lambda v:round(v*1.5)
for n,t in(('claro','dia'),('oscuro','noche')):
    for f,l in(('saludo',[(0,0,'g'),(393,0,'gg'),(823,0,'c')]),('arreglo',[(0,0,'p'),(320,0,'m'),(1040,0,'a'),(1040,360,'ap'),(2180,0,'l')]),('esquina',[(786,0,'g')]),('mejoras',[(0,0,'b')])):
        I=Image.open(f'src/{f}-{n}.jpg').convert('RGB')
        for x,y,k in l:I.paste(Image.open(f'out/{k}-{t}.png').convert('RGB'),(X(x),X(y)))
        I.save(f'out/{f}-{n}.jpg',quality=91,subsampling=0 if I.width<3000 else 2);print(f,n,I.size)
