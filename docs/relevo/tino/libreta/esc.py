from carriel import *
M=110
def esc(t,bx=-14,by=514,e=.93):
    a=Image.open(T+f'finales/tino-escribe-{t}.webp').convert('RGBA');b=Image.new('RGBA',(a.width+M,a.height));b.paste(a,(M,0));b.save('/tmp/li/x.png')
    q=[(-M,480),(260,480),(215,560),(158,580),(137,604),(117,650),(107,700),(113,728),(150,770),(185,800),(185,823),(-M,823)]
    br=([(150,575),(128,625),(112,680),(108,712),(118,738),(150,772),(190,806)],1.5,8)
    o=pon('/tmp/li/x.png',t,(.1,0,0,[(0,0),(1,0),(1,1)]),(e,bx+M,by,[(x+M,y) for x,y in q]),([(x+M,y) for x,y in br[0]],*br[1:]))
    # arriba del brazo, el carriel pasa por detras de la espalda
    g=np.array(o).astype(float);h=np.array(b).astype(float);w=(h[...,3]/255)*np.clip((606-np.arange(h.shape[0]))/8,0,1)[:,None]
    g[...,:3]=g[...,:3]*(1-w[...,None])+h[...,:3]*w[...,None]
    return Image.fromarray(g.clip(0,255).astype('uint8'))
if __name__=='__main__':
    o=Image.new('RGB',(1760,840),'#cfe8dc');o.paste(Image.new('RGB',(880,840),'#1d4a46'),(880,0))
    for j,t in enumerate(('dia','noche')):
        a=esc(t);a.save(f'tino-escribe-{t}.png');o.paste(a,(j*880,0),a)
    o.save('/tmp/v.jpg',quality=93)
