"""El triangulo con sombrero (ADR 394 D8): avisa en ambar. Uso: python3 iconos.py <carpeta>. Usa las piezas de ../iconos-familia/iconos.py"""
import importlib.util, os, sys
_e = importlib.util.spec_from_file_location("familia", os.path.join(os.path.dirname(os.path.abspath(__file__)), "../iconos-familia/iconos.py")); _m = importlib.util.module_from_spec(_e); _e.loader.exec_module(_m); globals().update(vars(_m))
def exc(x,y,h,w=2.9,r=1.65,gap=1.35):  # signo: palo que se adelgaza, y punto
    a=Polygon([(x-w/2,y),(x+w/2,y),(x+w*.34,y+h),(x-w*.34,y+h)]).buffer(.45)
    return a|C(x,y+h+gap+r+.3,r)
O={}
def P(*c): return Polygon(c)
# aviso: senal mas triangular, mas alta, signo mas grande
s=sombrero_p(12,5.9,.7,-7)
t=P((9,1.5),(15,1.5),(25,23.6),(-1,23.6)).buffer(-1.7).buffer(1.7,quad_segs=12)
O['aviso-sombrero']=s|((t-exc(12,10.6,5.0,3.1,1.65,1.2))-G(s,.8))
for n,g in O.items(): open(f'{sys.argv[1]}/{n}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill-rule="evenodd" d="{path(g)}"/></svg>')
