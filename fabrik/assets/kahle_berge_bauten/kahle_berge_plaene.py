import json,copy
B={b['id']:b for b in json.load(open('bauplaene.json'))['bauplaene']}
MOOS=[92,104,62]
def kahl(src,neu,name):
    p=copy.deepcopy(B[src]); p['id']=neu; p['name']=name
    for k in p['koerper']:
        k['wand']='stein' if k['id']=='turm' else 'blockbohlen'; k['sockel']=True if k.get('betretbar') else k.get('sockel',False)
        if k.get('dach'):
            if k['dach'].get('form')=='flach': k['dach']['form']='walm'
            k['dach'].update({'deckung':'stroh'}); k['dach'].pop('farbe',None)
            k['dach']['hoehe']=round(k['dach'].get('hoehe',2.0)*0.6,2)
    for f in p.get('fenster',[]): f.pop('blumen',None); f['laeden']=True
    for z in p.get('zubehoer',[]):
        if z['art']=='banner': z['farbe']=MOOS; z['eigenfarbe']=True
        if z['art']=='vordach': z['deckung']='stroh'; z.pop('farbe',None)
    Z=p.setdefault('zubehoer',[])
    if not any(z['art']=='vordach' for z in Z):
        for t in p.get('tueren',[])[:1]:
            Z.append({'art':'vordach','x0':round(t['x']-t['b']/2-0.6,2),'x1':round(t['x']+t['b']/2+0.6,2),'tiefe':1.2,'z':round(t['h']+0.35,2),'deckung':'stroh'})
    return p
N=[kahl('waldmark_rathaus_01','kahl_rathaus_01','Sippenhalle'),
   kahl('waldmark_rathaus_oben_01','kahl_rathaus_oben_01','Sippenhalle (Obergeschoss)'),
   kahl('dorf_kapelle_01','kahl_kapelle_01','Steinkapelle'),
   kahl('waldmark_bank_01','kahl_bank_01','Bergbank'),
   kahl('waldmark_salon_01','kahl_salon_01','Nias Salon (Kahle Berge)'),
   kahl('weidenhain_kate_01','kahl_kate_01','Hirtenkate'),
   kahl('weidenhain_fachwerk_02','kahl_haus_02','Blockhaus (schmal)'),
   kahl('weidenhain_fachwerk_03','kahl_haus_03','Blockhaus mit Stall'),
   kahl('weidenhain_bauernhaus_01','kahl_hof_01','Berghof')]
json.dump(N,open('kahl_plaene.json','w'),ensure_ascii=False,indent=1)
json.dump([[p['id'],p] for p in N],open('kahl.json','w'))
