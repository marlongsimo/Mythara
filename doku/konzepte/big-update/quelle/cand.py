import numpy as np, json
g=np.load('grid.npy');lab=np.load('lab.npy');D=np.load('hubD.npy');NY,NX=g.shape
names=json.load(open('hubs.json'))['names']
main=np.bincount(lab.ravel(),weights=(g==1).ravel()).argmax()
free=(g==1)&(lab==main)
blocked=~(g==1)   # '#' or '~'
# Land-Maske: Wasser '~' des Meeres ausschließen? Meer: Kreuzung ueber Meer ist kein Abkuerzung -> wir verlangen kurze Luecken
res=[]
dirs=[(0,1),(1,0),(1,1),(1,-1)]
LBmax=lambda ya,xa,yb,xb: np.max(np.abs(D[:,ya,xa]-D[:,yb,xb]),axis=0)
ys,xs=np.nonzero(free)
sel=np.ones(len(ys),bool)
for dy,dx in dirs:
    for k in range(3,41):
        y2=ys+dy*k;x2=xs+dx*k
        ok=(y2>=0)&(y2<NY)&(x2>=0)&(x2<NX)
        yy=ys[ok];xx=xs[ok];y2o=y2[ok];x2o=x2[ok]
        e=free[y2o,x2o]
        # Zwischenzellen alle blockiert
        for t in range(1,k):
            e&=blocked[yy+dy*t,xx+dx*t]
        yy=yy[e];xx=xx[e];y2o=y2o[e];x2o=x2o[e]
        if len(yy)==0: continue
        d1=D[:,yy,xx];d2=D[:,y2o,x2o]
        lb=np.max(np.abs(d1-d2),axis=0)
        m=lb>=45
        for a,b,c,d_,l in zip(yy[m],xx[m],y2o[m],x2o[m],lb[m]):
            res.append((int(l),k,int(b)+5952,int(a)+4960,int(d_)+5952,int(c)+4960))
print(len(res))
res.sort(reverse=True)
np.save('cand.npy',np.array(res))
json.dump(res[:5],open('c5.json','w'))
print(res[:10])
