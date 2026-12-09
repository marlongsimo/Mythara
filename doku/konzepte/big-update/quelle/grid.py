import json,glob,re,os,numpy as np
W='/home/user/Mythara/echtzeit/welt/'
X0,Y0=5952,4960; NX,NY=2400,3168
g=np.zeros((NY,NX),dtype=np.uint8)  # 0 unknown/water,1 walk,2 block,3 water
for f in glob.glob(W+'[0-9]*_[0-9]*.json'):
    m=re.match(r'(\d+)_(\d+)\.json',os.path.basename(f));cx,cy=int(m.group(1)),int(m.group(2))
    if not(186<=cx<=260 and 155<=cy<=253): continue
    d=json.load(open(f));gh=d.get('geh')
    if not gh: continue
    x=cx*32-X0;y=cy*32-Y0
    for j,r in enumerate(gh):
        g[y+j,x:x+32]=[{'.':1,'#':2,'~':3}.get(c,2) for c in r]
np.save('grid.npy',g)
print((g==1).sum(),(g==2).sum(),(g==3).sum(),(g==0).sum())
