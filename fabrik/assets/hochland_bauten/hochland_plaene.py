import json,copy
B={b['id']:b for b in json.load(open('bauplaene.json'))['bauplaene']}
SCHIEFER=[76,84,96]; ROT=[120,40,36]
def hoch(src,neu,name):
    p=copy.deepcopy(B[src]); p['id']=neu; p['name']=name
    for k in p['koerper']:
        k['wand']='quader' if k['id']=='turm' else 'fachwerk'; k['sockel']=True if k.get('betretbar') else k.get('sockel',False)
        if k.get('dach'):
            if k['dach'].get('form')=='flach': k['dach']['form']='sattel'
            k['dach'].update({'deckung':'schiefer','farbe':SCHIEFER}); k['dach']['hoehe']=round(k['dach'].get('hoehe',2.0)*1.2,2)
    for f in p.get('fenster',[]): f['laeden']=True
    for z in p.get('zubehoer',[]):
        if z['art']=='banner': z['farbe']=ROT
        if z['art']=='vordach': z['deckung']='schiefer'; z['farbe']=SCHIEFER
    if p['id']=='hoch_salon_01':
        for k in p['koerper']:
            if k.get('dach'): k['dach']['farbe']=[98,62,130]; k['dach']['deckung']='schindel'
    return p
N=[hoch('waldmark_rathaus_01','hoch_rathaus_01','Zunftrathaus'),
   hoch('waldmark_rathaus_oben_01','hoch_rathaus_oben_01','Zunftrathaus (Obergeschoss)'),
   hoch('dorf_kapelle_01','hoch_kapelle_01','Bergkapelle'),
   hoch('waldmark_bank_01','hoch_bank_01','Hochlandbank'),
   hoch('waldmark_salon_01','hoch_salon_01','Nias Salon (Hochlande)'),
   hoch('weidenhain_kate_01','hoch_kate_01','Almkate'),
   hoch('weidenhain_fachwerk_02','hoch_haus_02','Stadthaus (schmal)'),
   hoch('weidenhain_fachwerk_03','hoch_haus_03','Stadthaus mit Stall'),
   hoch('weidenhain_bauernhaus_01','hoch_zunfthaus_01','Bürgerhaus')]
json.dump(N,open('hoch_plaene.json','w'),ensure_ascii=False,indent=1)
json.dump([[p['id'],p] for p in N],open('hoch.json','w'))
