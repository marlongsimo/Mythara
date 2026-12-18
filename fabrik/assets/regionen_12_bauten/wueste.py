import json,copy
B={b['id']:b for b in json.load(open('bauplaene.json'))['bauplaene']}
OCKER=[196,150,100]; ROST=[160,70,46]
def wueste(src,neu,name):
    p=copy.deepcopy(B[src]); p['id']=neu; p['name']=name
    for k in p['koerper']:
        k['wand']='putz'; k['sockel']=True if k.get('betretbar') else k.get('sockel',False)
        if k.get('dach'): k['dach']={'form':'flach','hoehe':0.3,'ueber':0.15,'farbe':OCKER}
    for f in p.get('fenster',[]): f.pop('blumen',None); f['laeden']=False
    for z in p.get('zubehoer',[]):
        if z['art']=='banner': z['farbe']=ROST
        if z['art']=='vordach': z['deckung']='stroh'; z.pop('farbe',None)
    if p['id']=='wueste_salon_01':
        for k in p['koerper']: k['dach']['farbe']=[98,62,130]
    return p
N=[wueste('waldmark_rathaus_01','wueste_rathaus_01','Statthalterei'),
   wueste('waldmark_rathaus_oben_01','wueste_rathaus_oben_01','Statthalterei (Obergeschoss)'),
   wueste('dorf_kapelle_01','wueste_kapelle_01','Wüstenschrein'),
   wueste('waldmark_bank_01','wueste_bank_01','Karawanenbank'),
   wueste('waldmark_salon_01','wueste_salon_01','Nias Salon (Wüste)'),
   wueste('weidenhain_kate_01','wueste_kate_01','Lehmkate'),
   wueste('weidenhain_fachwerk_02','wueste_haus_02','Lehmhaus (schmal, zweistöckig)'),
   wueste('weidenhain_fachwerk_03','wueste_haus_03','Lehmhaus mit Stall'),
   wueste('weidenhain_bauernhaus_01','wueste_haendlerhaus_01','Händlerhaus')]
json.dump(N,open('wueste_plaene.json','w'),ensure_ascii=False,indent=1)
json.dump([[p['id'],p] for p in N],open('wueste.json','w'))
