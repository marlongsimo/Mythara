import json,re,os,glob,math
import numpy as np
from scipy import ndimage as ndi
R='/home/user/Mythara/realtime/'
SP='/tmp/claude-0/-home-user-Mythara/de112ecd-2973-5a26-8c07-c748a7280ef5/scratchpad/'
X0,Y0,B,H=186*32,155*32,75*32,99*32
arten={a['zeichen']:a['begehbar'] for a in json.load(open(R+'welt/bibliothek/gelaende.json'))['arten']}
G=np.full((H,B),'M',dtype='<U1')
for n in sorted(os.listdir(R+'welt/regionen')):
    p=R+'welt/regionen/'+n+'/region.json'
    if not os.path.exists(p): continue
    r=json.load(open(p))
    if r.get('ebene') or r.get('entwurf'): continue
    x0,y0=r['ursprung'][0]*32-X0,r['ursprung'][1]*32-Y0
    if x0<0 or y0<0 or x0>=B or y0>=H: continue
    z=[l for l in open(R+'welt/regionen/'+n+'/gelaende.txt').read().split('\n') if l]
    G[y0:y0+len(z),x0:x0+len(z[0])]=np.array([list(l) for l in z])
geh=np.vectorize(lambda c: bool(arten.get(c,False)))(G)
weg=np.isin(G,list('ekpd'))
# Insel: Zusammenhangskomponente von Lager 105 alt (7693|6993) ist vom Festland getrennt
lab,_=ndi.label(geh); insel=lab==lab[6993-Y0,7693-X0]
frei=geh&~weg&~insel
# 7x7 frei
dweg=ndi.distance_transform_edt(~np.isin(G,list('ekp')))
fr7=ndi.minimum_filter(frei.astype(np.uint8),size=7).astype(bool)
def ok(x,y): 
    i,j=y-Y0,x-X0
    return 0<=i<H and 0<=j<B and fr7[i,j]
def nearest(x,y,rmax=30):
    if ok(x,y): return x,y,0
    for r in range(1,rmax):
        best=None
        for dy in range(-r,r+1):
            for dx in range(-r,r+1):
                if max(abs(dx),abs(dy))!=r: continue
                if ok(x+dx,y+dy):
                    d=math.hypot(dx,dy)
                    if best is None or d<best[2]: best=(x+dx,y+dy,d)
        if best: return best
    return None
L=json.load(open(SP+'plan/lager_final.json'))
t=open('/tmp/lq.md').read().split('## 2.')[1].split('## 3.')[0]
V={int(a):(int(b),int(c)) for a,b,c in re.findall(r"^\| (\d+) \| [^|]+\| \d+\\\|\d+ \|[^|]*\| \**(\d+)\\\|(\d+)",t,re.M)}
V[4]=(6546,6586)   # Räuberhütte auf die Lichtung (Quest „Die gesperrte Straße“)
V[22]=(6328,6366)  # Steinkreis auf die Feste (Quest „Das Wappen mit dem Turm“)
rep=[];out=[]
for q in L:
    nr=q['nr']
    if nr==73: rep.append('73 Splitterstadt: weggelassen (neue Gegner fehlen)'); continue
    x,y=q['x'],q['y']
    if nr in V: x,y=V[nr]
    if nr==105: x,y=7580,7040   # Festland östlich Ockerlande (Insel unerreichbar)
    n=nearest(x,y)
    if n is None: rep.append(f"{nr} {q['name']}: kein freies Feld nahe {x},{y} – weggelassen"); continue
    if n[2]>0: rep.append(f"{nr} {q['name']}: {x},{y} → {n[0]},{n[1]} (frei, {n[2]:.0f})")
    q=dict(q);q['x'],q['y']=int(n[0]),int(n[1]);out.append(q)
json.dump(out,open('lager_v2.json','w'),ensure_ascii=False,indent=1)
print(len(out),'Lager');print('\n'.join(rep))
# ---------- Nachbesserung: Lager nicht am Ring, ≥60 von Ortsmitten ----------
_od=json.load(open(R+'welt/ortsnamen.json'))
_orte=[(o['x'],o['y']) for o in _od['orte'] if o['art'] in('Stadt','Dorf')]+[(g['schrift'][0],g['schrift'][1]) for g in _od['gebiete'] if g['art'] in('Stadt','Dorf','Gehöft')]
_ring=json.load(open(SP+'waelle/ringe4.json'))
_W=['Waldmark','Weidenhain','Graufurt','Haferstedt','Hügelgrund','Grauwacht','Steinhag','Kielmund','Rotlehm','Glutbrunn','Rotbucht']
_rings=[e['ring'] for e in _ring if e['name'] in _W]
def need(q):
    m=sum(q['g'].values()); ab=2 if m<=8 else 3; ring=0 if m<=1 else 1 if m<=7 else 2 if m<=19 else 3
    return 12+ab*ring
