import numpy as np, json, sys
c=np.load('cand.npy')   # lb,k,x1,y1,x2,y2
g=np.load('grid.npy')
def region(x0,x1,y0,y1,top=12,minlb=45):
    m=(c[:,2]>=x0)&(c[:,2]<=x1)&(c[:,3]>=y0)&(c[:,3]<=y1)&(c[:,0]>=minlb)
    s=c[m];s=s[np.argsort(-(s[:,0]-s[:,1]))]
    out=[];
    for r in s:
        if all(abs(r[2]-o[2])+abs(r[3]-o[3])>45 for o in out): out.append(r)
        if len(out)>=top:break
    return out
def typ(r):
    l,k,x1,y1,x2,y2=r
    n=max(abs(x2-x1),abs(y2-y1));w=b=0
    for t in range(1,n):
        xx=x1+(x2-x1)*t//n-5952;yy=y1+(y2-y1)*t//n-4960;v=g[yy,xx]
        if v==3:w+=1
        elif v==2:b+=1
    return 'Wasser' if w>b else 'Fels/Sperre'
if __name__=='__main__':
    x0,x1,y0,y1=map(int,sys.argv[1:5])
    for r in region(x0,x1,y0,y1): print(list(map(int,r)),typ(r))
