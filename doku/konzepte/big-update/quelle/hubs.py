import numpy as np, scipy.sparse as sp, json
from scipy.sparse.csgraph import dijkstra
g=np.load('grid.npy');lab=np.load('lab.npy');NY,NX=g.shape
G=sp.load_npz('G.npz')
X0,Y0=5952,4960
main=np.bincount(lab.ravel(),weights=(g==1).ravel()).argmax()
H={'Waldmark':(6448,6432),'Weidenhain':(6464,6704),'Graufurt':(6720,6576),'Ostufer':(6840,6518),'Kielmund':(6426,7314),'Grauwacht':(6706,5740),'Heidrast':(6596,5872),'Steinhag':(6990,5892),'Glutbrunn':(7160,6950),'Sandquell':(7384,6740),'Rotlehm':(6830,7340),'Rotbucht':(7842,7388),'Tafelrast':(7490,7520),'Schneerast':(7300,7715),'Passwacht':(6962,5608),'Pechtann':(6470,6095),'Huegelgrund':(6165,5800),'Moewenbucht':(6214,7160),'Erlengrund':(6392,7004),'Haferstedt':(6215,6980),'Rabenmoor':(6336,6704),'Salzpfanne':(7330,6642),'Dornhag':(7290,7404),'Hohe Alm':(7190,6000),'Adlerhorst':(7672,6016),'Schlafender Riese':(7701,5504),'Nordklippen':(7290,5300),'Kernbaum-Tal':(6236,5778),'Hochweiler':(7393,5651),'Wacht Weisses Ende':(6869,7793)}
def snap(x,y):
    cx,cy=int(x-X0),int(y-Y0)
    for r in range(0,40):
        ys,xs=np.mgrid[max(0,cy-r):cy+r+1,max(0,cx-r):cx+r+1]
        m=(lab[ys,xs]==main)&(g[ys,xs]==1)
        if m.any():
            k=np.argmin(((ys-cy)**2+(xs-cx)**2)[m]);return int(ys[m][k]),int(xs[m][k])
    return None
D={};S={}
for n,(x,y) in H.items():
    s=snap(x,y);S[n]=s
    if s is None: print('kein Feld',n);continue
    d=dijkstra(G,directed=False,indices=s[0]*NX+s[1],unweighted=True,limit=np.inf)
    d=d.astype(np.float32);d[~np.isfinite(d)]=-1
    D[n]=d.reshape(NY,NX)
np.save('hubD.npy',np.stack([D[n] for n in H if n in D]))
json.dump({'names':[n for n in H if n in D],'snap':{n:S[n] for n in S}},open('hubs.json','w'))
# Wege zwischen Hubs (Schritte)
names=[n for n in H if n in D]
for a in ['Waldmark','Weidenhain','Graufurt','Kielmund','Grauwacht','Steinhag','Glutbrunn']:
    print(a,{b:int(D[a][S[b]]) for b in ['Waldmark','Graufurt','Kielmund','Grauwacht','Steinhag','Glutbrunn','Rotlehm','Ostufer'] if b!=a})