def gut(x,y,nd=0):
    return ok(x,y) and dweg[y-Y0,x-X0]>=nd and not any(r[0]-12<=x<=r[2]+12 and r[1]-12<=y<=r[3]+12 for r in _rings) and all(math.hypot(x-a,y-b)>=60 for a,b in _orte)
for q in out:
    nd=need(q)
    if gut(q['x'],q['y'],nd): continue
    best=None
    for dy in range(-45,46):
        for dx in range(-45,46):
            if gut(q['x']+dx,q['y']+dy,nd):
                d=math.hypot(dx,dy)
                if best is None or d<best[0]: best=(d,q['x']+dx,q['y']+dy)
    if best: rep.append(f"{q['nr']} {q['name']}: nachgerückt {q['x']},{q['y']} → {best[1]},{best[2]} ({best[0]:.0f})"); q['x'],q['y']=best[1],best[2]
    else: rep.append(f"{q['nr']} {q['name']}: KEIN Platz")
print('\n'.join(r for r in rep if 'nachgerückt' in r or 'KEIN' in r))
# ---------- Streutiere + Prüfung ----------
ring=json.load(open(SP+'waelle/ringe4.json'))
WALL=['Waldmark','Weidenhain','Graufurt','Haferstedt','Hügelgrund','Grauwacht','Steinhag','Kielmund','Rotlehm','Glutbrunn','Rotbucht']
rings=[e for e in ring if e['name'] in WALL]
def inring(x,y,m=0): return any(e['ring'][0]-m<=x<=e['ring'][2]+m and e['ring'][1]-m<=y<=e['ring'][3]+m for e in rings)
ST=json.load(open(SP+'plan/streutiere.json'))
ARTEN={'Waldmark & Umland':['kuh','schaf','fuchs','feldhase'],'Fahle Weiten':['schaf','fuchs','feldhase'],'Grenzland':['ente','schaf','feldhase'],'Smaragdküste':['ente','fuchs','feldhase'],
 'Hochlande':['schaf','fuchs'],'Drachenarm':['schaf','ente'],'Frostkrone':['fuchs','schaf'],'Glutsande':['fuchs'],'Ockerlande':['fuchs'],'Splittermeer':['schaf']}
cnt={};stre=[];drop=0
for x,y in ST:
    if inring(x,y,10) or insel[y-Y0,x-X0] or not geh[y-Y0,x-X0]: drop+=1;continue
    if dweg[y-Y0,x-X0]<13:
        c=[(math.hypot(dx,dy),x+dx,y+dy) for dy in range(-14,15) for dx in range(-14,15) if 0<=y+dy-Y0<H and 0<=x+dx-X0<B and dweg[y+dy-Y0,x+dx-X0]>=13 and geh[y+dy-Y0,x+dx-X0] and not insel[y+dy-Y0,x+dx-X0] and not inring(x+dx,y+dy,10)]
        if not c: drop+=1;continue
        _,x,y=min(c)
    q=min(out,key=lambda l:math.hypot(l['x']-x,l['y']-y)); a=ARTEN[q['reg']]; k=cnt.get(q['reg'],0);cnt[q['reg']]=k+1
    stre.append({'x':int(x),'y':int(y),'art':a[k%len(a)]})
print('Streutiere',len(stre),'verworfen',drop)
# Prüfung der Lager
od=json.load(open(R+'welt/ortsnamen.json'))
orte=[(o['name'],o['x'],o['y']) for o in od['orte'] if o['art'] in('Stadt','Dorf')]+[(g['name'],g['schrift'][0],g['schrift'][1]) for g in od['gebiete'] if g['art'] in('Stadt','Dorf','Gehöft')]
bad=[]
for q in out:
    for n,x,y in orte:
        if math.hypot(q['x']-x,q['y']-y)<60: bad.append(f"{q['nr']} {q['name']}: {round(math.hypot(q['x']-x,q['y']-y))} F von {n}")
    if inring(q['x'],q['y'],10): bad.append(f"{q['nr']} {q['name']}: im/ am Wallring")
print('\n'.join(bad) or 'Prüfung Orte/Ring: ok')
json.dump({'hinweis':'Gegner-Lager v2 (Welt, 09.12.): lager = Gruppen (g: Art → Anzahl), streutiere = einzelne Tiere. Gelesen von werkzeug/weltzonen.py; ersetzt die Gegnerplätze #130 und die Streifgebiete #143. Erzeugt von werkzeug/welt/lager_bauen.py (Quelle doku/welt/lagerplan).','lager':[{k:q[k] for k in('nr','name','reg','x','y','g','st')} for q in out],'streutiere':stre},open('lager.json','w'),ensure_ascii=False,indent=0)
