import json,copy
B={b['id']:b for b in json.load(open('bauplaene.json'))['bauplaene']}
BRETT=[92,84,76]; ERZ=[120,92,60]
def lehm(src,neu,name):
    p=copy.deepcopy(B[src]); p['id']=neu; p['name']=name
    for k in p['koerper']:
        k['wand']='ziegel' if k['id']!='turm' else 'bretter'; k['sockel']=True if k.get('betretbar') else k.get('sockel',False)
        if k.get('dach'):
            form='zelt' if k['dach'].get('form')=='zelt' else 'pult' if k['id'] in ('stall',) else 'sattel'
            k['dach'].update({'form':form,'deckung':'schindel','farbe':BRETT}); k['dach']['hoehe']=min(k['dach'].get('hoehe',2.0),1.6)
    for f in p.get('fenster',[]): f.pop('blumen',None); f['laeden']=False
    for z in p.get('zubehoer',[]):
        if z['art']=='banner': z['farbe']=ERZ
        if z['art']=='vordach': z['deckung']='schindel'; z['farbe']=BRETT
    if p['id']=='lehm_salon_01':
        for k in p['koerper']:
            if k.get('dach'): k['dach']['farbe']=[98,62,130]
    return p
N=[lehm('waldmark_rathaus_01','lehm_rathaus_01','Grubenvogtei'),
   lehm('waldmark_rathaus_oben_01','lehm_rathaus_oben_01','Grubenvogtei (Obergeschoss)'),
   lehm('dorf_kapelle_01','lehm_kapelle_01','Bergmannskapelle'),
   lehm('waldmark_bank_01','lehm_bank_01','Erzbank'),
   lehm('waldmark_salon_01','lehm_salon_01','Nias Salon (Lehmland)'),
   lehm('weidenhain_kate_01','lehm_kate_01','Hauerkate'),
   lehm('weidenhain_fachwerk_02','lehm_haus_02','Bergmannshaus (schmal)'),
   lehm('weidenhain_fachwerk_03','lehm_haus_03','Bergmannshaus mit Erzschuppen'),
   lehm('weidenhain_bauernhaus_01','lehm_steigerhaus_01','Steigerhaus')]
json.dump(N,open('lehm_plaene.json','w'),ensure_ascii=False,indent=1)
json.dump([[p['id'],p] for p in N],open('lehm.json','w'))
