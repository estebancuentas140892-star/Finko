from PIL import Image,ImageFilter
from collections import deque
a=Image.open('/home/user/Finko/assets/tino/tino-perfil.webp').convert('RGB');w,h=a.size;p=a.load()
def tino(x,y):
    r,g,b=p[x,y];l=(r+g+b)/3
    return r>g+14 and r>b+14 and not(l>150 and r-b<95) or (l<62 and r>=g-4)
seen=[[0]*w for _ in range(h)];q=deque()
for x in range(w):q.append((x,0))
for y in range(h):q.append((0,y));q.append((w-1,y))
while q:
    x,y=q.popleft()
    if not(0<=x<w and 0<=y<h) or seen[y][x] or tino(x,y):continue
    seen[y][x]=1
    for d in((1,0),(-1,0),(0,1),(0,-1)):q.append((x+d[0],y+d[1]))
# solo la pieza mas grande
best=set();vis=set()
for y0 in range(0,h,3):
  for x0 in range(0,w,3):
    if seen[y0][x0] or (x0,y0) in vis:continue
    c={(x0,y0)};q=deque(c)
    while q:
        x,y=q.popleft()
        for d in((1,0),(-1,0),(0,1),(0,-1)):
            n=(x+d[0],y+d[1])
            if 0<=n[0]<w and 0<=n[1]<h and not seen[n[1]][n[0]] and n not in c:c.add(n);q.append(n)
    vis|=c
    if len(c)>len(best):best=c
m=Image.new('L',(w,h),0)
for x,y in best:m.putpixel((x,y),255)
m=m.filter(ImageFilter.GaussianBlur(.7))
o=a.convert('RGBA');o.putalpha(m);o.save('/tmp/t/tino-cara.png')
z=Image.new('RGB',(832,832),'#1a6b4d');z.paste(o.resize((832,832)).convert('RGB'),(0,0),o.resize((832,832)).split()[3]);z.save('/tmp/t/z.png')
