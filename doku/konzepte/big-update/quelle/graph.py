import numpy as np, scipy.sparse as sp, time
from scipy.sparse.csgraph import connected_components, dijkstra
g=np.load('grid.npy'); NY,NX=g.shape
free=(g==1)
idx=np.arange(NY*NX).reshape(NY,NX)
rows=[];cols=[]
def add(dy,dx):
    # cell (y,x)->(y+dy,x+dx)
    ys=slice(max(0,-dy),NY-max(0,dy)); xs=slice(max(0,-dx),NX-max(0,dx))
    ys2=slice(max(0,dy),NY-max(0,-dy)); xs2=slice(max(0,dx),NX-max(0,-dx))
    ok=free[ys,xs]&free[ys2,xs2]
    if dy and dx:
        # both orthogonal neighbours free
        ok&=free[ys, xs2] & free[ys2, xs]
    a=idx[ys,xs][ok]; b=idx[ys2,xs2][ok]
    rows.append(a);cols.append(b)
for dy,dx in [(0,1),(1,0),(1,1),(1,-1)]:
    add(dy,dx)
r=np.concatenate(rows);c=np.concatenate(cols)
G=sp.coo_matrix((np.ones(len(r),dtype=np.float32),(r,c)),shape=(NY*NX,NY*NX)).tocsr()
G=G+G.T
sp.save_npz('G.npz',G)
n,lab=connected_components(G,directed=False)
np.save('lab.npy',lab.reshape(NY,NX))
cnt=np.bincount(lab[free.ravel()])
big=np.argsort(-cnt)[:8];print(n,[(int(b),int(cnt[b])) for b in big])
