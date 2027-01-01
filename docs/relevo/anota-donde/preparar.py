from PIL import Image
import numpy as np,glob
S={'dia':['21yrjp','1i7mux'],'noche':['rmw56c','u8fv86']}
Z=1.5;X=lambda v:round(v*Z)
def op(k): return Image.open(glob.glob(f'*{k}*.jpg')[0]).convert('RGB')
for t,(a,b) in S.items():
    A,B=op(a),op(b)
    A.crop((0,0,X(66),X(58))).save(f'flecha-{t}.png')
    def panel(src,x,w,h,top):
        p=np.asarray(src.crop((X(x),X(top),X(x+w),X(h)))).astype(float).copy()
        n=X(14);W=p.shape[1];l=int(W*.55);p[:n,l:]=p[:n,::-1][:,l:]   # quita la libreta vieja con el lado gemelo
        return p
    def sv(p,n): Image.fromarray(p.clip(0,255).astype('uint8')).save(n)
    sv(panel(A,0,393,873,486),f'p393-{t}.png'); sv(panel(A,393,430,932,520),f'p430-{t}.png')
    for w,h,x,top,t0,t1,ex in((320,568,0,255.5,278,312,20),(360,640,320,295,319,354,24)):
        p=panel(B,x,w,h,top);a0,a1=X(t0-top),X(t1-top)
        sv(p,f'p{w}v-{t}.png')
        u=np.linspace(0,1,a1-a0)[:,None,None];p[a0:a1]=p[a0-4:a0].mean(0)*(1-u)+p[a1:a1+4].mean(0)*u+np.random.default_rng(1).normal(0,.6,(a1-a0,p.shape[1],1))
        c=Image.fromarray(p[:a1].clip(0,255).astype('uint8')).resize((p.shape[1],a1+X(ex)),3)
        sv(np.vstack([np.asarray(c),p[a1:]]),f'p{w}n-{t}.png')
    B.crop((X(1040),0,X(1820),X(360))).save(f'ac-{t}.png');B.crop((X(1040),X(360),X(1608),X(680))).save(f'ac2-{t}.png')
    T=Image.open(f'/tmp/li/tino-libreta-{t}.png');print(T.size,T.getbbox())
    T.save(f'tino-{t}.png')
for t,(a,b) in S.items(): sv(panel(op(b),2180,360,780,417),f'p360m-{t}.png')
for t,(a,b) in S.items():
    A=op(a);sv(panel(A,823,393,873,486),f'p393c-{t}.png');A.crop((X(823),0,X(823)+X(66),X(58))).save(f'flechac-{t}.png')
