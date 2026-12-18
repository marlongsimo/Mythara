import json,copy
B={b['id']:b for b in json.load(open('bauplaene.json'))['bauplaene']}
S={'deckung':'schiefer','farbe':[58,72,90]}; BLAU=[46,68,102]
L=[('dorf_haus_holz_01','kueste_haus_holz_01','Fischerhaus'),('dorf_haus_holz_02','kueste_langhaus_01','Langhaus (Küste)'),
   ('dorf_haus_holz_03','kueste_haus_04','Kleines Seemannshaus'),('dorf_schuppen_holz_01','kueste_schuppen_01','Netzschuppen'),
   ('dorf_scheune_holz_01','kueste_scheune_01','Küstenscheune'),('dorf_schmiede_01','kueste_schmiede_01','Ankerschmiede'),
   ('dorf_taverne_01','kueste_taverne_01','Hafenschenke'),('dorf_baeckerei_01','kueste_baeckerei_01','Hafenbäckerei'),
   ('dorf_huette_holz_01','kueste_raeucherhuette_01','Räucherhütte'),('moor_fischer_01','kueste_fischer_01','Fischerhütte (Küste)'),
   ('moor_kate_02','kueste_kate_02','Küstenkate'),('dorf_kraeuterhaus_01','kueste_kraeuterhaus_01','Kräuterhaus (Küste)')]
N=[]
for src,neu,name in L:
    p=copy.deepcopy(B[src]); p['id']=neu; p['name']=name
    for k in p['koerper']:
        if k.get('wand')!='stein': k['wand']='putz'
        if k.get('dach'): k['dach'].update(S)
    for z in p.get('zubehoer',[]):
        if z['art']=='banner': z['farbe']=BLAU
        if z['art']=='vordach': z['deckung']='schiefer'; z['farbe']=S['farbe']
    N.append(p)
json.dump(N,open('kueste2_plaene.json','w'),ensure_ascii=False,indent=1)
json.dump([[p['id'],p] for p in N]+[[s+'__alt',B[s]] for s,_,_ in L],open('kueste2.json','w'))
json.dump({n:s for s,n,_ in L},open('kueste2_quellen.json','w'))
