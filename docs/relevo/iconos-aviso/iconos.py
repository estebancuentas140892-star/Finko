"""Aviso (a) y peligro (p), cuatro opciones de peligro por escoger. Uso: python3 iconos.py <carpeta>. Usa las piezas de ../iconos-familia/iconos.py"""
import importlib.util, os, sys
_e = importlib.util.spec_from_file_location("familia", os.path.join(os.path.dirname(os.path.abspath(__file__)), "../iconos-familia/iconos.py")); _m = importlib.util.module_from_spec(_e); _e.loader.exec_module(_m); globals().update(vars(_m))
def exc(x,y,h,w=2.9,r=1.65,gap=1.35):  # signo: palo que se adelgaza, y punto
    a=Polygon([(x-w/2,y),(x+w/2,y),(x+w*.34,y+h),(x-w*.34,y+h)]).buffer(.45)
    return a|C(x,y+h+gap+r+.3,r)
def pol(n,r,giro,c=1.6,x=12,y=12): return Polygon([(x+(r-0)*math.cos(math.radians(giro+k*360/n)),y+r*math.sin(math.radians(giro+k*360/n))) for k in range(n)]).buffer(-c).buffer(c,quad_segs=12)
O={}
def P(*c): return Polygon(c)
def sua(g,c=.5): return g.buffer(-c).buffer(2*c).buffer(-c)
# aviso: senal mas triangular, mas alta, signo mas grande
s=sombrero_p(12,5.9,.7,-7)
t=P((9,1.5),(15,1.5),(25,23.6),(-1,23.6)).buffer(-1.7).buffer(1.7,quad_segs=12)
O['a1']=s|((t-exc(12,10.6,5.0,3.1,1.65,1.2))-G(s,.8))
o=affinity.scale(pol(8,11.6,22.5,1.2,12,13.0),1,.95)
O['p1']=s|((o-exc(12,10.6,4.9,3.1,1.65,1.2))-G(s,.8))
# jaguar: cabeza de frente, rugiendo
cab=affinity.scale(C(12,12.2,9.6),1.02,1)|C(4.3,4.6,3.3)|C(19.7,4.6,3.3)|affinity.scale(C(12,18,6.6),1,.85)
ojo=P((4.6,8.2),(10.2,10.9),(9.3,12.6),(6.2,12.0)).buffer(.25)
nariz=P((9.7,12.4),(14.3,12.4),(12,14.9)).buffer(.3)
boca=fill('M6.900 16.300C9 15.600 15 15.600 17.100 16.300 17 20 15.200 21.800 12 21.800S7 20 6.900 16.300z')
col=P((8.0,15.4),(10.5,15.4),(9.3,19.2))|P((13.5,15.4),(16,15.4),(14.7,19.2))
O['p2']=sua(cab,.6)-ojo-affinity.scale(ojo,-1,1,origin=(12,12))-nariz-(boca-col)-affinity.scale(C(12,5.2,.85),1,1.35)-affinity.rotate(affinity.scale(C(8.6,5.9,.8),1,1.3),-15)-affinity.rotate(affinity.scale(C(15.4,5.9,.8),1,1.3),15)
# culebra mapana: enroscada, cabeza levantada y lengua
b1=line('M4.600 20.300H19.400',5.2); b2=line('M7 15.200H16.800',4.4)
cu=line('M16.400 15.100C20.600 14.600 20.400 10.300 16.600 9.900 13 9.500 12.600 6.700 14 5.200',3.9)
cz=fill('M14.900 1.200C17.200 1.500 17.300 5 15.400 6.500 13 8.300 8.300 7.700 5.600 6.300c-1-.5-1-1.500-.1-2C8.300 2.700 12 .9 14.900 1.200z')
len_=line('M6 5.600L2.800 6.300M2.800 6.300L.9 5M2.800 6.300L1.500 8.200',1.15)
r=lambda x,y,a=1.6,b=1.5: rombo(x,y,a,b)
O['p3']=(b1-r(6.4,20.3)-r(12,20.3)-r(17.6,20.3))|(b2-G(b1,.85)-r(9.2,15.1,1.5,1.25))|(cu-G(b1,.85)-G(cz,.0))|(cz-C(11.6,4.0,1.0))|(len_)
# caiman: cabeza de lado con la boca abierta
sup=fill('M23.500 11.500C23.500 7.600 21.500 5.400 18.700 5.100 18.300 3 15.200 2.600 14.200 4.700 11 5.500 7.500 4 5 2.500 3.600 1.500 1.700 1.500 1.100 3 .6 4.300 1.300 5.600 2.500 6.300L14.500 12.500z')
inf=fill('M23.500 11.500L14.500 12.500 2.600 17.300c-1.300.6-1.800 1.900-1.300 3 .5 1.200 1.700 1.500 3 1.300C10 20.700 14 21.700 18 21.300c3.600-.4 5.500-3 5.500-9.800z')
def dien(x0,y0,x1,y1,n,h):
    o=[];dx,dy=(x1-x0)/n,(y1-y0)/n;L=math.hypot(dx,dy);nx,ny=-dy/L*h,dx/L*h
    for k in range(n):
        a=(x0+dx*k+dx*.08,y0+dy*k+dy*.08);b=(x0+dx*(k+.92),y0+dy*(k+.92));m=((a[0]+b[0])/2+nx,(a[1]+b[1])/2+ny);o.append(P(a,b,m))
    return unary_union(o)
O['p4']=sup|inf|dien(3.0,6.0,12.6,11.0,3,3.0)|dien(4.4,17.2,13.4,13.6,3,-2.9)
O['p4']=O['p4']-C(16.6,7.3,1.15)
for n,g in O.items(): open(f'{sys.argv[1]}/{n}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill-rule="evenodd" d="{path(g)}"/></svg>')
