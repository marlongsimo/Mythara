import numpy as np, scipy.sparse as sp, json, math
from scipy.sparse.csgraph import dijkstra
g=np.load('grid.npy');NY,NX=g.shape;G=sp.load_npz('G.npz')
L=json.load(open('/tmp/lp/lager.json'))
O=json.load(open('/home/user/Mythara/realtime/welt/ortsnamen.json'))['orte']
S=[ # nr,region,name,art,stufe,A,B
(1,'Waldmark','Moorsteg am Rabenmoor','Trittsteine (springen)',3,(6223,6746),(6205,6764)),
(2,'Waldmark','Schilfseil über den Moorsee','Seil / schwimmen',12,(6184,6737),(6184,6767)),
(3,'Waldmark','Kiesbank an der Furt','Baumstamm',15,(6725,6592),(6735,6602)),
(4,'Waldmark','Furtklamm-Seil','Seil',22,(6735,6496),(6719,6512)),
(5,'Waldmark','Furtklamm-Sprung','springen',28,(6724,6460),(6739,6475)),
(6,'Waldmark','Mauerspalt am Ostufer','Mauerspalt',20,(6899,6584),(6890,6593)),
(7,'Smaragdküste','Mauerspalt Kielmund Süd','Mauerspalt',25,(6389,7378),(6386,7381)),
(8,'Smaragdküste','Mauerspalt Kielmund Ost','Mauerspalt',30,(6501,7352),(6498,7355)),
(9,'Smaragdküste','Südfluss-Furt Kieselbank','Baumstamm',32,(6751,7553),(6761,7563)),
(10,'Smaragdküste','Südfluss-Seil','Seil',38,(6779,7664),(6795,7680)),
(11,'Fahle Weiten','Fjord bei Josts Turm','schwimmen',30,(6664,5567),(6638,5593)),
(12,'Fahle Weiten','Kalte Höhle (Felsspalte)','Höhlenspalte',38,(6847,5716),(6855,5716)),
(13,'Fahle Weiten','Steinhag-Schwimmstrecke','schwimmen',42,(6882,5900),(6844,5938)),
(14,'Hochlande','Klamm bei Klammnest','Seil',48,(6995,6112),(6958,6149)),
(15,'Hochlande','Alter Stollen (Spalte)','Höhlenspalte',52,(7532,5420),(7540,5428)),
(16,'Hochlande','Steinbockgrat','klettern',56,(7572,5414),(7608,5450)),
(17,'Glutsande','Strom bei Glutbrunn West','schwimmen',46,(7069,6962),(7069,6987)),
(18,'Glutsande','Strom bei Glutbrunn Mitte','Seil',50,(7135,6990),(7159,7014)),
(19,'Glutsande','Strom bei Glutbrunn Ost','springen',54,(7210,7010),(7194,7026)),
(20,'Glutsande','Strom bei Sandquell','Baumstamm',56,(7300,7039),(7280,7059)),
(21,'Ockerlande','Felsmassiv Südost','klettern',62,(7549,7710),(7573,7734)),
(22,'Ockerlande','Kletterwand an der Südküste','klettern + Seil',66,(7502,7760),(7518,7776)),
(23,'Ockerlande','Spalte zum Weißen Ende','Felsspalte',68,(7486,7854),(7498,7866)),
(24,'Frostkrone','Eisspalte am Nordgrat','Eisspalte',70,(6715,5210),(6724,5219)),
(25,'Frostkrone','Eiserne-Kreuz-Kluft','Eisspalte',78,(7139,5218),(7142,5221)),
(26,'Frostkrone','Eiswand am Gletschersaum','klettern',90,(7062,5208),(7062,5224)),
(27,'Drachenarm','Schlucht am Splitterfeld','schwimmen',58,(8037,5963),(8037,5997)),
(28,'Drachenarm','Drachenzahn-Kluft','klettern',64,(8082,6105),(8120,6143)),
]
out=[]
for nr,reg,name,art,st,A,B in S:
    ia=(A[1]-4960)*NX+(A[0]-5952);ib=(B[1]-4960)*NX+(B[0]-5952)
    wa=g[A[1]-4960,A[0]-5952];wb=g[B[1]-4960,B[0]-5952]
    if wa!=1 or wb!=1: print('!! nicht begehbar',nr,wa,wb)
    d=dijkstra(G,directed=False,indices=ia,unweighted=True,limit=4000)[ib]
    k=max(abs(A[0]-B[0]),abs(A[1]-B[1]))
    mx,my=(A[0]+B[0])/2,(A[1]+B[1])/2
    nl=min(L,key=lambda l:math.hypot(l['x']-mx,l['y']-my));dl=round(math.hypot(nl['x']-mx,nl['y']-my))
    no=min(O,key=lambda o:math.hypot(o['x']-mx,o['y']-my));do=round(math.hypot(no['x']-mx,no['y']-my))
    out.append(dict(nr=nr,reg=reg,name=name,art=art,stufe=st,A=A,B=B,weg=int(d) if np.isfinite(d) else None,kreuz=k,mx=mx,my=my,lager=nl['name'],dl=dl,ort=no['name'],do=do))
    print(nr,reg,name,st,'weg',d,'k',k,'| Lager',nl['name'],dl,'| Ort',no['name'],do)
json.dump(out,open('abk.json','w'),ensure_ascii=False)
