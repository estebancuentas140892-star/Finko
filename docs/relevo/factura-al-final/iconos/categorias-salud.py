# Uso: python3 categorias-salud.py categorias-tercera-vuelta.py categorias-colombianas.py categorias-de-aqui.py categorias.py salida.json. Arma Salud 10, 11 y 12
import sys
_d=sys.argv[:]
sys.argv=[_d[0]]+_d[2:5]+['/dev/null']
exec(open(_d[1]).read().split("json.dump({'J'")[0])
cr=lambda x,y,k: T(SC(cz,k,k,origin=O),x-12,y-12)
# carriel botiquin
cue=R(1.700,7.800,20.6,15.400,3.200)
tapa=fill('M1.700 7.800h20.600v6.300c0 3-2.300 4.300-4.900 4.300-1.500 1.800-3.200 2.600-5.400 2.600s-3.900-.8-5.400-2.600c-2.600 0-4.900-1.300-4.900-4.300z')
cue2=cue-line('M1.200 13.600c0 3 2.300 4.300 5.200 4.300 1.500 1.800 3.300 2.600 5.600 2.600s4.100-.8 5.600-2.600c2.900 0 5.200-1.300 5.200-4.300',1.300)
X['Salud']=(cue2-cr(12,12.900,.72))|line('M3.300 10C3.300 4 6.800 1.500 12 1.500s8.700 2.500 8.700 8.500',1.800)
# drogueria de barrio: aviso redondo con cruz, puerta y vitrina, sin toldo
Y['Salud']=(R(2.300,12.200,19.4,11,1)-R(4.800,15.500,5.600,4.300,.6)-R(13.200,15.500,5.400,8.500,.7))|((R(.700,9.700,22.6,3.600,1.200)-C(12,6.500,7.300)))|(C(12,6.500,6.100)-cr(12,6.500,.86))
Y['Salud']=Y['Salud']-(C(12,6.500,7.300)-C(12,6.5,6.100))
# pomada de la abuela: tarrito bajo con hojas de eucalipto
ho=lambda a,x: RO(fill('M12 .4c2.700 2 3.300 5 0 8.200-3.300-3.200-2.700-6.200 0-8.200z'),a,origin=(12,8.600))
hj=ho(-48,0)|ho(48,0); hj=(hj-ho(0,0).buffer(1))|ho(0,0)
Z['Salud']=(R(2.800,14.900,18.4,8.300,2.600)-cr(12,19.100,.55))|R(1.200,9.500,21.6,4.200,1.500)|(hj&box(0,0,24,8.300))
json.dump({'J':{'Salud':path(X['Salud'])},'K':{'Salud':path(Y['Salud'])},'L':{'Salud':path(Z['Salud'])}},open(_d[5],'w'))
