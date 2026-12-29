# Uso: python3 categorias-mercado.py categorias-tercera-vuelta.py categorias-colombianas.py categorias-de-aqui.py categorias.py salida.json. Arma Mercado 10, 11 y 12
import sys
_c=sys.argv[:]
sys.argv=[_c[0]]+_c[2:5]+['/dev/null']
exec(open(_c[1]).read().split("json.dump({'J'")[0])
# carreta: cajon, rueda grande, pata y manillar
def carro_fruta(y=13.200):
    caj=soft(P((1.200,y),(18.800,y),(17.700,y+4.700),(2.300,y+4.7)),.4)
    rd=lambda x:rueda(x,19.900,3.300,1.150)
    return ((caj|line(f'M17.500 {y+1.300}L22.600 {y-.900}',2.200))-C(6.200,19.9,4.500)-C(14.300,19.9,4.5))|rd(6.200)|rd(14.300)
def monton(g,y): return g&box(0,0,24,y)
som=(soft(fill('M.900 7.300C1.700 3 5.200.500 10 .500s8.300 2.500 9.100 6.800z'),.2)|unary_union([C(x,7,1.550) for x in(2.550,6.300,10,13.700,17.450)]))&box(0,0,24,8.500)
som=som-line('M7.900 0C5.500 2.500 4.600 5 4.420 9M12.100 0C14.500 2.500 15.400 5 15.580 9',1.150)
fr=monton(C(4.700,12,2.300)|C(15.300,12,2.300),12.100)
X['Mercado']=som|line('M10 8v6',1.900)|fr|carro_fruta(13.300)
pin2=T(SC(F['Mercado'],.80,.80,origin=(12,0)),-2,.300)
ff=monton((C(3.900,10.400,2.500)|C(16.100,10.400,2.500)|C(7,8.300,.1)),12)
Y['Mercado']=carro_fruta(13.200)|monton(((C(4.200,10.200,2.900)|C(15.800,10.200,2.900))-pin2.buffer(1.100))|pin2,12)
gd=C(10,9.300,3.100); ab=(C(4,9.900,2.700)|C(16,9.900,2.700))-gd.buffer(1); ar2=(C(6.900,4.700,2.500)|C(13.100,4.700,2.500))
ar2=T(C(10,3.700,2.700),0,-.300)|line('M10.200 1.700c.3-.9 1-1.300 2-1.400',1.300)
Y['Mercado']=carro_fruta(13.200)|monton(ab|gd,12)|(ar2-gd.buffer(1))
# puesto de plaza: toldo ancho y tres frutas grandes sobre el meson
td=soft(P((3.600,.700),(20.400,.700),(23.300,6.600),(.7,6.600)),.3)|unary_union([C(x,6.700,2.260) for x in(2.960,7.480,12,16.520,21.040)])
td=td-line('M9.700 0L9.740 9.500M14.300 0L14.260 9.500',1.250)
Z['Mercado']=td|line('M2.700 8v8M21.300 8v8',1.900)|monton((C(6.900,14.700,2.200)|C(17.100,14.700,2.200))|C(12,13.700,2.350),15.300)|(R(.900,16.500,22.200,6.700,1.300)-line('M8.300 18.600v2.500M15.700 18.600v2.500',1.400))
json.dump({'J':{'Mercado':path(X['Mercado'])},'K':{'Mercado':path(Y['Mercado'])},'L':{'Mercado':path(Z['Mercado'])}},open(_c[5],'w'))
