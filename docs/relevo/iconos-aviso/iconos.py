"""Aviso (a) y peligro (p), tres opciones por escoger. Uso: python3 iconos.py <carpeta>. Usa las piezas de ../iconos-familia/iconos.py"""
import importlib.util, os, sys
_e = importlib.util.spec_from_file_location("familia", os.path.join(os.path.dirname(os.path.abspath(__file__)), "../iconos-familia/iconos.py")); _m = importlib.util.module_from_spec(_e); _e.loader.exec_module(_m); globals().update(vars(_m))
def exc(x,y,h,w=2.9,r=1.65,gap=1.35):  # signo: palo que se adelgaza, y punto
    a=Polygon([(x-w/2,y),(x+w/2,y),(x+w*.34,y+h),(x-w*.34,y+h)]).buffer(.45)
    return a|C(x,y+h+gap+r+.3,r)
def pol(n,r,giro,c=1.6,x=12,y=12): return Polygon([(x+(r-0)*math.cos(math.radians(giro+k*360/n)),y+r*math.sin(math.radians(giro+k*360/n))) for k in range(n)]).buffer(-c).buffer(c,quad_segs=12)
O={}
O['a1']=pol(4,12.6,0,2.0)-exc(12,6.0,6.0)
O['p1']=pol(8,12.3,22.5,1.3)-exc(12,5.6,6.6)
# rana dorada, vista desde arriba
cuerpo=affinity.scale(C(12,13.6,6.5),.93,1.18)|affinity.scale(C(12,6.2,4.6),1.08,.95)|C(8.2,4.1,1.9)|C(15.8,4.1,1.9)
pat=unary_union([line(d,2.1) for d in('M8 10.500L3.200 9.200 2.200 4.800','M7.500 17.500L2.400 15.800 4.200 22.300','M2.200 4.800L.9 3.200M2.200 4.800L3.900 3.500','M4.200 22.300L1.700 22.700M4.200 22.300L6.700 22.900')])
rana=cuerpo|pat|affinity.scale(pat,-1,1,origin=(12,12))
O['p2']=rana-exc(12,6.6,6.2,2.7,1.5)
# senal con sombrero
def tri(t,b,m,c): return Polygon([(12,t),(12+m,b),(12-m,b)]).buffer(-c).buffer(c,quad_segs=12)
s=sombrero_p(12,6.6,.7,-7)
t=Polygon([(8,3),(16,3),(24.4,23.4),(-.4,23.4)]).buffer(-1.6).buffer(1.6)
O['a3']=s|((t-exc(12,12.2,3.9,2.8,1.5,1.1))-G(s,.9))
o=affinity.scale(pol(8,11.2,22.5,1.2,12,13.4),1,.93)
O['p3']=s|((o-exc(12,12.0,3.7,2.8,1.5,1.1))-G(s,.9))
for n,g in O.items(): open(f'{sys.argv[1]}/{n}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill-rule="evenodd" d="{path(g)}"/></svg>')
