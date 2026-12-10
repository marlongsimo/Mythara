import json,copy
B={b['id']:b for b in json.load(open('bauplaene.json'))['bauplaene']}
DACH=[164,62,46]; GOLD=[204,160,52]
def reich(src,neu,name):
    p=copy.deepcopy(B[src]); p['id']=neu; p['name']=name
    for k in p['koerper']:
        k['wand']='quader'; k['sockel']=True if k.get('betretbar') else k.get('sockel',False)
        if k.get('dach'):
            if k['dach'].get('form')=='flach': k['dach']['form']='walm'
            k['dach'].update({'deckung':'ziegel','farbe':DACH})
    for f in p.get('fenster',[]): f['laeden']=True; f['blumen']=True
    Z=p.setdefault('zubehoer',[])
    for z in Z:
        if z['art']=='banner': z['farbe']=GOLD; z['eigenfarbe']=True
        if z['art']=='vordach': z['deckung']='ziegel'; z['farbe']=DACH
    if not any(z['art']=='laterne' for z in Z):
        for t in p.get('tueren',[])[:1]:
            for s in (-1,1): Z.append({'art':'laterne','x':round(t['x']+s*(t['b']/2+0.35),2),'z':2.1})
    if not any(z['art']=='banner' for z in Z):
        b=p['koerper'][0]['b']; Z.append({'art':'banner','x':round(-b/2+0.7,2),'z':round(min(p['koerper'][0]['h']-0.2,3.2),2),'farbe':GOLD,'eigenfarbe':True})
    if neu=='blume_salon_01':
        for k in p['koerper']:
            if k.get('dach'): k['dach']['farbe']=[98,62,130]; k['dach']['deckung']='schindel'
    return p
N=[reich('waldmark_rathaus_01','blume_rathaus_01','Blumenpalast'),
   reich('waldmark_rathaus_oben_01','blume_rathaus_oben_01','Blumenpalast (Obergeschoss)'),
   reich('dorf_kapelle_01','blume_kapelle_01','Rosentempel'),
   reich('waldmark_bank_01','blume_bank_01','Goldbank'),
   reich('waldmark_salon_01','blume_salon_01','Nias Salon (Blumeninsel)'),
   reich('weidenhain_kate_01','blume_kate_01','Gärtnerhaus'),
   reich('weidenhain_fachwerk_02','blume_villa_02','Stadtvilla (schmal)'),
   reich('weidenhain_fachwerk_03','blume_villa_03','Villa mit Remise'),
   reich('weidenhain_bauernhaus_01','blume_landsitz_01','Landsitz')]
json.dump(N,open('blume_plaene.json','w'),ensure_ascii=False,indent=1)
json.dump([[p['id'],p] for p in N],open('blume.json','w'))
