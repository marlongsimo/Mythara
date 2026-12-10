import json,copy
B={b['id']:b for b in json.load(open('bauplaene.json'))['bauplaene']}
SCHIEFER=[58,72,90]; TEER=[54,46,40]; BLAU=[46,68,102]
def see(src,neu,name,waende,dach,banner=BLAU):
    p=copy.deepcopy(B[src]); p['id']=neu; p['name']=name
    for k in p['koerper']:
        k['wand']=waende.get(k['id'],waende.get('*',k['wand']))
        d=dach.get(k['id'],dach.get('*'))
        if d and k.get('dach'): k['dach'].update(d)
    for z in p.get('zubehoer',[]):
        if z['art']=='banner': z['farbe']=banner
        if z['art']=='vordach' and 'farbe' in z and dach: z['deckung']='schiefer'; z['farbe']=SCHIEFER
    return p
S={'deckung':'schiefer','farbe':SCHIEFER}
ALLE={'*':'putz'}
N0=[see('waldmark_rathaus_01','kueste_rathaus_01','Hafenrathaus',{'haupt':'putz','turm':'bretter'},{'*':S,'turm':{'deckung':'schindel','farbe':TEER}}),
   see('waldmark_rathaus_oben_01','kueste_rathaus_oben_01','Hafenrathaus (Obergeschoss)',{'*':'putz'},{'*':S}),
   see('dorf_kapelle_01','kueste_kapelle_01','Seemannskapelle',{'schiff':'putz','turm':'putz'},{'*':S}),
   see('waldmark_bank_01','kueste_bank_01','Hafenbank',{'*':'bretter'},{'*':S}),
   see('waldmark_salon_01','kueste_salon_01','Nias Salon (Küste)',{'haupt':'bretter','turm':'putz'},{}),
   see('weidenhain_kate_01','kueste_kate_01','Fischerkate',{'*':'bretter'},{}),
   see('weidenhain_fachwerk_02','kueste_haus_02','Seemannshaus (schmal)',{'*':'putz'},{'*':S}),
   see('weidenhain_fachwerk_03','kueste_haus_03','Seemannshaus mit Netzschuppen',{'haupt':'bretter','stall':'bretter'},{'haupt':S,'stall':{'deckung':'schindel','farbe':TEER}}),
   see('weidenhain_bauernhaus_01','kueste_kapitaenshaus_01','Kapitänshaus',{'*':'putz'},{'*':S})]
N=[]
for p in N0:
    for k in p['koerper']:
        k['wand']='putz'
        if k.get('dach') and p['id']!='kueste_salon_01': k['dach'].update(S)
    for z in p.get('zubehoer',[]):
        if z['art']=='vordach' and p['id']!='kueste_salon_01': z['deckung']='schiefer'; z['farbe']=SCHIEFER
    N.append(p)
json.dump(N,open('kueste_plaene.json','w'),ensure_ascii=False,indent=1)
json.dump([[p['id'],p] for p in N],open('kueste.json','w'))
