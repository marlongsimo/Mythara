import json,math,numpy as np
g=np.load('/tmp/claude-0/s/413594916346/scratchpad/ab/grid.npy')
Q=json.load(open('quests.json'));L=json.load(open('/tmp/lp/lager.json'))
O=json.load(open('/home/user/Mythara/realtime/welt/ortsnamen.json'))
K=[k for k in json.load(open('/home/user/Mythara/realtime/welt/questkampforte.json'))['orte'] if k['x']<9500]
towns=[(o['name'],o['x'],o['y']) for o in O['orte'] if o.get('art') in('Stadt','Dorf')]
for gg in O['gebiete']:
    if gg.get('art') in('Stadt','Dorf'): b=gg['grenze'];towns.append((gg['name'],(b[0]+b[2])/2,(b[1]+b[3])/2))
figs=[(f[1],f[2],f[3]) for q in Q for f in q['figuren'] if f[2]<9500]
qpts=[(q['id'].split('_')[0]+':'+s['id'],s['wo'][0],s['wo'][1]) for q in Q for s in q['schritte'] if isinstance(s.get('wo'),list) and s['wo'][0]<9500 and s['e']['art']!='erlegen']
d=lambda a,b:math.hypot(a[0]-b[0],a[1]-b[1])
byname={l['nr']:l for l in L}
flag=[]
for l in L:
    p=(l['x'],l['y'])
    tn=[n for n,x,y in towns if d(p,(x,y))<60]; fn=[n for n,x,y in figs if d(p,(x,y))<40]
    kn=[k for k in K if d(p,(k['x'],k['y']))<100 and not(k['gegner'] in l['g'] and len(l['g'])==1)]
    qn=[n for n,x,y in qpts if d(p,(x,y))<35]
    if tn or fn or kn or qn: flag.append((l,tn,fn,kn,qn))
def ok(p,l):
    x,y=int(p[0]),int(p[1])
    if g[y-4960,x-5952]!=1: return False
    # freie Umgebung 3x3
    if not (g[y-4960-3:y-4960+4,x-5952-3:x-5952+4]==1).all(): return False
    if any(d(p,(x2,y2))<70 for n,x2,y2 in towns): return False
    if any(d(p,(x2,y2))<55 for n,x2,y2 in figs): return False
    if any(d(p,(x2,y2))<45 for n,x2,y2 in qpts): return False
    if any(d(p,(k['x'],k['y']))<100 and not(k['gegner'] in l['g'] and len(l['g'])==1) for k in K): return False
    if any(d(p,(o['x'],o['y']))<35 for o in L if o['nr']!=l['nr']): return False
    return True
res=[]
for l,tn,fn,kn,qn in flag:
    p=(l['x'],l['y']);best=None
    for r in range(0,160,6):
        for a in range(0,360,10):
            q=(p[0]+r*math.cos(math.radians(a)),p[1]+r*math.sin(math.radians(a)))
            if ok(q,l): best=(round(q[0]),round(q[1]),r);break
        if best:break
    why=[]
    if tn:why.append('Ort '+'/'.join(tn))
    if fn:why.append('Figur '+', '.join(sorted(set(fn))))
    if qn:why.append('Questort '+', '.join(sorted(set(qn))[:3]))
    if kn:why.append('Kampfort '+', '.join(sorted(set(k['quest'].split('_')[0]+':'+k['gegner'] for k in kn))))
    res.append(dict(nr=l['nr'],name=l['name'],reg=l['reg'],x=l['x'],y=l['y'],g=l['g'],st=l['st'],why=why,neu=best))
    print(l['nr'],l['name'],l['x'],l['y'],'|','; '.join(why),'->',best)
json.dump(res,open('/tmp/lp/verschiebungen.json','w'),ensure_ascii=False)
