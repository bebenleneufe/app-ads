import json,math
from draw import P,xy,G,ux,uy,nx,ny
P=dict(P);P.update(json.load(open('pts3.json')))
P['Chaffaron']=[45.6125974,5.7245592]
def fr(k):
    x,y=xy(P[k]);dx,dy=x-G[0],y-G[1];return (dx*ux+dy*uy)/1.5,(dx*nx+dy*ny)/1.5
def d(a,b): return math.dist(xy(P[a]),xy(P[b]))/1.5
def off(a,b,c):  # écart de c au trait a-b, en cm ; et position le long
    A,B,C=xy(P[a]),xy(P[b]),xy(P[c]);L=math.dist(A,B);u=((B[0]-A[0])/L,(B[1]-A[1])/L)
    t=(C[0]-A[0])*u[0]+(C[1]-A[1])*u[1];return abs((C[0]-A[0])*u[1]-(C[1]-A[1])*u[0])/1.5,t/1.5
print('== Écart à la flèche (perp, cm) : mesure vs OSM ==')
M=[('StFrancois',0),('Miolans',3.66),('MolardNoir',5.7),('CreveTete',5.7),('Bourget',6.3),('SignalChat',7.7),('MontStMichel',10.0),('ChateauDucs',10.7),('Fils',11.4),('Borgey',11.4),('Conspectus',12.6),('Mauchamp',12.7),('Montmelian',12.0),('Champagneux',12.8),('Rochefort',14.15),('Granier',17.1),('StAndre',18.9),('StJean',20.0),('FortTelegraphe',22.1),('ColTelegraphe',22.8),('Chevron',-6.5)]
for k,m in M:
    a,p=fr(k);print(f'{k:15s} mesure {m:6.2f}  OSM {p:6.2f}  écart {p-m:+5.2f} cm   (long {a:6.2f})')
print('== Distances (cm) ==')
for a,b,m in [('Gresy','GrandeCasse',52),('Gresy','MolardNoir',6.7),('Gresy','SignalChat',8.3),('Gresy','Rochefort',15.2),('Gresy','Feclaz',6.6),('Feclaz','Rochefort',14.5),('Rochefort','Borgey',3.9),('Rochefort','Fils',4.0),('Rochefort','Conspectus',3.33),('Rochefort','Mauchamp',3.1),('Rochefort','Chaffaron',2.3),('Gresy','StFrancois',6.7),('CreveTete','StJean',13.65)]:
    print(f'{a:12s}→{b:12s} mesure {m:6.2f}  OSM {d(a,b):6.2f}')
print('== Alignements : écart du point au trait (cm) ==')
for a,b,c in [('Gresy','Rochefort','SignalChat'),('Gresy','Rochefort','Montfleury'),('StJean','PierreChatel','ChateauDucs'),('StJean','PierreChatel','SignalChat'),('GrandeCasse','GrandFilon','MontStMichel'),('GrandeCasse','GrandFilon','Rochefort'),('GrandeCasse','MolardNoir','Miolans'),('GrandeCasse','MolardNoir','Aiguebelle'),('GrandeCasse','SignalChat','Miolans'),('Gresy','Chignin','Feclaz'),('Gresy','Chignin','MontStMichel'),('Gresy','Feclaz','MontStMichel'),('Gresy','Feclaz','Chignin')]:
    o,t=off(a,b,c);print(f'{a}–{b} : {c:12s} écart {o:5.2f} cm ({o*1.5:4.2f} km), à {t:5.2f} cm de {a}')
print('== Pas à pas ==')
from draw import ll
for k in ['StJean','StEtienneCuines','Modane']:
    a,p=fr(k);print(k,'long',round(a,2),'perp',round(p,2))
print('== Droit au but ==')
o,t=off('Gresy','Rochefort','Champagneux');print('Champagneux / trait Grésy–Rochefort : écart',round(o,2),'cm, abscisse',round(t,2),'(Rochefort à',round(d('Gresy','Rochefort'),2),')')
# le long du trait Grésy→Rochefort, depuis Rochefort jusqu'à la ligne 3 (perp 11.4) : en arrière vers Grésy
a0,p0=fr('Rochefort');ag,pg=0,0
s=(p0-11.4)/((p0-pg)/d('Gresy','Rochefort'));print('Rochefort → ligne 3 le long du trait de Grésy :',round(s,2),'cm')
print('Rochefort → barre (long −7,88) :',round(a0+7.88,2),'; Rochefort → ligne 3 (perp) :',round(p0-11.4,2))
print('Rochefort → Chau ? Mollard etc. non géocodés')
